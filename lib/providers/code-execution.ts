import { isDemoMode } from "@/lib/providers/supabase";
import type { TestResult } from "@/lib/types";

export type SupportedLanguage = "javascript" | "python";

export type SandboxExecutionResult =
  | {
      configured: true;
      mode: "sandbox";
      provider: "judge0" | "piston";
      stdout: string;
      stderr: string;
      timedOut: boolean;
      tests: TestResult[];
    }
  | {
      configured: false;
      mode: "demo";
      provider: "unconfigured";
      setupHint: string;
    };

export const SANDBOX_LIMITS = {
  cpuTimeSeconds: 2,
  wallTimeSeconds: 4,
  memoryKb: 128_000,
  enableNetwork: false,
} as const;

export function getCodeExecutionConfig(): {
  configured: boolean;
  provider: "judge0" | "piston" | null;
  apiUrl: string | null;
} {
  if (isDemoMode()) {
    return { configured: false, provider: null, apiUrl: null };
  }
  const rawProvider = (process.env.CODE_EXECUTION_PROVIDER ?? "").trim().toLowerCase();
  const pistonUrl = (process.env.PISTON_API_URL ?? "").trim().replace(/\/$/, "");
  const genericUrl = (process.env.CODE_EXECUTION_API_URL ?? "").trim().replace(/\/$/, "");
  const provider: "judge0" | "piston" =
    rawProvider === "judge0"
      ? "judge0"
      : rawProvider === "piston" || (Boolean(pistonUrl) && !genericUrl)
        ? "piston"
        : "judge0";
  const apiUrl = provider === "judge0" ? genericUrl : pistonUrl || genericUrl;
  if (!apiUrl) {
    return { configured: false, provider: null, apiUrl: null };
  }
  return { configured: true, provider, apiUrl };
}

function buildTestHarness(language: SupportedLanguage, candidateCode: string): string {
  if (language === "python") {
    return `${candidateCode}

import json as _bp_json
_bp_cases = [
    ("Basic pair", [2, 7, 11, 15], 9, [0, 1]),
    ("Later pair", [3, 2, 4], 6, [1, 2]),
    ("Duplicate values", [3, 3], 6, [0, 1]),
    ("No pair", [1, 2, 3], 99, []),
]
_bp_out = []
_bp_fn = globals().get("two_sum") or globals().get("twoSum")
if not callable(_bp_fn):
    _bp_out = [{"name": "Function exists", "passed": False, "detail": "Define function two_sum(nums, target) or twoSum(nums, target)."}]
else:
    for _name, _nums, _target, _expected in _bp_cases:
        try:
            _actual = _bp_fn(list(_nums), _target)
            _bp_out.append({
                "name": _name,
                "passed": _actual == _expected,
                "detail": f"Expected {_expected}, got {_actual}",
            })
        except Exception as _exc:
            _bp_out.append({"name": _name, "passed": False, "detail": str(_exc)})
print("__BP_RESULTS__" + _bp_json.dumps(_bp_out))
`;
  }

  return `${candidateCode}

const __bpCases = [
  { name: "Basic pair", nums: [2, 7, 11, 15], target: 9, expected: [0, 1] },
  { name: "Later pair", nums: [3, 2, 4], target: 6, expected: [1, 2] },
  { name: "Duplicate values", nums: [3, 3], target: 6, expected: [0, 1] },
  { name: "No pair", nums: [1, 2, 3], target: 99, expected: [] },
];
const __bpFn = typeof twoSum === "function" ? twoSum : null;
let __bpOut;
if (!__bpFn) {
  __bpOut = [{ name: "Function exists", passed: false, detail: "Define function twoSum(nums, target)." }];
} else {
  __bpOut = __bpCases.map((c) => {
    try {
      const actual = __bpFn([...c.nums], c.target);
      return {
        name: c.name,
        passed: JSON.stringify(actual) === JSON.stringify(c.expected),
        detail: "Expected " + JSON.stringify(c.expected) + ", got " + JSON.stringify(actual),
      };
    } catch (err) {
      return { name: c.name, passed: false, detail: err && err.message ? err.message : "Runtime error" };
    }
  });
}
console.log("__BP_RESULTS__" + JSON.stringify(__bpOut));
`;
}

function parseHarnessOutput(rawStdout: string, stderr: string, timedOut: boolean): {
  stdout: string;
  tests: TestResult[];
} {
  const marker = "__BP_RESULTS__";
  const lines = rawStdout.split(/\r?\n/);
  const resultLine = lines.find((l) => l.startsWith(marker));
  const cleanStdout = lines.filter((l) => !l.startsWith(marker)).join("\n").trim();

  if (timedOut) {
    return {
      stdout: cleanStdout,
      tests: [{ name: "Execution timeout", passed: false, detail: "Code exceeded CPU/wall time limit." }],
    };
  }
  if (resultLine) {
    try {
      const parsed = JSON.parse(resultLine.slice(marker.length)) as TestResult[];
      if (Array.isArray(parsed)) return { stdout: cleanStdout, tests: parsed };
    } catch {
      // fall through
    }
  }
  return {
    stdout: cleanStdout,
    tests: [
      {
        name: "Execution",
        passed: false,
        detail: stderr.trim() || "No structured test output returned from sandbox.",
      },
    ],
  };
}

/**
 * Executes untrusted candidate code ONLY in an external isolated sandbox
 * (Judge0 or Piston). Never executes candidate code on the Next.js app server.
 */
export async function executeInSandbox(args: {
  language: SupportedLanguage;
  code: string;
}): Promise<SandboxExecutionResult> {
  const config = getCodeExecutionConfig();
  if (!config.configured || !config.provider || !config.apiUrl) {
    return {
      configured: false,
      mode: "demo",
      provider: "unconfigured",
      setupHint:
        "Set CODE_EXECUTION_PROVIDER (judge0 or piston), CODE_EXECUTION_API_URL, and CODE_EXECUTION_API_KEY in .env.local.",
    };
  }

  const apiKey = (process.env.CODE_EXECUTION_API_KEY ?? "").trim();
  const sourceCode = buildTestHarness(args.language, args.code);

  if (config.provider === "piston") {
    const executeUrl = config.apiUrl.endsWith("/piston")
      ? `${config.apiUrl}/execute`
      : config.apiUrl.endsWith("/execute")
        ? config.apiUrl
        : `${config.apiUrl}/api/v2/execute`;
    const res = await fetch(executeUrl, {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        language: args.language === "python" ? "python" : "javascript",
        version: "*",
        files: [{ content: sourceCode }],
        run_timeout: SANDBOX_LIMITS.wallTimeSeconds * 1000,
        run_memory_limit: SANDBOX_LIMITS.memoryKb * 1024,
      }),
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      const detail = errBody.message || errBody.error || "";
      throw new Error(
        `Piston execution error (${res.status})${detail ? `: ${detail.slice(0, 220)}` : ""}`
      );
    }
    const payload = (await res.json()) as {
      run?: { stdout?: string; stderr?: string; signal?: string; code?: number };
    };
    const rawStdout = payload.run?.stdout ?? "";
    const stderr = payload.run?.stderr ?? "";
    const timedOut = payload.run?.signal === "SIGKILL" || stderr.toLowerCase().includes("time limit");
    const parsed = parseHarnessOutput(rawStdout, stderr, timedOut);
    return {
      configured: true,
      mode: "sandbox",
      provider: "piston",
      stdout: parsed.stdout,
      stderr,
      timedOut,
      tests: parsed.tests,
    };
  }

  // Judge0 (CE / RapidAPI / self-hosted)
  const languageId = args.language === "python" ? 71 : 63; // Python 3.8+, Node.js
  let rapidApiHost: string | null = null;
  try {
    const parsedHost = new URL(config.apiUrl).hostname;
    if (parsedHost.includes("rapidapi.com")) rapidApiHost = parsedHost;
  } catch {
    rapidApiHost = null;
  }
  const res = await fetch(`${config.apiUrl}/submissions?base64_encoded=false&wait=true`, {
    method: "POST",
    signal: AbortSignal.timeout(12000),
    headers: {
      "Content-Type": "application/json",
      ...(apiKey ? { "X-Auth-Token": apiKey, "X-RapidAPI-Key": apiKey } : {}),
      ...(rapidApiHost ? { "X-RapidAPI-Host": rapidApiHost } : {}),
    },
    body: JSON.stringify({
      language_id: languageId,
      source_code: sourceCode,
      cpu_time_limit: SANDBOX_LIMITS.cpuTimeSeconds,
      wall_time_limit: SANDBOX_LIMITS.wallTimeSeconds,
      memory_limit: SANDBOX_LIMITS.memoryKb,
      enable_network: SANDBOX_LIMITS.enableNetwork,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Judge0 execution error (${res.status})${errText ? `: ${errText.slice(0, 200)}` : ""}`);
  }
  const payload = (await res.json()) as {
    stdout?: string | null;
    stderr?: string | null;
    compile_output?: string | null;
    status?: { id?: number; description?: string };
  };
  const rawStdout = payload.stdout ?? "";
  const stderr = [payload.compile_output, payload.stderr].filter(Boolean).join("\n");
  const timedOut = payload.status?.id === 5 || (payload.status?.description ?? "").toLowerCase().includes("time limit");
  const parsed = parseHarnessOutput(rawStdout, stderr, timedOut);

  return {
    configured: true,
    mode: "sandbox",
    provider: "judge0",
    stdout: parsed.stdout,
    stderr,
    timedOut,
    tests: parsed.tests,
  };
}
