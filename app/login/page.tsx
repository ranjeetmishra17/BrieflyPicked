"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { getSupabaseBrowserClient, isDemoMode } from "@/lib/providers/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const errParam = new URLSearchParams(window.location.search).get("error");
    if (errParam === "auth_callback_failed") {
      setError("Verification or reset link expired or is invalid. Please try again.");
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (isDemoMode()) {
      router.push("/");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase is not configured. Check your .env.local settings.");
      return;
    }

    setLoading(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    const rawNext = new URLSearchParams(window.location.search).get("next") ?? "/";
    const safeNext = rawNext.startsWith("/") ? rawNext : "/";
    window.location.assign(safeNext);
  }

  return (
    <main className="public-shell" style={{ maxWidth: 440, paddingTop: 64 }}>
      <div className="stack" style={{ gap: 24 }}>
        <div className="stack" style={{ gap: 8 }}>
          <Logo />
          <h1 style={{ fontSize: 22, marginTop: 8 }}>Sign in to BrieflyPicked</h1>
          <p className="muted text-sm">
            Access your hiring pipeline, technical interview room, and evidence reports.
          </p>
        </div>

        <form className="card stack" onSubmit={handleSubmit}>
          {error && (
            <div className="notice" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              className="input"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </div>

          <div className="field">
            <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
              <label htmlFor="login-password">Password</label>
              <Link href="/reset-password" className="text-xs muted">
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              className="input"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="muted text-sm" style={{ textAlign: "center" }}>
          New to BrieflyPicked? <Link href="/signup">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
