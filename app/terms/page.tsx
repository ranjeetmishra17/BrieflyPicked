import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = {
  title: "Terms of Service — BrieflyPicked",
  description: "Terms governing use of the BrieflyPicked technical interviewing and hiring workspace platform.",
  openGraph: {
    title: "Terms of Service — BrieflyPicked",
    description: "Terms governing use of the BrieflyPicked technical interviewing and hiring workspace platform.",
    type: "website",
  },
};

export default function TermsPage() {
  return (
    <div className="home-shell">
      <header className="public-header">
        <div className="public-header-inner">
          <Link href="/" style={{ textDecoration: "none" }}>
            <Logo />
          </Link>
          <div className="row" style={{ gap: 10 }}>
            <Link href="/privacy" className="btn ghost sm">
              Privacy
            </Link>
            <Link href="/login" className="btn secondary sm">
              Log in
            </Link>
          </div>
        </div>
      </header>

      <main className="public-shell" style={{ maxWidth: 820 }}>
        <article className="card stack" style={{ padding: "32px 28px", gap: 20 }}>
          <div className="stack" style={{ gap: 6 }}>
            <div className="eyebrow">Legal &amp; Trust</div>
            <h1 style={{ fontSize: 28 }}>Terms of Service</h1>
            <p className="muted text-sm">
              Last updated: [INSERT EFFECTIVE DATE] · Operator: [LEGAL ENTITY NAME], [REGISTERED ADDRESS]
            </p>
          </div>

          <div className="divider" />

          <section className="stack" style={{ gap: 8 }}>
            <h2>1. Service scope</h2>
            <p className="text-sm muted">
              BrieflyPicked provides workspace software for hiring agencies and companies to manage technical
              interview pipelines, live coding rounds, structured rubrics, evidence-based reports, report sharing,
              and offer drafts.
            </p>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2>2. Agency &amp; company responsibilities</h2>
            <p className="text-sm muted">
              You are responsible for ensuring you have lawful basis and candidate consent to collect resumes, conduct
              interviews, record audio/video (when explicitly enabled), and share evaluation reports with authorized
              clients or hiring managers. You must keep workspace credentials confidential and assign appropriate team
              roles.
            </p>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2>3. Human final hiring decisions</h2>
            <p className="text-sm muted">
              AI-generated summaries and scores are provided as structured decision-support only. BrieflyPicked does
              not perform automated candidate rejection. Your team must independently review evidence and make every
              Advance, Hold, Reject, or Offer decision in compliance with applicable employment laws.
            </p>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2>4. Acceptable use</h2>
            <p className="text-sm muted">
              You may not upload malicious code intended to escape execution sandboxes, attempt to access another
              workspace&apos;s data, share private candidate information outside authorized workflows, or abuse API
              endpoints.
            </p>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2>5. Availability, liability &amp; termination</h2>
            <p className="text-sm muted">
              We aim to keep the service reliable but provide it &ldquo;as is&rdquo; without warranties of
              uninterrupted availability. Liability is limited to the extent permitted by applicable law: [INSERT
              LIABILITY CAP / JURISDICTION TERMS]. Either party may terminate an account at any time; workspace
              data may be exported or deleted upon request prior to closure.
            </p>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2>6. Governing law &amp; contact</h2>
            <p className="text-sm muted">
              These Terms are governed by the laws of [INSERT GOVERNING JURISDICTION]. For legal inquiries, contact
              [LEGAL CONTACT EMAIL].
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
