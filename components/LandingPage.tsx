"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Building2, Check, Home, Layers, LayoutDashboard, Lock, Menu, Sparkles, X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { Logo } from "@/components/Logo";

const SAMPLE_CANDIDATES = [
  { name: "Aarav Kapoor", short: "Aarav", verified: true },
  { name: "Maria Chen", short: "Maria", verified: true },
  { name: "Liam Park", short: "Liam", verified: false },
  { name: "Priya Singh", short: "Priya", verified: true },
] as const;

const CODE_LINES = [
  "export function useCartSummary(items: CartItem[]) {",
  "  return useMemo(() => {",
  "    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);",
  "    const tax = Math.round(subtotal * 0.18);",
  "    return { subtotal, tax, total: subtotal + tax };",
  "  }, [items]);",
  "}",
  "// Profiler: checkout re-renders 12 -> 7 (-42%)",
];

const CHAIN_STEPS = [
  {
    id: 0,
    num: "01",
    label: "Setup",
    title: "Add role & candidate",
    desc: "Save the JD, upload a private resume, and pin the claims you want verified.",
    artifact: "Resume claim pinned · Signed URL expires in 120s",
    status: "Ready",
  },
  {
    id: 1,
    num: "02",
    label: "Interview",
    title: "Run live technical round",
    desc: "Candidate joins via an expiring guest link. Code, tests, and notes stay in one room.",
    artifact: "useCartSummary.ts · 4/4 tests passed · Note saved",
    status: "In progress",
  },
  {
    id: 2,
    num: "03",
    label: "Decision",
    title: "Review & decide",
    desc: "Inspect evidence-linked scores, share a single report link, and record the human call.",
    artifact: "Logic 8.4/10 · Advance recorded by hiring lead",
    status: "Completed",
  },
] as const;

export function LandingPage({
  demoAvailable,
  onEnterDemo,
  isAuthenticated = false,
}: {
  demoAvailable?: boolean;
  onEnterDemo?: () => void;
  isAuthenticated?: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [activeAnchor, setActiveAnchor] = useState<"home" | "product" | "how-it-works" | "audiences">("home");
  const [beat, setBeat] = useState(0);
  const [score, setScore] = useState(0);
  const [activeStep, setActiveStep] = useState(1);
  const heroRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 10);
      setShowMobileNav(y >= 40);
    };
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
    }, 1500);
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
    const total = 12;
    const counter = setInterval(() => {
      frame += 1;
      setScore(frame >= total ? 8.4 : Number(((8.4 * frame) / total).toFixed(1)));
      if (frame >= total) clearInterval(counter);
    }, 40);
    return () => clearInterval(counter);
  }, [beat]);

  const currentStep = CHAIN_STEPS[activeStep];

  return (
    <div className={`home-shell ${showMobileNav ? "has-mobile-dock" : ""}`}>
      {/* Sticky Top Navigation */}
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
            {isAuthenticated ? (
              <Link href="/app" className="btn sm">
                Open dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn ghost sm">
                  Log in
                </Link>
                <Link href="/signup" className="btn sm">
                  Get started
                </Link>
              </>
            )}
          </div>

          <div className="home-mobile-header-actions">
            {isAuthenticated ? (
              <Link href="/app" className="btn sm">
                Open dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn secondary sm">
                  Log in
                </Link>
                <Link href="/signup" className="btn sm">
                  Get started
                </Link>
              </>
            )}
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
              {isAuthenticated ? (
                <Link href="/app" className="btn" style={{ flex: 1 }}>
                  Open dashboard
                </Link>
              ) : (
                <>
                  <Link href="/login" className="btn secondary" style={{ flex: 1 }}>
                    Log in
                  </Link>
                  <Link href="/signup" className="btn" style={{ flex: 1 }}>
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Minimal Light Hero with Coherent React/Performance Interview Preview */}
        <section ref={heroRef} id="product" className="home-hero">
          <div className="home-container home-hero-grid">
            <div className="home-hero-copy">
              <span className="home-pill">
                <span className="home-pill-dot" aria-hidden="true" />
                Evidence-based technical interviews
              </span>

              <h1 className="home-headline">
                Hire on <span className="evidence-word">evidence</span>,<br />not resume claims.
              </h1>

              <p className="home-lead">
                Keep the resume claim, job requirement, live coding round, and evaluation report in
                one workspace — so hiring decisions rest on observed proof.
              </p>

              <div className="home-hero-actions">
                <Link href="/signup" className="btn">
                  Get started <ArrowRight size={15} />
                </Link>
                <a href="#how-it-works" className="btn secondary">
                  See how it works
                </a>
                {demoAvailable && onEnterDemo && (
                  <button type="button" className="btn ghost" onClick={onEnterDemo}>
                    Open demo
                  </button>
                )}
              </div>

              <div className="sample-avatar-row" aria-label="Sample candidate placeholders">
                <div className="avatar-stack">
                  {SAMPLE_CANDIDATES.map((person) => (
                    <span className="avatar-chip" key={person.name}>
                      <Avatar
                        name={person.name}
                        size={36}
                        verified={person.verified}
                        title={`${person.name} (sample placeholder)`}
                      />
                      <span className="avatar-chip-name">{person.short}</span>
                    </span>
                  ))}
                </div>
                <span className="home-trust">Sample candidates evaluated on evidence</span>
              </div>
            </div>

            <div className="preview-card" aria-label="Interview Room preview">
              <div className="preview-header">
                <div className="preview-person">
                  <Avatar
                    name="Aarav Kapoor"
                    size={44}
                    verified
                    title="Aarav Kapoor (sample)"
                  />
                  <div>
                    <div className="preview-name">
                      Aarav Kapoor <span className="sample-tag">(sample)</span>
                    </div>
                    <div className="preview-role">Senior Frontend Engineer · React Performance</div>
                  </div>
                </div>
                <span className="badge mono preview-file-badge">useCartSummary.ts</span>
                <span className="preview-verified-pill">
                  <Check size={11} strokeWidth={3} aria-hidden="true" />
                  Claim Verified
                </span>
              </div>

              <div className="preview-context">
                <div className={`preview-item ${beat === 0 ? "active-blue" : ""}`}>
                  <div className="preview-label">Resume claim</div>
                  <div className="preview-text">
                    Cut checkout re-renders by 42% with memoized selectors.
                  </div>
                </div>
                <div className={`preview-item ${beat === 1 ? "active-blue" : ""}`}>
                  <div className="preview-label">JD requirement</div>
                  <div className="preview-text">
                    Optimize React state updates and prevent stale closures.
                  </div>
                </div>
              </div>

              <pre className="preview-code" aria-label="React memoization code preview">
                {CODE_LINES.map((line, i) => (
                  <span
                    key={line}
                    className={`preview-code-line ${beat >= 2 || i < 2 ? "shown" : ""}`}
                    style={{ transitionDelay: `${beat === 2 ? i * 55 : 0}ms` }}
                  >
                    {line}
                  </span>
                ))}
              </pre>

              <p
                className="preview-note"
                style={{ opacity: beat >= 3 ? 1 : 0.78, transition: "opacity 320ms ease" }}
              >
                Rubric: Correctness 9 · Edge cases 8 · Complexity 8.5 · Comm 8 — &ldquo;Kept derived
                totals out of component state.&rdquo;
              </p>

              <div className="preview-progress" aria-hidden="true">
                <div
                  className={`preview-progress-bar ${beat >= 5 ? "verified" : ""}`}
                  style={{ width: beat >= 4 ? "84%" : beat >= 3 ? "50%" : "22%" }}
                />
              </div>

              {/* Compact Mobile Final-State Metrics (always Verified/Advance, zero Pending) */}
              <div className="mobile-hero-metrics" aria-label="Sample verified interview metrics">
                <div className="mhm-item">
                  <span className="mhm-k">Tests</span>
                  <span className="mhm-v">4/4</span>
                </div>
                <div className="mhm-item">
                  <span className="mhm-k">Logic</span>
                  <span className="mhm-v">8.4/10</span>
                </div>
                <div className="mhm-item mhm-decision">
                  <span className="mhm-k">Decision</span>
                  <span className="mhm-pill">Advance</span>
                </div>
              </div>

              {/* Integrated Verdict Rail (desktop animated story) */}
              <div className="verdict-rail">
                <div className={`verdict-cell ${beat >= 5 ? "verified" : beat >= 0 ? "lit" : ""}`}>
                  <span className="verdict-k">Claim</span>
                  <span className="verdict-v">
                    {beat >= 5 ? (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Check size={12} /> Verified
                      </span>
                    ) : (
                      "Reviewing"
                    )}
                  </span>
                </div>

                <div className={`verdict-cell ${beat >= 3 ? "verified" : ""}`}>
                  <span className="verdict-k">Tests</span>
                  <span className="verdict-v">{beat >= 3 ? "4/4 passed" : "Pending"}</span>
                </div>

                <div className={`verdict-cell ${beat >= 4 ? "lit" : ""}`}>
                  <span className="verdict-k">Logic score</span>
                  <span className="verdict-v">{score > 0 ? `${score.toFixed(1)}/10` : "—"}</span>
                </div>

                <div className={`verdict-cell ${beat >= 6 ? "decision" : ""}`}>
                  <span className="verdict-k">Decision</span>
                  <span className="verdict-v">{beat >= 6 ? "Advance" : "Pending"}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Horizontal Evidence Chain Workflow */}
        <section id="how-it-works" className="home-section">
          <div className="home-container">
            <h2 className="home-h2">One evidence chain, start to finish</h2>

            <div className="chain-grid" role="tablist" aria-label="Evidence workflow">
              {CHAIN_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={activeStep === idx}
                  className={`chain-step ${activeStep === idx ? "active" : ""}`}
                  onClick={() => setActiveStep(idx)}
                >
                  <div className="chain-head">
                    <span className="chain-num">{s.num}</span>
                    <span className="chain-time">{s.label}</span>
                  </div>
                  <strong style={{ fontSize: 15, color: "var(--ink)" }}>{s.title}</strong>
                  <span className="muted text-sm">{s.desc}</span>
                </button>
              ))}
            </div>

            <div className="chain-panel" role="tabpanel">
              <div className="stack" style={{ gap: 2 }}>
                <span className="text-xs muted">Sample output</span>
                <strong className="mono text-sm">{currentStep.artifact}</strong>
              </div>
              <span className="badge solid">{currentStep.status}</span>
            </div>
          </div>
        </section>

        {/* Visually Distinct Audience Section */}
        <section id="audiences" className="home-section">
          <div className="home-container">
            <div className="audience-split">
              <div className="audience-agency">
                <h3>For hiring agencies</h3>
                <p className="muted text-sm">
                  Organize roles by client and share expiring, read-only evidence reports without
                  exposing the rest of your pipeline.
                </p>
                <div className="audience-share-mock">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Lock size={13} /> report/k8x2m…
                  </span>
                  <span className="muted">Single report · Expires in 7d</span>
                </div>
                <Link href="/signup?type=agency" className="home-link">
                  Create agency workspace →
                </Link>
              </div>

              <div className="audience-startup">
                <div className="stack" style={{ gap: 10 }}>
                  <h3>For startups &amp; companies</h3>
                  <p className="muted text-sm">
                    Run consistent rounds across interviewers using one rubric, private resumes, and
                    audited human hiring decisions.
                  </p>
                </div>
                <Link href="/signup?type=company" className="home-link">
                  Create company workspace →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* One Specific Proof Artifact (anonymized report excerpt) */}
        <section className="home-section">
          <div className="home-container">
            <div className="proof-bar">
              <span className="proof-person">
                <Avatar name="Aarav Kapoor" size={28} verified title="Sample candidate" />
                <span className="mono text-xs muted">REPORT EXCERPT · SAMPLE</span>
              </span>
              <span className="text-sm">
                &ldquo;Memoized selector prevented unnecessary checkout renders — <strong>4/4</strong>{" "}
                tests passed.&rdquo;
              </span>
              <span className="mono text-xs" style={{ color: "var(--success)", fontWeight: 600 }}>
                8.4/10 · Advance recorded
              </span>
            </div>
          </div>
        </section>

        {/* Deep Ink-Blue Final CTA */}
        <section className="home-section">
          <div className="home-container">
            <div className="home-cta-deep">
              <div>
                <h2>Start hiring with evidence.</h2>
                <p>Create an agency or company workspace in under two minutes.</p>
              </div>
              <Link href="/signup" className="btn-white">
                Get started <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Structured Responsive Footer */}
      <footer className="home-footer">
        <div className="home-container">
          <div className="home-footer-grid">
            <div className="home-footer-brand">
              <Logo />
              <p className="home-footer-tagline">Hire on evidence</p>
            </div>

            <div className="home-footer-col">
              <h3 className="home-footer-heading">Product</h3>
              <div className="home-footer-row">
                <a href="#product" className="home-footer-link">Product</a>
                <span className="home-footer-sep" aria-hidden="true">·</span>
                <a href="#how-it-works" className="home-footer-link">How it works</a>
                <span className="home-footer-sep" aria-hidden="true">·</span>
                <a href="#audiences" className="home-footer-link">Agencies</a>
              </div>
            </div>

            <div className="home-footer-col">
              <h3 className="home-footer-heading">Company</h3>
              <div className="home-footer-row">
                <Link href="/privacy" className="home-footer-link">Privacy</Link>
                <span className="home-footer-sep" aria-hidden="true">·</span>
                <Link href="/terms" className="home-footer-link">Terms</Link>
                <span className="home-footer-sep" aria-hidden="true">·</span>
                <a href="mailto:hello@brieflypicked.com" className="home-footer-link">Contact</a>
              </div>
            </div>
          </div>

          <div className="home-footer-bottom">
            <span className="muted text-xs">© 2026 BrieflyPicked. All rights reserved.</span>
          </div>
        </div>
      </footer>

      {/* Mobile Scroll-Triggered Sticky Bottom Navigation */}
      <nav
        className={`home-bottom-nav ${showMobileNav ? "visible" : ""}`}
        aria-label="Mobile quick navigation"
        aria-hidden={!showMobileNav}
      >
        <a
          href="#product"
          className={`home-bottom-item ${activeAnchor === "home" ? "active" : ""}`}
          onClick={() => setActiveAnchor("home")}
        >
          <Home size={16} />
          <span>Home</span>
        </a>
        <a
          href="#product"
          className={`home-bottom-item ${activeAnchor === "product" ? "active" : ""}`}
          onClick={() => setActiveAnchor("product")}
        >
          <Sparkles size={16} />
          <span>Product</span>
        </a>
        <a
          href="#how-it-works"
          className={`home-bottom-item ${activeAnchor === "how-it-works" ? "active" : ""}`}
          onClick={() => setActiveAnchor("how-it-works")}
        >
          <Layers size={16} />
          <span>How it works</span>
        </a>
        <a
          href="#audiences"
          className={`home-bottom-item ${activeAnchor === "audiences" ? "active" : ""}`}
          onClick={() => setActiveAnchor("audiences")}
        >
          <Building2 size={16} />
          <span>Agencies</span>
        </a>
        <Link href={isAuthenticated ? "/app" : "/login?next=%2Fapp"} className="home-bottom-item">
          <LayoutDashboard size={16} />
          <span>Dashboard</span>
        </Link>
      </nav>
    </div>
  );
}
