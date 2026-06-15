# AI-Assisted Job Platform

Full-stack AI job assistant. Users build a profile, search Adzuna for jobs (cached in MongoDB), get per-user relevance scores, generate AI-powered cover letters (Groq / LLaMA 3.3), and track applications in a kanban board.

**Stack:** Next.js 14 (App Router) · Express 4 · MongoDB (Mongoose) · Groq (LLaMA 3.3) · Adzuna · Remotive · The Muse · Arbeitnow · PostHog · TypeScript end-to-end · Playwright E2E

---

## Quick Start

### 1. Install
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Environment

Copy `server/.env.example` → `server/.env` and fill in:
- `MONGODB_URI`
- `JWT_ACCESS_SECRET` (32+ chars), `JWT_REFRESH_SECRET` (32+ chars, distinct)
- `ADZUNA_APP_ID`, `ADZUNA_API_KEY`
- `GROQ_API_KEY`
- `COOKIE_SECRET` (16+ chars)
- `BCRYPT_SALT_ROUNDS`  `12` for production, `10` for fast E2E loops
- `JOB_CACHE_TTL_HOURS=6`

Copy `client/.env.example` → `client/.env.local`:
```
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_APP_NAME=JobAI
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_POSTHOG_KEY=           # from app.posthog.com — phc_ keys are intentionally public
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

### 3. Run
```bash
# terminal 1
cd server && npm run dev         # → :5000

# terminal 2
cd client && npm run dev         # → :3000
```

### 4. Test
```bash
npx playwright test                      # full suite (34 tests)
npx playwright test e2e/01-auth.spec.ts
```

---

## Project Layout

```
project-root/
├── server/                          Express 4 + TS REST API
│   └── src/
│       ├── routes/                  thin definitions + Zod schemas
│       ├── controllers/             thin wrappers, no business logic
│       ├── services/                ALL business logic + DB access
│       ├── models/                  Mongoose schemas
│       ├── middleware/              auth, rate-limit, validate, errorHandler
│       └── utils/                   ApiError, ApiResponse, asyncHandler
├── client/                          Next.js 14 App Router + Tailwind
│   └── src/
│       ├── app/(auth)/              public: login, register
│       ├── app/(dashboard)/         protected: jobs, profile, proposals, applications
│       ├── components/              ui, jobs, proposals, dashboard, profile, layout
│       ├── store/                   Zustand: auth, job, application, ui
│       └── lib/                     api.ts (axios + 401 refresh interceptor), posthog.ts (analytics singleton)
└── e2e/                             Playwright tests + helpers + global-setup
```

See [CLAUDE.md](CLAUDE.md) for architecture details and [PLAN.md](PLAN.md) for the full implementation plan.

---

## Key Architectural Notes

- **Services own DB access.** Controllers and routes never import Mongoose models.
- **Errors via `ApiError`.** Global `errorHandler` normalizes everything to `{ success, code, message, errors, timestamp }`.
- **JWT:** 15-min access in Zustand memory only; 7-day refresh in `httpOnly` cookie with rotation on every refresh. Cookie uses `SameSite=None; Secure` in production (cross-domain) and `SameSite=Lax` in development.
- **Multi-source job aggregation:** Adzuna, Remotive, The Muse, and Arbeitnow are fetched in parallel via a `JobSourceAdapter` interface. Each source has its own cache bucket (`jobs:{source}:…`). Non-Adzuna sources ignore country/jobType params; those filters are applied client-side after the server response.
- **Job cache:** 6h TTL standard (24h for broad/no-location queries) on the shared `Job` collection. Match scores computed per-user every request, never persisted on the cache doc.
- **API response sanitization:** `job.controller.ts` strips internal-only fields (`descriptionTokens`, `cacheKey`, `fetchedAt`, `expiresAt`, `__v`, `createdAt`, `updatedAt`) from every job response via `sanitizeJob()`.
- **AI proposals (Groq):** only fires on explicit user click — no background or pre-fetch generation.

---

## Status

| Area | Status |
| --- | --- |
| Backend, Frontend, Auth, Jobs, Matching, Proposals, Kanban | ✅ Built |
| Multi-source job aggregation (Adzuna · Remotive · The Muse · Arbeitnow) | ✅ Built |
| Client-side source / country / job-type post-filtering | ✅ Built |
| API response sanitization (internal fields stripped) | ✅ Built |
| Server-side pagination (20 items/page, correct total in meta) | ✅ Built |
| Profile-only job search (keyword + location search removed; q derived from desiredRole) | ✅ Built |
| Bcrypt production safety guard (process.exit if rounds < 12 in prod) | ✅ Built |
| Playwright E2E — 34/34 passing | ✅ 34/34 in 4.9 min |
| PostHog analytics (page views, user journey events, API error tracking) | ✅ Built |
| Rate limiter dev bypass (generalLimiter skips in dev) | ✅ Built |
| Auth rate limits production hardening (10 login / 5 register) | ✅ Built |
| Manual QA checklist | ✅ Passed (QA_CHECKLIST.md) |
| Morgan request/response-time logging (p95 SLO observability) | ✅ Built |
| Application notes sanitization (sanitize-html, defense-in-depth) | ✅ Built |
| Privacy Policy page (`/privacy`) | ✅ Built |
| Terms of Service page (`/terms`) | ✅ Built |
| Legal links on login + register pages | ✅ Built |
| Sentry error monitoring — server (`@sentry/node`) · client observability via PostHog | ✅ Built |
| Dark / light theme toggle (system default + manual override) | ✅ Built |
| Custom Claude skills — scaffold-feature · theme-check · responsive-audit | ✅ Built |
| `isOnboarded` included in auth response — post-login redirect bug fix | ✅ Fixed |
