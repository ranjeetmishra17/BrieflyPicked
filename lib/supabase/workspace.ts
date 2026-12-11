import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/providers/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type MemberRole = "owner" | "admin" | "recruiter" | "interviewer" | "client_viewer";

export const VALID_ROLES: MemberRole[] = [
  "owner",
  "admin",
  "recruiter",
  "interviewer",
  "client_viewer",
];

export function generateInviteToken(): string {
  return randomBytes(24).toString("base64url");
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isWorkspaceAdminRole(role: string | null | undefined): boolean {
  return role === "owner" || role === "admin";
}

export function canManageWorkspaceRole(role: string | null | undefined): boolean {
  return role === "owner" || role === "admin" || role === "recruiter" || role === "interviewer";
}

/** Server-only service-role client for invite acceptance after token verification. */
export function createSupabaseAdminClient() {
  const config = getSupabasePublicConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!config || !serviceKey) return null;
  return createClient(config.url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function getAuthenticatedContext() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { supabase, user };
}

export async function getServerMembership(workspaceId: string, userId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("workspace_members")
    .select("workspace_id, user_id, role, client_id")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();
  return data;
}
