import { NextResponse } from "next/server";
import { extractResumeClaims } from "@/lib/providers/ai";
import { recordAuditLog } from "@/lib/supabase/audit";
import { mapCandidateRow } from "@/lib/supabase/mappers";
import {
  canManageWorkspaceRole,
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

  const body = (await request.json().catch(() => null)) as { resumeText?: string } | null;
  const resumeText = body?.resumeText?.trim();
  if (!resumeText) {
    return NextResponse.json({ error: "resumeText is required." }, { status: 400 });
  }

  const { data: candRow } = await ctx.supabase
    .from("candidates")
    .select("id, workspace_id, role_id, name, email, stage, resume_claims, consent_at, resume_path")
    .eq("id", candidateId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!candRow) {
    return NextResponse.json({ error: "Candidate not found in workspace." }, { status: 404 });
  }

  const { data: roleRow } = await ctx.supabase
    .from("roles")
    .select("title, skills")
    .eq("id", candRow.role_id)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  let extraction: Awaited<ReturnType<typeof extractResumeClaims>>;
  try {
    extraction = await extractResumeClaims({
      resumeText,
      roleTitle: roleRow?.title ?? undefined,
      roleSkills: roleRow?.skills ?? [],
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Resume claim extraction failed.";
    console.error("[CLAIMS EXTRACTION FAILED]", msg);
    return NextResponse.json({ error: msg.slice(0, 260) }, { status: 502 });
  }

  const { data: updated, error } = await ctx.supabase
    .from("candidates")
    .update({ resume_claims: extraction.claims })
    .eq("id", candidateId)
    .eq("workspace_id", workspaceId)
    .select("id, workspace_id, role_id, name, email, stage, resume_claims, consent_at, resume_path")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to store extracted resume claims" },
      { status: 500 }
    );
  }

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: "candidate.claims_extracted",
    entityType: "candidate",
    entityId: candidateId,
    metadata: {
      modelName: extraction.modelName,
      promptVersion: extraction.promptVersion,
      isDemoFallback: extraction.isDemoFallback,
      claimsCount: extraction.claims.length,
    },
  });

  return NextResponse.json({
    candidate: mapCandidateRow(updated),
    extraction,
  });
}
