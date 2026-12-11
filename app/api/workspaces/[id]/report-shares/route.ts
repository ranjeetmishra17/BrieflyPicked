import { NextResponse } from "next/server";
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
    .from("report_shares")
    .select("id, report_id, recipient_email, expires_at, revoked_at, created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  let shares = data ?? [];
  if (membership.role === "client_viewer") {
    const allowedClientId = membership.client_id;
    const { data: allowedRoles } = allowedClientId
      ? await ctx.supabase
          .from("roles")
          .select("id")
          .eq("workspace_id", workspaceId)
          .eq("client_id", allowedClientId)
      : { data: [] };
    const allowedRoleIds = (allowedRoles ?? []).map((r) => r.id);
    const { data: allowedReports } =
      allowedRoleIds.length > 0
        ? await ctx.supabase
            .from("reports")
            .select("id")
            .eq("workspace_id", workspaceId)
            .in("role_id", allowedRoleIds)
        : { data: [] };
    const allowedReportIds = new Set((allowedReports ?? []).map((r) => r.id));
    shares = shares.filter((s) => allowedReportIds.has(s.report_id));
  }
  return NextResponse.json({ shares });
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
    reportId?: string;
    recipientEmail?: string;
    expiresInHours?: number;
  } | null;

  if (!body?.reportId) {
    return NextResponse.json({ error: "reportId is required." }, { status: 400 });
  }

  const { data: reportRow } = await ctx.supabase
    .from("reports")
    .select("id, candidate_id, role_id")
    .eq("id", body.reportId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!reportRow) {
    return NextResponse.json({ error: "Report not found in workspace." }, { status: 404 });
  }

  const rawToken = generateInviteToken();
  const tokenHash = hashInviteToken(rawToken);
  const hours = typeof body.expiresInHours === "number" ? body.expiresInHours : 168;
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

  const { data: share, error } = await ctx.supabase
    .from("report_shares")
    .insert({
      workspace_id: workspaceId,
      report_id: reportRow.id,
      token_hash: tokenHash,
      recipient_email: body.recipientEmail?.trim() || null,
      expires_at: expiresAt,
      created_by: ctx.user.id,
    })
    .select("id, report_id, recipient_email, expires_at, revoked_at, created_at")
    .single();

  if (error || !share) {
    return NextResponse.json({ error: error?.message ?? "Failed to create share" }, { status: 500 });
  }

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: "report_share.created",
    entityType: "report_share",
    entityId: share.id,
    metadata: { reportId: reportRow.id, expiresAt },
  });

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const sharePath = `/report/${rawToken}`;
  let emailStatus = null;

  if (body.recipientEmail?.trim()) {
    const [{ data: ws }, { data: cand }, { data: roleRow }] = await Promise.all([
      ctx.supabase.from("workspaces").select("name").eq("id", workspaceId).maybeSingle(),
      ctx.supabase
        .from("candidates")
        .select("name")
        .eq("id", reportRow.candidate_id)
        .eq("workspace_id", workspaceId)
        .maybeSingle(),
      ctx.supabase
        .from("roles")
        .select("title")
        .eq("id", reportRow.role_id)
        .eq("workspace_id", workspaceId)
        .maybeSingle(),
    ]);

    emailStatus = await sendTemplatedEmail({
      template: "report_share",
      workspaceId,
      actorId: ctx.user.id,
      entityId: share.id,
      to: body.recipientEmail.trim(),
      workspaceName: ws?.name ?? "BrieflyPicked Workspace",
      candidateName: cand?.name ?? "Candidate",
      roleTitle: roleRow?.title ?? "Technical role",
      shareUrl: `${baseUrl}${sharePath}`,
      expiresAt,
    });
  }

  return NextResponse.json(
    { share, shareUrl: sharePath, emailStatus },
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

  const body = (await request.json().catch(() => null)) as { shareId?: string } | null;
  if (!body?.shareId) {
    return NextResponse.json({ error: "shareId is required." }, { status: 400 });
  }

  const { data, error } = await ctx.supabase
    .from("report_shares")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", body.shareId)
    .eq("workspace_id", workspaceId)
    .select("id, report_id, recipient_email, expires_at, revoked_at, created_at")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Failed to revoke share" }, { status: 500 });
  }

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: "report_share.revoked",
    entityType: "report_share",
    entityId: data.id,
  });

  return NextResponse.json({ share: data });
}
