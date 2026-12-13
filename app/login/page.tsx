"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { AuthSplitLayout } from "@/components/AuthSplitLayout";
import { getSupabaseBrowserClient, isDemoMode } from "@/lib/providers/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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

    const supabase = getSupabaseBrowserClient();
    if (!supabase || isDemoMode()) {
      setError(
        "Authentication is not configured on this deployment. Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY), and NEXT_PUBLIC_DEMO_MODE=false in your environment, then redeploy."
      );
      return;
    }

    setLoading(true);
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    if (!data.session && !data.user) {
      setError("Sign in failed: no active session was returned. Please try again.");
      return;
    }

    const rawNext = new URLSearchParams(window.location.search).get("next") ?? "/app";
    const safeNext =
      rawNext.startsWith("/") && !rawNext.startsWith("//") && rawNext !== "/" ? rawNext : "/app";
    window.location.assign(safeNext);
  }

  return (
    <AuthSplitLayout
      title="Sign in to BrieflyPicked"
      subtitle="Access your hiring pipeline, technical interview room, and evidence reports."
    >
      <form className="card stack" onSubmit={handleSubmit}>
        {error && (
          <div className="auth-error" role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <span>{error}</span>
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
          <div className="password-wrap">
            <input
              id="login-password"
              className="input"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button type="submit" className="btn" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="muted text-sm" style={{ textAlign: "center" }}>
        New to BrieflyPicked? <Link href="/signup">Create an account</Link>
      </p>
    </AuthSplitLayout>
  );
}
