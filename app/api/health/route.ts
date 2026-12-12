import { NextResponse } from "next/server";
import { getAiProviderConfig } from "@/lib/providers/ai";
import { getCodeExecutionConfig } from "@/lib/providers/code-execution";
import { getEmailProviderConfig } from "@/lib/providers/email";
import { getSupabasePublicConfig, isDemoMode } from "@/lib/providers/supabase";
import { getVideoProviderConfig } from "@/lib/providers/video";

export function GET() {
  const supabase = Boolean(getSupabasePublicConfig());
  const commitSha = process.env.VERCEL_GIT_COMMIT_SHA
    ? process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7)
    : "local";
  const environment = process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "local";
  return NextResponse.json({
    ok: true,
    service: "brieflypicked-pilot",
    commitSha,
    environment,
    demoMode: isDemoMode(),
    supabaseConfigured: supabase,
    providers: {
      supabase,
      ai: getAiProviderConfig().configured,
      email: getEmailProviderConfig().configured,
      video: getVideoProviderConfig().configured,
      codeExecution: getCodeExecutionConfig().configured,
    },
  });
}
