# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Overview

Full-stack AI job assistant. Users build a profile, search Adzuna for jobs (cached in MongoDB), get per-user relevance scores, generate AI-powered cover letters (Groq / LLaMA 3.3), and track applications in a kanban board.

## Directory Map

```
project-root/
├── server/          Express 4 + TypeScript REST API
│   └── src/
│       ├── routes/         thin definitions + Zod schemas
│       ├── controllers/    thin wrappers, no business logic
│       ├── services/       ALL business logic + DB access
│       ├── models/         Mongoose schemas
│       ├── middleware/      auth, rate-limit, validate, errorHandler
│       └── utils/          ApiError, ApiResponse, asyncHandler
├── client/          Next.js 14 App Router + Tailwind
│   └── src/
│       ├── app/(auth)/              public: login, register
│       ├── app/(dashboard)/         protected: jobs, profile, proposals, applications
│       ├── components/              ui, jobs, proposals, dashboard, profile, layout
│       ├── store/                   Zustand: auth, job, application, ui
│       └── lib/                     api.ts (axios + 401 refresh interceptor)
└── e2e/             Playwright tests + helpers + global-setup
```

### `server/src/services/` — The core
The services that matter most: `job.service.ts` (orchestrates parallel multi-source adapter fetch → cache → deduplication → scoring), `matching.service.ts` (weighted relevance algorithm), `proposal.service.ts` (builds prompt + saves), `auth.service.ts` (JWT issuance + refresh rotation), `groq.service.ts` (raw Groq SDK wrapper), `cache.service.ts` (MongoDB TTL cache key management). Job source adapters live in `services/adapters/` (Adzuna, Remotive, The Muse, Arbeitnow).

---

## Commands

### Server (from `server/`)
```bash
npm run dev          # tsx watch src/index.ts → http://localhost:5000
npm run build        # tsc → dist/
npm run typecheck    # tsc --noEmit
npm run lint         # eslint src --ext .ts
```

### Client (from `client/`)
```bash
npm run dev          # next dev → http://localhost:3000
npm run build        # next build
npm run typecheck    # tsc --noEmit
npm run lint         # next lint
```

Always run `typecheck` in the relevant package after changes — both compile independently.

---

## Architecture

### Server request lifecycle
```
Request
  → helmet / CORS / cookie-parser / generalLimiter   (app.ts)
  → route-specific rate limiter (auth, proposal, jobs)
  → validate({ body?, query?, params? })              Zod middleware
  → asyncHandler(controller)                          catches → next(err)
  → service call                                      all DB + external I/O here
  → ApiResponse.success(res, data) or throw ApiError
  → errorHandler (last middleware)                    normalizes → JSON envelope
```

### JWT / session flow
- **Access token** (15 min, HS256): returned in response body, stored in Zustand memory only, sent as `Authorization: Bearer <token>`.
- **Refresh token** (7 days): stored as `httpOnly; secure` cookie — `SameSite=None` in production (cross-domain: Vercel frontend + Railway backend) and `SameSite=Lax` in development; SHA-256 hash stored in `User.refreshTokenHash` (one session per user — new login invalidates the prior one).
- **Rotation**: every `/auth/refresh` call issues a new refresh token and overwrites the DB hash. Old token is immediately invalid.
- **Client-side 401 handling**: Axios response interceptor catches `TOKEN_EXPIRED`, fires a single refresh call (module-level `refreshPromise` deduplicates concurrent 401s), then retries. Refresh failure → `clearAuth()` + redirect to `/login`.

### Job caching + scoring
- Jobs from all four sources (Adzuna, Remotive, The Muse, Arbeitnow) are bulk-upserted into the shared MongoDB `Job` collection keyed by `(source, sourceJobId)`. TTL index on `expiresAt` auto-deletes stale docs (default 6h; broad/no-city queries get 24h).
- Cache key format: `jobs:{source}:{country}:{q}:{jobType}` — each adapter has its own independent cache bucket. Both `remote` and `page` are intentionally excluded: remote is a post-filter applied after scoring; page is excluded because adapters always call external APIs with `page: 1` and pagination is applied in-memory after the full pool is merged, deduped, and scored — so all page requests hit the same cache and slice different windows of the same dataset.
- Remote filtering is applied as a **post-filter** in `job.service.ts` (filtering by `job.remoteAllowed`), never passed to adapters or included in cache keys.
- **Non-Adzuna sources (Remotive, The Muse, Arbeitnow) ignore country and jobType params** — they return global results. Country and job-type post-filtering for those sources is applied client-side in `displayedJobs` (see `client/src/app/(dashboard)/jobs/page.tsx`).
- Match scores are computed per-user on every request by `matching.service.ts` — never stored on `Job` (shared cache). Score IS snapshotted onto `Application.matchScore` at save time.
- **Keyword-aware title scoring:** `matching.service.scoreAll` accepts an optional `searchQuery`. When present, `titleScore` compares job titles against the typed keyword (not `profile.desiredRole`). `job.service.searchJobs` passes `params.q` so searching "backend developer" ranks backend jobs correctly even for a frontend-profile user.
- **Server-side pagination (in-memory):** adapters always call external APIs with `page: 1`. The full merged+deduped pool is scored and then sliced `scored.slice((page-1)*limit, page*limit)`. Because all page requests share the same cache, page 2 correctly returns items 21–40 of the same scored pool. `JobSearchResult.total` carries the full pool size; the controller exposes it in `meta.total` for client pagination controls.
- `Application.jobSnapshot` preserves full job data so the kanban board works even after the TTL-evicted `Job` document is gone. Never populate `jobId` after potential expiry.
- **API response sanitization:** `job.controller.ts` runs `sanitizeJob()` on every job before sending to clients. This strips internal fields (`descriptionTokens`, `cacheKey`, `fetchedAt`, `expiresAt`, `__v`, `createdAt`, `updatedAt`) that must not be exposed.

### AI proposals (Groq / LLaMA 3.3)
- Only generated on explicit user action. `proposal.service.ts` builds a structured prompt from user profile + job context, calls `groq.service.ts`, strips preamble lines ("Here is…"), word-counts, and saves with `promptVersion` for iteration tracking.
- Temperature varies by tone: professional → 0.6, enthusiastic → 0.8, concise → 0.4.

### Client state
- `authStore` — `{ user, accessToken }` (memory). Wires token getter + refresh fn into `api.ts` on first import. Calls `identifyUser` / `resetUser` from `lib/posthog.ts` on login/register/logout and fires `user_logged_in`, `user_registered`, `user_logged_out` PostHog events.
- `jobStore` — search results, active filters, `totalCount` (full pool size from `meta.total`), `lastUsedQ`. `fetchJobs(filterOverrides?, page, implicitQ?)` accepts an implicit query. Server returns exactly `limit` (20) items per page; `totalCount` drives the "Page X of Y" display and Next-button disabled state.
- `applicationStore` — kanban `StageMap`; `moveStage` is optimistic with rollback on API failure. Fires `job_saved` and `application_stage_changed` PostHog events.
- `uiStore` — toasts (auto-dismiss 4 s) + modal state. `openModal(name, props)` / `closeModal()`. Modal names: `'proposal' | 'jobDetail' | 'confirmDelete' | 'stageNote' | 'confirm' | null`. The `'confirm'` modal is handled by `<ConfirmDialog />` (mounted in root layout) which reads `title, message, confirmLabel, cancelLabel, variant, icon, onConfirm` from `modalProps`.

### Implicit search query
When the job search keyword is empty, the page passes the user's `desiredRole` (or `'developer'` as fallback) as `implicitQ` to `fetchJobs`. This is transparent to the user — the search box stays blank but the API always receives a valid `q`. Filter-only searches (remote, jobType, country) all work without requiring a keyword.

### Client-side post-filtering (`displayedJobs`)
Because Remotive, The Muse, and Arbeitnow ignore the `country` and `jobType` params sent by the server, country and job-type filtering for those sources is applied **after** the server response in `jobs/page.tsx`. The `displayedJobs` computed value filters the `jobs[]` array by:
- **Source** — keeps jobs whose `job.source` is in `filters.sources` (empty = all sources shown).
- **Country** — keeps jobs whose `job.country` matches `filters.country`, OR jobs with no country field that are marked `remoteAllowed` (globally accessible listings).
- **Job type** — exact match on `job.jobType` when `filters.jobType` is set.
This is purely a display filter; the store's `jobs[]` array is not mutated.

---

## Key Constraints

- **Services own DB access.** Controllers and routes must not import Mongoose models.
- **Errors via `ApiError`.** Never throw raw strings or `new Error()`. Use `ApiError.badRequest()`, `.unauthorized()`, `.conflict()`, etc. The global `errorHandler` knows how to normalize these plus Mongoose errors, JWT errors, and duplicate-key errors.
- **Response envelope always.** Use `ApiResponse.success(res, data)` / `.created()` / `.noContent()`. Never raw `res.json({})`.
- **No auto-proposals.** Groq calls cost money. Only trigger from an explicit user button press.
- **All job fetches must go through `job.service`.** Direct adapter calls from routes bypass the cache and deduplication.
- **Access token never in localStorage.** It lives only in the Zustand store (lost on hard refresh — that's intentional; the httpOnly refresh cookie silently re-authenticates).
- **Remote filter is always a post-filter.** Never add `remote` to the cache key or pass it to any adapter — this would fragment the cache needlessly.
- **Sanitize job responses.** Always call `sanitizeJob()` in `job.controller.ts` before spreading a job document into an API response. Internal fields (`descriptionTokens`, `cacheKey`, `fetchedAt`, `expiresAt`, `__v`, `createdAt`, `updatedAt`) must never reach the client.

---

## Environment Setup

Copy `server/.env.example` → `server/.env` and fill in all values. Env validation runs at startup via Zod (`server/src/config/env.ts`) and calls `process.exit(1)` if anything is missing. `dotenv/config` is imported as the very first line of `env.ts` — do not move it.

Required secrets: `MONGODB_URI`, `JWT_ACCESS_SECRET` (32+ chars), `JWT_REFRESH_SECRET` (32+ chars, different value), `ADZUNA_APP_ID`, `ADZUNA_API_KEY`, `GROQ_API_KEY`, `COOKIE_SECRET` (16+ chars).

`BCRYPT_SALT_ROUNDS` defaults to `12` for production. Set to `10` in `server/.env` when iterating on E2E tests — login latency drops from ~3s to ~1.2s, which keeps Playwright assertions inside their timeouts. Re-bump to `12` before deploying.

Client needs `client/.env.local` with:
```
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_APP_NAME=JobAI
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_POSTHOG_KEY=phc_…          # from app.posthog.com — phc_ keys are intentionally public
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```
PostHog automatically opts out of capturing in `NODE_ENV=development` so local test runs don't pollute production analytics.

---

## Production Deployment

- **Backend:** Railway — auto-deploys from `main` via GitHub integration. Root-level `nixpacks.toml` and `railway.json` handle the monorepo build (`cd server && ...`). Uses `npm ci --include=dev` to ensure TypeScript is available during build.
- **Frontend:** Vercel — set `NEXT_PUBLIC_API_BASE_URL` to the Railway production URL.
- **Cross-domain cookies:** The backend and frontend live on different domains in production (`railway.app` vs `vercel.app`). The refresh cookie must use `SameSite=None; Secure` (handled automatically in `auth.controller.ts` when `NODE_ENV=production`).
- **MongoDB Atlas:** Add `0.0.0.0/0` to Network Access (Railway uses dynamic IPs).

---

## E2E Tests

Playwright suite under `e2e/` — 34 tests across auth, profile, jobs, proposals, applications. Run with `npx playwright test`. Single worker, no retries, 90s per-test timeout (see [playwright.config.ts](playwright.config.ts)).

- **`e2e/global-setup.ts`** pre-warms Next.js dev pages with a real chromium browser before tests start, dodging the 30–45s lazy-compile penalty that otherwise eats the first test's timeout.
- **`e2e/helpers.ts`** uses `waitUntil: 'domcontentloaded'` on `goto` and `waitUntil: 'commit'` on `waitForURL`. The default `'load'` waits for *every* network request, including Chrome's `.well-known/appspecific/com.chrome.devtools.json` 404 which can hang for 53s in dev mode.
- Tests run against the dev servers (`server` on :5000, `client` on :3000) — start both before invoking Playwright.
