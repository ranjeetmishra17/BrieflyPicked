import { NextResponse } from "next/server";

export const maxDuration = 60;
import { generateLogicReport } from "@/lib/providers/ai";
import { recordAuditLog } from "@/lib/supabase/audit";
import {
  fromDbDecision,
  mapCandidateRow,
  mapReportRow,
  mapRoleRow,
  serializeReportRubric,
  toDbDecision,
} from "@/lib/supabase/mappers";
import {
  canManageWorkspaceRole,
  generateInviteToken,
  getAuthenticatedContext,
  getServerMembership,
  hashInviteToken,
} from "@/lib/supabase/workspace";
import type { Decision, Rubric, TestResult } from "@/lib/types";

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
    sessionId?: string;
    rubric?: Rubric;
    tests?: TestResult[];
    notes?: string;
    code?: string;
  } | null;

  if (!body?.candidateId || !body.rubric) {
    return NextResponse.json({ error: "candidateId and rubric are required." }, { status: 400 });
  }

  const { data: candRow } = await ctx.supabase
    .from("candidates")
    .select("id, workspace_id, role_id, name, email, stage, resume_claims, consent_at")
    .eq("id", body.candidateId)
    .eq("workspace_id", workspaceId)
    .single();

  if (!candRow) {
    return NextResponse.json({ error: "Candidate not found in workspace." }, { status: 404 });
  }

  const { data: roleRow } = await ctx.supabase
    .from("roles")
    .select("id, workspace_id, client_id, title, level, jd, skills")
    .eq("id", candRow.role_id)
    .eq("workspace_id", workspaceId)
    .single();

  if (!roleRow) {
    return NextResponse.json({ error: "Role not found in workspace." }, { status: 404 });
  }

  const candidate = mapCandidateRow(candRow);
  const role = mapRoleRow(roleRow);

  // Finalize existing interview_sessions row or use its immutable completed snapshot
  let finalizedSessionId: string | null = null;
  let effectiveRubric: Rubric = body.rubric;
  let effectiveTests: TestResult[] = body.tests ?? [];
  let effectiveNotes: string = body.notes ?? "";
  let effectiveCode: string = body.code ?? "";

  if (body.sessionId) {
    const { data: existingSession } = await ctx.supabase
      .from("interview_sessions")
      .select("id, status, code_snapshot, notes, rubric, test_results")
      .eq("id", body.sessionId)
      .eq("workspace_id", workspaceId)
      .eq("candidate_id", candidate.id)
      .maybeSingle();

    if (existingSession && existingSession.status !== "completed") {
      const { data: updatedSession } = await ctx.supabase
        .from("interview_sessions")
        .update({
          status: "completed",
          code_snapshot: effectiveCode || null,
          notes: effectiveNotes || null,
          rubric: effectiveRubric,
          test_results: effectiveTests,
        })
        .eq("id", existingSession.id)
        .eq("workspace_id", workspaceId)
        .select("id")
        .single();
      finalizedSessionId = updatedSession?.id ?? existingSession.id;
    } else if (existingSession?.status === "completed") {
      finalizedSessionId = existingSession.id;
      if (existingSession.code_snapshot) effectiveCode = existingSession.code_snapshot;
      if (typeof existingSession.notes === "string") effectiveNotes = existingSession.notes;
      if (existingSession.rubric && typeof existingSession.rubric === "object") {
        effectiveRubric = { ...body.rubric, ...(existingSession.rubric as Partial<Rubric>) };
      }
      if (Array.isArray(existingSession.test_results)) {
        effectiveTests = existingSession.test_results as TestResult[];
      }
    }
  }

  if (!finalizedSessionId) {
    const sessionTokenHash = hashInviteToken(generateInviteToken());
    const { data: sessionRow } = await ctx.supabase
      .from("interview_sessions")
      .insert({
        workspace_id: workspaceId,
        candidate_id: candidate.id,
        role_id: role.id,
        interviewer_id: ctx.user.id,
        status: "completed",
        guest_token_hash: sessionTokenHash,
        guest_token_expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        code_snapshot: effectiveCode || null,
        notes: effectiveNotes || null,
        rubric: effectiveRubric,
        test_results: effectiveTests,
      })
      .select("id")
      .single();
    finalizedSessionId = sessionRow?.id ?? null;
  }

  let generated: Awaited<ReturnType<typeof generateLogicReport>>;
  try {
    generated = await generateLogicReport({
      workspaceId,
      candidate,
      role,
      rubric: effectiveRubric,
      tests: effectiveTests,
      notes: effectiveNotes,
      codeSnapshot: effectiveCode,
    });
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : "AI report generation failed.";
    console.error("[REPORT GENERATION FAILED]", rawMsg);
    return NextResponse.json(
      { error: rawMsg.slice(0, 240) },
      { status: 502 }
    );
  }

  const { data: reportRow, error: reportError } = await ctx.supabase
    .from("reports")
    .insert({
      workspace_id: workspaceId,
      session_id: finalizedSessionId,
      candidate_id: candidate.id,
      role_id: role.id,
      overall: generated.overall,
      confidence: generated.confidence.toLowerCase(),
      summary: generated.summary,
      evidence: generated.evidence,
      strengths: generated.strengths,
      gaps: generated.gaps,
      follow_ups: generated.followUps,
      claim_verification: generated.claimVerification,
      rubric: serializeReportRubric(generated),
      decision: "pending",
      model_version: generated.modelVersion,
      rubric_version: generated.rubricVersion,
    })
    .select(
      "id, workspace_id, candidate_id, role_id, overall, confidence, summary, evidence, strengths, gaps, follow_ups, claim_verification, rubric, decision, created_at, model_version, rubric_version"
    )
    .single();

  if (reportError || !reportRow) {
    return NextResponse.json(
      { error: reportError?.message ?? "Failed to create report" },
      { status: 500 }
    );
  }

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: "report.generated",
    entityType: "report",
    entityId: reportRow.id,
    metadata: {
      sessionId: finalizedSessionId,
      modelVersion: generated.modelVersion,
      rubricVersion: generated.rubricVersion,
      promptVersion: generated.promptVersion,
      isDemo: Boolean(generated.isDemo),
    },
  });

  return NextResponse.json({ report: mapReportRow(reportRow) }, { status: 201 });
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
    decision?: Decision;
    overrideReason?: string;
  } | null;

  if (!body?.id || !body.decision) {
    return NextResponse.json({ error: "Report id and decision are required." }, { status: 400 });
  }

  const { data: existing } = await ctx.supabase
    .from("reports")
    .select(
      "id, workspace_id, candidate_id, role_id, overall, confidence, summary, evidence, strengths, gaps, follow_ups, claim_verification, rubric, decision, created_at, model_version, rubric_version"
    )
    .eq("id", body.id)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Report not found in workspace." }, { status: 404 });
  }

  const mappedExisting = mapReportRow(existing);
  const previousDecision = fromDbDecision(existing.decision);
  const isOverride =
    (previousDecision !== "Pending" && previousDecision !== body.decision) ||
    Boolean(mappedExisting.recommendation && mappedExisting.recommendation !== body.decision);

  const updatedRubric = serializeReportRubric({
    ...mappedExisting,
    overrideReason: body.overrideReason?.trim() || mappedExisting.overrideReason,
  });

  const { data, error } = await ctx.supabase
    .from("reports")
    .update({
      decision: toDbDecision(body.decision),
      decided_by: ctx.user.id,
      decided_at: new Date().toISOString(),
      rubric: updatedRubric,
    })
    .eq("id", body.id)
    .eq("workspace_id", workspaceId)
    .select(
      "id, workspace_id, candidate_id, role_id, overall, confidence, summary, evidence, strengths, gaps, follow_ups, claim_verification, rubric, decision, created_at, model_version, rubric_version"
    )
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Failed to update report" }, { status: 500 });
  }

  const stageForDecision =
    body.decision === "Advance"
      ? "offer"
      : body.decision === "Reject"
        ? "rejected"
        : body.decision === "Hold"
          ? "report_ready"
          : null;

  if (stageForDecision) {
    await ctx.supabase
      .from("candidates")
      .update({ stage: stageForDecision })
      .eq("id", data.candidate_id)
      .eq("workspace_id", workspaceId);
  }

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: isOverride ? "report.decision_overridden" : "report.decision_recorded",
    entityType: "report",
    entityId: data.id,
    metadata: {
      decision: body.decision,
      previousDecision,
      recommendation: mappedExisting.recommendation ?? null,
      overrideReason: body.overrideReason?.trim() ?? null,
      updatedStage: stageForDecision,
    },
  });

  return NextResponse.json({
    report: mapReportRow(data),
    updatedStage:
      stageForDecision === "offer"
        ? "Offer"
        : stageForDecision === "rejected"
          ? "Rejected"
          : stageForDecision === "report_ready"
            ? "Report Ready"
            : null,
  });
}
