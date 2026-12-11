# BrieflyPicked Pilot — Supabase + Antigravity + Vercel Setup

This project currently runs in demo mode. Connecting Supabase keys alone does not finish the product: auth screens, database CRUD wiring, secure guest/report tokens, resume upload, AI, email, video, and isolated code execution still need implementation.

## 1. Open in Antigravity

1. Extract the ZIP.
2. Open the extracted `brieflypicked-pilot` folder in Antigravity.
3. In the terminal run:

```bash
npm install
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env.local` instead of `cp`.

Open `http://localhost:3000` and confirm demo mode works.

## 2. Create Supabase project

1. Go to Supabase and create a new project, for example `brieflypicked-pilot`.
2. Choose a region close to pilot users, preferably India/Asia if available.
3. Save the database password in a password manager. Do not put it in code or chat.
4. Wait for provisioning to finish.
5. Open **SQL Editor**.
6. Open `supabase/migrations/0001_init.sql` from this project, copy the full SQL, paste it into Supabase SQL Editor, and run it.
7. Open **Table Editor** and confirm tables such as `workspaces`, `workspace_members`, `clients`, `roles`, `candidates`, `interview_sessions`, `reports`, `report_shares`, and `offers` exist.
8. Open **Storage** and confirm the private `resumes` bucket exists. It must not be public.
9. Open **Authentication → URL Configuration**:
   - Site URL for local testing: `http://localhost:3000`
   - Redirect URL: `http://localhost:3000/**`
   - After Vercel deployment, add the Vercel URL and later the custom domain.

## 3. Copy Supabase keys into `.env.local`

In Supabase, open the project **Connect** dialog or **Project Settings → API Keys**.

Copy:

- Project URL → `NEXT_PUBLIC_SUPABASE_URL`
- Anon key or publishable key → `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- Service role / secret key → `SUPABASE_SERVICE_ROLE_KEY`

Example shape only:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_DEMO_MODE=true
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-server-only-secret-key
```

Rules:

- Never commit `.env.local`.
- Never put `SUPABASE_SERVICE_ROLE_KEY` in browser code or any `NEXT_PUBLIC_` variable.
- Keep `NEXT_PUBLIC_DEMO_MODE=true` until auth and database flows are implemented and tested.
- Restart `npm run dev` after changing `.env.local`.

## 4. What to ask Antigravity to build next

**Use `ANTIGRAVITY_PROMPTS.md`** — it has copy-paste prompts, one phase at a time (auth → workspace/roles → CRUD → resume upload → guest/report links → interview persistence → AI report → email → video → code execution → RLS tests → Vercel staging). Run them in order and verify after each phase.

The single combined prompt below is the same work in one block, if you prefer that instead. Use it after Supabase keys are in `.env.local`:

```text
Read README.md, ANTIGRAVITY_SETUP.md, .env.example, lib/providers/*, lib/types.ts, and supabase/migrations/0001_init.sql.

Convert this BrieflyPicked demo into a working Supabase-backed pilot for hiring agencies and startups/companies. Keep the existing olive-green + white website design: slim white top bar with logo, search, and icon-over-label top navigation, three-column desktop layout with left workspace profile card and right summary rail, Interview Room full width, no bottom bar.

Implement in this order:
1. Supabase SSR auth with @supabase/ssr: signup, login, logout, protected app routes, session refresh middleware.
2. Workspace onboarding: choose agency or company, create workspace, owner membership.
3. Team invites and roles: owner, admin, recruiter, interviewer, client viewer.
4. Replace localStorage demo CRUD with Supabase queries for clients, roles/JD, candidates, pipeline stages, interview sessions, reports, report shares, and offers.
5. Private resume upload to Supabase Storage bucket "resumes" with signed URLs and file type/size validation.
6. Secure candidate guest interview links and report-share links: server-generated random tokens, store only hashes, expiry, revocation, rate limits, audit logs. Do not allow anonymous direct table access.
7. Interview room persistence: notes, rubric, code snapshots, test results, consent, AI-assistance policy acknowledgement.
8. AI provider adapter for resume-claim extraction and evidence-based logic report generation. Keep human Advance/Hold/Reject decision; never auto-reject.
9. Email adapter for invites, reminders, report-share, and offer emails.
10. Video provider adapter, preferably LiveKit or Daily, with candidate/interviewer tokens and consent before recording/transcription.
11. Isolated code-execution adapter for JavaScript and Python first. Do not execute untrusted code on the Vercel app server.
12. Tests for workspace isolation and RLS: agency owner, recruiter, interviewer, client viewer, company admin, unrelated user, anonymous user.
13. Run npm run lint, npm run typecheck, npm test, and npm run build. Fix all failures.

Do not expose service-role/secret keys to the browser. Do not make resume storage public. Do not set NEXT_PUBLIC_DEMO_MODE=false until auth, CRUD, RLS, guest links, and report sharing are verified.
```

## 5. Deploy on Vercel

1. Push the project to a private GitHub repository. Confirm `.env.local` is not committed.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Framework preset should be Next.js.
4. Add environment variables in Vercel Project Settings:
   - `NEXT_PUBLIC_APP_URL` = Vercel production URL, later custom domain
   - `NEXT_PUBLIC_DEMO_MODE` = `true` for first staging deploy; `false` only after Supabase flows are verified
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` as server-only secret
   - AI/email/video/code-execution keys when those providers are connected
5. Deploy staging/preview first.
6. Add the Vercel URL to Supabase Authentication URL Configuration.
7. Test signup/login, workspace creation, candidate creation, resume upload, guest interview link, report generation/share, and offer flow.
8. Only then deploy production and connect the custom domain.

## Ready-to-work checklist

- [ ] Demo runs locally
- [ ] Supabase project created
- [ ] SQL migration run successfully
- [ ] Private `resumes` bucket confirmed
- [ ] `.env.local` filled and not committed
- [ ] Auth implemented
- [ ] Agency/company workspace onboarding implemented
- [ ] Database CRUD replaces localStorage
- [ ] RLS/workspace isolation tested
- [ ] Resume upload + signed URLs working
- [ ] Secure guest interview/report tokens working
- [ ] AI report provider connected
- [ ] Email provider connected
- [ ] Video provider connected
- [ ] Isolated code execution connected
- [ ] Vercel staging deployed and smoke-tested
- [ ] Custom domain connected
- [ ] Privacy/consent/retention/legal review completed before real candidate data
