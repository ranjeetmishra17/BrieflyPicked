import { NextResponse } from "next/server";
import { executeInSandbox, type SupportedLanguage } from "@/lib/providers/code-execution";
import { isDemoMode } from "@/lib/providers/supabase";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/supabase/audit";
import { createSupabaseAdminClient, hashInviteToken } from "@/lib/supabase/workspace";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`guest-execute:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  const { token } = await params;
  const body = (await request.json().catch(() => null)) as {
    code?: string;
    language?: SupportedLanguage;
  } | null;

  const code = typeof body?.code === "string" ? body.code : "";
  const language: SupportedLanguage = body?.language === "python" ? "python" : "javascript";
  if (!code.trim()) {
    return NextResponse.json({ error: "Code is required." }, { status: 400 });
  }

  if (isDemoMode() && token === "demo-interview") {
    return NextResponse.json({
      configured: false,
      mode: "demo",
      provider: "unconfigured",
      setupHint: "Demo mode uses the browser runner.",
    });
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
    return NextResponse.json({ error: "This interview session is completed." }, { status: 409 });
  }

  let result: Awaited<ReturnType<typeof executeInSandbox>>;
  try {
    result = await executeInSandbox({ language, code });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Sandbox execution failed.";
    console.error("[GUEST CODE EXECUTION FAILED]", msg);
    return NextResponse.json({ error: msg.slice(0, 260) }, { status: 502 });
  }
  if (!result.configured) {
    return NextResponse.json(result);
  }

  await Promise.all([
    admin
      .from("interview_sessions")
      .update({
        code_snapshot: code,
        test_results: result.tests,
      })
      .eq("id", session.id)
      .eq("workspace_id", session.workspace_id),
    recordAuditLog({
      workspaceId: session.workspace_id,
      actorId: null,
      action: "code.guest_executed",
      entityType: "interview_session",
      entityId: session.id,
      metadata: {
        provider: result.provider,
        language,
        timedOut: result.timedOut,
        passedCount: result.tests.filter((t) => t.passed).length,
      },
    }),
  ]);

  return NextResponse.json(result);
}
