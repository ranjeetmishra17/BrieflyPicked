import { NextResponse } from "next/server";
import { sendTemplatedEmail } from "@/lib/providers/email";
import {
  generateInviteToken,
  getAuthenticatedContext,
  getServerMembership,
  hashInviteToken,
  isWorkspaceAdminRole,
  VALID_ROLES,
  type MemberRole,
} from "@/lib/supabase/workspace";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: workspaceId } = await params;
  const membership = await getServerMembership(workspaceId, ctx.user.id);
  if (!membership || !isWorkspaceAdminRole(membership.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: invites, error } = await ctx.supabase
    .from("workspace_invites")
    .select("id, email, role, client_id, expires_at, accepted_at, created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ invites: invites ?? [] });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: workspaceId } = await params;
  const membership = await getServerMembership(workspaceId, ctx.user.id);
  if (!membership || !isWorkspaceAdminRole(membership.role)) {
    return NextResponse.json({ error: "Only owners or admins can invite members." }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    email?: string;
    role?: MemberRole;
    clientId?: string | null;
  } | null;

  const email = body?.email?.trim().toLowerCase();
  const role = body?.role;

  if (!email || !role || !VALID_ROLES.includes(role)) {
    return NextResponse.json({ error: "Valid email and role are required." }, { status: 400 });
  }

  if (role === "owner" && membership.role !== "owner") {
    return NextResponse.json({ error: "Only an owner can invite another owner." }, { status: 403 });
  }

  const token = generateInviteToken();
  const tokenHash = hashInviteToken(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: invite, error } = await ctx.supabase
    .from("workspace_invites")
    .insert({
      workspace_id: workspaceId,
      email,
      role,
      client_id: role === "client_viewer" ? (body?.clientId ?? null) : null,
      token_hash: tokenHash,
      expires_at: expiresAt,
      created_by: ctx.user.id,
    })
    .select("id, email, role, expires_at")
    .single();

  if (error || !invite) {
    return NextResponse.json({ error: error?.message ?? "Failed to create invite" }, { status: 500 });
  }

  const { data: ws } = await ctx.supabase
    .from("workspaces")
    .select("name")
    .eq("id", workspaceId)
    .maybeSingle();

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const invitePath = `/invite/${token}`;
  const emailStatus = await sendTemplatedEmail({
    template: "team_invite",
    workspaceId,
    actorId: ctx.user.id,
    entityId: invite.id,
    to: email,
    workspaceName: ws?.name ?? "BrieflyPicked Workspace",
    role,
    inviteUrl: `${baseUrl}${invitePath}`,
    expiresAt,
  });

  return NextResponse.json(
    {
      invite,
      inviteUrl: invitePath,
      emailStatus,
    },
    { status: 201 }
  );
}
