"use client";

import Link from "next/link";
import { useState } from "react";
import { Building2, Check, Code2, FileText, Menu, UserPlus, Users, X } from "lucide-react";
import { Logo } from "@/components/Logo";

export function LandingPage({
  demoAvailable,
  onEnterDemo,
}: {
  demoAvailable: boolean;
  onEnterDemo?: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="home-shell">
      {/* 1. Simple white sticky top navigation */}
      <header className="home-nav">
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
        {/* 2. One minimal hero section + 3. One clean product preview */}
        <section id="product" className="home-hero">
          <div className="home-container home-hero-grid">
            <div className="home-hero-copy">
              <h1 className="home-headline">Hire on evidence, not resume claims.</h1>
              <p className="home-lead">
                BrieflyPicked brings the resume, job description, live coding round, and AI evidence
                report into one simple workspace.
              </p>
              <div className="home-hero-actions">
                <Link href="/signup" className="btn">
                  Get started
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
              <p className="home-trust">For hiring agencies and startups</p>
            </div>

            <div className="preview-card" aria-label="Interview Room preview">
              <div className="preview-header">
                <div>
                  <div className="preview-name">Aarav Kapoor</div>
                  <div className="preview-role">Senior Frontend Engineer</div>
                </div>
                <span className="preview-decision">Decision: Advance</span>
              </div>

              <div className="preview-context">
                <div>
                  <div className="preview-label">Resume claim</div>
                  <div className="preview-text">Led React 19 migration and cut p99 latency by 42%.</div>
                </div>
                <div>
                  <div className="preview-label">Job requirement</div>
                  <div className="preview-text">Strong state modeling and edge-case reasoning.</div>
                </div>
              </div>

              <pre className="preview-code" aria-label="Live code preview">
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

              <div className="preview-footer">
                <span className="preview-pass">
                  <Check size={14} /> 4/4 tests passed
                </span>
                <span className="preview-score">Evidence score 8.4/10</span>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Three simple steps */}
        <section id="how-it-works" className="home-section">
          <div className="home-container">
            <h2 className="home-h2">How it works</h2>
            <div className="home-steps">
              <div className="home-step">
                <div className="home-step-icon">
                  <UserPlus size={18} />
                </div>
                <h3>1. Add the role and candidate</h3>
                <p>Save the job description, upload the private resume, and note key claims.</p>
              </div>
              <div className="home-step">
                <div className="home-step-icon">
                  <Code2 size={18} />
                </div>
                <h3>2. Run the technical interview</h3>
                <p>Send a secure guest link and evaluate live code, notes, and rubric in one view.</p>
              </div>
              <div className="home-step">
                <div className="home-step-icon">
                  <FileText size={18} />
                </div>
                <h3>3. Review the evidence report</h3>
                <p>Read structured proof, share it with stakeholders, and make the final call.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Two audience options */}
        <section id="audiences" className="home-section">
          <div className="home-container">
            <div className="home-audiences">
              <div className="home-audience-card">
                <div className="home-step-icon">
                  <Users size={18} />
                </div>
                <h3>For hiring agencies</h3>
                <p>
                  Organize roles by client and share clean, revocable evidence reports for faster
                  client sign-off.
                </p>
                <Link href="/signup" className="home-link">
                  Create agency workspace
                </Link>
              </div>

              <div className="home-audience-card">
                <div className="home-step-icon">
                  <Building2 size={18} />
                </div>
                <h3>For startups and companies</h3>
                <p>
                  Run consistent technical rounds across your team without scattered docs or resume
                  bias.
                </p>
                <Link href="/signup" className="home-link">
                  Create company workspace
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 6. One final call-to-action */}
        <section className="home-section">
          <div className="home-container">
            <div className="home-cta">
              <h2 className="home-cta-title">Start hiring with evidence.</h2>
              <Link href="/signup" className="btn">
                Get started
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 7. Simple footer */}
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
