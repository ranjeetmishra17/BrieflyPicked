import { NextResponse } from "next/server";
import {
  mapCandidateRow,
  mapClientRow,
  mapInterviewSessionRow,
  mapOfferRow,
  mapReportRow,
  mapRoleRow,
} from "@/lib/supabase/mappers";
import { getAuthenticatedContext, getServerMembership } from "@/lib/supabase/workspace";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: workspaceId } = await params;
  const membership = await getServerMembership(workspaceId, ctx.user.id);
  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: workspace, error: wsError } = await ctx.supabase
    .from("workspaces")
    .select("id, name, type")
    .eq("id", workspaceId)
    .single();

  if (wsError || !workspace) {
    return NextResponse.json({ error: wsError?.message ?? "Workspace not found" }, { status: 404 });
  }

  const isAgency = workspace.type === "agency";
  const isClientViewer = membership.role === "client_viewer";

  const [clientsRes, rolesRes, candidatesRes, sessionsRes, reportsRes, offersRes, auditRes] = await Promise.all([
    isAgency
      ? ctx.supabase
          .from("clients")
          .select("id, workspace_id, name, contact_email")
          .eq("workspace_id", workspaceId)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [], error: null }),
    ctx.supabase
      .from("roles")
      .select("id, workspace_id, client_id, title, level, jd, skills")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: true }),
    ctx.supabase
      .from("candidates")
      .select("id, workspace_id, role_id, name, email, stage, resume_claims, consent_at, resume_path")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: true }),
    ctx.supabase
      .from("interview_sessions")
      .select(
        "id, workspace_id, candidate_id, role_id, interviewer_id, status, ai_assistance_policy, recording_consent_at, transcription_consent_at, code_snapshot, notes, rubric, test_results, created_at, updated_at"
      )
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false }),
    ctx.supabase
      .from("reports")
      .select(
        "id, workspace_id, candidate_id, role_id, overall, confidence, summary, evidence, strengths, gaps, follow_ups, claim_verification, rubric, decision, created_at, model_version, rubric_version"
      )
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false }),
    ctx.supabase
      .from("offers")
      .select("id, workspace_id, candidate_id, role_id, title, compensation, status, body")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false }),
    membership.role === "owner" || membership.role === "admin"
      ? ctx.supabase
          .from("audit_logs")
          .select("id, action, entity_type, created_at")
          .eq("workspace_id", workspaceId)
          .order("created_at", { ascending: false })
          .limit(20)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const firstError =
    clientsRes.error ??
    rolesRes.error ??
    candidatesRes.error ??
    sessionsRes.error ??
    reportsRes.error ??
    offersRes.error;
  if (firstError) {
    return NextResponse.json({ error: firstError.message }, { status: 500 });
  }

  let clients = (clientsRes.data ?? []).map(mapClientRow);
  let roles = (rolesRes.data ?? []).map(mapRoleRow);
  let candidates = (candidatesRes.data ?? []).map(mapCandidateRow);
  let sessions = (sessionsRes.data ?? []).map(mapInterviewSessionRow);
  let reports = (reportsRes.data ?? []).map(mapReportRow);
  let offers = (offersRes.data ?? []).map(mapOfferRow);

  if (isClientViewer) {
    const allowedClientId = membership.client_id;
    clients = allowedClientId ? clients.filter((c) => c.id === allowedClientId) : [];
    roles = allowedClientId ? roles.filter((r) => r.clientId === allowedClientId) : [];
    const allowedRoleIds = new Set(roles.map((r) => r.id));
    candidates = candidates.filter((c) => allowedRoleIds.has(c.roleId));
    sessions = sessions.filter((s) => allowedRoleIds.has(s.roleId));
    reports = reports.filter((r) => allowedRoleIds.has(r.roleId));
    offers = offers.filter((o) => allowedRoleIds.has(o.roleId));
  }

  const auditLogs = (auditRes?.data ?? []).map((row) => ({
    id: row.id,
    action: row.action,
    entityType: row.entity_type,
    createdAt: row.created_at,
  }));

  return NextResponse.json({
    workspace,
    role: membership.role,
    clients,
    roles,
    candidates,
    sessions,
    reports,
    offers,
    auditLogs,
  });
}
