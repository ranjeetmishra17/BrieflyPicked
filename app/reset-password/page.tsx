"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { AuthSplitLayout } from "@/components/AuthSplitLayout";
import { getSupabaseBrowserClient, isDemoMode } from "@/lib/providers/supabase";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    if (newPassword.length < 10) {
      setError("Password must be at least 10 characters long.");
      return;
    }
    setLoading(true);
    const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword });
    setLoading(false);
    if (updateErr) {
      setError(updateErr.message);
      return;
    }
    setNotice("Password updated. Redirecting to your workspace...");
    setTimeout(() => {
      window.location.assign("/app");
    }, 900);
  }

  return (
    <AuthSplitLayout
      title={hasSession ? "Set a new password" : "Reset your password"}
      subtitle={
        hasSession
          ? "Choose a new password for your BrieflyPicked account."
          : "Enter your work email and we will send a secure reset link."
      }
    >
      {hasSession ? (
        <form className="card stack" onSubmit={handleUpdatePassword}>
          {error && (
            <div className="auth-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          {notice && (
            <div className="notice" role="status">
              {notice}
            </div>
          )}
          <div className="field">
            <label htmlFor="new-password">New password</label>
            <div className="password-wrap">
              <input
                id="new-password"
                className="input"
                type={showPassword ? "text" : "password"}
                required
                minLength={10}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 10 characters"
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
            {loading ? "Updating..." : "Update password"}
          </button>
        </form>
      ) : (
        <form className="card stack" onSubmit={handleRequestReset}>
          {error && (
            <div className="auth-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>{error}</span>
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
    </AuthSplitLayout>
  );
}
