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

        <div className="stack" style={{ gap: 20, maxWidth: 460 }}>
          <div className="lp-eyebrow-pill" style={{ alignSelf: "flex-start" }}>
            <span className="ember-dot" aria-hidden="true" />
            <span>Hire on evidence, not resume claims</span>
          </div>
          <h2>
            Watch a resume claim become <em>evidence</em> in one room.
          </h2>
          <div className="stack" style={{ gap: 12 }}>
            <div className="row" style={{ gap: 10 }}>
              <CheckCircle2 size={16} color="#E4572E" />
              <span className="text-sm" style={{ color: "rgba(245,240,230,0.88)" }}>
                Private resumes with short-lived signed URLs
              </span>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <CheckCircle2 size={16} color="#E4572E" />
              <span className="text-sm" style={{ color: "rgba(245,240,230,0.88)" }}>
                Expiring, revocable guest interview &amp; report links
              </span>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <CheckCircle2 size={16} color="#E4572E" />
              <span className="text-sm" style={{ color: "rgba(245,240,230,0.88)" }}>
                Evidence-grounded reports with mandatory human decisions
              </span>
            </div>
          </div>
        </div>

        <span className="text-xs mono" style={{ color: "rgba(245,240,230,0.58)" }}>
          BRIEFLYPICKED · AGENCY &amp; COMPANY WORKSPACES
        </span>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-card">
          <div className="stack" style={{ gap: 6 }}>
            <Link href="/" style={{ textDecoration: "none", marginBottom: 4 }}>
              <Logo />
            </Link>
            <h1 style={{ fontSize: 28 }}>{title}</h1>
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
