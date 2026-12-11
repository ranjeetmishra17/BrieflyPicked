import type {
  AiAssistancePolicy,
  Candidate,
  Client,
  Decision,
  InterviewSession,
  Offer,
  OfferStatus,
  OfferStatusEntry,
  Report,
  ReportDimension,
  Role,
  Rubric,
  SessionStatus,
  Stage,
  TestResult,
} from "@/lib/types";

const STAGE_TO_DB: Record<Stage, string> = {
  Applied: "applied",
  Screening: "screening",
  Technical: "technical",
  "Report Ready": "report_ready",
  Offer: "offer",
  Rejected: "rejected",
};

const DB_TO_STAGE: Record<string, Stage> = {
  applied: "Applied",
  screening: "Screening",
  technical: "Technical",
  report_ready: "Report Ready",
  offer: "Offer",
  rejected: "Rejected",
};

const DECISION_TO_DB: Record<Decision, string> = {
  Pending: "pending",
  Advance: "advance",
  Hold: "hold",
  Reject: "reject",
};

const DB_TO_DECISION: Record<string, Decision> = {
  pending: "Pending",
  advance: "Advance",
  hold: "Hold",
  reject: "Reject",
};

const OFFER_TO_DB: Record<OfferStatus, string> = {
  Draft: "draft",
  Sent: "sent",
  Accepted: "accepted",
  Declined: "declined",
  Expired: "expired",
};

const DB_TO_OFFER: Record<string, OfferStatus> = {
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  declined: "Declined",
  expired: "Expired",
};

const DB_TO_CONFIDENCE: Record<string, "High" | "Medium" | "Low"> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

export function toDbStage(stage: Stage): string {
  return STAGE_TO_DB[stage] ?? "applied";
}

export function fromDbStage(stage: string): Stage {
  return DB_TO_STAGE[stage] ?? "Applied";
}

export function toDbDecision(decision: Decision): string {
  return DECISION_TO_DB[decision] ?? "pending";
}

export function fromDbDecision(decision: string): Decision {
  return DB_TO_DECISION[decision] ?? "Pending";
}

export function toDbOfferStatus(status: OfferStatus): string {
  return OFFER_TO_DB[status] ?? "draft";
}

export function fromDbOfferStatus(status: string): OfferStatus {
  return DB_TO_OFFER[status] ?? "Draft";
}

export function mapClientRow(row: {
  id: string;
  workspace_id: string;
  name: string;
  contact_email: string | null;
}): Client {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    name: row.name,
    contactEmail: row.contact_email ?? "",
  };
}

export function mapRoleRow(row: {
  id: string;
  workspace_id: string;
  client_id: string | null;
  title: string;
  level: string | null;
  jd: string;
  skills: string[] | null;
}): Role {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    clientId: row.client_id ?? undefined,
    title: row.title,
    level: row.level ?? "Mid-level",
    jd: row.jd,
    skills: row.skills ?? [],
  };
}

export function mapCandidateRow(row: {
  id: string;
  workspace_id: string;
  role_id: string;
  name: string;
  email: string;
  stage: string;
  resume_claims: string[] | null;
  consent_at: string | null;
  resume_path?: string | null;
}): Candidate {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    roleId: row.role_id,
    name: row.name,
    email: row.email,
    stage: fromDbStage(row.stage),
    resumeClaims: row.resume_claims ?? [],
    consent: Boolean(row.consent_at),
    resumePath: row.resume_path ?? undefined,
  };
}

type StoredReportMeta = {
  promptVersion?: string;
  dimensions?: ReportDimension[];
  redFlags?: string[];
  recommendation?: Decision;
  overrideReason?: string;
  isDemo?: boolean;
};

export function serializeReportRubric(report: {
  rubric: Rubric;
  promptVersion?: string;
  dimensions?: ReportDimension[];
  redFlags?: string[];
  recommendation?: Decision;
  overrideReason?: string;
  isDemo?: boolean;
}): Record<string, unknown> {
  return {
    ...report.rubric,
    __meta: {
      promptVersion: report.promptVersion,
      dimensions: report.dimensions,
      redFlags: report.redFlags,
      recommendation: report.recommendation,
      overrideReason: report.overrideReason,
      isDemo: report.isDemo,
    } satisfies StoredReportMeta,
  };
}

export function mapReportRow(row: {
  id: string;
  workspace_id: string;
  candidate_id: string;
  role_id: string;
  overall: number;
  confidence: string;
  summary: string;
  evidence: unknown;
  strengths: unknown;
  gaps: unknown;
  follow_ups: unknown;
  claim_verification: unknown;
  rubric: unknown;
  decision: string;
  created_at: string;
  model_version: string;
  rubric_version: string;
}): Report {
  const defaultRubric: Rubric = {
    problem: 7,
    approach: 7,
    correctness: 7,
    edgeCases: 7,
    complexity: 7,
    codeQuality: 7,
    communication: 7,
  };
  const rawRubric =
    row.rubric && typeof row.rubric === "object"
      ? (row.rubric as Record<string, unknown>)
      : {};
  const meta =
    rawRubric.__meta && typeof rawRubric.__meta === "object"
      ? (rawRubric.__meta as StoredReportMeta)
      : {};

  const cleanRubric: Rubric = {
    problem: typeof rawRubric.problem === "number" ? rawRubric.problem : defaultRubric.problem,
    approach: typeof rawRubric.approach === "number" ? rawRubric.approach : defaultRubric.approach,
    correctness:
      typeof rawRubric.correctness === "number" ? rawRubric.correctness : defaultRubric.correctness,
    edgeCases: typeof rawRubric.edgeCases === "number" ? rawRubric.edgeCases : defaultRubric.edgeCases,
    complexity:
      typeof rawRubric.complexity === "number" ? rawRubric.complexity : defaultRubric.complexity,
    codeQuality:
      typeof rawRubric.codeQuality === "number" ? rawRubric.codeQuality : defaultRubric.codeQuality,
    communication:
      typeof rawRubric.communication === "number"
        ? rawRubric.communication
        : defaultRubric.communication,
  };

  const isDemo =
    typeof meta.isDemo === "boolean"
      ? meta.isDemo
      : row.model_version.toLowerCase().includes("demo");

  return {
    id: row.id,
    workspaceId: row.workspace_id,
    candidateId: row.candidate_id,
    roleId: row.role_id,
    shareToken: row.id,
    overall: Number(row.overall),
    confidence: DB_TO_CONFIDENCE[row.confidence] ?? "Medium",
    summary: row.summary,
    evidence: Array.isArray(row.evidence) ? (row.evidence as string[]) : [],
    strengths: Array.isArray(row.strengths) ? (row.strengths as string[]) : [],
    gaps: Array.isArray(row.gaps) ? (row.gaps as string[]) : [],
    followUps: Array.isArray(row.follow_ups) ? (row.follow_ups as string[]) : [],
    claimVerification: Array.isArray(row.claim_verification)
      ? (row.claim_verification as Report["claimVerification"])
      : [],
    rubric: cleanRubric,
    decision: fromDbDecision(row.decision),
    createdAt: row.created_at,
    modelVersion: row.model_version,
    rubricVersion: row.rubric_version,
    promptVersion: meta.promptVersion,
    dimensions: Array.isArray(meta.dimensions) ? meta.dimensions : undefined,
    redFlags: Array.isArray(meta.redFlags) ? meta.redFlags : undefined,
    recommendation: meta.recommendation,
    overrideReason: meta.overrideReason,
    isDemo,
  };
}

export function serializeOfferBody(meta: {
  startDate?: string;
  expiryDate?: string;
  statusHistory?: OfferStatusEntry[];
}): string {
  return JSON.stringify(meta);
}

export function mapOfferRow(row: {
  id: string;
  workspace_id: string;
  candidate_id: string;
  role_id: string;
  title: string;
  compensation: string | null;
  status: string;
  body?: string | null;
}): Offer {
  let meta: {
    startDate?: string;
    expiryDate?: string;
    statusHistory?: OfferStatusEntry[];
  } = {};
  if (row.body) {
    try {
      const parsed = JSON.parse(row.body) as typeof meta;
      if (parsed && typeof parsed === "object") meta = parsed;
    } catch {
      // ignore legacy plain-text body
    }
  }
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    candidateId: row.candidate_id,
    roleId: row.role_id,
    title: row.title,
    compensation: row.compensation ?? "To be confirmed",
    status: fromDbOfferStatus(row.status),
    startDate: meta.startDate,
    expiryDate: meta.expiryDate,
    statusHistory: Array.isArray(meta.statusHistory) ? meta.statusHistory : undefined,
  };
}

const DEFAULT_RUBRIC: Rubric = {
  problem: 0,
  approach: 0,
  correctness: 0,
  edgeCases: 0,
  complexity: 0,
  codeQuality: 0,
  communication: 0,
};

export function mapInterviewSessionRow(row: {
  id: string;
  workspace_id: string;
  candidate_id: string;
  role_id: string;
  interviewer_id?: string | null;
  status: string;
  ai_assistance_policy?: string | null;
  recording_consent_at?: string | null;
  transcription_consent_at?: string | null;
  code_snapshot?: string | null;
  notes?: string | null;
  rubric?: unknown;
  test_results?: unknown;
  created_at: string;
  updated_at: string;
}): InterviewSession {
  const validStatus: SessionStatus =
    row.status === "scheduled" ||
    row.status === "live" ||
    row.status === "completed" ||
    row.status === "cancelled" ||
    row.status === "expired"
      ? row.status
      : "scheduled";
  const policy: AiAssistancePolicy =
    row.ai_assistance_policy === "allowed" ||
    row.ai_assistance_policy === "restricted" ||
    row.ai_assistance_policy === "not_allowed"
      ? row.ai_assistance_policy
      : "restricted";

  return {
    id: row.id,
    workspaceId: row.workspace_id,
    candidateId: row.candidate_id,
    roleId: row.role_id,
    interviewerId: row.interviewer_id ?? undefined,
    status: validStatus,
    aiAssistancePolicy: policy,
    recordingConsentAt: row.recording_consent_at ?? undefined,
    transcriptionConsentAt: row.transcription_consent_at ?? undefined,
    codeSnapshot: row.code_snapshot ?? "",
    notes: row.notes ?? "",
    rubric:
      row.rubric && typeof row.rubric === "object"
        ? { ...DEFAULT_RUBRIC, ...(row.rubric as Partial<Rubric>) }
        : { ...DEFAULT_RUBRIC },
    testResults: Array.isArray(row.test_results) ? (row.test_results as TestResult[]) : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
