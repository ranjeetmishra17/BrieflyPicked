import { NextResponse } from "next/server";
import { executeInSandbox, type SupportedLanguage } from "@/lib/providers/code-execution";
import { recordAuditLog } from "@/lib/supabase/audit";
import {
  canManageWorkspaceRole,
  getAuthenticatedContext,
  getServerMembership,
} from "@/lib/supabase/workspace";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; sessionId: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: workspaceId, sessionId } = await params;
  const membership = await getServerMembership(workspaceId, ctx.user.id);
  if (!membership || !canManageWorkspaceRole(membership.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    code?: string;
    language?: SupportedLanguage;
  } | null;

  const code = typeof body?.code === "string" ? body.code : "";
  const language: SupportedLanguage = body?.language === "python" ? "python" : "javascript";
  if (!code.trim()) {
    return NextResponse.json({ error: "Code is required." }, { status: 400 });
  }

  const { data: session } = await ctx.supabase
    .from("interview_sessions")
    .select("id, status")
    .eq("id", sessionId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!session) {
    return NextResponse.json({ error: "Interview session not found in workspace." }, { status: 404 });
  }
  if (session.status === "completed") {
    return NextResponse.json(
      { error: "Completed interview sessions are immutable." },
      { status: 409 }
    );
  }

  let result: Awaited<ReturnType<typeof executeInSandbox>>;
  try {
    result = await executeInSandbox({ language, code });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Sandbox execution failed.";
    console.error("[CODE EXECUTION FAILED]", msg);
    return NextResponse.json({ error: msg.slice(0, 260) }, { status: 502 });
  }
  if (!result.configured) {
    return NextResponse.json(result);
  }

  const { error: saveError } = await ctx.supabase
    .from("interview_sessions")
    .update({
      code_snapshot: code,
      test_results: result.tests,
    })
    .eq("id", session.id)
    .eq("workspace_id", workspaceId);

  if (saveError) {
    return NextResponse.json({ error: saveError.message }, { status: 500 });
  }

  await recordAuditLog({
    workspaceId,
    actorId: ctx.user.id,
    action: "code.executed",
    entityType: "interview_session",
    entityId: session.id,
    metadata: {
      provider: result.provider,
      language,
      timedOut: result.timedOut,
      passedCount: result.tests.filter((t) => t.passed).length,
      totalCount: result.tests.length,
    },
  });

  return NextResponse.json(result);
}
