"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { getSupabaseBrowserClient, isDemoMode } from "@/lib/providers/supabase";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [hasSession, setHasSession] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (isDemoMode()) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setHasSession(true);
    });
  }, []);

  async function handleRequestReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (isDemoMode()) {
      setError("Password reset is unavailable in demo mode.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication service is not configured.");
      return;
    }
    setLoading(true);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    if (resetErr) {
      setError(resetErr.message);
      return;
    }
    setNotice("Check your email for a password reset link.");
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword });
    setLoading(false);
    if (updateErr) {
      setError(updateErr.message);
      return;
    }
    setNotice("Password updated. Redirecting to your workspace...");
    setTimeout(() => {
      window.location.assign("/");
    }, 900);
  }

  return (
    <main className="public-shell" style={{ maxWidth: 440, paddingTop: 64 }}>
      <div className="stack" style={{ gap: 24 }}>
        <div className="stack" style={{ gap: 8 }}>
          <Logo />
          <h1 style={{ fontSize: 22, marginTop: 8 }}>
            {hasSession ? "Set a new password" : "Reset your password"}
          </h1>
          <p className="muted text-sm">
            {hasSession
              ? "Choose a new password for your BrieflyPicked account."
              : "Enter your work email and we will send a secure reset link."}
          </p>
        </div>

        {hasSession ? (
          <form className="card stack" onSubmit={handleUpdatePassword}>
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
              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                className="input"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </div>
            <button type="submit" className="btn" disabled={loading}>
              {loading ? "Updating..." : "Update password"}
            </button>
          </form>
        ) : (
          <form className="card stack" onSubmit={handleRequestReset}>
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
              <label htmlFor="reset-email">Work email</label>
              <input
                id="reset-email"
                className="input"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </div>
            <button type="submit" className="btn" disabled={loading}>
              {loading ? "Sending link..." : "Send reset link"}
            </button>
          </form>
        )}

        <p className="muted text-sm" style={{ textAlign: "center" }}>
          <Link href="/login">Back to sign in</Link>
        </p>
      </div>
    </main>
  );
}
