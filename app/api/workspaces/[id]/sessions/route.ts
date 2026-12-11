import { NextResponse } from "next/server";
import { starterCode } from "@/lib/demo-data";
import { recordAuditLog } from "@/lib/supabase/audit";
import { mapInterviewSessionRow } from "@/lib/supabase/mappers";
import {
  canManageWorkspaceRole,
  generateInviteToken,
  getAuthenticatedContext,
  getServerMembership,
  hashInviteToken,
} from "@/lib/supabase/workspace";
import type { AiAssistancePolicy, Rubric, SessionStatus, TestResult } from "@/lib/types";

const SESSION_COLUMNS =
  "id, workspace_id, candidate_id, role_id, interviewer_id, status, ai_assistance_policy, recording_consent_at, transcription_consent_at, code_snapshot, notes, rubric, test_results, created_at, updated_at";

const DEFAULT_RUBRIC: Rubric = {
  problem: 7,
  approach: 7,
  correctness: 7,
  edgeCases: 7,
  complexity: 7,
  codeQuality: 7,
  communication: 7,
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: workspaceId } = await params;
  const membership = await getServerMembership(workspaceId, ctx.user.id);
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const url = new URL(request.url);
  const candidateId = url.searchParams.get("candidateId");

  let query = ctx.supabase
    .from("interview_sessions")
    .select(SESSION_COLUMNS)
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (candidateId) {
    query = query.eq("candidate_id", candidateId);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sessions = (data ?? []).map(mapInterviewSessionRow);
  if (membership.role === "client_viewer") {
    const allowedClientId = membership.client_id;
    const { data: allowedRoles } = allowedClientId
      ? await ctx.supabase
          .from("roles")
          .select("id")
          .eq("workspace_id", workspaceId)
          .eq("client_id", allowedClientId)
      : { data: [] };
    const allowedRoleIds = new Set((allowedRoles ?? []).map((r) => r.id));
    sessions = sessions.filter((s) => allowedRoleIds.has(s.roleId));
  }

  return NextResponse.json({ sessions });
}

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
    forceNew?: boolean;
    aiAssistancePolicy?: AiAssistancePolicy;
    codeSnapshot?: string;
    notes?: string;
    rubric?: Rubric;
    testResults?: TestResult[];
  } | null;

  if (!body?.candidateId) {
    return NextResponse.json({ error: "candidateId is required." }, { status: 400 });
  }

  const { data: cand } = await ctx.supabase
    .from("candidates")
    .select("id, role_id")
    .eq("id", body.candidateId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!cand) {
    return NextResponse.json({ error: "Candidate not found in workspace." }, { status: 404 });
  }

  if (!body.forceNew) {
    const { data: existing } = await ctx.supabase
      .from("interview_sessions")
      .select(SESSION_COLUMNS)
      .eq("workspace_id", workspaceId)
      .eq("candidate_id", cand.id)
      .in("status", ["scheduled", "live"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ session: mapInterviewSessionRow(existing) });
    }
  }

  const tokenHash = hashInviteToken(generateInviteToken());
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: created, error } = await ctx.supabase
    .from("interview_sessions")
    .insert({
      workspace_id: workspaceId,
      candidate_id: cand.id,
      role_id: cand.role_id,
      interviewer_id: ctx.user.id,
      status: "scheduled",
      guest_token_hash: tokenHash,
      guest_token_expires_at: expiresAt,
      ai_assistance_policy: body.aiAssistancePolicy ?? "restricted",
      code_snapshot: body.codeSnapshot ?? starterCode,
      notes: body.notes ?? "",
      rubric: body.rubric ?? DEFAULT_RUBRIC,
      test_results: body.testResults ?? [],
    })
    .select(SESSION_COLUMNS)
    .single();

  if (error || !created) {
    return NextResponse.json({ error: error?.message ?? "Failed to create session" }, { status: 500 });
  }

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: "interview_session.created",
    entityType: "interview_session",
    entityId: created.id,
    metadata: { candidateId: cand.id },
  });

  return NextResponse.json({ session: mapInterviewSessionRow(created) }, { status: 201 });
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
    sessionId?: string;
    notes?: string;
    rubric?: Rubric;
    codeSnapshot?: string;
    testResults?: TestResult[];
    status?: SessionStatus;
    aiAssistancePolicy?: AiAssistancePolicy;
  } | null;

  if (!body?.sessionId) {
    return NextResponse.json({ error: "sessionId is required." }, { status: 400 });
  }

  const { data: existing, error: fetchError } = await ctx.supabase
    .from("interview_sessions")
    .select("id, status")
    .eq("id", body.sessionId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Interview session not found in workspace." }, { status: 404 });
  }

  if (existing.status === "completed") {
    return NextResponse.json(
      { error: "Completed interview sessions are immutable and cannot be modified." },
      { status: 409 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.notes === "string") updates.notes = body.notes;
  if (body.rubric && typeof body.rubric === "object") updates.rubric = body.rubric;
  if (typeof body.codeSnapshot === "string") updates.code_snapshot = body.codeSnapshot;
  if (Array.isArray(body.testResults)) updates.test_results = body.testResults;
  if (body.aiAssistancePolicy) updates.ai_assistance_policy = body.aiAssistancePolicy;

  if (body.status) {
    const allowedStatuses: SessionStatus[] = ["scheduled", "live", "completed"];
    if (!allowedStatuses.includes(body.status)) {
      return NextResponse.json({ error: "Invalid session status transition." }, { status: 400 });
    }
    updates.status = body.status;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No session fields provided to update." }, { status: 400 });
  }

  const { data: updated, error: updateError } = await ctx.supabase
    .from("interview_sessions")
    .update(updates)
    .eq("id", body.sessionId)
    .eq("workspace_id", workspaceId)
    .select(SESSION_COLUMNS)
    .single();

  if (updateError || !updated) {
    return NextResponse.json(
      { error: updateError?.message ?? "Failed to update interview session" },
      { status: 500 }
    );
  }

  if (body.status === "completed") {
    await recordAuditLog({
      workspaceId,
      actorId: ctx.user.id,
      action: "interview_session.completed",
      entityType: "interview_session",
      entityId: updated.id,
    });
  }

  return NextResponse.json({ session: mapInterviewSessionRow(updated) });
}
