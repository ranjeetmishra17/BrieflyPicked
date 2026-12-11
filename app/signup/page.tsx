"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { getSupabaseBrowserClient, isDemoMode } from "@/lib/providers/supabase";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const [resending, setResending] = useState(false);

  async function handleResendConfirmation() {
    if (!email.trim()) {
      setError("Enter your work email first.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setResending(true);
    const { error: resendErr } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setResending(false);
    if (resendErr) {
      setError(resendErr.message);
      return;
    }
    setNotice("Verification email resent. Check your inbox.");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");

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
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    if (data.session) {
      const rawNext = new URLSearchParams(window.location.search).get("next") ?? "/";
      const safeNext = rawNext.startsWith("/") ? rawNext : "/";
      window.location.assign(safeNext);
      return;
    }

    setNotice("Check your email to confirm your account, then sign in.");
  }

  return (
    <main className="public-shell" style={{ maxWidth: 440, paddingTop: 64 }}>
      <div className="stack" style={{ gap: 24 }}>
        <div className="stack" style={{ gap: 8 }}>
          <Logo />
          <h1 style={{ fontSize: 22, marginTop: 8 }}>Create your account</h1>
          <p className="muted text-sm">
            Start a hiring workspace for your agency or startup team.
          </p>
        </div>

        <form className="card stack" onSubmit={handleSubmit}>
          {error && (
            <div className="notice" role="alert">
              {error}
            </div>
          )}
          {notice && (
            <div className="notice" role="status">
              {notice}
            </div>
          )}

          <div className="field">
            <label htmlFor="signup-name">Full name</label>
            <input
              id="signup-name"
              className="input"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Rivera"
            />
          </div>

          <div className="field">
            <label htmlFor="signup-email">Work email</label>
            <input
              id="signup-email"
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
            <label htmlFor="signup-password">Password</label>
            <input
              id="signup-password"
              className="input"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
            />
          </div>

          <button type="submit" className="btn" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
          </button>

          {notice && (
            <button
              type="button"
              className="btn secondary sm"
              disabled={resending}
              onClick={() => void handleResendConfirmation()}
            >
              {resending ? "Resending..." : "Resend verification email"}
            </button>
          )}
        </form>

        <p className="muted text-sm" style={{ textAlign: "center" }}>
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
