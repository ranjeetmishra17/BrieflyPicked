import { NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  getAuthenticatedContext,
  hashInviteToken,
} from "@/lib/supabase/workspace";

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { token?: string } | null;
  const token = body?.token?.trim();
  if (!token) {
    return NextResponse.json({ error: "Invite token is required." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Server configuration incomplete." }, { status: 500 });
  }

  const tokenHash = hashInviteToken(token);
  const { data: invite, error } = await admin
    .from("workspace_invites")
    .select("id, workspace_id, email, role, client_id, expires_at, accepted_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error || !invite) {
    return NextResponse.json({ error: "Invite not found or invalid." }, { status: 404 });
  }

  if (invite.accepted_at) {
    return NextResponse.json({ error: "Invite has already been accepted." }, { status: 410 });
  }

  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "Invite has expired." }, { status: 410 });
  }

  const userEmail = ctx.user.email?.toLowerCase();
  if (userEmail && invite.email.toLowerCase() !== userEmail) {
    return NextResponse.json(
      { error: "This invite was issued for a different email address." },
      { status: 403 }
    );
  }

  const { error: memberError } = await admin.from("workspace_members").upsert(
    {
      workspace_id: invite.workspace_id,
      user_id: ctx.user.id,
      role: invite.role,
      client_id: invite.client_id ?? null,
    },
    { onConflict: "workspace_id,user_id" }
  );

  if (memberError) {
    return NextResponse.json({ error: memberError.message }, { status: 500 });
  }

  await admin
    .from("workspace_invites")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id);

  return NextResponse.json({ ok: true, workspaceId: invite.workspace_id });
}
