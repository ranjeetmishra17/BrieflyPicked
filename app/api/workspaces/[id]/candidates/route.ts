import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/supabase/audit";
import { mapCandidateRow, toDbStage } from "@/lib/supabase/mappers";
import {
  canManageWorkspaceRole,
  getAuthenticatedContext,
  getServerMembership,
} from "@/lib/supabase/workspace";
import type { Stage } from "@/lib/types";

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
    name?: string;
    email?: string;
    roleId?: string;
    resumeClaims?: string[];
  } | null;

  const name = body?.name?.trim();
  const email = body?.email?.trim();
  const roleId = body?.roleId;
  if (!name || !email || !roleId) {
    return NextResponse.json(
      { error: "Candidate name, email, and role are required." },
      { status: 400 }
    );
  }

  const { data, error } = await ctx.supabase
    .from("candidates")
    .insert({
      workspace_id: workspaceId,
      role_id: roleId,
      name,
      email,
      stage: "applied",
      resume_claims: body?.resumeClaims ?? [],
    })
    .select("id, workspace_id, role_id, name, email, stage, resume_claims, consent_at, resume_path")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to create candidate" },
      { status: 500 }
    );
  }

  return NextResponse.json({ candidate: mapCandidateRow(data) }, { status: 201 });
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
    name?: string;
    email?: string;
    stage?: Stage;
    consent?: boolean;
    resumeClaims?: string[];
  } | null;

  if (!body?.id) {
    return NextResponse.json({ error: "Candidate id is required." }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (body.name?.trim()) patch.name = body.name.trim();
  if (body.email?.trim()) patch.email = body.email.trim();
  if (body.stage) patch.stage = toDbStage(body.stage);
  if (Array.isArray(body.resumeClaims)) patch.resume_claims = body.resumeClaims;
  if (typeof body.consent === "boolean") {
    patch.consent_at = body.consent ? new Date().toISOString() : null;
  }

  const { data, error } = await ctx.supabase
    .from("candidates")
    .update(patch)
    .eq("id", body.id)
    .eq("workspace_id", workspaceId)
    .select("id, workspace_id, role_id, name, email, stage, resume_claims, consent_at, resume_path")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to update candidate" },
      { status: 500 }
    );
  }

  if (body.stage) {
    await recordAuditLog({
      workspaceId,
      actorId: ctx.user.id,
      action: "candidate.stage_changed",
      entityType: "candidate",
      entityId: data.id,
      metadata: { stage: body.stage },
    });
  }

  return NextResponse.json({ candidate: mapCandidateRow(data) });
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
    return NextResponse.json({ error: "Candidate id is required." }, { status: 400 });
  }

  const { error } = await ctx.supabase
    .from("candidates")
    .delete()
    .eq("id", id)
    .eq("workspace_id", workspaceId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: "candidate.deleted",
    entityType: "candidate",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
