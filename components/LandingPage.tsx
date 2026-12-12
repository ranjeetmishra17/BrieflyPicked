"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Code2,
  FileCheck2,
  Lock,
  Menu,
  Play,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/Logo";

type ProductTab = "interview" | "report" | "pipeline";

const CHAPTERS = [
  {
    id: 0,
    eyebrow: "Chapter 01",
    title: "Start with the claim",
    desc: "Place extracted resume claims directly beside the role requirements before the interview begins.",
  },
  {
    id: 1,
    eyebrow: "Chapter 02",
    title: "See the thinking live",
    desc: "Run the technical round in one focused room with live code, automated tests, interviewer notes, and rubric scoring.",
  },
  {
    id: 2,
    eyebrow: "Chapter 03",
    title: "Turn the round into evidence",
    desc: "Generate a structured report with logic, correctness, edge cases, communication, claim verification, red flags, and follow-ups.",
  },
  {
    id: 3,
    eyebrow: "Chapter 04",
    title: "Decide with confidence",
    desc: "Record an audited human decision, share the single-report link with clients, move the pipeline, and send the offer.",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Do candidates need to create an account before an interview?",
    a: "No. Candidates join through a unique, expiring guest link tied to their session after confirming their identity, consent, and AI-assistance rules.",
  },
  {
    q: "Can BrieflyPicked auto-reject a candidate?",
    a: "Never. The evaluation report organizes session evidence, test results, and resume-claim verification, and an authenticated human team member always confirms Advance, Hold, or Reject.",
  },
  {
    q: "How do agencies keep client data separated?",
    a: "Agency workspaces include a client layer with row-level security. Client viewers only see roles, candidates, and reports explicitly scoped to their assigned client.",
  },
  {
    q: "Are candidate resumes and interview recordings private?",
    a: "Resumes are stored in a private bucket and accessed only through short-lived signed URLs for authorized workspace members. Recording stays off by default until explicit candidate consent.",
  },
];

export function LandingPage({
  demoAvailable,
  onEnterDemo,
}: {
  demoAvailable: boolean;
  onEnterDemo?: () => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ProductTab>("interview");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeBeat, setActiveBeat] = useState(0);
  const [activeChapter, setActiveChapter] = useState(0);
  const [scoreDisplay, setScoreDisplay] = useState("8.4");
  const chapterRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const id = setInterval(() => setActiveBeat((b) => (b + 1) % 4), 2400);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setScoreDisplay("8.4");
      return;
    }
    if (activeBeat < 2) {
      setScoreDisplay("—");
      return;
    }
    let frame = 0;
    const totalFrames = 14;
    const timer = setInterval(() => {
      frame += 1;
      const val = (8.4 * (frame / totalFrames)).toFixed(1);
      setScoreDisplay(frame >= totalFrames ? "8.4" : val);
      if (frame >= totalFrames) clearInterval(timer);
    }, 36);
    return () => clearInterval(timer);
  }, [activeBeat]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-chapter"));
            if (!Number.isNaN(idx)) setActiveChapter(idx);
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.2 }
    );
    chapterRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="lp-shell">
      {/* 1. Sticky Glass Navigation */}
      <header className={`lp-header ${scrolled ? "scrolled" : ""}`}>
        <div className="lp-container lp-header-inner">
          <Logo />

          <nav className="lp-nav-links" aria-label="Primary navigation">
            <a className="lp-nav-link" href="#product-story">
              Product
            </a>
            <a className="lp-nav-link" href="#how-it-works">
              How it works
            </a>
            <a className="lp-nav-link" href="#for-agencies">
              For Agencies
            </a>
            <a className="lp-nav-link" href="#for-companies">
              For Companies
            </a>
            <a className="lp-nav-link" href="#faq">
              FAQ
            </a>
          </nav>

          <div className="lp-nav-actions">
            <Link href="/login" className="lp-btn-ghost-dark">
              Login
            </Link>
            <Link href="/signup" className="lp-btn-light">
              Get started
            </Link>
          </div>

          <button
            type="button"
            className="lp-mobile-menu-btn"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((o) => !o)}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        <div className={`lp-mobile-drawer ${mobileMenuOpen ? "open" : ""}`}>
          <a className="lp-nav-link" href="#product-story" onClick={() => setMobileMenuOpen(false)}>
            Product
          </a>
          <a className="lp-nav-link" href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
            How it works
          </a>
          <a className="lp-nav-link" href="#for-agencies" onClick={() => setMobileMenuOpen(false)}>
            For Agencies
          </a>
          <a className="lp-nav-link" href="#for-companies" onClick={() => setMobileMenuOpen(false)}>
            For Companies
          </a>
          <a className="lp-nav-link" href="#faq" onClick={() => setMobileMenuOpen(false)}>
            FAQ
          </a>
          <div className="row" style={{ gap: 10, paddingTop: 8 }}>
            <Link href="/login" className="lp-btn-ghost-dark" style={{ flex: 1 }}>
              Login
            </Link>
            <Link href="/signup" className="lp-btn-light" style={{ flex: 1 }}>
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* 2. Deep Navy Hero — Product-First Composition */}
        <section className="lp-hero">
          <div className="lp-container lp-hero-inner">
            <div className="lp-eyebrow-pill">
              <Sparkles size={13} />
              <span>AI technical interviews with evidence</span>
            </div>

            <h1 className="lp-hero-title">
              Hire on <em>evidence</em>,<br />
              not resume claims.
            </h1>

            <p className="lp-hero-sub">
              Resume claims, job requirements, live code execution, interviewer notes, and
              evidence-based logic reports come together in one focused technical interview room.
            </p>

            <div className="row wrap" style={{ gap: 12, justifyContent: "center" }}>
              <Link href="/signup" className="lp-btn-light">
                Start hiring <ArrowRight size={15} />
              </Link>
              <a href="#scroll-story" className="lp-btn-ghost-dark">
                <Play size={14} /> Watch the flow
              </a>
              {demoAvailable && onEnterDemo && (
                <button type="button" className="lp-btn-ghost-dark" onClick={onEnterDemo}>
                  Explore demo workspace
                </button>
              )}
            </div>

            <div className="lp-trust-strip">
              <span className="lp-trust-item">
                <CheckCircle2 size={14} /> Resume + JD + live code
              </span>
              <span className="lp-trust-item">
                <CheckCircle2 size={14} /> Evidence-based report
              </span>
              <span className="lp-trust-item">
                <CheckCircle2 size={14} /> Human final decision
              </span>
            </div>

            {/* Dominant Visual: Realistic BrieflyPicked Interview Room Preview */}
            <div className="lp-hero-stage" aria-label="BrieflyPicked Interview Room preview">
              <div className={`lp-float-card lp-float-1 ${activeBeat === 0 ? "is-lit" : ""}`}>
                <CheckCircle2 size={16} color="#E4572E" />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>Claim verified</div>
                  <div className="muted text-xs">O(n) hash-map optimization demonstrated</div>
                </div>
              </div>

              <div className={`lp-float-card lp-float-2 ${activeBeat === 2 ? "is-lit" : ""}`}>
                <FileCheck2 size={16} color="#E4572E" />
                <div>
                  <div className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
                    Logic {scoreDisplay}/10
                  </div>
                  <div className="muted text-xs">Evidence ready · High confidence</div>
                </div>
              </div>

              <div className={`lp-float-card lp-float-3 ${activeBeat === 1 ? "is-lit" : ""}`}>
                <Code2 size={16} color="#071512" />
                <div>
                  <div className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
                    4/4 tests passed
                  </div>
                  <div className="muted text-xs">Edge cases &amp; duplicate keys covered</div>
                </div>
              </div>

              <div className={`lp-float-card lp-float-4 ${activeBeat === 3 ? "is-lit" : ""}`}>
                <UserCheck size={16} color="#E4572E" />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>Decision: Advance</div>
                  <div className="muted text-xs">Confirmed by hiring lead</div>
                </div>
              </div>

              <div className="lp-preview-window">
                <div className="lp-preview-topbar">
                  <div className="row" style={{ gap: 10 }}>
                    <span className="badge solid">Interview Room</span>
                    <strong style={{ fontSize: 13.5 }}>Aarav Kapoor</strong>
                    <span className="muted text-xs">Senior Frontend Engineer · Northstar Labs</span>
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <span className="badge mono">00:24:18</span>
                    <span className="badge ember mono">
                      {activeBeat >= 2 ? `Logic ${scoreDisplay}/10` : "Scoring live"}
                    </span>
                  </div>
                </div>

                <div className="lp-preview-grid">
                  {/* Left: Candidate & JD */}
                  <div className="lp-preview-col">
                    <div className="eyebrow">Candidate &amp; resume claims</div>
                    <div className="stack" style={{ gap: 6 }}>
                      <span className={`badge lp-claim-pill ${activeBeat === 0 ? "is-lit" : ""}`}>
                        Led React 19 migration
                      </span>
                      <span className="badge">Reduced checkout p99 by 42%</span>
                      <span className="badge">Built TypeScript SDK</span>
                    </div>
                    <div className="divider" />
                    <div className="eyebrow">Role requirements</div>
                    <p className="muted text-xs" style={{ margin: 0 }}>
                      Design predictable state flows, handle edge cases under load, and explain
                      complexity trade-offs clearly.
                    </p>
                  </div>

                  {/* Center: Code Editor & Test Results */}
                  <div className="lp-preview-col">
                    <div className="row" style={{ justifyContent: "space-between" }}>
                      <strong style={{ fontSize: 13 }}>two-sum.js</strong>
                      <span className="badge">JavaScript</span>
                    </div>
                    <pre className="lp-code-mock" aria-label="Sample code editor preview">
{`function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}`}
                    </pre>
                    <div className="row" style={{ justifyContent: "space-between", gap: 8 }}>
                      <span className="text-xs muted">Sample test suite</span>
                      <span className={`badge mono ${activeBeat >= 1 ? "solid" : ""}`}>
                        {activeBeat >= 1 ? "4/4 PASS" : "Running..."}
                      </span>
                    </div>
                  </div>

                  {/* Right: Notes, Rubric & Logic Insight */}
                  <div className="lp-preview-col">
                    <div className="eyebrow">Interviewer notes</div>
                    <p className="text-xs" style={{ margin: 0 }}>
                      &ldquo;Candidate stated O(n) space/time trade-off upfront and walked through
                      duplicate-value edge cases before running tests.&rdquo;
                    </p>
                    <div className="divider" />
                    <div className="eyebrow">Rubric &amp; logic insight</div>
                    <div className="stack" style={{ gap: 6 }}>
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <span className="text-xs">Problem understanding</span>
                        <span className="mono text-xs" style={{ fontWeight: 700 }}>9/10</span>
                      </div>
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <span className="text-xs">Correctness</span>
                        <span className="mono text-xs" style={{ fontWeight: 700 }}>9/10</span>
                      </div>
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <span className="text-xs">Communication</span>
                        <span className="mono text-xs" style={{ fontWeight: 700 }}>8/10</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile simplified insight strip */}
              <div className="lp-float-mobile-row">
                <div className="card" style={{ padding: 12 }}>
                  <div className="text-xs" style={{ fontWeight: 700 }}>Claim verified</div>
                </div>
                <div className="card" style={{ padding: 12 }}>
                  <div className="text-xs mono" style={{ fontWeight: 700 }}>Logic 8.4/10</div>
                </div>
                <div className="card" style={{ padding: 12 }}>
                  <div className="text-xs mono" style={{ fontWeight: 700 }}>4/4 tests passed</div>
                </div>
                <div className="card" style={{ padding: 12 }}>
                  <div className="text-xs" style={{ fontWeight: 700 }}>Decision: Advance</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Scroll Story — Watch a Resume Claim Become Hiring Evidence */}
        <section id="scroll-story" className="lp-sec-tinted">
          <div className="lp-container">
            <div className="lp-sec-head">
              <div className="eyebrow">The evidence flow</div>
              <h2 className="lp-sec-title">Watch a resume claim become hiring evidence</h2>
              <p className="muted" style={{ margin: 0 }}>
                Follow one candidate from initial claim to verified code, evidence report, and
                final human decision.
              </p>
            </div>

            <div className="lp-scroll-story">
              <div className="lp-chapters">
                {CHAPTERS.map((ch, idx) => (
                  <button
                    key={ch.id}
                    ref={(el) => {
                      chapterRefs.current[idx] = el;
                    }}
                    data-chapter={idx}
                    type="button"
                    className={`lp-chapter-btn ${activeChapter === idx ? "active" : ""}`}
                    onClick={() => setActiveChapter(idx)}
                  >
                    <span className="eyebrow">{ch.eyebrow}</span>
                    <h3>{ch.title}</h3>
                    <p className="muted text-sm" style={{ margin: 0 }}>
                      {ch.desc}
                    </p>
                  </button>
                ))}
              </div>

              <div className="lp-sticky-stage" aria-live="polite">
                {activeChapter === 0 && (
                  <div className="lp-sticky-card">
                    <div className="row" style={{ justifyContent: "space-between" }}>
                      <strong>Chapter 01 · Resume vs. JD</strong>
                      <span className="badge solid">Intake</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">Claim: Reduced checkout p99 by 42%</span>
                      <span className="badge">To verify</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">JD: High-throughput state &amp; API design</span>
                      <span className="badge">Matched</span>
                    </div>
                  </div>
                )}

                {activeChapter === 1 && (
                  <div className="lp-sticky-card">
                    <div className="row" style={{ justifyContent: "space-between" }}>
                      <strong>Chapter 02 · Live Technical Round</strong>
                      <span className="badge solid mono">4/4 PASS</span>
                    </div>
                    <pre className="lp-code-mock" style={{ fontSize: 11.5 }}>
{`if (seen.has(need)) return [seen.get(need), i];`}
                    </pre>
                    <p className="muted text-xs" style={{ margin: 0 }}>
                      Interviewer note: &ldquo;Explained O(n) space/time trade-off cleanly.&rdquo;
                    </p>
                  </div>
                )}

                {activeChapter === 2 && (
                  <div className="lp-sticky-card">
                    <div className="row" style={{ justifyContent: "space-between" }}>
                      <strong>Chapter 03 · Evidence Report</strong>
                      <span className="badge solid mono">8.4/10 · High</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">Correctness &amp; edge cases</span>
                      <span className="mono text-xs" style={{ fontWeight: 700 }}>9/10</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">Resume claim verification</span>
                      <span className="badge solid">Evidenced</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">Red flags</span>
                      <span className="badge">None</span>
                    </div>
                  </div>
                )}

                {activeChapter === 3 && (
                  <div className="lp-sticky-card">
                    <div className="row" style={{ justifyContent: "space-between" }}>
                      <strong>Chapter 04 · Confident Decision</strong>
                      <span className="badge solid">Advance → Offer</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">Shared client report link</span>
                      <span className="badge">Active · Expiring</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">Pipeline stage</span>
                      <span className="badge solid">Offer</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Interactive Product Story */}
        <section id="product-story" className="lp-sec">
          <div className="lp-container">
            <div className="lp-sec-head">
              <div className="eyebrow">Product tour</div>
              <h2 className="lp-sec-title">One system from candidate intake to signed offer</h2>
              <p className="muted" style={{ margin: 0 }}>
                Switch between the core views to see how BrieflyPicked keeps context, code, and
                human decisions connected.
              </p>
            </div>

            <div className="lp-tabs" role="tablist" aria-label="Product showcase">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "interview"}
                className={`lp-tab ${activeTab === "interview" ? "active" : ""}`}
                onClick={() => setActiveTab("interview")}
              >
                Interview Room
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "report"}
                className={`lp-tab ${activeTab === "report" ? "active" : ""}`}
                onClick={() => setActiveTab("report")}
              >
                Evidence Report
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "pipeline"}
                className={`lp-tab ${activeTab === "pipeline" ? "active" : ""}`}
                onClick={() => setActiveTab("pipeline")}
              >
                Pipeline
              </button>
            </div>

            <div className="lp-story-card" role="tabpanel">
              {activeTab === "interview" && (
                <>
                  <div className="stack">
                    <div className="eyebrow">Interview Room</div>
                    <h3>Every signal in one focused room</h3>
                    <p className="muted text-sm">
                      Interviewers see the candidate&apos;s resume claims and role JD right beside
                      live code, test runs, rubric sliders, and autosaved notes — no tab juggling.
                    </p>
                  </div>
                  <div className="card stack">
                    <div className="row" style={{ justifyContent: "space-between" }}>
                      <strong>Session status: In progress</strong>
                      <span className="badge mono">Saved</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">Consent &amp; AI policy</span>
                      <span className="badge solid">Recorded</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">Sample test suite</span>
                      <span className="badge mono">4/4 PASS</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">Rubric average</span>
                      <span className="badge mono">8.4/10</span>
                    </div>
                  </div>
                </>
              )}

              {activeTab === "report" && (
                <>
                  <div className="stack">
                    <div className="eyebrow">Evidence Report</div>
                    <h3>Scores backed by real test &amp; note evidence</h3>
                    <p className="muted text-sm">
                      Every dimension carries observed evidence, confidence level, and resume-claim
                      verification. Failed tests automatically cap correctness and flag risks.
                    </p>
                  </div>
                  <div className="card stack">
                    <div className="row" style={{ justifyContent: "space-between" }}>
                      <strong>Aarav Kapoor — Senior Frontend</strong>
                      <span className="badge solid mono">8.4/10</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">Led React 19 migration</span>
                      <span className="badge solid">Evidenced</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm">Human final decision</span>
                      <span className="badge">Advance / Hold / Reject</span>
                    </div>
                  </div>
                </>
              )}

              {activeTab === "pipeline" && (
                <>
                  <div className="stack">
                    <div className="eyebrow">Pipeline</div>
                    <h3>Clear stage tracking for agencies &amp; teams</h3>
                    <p className="muted text-sm">
                      Filter by stage, search candidates or roles, upload private resumes, and
                      generate unique guest interview links in one click.
                    </p>
                  </div>
                  <div className="card stack">
                    <div className="hairline-row">
                      <span className="text-sm"><strong>Aarav Kapoor</strong> · Frontend</span>
                      <span className="badge solid">Technical</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm"><strong>Meera Nair</strong> · Backend</span>
                      <span className="badge">Report Ready</span>
                    </div>
                    <div className="hairline-row">
                      <span className="text-sm"><strong>Kabir Rao</strong> · Full-Stack</span>
                      <span className="badge">Offer</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* 4. Problem-to-Solution Section */}
        <section className="lp-sec-tinted">
          <div className="lp-container">
            <div className="lp-sec-head">
              <div className="eyebrow">Why teams switch</div>
              <h2 className="lp-sec-title">Replace scattered tools with one evidence trail</h2>
            </div>

            <div className="lp-compare-grid">
              <div className="lp-compare-old stack">
                <div className="eyebrow">Fragmented hiring</div>
                <h3>Disconnected signals, subjective calls</h3>
                <div className="hairline-row">
                  <span className="text-sm">Resumes buried in email threads and folders</span>
                </div>
                <div className="hairline-row">
                  <span className="text-sm">Coding links separate from role requirements</span>
                </div>
                <div className="hairline-row">
                  <span className="text-sm">Notes lost in docs with no structured rubric</span>
                </div>
                <div className="hairline-row">
                  <span className="text-sm">Hiring managers guessing without test evidence</span>
                </div>
              </div>

              <div className="lp-compare-new stack">
                <div className="eyebrow" style={{ color: "rgba(255,255,255,0.72)" }}>
                  BrieflyPicked flow
                </div>
                <h3>One room, one report, one clear decision</h3>
                <div className="hairline-row" style={{ borderColor: "rgba(255,255,255,0.14)" }}>
                  <span className="text-sm">Private resume &amp; claims pinned inside the room</span>
                </div>
                <div className="hairline-row" style={{ borderColor: "rgba(255,255,255,0.14)" }}>
                  <span className="text-sm">Code snapshot &amp; test pass/fail saved to session</span>
                </div>
                <div className="hairline-row" style={{ borderColor: "rgba(255,255,255,0.14)" }}>
                  <span className="text-sm">Evidence-grounded report with red-flag checks</span>
                </div>
                <div className="hairline-row" style={{ borderColor: "rgba(255,255,255,0.14)" }}>
                  <span className="text-sm">Shareable client report &amp; audited human decision</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. How It Works — 4 Visual Steps */}
        <section id="how-it-works" className="lp-sec">
          <div className="lp-container">
            <div className="lp-sec-head">
              <div className="eyebrow">How it works</div>
              <h2 className="lp-sec-title">Four steps from intake to offer</h2>
            </div>

            <div className="lp-steps-grid">
              <article className="lp-step-card">
                <span className="lp-step-num">1</span>
                <h3>Add candidate and resume</h3>
                <p className="muted text-sm" style={{ margin: 0 }}>
                  Attach the candidate to a role, upload their private resume, and capture key
                  resume claims to verify.
                </p>
                <div className="badge">Signed-URL private storage</div>
              </article>

              <article className="lp-step-card">
                <span className="lp-step-num">2</span>
                <h3>Run the technical round</h3>
                <p className="muted text-sm" style={{ margin: 0 }}>
                  Send a unique expiring guest link. Candidate confirms consent and solves coding
                  tests alongside your notes.
                </p>
                <div className="badge">Autosaved session snapshot</div>
              </article>

              <article className="lp-step-card">
                <span className="lp-step-num">3</span>
                <h3>Review the evidence report</h3>
                <p className="muted text-sm" style={{ margin: 0 }}>
                  Inspect dimension scores, test pass rates, red flags, and claim verification —
                  never an opaque black box.
                </p>
                <div className="badge">Reproducible prompt &amp; rubric</div>
              </article>

              <article className="lp-step-card">
                <span className="lp-step-num">4</span>
                <h3>Decide and send the offer</h3>
                <p className="muted text-sm" style={{ margin: 0 }}>
                  Confirm Advance, Hold, or Reject, share the report with clients, and track the
                  offer status cleanly.
                </p>
                <div className="badge">Audited human decision</div>
              </article>
            </div>
          </div>
        </section>

        {/* 6. Evidence Report Showcase */}
        <section className="lp-sec-tinted">
          <div className="lp-container">
            <div className="lp-sec-head">
              <div className="eyebrow">Evidence Report</div>
              <h2 className="lp-sec-title">Built for hiring managers who read the proof</h2>
              <p className="muted" style={{ margin: 0 }}>
                AI assists with structuring evidence and follow-ups, but a human always makes the
                final Advance, Hold, or Reject decision.
              </p>
            </div>

            <div className="card report-doc stack">
              <div className="row wrap" style={{ alignItems: "flex-start" }}>
                <div style={{ maxWidth: 620 }}>
                  <div className="eyebrow">Technical evaluation · Reproducible</div>
                  <h3 style={{ fontSize: 20, marginTop: 4 }}>
                    Ananya Verma — Staff Backend Engineer
                  </h3>
                  <p className="muted text-sm" style={{ marginTop: 6 }}>
                    4/4 sample tests passed. Clear time/space complexity explanation and edge-case
                    handling observed in the live session.
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="report-score">8.4/10</div>
                  <span className="badge solid">High confidence</span>
                </div>
              </div>

              <div className="divider" />

              <div className="grid grid-3">
                <div>
                  <h3>Dimension evidence</h3>
                  <ul>
                    <li>Logic &amp; approach: 9/10 (hash-map O(n))</li>
                    <li>Correctness: 9/10 (4/4 tests passed)</li>
                    <li>Edge cases: 8/10 (duplicate keys handled)</li>
                    <li>Communication: 8/10 (explained trade-offs)</li>
                  </ul>
                </div>
                <div>
                  <h3>Strengths &amp; gaps</h3>
                  <ul>
                    <li>Strength: Structured problem decomposition</li>
                    <li>Gap: Probe distributed caching trade-offs</li>
                    <li>Red flags: None detected</li>
                  </ul>
                </div>
                <div>
                  <h3>Follow-up questions</h3>
                  <ul>
                    <li>How would you adapt this for streaming input?</li>
                    <li>Walk through memory bounds at 10M keys.</li>
                  </ul>
                </div>
              </div>

              <div className="divider" />

              <div className="row wrap" style={{ justifyContent: "space-between" }}>
                <span className="text-sm">
                  <strong>Human decision required:</strong> AI never auto-rejects or moves stages.
                </span>
                <div className="row" style={{ gap: 8 }}>
                  <span className="badge solid">Advance</span>
                  <span className="badge">Hold</span>
                  <span className="badge">Reject</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Audience Section — Agencies & Companies */}
        <section className="lp-sec">
          <div className="lp-container">
            <div className="lp-sec-head">
              <div className="eyebrow">Who it&apos;s for</div>
              <h2 className="lp-sec-title">Tailored for agencies and in-house teams</h2>
            </div>

            <div className="grid grid-2">
              <article id="for-agencies" className="card stack" style={{ padding: 28 }}>
                <Users size={20} color="#071512" />
                <h3>For hiring agencies</h3>
                <p className="muted text-sm">
                  Run structured technical rounds for every client without sharing cross-client data.
                </p>
                <div className="hairline-row">
                  <span className="text-sm">Dedicated client layer with scoped viewer access</span>
                </div>
                <div className="hairline-row">
                  <span className="text-sm">Shareable, revocable single-report client links</span>
                </div>
                <div className="hairline-row">
                  <span className="text-sm">Consistent technical signal for faster client sign-off</span>
                </div>
              </article>

              <article id="for-companies" className="card stack" style={{ padding: 28 }}>
                <Building2 size={20} color="#071512" />
                <h3>For startups &amp; companies</h3>
                <p className="muted text-sm">
                  Give every interviewer a clean, repeatable rubric and move strong candidates fast.
                </p>
                <div className="hairline-row">
                  <span className="text-sm">Direct hiring pipeline without agency overhead</span>
                </div>
                <div className="hairline-row">
                  <span className="text-sm">Less resume bias via verified coding evidence</span>
                </div>
                <div className="hairline-row">
                  <span className="text-sm">Audited human decisions &amp; clean offer tracking</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 8. Trust and Privacy */}
        <section className="lp-sec-tinted">
          <div className="lp-container">
            <div className="lp-sec-head">
              <div className="eyebrow">Trust &amp; privacy</div>
              <h2 className="lp-sec-title">Built for candidate respect and workspace security</h2>
            </div>

            <div className="grid grid-3">
              {[
                { title: "Candidate consent", desc: "Explicit identity, consent, and AI-policy acknowledgement before starting; recording stays off unless consented." },
                { title: "Private resume storage", desc: "Resumes live in a private storage bucket and open only via short-lived server-signed URLs." },
                { title: "Expiring & revocable links", desc: "Guest interview and report-share tokens are hashed server-side and can be revoked immediately." },
                { title: "Workspace isolation", desc: "Row-level security ensures no workspace or client viewer can ever query another team's records." },
                { title: "Human final decision", desc: "Owners, recruiters, and hiring managers confirm every Advance, Hold, or Reject outcome." },
                { title: "No AI-only rejection", desc: "Reports organize evidence and test results; AI never auto-rejects or mutates pipeline stages." },
              ].map((item) => (
                <div className="card stack" key={item.title}>
                  <div className="row" style={{ gap: 8 }}>
                    {item.title === "Candidate consent" ? (
                      <UserCheck size={16} color="#E4572E" />
                    ) : item.title === "Private resume storage" ? (
                      <Lock size={16} color="#071512" />
                    ) : (
                      <ShieldCheck size={16} color="#071512" />
                    )}
                    <h3>{item.title}</h3>
                  </div>
                  <p className="muted text-sm" style={{ margin: 0 }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 9. FAQ, Final CTA & Footer */}
        <section id="faq" className="lp-sec">
          <div className="lp-container">
            <div className="lp-sec-head">
              <div className="eyebrow">FAQ</div>
              <h2 className="lp-sec-title">Questions teams ask first</h2>
            </div>

            <div className="stack" style={{ gap: 12, maxWidth: 820 }}>
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div className="lp-faq-item" key={item.q}>
                    <button
                      type="button"
                      className="lp-faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        size={16}
                        style={{
                          transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                          transition: "transform 160ms ease",
                        }}
                      />
                    </button>
                    {isOpen && <div className="lp-faq-body">{item.a}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="lp-sec" style={{ paddingTop: 0 }}>
          <div className="lp-container">
            <div className="lp-final-cta">
              <div className="lp-eyebrow-pill">Ready to hire on evidence</div>
              <h2>Run your next technical interview in one focused room.</h2>
              <p className="lp-hero-sub" style={{ fontSize: 15 }}>
                Create an agency or company workspace in under two minutes.
              </p>
              <Link href="/signup" className="lp-btn-light">
                Start hiring <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container">
          <div className="lp-footer-grid">
            <div className="stack" style={{ gap: 10 }}>
              <strong style={{ color: "#F5F0E6", fontSize: 18, fontFamily: "var(--font-display)" }}>
                brieflypicked<span style={{ color: "#E4572E" }}>.</span>
              </strong>
              <p style={{ margin: 0, fontSize: 13, maxWidth: 280 }}>
                Evidence-based technical hiring for agencies and engineering teams.
              </p>
            </div>
            <div>
              <h4>Product</h4>
              <a href="#product-story">Interview Room</a>
              <a href="#product-story">Evidence Reports</a>
              <a href="#how-it-works">How it works</a>
            </div>
            <div>
              <h4>Teams</h4>
              <a href="#for-agencies">For Agencies</a>
              <a href="#for-companies">For Companies</a>
              <a href="#faq">FAQ</a>
            </div>
            <div>
              <h4>Legal &amp; Access</h4>
              <Link href="/login">Login</Link>
              <Link href="/signup">Get started</Link>
              <a href="#faq">Privacy &amp; Consent</a>
              <a href="mailto:hello@brieflypicked.com">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
