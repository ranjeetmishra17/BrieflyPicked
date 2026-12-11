import type { DemoState } from "./types";

export const demoState: DemoState = {
  workspace: { id: "ws-demo", name: "BrieflyPicked Demo Workspace", type: "agency" },
  clients: [
    { id: "client-1", workspaceId: "ws-demo", name: "Northstar Fintech", contactEmail: "hiring@northstar.example" },
    { id: "client-2", workspaceId: "ws-demo", name: "Loopwork SaaS", contactEmail: "talent@loopwork.example" },
  ],
  roles: [
    {
      id: "role-1", workspaceId: "ws-demo", clientId: "client-1", title: "Frontend Engineer", level: "Mid-level",
      jd: "Build accessible React interfaces, reason about state and performance, write tested JavaScript, and explain trade-offs clearly.",
      skills: ["JavaScript", "React", "Testing", "Performance"],
    },
    {
      id: "role-2", workspaceId: "ws-demo", clientId: "client-2", title: "Backend Engineer", level: "Senior",
      jd: "Design reliable APIs, model data carefully, handle edge cases, and communicate system trade-offs.",
      skills: ["Node.js", "APIs", "PostgreSQL", "System design"],
    },
  ],
  candidates: [
    {
      id: "cand-1", workspaceId: "ws-demo", roleId: "role-1", name: "Aarav Kapoor (sample)", email: "aarav@example.com",
      stage: "Technical", resumeClaims: ["React dashboards", "JavaScript algorithms", "Jest testing", "Performance optimisation"], consent: true,
    },
    {
      id: "cand-2", workspaceId: "ws-demo", roleId: "role-2", name: "Meera Shah (sample)", email: "meera@example.com",
      stage: "Screening", resumeClaims: ["Node.js APIs", "PostgreSQL", "Redis caching"], consent: true,
    },
    {
      id: "cand-3", workspaceId: "ws-demo", roleId: "role-1", name: "Kabir Rao (sample)", email: "kabir@example.com",
      stage: "Applied", resumeClaims: ["TypeScript", "React", "Accessibility"], consent: false,
    },
  ],
  reports: [
    {
      id: "report-1", workspaceId: "ws-demo", candidateId: "cand-1", roleId: "role-1", shareToken: "demo-report",
      overall: 8.0, confidence: "Medium",
      summary: "Strong problem decomposition and clean JavaScript. Edge-case handling was good; performance reasoning should be probed further.",
      evidence: ["All sample tests passed", "Explained hash-map trade-off before coding", "Handled empty-input case after one prompt"],
      strengths: ["Clear approach", "Readable code", "Good debugging narration"],
      gaps: ["Complexity explanation was brief", "React performance claim not yet evidenced"],
      followUps: ["Ask how they would profile a slow React list", "Change the constraint and ask for an in-place variant"],
      claimVerification: [
        { claim: "JavaScript algorithms", status: "Evidenced", evidence: "Solved the coding task and explained the approach." },
        { claim: "React dashboards", status: "Partly evidenced", evidence: "Discussed component state; no live React task in this round." },
        { claim: "Performance optimisation", status: "Not evidenced", evidence: "No profiling example was explored." },
      ],
      rubric: { problem: 8, approach: 9, correctness: 8, edgeCases: 7, complexity: 7, codeQuality: 9, communication: 8 },
      decision: "Pending", createdAt: "2026-12-07T00:00:00.000Z", modelVersion: "demo-rule-engine-v1", rubricVersion: "tech-rubric-v1",
    },
  ],
  offers: [
    { id: "offer-1", workspaceId: "ws-demo", candidateId: "cand-1", roleId: "role-1", title: "Frontend Engineer offer", compensation: "To be confirmed", status: "Draft" },
  ],
};

export const starterCode = `function twoSum(nums, target) {\n  // Return indices of two numbers that add up to target.\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`;
