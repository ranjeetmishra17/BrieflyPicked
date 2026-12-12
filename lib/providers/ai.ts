import { generateDemoReport } from "@/lib/report";
import type {
  Candidate,
  Decision,
  Report,
  ReportDimension,
  ResumeClaimsExtraction,
  Role,
  Rubric,
  TestResult,
} from "@/lib/types";

export const RESUME_CLAIMS_PROMPT_VERSION = "resume-claims-v1";
export const LOGIC_REPORT_PROMPT_VERSION = "logic-report-v1";
export const TECH_RUBRIC_VERSION = "tech-rubric-v1";

type SupportedProvider = "openai" | "anthropic" | "gemini";

let cachedGeminiModel: string | null = null;

export function getAiProviderConfig(): {
  configured: boolean;
  provider: SupportedProvider | null;
  model: string;
} {
  const rawProvider = (process.env.AI_PROVIDER ?? "").trim().toLowerCase();
  const geminiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  const genericKey = (process.env.AI_API_KEY ?? "").trim();
  const geminiModel = (process.env.GEMINI_MODEL ?? "").trim();
  const modelEnv = (process.env.AI_MODEL ?? "").trim();

  if (!genericKey && !geminiKey) {
    return { configured: false, provider: null, model: "demo-rule-engine-v1" };
  }

  const provider: SupportedProvider = geminiKey && !genericKey
    ? "gemini"
    : rawProvider === "anthropic" || rawProvider === "gemini"
      ? rawProvider
      : geminiKey && rawProvider === ""
        ? "gemini"
        : "openai";
  const defaultModel =
    provider === "anthropic"
      ? "claude-3-5-sonnet-latest"
      : provider === "gemini"
        ? "gemini-2.5-flash"
        : "gpt-4o-mini";

  return {
    configured: true,
    provider,
    model: (provider === "gemini" ? geminiModel || modelEnv : modelEnv) || defaultModel,
  };
}

async function callProviderJson(
  systemPrompt: string,
  userPrompt: string
): Promise<{ json: Record<string, unknown>; model: string }> {
  const config = getAiProviderConfig();
  const apiKey =
    config.provider === "gemini"
      ? (process.env.GEMINI_API_KEY ?? process.env.AI_API_KEY ?? "").trim()
      : (process.env.AI_API_KEY ?? "").trim();
  if (!config.configured || !config.provider || !apiKey) {
    throw new Error("AI provider is not configured.");
  }

  if (config.provider === "openai") {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenAI request failed (${res.status})`);
    }
    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = payload.choices?.[0]?.message?.content ?? "{}";
    return { json: JSON.parse(text) as Record<string, unknown>, model: config.model };
  }

  if (config.provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: 1800,
        temperature: 0.2,
        system: `${systemPrompt} Return valid JSON only.`,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });
    if (!res.ok) {
      throw new Error(`Anthropic request failed (${res.status})`);
    }
    const payload = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text = payload.content?.find((b) => b.type === "text")?.text ?? "{}";
    return { json: JSON.parse(text) as Record<string, unknown>, model: config.model };
  }

  // Gemini (with cached dynamic model discovery on 404, 45s timeout, low-latency config, and single JSON-repair retry)
  async function discoverGeminiFlashModels(): Promise<string[]> {
    try {
      const listRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
        { signal: AbortSignal.timeout(10_000) }
      );
      if (!listRes.ok) return [];
      const data = (await listRes.json()) as {
        models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
      };
      const eligible = (data.models ?? [])
        .filter((m) => (m.supportedGenerationMethods ?? []).includes("generateContent"))
        .map((m) => (m.name ?? "").replace(/^models\//, ""))
        .filter(
          (n) =>
            n.length > 0 &&
            !n.includes("embedding") &&
            !n.includes("tts") &&
            !n.includes("image") &&
            !n.includes("thinking") &&
            !n.includes("audio") &&
            !n.includes("vision")
        );
      // Prefer fastest non-pro flash models first
      const ranked = eligible.sort((a, b) => {
        const score = (m: string) =>
          (m.includes("flash-lite") ? 3 : m.includes("flash") ? 2 : m.includes("pro") ? 0 : 1) +
          (m.includes("2.5") ? 0.5 : m.includes("2.0") ? 0.4 : 0);
        return score(b) - score(a);
      });
      return ranked.slice(0, 6);
    } catch {
      return [];
    }
  }

  async function requestGemini(promptText: string): Promise<{ text: string; modelUsed: string }> {
    const initialCandidates = Array.from(
      new Set([
        ...(cachedGeminiModel ? [cachedGeminiModel] : []),
        "gemini-flash-latest",
        config.model,
        "gemini-2.5-flash",
        "gemini-2.0-flash",
      ])
    );
    const tried = new Set<string>();
    const queue = [...initialCandidates];
    let discovered = false;
    let lastStatus = 0;
    let lastDetail = "";

    while (queue.length > 0) {
      const candidateModel = queue.shift()!;
      if (tried.has(candidateModel)) continue;
      tried.add(candidateModel);

      const useThinkingOff = candidateModel.includes("2.5-flash");
      const startedAt = Date.now();
      console.info(`[GEMINI TRY] model=${candidateModel} promptChars=${promptText.length}`);
      const makeRequest = async (includeThinkingConfig: boolean) =>
        fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidateModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(15_000),
            body: JSON.stringify({
              generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 1200,
                responseMimeType: "application/json",
                ...(includeThinkingConfig ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
              },
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ role: "user", parts: [{ text: promptText }] }],
            }),
          }
        );

      let res: Response;
      try {
        res = await makeRequest(useThinkingOff);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "timeout";
        console.warn(`[GEMINI FAIL] model=${candidateModel} ms=${Date.now() - startedAt} err=${msg}`);
        lastDetail = `${candidateModel}: ${msg}`;
        continue;
      }
      console.info(`[GEMINI STATUS] model=${candidateModel} status=${res.status} ms=${Date.now() - startedAt}`);
      if (res.status === 400 && useThinkingOff) {
        res = await makeRequest(false);
        console.info(`[GEMINI RETRY_NO_THINK] model=${candidateModel} status=${res.status} ms=${Date.now() - startedAt}`);
      }
      if (res.status === 404) {
        lastStatus = 404;
        lastDetail = `model ${candidateModel} not found`;
        if (!discovered) {
          discovered = true;
          const found = await discoverGeminiFlashModels();
          for (const m of found) {
            if (!tried.has(m)) queue.push(m);
          }
        }
        continue;
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        const msg = body.error?.message ? `: ${body.error.message.slice(0, 180)}` : "";
        throw new Error(`Gemini request failed (${res.status})${msg}`);
      }
      const payload = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      cachedGeminiModel = candidateModel;
      console.info(`[GEMINI OK] model=${candidateModel}`);
      return {
        text: payload.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}",
        modelUsed: candidateModel,
      };
    }
    throw new Error(
      `Gemini request failed (${lastStatus || 404}): ${lastDetail || "No supported Gemini model found"}`
    );
  }

  const first = await requestGemini(userPrompt);
  try {
    return { json: JSON.parse(first.text) as Record<string, unknown>, model: first.modelUsed };
  } catch {
    const repaired = await requestGemini(
      `Fix this malformed JSON and return strictly valid JSON only:\n${first.text.slice(0, 6000)}`
    );
    return { json: JSON.parse(repaired.text) as Record<string, unknown>, model: repaired.modelUsed };
  }
}

function demoExtractResumeClaims(input: {
  resumeText: string;
  roleTitle?: string;
  roleSkills?: string[];
}): ResumeClaimsExtraction {
  const lines = input.resumeText
    .split(/\r?\n|•|;/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 6);

  const matchedSkills = (input.roleSkills ?? []).filter((skill) =>
    input.resumeText.toLowerCase().includes(skill.toLowerCase())
  );
  const skills = matchedSkills.length > 0 ? matchedSkills : (input.roleSkills ?? []).slice(0, 3);
  const projects = lines.slice(0, 2);
  const followUpAreas = [
    skills[0] ? `Verify depth in ${skills[0]} with a concrete trade-off question` : "Verify system design ownership",
    projects[0] ? `Probe measurable impact of: ${projects[0].slice(0, 80)}` : "Probe production debugging experience",
  ];
  const claims = Array.from(
    new Set([
      ...projects,
      ...(skills.length > 0 ? [`Skills: ${skills.join(", ")}`] : []),
      ...followUpAreas.slice(0, 1),
    ])
  ).slice(0, 6);

  return {
    skills,
    projects,
    followUpAreas,
    claims,
    promptVersion: RESUME_CLAIMS_PROMPT_VERSION,
    modelName: "demo-rule-engine-v1",
    isDemoFallback: true,
  };
}

export async function extractResumeClaims(input: {
  resumeText: string;
  roleTitle?: string;
  roleSkills?: string[];
}): Promise<ResumeClaimsExtraction> {
  const config = getAiProviderConfig();
  if (!config.configured) {
    return demoExtractResumeClaims(input);
  }

  const systemPrompt =
    "You extract verifiable resume claims for technical hiring. Output JSON with keys: skills (string[]), projects (string[]), followUpAreas (string[]). Be concise and factual.";
  const userPrompt = JSON.stringify({
    promptVersion: RESUME_CLAIMS_PROMPT_VERSION,
    roleTitle: input.roleTitle ?? "",
    roleSkills: input.roleSkills ?? [],
    resumeText: input.resumeText.slice(0, 12000),
  });

  const { json, model } = await callProviderJson(systemPrompt, userPrompt);
  const skills = Array.isArray(json.skills) ? json.skills.map(String) : [];
  const projects = Array.isArray(json.projects) ? json.projects.map(String) : [];
  const followUpAreas = Array.isArray(json.followUpAreas) ? json.followUpAreas.map(String) : [];
  const claims = Array.from(
    new Set([
      ...projects.slice(0, 3),
      ...(skills.length > 0 ? [`Skills: ${skills.slice(0, 5).join(", ")}`] : []),
      ...followUpAreas.slice(0, 2),
    ])
  );

  return {
    skills,
    projects,
    followUpAreas,
    claims,
    promptVersion: RESUME_CLAIMS_PROMPT_VERSION,
    modelName: model,
    isDemoFallback: false,
  };
}

export async function generateLogicReport(input: {
  workspaceId: string;
  candidate: Candidate;
  role: Role;
  rubric: Rubric;
  tests: TestResult[];
  notes: string;
  codeSnapshot?: string;
}): Promise<Report> {
  const config = getAiProviderConfig();
  if (!config.configured) {
    return generateDemoReport(input);
  }

  const systemPrompt = [
    "You are an evidence-based technical interview evaluator.",
    "Evaluate strictly from the candidate's code snapshot, test results, interviewer notes, and resume claims.",
    "Never invent evidence. Every dimension score must include concrete evidence and confidence (High|Medium|Low).",
    "Output JSON with keys: overall (number 0-10), confidence ('High'|'Medium'|'Low'), recommendation ('Advance'|'Hold'|'Reject'), summary (string), evidence (string[]), strengths (string[]), gaps (string[]), redFlags (string[]), followUps (string[]), dimensions (array of {key,label,score,evidence,confidence} covering problem, approach, correctness, edgeCases, complexity, codeQuality, debugging, communication), claimVerification (array of {claim,status,evidence} where status is 'Evidenced'|'Partly evidenced'|'Not evidenced').",
  ].join(" ");

  const userPrompt = JSON.stringify({
    promptVersion: LOGIC_REPORT_PROMPT_VERSION,
    rubricVersion: TECH_RUBRIC_VERSION,
    role: { title: input.role.title, level: input.role.level, skills: input.role.skills },
    candidate: { name: input.candidate.name, resumeClaims: input.candidate.resumeClaims },
    interviewerRubric: input.rubric,
    interviewerNotes: input.notes,
    testResults: input.tests,
    codeSnapshot: (input.codeSnapshot ?? "").slice(0, 8000),
  });

  const { json, model } = await callProviderJson(systemPrompt, userPrompt);
  const demoBase = generateDemoReport(input);
  const conf =
    json.confidence === "High" || json.confidence === "Medium" || json.confidence === "Low"
      ? json.confidence
      : demoBase.confidence;
  const rec: Decision =
    json.recommendation === "Advance" ||
    json.recommendation === "Hold" ||
    json.recommendation === "Reject"
      ? json.recommendation
      : demoBase.recommendation ?? "Hold";

  const totalTests = input.tests.length;
  const passedTests = input.tests.filter((t) => t.passed).length;
  let overall =
    typeof json.overall === "number"
      ? Math.min(10, Math.max(0, Number(json.overall.toFixed(1))))
      : demoBase.overall;
  let finalConf = conf;
  let finalRec = rec;
  const redFlags = Array.isArray(json.redFlags) ? json.redFlags.map(String) : [];

  if (totalTests > 0 && passedTests === 0) {
    overall = Math.min(overall, 4.5);
    finalConf = "Low";
    if (finalRec === "Advance") finalRec = "Hold";
    if (!redFlags.some((f) => f.toLowerCase().includes("test"))) {
      redFlags.unshift(`0/${totalTests} automated sample tests passed.`);
    }
  }

  return {
    ...demoBase,
    overall,
    confidence: finalConf,
    recommendation: finalRec,
    summary: typeof json.summary === "string" && json.summary.trim() ? json.summary.trim() : demoBase.summary,
    evidence: Array.isArray(json.evidence) ? json.evidence.map(String) : demoBase.evidence,
    strengths: Array.isArray(json.strengths) ? json.strengths.map(String) : demoBase.strengths,
    gaps: Array.isArray(json.gaps) ? json.gaps.map(String) : demoBase.gaps,
    redFlags,
    followUps: Array.isArray(json.followUps) ? json.followUps.map(String) : demoBase.followUps,
    dimensions: Array.isArray(json.dimensions)
      ? (json.dimensions as ReportDimension[])
      : demoBase.dimensions,
    claimVerification: Array.isArray(json.claimVerification)
      ? (json.claimVerification as Report["claimVerification"])
      : demoBase.claimVerification,
    decision: "Pending",
    modelVersion: model,
    rubricVersion: TECH_RUBRIC_VERSION,
    promptVersion: LOGIC_REPORT_PROMPT_VERSION,
    isDemo: false,
  };
}
