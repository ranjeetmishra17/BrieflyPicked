"use client";

import { useEffect, useState } from "react";
import { LandingPage } from "@/components/LandingPage";
import { getSupabaseBrowserClient, isDemoMode } from "@/lib/providers/supabase";

export default function HomePage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    if (isDemoMode()) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setIsAuthenticated(Boolean(data.user));
    });
  }, []);

  return (
    <LandingPage
      demoAvailable={isDemoMode()}
      isAuthenticated={isAuthenticated}
    />
  );
}
