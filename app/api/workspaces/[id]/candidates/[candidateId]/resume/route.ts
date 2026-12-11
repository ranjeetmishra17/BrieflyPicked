import { NextResponse } from "next/server";
import {
  buildResumeStoragePath,
  RESUME_BUCKET,
  SIGNED_URL_TTL_SECONDS,
  validateResumeFile,
} from "@/lib/supabase/resume";
import {
  canManageWorkspaceRole,
  createSupabaseAdminClient,
  getAuthenticatedContext,
  getServerMembership,
} from "@/lib/supabase/workspace";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; candidateId: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: workspaceId, candidateId } = await params;
  const membership = await getServerMembership(workspaceId, ctx.user.id);
  if (!membership || !canManageWorkspaceRole(membership.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: cand } = await ctx.supabase
    .from("candidates")
    .select("id")
    .eq("id", candidateId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!cand) {
    return NextResponse.json({ error: "Candidate not found in workspace." }, { status: 404 });
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Resume file is required." }, { status: 400 });
  }

  const validationError = validateResumeFile(file);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const storagePath = buildResumeStoragePath(workspaceId, candidateId, file.name);
  const bytes = await file.arrayBuffer();

  const { error: uploadError } = await ctx.supabase.storage
    .from(RESUME_BUCKET)
    .upload(storagePath, bytes, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { error: updateError } = await ctx.supabase
    .from("candidates")
    .update({ resume_path: storagePath })
    .eq("id", candidateId)
    .eq("workspace_id", workspaceId);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ resumePath: storagePath }, { status: 201 });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; candidateId: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: workspaceId, candidateId } = await params;
  const membership = await getServerMembership(workspaceId, ctx.user.id);
  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: cand } = await ctx.supabase
    .from("candidates")
    .select("id, role_id, resume_path")
    .eq("id", candidateId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!cand || !cand.resume_path) {
    return NextResponse.json({ error: "Resume not found." }, { status: 404 });
  }

  // Enforce path prefix matches the verified workspace
  if (!cand.resume_path.startsWith(`${workspaceId}/`)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // If client_viewer, verify candidate's role belongs to their assigned client
  if (membership.role === "client_viewer") {
    const { data: roleRow } = await ctx.supabase
      .from("roles")
      .select("client_id")
      .eq("id", cand.role_id)
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    if (!roleRow || !membership.client_id || roleRow.client_id !== membership.client_id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  // Generate short-lived signed URL server-side; never store or log it
  const admin = createSupabaseAdminClient();
  const storageClient = admin ?? ctx.supabase;
  const { data: signedData, error: signError } = await storageClient.storage
    .from(RESUME_BUCKET)
    .createSignedUrl(cand.resume_path, SIGNED_URL_TTL_SECONDS);

  if (signError || !signedData?.signedUrl) {
    return NextResponse.json(
      { error: signError?.message ?? "Could not generate signed URL." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { signedUrl: signedData.signedUrl },
    { headers: { "Cache-Control": "no-store" } }
  );
}
