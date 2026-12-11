"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import type { WorkspaceType } from "@/lib/types";

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState<WorkspaceType>("agency");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Workspace name is required.");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), type }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Failed to create workspace.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="public-shell" style={{ maxWidth: 520, paddingTop: 64 }}>
      <div className="stack" style={{ gap: 24 }}>
        <div className="stack" style={{ gap: 8 }}>
          <Logo />
          <h1 style={{ fontSize: 22, marginTop: 8 }}>Create your workspace</h1>
          <p className="muted text-sm">
            Choose how your team hires. You will be added as the workspace owner.
          </p>
        </div>

        <form className="card stack" onSubmit={handleCreate}>
          {error && (
            <div className="notice" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="ws-name">Workspace name</label>
            <input
              id="ws-name"
              className="input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Northstar Recruiting or Acme Corp"
            />
          </div>

          <div className="field">
            <label>Workspace type</label>
            <div className="grid grid-2">
              <button
                type="button"
                className={type === "agency" ? "btn" : "btn secondary"}
                onClick={() => setType("agency")}
              >
                Hiring agency
              </button>
              <button
                type="button"
                className={type === "company" ? "btn" : "btn secondary"}
                onClick={() => setType("company")}
              >
                Startup / company
              </button>
            </div>
            <p className="muted text-xs" style={{ marginTop: 4 }}>
              {type === "agency"
                ? "Includes a client layer to organize roles and share reports per client."
                : "Direct hiring workflow without a client layer."}
            </p>
          </div>

          <button type="submit" className="btn" disabled={loading}>
            {loading ? "Creating workspace..." : "Create workspace"}
          </button>
        </form>
      </div>
    </main>
  );
}
