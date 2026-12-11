/**
 * Provider boundaries for production.
 *
 * Demo mode intentionally does not call external services. Each interface
 * below is the contract a real adapter must implement after accounts,
 * credentials, pricing, and data-processing terms are approved.
 */
export interface AuthProvider {
  signIn(email: string, password: string): Promise<{ userId: string }>;
  signOut(): Promise<void>;
}

export interface StorageProvider {
  uploadPrivateResume(path: string, file: File): Promise<{ path: string }>;
  createSignedUrl(path: string, expiresInSeconds: number): Promise<string>;
}

export interface AiProvider {
  extractResumeClaims(resumeText: string): Promise<string[]>;
  generateLogicReport(input: unknown): Promise<unknown>;
}

export interface EmailProvider {
  sendInterviewInvite(to: string, interviewUrl: string): Promise<void>;
  sendReportShare(to: string, reportUrl: string): Promise<void>;
}

export interface VideoProvider {
  createRoom(sessionId: string): Promise<{ roomUrl: string }>;
  createCandidateToken(sessionId: string, candidateId: string): Promise<string>;
}

export interface CodeExecutionProvider {
  run(input: { language: "javascript" | "python"; code: string; tests: unknown[] }): Promise<unknown>;
}

export class ProviderNotConfiguredError extends Error {
  constructor(provider: string) {
    super(`${provider} is not configured. Demo mode is active; add credentials and implement the adapter before production use.`);
    this.name = "ProviderNotConfiguredError";
  }
}

export const providerStatus = [
  { name: "Supabase Auth/DB/Storage", status: "Schema ready; account + env vars needed" },
  { name: "AI report/resume parsing", status: "Interface + demo generator; provider needed" },
  { name: "Transactional email", status: "Interface only; provider needed" },
  { name: "Video", status: "Interface only; LiveKit/Daily decision needed" },
  { name: "Code execution", status: "Browser demo runner; isolated sandbox needed" },
] as const;
