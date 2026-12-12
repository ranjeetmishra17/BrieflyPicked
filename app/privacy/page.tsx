import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = {
  title: "Privacy Policy — BrieflyPicked",
  description: "How BrieflyPicked handles account data, candidate resumes, interview records, AI evaluations, and security.",
  openGraph: {
    title: "Privacy Policy — BrieflyPicked",
    description: "How BrieflyPicked handles account data, candidate resumes, interview records, AI evaluations, and security.",
    type: "website",
  },
};

export default function PrivacyPage() {
  return (
    <div className="home-shell">
      <header className="public-header">
        <div className="public-header-inner">
          <Link href="/" style={{ textDecoration: "none" }}>
            <Logo />
          </Link>
          <div className="row" style={{ gap: 10 }}>
            <Link href="/terms" className="btn ghost sm">
              Terms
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
            <h1 style={{ fontSize: 28 }}>Privacy Policy</h1>
            <p className="muted text-sm">
              Last updated: [INSERT EFFECTIVE DATE] · Operator: [LEGAL ENTITY NAME], [REGISTERED ADDRESS]
            </p>
          </div>

          <div className="divider" />

          <section className="stack" style={{ gap: 8 }}>
            <h2>1. Information we collect</h2>
            <p className="text-sm muted">
              We process account data for workspace members (name, work email, role, authentication records) and hiring
              data uploaded or generated during recruitment: candidate contact details, resumes, job descriptions,
              code submissions, test results, interviewer notes, rubric scores, and optional consent-based video/audio
              or transcripts.
            </p>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2>2. Candidate consent &amp; AI evaluation</h2>
            <p className="text-sm muted">
              Candidates joining via an interview link must acknowledge identity confirmation, AI-assistance rules,
              and privacy consent before starting. Recording and transcription are off by default and start only
              after explicit candidate consent, which can be withdrawn inside the session. AI-generated evaluation
              summaries are decision-support tools only; final hiring decisions are always made by a human reviewer.
            </p>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2>3. Report sharing &amp; access control</h2>
            <p className="text-sm muted">
              Candidate resumes are stored privately and accessed only via short-lived signed URLs after verifying
              workspace membership. Interview links and report-share links use hashed, expiring, revocable tokens and
              expose only the single interview or report intended for that link.
            </p>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2>4. Subprocessors &amp; service providers</h2>
            <p className="text-sm muted">
              We use infrastructure providers strictly to operate the service: database/authentication/private storage
              (Supabase), hosting (Vercel), and — when enabled by the workspace deployment — transactional email,
              live video, AI evaluation, and isolated code execution providers.
            </p>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2>5. Data retention, deletion &amp; rights</h2>
            <p className="text-sm muted">
              Hiring data is retained according to your workspace&apos;s recruitment policy: [INSERT DEFAULT RETENTION
              PERIOD]. Workspace owners and admins may delete candidates, roles, clients, or request full account
              deletion. Candidates may request access, correction, or deletion of their personal data by contacting the
              hiring organization or emailing [PRIVACY CONTACT EMAIL].
            </p>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2>6. Security</h2>
            <p className="text-sm muted">
              We enforce encrypted transport (HTTPS), row-level security for workspace isolation, server-side-only
              provider credentials, and hashed guest/share tokens. No online service can guarantee absolute security,
              so please notify [SECURITY CONTACT EMAIL] immediately if you suspect unauthorized access.
            </p>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2>7. Contact</h2>
            <p className="text-sm muted">
              Questions regarding this Privacy Policy should be directed to [PRIVACY CONTACT EMAIL] at [LEGAL ENTITY
              NAME].
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
