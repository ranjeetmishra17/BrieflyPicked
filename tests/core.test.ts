import { describe, expect, it } from "vitest";
import { runTwoSumTests } from "@/lib/code-runner";
import { demoState, starterCode } from "@/lib/demo-data";
import { averageRubric, EMPTY_RUBRIC, generateDemoReport } from "@/lib/report";

describe("demo code runner", () => {
  it("passes the starter solution", () => {
    expect(runTwoSumTests(starterCode).every((result) => result.passed)).toBe(true);
  });
  it("reports a missing function", () => {
    expect(runTwoSumTests("const x = 1;")[0].passed).toBe(false);
  });
});

describe("demo report", () => {
  it("averages rubric scores and treats unscored rubric as 0", () => {
    expect(averageRubric(EMPTY_RUBRIC)).toBe(0);
    expect(averageRubric({ problem: 8, approach: 8, correctness: 8, edgeCases: 8, complexity: 8, codeQuality: 8, communication: 8 })).toBe(8);
  });
  it("keeps human decision pending", () => {
    const report = generateDemoReport({
      workspaceId: demoState.workspace.id,
      candidate: demoState.candidates[0],
      role: demoState.roles[0],
      rubric: demoState.reports[0].rubric,
      tests: runTwoSumTests(starterCode),
      notes: "Explained the hash-map approach clearly and handled follow-up questions well.",
    });
    expect(report.decision).toBe("Pending");
    expect(report.evidence.length).toBeGreaterThan(0);
    expect(report.claimVerification.length).toBe(demoState.candidates[0].resumeClaims.length);
  });
  it("never suggests Advance when 0/4 tests pass", () => {
    const failedTests = [
      { name: "Case 1", passed: false, detail: "Failed" },
      { name: "Case 2", passed: false, detail: "Failed" },
      { name: "Case 3", passed: false, detail: "Failed" },
      { name: "Case 4", passed: false, detail: "Failed" },
    ];
    const report = generateDemoReport({
      workspaceId: demoState.workspace.id,
      candidate: demoState.candidates[0],
      role: demoState.roles[0],
      rubric: { problem: 8, approach: 8, correctness: 8, edgeCases: 8, complexity: 8, codeQuality: 8, communication: 8 },
      tests: failedTests,
      notes: "Discussed approach clearly but implementation failed all cases.",
    });
    expect(report.overall).toBeLessThanOrEqual(4.5);
    expect(report.confidence).toBe("Low");
    expect(report.recommendation).not.toBe("Advance");
    expect(report.redFlags?.some((f) => f.includes("0/4"))).toBe(true);
  });
});
