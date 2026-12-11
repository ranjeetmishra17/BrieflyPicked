import { NextResponse } from "next/server";
import { sendTemplatedEmail } from "@/lib/providers/email";
import { mapOfferRow, toDbOfferStatus } from "@/lib/supabase/mappers";
import {
  canManageWorkspaceRole,
  getAuthenticatedContext,
  getServerMembership,
} from "@/lib/supabase/workspace";
import type { OfferStatus } from "@/lib/types";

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
    compensation?: string;
    title?: string;
  } | null;

  if (!body?.candidateId) {
    return NextResponse.json({ error: "candidateId is required." }, { status: 400 });
  }

  const { data: candRow } = await ctx.supabase
    .from("candidates")
    .select("id, role_id")
    .eq("id", body.candidateId)
    .eq("workspace_id", workspaceId)
    .single();

  if (!candRow) {
    return NextResponse.json({ error: "Candidate not found in workspace." }, { status: 404 });
  }

  const { data, error } = await ctx.supabase
    .from("offers")
    .insert({
      workspace_id: workspaceId,
      candidate_id: candRow.id,
      role_id: candRow.role_id,
      title: body.title?.trim() || "Offer letter",
      compensation: body.compensation?.trim() || "To be confirmed",
      status: "draft",
    })
    .select("id, workspace_id, candidate_id, role_id, title, compensation, status")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Failed to create offer" }, { status: 500 });
  }

  return NextResponse.json({ offer: mapOfferRow(data) }, { status: 201 });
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
    status?: OfferStatus;
  } | null;

  if (!body?.id || !body.status) {
    return NextResponse.json({ error: "Offer id and status are required." }, { status: 400 });
  }

  const patch: Record<string, unknown> = { status: toDbOfferStatus(body.status) };
  if (body.status === "Sent") {
    patch.sent_at = new Date().toISOString();
  }

  const { data, error } = await ctx.supabase
    .from("offers")
    .update(patch)
    .eq("id", body.id)
    .eq("workspace_id", workspaceId)
    .select("id, workspace_id, candidate_id, role_id, title, compensation, status")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Failed to update offer" }, { status: 500 });
  }

  let emailStatus = null;
  if (body.status === "Sent") {
    const [{ data: ws }, { data: cand }, { data: roleRow }] = await Promise.all([
      ctx.supabase.from("workspaces").select("name").eq("id", workspaceId).maybeSingle(),
      ctx.supabase
        .from("candidates")
        .select("name, email")
        .eq("id", data.candidate_id)
        .eq("workspace_id", workspaceId)
        .maybeSingle(),
      ctx.supabase
        .from("roles")
        .select("title")
        .eq("id", data.role_id)
        .eq("workspace_id", workspaceId)
        .maybeSingle(),
    ]);

    if (cand?.email) {
      emailStatus = await sendTemplatedEmail({
        template: "offer",
        workspaceId,
        actorId: ctx.user.id,
        entityId: data.id,
        to: cand.email,
        workspaceName: ws?.name ?? "BrieflyPicked Workspace",
        candidateName: cand.name,
        roleTitle: roleRow?.title ?? "Role",
        offerTitle: data.title,
        compensation: data.compensation ?? "To be confirmed",
      });
    }
  }

  return NextResponse.json({ offer: mapOfferRow(data), emailStatus });
}
