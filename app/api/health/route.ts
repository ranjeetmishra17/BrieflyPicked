import { NextResponse } from "next/server";
import { getSupabasePublicConfig, isDemoMode } from "@/lib/providers/supabase";

export function GET() {
  return NextResponse.json({
    ok: true,
    service: "brieflypicked-pilot",
    demoMode: isDemoMode(),
    supabaseConfigured: Boolean(getSupabasePublicConfig()),
  });
}
