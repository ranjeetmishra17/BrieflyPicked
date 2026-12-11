import { describe, expect, it } from "vitest";
import { runTwoSumTests } from "@/lib/code-runner";
import { demoState, starterCode } from "@/lib/demo-data";
import { averageRubric, generateDemoReport } from "@/lib/report";

describe("demo code runner", () => {
  it("passes the starter solution", () => {
    expect(runTwoSumTests(starterCode).every((result) => result.passed)).toBe(true);
  });
  it("reports a missing function", () => {
    expect(runTwoSumTests("const x = 1;")[0].passed).toBe(false);
  });
});

describe("demo report", () => {
  it("averages rubric scores", () => {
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
});
