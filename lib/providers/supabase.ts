import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ProviderNotConfiguredError } from "./index";

let browserClient: SupabaseClient | null = null;

export function getSupabasePublicConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key || (!url.startsWith("https://") && !url.startsWith("http://"))) return null;
  return { url, key };
}

/** Returns null in demo mode or when Supabase env vars are absent; throws only when explicitly required. */
export function getSupabaseBrowserClient(required = false): SupabaseClient | null {
  const config = getSupabasePublicConfig();
  if (!config) {
    if (required) throw new ProviderNotConfiguredError("Supabase");
    return null;
  }
  browserClient ??= createBrowserClient(config.url, config.key);
  return browserClient;
}

export function isDemoMode(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return true;
  if (!getSupabasePublicConfig()) return true;
  return false;
}
