import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabase/workspace";

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    action?: string;
    hasWorkspaceId?: boolean;
    hasCandidateId?: boolean;
    hasSessionId?: boolean;
    hasRoleId?: boolean;
    isCompleted?: boolean;
    liveMode?: boolean;
  } | null;

  const action = typeof body?.action === "string" ? body.action.slice(0, 64) : "unknown";
  const commitSha = process.env.VERCEL_GIT_COMMIT_SHA
    ? process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7)
    : "local";

  console.info(
    `[ACTION CLICK] commit=${commitSha} action=${action} live=${Boolean(body?.liveMode)} ws=${Boolean(body?.hasWorkspaceId)} cand=${Boolean(body?.hasCandidateId)} sess=${Boolean(body?.hasSessionId)} role=${Boolean(body?.hasRoleId)} completed=${Boolean(body?.isCompleted)}`
  );

  return NextResponse.json({ ok: true, action, commitSha });
}
