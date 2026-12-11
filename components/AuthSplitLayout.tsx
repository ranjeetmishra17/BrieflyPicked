"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/Logo";

export function AuthSplitLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <main className="auth-split">
      <section className="auth-brand-panel" aria-label="BrieflyPicked product overview">
        <Link href="/" style={{ textDecoration: "none" }}>
          <Logo />
        </Link>

        <div className="stack" style={{ gap: 18, maxWidth: 440 }}>
          <div className="lp-eyebrow-pill" style={{ alignSelf: "flex-start" }}>
            Hire on evidence, not resume claims
          </div>
          <h2>One interview room for resume claims, live code, and structured reports.</h2>
          <div className="stack" style={{ gap: 10 }}>
            <div className="row" style={{ gap: 8 }}>
              <CheckCircle2 size={16} color="#FFFFFF" />
              <span className="text-sm" style={{ color: "rgba(255,255,255,0.86)" }}>
                Private resumes with short-lived signed URLs
              </span>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <CheckCircle2 size={16} color="#FFFFFF" />
              <span className="text-sm" style={{ color: "rgba(255,255,255,0.86)" }}>
                Expiring, revocable guest interview &amp; report links
              </span>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <CheckCircle2 size={16} color="#FFFFFF" />
              <span className="text-sm" style={{ color: "rgba(255,255,255,0.86)" }}>
                Evidence-grounded reports with mandatory human decisions
              </span>
            </div>
          </div>
        </div>

        <span className="text-xs" style={{ color: "rgba(255,255,255,0.6)" }}>
          BrieflyPicked · Agency &amp; Company Workspaces
        </span>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-card">
          <div className="stack" style={{ gap: 6 }}>
            <Link href="/" style={{ textDecoration: "none", marginBottom: 4 }}>
              <Logo />
            </Link>
            <h1 style={{ fontSize: 24 }}>{title}</h1>
            <p className="muted text-sm" style={{ margin: 0 }}>
              {subtitle}
            </p>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
