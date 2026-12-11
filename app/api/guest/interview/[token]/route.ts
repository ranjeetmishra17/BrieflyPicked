import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isDemoMode } from "@/lib/providers/supabase";
import { recordAuditLog } from "@/lib/supabase/audit";
import { validateGuestInterviewToken } from "@/lib/supabase/guest-links";
import { createSupabaseAdminClient, hashInviteToken } from "@/lib/supabase/workspace";

import type { TestResult } from "@/lib/types";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`guest-interview:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  const { token } = await params;
  const result = await validateGuestInterviewToken(token);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`guest-consent:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  const { token } = await params;
  if (isDemoMode() && token === "demo-interview") {
    return NextResponse.json({ ok: true });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Unavailable" }, { status: 500 });
  }

  const tokenHash = hashInviteToken(token);
  const { data: session } = await admin
    .from("interview_sessions")
    .select("id, workspace_id, candidate_id, status, guest_token_expires_at, ai_assistance_policy")
    .eq("guest_token_hash", tokenHash)
    .maybeSingle();

  if (
    !session ||
    session.status === "cancelled" ||
    session.status === "expired" ||
    new Date(session.guest_token_expires_at).getTime() < Date.now()
  ) {
    return NextResponse.json({ error: "Interview link is invalid, expired, or revoked." }, { status: 410 });
  }

  const body = (await request.json().catch(() => null)) as {
    consent?: boolean;
    identityConfirmed?: boolean;
    aiRuleAcknowledged?: boolean;
  } | null;

  const now = new Date().toISOString();
  const nextStatus = session.status === "scheduled" ? "live" : session.status;

  await Promise.all([
    admin
      .from("candidates")
      .update({ consent_at: now, consent_version: "v1" })
      .eq("id", session.candidate_id)
      .eq("workspace_id", session.workspace_id),
    admin
      .from("interview_sessions")
      .update({
        status: nextStatus,
      })
      .eq("id", session.id)
      .eq("workspace_id", session.workspace_id),
    recordAuditLog({
      workspaceId: session.workspace_id,
      actorId: null,
      action: "interview_link.consent_recorded",
      entityType: "interview_session",
      entityId: session.id,
      metadata: {
        consent: body?.consent ?? true,
        identityConfirmed: body?.identityConfirmed ?? true,
        aiRuleAcknowledged: body?.aiRuleAcknowledged ?? true,
        aiAssistancePolicy: session.ai_assistance_policy,
        acknowledgedAt: now,
      },
    }),
  ]);

  return NextResponse.json({ ok: true, recordingConsentAt: now });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`guest-autosave:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  const { token } = await params;
  if (isDemoMode() && token === "demo-interview") {
    return NextResponse.json({ ok: true, savedAt: new Date().toISOString() });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Unavailable" }, { status: 500 });
  }

  const tokenHash = hashInviteToken(token);
  const { data: session } = await admin
    .from("interview_sessions")
    .select("id, workspace_id, status, guest_token_expires_at")
    .eq("guest_token_hash", tokenHash)
    .maybeSingle();

  if (
    !session ||
    session.status === "cancelled" ||
    session.status === "expired" ||
    new Date(session.guest_token_expires_at).getTime() < Date.now()
  ) {
    return NextResponse.json({ error: "Interview link is invalid, expired, or revoked." }, { status: 410 });
  }

  if (session.status === "completed") {
    return NextResponse.json(
      { error: "This interview session is completed and can no longer be edited." },
      { status: 409 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    codeSnapshot?: string;
    testResults?: TestResult[];
  } | null;

  const updates: Record<string, unknown> = {};
  if (typeof body?.codeSnapshot === "string") updates.code_snapshot = body.codeSnapshot;
  if (Array.isArray(body?.testResults)) updates.test_results = body.testResults;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No session updates provided." }, { status: 400 });
  }

  const { error } = await admin
    .from("interview_sessions")
    .update(updates)
    .eq("id", session.id)
    .eq("workspace_id", session.workspace_id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, savedAt: new Date().toISOString() });
}
