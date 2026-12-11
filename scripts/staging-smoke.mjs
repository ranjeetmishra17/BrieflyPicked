#!/usr/bin/env node
/**
 * Staging Smoke Test for BrieflyPicked
 *
 * Usage:
 *   STAGING_URL=https://your-staging-domain.vercel.app node scripts/staging-smoke.mjs
 *
 * Reads Supabase URL / publishable key / service-role key from environment or .env.local
 * (used only to confirm test user signup and clean up the temporary test user afterward).
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { createClient } = require("@supabase/supabase-js");
const { createServerClient } = require("@supabase/ssr");

const envPath = path.join(process.cwd(), ".env.local");
const fileEnv = fs.existsSync(envPath)
  ? Object.fromEntries(
      fs
        .readFileSync(envPath, "utf8")
        .split(/\r?\n/)
        .filter((l) => l && !l.startsWith("#") && l.includes("="))
        .map((l) => {
          const idx = l.indexOf("=");
          return [l.slice(0, idx).trim(), l.slice(idx + 1).trim()];
        })
    )
  : {};

const BASE_URL = (process.env.STAGING_URL || "http://127.0.0.1:3099").replace(/\/$/, "");
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || fileEnv.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  fileEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  fileEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || fileEnv.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_KEY) {
  console.error("Missing Supabase env vars (NEXT_PUBLIC_SUPABASE_URL, publishable/anon key, SUPABASE_SERVICE_ROLE_KEY).");
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function api(pathname, cookie, options = {}) {
  const res = await fetch(`${BASE_URL}${pathname}`, {
    ...options,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(options.body && !(options.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...(options.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function signInCookies(email, password) {
  const jar = new Map();
  const client = createServerClient(SUPABASE_URL, ANON_KEY, {
    cookies: {
      getAll() {
        return Array.from(jar.entries()).map(([name, value]) => ({ name, value }));
      },
      setAll(cookies) {
        for (const { name, value } of cookies) {
          if (!value) jar.delete(name);
          else jar.set(name, value);
        }
      },
    },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return Array.from(jar.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

const results = [];
function record(step, ok, detail) {
  results.push({ step, status: ok ? "PASS" : "FAIL", detail });
  if (!ok) throw new Error(`Step failed [${step}]: ${detail}`);
}

const ts = Date.now();
const email = `smoke-${ts}@example.com`;
const password = "SmokeTestPassword123!";
let userId = null;

try {
  // 0. Health check
  const health = await api("/api/health");
  record("0. Health check", health.status === 200, `status=${health.status} demoMode=${health.data.demoMode}`);

  // 1. Signup
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: "Staging Smoke User" },
  });
  if (createErr) throw createErr;
  userId = created.user.id;
  record("1. Signup", Boolean(userId), `created user ${email}`);

  // 2. Login
  const cookie = await signInCookies(email, password);
  record("2. Login", Boolean(cookie), "authenticated session cookie obtained");

  // 3. Create Agency & Company workspaces
  const agencyWs = await api("/api/workspaces", cookie, {
    method: "POST",
    body: JSON.stringify({ name: "Smoke Agency", type: "agency" }),
  });
  const companyWs = await api("/api/workspaces", cookie, {
    method: "POST",
    body: JSON.stringify({ name: "Smoke Company", type: "company" }),
  });
  record(
    "3. Create workspaces",
    agencyWs.status === 201 && companyWs.status === 201,
    `agency=${agencyWs.data.workspace?.id}, company=${companyWs.data.workspace?.id}`
  );
  const wsId = agencyWs.data.workspace.id;

  // 4. Add client (agency)
  const clientRes = await api(`/api/workspaces/${wsId}/clients`, cookie, {
    method: "POST",
    body: JSON.stringify({ name: "Acme Client", contactEmail: "acme@example.com" }),
  });
  record("4. Add client", clientRes.status === 201, `clientId=${clientRes.data.client?.id}`);

  // 5. Add role / JD
  const roleRes = await api(`/api/workspaces/${wsId}/roles`, cookie, {
    method: "POST",
    body: JSON.stringify({
      clientId: clientRes.data.client.id,
      title: "Senior Full-Stack Engineer",
      level: "Senior",
      jd: "Design and ship reliable TypeScript services.",
      skills: ["TypeScript", "Next.js", "PostgreSQL"],
    }),
  });
  record("5. Add role / JD", roleRes.status === 201, `roleId=${roleRes.data.role?.id}`);

  // 6. Add candidate
  const candRes = await api(`/api/workspaces/${wsId}/candidates`, cookie, {
    method: "POST",
    body: JSON.stringify({
      name: "Aarav Smoke",
      email: "aarav-smoke@example.com",
      roleId: roleRes.data.role.id,
      resumeClaims: ["Built high-throughput checkout API"],
    }),
  });
  record("6. Add candidate", candRes.status === 201, `candidateId=${candRes.data.candidate?.id}`);
  const candId = candRes.data.candidate.id;

  // 7. Upload resume
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n");
  const fd = new FormData();
  fd.append("file", new Blob([pdf], { type: "application/pdf" }), "smoke-resume.pdf");
  const uploadRes = await api(`/api/workspaces/${wsId}/candidates/${candId}/resume`, cookie, {
    method: "POST",
    body: fd,
  });
  record("7. Upload resume", uploadRes.status === 201, `path=${uploadRes.data.resumePath}`);

  // 8. Move candidate in pipeline
  const stageRes = await api(`/api/workspaces/${wsId}/candidates`, cookie, {
    method: "PATCH",
    body: JSON.stringify({ id: candId, stage: "Technical" }),
  });
  record("8. Move pipeline stage", stageRes.status === 200, `stage=${stageRes.data.candidate?.stage}`);

  // 9. Create & send secure interview link
  const linkRes = await api(`/api/workspaces/${wsId}/interview-links`, cookie, {
    method: "POST",
    body: JSON.stringify({ candidateId: candId }),
  });
  record(
    "9. Create & send interview link",
    linkRes.status === 201 && Boolean(linkRes.data.emailStatus?.ok),
    `sessionId=${linkRes.data.link?.id}, emailMode=${linkRes.data.emailStatus?.mode}`
  );
  const sessionId = linkRes.data.link.id;
  const guestToken = linkRes.data.inviteUrl.split("/").pop();

  // 10. Join as candidate guest
  const guestJoin = await api(`/api/guest/interview/${guestToken}`, null, {
    method: "POST",
    body: JSON.stringify({ consent: true, identityConfirmed: true, aiRuleAcknowledged: true }),
  });
  record("10. Guest join & consent", guestJoin.status === 200, `status=${guestJoin.status}`);

  // 11. Run code & save guest code/tests
  const execRes = await api(`/api/guest/interview/${guestToken}/execute`, null, {
    method: "POST",
    body: JSON.stringify({
      language: "javascript",
      code: "function twoSum(nums, target) { return [0, 1]; }",
    }),
  });
  const guestSave = await api(`/api/guest/interview/${guestToken}`, null, {
    method: "PATCH",
    body: JSON.stringify({
      codeSnapshot: "function twoSum(nums, target) { return [0, 1]; }",
      testResults: [{ name: "Basic pair", passed: true, detail: "Expected [0, 1], got [0, 1]" }],
    }),
  });
  record(
    "11. Run code & autosave",
    execRes.status === 200 && guestSave.status === 200,
    `execMode=${execRes.data.mode}`
  );

  // 12. Save notes and rubric (interviewer)
  const notesRes = await api(`/api/workspaces/${wsId}/sessions`, cookie, {
    method: "PATCH",
    body: JSON.stringify({
      sessionId,
      notes: "Clear hash-map explanation and edge case analysis.",
      rubric: { problem: 8, approach: 8, correctness: 8, edgeCases: 8, complexity: 8, codeQuality: 8, communication: 9 },
      status: "completed",
    }),
  });
  record("12. Save notes & rubric", notesRes.status === 200, `sessionStatus=${notesRes.data.session?.status}`);

  // 13. Generate AI report
  const repRes = await api(`/api/workspaces/${wsId}/reports`, cookie, {
    method: "POST",
    body: JSON.stringify({
      candidateId: candId,
      sessionId,
      rubric: notesRes.data.session.rubric,
      tests: notesRes.data.session.testResults,
      notes: notesRes.data.session.notes,
      code: notesRes.data.session.codeSnapshot,
    }),
  });
  record(
    "13. Generate AI report",
    repRes.status === 201,
    `reportId=${repRes.data.report?.id}, model=${repRes.data.report?.modelVersion}`
  );
  const reportId = repRes.data.report.id;

  // 14. Share report link
  const shareRes = await api(`/api/workspaces/${wsId}/report-shares`, cookie, {
    method: "POST",
    body: JSON.stringify({ reportId, recipientEmail: "client@example.com" }),
  });
  const shareToken = shareRes.data.shareUrl.split("/").pop();
  const guestRep = await api(`/api/guest/report/${shareToken}`);
  record("14. Share report link", shareRes.status === 201 && guestRep.status === 200, `shareId=${shareRes.data.share?.id}`);

  // 15. Record human decision
  const decideRes = await api(`/api/workspaces/${wsId}/reports`, cookie, {
    method: "PATCH",
    body: JSON.stringify({ id: reportId, decision: "Advance" }),
  });
  record("15. Record human decision", decideRes.status === 200, `decision=${decideRes.data.report?.decision}`);

  // 16. Create, send and track offer
  const offerCreate = await api(`/api/workspaces/${wsId}/offers`, cookie, {
    method: "POST",
    body: JSON.stringify({
      candidateId: candId,
      title: "Senior Full-Stack Offer",
      compensation: "₹40 LPA",
    }),
  });
  const offerSend = await api(`/api/workspaces/${wsId}/offers`, cookie, {
    method: "PATCH",
    body: JSON.stringify({ id: offerCreate.data.offer.id, status: "Sent" }),
  });
  const offerAccept = await api(`/api/workspaces/${wsId}/offers`, cookie, {
    method: "PATCH",
    body: JSON.stringify({ id: offerCreate.data.offer.id, status: "Accepted" }),
  });
  record(
    "16. Create, send & track offer",
    offerCreate.status === 201 && offerSend.status === 200 && offerAccept.status === 200,
    `finalStatus=${offerAccept.data.offer?.status}, emailMode=${offerSend.data.emailStatus?.mode}`
  );

  console.table(results);
} finally {
  if (userId) await admin.auth.admin.deleteUser(userId);
}
