# BrieflyPicked — Antigravity Prompts (copy-paste, one phase at a time)

Open the extracted `brieflypicked-pilot` folder in Antigravity. Run the prompts **in order**, one phase per prompt. After each phase, run the verification commands in Prompt 0 and only move on when they pass. Do not paste secret keys into Antigravity chat — keys go only in `.env.local` (local) and Vercel env settings.

Product context for every prompt: BrieflyPicked is a hiring platform for agencies and startups/companies. Core flow: workspace (agency with clients layer, or company direct) → roles/JD → candidates/pipeline → interview room (resume + JD + live code + notes/rubric) → evidence-based AI logic report with human Advance/Hold/Reject → offer tracking. Keep the existing olive-green + white website design: slim white top bar with logo, search, and icon-over-label top navigation, three-column desktop layout with left workspace profile card and right summary rail, Interview Room full width, no bottom bar. No job board, no candidate marketplace, no sourcing in the pilot. Never auto-reject a candidate from an AI score.

---

## Prompt 0 — Understand and verify the starting point

```text
Read README.md, ANTIGRAVITY_SETUP.md, ANTIGRAVITY_PROMPTS.md, .env.example, lib/types.ts, lib/providers/*, and supabase/migrations/0001_init.sql. Do not change code yet.

Summarize: (1) what already works in demo mode, (2) what is stubbed/missing for a real Supabase-backed pilot, (3) the exact order you will implement it in, following the phases in ANTIGRAVITY_PROMPTS.md.

Then run: npm install, npm run lint, npm run typecheck, npm test, npm run build. Report pass/fail for each. If anything fails before your changes, show the error and fix only that.
```

## Prompt 1 — Supabase Auth + protected routes

```text
Phase 1 only: Supabase Auth.

Using @supabase/ssr, implement signup, login, logout, session refresh middleware, and protected app routes. Unauthenticated users go to /login. Keep demo mode working when NEXT_PUBLIC_DEMO_MODE=true and Supabase env vars are absent.

Rules: never expose SUPABASE_SERVICE_ROLE_KEY to the browser; no NEXT_PUBLIC_ secret keys; do not commit .env.local.

Verify: npm run lint, npm run typecheck, npm test, npm run build all pass. Tell me exactly which files you added/changed and how to test signup/login/logout locally.
```

## Prompt 2 — Workspace onboarding + team roles

```text
Phase 2 only: workspace onboarding and team roles.

After first login, let the user create a workspace and choose type: agency (with clients layer) or company/startup (direct). Create the owner membership row. Add team invites with roles: owner, admin, recruiter, interviewer, client viewer. A user must only ever see workspaces they are a member of.

Verify with two different test users that workspace isolation holds. Run lint, typecheck, tests, build. List files changed and manual test steps.
```

## Prompt 3 — Replace localStorage with Supabase CRUD

```text
Phase 3 only: replace localStorage demo CRUD with Supabase queries.

Cover: clients (agency only), roles/JD, candidates, pipeline stages, interview sessions, reports, report shares, offers. Keep the existing UI and design unchanged; only swap the data layer. Keep a demo-mode fallback behind NEXT_PUBLIC_DEMO_MODE=true.

Verify: create/edit/delete a client, role, candidate, move pipeline stage, create an offer — all persist after page reload and after logout/login. Run lint, typecheck, tests, build.
```

## Prompt 4 — Private resume upload

```text
Phase 4 only: private resume upload.

Upload resumes to the private Supabase Storage bucket "resumes" with file type (PDF/DOC/DOCX) and size validation. Store only the storage path in the database. Viewing a resume must use a short-lived signed URL generated server-side after checking workspace membership. The bucket must never be public.

Verify: upload, view via signed URL, confirm direct public URL access fails, confirm a user from another workspace cannot get a signed URL. Run lint, typecheck, tests, build.
```

## Prompt 5 — Secure guest interview + report-share links

```text
Phase 5 only: secure guest links.

Candidate interview links and report-share links must use server-generated random tokens. Store only token hashes in the database, with expiry, revocation, rate limits, and audit logs. No anonymous direct table access; all guest data flows through server routes that validate the token first. Candidate guest page must keep: consent, identity confirmation, AI-assistance rule acknowledgement, instructions, device check.

Verify: valid link works, expired/revoked/tampered link fails, report link shows only that report. Run lint, typecheck, tests, build.
```

## Prompt 6 — Interview room persistence

```text
Phase 6 only: interview room persistence.

Persist interviewer notes, rubric scores, code snapshots, test results, consent record, and AI-assistance acknowledgement per interview session in Supabase. Resume claims and JD stay visible beside the code editor as they are now.

Verify: run a full mock session, reload, and confirm notes/rubric/code/results are still there. Run lint, typecheck, tests, build.
```

## Prompt 7 — AI resume claims + logic report

```text
Phase 7 only: AI provider adapter.

Implement an AI adapter (provider configurable via env vars, keys server-only) for: (1) resume-claim extraction (skills, projects, follow-up areas), (2) evidence-based logic report generation covering problem understanding, approach, correctness, edge cases, complexity, code quality, debugging, communication, resume-claim verification, strengths/gaps/red flags, follow-up questions, and a recommendation WITH evidence and confidence for each score. Version the prompt/rubric/model used per report. Human Advance/Hold/Reject decision stays mandatory; never auto-reject. If no AI key is configured, fall back to the existing demo report and label it clearly.

Verify: generate a report from a real session and show its stored fields. Run lint, typecheck, tests, build.
```

## Prompt 8 — Email adapter

```text
Phase 8 only: email adapter.

Implement a server-only email adapter (provider via env vars, e.g. Resend) for: team invites, interview invites/reminders, report-share emails, offer emails. No email should be sent in demo mode; log instead. Templates must use the BrieflyPicked name and include expiry info for guest/report links.

Verify: trigger each email type in test mode and show the rendered content/log. Run lint, typecheck, tests, build.
```

## Prompt 9 — Video provider

```text
Phase 9 only: video provider adapter.

Integrate LiveKit or Daily (ask me which if both are viable; default LiveKit) for interview-room video: server-generated room + candidate/interviewer tokens, join from the existing interview room and guest page. Recording/transcription only after explicit candidate consent, with the consent record stored. No recording by default.

Verify: two browsers join the same room; guest cannot join without a valid interview token. Run lint, typecheck, tests, build.
```

## Prompt 10 — Isolated code execution

```text
Phase 10 only: isolated code execution.

Replace the browser demo runner for real sessions with an isolated sandbox adapter (e.g. Judge0/Piston-style service) supporting JavaScript and Python first, with CPU/memory/time limits and no network access. Never execute untrusted candidate code on the Vercel app server. Keep the demo runner only for demo mode.

Verify: correct solution passes tests, infinite loop times out safely, network/file access attempts fail. Run lint, typecheck, tests, build.
```

## Prompt 11 — RLS + workspace isolation tests

```text
Phase 11 only: security verification.

Write and run tests proving RLS/workspace isolation for: agency owner, recruiter, interviewer, client viewer, company admin, unrelated authenticated user, anonymous user. Cover candidates, resumes, sessions, reports, report shares, offers. Fix any policy gaps you find; do not weaken policies to make tests pass.

Report a table: actor × resource × allowed/denied, plus test output. Run lint, typecheck, tests, build.
```

## Prompt 12 — Vercel staging deploy + smoke test

```text
Phase 12 only: deployment readiness.

Check the project is Vercel-ready: env vars documented in .env.example, no secrets in code, .env.local gitignored, production build passes. Give me the exact Vercel settings and env var list to paste (names only, no values), the Supabase Auth redirect URLs to add for the Vercel domain, and a smoke-test checklist: signup, workspace creation, candidate + resume upload, guest interview link, report generation + share, offer flow.

Do not set NEXT_PUBLIC_DEMO_MODE=false until I confirm staging smoke tests pass.
```

---

## Rules for every phase

- One phase at a time; verify before moving on.
- Keep the olive-green + white website design (top bar with logo/search/icon navigation, three-column layout, no bottom bar); LinkedIn is inspiration only, never copy it.
- Secrets only in `.env.local` / Vercel env settings; never in code, chat, or `NEXT_PUBLIC_` variables (except the Supabase URL and anon/publishable key).
- Resume storage stays private; guest/report access only via hashed, expiring tokens.
- Human makes the final hiring decision; AI never auto-rejects.
- Candidate consent before recording, transcription, AI analysis, or client sharing.
