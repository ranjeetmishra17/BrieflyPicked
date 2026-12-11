import { demoState, starterCode } from "@/lib/demo-data";
import { isDemoMode } from "@/lib/providers/supabase";
import { recordAuditLog } from "@/lib/supabase/audit";
import { mapReportRow } from "@/lib/supabase/mappers";
import { createSupabaseAdminClient, hashInviteToken } from "@/lib/supabase/workspace";
import type { Report, SessionStatus, TestResult } from "@/lib/types";

export type GuestInterviewPayload = {
  ok: true;
  sessionId: string;
  status: SessionStatus;
  candidateName: string;
  roleTitle: string;
  roleLevel: string;
  aiAssistancePolicy: string;
  consentRecorded: boolean;
  recordingConsentAt?: string;
  codeSnapshot: string;
  testResults: TestResult[];
} | {
  ok: false;
  status: number;
  error: string;
};

export type GuestReportPayload = {
  ok: true;
  candidateName: string;
  roleTitle: string;
  roleLevel: string;
  report: Report;
} | {
  ok: false;
  status: number;
  error: string;
};

export async function validateGuestInterviewToken(token: string): Promise<GuestInterviewPayload> {
  if (isDemoMode() && token === "demo-interview") {
    return {
      ok: true,
      sessionId: "demo-session",
      status: "scheduled",
      candidateName: demoState.candidates[0].name,
      roleTitle: demoState.roles[0].title,
      roleLevel: demoState.roles[0].level,
      aiAssistancePolicy: "restricted",
      consentRecorded: false,
      codeSnapshot: starterCode,
      testResults: [],
    };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return { ok: false, status: 404, error: "Interview link is invalid or unavailable." };
  }

  const tokenHash = hashInviteToken(token);
  const { data: session } = await admin
    .from("interview_sessions")
    .select(
      "id, workspace_id, candidate_id, role_id, status, guest_token_expires_at, ai_assistance_policy, recording_consent_at, code_snapshot, test_results"
    )
    .eq("guest_token_hash", tokenHash)
    .maybeSingle();

  if (!session) {
    await recordAuditLog({
      workspaceId: null,
      actorId: null,
      action: "interview_link.invalid",
      entityType: "interview_session",
      metadata: { reason: "not_found" },
    });
    return { ok: false, status: 404, error: "This interview link is invalid." };
  }

  if (session.status === "cancelled") {
    await recordAuditLog({
      workspaceId: session.workspace_id,
      actorId: null,
      action: "interview_link.revoked_attempt",
      entityType: "interview_session",
      entityId: session.id,
    });
    return { ok: false, status: 410, error: "This interview link has been revoked." };
  }

  if (
    session.status === "expired" ||
    new Date(session.guest_token_expires_at).getTime() < Date.now()
  ) {
    await recordAuditLog({
      workspaceId: session.workspace_id,
      actorId: null,
      action: "interview_link.expired_attempt",
      entityType: "interview_session",
      entityId: session.id,
    });
    return { ok: false, status: 410, error: "This interview link has expired." };
  }

  const [{ data: cand }, { data: role }] = await Promise.all([
    admin
      .from("candidates")
      .select("name, consent_at")
      .eq("id", session.candidate_id)
      .eq("workspace_id", session.workspace_id)
      .single(),
    admin
      .from("roles")
      .select("title, level")
      .eq("id", session.role_id)
      .eq("workspace_id", session.workspace_id)
      .single(),
  ]);

  await recordAuditLog({
    workspaceId: session.workspace_id,
    actorId: null,
    action: "interview_link.used",
    entityType: "interview_session",
    entityId: session.id,
  });

  return {
    ok: true,
    sessionId: session.id,
    status: (session.status as SessionStatus) ?? "scheduled",
    candidateName: cand?.name ?? "Candidate",
    roleTitle: role?.title ?? "Technical round",
    roleLevel: role?.level ?? "",
    aiAssistancePolicy: session.ai_assistance_policy ?? "restricted",
    consentRecorded: Boolean(session.recording_consent_at || cand?.consent_at),
    recordingConsentAt: session.recording_consent_at ?? cand?.consent_at ?? undefined,
    codeSnapshot: session.code_snapshot ?? starterCode,
    testResults: Array.isArray(session.test_results) ? (session.test_results as TestResult[]) : [],
  };
}

export async function validateReportShareToken(token: string): Promise<GuestReportPayload> {
  if (isDemoMode() && token === "demo-report") {
    const report = demoState.reports[0];
    const candidate = demoState.candidates.find((c) => c.id === report.candidateId);
    const role = demoState.roles.find((r) => r.id === report.roleId);
    return {
      ok: true,
      candidateName: candidate?.name ?? "Candidate",
      roleTitle: role?.title ?? "Role",
      roleLevel: role?.level ?? "",
      report,
    };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return { ok: false, status: 404, error: "Shared report link is invalid or unavailable." };
  }

  const tokenHash = hashInviteToken(token);
  const { data: share } = await admin
    .from("report_shares")
    .select("id, workspace_id, report_id, expires_at, revoked_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!share) {
    await recordAuditLog({
      workspaceId: null,
      actorId: null,
      action: "report_share.invalid",
      entityType: "report_share",
      metadata: { reason: "not_found" },
    });
    return { ok: false, status: 404, error: "This report link is invalid." };
  }

  if (share.revoked_at) {
    await recordAuditLog({
      workspaceId: share.workspace_id,
      actorId: null,
      action: "report_share.revoked_attempt",
      entityType: "report_share",
      entityId: share.id,
    });
    return { ok: false, status: 410, error: "This report link has been revoked." };
  }

  if (new Date(share.expires_at).getTime() < Date.now()) {
    await recordAuditLog({
      workspaceId: share.workspace_id,
      actorId: null,
      action: "report_share.expired_attempt",
      entityType: "report_share",
      entityId: share.id,
    });
    return { ok: false, status: 410, error: "This report link has expired." };
  }

  const { data: reportRow } = await admin
    .from("reports")
    .select(
      "id, workspace_id, candidate_id, role_id, overall, confidence, summary, evidence, strengths, gaps, follow_ups, claim_verification, rubric, decision, created_at, model_version, rubric_version"
    )
    .eq("id", share.report_id)
    .eq("workspace_id", share.workspace_id)
    .single();

  if (!reportRow) {
    return { ok: false, status: 404, error: "Report not found." };
  }

  const [{ data: cand }, { data: role }] = await Promise.all([
    admin
      .from("candidates")
      .select("name")
      .eq("id", reportRow.candidate_id)
      .eq("workspace_id", share.workspace_id)
      .single(),
    admin
      .from("roles")
      .select("title, level")
      .eq("id", reportRow.role_id)
      .eq("workspace_id", share.workspace_id)
      .single(),
  ]);

  await recordAuditLog({
    workspaceId: share.workspace_id,
    actorId: null,
    action: "report_share.used",
    entityType: "report_share",
    entityId: share.id,
  });

  return {
    ok: true,
    candidateName: cand?.name ?? "Candidate",
    roleTitle: role?.title ?? "Role",
    roleLevel: role?.level ?? "",
    report: mapReportRow(reportRow),
  };
}
