export type WorkspaceType = "agency" | "company";
export type Stage = "Applied" | "Screening" | "Technical" | "Report Ready" | "Offer" | "Rejected";
export type Decision = "Advance" | "Hold" | "Reject" | "Pending";
export type OfferStatus = "Draft" | "Sent" | "Accepted" | "Declined" | "Expired";
export type SessionStatus = "scheduled" | "live" | "completed" | "cancelled" | "expired";
export type AiAssistancePolicy = "allowed" | "restricted" | "not_allowed";

export interface Workspace { id: string; name: string; type: WorkspaceType; }
export interface Client { id: string; workspaceId: string; name: string; contactEmail: string; }
export interface Role { id: string; workspaceId: string; clientId?: string; title: string; level: string; jd: string; skills: string[]; }
export interface Candidate { id: string; workspaceId: string; roleId: string; name: string; email: string; stage: Stage; resumeClaims: string[]; consent: boolean; resumePath?: string; }
export interface Rubric { problem: number; approach: number; correctness: number; edgeCases: number; complexity: number; codeQuality: number; communication: number; }
export interface TestResult { name: string; passed: boolean; detail: string; }
export interface InterviewSession {
  id: string;
  workspaceId: string;
  candidateId: string;
  roleId: string;
  interviewerId?: string;
  status: SessionStatus;
  aiAssistancePolicy: AiAssistancePolicy;
  recordingConsentAt?: string;
  transcriptionConsentAt?: string;
  codeSnapshot: string;
  notes: string;
  rubric: Rubric;
  testResults: TestResult[];
  createdAt: string;
  updatedAt: string;
}
export interface ReportDimension {
  key: string;
  label: string;
  score: number;
  evidence: string;
  confidence: "High" | "Medium" | "Low";
}
export interface ResumeClaimsExtraction {
  skills: string[];
  projects: string[];
  followUpAreas: string[];
  claims: string[];
  promptVersion: string;
  modelName: string;
  isDemoFallback: boolean;
}
export interface Report {
  id: string; workspaceId: string; candidateId: string; roleId: string; shareToken: string;
  overall: number; confidence: "High" | "Medium" | "Low"; summary: string;
  evidence: string[]; strengths: string[]; gaps: string[]; followUps: string[];
  redFlags?: string[];
  dimensions?: ReportDimension[];
  claimVerification: { claim: string; status: "Evidenced" | "Partly evidenced" | "Not evidenced"; evidence: string }[];
  rubric: Rubric; decision: Decision; createdAt: string; modelVersion: string; rubricVersion: string;
  promptVersion?: string;
  recommendation?: Decision;
  overrideReason?: string;
  isDemo?: boolean;
}
export interface OfferStatusEntry { status: OfferStatus; at: string; }
export interface Offer {
  id: string;
  workspaceId: string;
  candidateId: string;
  roleId: string;
  title: string;
  compensation: string;
  status: OfferStatus;
  startDate?: string;
  expiryDate?: string;
  statusHistory?: OfferStatusEntry[];
}
export interface AuditEvent {
  id: string;
  action: string;
  entityType: string;
  createdAt: string;
}
export interface DemoState {
  workspace: Workspace; clients: Client[]; roles: Role[]; candidates: Candidate[]; reports: Report[]; offers: Offer[];
}
