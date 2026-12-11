"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { getSupabaseBrowserClient } from "@/lib/providers/supabase";

export default function AcceptInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [checkedAuth, setCheckedAuth] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setCheckedAuth(true);
      return;
    }
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
      setCheckedAuth(true);
    });
  }, []);

  async function acceptInvite() {
    setError("");
    setLoading(true);
    const res = await fetch("/api/invites/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Unable to accept invite.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="public-shell" style={{ maxWidth: 460, paddingTop: 64 }}>
      <div className="stack" style={{ gap: 24 }}>
        <div className="stack" style={{ gap: 8 }}>
          <Logo />
          <h1 style={{ fontSize: 22, marginTop: 8 }}>Workspace invitation</h1>
          <p className="muted text-sm">
            Accept this invitation to join the BrieflyPicked hiring workspace.
          </p>
        </div>

        <section className="card stack">
          {error && (
            <div className="notice" role="alert">
              {error}
            </div>
          )}

          {!checkedAuth ? (
            <p className="muted text-sm">Checking session...</p>
          ) : !userEmail ? (
            <div className="stack">
              <p className="muted text-sm">Sign in or create an account to accept this invite.</p>
              <div className="row wrap">
                <Link className="btn" href={`/login?next=/invite/${token}`}>
                  Sign in
                </Link>
                <Link className="btn secondary" href={`/signup?next=/invite/${token}`}>
                  Create account
                </Link>
              </div>
            </div>
          ) : (
            <div className="stack">
              <p className="text-sm">
                Signed in as <strong>{userEmail}</strong>
              </p>
              <button type="button" className="btn" onClick={acceptInvite} disabled={loading}>
                {loading ? "Joining workspace..." : "Accept invitation"}
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
