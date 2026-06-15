# AI Job Assistant Platform — Backend

## What it is (1 sentence)
A REST API that aggregates jobs from Adzuna, scores them against a user's profile, generates AI cover letters via Groq (LLaMA 3.3), and tracks applications through a hiring pipeline.

## Track
[x] Free-form   [ ] Internal Tool   [ ] Fintech Mini-App   [ ] Crypto/Web3

## Target user (1 sentence)
Job seekers (mid-level developers, designers, marketers) who want to stop manually tailoring cover letters for every application.

## The user's job-to-be-done (1 sentence)
Find relevant jobs and apply to them faster with AI-generated, personalized proposals — without leaving a single dashboard.

## Must-have features (3–5, no more)
1. **Auth + Profile** — JWT register/login + refresh rotation; profile stores skills, experience, desired role. Acceptance: user can register, log in, persist a profile with ≥5 skills.
2. **Job aggregation with caching** — Adzuna API integration + MongoDB TTL cache (6h). Acceptance: `/jobs?q=react` returns ≥10 jobs; second identical call within 6h does not hit Adzuna (verified via logs).
3. **Match scoring engine** — Weighted multi-factor score (skills 40%, title 20%, experience 15%, salary 10%, location 10%, type 5%). Acceptance: `/jobs/matched` returns top 20 jobs sorted by score; jobs with overlapping skills score >60.
4. **AI proposal generation** — Groq-powered (LLaMA 3.3) cover letter generation per job + tone selector. Acceptance: `POST /proposals/generate` returns a 250–350 word cover letter referencing the job title, company, and matched skills.
5. **Application tracker** — CRUD on applications + 5-stage pipeline (saved → applied → interview → offered/rejected) with stage history. Acceptance: user can save a job, move it across stages, and history is preserved even after the job expires from Adzuna cache.

## Nice-to-have (won't block demo)
- Email verification on register
- Resume parsing (upload PDF → extract skills)
- Bulk export of applications to CSV
- Webhook for status changes (Slack notify)
- Saved searches with email digest

## Tech stack
- Backend: Node.js 20 + Express 4 + TypeScript 5
- DB: MongoDB 7 via Mongoose 8
- Auth: JWT (access 15m, refresh 7d, httpOnly cookie + DB hash for rotation)
- AI: Groq (`groq-sdk`, model `llama-3.3-70b-versatile`)
- External: Adzuna Jobs API
- Validation: Zod
- Security: helmet, express-rate-limit, bcrypt, sanitize-html

## Architecture (5 lines max)
Express app with layered architecture: routes → controllers (thin) → services (business logic) → models. JWT middleware authenticates requests. Job service orchestrates: cache check → Adzuna fetch on miss → bulk upsert with TTL → matching service scores results. Proposal service builds a prompt from user profile + job context → calls Groq API (LLaMA 3.3) → persists result. Global error handler normalizes all responses to a uniform envelope.

## Out of scope
- Web scraping (Adzuna API only; no LinkedIn/Indeed scraping)
- Direct one-click apply automation (we redirect to job URL — autofill is client-side only)
- Payments / subscriptions

## Risks I see
- **Adzuna rate limits** — Mitigated by aggressive 6h MongoDB TTL caching keyed by query params; serve stale on 5xx.
- **Groq cost / abuse** — Mitigated by per-user rate limit (20 generations/hour) and unique constraint on `(userId, jobId)` so users can't regenerate spam.
- **Refresh token theft** — Mitigated by httpOnly+secure cookie (`SameSite=None` in production, `SameSite=Lax` in development), DB-stored hash, rotation on every use (old token instantly invalidated).

## How I'll demo it (3 lines)
1. Register a user via `POST /auth/register`, then `POST /auth/login` to get tokens.
2. `PUT /user/profile` with skills `["React","TypeScript","Node.js"]`, then `GET /jobs/matched` — show top 20 ranked jobs with scores.
3. `POST /proposals/generate` for the top job → Groq returns a polished cover letter referencing matched skills; `POST /applications` to save it; `PATCH /applications/:id/stage` to move to "applied".
