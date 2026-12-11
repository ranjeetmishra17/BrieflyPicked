import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/supabase/audit";
import { mapRoleRow } from "@/lib/supabase/mappers";
import {
  canManageWorkspaceRole,
  getAuthenticatedContext,
  getServerMembership,
} from "@/lib/supabase/workspace";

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
    title?: string;
    level?: string;
    jd?: string;
    clientId?: string;
    skills?: string[];
  } | null;

  const title = body?.title?.trim();
  const jd = body?.jd?.trim();
  if (!title || !jd) {
    return NextResponse.json({ error: "Role title and job description are required." }, { status: 400 });
  }

  const { data, error } = await ctx.supabase
    .from("roles")
    .insert({
      workspace_id: workspaceId,
      client_id: body?.clientId || null,
      title,
      level: body?.level?.trim() || "Mid-level",
      jd,
      skills: body?.skills ?? ["JavaScript", "Problem solving"],
    })
    .select("id, workspace_id, client_id, title, level, jd, skills")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Failed to create role" }, { status: 500 });
  }

  return NextResponse.json({ role: mapRoleRow(data) }, { status: 201 });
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

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    title?: string;
    level?: string;
    jd?: string;
    skills?: string[];
    clientId?: string | null;
  } | null;

  if (!body?.id) {
    return NextResponse.json({ error: "Role id is required." }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (body.title?.trim()) patch.title = body.title.trim();
  if (body.level?.trim()) patch.level = body.level.trim();
  if (body.jd?.trim()) patch.jd = body.jd.trim();
  if (Array.isArray(body.skills)) patch.skills = body.skills;
  if (body.clientId !== undefined) patch.client_id = body.clientId;

  const { data, error } = await ctx.supabase
    .from("roles")
    .update(patch)
    .eq("id", body.id)
    .eq("workspace_id", workspaceId)
    .select("id, workspace_id, client_id, title, level, jd, skills")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Failed to update role" }, { status: 500 });
  }

  return NextResponse.json({ role: mapRoleRow(data) });
}

export async function DELETE(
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

  const body = (await request.json().catch(() => null)) as { id?: string } | null;
  const id = body?.id ?? new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Role id is required." }, { status: 400 });
  }

  const { error } = await ctx.supabase
    .from("roles")
    .delete()
    .eq("id", id)
    .eq("workspace_id", workspaceId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: "role.deleted",
    entityType: "role",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
