import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";
import { validateReportShareToken } from "@/lib/supabase/guest-links";

export const dynamic = "force-dynamic";

export default async function SharedReportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await validateReportShareToken(token);

  return (
    <>
      <header className="public-header">
        <div className="public-header-inner">
          <div className="row">
            <Logo />
            <Link className="btn ghost sm" href="/">
              <ArrowLeft size={14} /> Workspace
            </Link>
          </div>
          <div className="row" style={{ gap: 8 }}>
            {result.ok &&
              (result.report.isDemo ||
                result.report.modelVersion.toLowerCase().includes("demo")) && (
                <span className="badge gold">Demo report</span>
              )}
            <span className="demo-pill">Shared report</span>
          </div>
        </div>
      </header>

      <main className="public-shell stack">
        {!result.ok ? (
          <section className="card stack">
            <h1>Report link unavailable</h1>
            <p className="muted text-sm">{result.error}</p>
          </section>
        ) : (
          <>
            <div className="stack" style={{ gap: 6 }}>
              <div className="eyebrow">Evidence-based logic report</div>
              <h1 style={{ fontSize: "clamp(24px, 4vw, 32px)" }}>{result.candidateName}</h1>
              <p className="muted">
                {result.roleTitle} {result.roleLevel ? `· ${result.roleLevel}` : ""}
              </p>
            </div>

            <section className="card report-doc">
              <div className="row wrap" style={{ alignItems: "flex-start" }}>
                <div style={{ maxWidth: 580 }}>
                  <p className="muted">{result.report.summary}</p>
                  <p className="muted text-xs mono" style={{ marginTop: 8 }}>
                    Model: {result.report.modelVersion} · Rubric: {result.report.rubricVersion}
                    {result.report.promptVersion ? ` · Prompt: ${result.report.promptVersion}` : ""}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="report-score">{result.report.overall}/10</div>
                  <div style={{ marginTop: 6 }}>
                    <span className="badge gold">{result.report.confidence} confidence</span>
                  </div>
                </div>
              </div>

              <div className="divider" />

              <div className="grid grid-3">
                <div>
                  <h3>Evidence</h3>
                  <ul>
                    {result.report.evidence.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3>Strengths</h3>
                  <ul>
                    {result.report.strengths.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3>Gaps</h3>
                  <ul>
                    {result.report.gaps.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="divider" />

              <div>
                <h3 style={{ marginBottom: 8 }}>Resume-claim verification</h3>
                {result.report.claimVerification.map((item) => (
                  <div className="hairline-row" key={item.claim}>
                    <span>
                      <strong>{item.claim}</strong>
                      <br />
                      <span className="muted" style={{ fontSize: 13 }}>
                        {item.evidence}
                      </span>
                    </span>
                    <span className={item.status === "Evidenced" ? "badge gold" : "badge"}>
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}
