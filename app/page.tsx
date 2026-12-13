"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LandingPage } from "@/components/LandingPage";
import { getSupabaseBrowserClient, isDemoMode } from "@/lib/providers/supabase";

export default function HomePage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    router.prefetch("/app");
    if (isDemoMode()) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setIsAuthenticated(Boolean(data.user));
    });
  }, [router]);

  return (
    <LandingPage
      demoAvailable={isDemoMode()}
      isAuthenticated={isAuthenticated}
    />
  );
}
