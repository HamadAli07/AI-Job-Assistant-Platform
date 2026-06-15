# AI Job Assistant — Backend (Claude Notes)

## Stack
- Language: TypeScript 5.4
- Framework: Express 4
- DB: MongoDB 7 via Mongoose 8
- AI: Groq SDK (`groq-sdk`) — model `llama-3.3-70b-versatile`
- Package manager: npm
- Runtime: Node 18+ (Railway default). `pdf-parse` is pinned to `^1.1.1` — do NOT upgrade to 2.x (requires Node 22)
- Deployment: Railway (Nixpacks, GitHub auto-deploy from repo root)

---

## Architecture

Express REST API with layered architecture: routes → controllers → services → models. All business logic and DB access lives in `src/services/`. Controllers are thin wrappers that parse the validated request, call one service, and send a response. Routes contain only definitions and Zod validation schemas.

**Request lifecycle:**
```
Request
  → helmet/CORS/cookie-parser/generalLimiter  (app.ts)
  → route-specific rate limiter
  → validate({ body?, query?, params? })       Zod middleware
  → asyncHandler(controller)                   catches → next(err)
  → service call                               all DB + external I/O
  → ApiResponse.success(res, data)
  → errorHandler (last middleware)             normalizes → JSON envelope
```

**Initialization order (`index.ts`):**
```
1. import './config/env'   ← dotenv loaded, process.exit on bad env
2. connectDB()             ← MongoDB connection established
3. createApp()             ← Express app built
4. app.listen(env.PORT)    ← server starts accepting requests
```
Never reorder these — env must load before anything reads `process.env`.

---

## Directory Map

```
src/
├── app.ts           Express factory: middleware order, route mounting, error handler
├── index.ts         Entry: env validation → DB connect → listen
├── config/          env.ts (Zod-validated), db.ts, cors.ts
├── models/          Mongoose schemas: User, Job, Proposal, Application
├── routes/          Route definitions only. No logic.
├── controllers/     Parse req → call service → wrap response. Zero business logic.
├── services/        All business logic. Add new domain logic HERE.
├── middleware/      authenticate, validate (Zod), rateLimiter, errorHandler
├── utils/           ApiError, ApiResponse, asyncHandler, tokenUtils, textUtils
└── types/           express.d.ts (req.user augmentation), shared server types
```

---

## Services

| File | Responsibility |
|------|----------------|
| `auth.service.ts` | bcrypt hash/compare, JWT issuance, refresh token rotation, logout (hash clear). `issueResult()` signs both tokens, writes hash to DB, and returns `{ _id, email, isOnboarded, profile: { fullName } }` — `isOnboarded` must be present in the auth response so the login page can redirect to `/jobs` vs `/onboarding` immediately, without a second `/user/` fetch. |
| `job.service.ts` | Orchestrates multi-source parallel fetch: per-source cache check → adapter fetch on miss → bulk upsert → deduplication → remote post-filter → match scoring. Only entry point for job search logic. |
| `cache.service.ts` | Cache key generation (`jobs:{source}:{country}:{q}:{jobType}`) and TTL logic. **`page` is excluded** — adapters always fetch page 1 from external APIs; pagination is applied in-memory in `job.service`. Hit = MongoDB doc with `expiresAt > now`. TTL = `JOB_CACHE_TTL_HOURS` (default 6h). |
| `matching.service.ts` | Weighted relevance score (0–100). Weights: skills×0.40, title×0.20, experience×0.15, salary×0.10, location×0.10, jobType×0.05. `scoreAll` accepts optional `searchQuery` — when present, `titleScore` compares job titles against the typed keyword instead of `profile.desiredRole`, so keyword searches surface correctly-ranked results. Returns `matchDetails.matchedSkills[]` + `missingSkills[]`. |
| `groq.service.ts` | Raw Groq SDK wrapper (LLaMA 3.3). Accepts prompt + temperature, calls `chat.completions.create`, returns text. No business logic. |
| `proposal.service.ts` | Builds structured prompt from user profile + job context, calls groq.service, strips preamble, counts words, saves `Proposal` with `promptVersion`. |
| `application.service.ts` | CRUD for the kanban tracker. Free-text `notes` field is stripped of all HTML tags via `sanitize-html` before writing to DB (defense-in-depth; React would escape on render, but we sanitize at the service layer). |

### Job Source Adapters (`services/adapters/`)

Each adapter implements `JobSourceAdapter` (`name`, `isEnabled()`, `fetchJobs(params)`). All return `NormalizedJob[]` — a source-agnostic shape written directly to the `jobs` collection by `cache.service.upsertJobs`.

| Adapter file | Source | Notes |
|---|---|---|
| `adzuna.adapter.ts` | Adzuna | Requires `ADZUNA_APP_ID` + `ADZUNA_API_KEY`; `isEnabled()` returns false if missing. Sends `country` to API. |
| `remotive.adapter.ts` | Remotive | Always enabled. Ignores `country` and `jobType` params — returns global remote jobs only. |
| `themuse.adapter.ts` | The Muse | Always enabled. Ignores `country` and `jobType` — global results. |
| `arbeitnow.adapter.ts` | Arbeitnow | Always enabled. Ignores `country` — primarily European jobs. |

`adapters/index.ts` exports `getEnabledAdapters()` which filters out adapters whose `isEnabled()` returns false.

**Key interaction — job search:**
```
job.service.searchJobs()
  ├── getEnabledAdapters()                             → [adzuna, remotive, themuse, arbeitnow]
  ├── Promise.allSettled(adapters.map(fetchFromSource)) → parallel per-source fetch
  │     ├── cache.service.getCached(sourceKey)          → hit? return cached docs
  │     ├── adapter.fetchJobs(params)                   → miss? live fetch
  │     └── cache.service.upsertJobs(fresh, sourceKey)  → bulk upsert (source, sourceJobId) key
  ├── deduplicateJobs(allJobs)                         → merge by (title|company) fingerprint
  ├── filter by remote if params.remote                → post-filter on remoteAllowed
  ├── matching.service.scoreAll(jobs, user, q)         → per-user scores, sorted desc (q used for titleScore)
  └── scored.slice((page-1)*limit, page*limit)         → in-memory pagination; total returned in meta
```

**Key interaction — proposal generation:**
```
proposal.service.generateProposal(userId, jobId, tone)
  ├── User.findById + Job.findById
  ├── buildPrompt(user, job, tone)
  ├── groq.service.generate(prompt, temp)
  └── Proposal.findOneAndUpdate(upsert)
```

---

## Models

| Model | Collection | Key design |
|-------|------------|------------|
| `User.model.ts` | `users` | `passwordHash` + `refreshTokenHash` are `select: false` — always `.select('+passwordHash')` when needed. One refresh token per user (single session). |
| `Job.model.ts` | `jobs` | Multi-source TTL cache. `expiresAt` index auto-deletes expired docs. Primary unique index on `(source, sourceJobId)`. `adzunaId` is deprecated (kept for `Application.jobSnapshot` backward compat). `descriptionTokens[]` stores stripped plain-text tokens used for skill matching — **never returned to API clients** (stripped by `sanitizeJob()` in `job.controller.ts`). `remoteAllowed` boolean computed from title/description/location text at adapter layer. |
| `Proposal.model.ts` | `proposals` | Unique sparse index on `(userId, jobId)` — upserted on regenerate. `copiedAt[]` is append-only timestamps. |
| `Application.model.ts` | `applications` | `jobId` may be null after TTL eviction — never populate without null check. Use `jobSnapshot` for display. Primary unique index on `(userId, jobSnapshot.source, jobSnapshot.sourceJobId)`. Legacy sparse index on `(userId, jobSnapshot.adzunaId)` kept for old documents. |

---

## Middleware

### Rate Limiters (`middleware/rateLimiter.ts`)

| Export | Window | Prod max | Dev max | Key | Use on |
|--------|--------|----------|---------|-----|--------|
| `authLoginLimiter` | 15 min | 10 | 1000 | IP | POST /auth/login |
| `authRegisterLimiter` | 1 hr | 5 | 1000 | IP | POST /auth/register |
| `proposalGenerateLimiter` | 1 hr | 20 | 20 | userId | POST /proposals/generate |
| `jobSearchLimiter` | 1 min | 30 | 30 | userId | GET /jobs |
| `resumeParseLimiter` | 1 hr | 5 | 5 | userId | POST /user/resume/parse |
| `generalLimiter` | 1 min | 60 | skipped | userId | All protected routes (app.ts) |

Auth limiters key on IP (user not authenticated yet). All others key on `req.user._id` — apply **after** `authenticate`.

`generalLimiter` uses `skip: () => isDev` to completely bypass in development — Playwright's burst request pattern (34 tests, multiple requests each) would otherwise saturate the 60/min window and return 429s during E2E runs. Auth limiters use a high dev ceiling (1000) for the same reason.

### `errorHandler.ts` — Error normalization

| Input type | Status | Code |
|------------|--------|------|
| `ApiError` | its own `statusCode` | its own `code` |
| Mongoose `ValidationError` | 400 | `VALIDATION_ERROR` + field breakdown |
| Mongoose `CastError` | 400 | `INVALID_ID` |
| Mongoose duplicate key (11000) | 409 | `DUPLICATE_KEY` |
| `TokenExpiredError` | 401 | `TOKEN_EXPIRED` |
| `JsonWebTokenError` | 401 | `INVALID_TOKEN` |
| Anything else | 500 | generic message (full error logged via `console.error`) |

Never log errors outside `errorHandler.ts`. Never return raw Mongoose error objects.

### Middleware order in `app.ts`
```
helmet → morgan → cors → json → urlencoded → cookieParser → generalLimiter
  → /api/v1/auth   (route-level: authRegisterLimiter / authLoginLimiter)
  → /api/v1/jobs   (route-level: authenticate → jobSearchLimiter)
  → /api/v1/...
  → 404 handler
  → errorHandler   ← must be last
```

`morgan` logs `':method :url :status :response-time ms'` — `'combined'` format in production, `'dev'` in development. This provides the per-request timing data needed to track the p95 API latency SLO (target: < 500ms excl. Groq).

---

## Utils (`src/utils/`)

### `ApiError.ts`
Always throw this — never `new Error()` or raw strings.
```ts
throw ApiError.badRequest('msg', 'CODE', errors);
throw ApiError.unauthorized('Invalid credentials', 'INVALID_CREDENTIALS');
throw ApiError.notFound('Job not found');
throw ApiError.conflict('Email in use', 'EMAIL_IN_USE');
throw ApiError.tooManyRequests();
throw ApiError.serviceUnavailable('Adzuna down', 'ADZUNA_ERROR');
```
Factories: `badRequest(400)` · `unauthorized(401)` · `forbidden(403)` · `notFound(404)` · `conflict(409)` · `tooManyRequests(429)` · `internal(500)` · `serviceUnavailable(503)`.

### `ApiResponse.ts`
Wraps `res.json()` into `{ success: true, data, meta?, timestamp }`. Never call `res.json()` directly.
```ts
ApiResponse.success(res, data);                          // 200
ApiResponse.created(res, data);                          // 201
ApiResponse.noContent(res);                              // 204
ApiResponse.success(res, data, 200, { page: 1, total }); // with meta
```

### `asyncHandler.ts`
Wraps every controller export in a promise catch → `next(err)`. Required on every controller.

### `tokenUtils.ts`
JWT helpers: `signAccessToken`, `signRefreshToken`, `verifyAccessToken`, `verifyRefreshToken`, `hashToken`. Raw refresh token is **never** stored — only `hashToken(refreshToken)` goes into `User.refreshTokenHash`.

### `textUtils.ts`
`tokenize(text)` — strips HTML, lowercases, removes stopwords → `string[]`. Used in `adzuna.service` to populate `descriptionTokens[]`. `stripHtml(html)`, `tokenOverlap(a, b)` (Jaccard 0–1), `normalizeQueryParam(s)`.

---

## Conventions

- **Errors:** throw `ApiError` from `utils/ApiError.ts`. Never raw strings or generic `Error`.
- **Controllers:** wrap with `asyncHandler` — no try/catch in controllers.
- **DB access:** only inside `src/services/`. Controllers must not import models.
- **Response envelope:** always `ApiResponse.success(res, data)` / `.created()` / `.noContent()`. No raw `res.json()`.
- **Naming:** services → `<domain>.service.ts` (lowercase). Models → `<Name>.model.ts` (PascalCase). Routes → `<domain>.routes.ts`.
- **Validation:** every route with body/params/query has a Zod schema in the route file. Runs before controller.
- **Config:** never read `process.env` directly — always use the `env` object from `config/env.ts`.
- **Async:** all DB and external API calls are awaited. No `.then()` chains.

---

## Things to NEVER Do

- Never access models from controllers or routes — go through services.
- Never store secrets in code or commit `.env`. Use `.env.example` as template.
- Never expose Adzuna or Groq API keys to the client.
- Never store the access token anywhere except in-memory on the client. Refresh tokens go in httpOnly cookies only.
- Never skip Zod validation on incoming requests.
- Never return raw Mongoose error objects to the client. They leak schema details.
- Never call any job source adapter directly from routes — always go through `job.service` so caching and deduplication are applied.
- Never regenerate proposals without the user's explicit action — Groq calls cost money + are rate-limited.
- Never add `remote` to the cache key or pass it to any adapter — it's a post-filter in `job.service.ts`.
- Never pass `params.page` to an adapter or include `page` in the cache key. Adapters always call external APIs with `page: 1`; in-memory slicing (`scored.slice`) handles all pagination. Including page in the key causes a cache miss on every page turn, live fetches of an offset result set from external APIs (which return 0–3 items on page 2+), and empty pages for the user.
- Never spread a raw job document (`...job`) into an API response — always use `sanitizeJob()` in `job.controller.ts` to strip internal fields (`descriptionTokens`, `cacheKey`, `fetchedAt`, `expiresAt`, `__v`, `createdAt`, `updatedAt`) before sending to clients.

---

## Known Quirks

- Job documents are auto-deleted by MongoDB TTL (`expiresAt < now`). Application docs keep `jobSnapshot` — never try to populate `jobId` after expiry; it may be null.
- `User.refreshTokenHash` — one active session per user. Logging in elsewhere invalidates the prior session (by design).
- Match score is computed per request, never stored on `Job` (shared cache). IS stored on `Application.matchScore` as a snapshot.
- `remoteAllowed` is computed from full job text (title + description + location) at the adapter layer — more accurate than passing a `remote` flag to any source API.
- Adzuna descriptions are HTML — stripped before storing in `descriptionTokens[]`. `descriptionTokens` is an internal field and is **never returned to API clients** — see `sanitizeJob()` in `job.controller.ts`.
- **Non-Adzuna sources ignore filter params server-side.** Remotive, The Muse, and Arbeitnow return global results regardless of the `country` or `jobType` params sent. Country and job-type filtering for those sources is applied client-side in `displayedJobs` (see `jobs/page.tsx`). Cache keys for these sources still include `country` in their key to ensure per-source cache isolation.
- **Cache key format:** `jobs:{source}:{country}:{q}:{jobType}`. `page` is intentionally excluded — adapters always call external APIs with `page: 1`; in-memory slice handles pagination. Including page caused every page-2 request to miss cache, trigger a live adapter fetch for the external API's page 2 (0–3 items), and produce an empty in-memory slice. `source` is included so each adapter has its own independent bucket — a hit on Adzuna never prevents a live Remotive fetch.
- **`sanitizeJob()` in `job.controller.ts`** strips these fields before every API response: `descriptionTokens`, `cacheKey`, `fetchedAt`, `expiresAt`, `__v`, `createdAt`, `updatedAt`. Any new controller that spreads a job document must call this helper.
- **Node version:** Using `pdf-parse@1.x` (pinned to `^1.1.1`) which is compatible with Node 18+. Do **not** upgrade to `pdf-parse@2.x` — it bundles `pdfjs-dist` which calls `process.getBuiltinModule`, a Node 22+ API that crashes on the Railway default (Node 18) before Express or MongoDB initialise.
- **Adzuna free-tier truncates descriptions** at the data layer (~300–500 chars). The truncated string is what Adzuna returns in the API response — no server-side enrichment can restore data never received. Accept this as a data-contract limitation.
- **`morgan` logs every request** with method, URL, status, and response time (`'combined'` in production, `'dev'` in development). This is the source of truth for p95 latency SLO monitoring. Logs are captured by Railway and can be forwarded to any log aggregator.
- **Application `notes` are sanitized** — `application.service.updateNotes()` passes the notes string through `sanitize-html` (strip-all mode) before writing to MongoDB. This is defense-in-depth: React auto-escapes on render, but we want the DB to be clean regardless of how the field is consumed in future.

---

## Useful Files
- `specs.md` — product specs, must-haves, demo flow
- `../client/CLAUDE.md` — frontend conventions (stores, components, auth flow)
