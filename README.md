# BrieflyPicked Pilot

Deploy-ready foundation for the BrieflyPicked hosted pilot for **hiring agencies and startups/companies**.

> Status: local demo mode works without external credentials. This codebase is **not publicly hosted** and does not create accounts, buy a domain, or deploy anything.

## What is included

- Next.js + TypeScript app
- Olive-green + white, LinkedIn-inspired professional website UI (inspiration only, not a copy)
- Slim white top bar with logo, search (candidates/roles/clients), and icon-over-label top navigation (active section underlined):
  - Pipeline
  - Interview
  - Reports
  - Offers
  - Workspace
- Centered three-column desktop layout: left workspace profile card with pipeline stats, centre active section, right "BrieflyPicked today" summary rail; Interview Room full width; responsive single column on mobile
- Agency vs company workspace type
  - Agency: clients layer + roles + candidates + client report sharing flow
  - Company/startup: direct roles + candidates + internal report flow
- Clients, roles/JD, candidates, pipeline stages
- Interview room with resume claims, JD, code editor, notes, rubric
- Basic JavaScript Two Sum test execution in demo mode
- Evidence-based demo report generation with confidence, claim verification, and human Advance/Hold/Reject decision
- Offer tracking
- Candidate guest interview page at `/interview/demo-interview`
  - consent, identity confirmation, AI-assistance rule acknowledgement, instructions, device-check placeholders, coding exercise
  - no job board/marketplace
- Shareable report page at `/report/demo-report`
- Supabase-ready Postgres schema and RLS policies in `supabase/migrations/0001_init.sql`
- Private Supabase Storage bucket policy for resumes
- `.env.example`
- Provider interfaces/stubs for Supabase, AI, email, video, and isolated code execution
- Health endpoint at `/api/health`
- Unit tests for demo code runner/report generation

## Local run

```bash
cd ~/workspace/hirvanta-pilot
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Demo mode uses fictional sample data and browser `localStorage`. No external account or credential is required.

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Supabase setup (when approved)

1. Create a Supabase project.
2. Run `supabase/migrations/0001_init.sql` in the SQL editor or through the Supabase CLI.
3. Confirm the private `resumes` storage bucket exists.
4. Copy project URL and anon key into `.env.local` / Vercel env vars:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only. Never expose it to the browser.
6. Implement auth screens/flows and replace demo state reads/writes with Supabase queries.
7. Test RLS with at least:
   - agency owner
   - agency recruiter/interviewer
   - client viewer
   - company admin
   - unrelated authenticated user
   - anonymous user
8. Implement guest interview/report token validation in server routes:
   - store only token hashes
   - expiry + revocation
   - rate limits
   - audit logs
   - no anonymous RLS access to candidate/report tables

## Vercel deployment (when approved)

1. Push the project to a Git repository.
2. Import it into Vercel as a Next.js app.
3. Add environment variables from `.env.example`.
4. Set `NEXT_PUBLIC_DEMO_MODE=false` only after Supabase auth/data flows are implemented and RLS is tested.
5. Deploy staging first.
6. Add the verified custom domain and DNS after brand/domain approval.
7. Run smoke tests for auth, workspace isolation, candidate guest link, report share link, resume upload, and offer flow.

## Provider integration points

Interfaces live in `lib/providers/index.ts`; Supabase browser client helper lives in `lib/providers/supabase.ts`.

Production adapters still needed:

- **Supabase Auth/DB/Storage:** auth UI, workspace creation/invites, CRUD queries, resume upload/signed URLs
- **AI:** resume claim extraction and logic-report generation with rubric/model versioning, evidence requirements, confidence, and human override
- **Email:** interview invites, reminders, report-share emails, offer emails
- **Video:** LiveKit/Daily room creation, candidate/interviewer tokens, recording/transcription consent and retention
- **Code execution:** isolated sandbox service with CPU/memory/time/network limits; browser demo runner must not be treated as production execution
- **Monitoring/analytics:** Sentry/PostHog or equivalents
- **Billing:** later, after pilot pricing is validated

## Remaining production gaps / decisions

- Final brand/domain/trademark verification
- Supabase/Vercel/email/video/AI/code-execution accounts and pricing approval
- Auth UI and team invitation flow
- Server-side guest/report token validation
- Resume upload + parsing pipeline
- Real AI report generation and calibration
- Real video rooms and recording/transcription policy
- Isolated multi-language code execution
- Email sending and offer e-signature
- Privacy/DPDP legal review, retention/deletion workflows, DPA/vendor terms
- Backups/restore testing, rate limits, abuse controls, audit-log review
- Pilot coding languages, recording default, budget, and pricing

## Security notes

- Do not run untrusted candidate code on the app server.
- Do not make resume/report storage public.
- Do not auto-reject candidates from an AI score; human decision remains required.
- Candidate consent is required before recording, transcription, AI analysis, and client sharing.

## Free Pilot Stack Safety Warning

The free pilot stack (`GEMINI_API_KEY`, `RESEND_API_KEY`, `LIVEKIT_*`, `PISTON_API_URL`) is intended for **test and dummy data only**.

- Do **not** send real candidate resumes, notes, or personal data to the Gemini free tier or public Piston API.
- Before real agency or candidate onboarding, switch to a paid AI tier (with zero-retention/business terms) and an isolated Judge0 sandbox, and verify your own sender domain in Resend.
