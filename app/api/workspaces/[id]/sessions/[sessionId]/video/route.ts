import { NextResponse } from "next/server";
import { issueLiveKitJoinToken } from "@/lib/providers/video";
import { recordAuditLog } from "@/lib/supabase/audit";
import {
  canManageWorkspaceRole,
  getAuthenticatedContext,
  getServerMembership,
} from "@/lib/supabase/workspace";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; sessionId: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: workspaceId, sessionId } = await params;
  const membership = await getServerMembership(workspaceId, ctx.user.id);
  if (!membership || !canManageWorkspaceRole(membership.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: session } = await ctx.supabase
    .from("interview_sessions")
    .select("id, status, recording_consent_at")
    .eq("id", sessionId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!session) {
    return NextResponse.json({ error: "Interview session not found in workspace." }, { status: 404 });
  }
  if (session.status === "cancelled" || session.status === "expired") {
    return NextResponse.json(
      { error: "Cannot join video for a cancelled or expired session." },
      { status: 410 }
    );
  }

  const video = issueLiveKitJoinToken({
    sessionId: session.id,
    participantIdentity: `interviewer:${ctx.user.id}`,
    participantName: ctx.user.email ?? "Interviewer",
    recordingConsentAt: session.recording_consent_at,
  });

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: "video.interviewer_token_requested",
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
