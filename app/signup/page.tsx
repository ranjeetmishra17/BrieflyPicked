"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { AuthSplitLayout } from "@/components/AuthSplitLayout";
import { getSupabaseBrowserClient, isDemoMode } from "@/lib/providers/supabase";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [workspaceType, setWorkspaceType] = useState<"agency" | "company">("agency");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const [resending, setResending] = useState(false);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("type");
    if (param === "company" || param === "agency") {
      setWorkspaceType(param);
    }
  }, []);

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

    const supabase = getSupabaseBrowserClient();
    if (!supabase || isDemoMode()) {
      setError(
        "Authentication is not configured on this deployment. Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY), and NEXT_PUBLIC_DEMO_MODE=false in your environment, then redeploy."
      );
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept the Terms of Service and Privacy Policy to continue.");
      return;
    }

    if (password.length < 10) {
      setError("Password must be at least 10 characters long.");
      return;
    }

    setLoading(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim(), workspace_type_intent: workspaceType },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    if (data.session) {
      const rawNext = new URLSearchParams(window.location.search).get("next") ?? "/app";
      const safeNext =
        rawNext.startsWith("/") && !rawNext.startsWith("//") && rawNext !== "/" ? rawNext : "/app";
      window.location.assign(safeNext);
      return;
    }

    setNotice("Check your email to confirm your account, then sign in.");
  }

  return (
    <AuthSplitLayout
      title="Create your account"
      subtitle="Start a hiring workspace for your agency or startup team."
    >
      <form className="card stack" onSubmit={handleSubmit}>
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
          <label>Account type</label>
          <div className="segmented" role="group" aria-label="Account type" style={{ width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr" }}>
            <button
              type="button"
              className={workspaceType === "agency" ? "active" : ""}
              onClick={() => setWorkspaceType("agency")}
            >
              Hiring agency
            </button>
            <button
              type="button"
              className={workspaceType === "company" ? "active" : ""}
              onClick={() => setWorkspaceType("company")}
            >
              Company
            </button>
          </div>
        </div>

        <div className="field">
          <label htmlFor="signup-password">Password</label>
          <div className="password-wrap">
            <input
              id="signup-password"
              className="input"
              type={showPassword ? "text" : "password"}
              required
              minLength={10}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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

        <label className="check text-xs muted">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            required
          />
          <span>
            I agree to the <Link href="/terms">Terms of Service</Link> and{" "}
            <Link href="/privacy">Privacy Policy</Link>.
          </span>
        </label>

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
    </AuthSplitLayout>
  );
}
