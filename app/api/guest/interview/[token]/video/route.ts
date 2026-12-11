import { NextResponse } from "next/server";
import { issueLiveKitJoinToken } from "@/lib/providers/video";
import { isDemoMode } from "@/lib/providers/supabase";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/supabase/audit";
import { createSupabaseAdminClient, hashInviteToken } from "@/lib/supabase/workspace";

async function loadValidatedGuestSession(token: string) {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return { error: NextResponse.json({ error: "Unavailable" }, { status: 500 }) };
  }
  const tokenHash = hashInviteToken(token);
  const { data: session } = await admin
    .from("interview_sessions")
    .select(
      "id, workspace_id, candidate_id, status, guest_token_expires_at, recording_consent_at"
    )
    .eq("guest_token_hash", tokenHash)
    .maybeSingle();

  if (!session) {
    return { error: NextResponse.json({ error: "This interview link is invalid." }, { status: 404 }) };
  }
  if (
    session.status === "cancelled" ||
    session.status === "expired" ||
    new Date(session.guest_token_expires_at).getTime() < Date.now()
  ) {
    return {
      error: NextResponse.json(
        { error: "Interview link is invalid, expired, or revoked." },
        { status: 410 }
      ),
    };
  }
  if (session.status === "completed") {
    return {
      error: NextResponse.json(
        { error: "This interview session is completed." },
        { status: 409 }
      ),
    };
  }
  return { admin, session };
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`guest-video:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  const { token } = await params;
  if (isDemoMode() && token === "demo-interview") {
    return NextResponse.json({
      ...issueLiveKitJoinToken({
        sessionId: "demo-session",
        participantIdentity: "candidate:demo",
        participantName: "Candidate",
        recordingConsentAt: null,
      }),
      recordingConsentAt: null,
    });
  }

  const loaded = await loadValidatedGuestSession(token);
  if ("error" in loaded) return loaded.error;

  const { admin, session } = loaded;
  const { data: cand } = await admin
    .from("candidates")
    .select("name")
    .eq("id", session.candidate_id)
    .eq("workspace_id", session.workspace_id)
    .maybeSingle();

  const video = issueLiveKitJoinToken({
    sessionId: session.id,
    participantIdentity: `candidate:${session.candidate_id}`,
    participantName: cand?.name ?? "Candidate",
    recordingConsentAt: session.recording_consent_at,
  });

  await recordAuditLog({
    workspaceId: session.workspace_id,
    actorId: null,
    action: "video.guest_token_requested",
    entityType: "interview_session",
    entityId: session.id,
    metadata: { configured: video.configured, roomName: video.roomName },
  });

  return NextResponse.json(
    {
      ...video,
      recordingConsentAt: session.recording_consent_at ?? null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`guest-recording-consent:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  const { token } = await params;
  const body = (await request.json().catch(() => null)) as {
    action?: "grant_recording_consent" | "withdraw_recording_consent";
  } | null;

  if (
    body?.action !== "grant_recording_consent" &&
    body?.action !== "withdraw_recording_consent"
  ) {
    return NextResponse.json({ error: "Invalid recording consent action." }, { status: 400 });
  }

  if (isDemoMode() && token === "demo-interview") {
    const granted = body.action === "grant_recording_consent";
    return NextResponse.json({
      ok: true,
      recordingActive: granted,
      recordingConsentAt: granted ? new Date().toISOString() : null,
    });
  }

  const loaded = await loadValidatedGuestSession(token);
  if ("error" in loaded) return loaded.error;

  const { admin, session } = loaded;
  const granted = body.action === "grant_recording_consent";
  const now = granted ? new Date().toISOString() : null;

  const { error } = await admin
    .from("interview_sessions")
    .update({
      recording_consent_at: now,
      transcription_consent_at: now,
    })
    .eq("id", session.id)
    .eq("workspace_id", session.workspace_id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await recordAuditLog({
    workspaceId: session.workspace_id,
    actorId: null,
    action: granted
      ? "video.recording_consent_granted"
      : "video.recording_consent_withdrawn",
    entityType: "interview_session",
    entityId: session.id,
    metadata: { recordingActive: granted, timestamp: now },
  });

  return NextResponse.json(
    {
      ok: true,
      recordingActive: granted,
      recordingConsentAt: now,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
