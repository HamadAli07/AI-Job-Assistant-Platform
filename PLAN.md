# AI Job Assistant Platform — Implementation Plan

## Context
Build a full-stack AI-powered job assistant from scratch. Users enter their profile (skills, experience) and the system aggregates jobs from Adzuna, ranks them by relevance score, generates personalized AI cover letters (Groq / LLaMA 3.3), and tracks applications in a kanban dashboard.

**Stack:** Next.js 14 (App Router) · Express 4 · MongoDB (Mongoose) · Groq (LLaMA 3.3) · Adzuna · Remotive · The Muse · Arbeitnow · PostHog · TypeScript end-to-end

---

## Project Structure

```
project-root/
├── client/          # Next.js 14 frontend (TypeScript, Tailwind CSS)
└── server/          # Express backend (TypeScript)
```

### Server Layout
```
server/src/
├── app.ts                    # Express factory (middleware, routes)
├── index.ts                  # Entry: DB connect + listen
├── config/
│   ├── db.ts                 # Mongoose connect
│   ├── env.ts                # Zod-validated env (fail-fast if keys missing)
│   └── cors.ts
├── models/
│   ├── User.model.ts
│   ├── Job.model.ts          # Adzuna cache (TTL index on expiresAt)
│   ├── Proposal.model.ts
│   └── Application.model.ts
├── routes/           (auth, user, job, proposal, application)
├── controllers/      (thin — delegate to services)
├── services/
│   ├── auth.service.ts       # JWT sign/verify, bcrypt
│   ├── cache.service.ts      # Key generation + TTL logic
│   ├── matching.service.ts   # Scoring algorithm
│   ├── groq.service.ts       # Raw Groq SDK wrapper (LLaMA 3.3)
│   ├── proposal.service.ts   # Prompt build + Groq call + save
│   ├── job.service.ts        # Orchestrates parallel multi-source fetch → dedup → scoring
│   └── adapters/             # Per-source adapters (JobSourceAdapter interface)
│       ├── JobSourceAdapter.ts   # Interface + NormalizedJob type
│       ├── adzuna.adapter.ts     # Adzuna API (requires env keys)
│       ├── remotive.adapter.ts   # Remotive (always enabled, global remote)
│       ├── themuse.adapter.ts    # The Muse (always enabled, global)
│       ├── arbeitnow.adapter.ts  # Arbeitnow (always enabled, European-heavy)
│       └── index.ts              # getEnabledAdapters()
├── middleware/
│   ├── authenticate.ts       # JWT verify, attach req.user
│   ├── rateLimiter.ts        # express-rate-limit configs
│   ├── validate.ts           # Zod schema middleware
│   └── errorHandler.ts       # Global error normalizer (LAST middleware)
└── utils/
    ├── ApiError.ts           # Custom error class (statusCode, code, isOperational)
    ├── ApiResponse.ts        # Standard response envelope
    ├── asyncHandler.ts       # Wraps controllers in try/catch
    ├── tokenUtils.ts         # Access + refresh token helpers
    └── textUtils.ts          # Tokenize, stopword removal, overlap
```

### Client Layout
```
client/src/
├── app/
│   ├── (auth)/login · register
│   └── (dashboard)/
│       ├── jobs/[jobId]      # Job detail + proposal generator
│       ├── proposals/
│       ├── applications/     # Kanban dashboard
│       └── profile/
├── components/
│   ├── ui/                   # Button, Card, Badge, Modal, Toast, Skeleton
│   ├── jobs/                 # JobCard, JobList, JobFilters, MatchScoreBadge
│   ├── proposals/            # ProposalGenerator, ProposalViewer, CopyButton
│   └── dashboard/            # KanbanBoard, KanbanColumn, ApplicationCard
├── store/                    # Zustand: authStore, jobStore, applicationStore, uiStore
├── hooks/                    # useAuth, useJobs, useProposal, useApplications
├── lib/
│   ├── api.ts                # Axios instance (token injection + 401 refresh interceptor)
│   ├── validators.ts         # Zod form schemas
│   └── utils.ts
└── types/                    # Shared TypeScript interfaces
```

---

## Data Models

### User
```
email (unique), passwordHash (select:false), refreshTokenHash (select:false)
profile: { fullName, bio, desiredRole, skills[], yearsOfExperience,
           experienceLevel (entry|mid|senior|lead), experiences[], education[],
           desiredSalaryMin, desiredSalaryMax, location, remotePreference }
preferences: { jobTypes[], industries[], excludedCompanies[] }
```

### Job (Multi-source Cache)
```
source (adzuna|remotive|themuse|arbeitnow), sourceJobId,
adzunaId (deprecated — backward compat only), cacheKey,
title, company, location, country, description,
descriptionTokens[] (internal — never returned to API clients), tags[],
salary{min,max,currency}, jobType, remoteAllowed,
redirectUrl, postedAt, fetchedAt, expiresAt
UNIQUE INDEX: (source, sourceJobId)
TTL INDEX: expiresAt (expireAfterSeconds: 0) → auto-delete
```

### Proposal
```
userId, jobId, adzunaJobId (denormalized), jobTitle/Company/RedirectUrl (snapshot),
content, tone (professional|enthusiastic|concise), wordCount,
generationParams{modelVersion, promptVersion, temperature},
isEdited, editedContent, copiedAt[]
UNIQUE INDEX: userId + jobId
```

### Application
```
userId, jobId (nullable after cache expiry), proposalId,
jobSnapshot{source, sourceJobId, adzunaId (legacy), title, company, location, salary, redirectUrl, jobType, tags},
stage (saved|applied|interview|offered|rejected),
stageHistory[{stage,changedAt,note}], matchScore, notes, interviewDate, appliedAt
PRIMARY UNIQUE INDEX: (userId, jobSnapshot.source, jobSnapshot.sourceJobId)
LEGACY UNIQUE INDEX: (userId, jobSnapshot.adzunaId) — sparse, kept for old documents
```

---

## API Endpoints (all prefixed `/api/v1`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/auth/register` | Public | Create account, return tokens + `user` (includes `isOnboarded`) |
| POST | `/auth/login` | Public | Credentials → tokens + `user` (includes `isOnboarded` for immediate post-login redirect) |
| POST | `/auth/refresh` | Public | Refresh token → new access token |
| POST | `/auth/logout` | Protected | Invalidate refresh token in DB |
| GET | `/user/profile` | Protected | Get own profile |
| PUT | `/user/profile` | Protected | Update profile |
| GET | `/jobs` | Protected | Search with match scores. Query: q, location, country, page, limit, jobType, remote |
| GET | `/jobs/matched` | Protected | Top 20 jobs auto-matched against user profile |
| GET | `/jobs/:jobId` | Protected | Single job + match score |
| POST | `/jobs/refresh` | Protected | Invalidate cache key + re-fetch |
| POST | `/proposals/generate` | Protected | Generate via Groq (LLaMA 3.3). Body: {jobId, tone} |
| GET/PATCH/DELETE | `/proposals/:id` | Protected | CRUD on proposals |
| POST | `/proposals/:id/copy` | Protected | Record copy event timestamp |
| POST | `/applications` | Protected | Save job to tracker |
| GET | `/applications` | Protected | All applications grouped by stage |
| PATCH | `/applications/:id/stage` | Protected | Move stage + append history |
| PATCH | `/applications/:id/notes` | Protected | Update notes/interview date |
| DELETE | `/applications/:id` | Protected | Remove from tracker |

---

## Job Matching Algorithm

Weighted scoring in `matching.service.ts` (0–100 scale):

```
Score = skillScore×0.40 + titleScore×0.20 + experienceScore×0.15
      + salaryScore×0.10 + locationScore×0.10 + jobTypeScore×0.05
```

**Skill Score (40%):** Tokenize job description + tags → intersect with user skills list. `matched/total * 100`, capped at 100. +10 bonus if >70% of job tags match.

**Title Score (20%):** When the user typed an explicit search keyword, token overlap is computed against that keyword (not `desiredRole`). For AI-matched / implicit searches, falls back to `desiredRole`. Exact substring → 100. This ensures keyword searches (e.g. "backend developer") surface matching jobs even when the profile `desiredRole` differs.

**Experience Score (15%):** Detect job level from title/desc keywords (junior→1, mid→2, senior→3, lead→4). Exact match→100, ±1 level→60, ≥2 levels off→20, unknown→70.

**Salary Score (10%):** Compare midpoints. `max(0, 100 - (relDiff * 150))`. No salary data→60 (neutral).

**Location Score (10%):** Remote user + remote job→100. Remote user + non-remote→20. City match→100. No match→40.

**Job Type Score (5%):** User preference match→100, empty prefs→80, mismatch→0.

Labels: 80–100 Excellent · 60–79 Good · 40–59 Partial · <40 Low.
Response includes `matchDetails: { matchedSkills[], missingSkills[] }` for UI display.

---

## AI Prompt Engineering (Groq / LLaMA 3.3)

Model: `llama-3.3-70b-versatile` (via Groq) | Temperature: professional→0.6, enthusiastic→0.8, concise→0.4

**System prompt:** Expert cover letter writer. First person. No fabrication. Output ONLY the letter text. 250–350 words (or <200 for concise).

**User prompt (dynamic):**
```
CANDIDATE: name, desiredRole, experienceLevel, skills[], bio, last 2 job experiences
JOB: title, company, location, jobType, description (first 800 chars), tags
MATCHED SKILLS: [overlap between profile and job]
TONE: {professional|enthusiastic|concise}
Write the cover letter now:
```

Post-processing: strip preamble lines ("Here is...", "Sure..."), count words, store `promptVersion` for iteration tracking.

---

## Caching Strategy

**Cache key:** `jobs:{source}:{country}:{query}:{location}:{jobType}:p{page}` (normalized, lowercased). Each source adapter has its own independent cache bucket.

**TTL:** 6 hours standard (`JOB_CACHE_TTL_HOURS`), 24 hours for broad/no-location queries.

**Flow (per source, run in parallel):** Check MongoDB for `{ cacheKey, expiresAt: { $gt: now } }` → if hit, return cached docs. If miss → call adapter's `fetchJobs(params)` → bulk upsert on `(source, sourceJobId)` → return fresh. On adapter failure → serve stale cache (expired docs) with `X-Cache-Stale: true` header, or skip source silently if nothing cached.

After all source results are merged: deduplicate by `(normalizedTitle | normalizedCompany)` fingerprint, apply remote post-filter if `params.remote` is set, then run match scoring per user. The full scored pool is then paginated in-memory — `scored.slice((page-1)*limit, page*limit)` — and the total pool size is returned in `meta.total` so clients can render correct page controls.

---

## Security Architecture

### JWT Flow
- **Access token:** 15 min, HS256, payload `{sub, email, type:'access'}` — stored **in-memory only** (Zustand, never localStorage)
- **Refresh token:** 7 days, different secret, payload includes `jti` UUID — stored in `httpOnly; secure` cookie (`SameSite=None` in production for cross-domain, `SameSite=Lax` in development); SHA-256 hash stored in DB (one active session per user)
- **Rotation:** On refresh → new access + new refresh → overwrite DB hash (old token instantly invalidated)

### Rate Limits (express-rate-limit)
| Route | Window | Prod max | Dev max | Key |
|-------|--------|----------|---------|-----|
| POST /auth/login | 15 min | 10 | 1000 | IP |
| POST /auth/register | 1 hour | 5 | 1000 | IP |
| POST /proposals/generate | 1 hour | 20 | 20 | userId |
| GET /jobs | 1 min | 30 | 30 | userId |
| All protected (generalLimiter) | 1 min | 60 | skipped | userId |

`generalLimiter` is completely bypassed in dev (`skip: () => isDev`) to prevent Playwright's burst request pattern from triggering 429s. Auth limiters use a high dev ceiling (1000) for the same reason.

### Input Validation
All routes: Zod schema in `middleware/validate.ts` before controllers. Strings: `.trim()` + max length. ObjectIds: regex `/^[0-9a-fA-F]{24}$/`. Sanitize free-text with `sanitize-html`. Password: min 8, must have uppercase + number + special char.

### Key Protection
All API keys (Adzuna, Groq) server-side only. Fail-fast env validation at startup via Zod in `config/env.ts`. No `NEXT_PUBLIC_*` secrets.

### API Response Sanitization
`job.controller.ts` strips internal-only fields from every job response via `sanitizeJob()`. Fields stripped: `descriptionTokens` (token array for matching), `cacheKey` (internal cache ID), `fetchedAt`/`expiresAt` (TTL fields), `__v` (Mongoose version), `createdAt`/`updatedAt` (DB timestamps). Any future controller that reads a job document and spreads it into a response must apply `sanitizeJob()` first.

---

## Error Handling

**Standard envelopes:**
```json
// Error:   { success: false, code: "INVALID_CREDENTIALS", message: "...", errors: [], timestamp }
// Success: { success: true, data: {...}, meta: {page,limit,total}, timestamp }
```

**Server:** `ApiError` class with `statusCode`, `code`, `isOperational`. Global `errorHandler.ts` normalizes: Mongoose validation → 400, duplicate key → 409, CastError → 400, JWT errors → 401, all else → 500 (log full error, return generic message).

**Client:** Axios interceptors handle 401 refresh retry, 429 rate limit toast, 500 generic toast. Root + dashboard error boundaries prevent full crashes. Component-level error states for data-fetching failures.

---

## Environment Variables

### Server
```
NODE_ENV, PORT, CLIENT_ORIGIN
MONGODB_URI
JWT_ACCESS_SECRET (64+ chars), JWT_REFRESH_SECRET (64+ chars, different)
JWT_ACCESS_EXPIRY=15m, JWT_REFRESH_EXPIRY=7d
ADZUNA_APP_ID, ADZUNA_API_KEY, ADZUNA_BASE_URL
GROQ_API_KEY, GROQ_MODEL=llama-3.3-70b-versatile
BCRYPT_SALT_ROUNDS=12 (10 in test/E2E env for speed), COOKIE_SECRET
JOB_CACHE_TTL_HOURS=6
```

### Client
```
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_APP_NAME, NEXT_PUBLIC_APP_URL
NEXT_PUBLIC_POSTHOG_KEY        # phc_… key from app.posthog.com (intentionally public)
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

---

## Implementation Phases

1. **Foundation** — Server bootstrap (app.ts, config, models, errorHandler), Next.js init, Tailwind, Zustand stores, Axios instance
2. **Auth** — Register/login/refresh/logout routes + JWT flow + client auth pages + interceptors
3. **Profile** — User profile CRUD + ProfileForm with SkillsInput component
4. **Jobs** — Adzuna service, cache service, job routes, JobList + JobCard + filter UI
5. **Matching** — Matching service wired into job routes, MatchScoreBadge, matched jobs endpoint
6. **Proposals** — Groq service, proposal service, ProposalGenerator UI, copy button
7. **Applications** — Application model + routes, KanbanBoard with drag-to-move
8. **Hardening** — Full rate limiting, sanitize-html pass, error boundaries, skeleton loaders, .env.example
9. **E2E** — Playwright suite (34 tests) covering auth, profile, jobs, proposals, applications. Global setup pre-warms Next.js dev pages; `waitUntil: 'commit'` in nav helpers avoids Chrome `.well-known` 53s 404 blocking page `load`.

---

## Verification Plan

1. Register user → login → receive access token in memory + refresh cookie
2. Complete profile with skills (e.g., "React, TypeScript, Node.js") → save
3. Search jobs for "frontend engineer" → verify Adzuna results cached in MongoDB → re-search within 6h → confirm cache hit (no Adzuna call)
4. Verify match scores assigned: job with many matching skills scores higher than irrelevant job
5. Generate proposal for a job → verify Groq/LLaMA response saved to DB → copy button records `copiedAt` timestamp
6. Save job to tracker (stage: saved) → move to applied → verify stageHistory appended
7. Force-refresh job cache → verify old documents deleted + fresh fetch
8. Test rate limits: exceed `/proposals/generate` limit → receive 429 + Retry-After header
9. Test token expiry: let access token expire → next request silently refreshes → succeeds without re-login
10. Test logout → attempt token refresh → verify 401 (hash cleared in DB)
