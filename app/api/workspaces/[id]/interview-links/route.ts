import { NextResponse } from "next/server";
import { getAppBaseUrl } from "@/lib/app-url";
import { sendTemplatedEmail } from "@/lib/providers/email";
import { recordAuditLog } from "@/lib/supabase/audit";
import {
  canManageWorkspaceRole,
  generateInviteToken,
  getAuthenticatedContext,
  getServerMembership,
  hashInviteToken,
} from "@/lib/supabase/workspace";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: workspaceId } = await params;
  const membership = await getServerMembership(workspaceId, ctx.user.id);
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data, error } = await ctx.supabase
    .from("interview_sessions")
    .select("id, candidate_id, role_id, status, guest_token_expires_at, created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  let links = data ?? [];
  if (membership.role === "client_viewer") {
    const allowedClientId = membership.client_id;
    const { data: allowedRoles } = allowedClientId
      ? await ctx.supabase
          .from("roles")
          .select("id")
          .eq("workspace_id", workspaceId)
          .eq("client_id", allowedClientId)
      : { data: [] };
    const allowedRoleIds = new Set((allowedRoles ?? []).map((r) => r.id));
    links = links.filter((l) => allowedRoleIds.has(l.role_id));
  }
  return NextResponse.json({ links });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: workspaceId } = await params;
  const membership = await getServerMembership(workspaceId, ctx.user.id);
  if (!membership || !canManageWorkspaceRole(membership.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    candidateId?: string;
    aiAssistancePolicy?: "allowed" | "restricted" | "not_allowed";
    expiresInHours?: number;
    isReminder?: boolean;
  } | null;

  if (!body?.candidateId) {
    return NextResponse.json({ error: "candidateId is required." }, { status: 400 });
  }

  const { data: cand } = await ctx.supabase
    .from("candidates")
    .select("id, role_id, name, email")
    .eq("id", body.candidateId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!cand) {
    return NextResponse.json({ error: "Candidate not found in workspace." }, { status: 404 });
  }

  const rawToken = generateInviteToken();
  const tokenHash = hashInviteToken(rawToken);
  const hours = typeof body.expiresInHours === "number" ? body.expiresInHours : 168;
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

  const { data: activeExisting } = await ctx.supabase
    .from("interview_sessions")
    .select("id, candidate_id, role_id, status, guest_token_expires_at, created_at")
    .eq("workspace_id", workspaceId)
    .eq("candidate_id", cand.id)
    .in("status", ["scheduled", "live"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: session, error } = activeExisting
    ? await ctx.supabase
        .from("interview_sessions")
        .update({
          guest_token_hash: tokenHash,
          guest_token_expires_at: expiresAt,
          ai_assistance_policy: body.aiAssistancePolicy ?? "restricted",
        })
        .eq("id", activeExisting.id)
        .eq("workspace_id", workspaceId)
        .select("id, candidate_id, role_id, status, guest_token_expires_at, created_at")
        .single()
    : await ctx.supabase
        .from("interview_sessions")
        .insert({
          workspace_id: workspaceId,
          candidate_id: cand.id,
          role_id: cand.role_id,
          interviewer_id: ctx.user.id,
          status: "scheduled",
          guest_token_hash: tokenHash,
          guest_token_expires_at: expiresAt,
          ai_assistance_policy: body.aiAssistancePolicy ?? "restricted",
        })
        .select("id, candidate_id, role_id, status, guest_token_expires_at, created_at")
        .single();

  if (error || !session) {
    return NextResponse.json({ error: error?.message ?? "Failed to create link" }, { status: 500 });
  }

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: "interview_link.created",
    entityType: "interview_session",
    entityId: session.id,
    metadata: { candidateId: cand.id, expiresAt },
  });

  const [{ data: ws }, { data: roleRow }] = await Promise.all([
    ctx.supabase.from("workspaces").select("name").eq("id", workspaceId).maybeSingle(),
    ctx.supabase
      .from("roles")
      .select("title")
      .eq("id", cand.role_id)
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
  ]);

  const baseUrl = getAppBaseUrl(request);
  const invitePath = `/interview/${rawToken}`;
  const emailStatus = await sendTemplatedEmail({
    template: "interview_invite",
    workspaceId,
    actorId: ctx.user.id,
    entityId: session.id,
    to: cand.email,
    workspaceName: ws?.name ?? "BrieflyPicked Workspace",
    candidateName: cand.name,
    roleTitle: roleRow?.title ?? "Technical interview",
    interviewUrl: `${baseUrl}${invitePath}`,
    expiresAt,
    isReminder: Boolean(body.isReminder),
  });

  return NextResponse.json(
    { link: session, inviteUrl: invitePath, emailStatus },
    { status: 201 }
  );
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: workspaceId } = await params;
  const membership = await getServerMembership(workspaceId, ctx.user.id);
  if (!membership || !canManageWorkspaceRole(membership.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { sessionId?: string } | null;
  if (!body?.sessionId) {
    return NextResponse.json({ error: "sessionId is required." }, { status: 400 });
  }

  const { data, error } = await ctx.supabase
    .from("interview_sessions")
    .update({ status: "cancelled" })
    .eq("id", body.sessionId)
    .eq("workspace_id", workspaceId)
    .select("id, candidate_id, role_id, status, guest_token_expires_at, created_at")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Failed to revoke link" }, { status: 500 });
  }

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: "interview_link.revoked",
    entityType: "interview_session",
    entityId: data.id,
  });

  return NextResponse.json({ link: data });
}
