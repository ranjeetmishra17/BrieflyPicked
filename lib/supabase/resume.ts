export const RESUME_BUCKET = "resumes";
export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
export const SIGNED_URL_TTL_SECONDS = 60;

const ALLOWED_EXTENSIONS = new Set([".pdf", ".doc", ".docx"]);
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export function validateResumeFile(file: File): string | null {
  if (!file || file.size <= 0) {
    return "Please select a non-empty resume file.";
  }
  if (file.size > MAX_RESUME_BYTES) {
    return "Resume file must be 5 MB or smaller.";
  }
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = Array.from(ALLOWED_EXTENSIONS).some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExt) {
    return "Only PDF, DOC, and DOCX files are allowed.";
  }
  if (file.type && !ALLOWED_MIME_TYPES.has(file.type)) {
    return "Invalid file MIME type. Only PDF, DOC, and DOCX are allowed.";
  }
  return null;
}

export function buildResumeStoragePath(
  workspaceId: string,
  candidateId: string,
  originalName: string
): string {
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${workspaceId}/${candidateId}/${Date.now()}-${safeName}`;
}
