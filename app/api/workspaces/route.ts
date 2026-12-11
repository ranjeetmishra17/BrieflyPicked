import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient, getAuthenticatedContext } from "@/lib/supabase/workspace";

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: memberships, error } = await ctx.supabase
    .from("workspace_members")
    .select("role, client_id, workspaces ( id, name, type, created_at )")
    .eq("user_id", ctx.user.id)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const workspaces = (memberships ?? [])
    .map((row) => {
      const ws = Array.isArray(row.workspaces) ? row.workspaces[0] : row.workspaces;
      if (!ws) return null;
      return {
        id: ws.id as string,
        name: ws.name as string,
        type: ws.type as "agency" | "company",
        role: row.role as string,
        clientId: (row.client_id as string | null) ?? null,
      };
    })
    .filter(Boolean);

  return NextResponse.json({ workspaces });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    name?: string;
    type?: string;
  } | null;

  const name = body?.name?.trim();
  const type = body?.type === "agency" || body?.type === "company" ? body.type : null;

  if (!name || !type) {
    return NextResponse.json(
      { error: "Workspace name and type (agency or company) are required." },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  const writer = admin ?? ctx.supabase;

  const workspaceId = randomUUID();
  const { error: wsError } = await writer
    .from("workspaces")
    .insert({ id: workspaceId, name, type, created_by: ctx.user.id });

  if (wsError) {
    return NextResponse.json(
      { error: wsError.message ?? "Failed to create workspace" },
      { status: 500 }
    );
  }

  const { error: memberError } = await writer.from("workspace_members").insert({
    workspace_id: workspaceId,
    user_id: ctx.user.id,
    role: "owner",
  });

  if (memberError) {
    return NextResponse.json({ error: memberError.message }, { status: 500 });
  }

  return NextResponse.json(
    { workspace: { id: workspaceId, name, type, role: "owner", clientId: null } },
    { status: 201 }
  );
}
