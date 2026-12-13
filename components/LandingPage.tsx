"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  Heart,
  Home,
  Layers,
  LayoutDashboard,
  Lock,
  Play,
  Sparkles,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { Logo } from "@/components/Logo";

const STEPS = [
  {
    num: "01",
    title: "Add role & candidate",
    desc: "Save the job requirement, upload a private resume, and pin the exact claims you want verified.",
    person: "Aarav Kapoor",
    roleLabel: "Senior Frontend (sample)",
    evidence: "Resume claim pinned · Signed URL expires in 120s",
    verified: false,
  },
  {
    num: "02",
    title: "Run live technical round",
    desc: "Candidates join through an expiring guest link with code, test results, and notes in one room.",
    person: "Maria Chen",
    roleLabel: "Backend Engineer (sample)",
    evidence: "useCartSummary.ts · 4/4 tests passed · Note saved",
    verified: true,
  },
  {
    num: "03",
    title: "Review & decide",
    desc: "Inspect evidence-linked scores, share a single report link, and record the human hiring call.",
    person: "Priya Singh",
    roleLabel: "Fullstack Engineer (sample)",
    evidence: "Logic 8.4/10 · Human Advance recorded",
    verified: true,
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
  const [scrolled, setScrolled] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [activeAnchor, setActiveAnchor] = useState<
    "home" | "product" | "how-it-works" | "audiences"
  >("home");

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

  return (
    <div className="bp-home">
      {/* Clean Sticky Header */}
      <header className={`bp-home-nav ${scrolled ? "scrolled" : ""}`}>
        <div className="bp-home-container bp-home-nav-inner">
          <Link href="/" style={{ textDecoration: "none", display: "inline-flex" }}>
            <Logo />
          </Link>

          <nav className="bp-home-nav-links" aria-label="Primary navigation">
            <a href="#product">Product</a>
            <a href="#how-it-works">How it works</a>
            <a href="#audiences">For Agencies</a>
          </nav>

          <div className="bp-home-nav-actions">
            {isAuthenticated ? (
              <Link href="/app" className="bp-pill-btn">
                Open dashboard <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link href="/login" className="bp-nav-text-link">
                  Log in
                </Link>
                <Link href="/signup" className="bp-pill-btn">
                  Get started <ArrowRight size={14} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* HERO — Minimal final version with soft circles & orbit accent */}
        <section id="product" className="bp-hero">
          <div className="bp-hero-orb bp-hero-orb-tr" aria-hidden="true" />
          <div className="bp-hero-orb bp-hero-orb-bl" aria-hidden="true" />
          <div className="bp-hero-orbit" aria-hidden="true">
            <span className="bp-hero-orbit-dot" />
          </div>

          <div className="bp-home-container bp-hero-inner">
            <span className="bp-hero-pill">
              <span className="bp-hero-pill-dot" aria-hidden="true" />
              Evidence-based technical interviews
            </span>

            <h1 className="bp-hero-title">
              <span className="bp-hero-line">Hire on</span>
              <span className="bp-hero-line">
                <span className="bp-hero-accent">
                  <span className="bp-hero-word">
                    evidence
                    <svg
                      className="bp-hero-underline"
                      viewBox="0 0 220 16"
                      fill="none"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M2 12C54 3.5 148 1.5 218 9.5"
                        stroke="#7FA6D4"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  ,
                </span>
              </span>
              <span className="bp-hero-line">not resume</span>
              <span className="bp-hero-line">claims.</span>
            </h1>

            <p className="bp-hero-lead">
              Keep the resume claim, job requirement, live coding round, and evaluation report in
              one workspace.
            </p>

            <div className="bp-hero-cta-row">
              <Link href="/signup" className="bp-pill-btn bp-pill-btn-lg">
                Get started <ArrowRight size={16} />
              </Link>
              {demoAvailable && onEnterDemo && (
                <button
                  type="button"
                  className="bp-pill-btn bp-pill-btn-ghost"
                  onClick={onEnterDemo}
                >
                  Open demo
                </button>
              )}
            </div>

            <a href="#how-it-works" className="bp-hero-watch">
              <span>See how it works</span>
              <span className="bp-hero-play" aria-hidden="true">
                <Play size={13} fill="currentColor" />
              </span>
            </a>
          </div>
        </section>

        {/* HOW IT WORKS — 3 Editorial Steps with sample avatars */}
        <section id="how-it-works" className="bp-section">
          <div className="bp-home-container">
            <div className="bp-section-head">
              <span className="bp-eyebrow">How it works</span>
              <h2 className="bp-section-title">One evidence chain, start to finish</h2>
            </div>

            <div className="bp-steps-grid">
              {STEPS.map((step) => (
                <article className="bp-step-card" key={step.num}>
                  <div className="bp-step-top">
                    <span className="bp-step-num">{step.num}</span>
                    {step.verified && (
                      <span className="bp-verified-chip">
                        <Check size={11} strokeWidth={3} aria-hidden="true" />
                        Verified
                      </span>
                    )}
                  </div>
                  <h3 className="bp-step-title">{step.title}</h3>
                  <p className="bp-step-desc">{step.desc}</p>
                  <div className="bp-step-footer">
                    <Avatar
                      name={step.person}
                      size={28}
                      verified={step.verified}
                      title={`${step.person} (sample)`}
                    />
                    <div className="bp-step-meta">
                      <span className="bp-step-person">{step.person}</span>
                      <span className="bp-step-evidence mono">{step.evidence}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* REPORT EXCERPT PROOF — Sample card with avatar + share row */}
        <section className="bp-section bp-section-tinted">
          <div className="bp-home-container">
            <div className="bp-report-excerpt">
              <div className="bp-report-head">
                <div className="bp-report-person">
                  <Avatar name="Aarav Kapoor" size={44} verified title="Aarav Kapoor (sample)" />
                  <div>
                    <div className="bp-report-name">
                      Aarav Kapoor <span className="sample-tag">(sample)</span>
                    </div>
                    <div className="muted text-sm">
                      Senior Frontend Engineer · React Performance
                    </div>
                  </div>
                </div>
                <span className="bp-verified-chip">
                  <Check size={11} strokeWidth={3} aria-hidden="true" />
                  Claim Verified
                </span>
              </div>

              <p className="bp-report-quote">
                &ldquo;Memoized selector prevented unnecessary checkout re-renders — cut renders by
                42% with 4/4 tests passing.&rdquo;
              </p>

              <div className="bp-report-metrics">
                <div className="bp-metric-pill">
                  <span className="bp-metric-k">Tests</span>
                  <span className="bp-metric-v mono">4/4</span>
                </div>
                <div className="bp-metric-pill">
                  <span className="bp-metric-k">Logic score</span>
                  <span className="bp-metric-v mono">8.4/10</span>
                </div>
                <div className="bp-metric-pill bp-metric-advance">
                  <span className="bp-metric-k">Decision</span>
                  <span className="bp-metric-v">Advance</span>
                </div>
              </div>

              <div className="bp-report-share-row">
                <span className="bp-share-link mono">
                  <Lock size={13} aria-hidden="true" />
                  report/k8x2m…
                </span>
                <span className="muted text-xs">Single report · Expires in 7d</span>
              </div>
            </div>
          </div>
        </section>

        {/* AUDIENCES — Equal height Agency + Company cards */}
        <section id="audiences" className="bp-section">
          <div className="bp-home-container">
            <div className="bp-audience-grid">
              <div className="bp-audience-card">
                <span className="bp-eyebrow">For hiring agencies</span>
                <h3 className="bp-audience-title">Share proof per client, not your pipeline.</h3>
                <p className="bp-audience-desc">
                  Organize roles by client and send expiring, read-only report links that show only
                  that one candidate&apos;s evidence.
                </p>
                <Link href="/signup?type=agency" className="bp-pill-btn bp-pill-btn-outline">
                  Create agency workspace <ArrowRight size={14} />
                </Link>
              </div>

              <div className="bp-audience-card">
                <span className="bp-eyebrow">For startups &amp; companies</span>
                <h3 className="bp-audience-title">Run consistent rounds across your team.</h3>
                <p className="bp-audience-desc">
                  Keep private resumes, live coding, structured rubrics, and audited human hiring
                  decisions inside one workspace.
                </p>
                <Link href="/signup?type=company" className="bp-pill-btn bp-pill-btn-outline">
                  Create company workspace <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CTA — Dark navy rounded card */}
        <section className="bp-section bp-section-cta">
          <div className="bp-home-container">
            <div className="bp-cta-card">
              <div>
                <h2 className="bp-cta-title">Start hiring with evidence.</h2>
                <p className="bp-cta-desc">
                  Create an agency or company workspace in under two minutes.
                </p>
              </div>
              <Link href="/signup" className="bp-pill-btn bp-pill-btn-white">
                Get started <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER — Matching exact reference layout */}
      <footer className="bp-footer">
        <div className="bp-footer-arc bp-footer-arc-tr" aria-hidden="true" />
        <div className="bp-footer-arc bp-footer-arc-br" aria-hidden="true" />

        <div className="bp-home-container bp-footer-inner">
          <div className="bp-footer-top">
            <Logo />
            <p className="bp-footer-tagline">Smarter hiring. Backed by evidence.</p>
            <div className="bp-social-row" aria-label="Social links">
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="bp-social-circle"
                aria-label="LinkedIn"
              >
                <span aria-hidden="true">in</span>
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="bp-social-circle"
                aria-label="GitHub"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com"
                target="_blank"
                rel="noreferrer"
                className="bp-social-circle"
                aria-label="YouTube"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M21.582 6.186a2.506 2.506 0 0 0-1.768-1.768C18.254 4 12 4 12 4s-6.254 0-7.814.418a2.506 2.506 0 0 0-1.768 1.768C2 7.746 2 12 2 12s0 4.254.418 5.814a2.506 2.506 0 0 0 1.768 1.768C5.746 20 12 20 12 20s6.254 0 7.814-.418a2.506 2.506 0 0 0 1.768-1.768C22 16.254 22 12 22 12s0-4.254-.418-5.814ZM10 15.464V8.536L16 12l-6 3.464Z" />
                </svg>
              </a>
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                className="bp-social-circle"
                aria-label="X"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
                </svg>
              </a>
            </div>
          </div>

          <div className="bp-footer-cols">
            <div className="bp-footer-col">
              <h3 className="bp-footer-heading">PRODUCT</h3>
              <a href="#how-it-works" className="bp-footer-link">
                <span>How it works</span>
                <ChevronRight size={14} aria-hidden="true" />
              </a>
              <a href="#product" className="bp-footer-link">
                <span>Product</span>
                <ChevronRight size={14} aria-hidden="true" />
              </a>
              <a href="#audiences" className="bp-footer-link">
                <span>Agencies</span>
                <ChevronRight size={14} aria-hidden="true" />
              </a>
            </div>

            <div className="bp-footer-col">
              <h3 className="bp-footer-heading">COMPANY</h3>
              <Link href="/privacy" className="bp-footer-link">
                <span>Privacy</span>
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
              <Link href="/terms" className="bp-footer-link">
                <span>Terms</span>
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
              <a href="mailto:hello@brieflypicked.com" className="bp-footer-link">
                <span>Contact</span>
                <ChevronRight size={14} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="bp-footer-bottom">
            <span className="muted text-xs">© 2026 BrieflyPicked. All rights reserved.</span>
            <span className="bp-made-pill">
              <Heart size={13} aria-hidden="true" />
              Made for better hiring
            </span>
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
