import { NextResponse } from "next/server";
import {
  getAuthenticatedContext,
  getServerMembership,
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
  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: members, error } = await ctx.supabase
    .from("workspace_members")
    .select("user_id, role, client_id, created_at, profiles ( email, full_name )")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    currentRole: membership.role,
    members: (members ?? []).map((row) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      return {
        userId: row.user_id,
        role: row.role,
        clientId: row.client_id ?? null,
        email: profile?.email ?? "",
        fullName: profile?.full_name ?? "",
      };
    }),
  });
}

export async function PATCH(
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
    return NextResponse.json({ error: "Only owners or admins can change roles." }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    userId?: string;
    role?: MemberRole;
    clientId?: string | null;
  } | null;

  if (!body?.userId || !body.role || !VALID_ROLES.includes(body.role)) {
    return NextResponse.json({ error: "Valid userId and role are required." }, { status: 400 });
  }

  if (body.role === "owner" && membership.role !== "owner") {
    return NextResponse.json({ error: "Only an owner can assign the owner role." }, { status: 403 });
  }

  const { error } = await ctx.supabase
    .from("workspace_members")
    .update({
      role: body.role,
      client_id: body.role === "client_viewer" ? (body.clientId ?? null) : null,
    })
    .eq("workspace_id", workspaceId)
    .eq("user_id", body.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
