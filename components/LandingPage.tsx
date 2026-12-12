"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Code2,
  FileText,
  Menu,
  Play,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/Logo";

const CODE_LINES = [
  "function twoSum(nums, target) {",
  "  const seen = new Map();",
  "  for (let i = 0; i < nums.length; i++) {",
  "    const need = target - nums[i];",
  "    if (seen.has(need)) return [seen.get(need), i];",
  "    seen.set(nums[i], i);",
  "  }",
  "  return [];",
  "}",
];

const STEPS = [
  {
    id: 0,
    title: "Add role & candidate",
    desc: "Save the JD, upload a private resume, and capture key claims to verify.",
    previewTitle: "Candidate intake",
    rows: [
      { label: "Role", value: "Senior Frontend Engineer" },
      { label: "Resume", value: "Private · Signed URL only" },
      { label: "Claim to verify", value: "Reduced checkout p99 by 42%" },
    ],
  },
  {
    id: 1,
    title: "Run live interview",
    desc: "Share a secure guest link and evaluate live code, tests, notes, and rubric.",
    previewTitle: "Interview room",
    rows: [
      { label: "Session link", value: "Hashed · Expiring · Revocable" },
      { label: "Tests", value: "4/4 passed" },
      { label: "Recording", value: "Off until candidate consents" },
    ],
  },
  {
    id: 2,
    title: "Review evidence report",
    desc: "Read scored proof, share it with clients, and confirm the final decision.",
    previewTitle: "Evidence report",
    rows: [
      { label: "Logic score", value: "8.4/10 · High confidence" },
      { label: "Claim status", value: "Verified" },
      { label: "Final decision", value: "Human Advance / Hold / Reject" },
    ],
  },
] as const;

export function LandingPage({
  demoAvailable,
  onEnterDemo,
}: {
  demoAvailable: boolean;
  onEnterDemo?: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [beat, setBeat] = useState(0);
  const [score, setScore] = useState(0);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setBeat(6);
      setScore(8.4);
      return;
    }
    const timer = setInterval(() => {
      setBeat((b) => (b + 1) % 7);
    }, 1150);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setScore(8.4);
      return;
    }
    if (beat < 4) {
      setScore(0);
      return;
    }
    if (beat > 4) {
      setScore(8.4);
      return;
    }
    let frame = 0;
    const total = 14;
    const counter = setInterval(() => {
      frame += 1;
      setScore(frame >= total ? 8.4 : Number(((8.4 * frame) / total).toFixed(1)));
      if (frame >= total) clearInterval(counter);
    }, 35);
    return () => clearInterval(counter);
  }, [beat]);

  const stepData = STEPS[activeStep];

  return (
    <div className="home-shell">
      {/* 1. Premium sticky glass navigation */}
      <header className={`home-nav ${scrolled ? "scrolled" : ""}`}>
        <div className="home-container home-nav-inner">
          <Link href="/" style={{ textDecoration: "none", display: "inline-flex" }}>
            <Logo />
          </Link>

          <nav className="home-nav-links" aria-label="Primary navigation">
            <a href="#product">Product</a>
            <a href="#how-it-works">How it works</a>
            <a href="#audiences">For Agencies</a>
          </nav>

          <div className="home-nav-actions">
            <Link href="/login" className="btn ghost sm">
              Log in
            </Link>
            <Link href="/signup" className="btn sm">
              Get started
            </Link>
          </div>

          <button
            type="button"
            className="home-menu-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {menuOpen && (
          <div className="home-mobile-menu">
            <a href="#product" onClick={() => setMenuOpen(false)}>
              Product
            </a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
              How it works
            </a>
            <a href="#audiences" onClick={() => setMenuOpen(false)}>
              For Agencies
            </a>
            <div className="home-mobile-menu-actions">
              <Link href="/login" className="btn secondary" style={{ flex: 1 }}>
                Log in
              </Link>
              <Link href="/signup" className="btn" style={{ flex: 1 }}>
                Get started
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 2. Animated light hero with live product preview */}
        <section id="product" className="home-hero">
          <div className="home-container home-hero-grid">
            <div className="home-hero-copy">
              <span className="home-pill">
                <span className="home-pill-dot" aria-hidden="true" />
                AI technical interviews with evidence
              </span>

              <h1 className="home-headline">
                Hire on <span className="evidence-word">evidence</span>, not resume claims.
              </h1>

              <p className="home-lead">
                Turn every resume claim into verified coding evidence, test results, and a clear
                hiring decision in one workspace.
              </p>

              <div className="home-hero-actions">
                <Link href="/signup" className="btn">
                  Get started <ArrowRight size={15} />
                </Link>
                <a href="#how-it-works" className="btn secondary">
                  <Play size={14} /> Watch the flow
                </a>
                {demoAvailable && onEnterDemo && (
                  <button type="button" className="btn ghost" onClick={onEnterDemo}>
                    Open demo
                  </button>
                )}
              </div>

              <p className="home-trust">For hiring agencies and startups</p>
            </div>

            <div className="preview-stage" aria-label="Animated Interview Room preview">
              {/* Two restrained floating signal cards */}
              <div className={`signal-card signal-verified ${beat >= 5 ? "visible" : ""}`}>
                <CheckCircle2 size={15} color="#18BFA6" />
                <span>Claim verified</span>
              </div>

              <div className={`signal-card signal-score ${beat >= 4 ? "visible" : ""}`}>
                <Sparkles size={15} color="#2F6BFF" />
                <span className="mono">Logic {score > 0 ? score.toFixed(1) : "8.4"}/10</span>
              </div>

              <div className="preview-card">
                <div className="preview-header">
                  <div>
                    <div className="preview-name">Aarav Kapoor</div>
                    <div className="preview-role">Senior Frontend Engineer</div>
                  </div>
                  <span className={`preview-decision ${beat >= 6 ? "ready" : ""}`}>
                    Decision: Advance
                  </span>
                </div>

                <div className="preview-context">
                  <div className={`preview-item ${beat === 0 ? "active-blue" : ""}`}>
                    <div className="preview-label">Resume claim</div>
                    <div className="preview-text">Led React 19 migration, cut p99 by 42%.</div>
                  </div>
                  <div className={`preview-item ${beat === 1 ? "active-blue" : ""}`}>
                    <div className="preview-label">JD requirement</div>
                    <div className="preview-text">State modeling &amp; edge-case reasoning.</div>
                  </div>
                </div>

                <pre className="preview-code" aria-label="Live code preview">
                  {CODE_LINES.map((line, i) => (
                    <span
                      key={line}
                      className={`preview-code-line ${beat >= 2 || i < 2 ? "shown" : ""}`}
                      style={{ transitionDelay: `${beat === 2 ? i * 45 : 0}ms` }}
                    >
                      {line}
                    </span>
                  ))}
                </pre>

                <div className="stack" style={{ gap: 8 }}>
                  <div className="preview-footer">
                    <span
                      className="preview-pass"
                      style={{ opacity: beat >= 3 ? 1 : 0.35, transition: "opacity 300ms ease" }}
                    >
                      <Check size={14} /> 4/4 tests passed
                    </span>
                    <span className="preview-score">
                      Evidence {score > 0 ? `${score.toFixed(1)}/10` : "—"}
                    </span>
                  </div>
                  <div className="preview-progress" aria-hidden="true">
                    <div
                      className="preview-progress-bar"
                      style={{ width: beat >= 4 ? "84%" : beat >= 3 ? "48%" : "18%" }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Three-step interactive product strip */}
        <section id="how-it-works" className="home-section">
          <div className="home-container">
            <h2 className="home-h2">From resume claim to decision in three steps</h2>
            <div className="steps-interactive">
              <div className="step-list" role="tablist" aria-label="How BrieflyPicked works">
                {STEPS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={activeStep === idx}
                    className={`step-trigger ${activeStep === idx ? "active" : ""}`}
                    onMouseEnter={() => setActiveStep(idx)}
                    onClick={() => setActiveStep(idx)}
                  >
                    <span className="home-step-icon" style={{ flexShrink: 0, margin: 0 }}>
                      {idx === 0 ? (
                        <UserPlus size={17} />
                      ) : idx === 1 ? (
                        <Code2 size={17} />
                      ) : (
                        <FileText size={17} />
                      )}
                    </span>
                    <span className="stack" style={{ gap: 4 }}>
                      <strong style={{ fontSize: 15 }}>
                        {idx + 1}. {s.title}
                      </strong>
                      <span className="muted text-sm">{s.desc}</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="step-preview-panel" role="tabpanel">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h3 style={{ fontSize: 17 }}>{stepData.previewTitle}</h3>
                  <span className="badge solid mono">Step {activeStep + 1}/3</span>
                </div>
                <div className="divider" />
                {stepData.rows.map((r) => (
                  <div className="hairline-row" key={r.label}>
                    <span className="muted text-sm">{r.label}</span>
                    <strong className="text-sm">{r.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Two audience cards */}
        <section id="audiences" className="home-section">
          <div className="home-container">
            <div className="home-audiences">
              <div className="home-audience-card">
                <div className="home-step-icon">
                  <Users size={18} />
                </div>
                <h3>For hiring agencies</h3>
                <p>
                  Run client-scoped rounds and share revocable evidence reports for faster hiring
                  manager decisions.
                </p>
                <Link href="/signup" className="home-link">
                  Create agency workspace →
                </Link>
              </div>

              <div className="home-audience-card">
                <div className="home-step-icon">
                  <Building2 size={18} />
                </div>
                <h3>For startups &amp; companies</h3>
                <p>
                  Standardize technical interviews across your team with structured evidence instead
                  of scattered notes.
                </p>
                <Link href="/signup" className="home-link">
                  Create company workspace →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Final CTA */}
        <section className="home-section">
          <div className="home-container">
            <div className="home-cta">
              <h2 className="home-cta-title">Start hiring with evidence.</h2>
              <Link href="/signup" className="btn">
                Get started <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 6. Simple footer */}
      <footer className="home-footer">
        <div className="home-container home-footer-inner">
          <span className="home-footer-brand">BrieflyPicked</span>
          <div className="home-footer-links">
            <a href="#product">Product</a>
            <a href="#how-it-works">How it works</a>
            <a href="#audiences">Privacy</a>
            <a href="#audiences">Terms</a>
            <a href="mailto:hello@brieflypicked.com">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
