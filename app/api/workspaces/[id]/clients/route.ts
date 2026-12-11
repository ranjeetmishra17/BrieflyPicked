import { NextResponse } from "next/server";
import { mapClientRow } from "@/lib/supabase/mappers";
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

  const { data: ws } = await ctx.supabase
    .from("workspaces")
    .select("type")
    .eq("id", workspaceId)
    .single();
  if (!ws || ws.type !== "agency") {
    return NextResponse.json(
      { error: "Clients are only supported in agency workspaces." },
      { status: 400 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    name?: string;
    contactEmail?: string;
  } | null;
  const name = body?.name?.trim();
  if (!name) {
    return NextResponse.json({ error: "Client name is required." }, { status: 400 });
  }

  const { data, error } = await ctx.supabase
    .from("clients")
    .insert({
      workspace_id: workspaceId,
      name,
      contact_email: body?.contactEmail?.trim() || null,
    })
    .select("id, workspace_id, name, contact_email")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Failed to create client" }, { status: 500 });
  }

  return NextResponse.json({ client: mapClientRow(data) }, { status: 201 });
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
    contactEmail?: string;
  } | null;
  if (!body?.id || !body.name?.trim()) {
    return NextResponse.json({ error: "Client id and name are required." }, { status: 400 });
  }

  const { data, error } = await ctx.supabase
    .from("clients")
    .update({
      name: body.name.trim(),
      contact_email: body.contactEmail?.trim() || null,
    })
    .eq("id", body.id)
    .eq("workspace_id", workspaceId)
    .select("id, workspace_id, name, contact_email")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Failed to update client" }, { status: 500 });
  }

  return NextResponse.json({ client: mapClientRow(data) });
}
