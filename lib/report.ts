import type { Candidate, Decision, Report, ReportDimension, Role, Rubric, TestResult } from "./types";

export function averageRubric(rubric: Rubric): number {
  const values = Object.values(rubric);
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}

/**
 * Demo report generator. Used when no AI provider key is configured,
 * keeping the same evidence/confidence/reproducibility/human-decision contract.
 */
export function generateDemoReport(args: {
  workspaceId: string; candidate: Candidate; role: Role; rubric: Rubric; tests: TestResult[]; notes: string;
}): Report {
  const passed = args.tests.filter((test) => test.passed).length;
  const overall = averageRubric(args.rubric);
  const confidence: "High" | "Medium" | "Low" =
    args.notes.trim().length > 40 && args.tests.length > 0 ? "Medium" : "Low";
  const recommendation: Decision = overall >= 7.5 ? "Advance" : overall >= 5.5 ? "Hold" : "Reject";
  const noteSnippet = args.notes.trim() || "No interviewer note captured";

  const dimensions: ReportDimension[] = [
    { key: "problem", label: "Problem understanding", score: args.rubric.problem, evidence: noteSnippet, confidence },
    { key: "approach", label: "Approach", score: args.rubric.approach, evidence: noteSnippet, confidence },
    { key: "correctness", label: "Correctness", score: args.rubric.correctness, evidence: `${passed}/${args.tests.length} sample tests passed`, confidence },
    { key: "edgeCases", label: "Edge cases", score: args.rubric.edgeCases, evidence: args.tests.length > 0 ? `Evaluated against ${args.tests.length} test cases` : "No tests executed", confidence },
    { key: "complexity", label: "Complexity", score: args.rubric.complexity, evidence: noteSnippet, confidence },
    { key: "codeQuality", label: "Code quality", score: args.rubric.codeQuality, evidence: noteSnippet, confidence },
    { key: "debugging", label: "Debugging", score: args.rubric.correctness, evidence: `${passed}/${args.tests.length} tests verified`, confidence },
    { key: "communication", label: "Communication", score: args.rubric.communication, evidence: noteSnippet, confidence },
  ];

  return {
    id: `report-${Date.now()}`,
    workspaceId: args.workspaceId,
    candidateId: args.candidate.id,
    roleId: args.role.id,
    shareToken: `demo-${Date.now().toString(36)}`,
    overall,
    confidence,
    summary: `${args.candidate.name} scored ${overall}/10 on the structured rubric. ${passed}/${args.tests.length} sample tests passed. Human review is required before any decision.`,
    evidence: [
      `${passed}/${args.tests.length} JavaScript tests passed`,
      args.notes.trim() ? `Interviewer note: ${args.notes.trim()}` : "No interviewer note captured",
      `Role skills assessed against: ${args.role.skills.join(", ")}`,
    ],
    strengths: overall >= 7 ? ["Structured approach", "Evidence supports progressing to human review"] : ["Completed the technical exercise"],
    gaps: overall >= 7 ? ["Probe one claim more deeply in the next round"] : ["Needs stronger evidence before advancing"],
    redFlags: passed === 0 && args.tests.length > 0 ? ["No sample test cases passed during the technical round"] : [],
    dimensions,
    followUps: ["Ask the candidate to explain the main trade-off", "Change one constraint and observe adaptation"],
    claimVerification: args.candidate.resumeClaims.map((claim, index) => ({
      claim,
      status: index === 0 && passed > 0 ? "Evidenced" : index < 2 ? "Partly evidenced" : "Not evidenced",
      evidence: index === 0 && passed > 0 ? "Observed in the live coding exercise." : "Not directly observed in this round.",
    })),
    rubric: args.rubric,
    decision: "Pending",
    recommendation,
    createdAt: new Date().toISOString(),
    modelVersion: "demo-rule-engine-v1",
    rubricVersion: "tech-rubric-v1",
    promptVersion: "logic-report-v1",
    isDemo: true,
  };
}
