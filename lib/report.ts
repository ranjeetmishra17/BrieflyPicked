import type { Candidate, Report, ReportDimension, Role, Rubric, TestResult } from "./types";

export const EMPTY_RUBRIC: Rubric = {
  problem: 0,
  approach: 0,
  correctness: 0,
  edgeCases: 0,
  complexity: 0,
  codeQuality: 0,
  communication: 0,
};

export function averageRubric(rubric: Rubric): number {
  const values = Object.values(rubric);
  const scored = values.filter((v) => v > 0);
  if (scored.length === 0) return 0;
  return Math.round((scored.reduce((sum, value) => sum + value, 0) / scored.length) * 10) / 10;
}

/**
 * Evidence-consistent report generator (used when no external AI key is configured).
 * Failed automated tests materially cap correctness, overall score, confidence,
 * red flags, and recommendation so 0/4 tests can never suggest Advance.
 */
export function generateDemoReport(args: {
  workspaceId: string;
  candidate: Candidate;
  role: Role;
  rubric: Rubric;
  tests: TestResult[];
  notes: string;
}): Report {
  const totalTests = args.tests.length;
  const passed = args.tests.filter((test) => test.passed).length;
  const passRate = totalTests > 0 ? passed / totalTests : null;

  const effectiveRubric: Rubric = {
    ...args.rubric,
    correctness:
      passRate !== null
        ? Math.min(args.rubric.correctness || Math.round(passRate * 10), Math.round(passRate * 10))
        : args.rubric.correctness,
  };

  let overall = averageRubric(effectiveRubric);
  if (totalTests > 0 && passed === 0) {
    overall = Math.min(overall, 4.5);
  } else if (passRate !== null && passRate < 0.5) {
    overall = Math.min(overall, 5.9);
  }

  const confidence: "High" | "Medium" | "Low" =
    totalTests > 0 && passed === 0
      ? "Low"
      : args.notes.trim().length > 40 && totalTests > 0
        ? "Medium"
        : "Low";

  const recommendation =
    totalTests > 0 && passed === 0
      ? overall >= 3.5
        ? "Hold"
        : "Reject"
      : passRate !== null && passRate < 0.75
        ? overall >= 5
          ? "Hold"
          : "Reject"
        : overall >= 7.5
          ? "Advance"
          : overall >= 5.5
            ? "Hold"
            : "Reject";

  const noteSnippet = args.notes.trim() || "No interviewer note captured";
  const redFlags: string[] = [];
  if (totalTests > 0 && passed === 0) {
    redFlags.push(`0/${totalTests} automated sample tests passed.`);
  } else if (passRate !== null && passRate < 0.5) {
    redFlags.push(`Low test pass rate (${passed}/${totalTests} tests passed).`);
  }
  if (!args.notes.trim()) {
    redFlags.push("No interviewer notes were recorded during the session.");
  }

  const dimensions: ReportDimension[] = [
    { key: "problem", label: "Problem understanding", score: effectiveRubric.problem, evidence: noteSnippet, confidence },
    { key: "approach", label: "Approach", score: effectiveRubric.approach, evidence: noteSnippet, confidence },
    { key: "correctness", label: "Correctness", score: effectiveRubric.correctness, evidence: totalTests > 0 ? `${passed}/${totalTests} sample tests passed` : "No tests executed", confidence },
    { key: "edgeCases", label: "Edge cases", score: effectiveRubric.edgeCases, evidence: totalTests > 0 ? `Evaluated against ${totalTests} test cases` : "No tests executed", confidence },
    { key: "complexity", label: "Complexity", score: effectiveRubric.complexity, evidence: noteSnippet, confidence },
    { key: "codeQuality", label: "Code quality", score: effectiveRubric.codeQuality, evidence: noteSnippet, confidence },
    { key: "debugging", label: "Debugging", score: effectiveRubric.correctness, evidence: totalTests > 0 ? `${passed}/${totalTests} tests verified` : "No tests executed", confidence },
    { key: "communication", label: "Communication", score: effectiveRubric.communication, evidence: noteSnippet, confidence },
  ];

  return {
    id: `report-${Date.now()}`,
    workspaceId: args.workspaceId,
    candidateId: args.candidate.id,
    roleId: args.role.id,
    shareToken: `demo-${Date.now().toString(36)}`,
    overall,
    confidence,
    summary: `${args.candidate.name} scored ${overall}/10 on the structured rubric. ${passed}/${totalTests} sample tests passed. Human review is required before any decision.`,
    evidence: [
      `${passed}/${totalTests} JavaScript tests passed`,
      args.notes.trim() ? `Interviewer note: ${args.notes.trim()}` : "No interviewer note captured",
      `Role skills assessed against: ${args.role.skills.join(", ")}`,
    ],
    strengths:
      overall >= 7 && (passRate === null || passRate >= 0.75)
        ? ["Structured approach", "Test results and notes support human review"]
        : ["Completed the technical session"],
    gaps:
      totalTests > 0 && passed === 0
        ? ["Solution did not pass any automated test cases", "Probe correctness and debugging before considering advancement"]
        : overall >= 7
          ? ["Probe one claim more deeply in the next round"]
          : ["Needs stronger evidence before advancing"],
    redFlags,
    dimensions,
    followUps: ["Ask the candidate to explain the main trade-off", "Change one constraint and observe adaptation"],
    claimVerification: args.candidate.resumeClaims.map((claim, index) => ({
      claim,
      status: index === 0 && passed > 0 ? "Evidenced" : index < 2 ? "Partly evidenced" : "Not evidenced",
      evidence: index === 0 && passed > 0 ? "Observed in the live coding exercise." : "Not directly observed in this round.",
    })),
    rubric: effectiveRubric,
    decision: "Pending",
    recommendation,
    createdAt: new Date().toISOString(),
    modelVersion: "rule-engine-v1",
    rubricVersion: "tech-rubric-v1",
    promptVersion: "logic-report-v1",
    isDemo: true,
  };
}
