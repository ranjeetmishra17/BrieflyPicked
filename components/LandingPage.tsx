"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Code2, FileCheck2, ShieldCheck, Users } from "lucide-react";
import { Logo } from "@/components/Logo";

export function LandingPage({
  demoAvailable,
  onEnterDemo,
}: {
  demoAvailable: boolean;
  onEnterDemo?: () => void;
}) {
  return (
    <div className="landing-page">
      <header className="public-header">
        <div className="public-header-inner">
          <Logo />
          <nav className="landing-nav" aria-label="Primary">
            <a href="#how-it-works" className="btn ghost sm">
              How it works
            </a>
            <a href="#use-cases" className="btn ghost sm">
              Teams
            </a>
            <a href="#faq" className="btn ghost sm">
              FAQ
            </a>
            <Link href="/login" className="btn secondary sm">
              Sign in
            </Link>
            <Link href="/signup" className="btn sm">
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div className="eyebrow">Technical hiring, structured</div>
          <h1 className="landing-title">
            Evidence-based technical interviews for teams that hire on signal.
          </h1>
          <p className="landing-subtitle">
            Run focused coding rounds, verify resume claims against real code and test results,
            and ship structured evaluation reports — with human decisions at every step.
          </p>
          <div className="row wrap" style={{ gap: 12, marginTop: 8 }}>
            <Link href="/signup" className="btn">
              Get started <ArrowRight size={15} />
            </Link>
            <Link href="/login" className="btn secondary">
              Sign in
            </Link>
            {demoAvailable && onEnterDemo && (
              <button type="button" className="btn ghost" onClick={onEnterDemo}>
                Explore demo workspace
              </button>
            )}
          </div>
        </section>

        <section id="how-it-works" className="landing-section">
          <div className="eyebrow">How it works</div>
          <h2 className="landing-h2">One calm workflow from role to offer</h2>
          <div className="grid grid-3" style={{ marginTop: 16 }}>
            <article className="card stack">
              <Users size={18} color="#5A1020" />
              <h3>1. Structured pipeline</h3>
              <p className="muted text-sm">
                Organize roles, job descriptions, and candidates with private resume storage and
                clear stage progression.
              </p>
            </article>
            <article className="card stack">
              <Code2 size={18} color="#5A1020" />
              <h3>2. Focused interview room</h3>
              <p className="muted text-sm">
                Review resume claims alongside the live code editor, automated test results,
                interviewer notes, and rubric scores.
              </p>
            </article>
            <article className="card stack">
              <FileCheck2 size={18} color="#5A1020" />
              <h3>3. Evidence-based reports</h3>
              <p className="muted text-sm">
                Generate reproducible evaluation summaries tied to real test results and notes,
                then record an explicit human decision.
              </p>
            </article>
          </div>
        </section>

        <section id="use-cases" className="landing-section">
          <div className="eyebrow">Built for agencies &amp; hiring teams</div>
          <h2 className="landing-h2">Two workspace modes, strict isolation</h2>
          <div className="grid grid-2" style={{ marginTop: 16 }}>
            <article className="card stack">
              <h3>Recruitment agencies</h3>
              <p className="muted text-sm">
                Manage multiple hiring clients in one workspace while scoping client-viewer access
                strictly to their own roles, candidates, and shared reports.
              </p>
            </article>
            <article className="card stack">
              <h3>In-house engineering teams</h3>
              <p className="muted text-sm">
                Run direct hiring pipelines with role-based permissions for owners, admins,
                recruiters, and interviewers — plus clean offer tracking.
              </p>
            </article>
          </div>
        </section>

        <section className="landing-section">
          <div className="card stack">
            <div className="row" style={{ gap: 8 }}>
              <ShieldCheck size={18} color="#5A1020" />
              <h2>Privacy &amp; human control by default</h2>
            </div>
            <div className="grid grid-3">
              <div className="row" style={{ gap: 8, alignItems: "flex-start" }}>
                <CheckCircle2 size={16} color="#B8893B" />
                <span className="text-sm">
                  Private resumes accessible only via short-lived signed URLs for workspace members.
                </span>
              </div>
              <div className="row" style={{ gap: 8, alignItems: "flex-start" }}>
                <CheckCircle2 size={16} color="#B8893B" />
                <span className="text-sm">
                  Expiring, revocable guest interview and report links with hashed tokens.
                </span>
              </div>
              <div className="row" style={{ gap: 8, alignItems: "flex-start" }}>
                <CheckCircle2 size={16} color="#B8893B" />
                <span className="text-sm">
                  Recording stays off until explicit candidate consent; humans always make the final
                  hiring call.
                </span>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="landing-section">
          <div className="eyebrow">FAQ</div>
          <h2 className="landing-h2">Common questions</h2>
          <div className="stack" style={{ marginTop: 16 }}>
            <div className="card stack">
              <h3>Do candidates need an account to join an interview?</h3>
              <p className="muted text-sm">
                No. Candidates join via a unique, expiring guest link after confirming their identity,
                consent, and AI-assistance policy.
              </p>
            </div>
            <div className="card stack">
              <h3>Can the AI auto-reject a candidate?</h3>
              <p className="muted text-sm">
                Never. Reports summarize session evidence and test results, and an authenticated team
                member must explicitly confirm Advance, Hold, or Reject.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <span className="muted text-xs">BrieflyPicked · Structured Technical Hiring</span>
          <div className="row" style={{ gap: 16 }}>
            <Link href="/login" className="muted text-xs">
              Sign in
            </Link>
            <Link href="/signup" className="muted text-xs">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
