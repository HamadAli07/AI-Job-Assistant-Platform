# Prompt Log — Hammad Ali — AI Job Assistant Platform

> A living log of prompts used during this build. Updated as the project progresses.

---

## Top 5 prompts that worked

### 1. Greenfield architecture brief — produced full implementation plan in one shot
**Context:** Starting a full-stack project from zero. Needed a single source of truth covering folder structure, data models, API surface, scoring algorithm, prompt design, security, and error handling — without 10 follow-up rounds.
**Prompt:**
> I want to create a full stack application with following requirements.
> 🚀 AI Job Assistant Platform … (full requirements: Adzuna aggregation, Gemini proposals, kanban tracker, Next.js + Express + MongoDB).
> before you start development, Plan this properly, brainstorm well about the architecture and engineering and security.
**Why it worked:** Listed concrete features + named the stack + explicitly asked for architecture/security thinking before code. Triggered Plan mode and a detailed Plan agent run instead of premature scaffolding.
**Output quality:** 5
**Model used:** Sonnet 4.6 (planning), Opus 4.7 (selected mid-session for implementation)
**Approx tokens / cost:** ~12k output tokens for the plan

### 2. "Why are all my Playwright tests timing out at exactly the same place?"
**Context:** Every E2E test was hanging 1–3 minutes on `waitForURL` after form submit. The form filled, the button clicked, the API responded fast — but Playwright never noticed the navigation.
**Prompt:** Pasted the dev server log (showing `GET /.well-known/appspecific/com.chrome.devtools.json 404 in 53274ms`) and asked Claude to explain why a 404 would block `waitForURL`.
**Why it worked:** Provided the actual log line as evidence instead of describing symptoms. Claude immediately identified that `waitForURL` defaults to `waitUntil: 'load'`, which waits for *all* network requests — including the slow 404 — and recommended `'commit'` for navigation assertions in dev-mode apps.
**Output quality:** 5
**Model used:** Opus 4.7

### 3. "Pre-warm Next.js dev pages before Playwright runs"
**Context:** Next.js compiles routes lazily on first request (30–45s in dev). The first E2E test was always at risk of timing out for reasons unrelated to the test.
**Prompt:** "Write a `globalSetup` for Playwright that walks through `/login /register /jobs /profile /proposals /applications` with a real chromium browser so Next.js compiles them before tests start."
**Why it worked:** Specified the exact paths, the exact tool (`globalSetup`), and the reason (lazy compilation). Got a working file with non-fatal try/catch wrappers in one shot.
**Output quality:** 5

### 4. "Rewrite the modal as a full inline editor with sub-forms for experience / education"
**Context:** The original `ResumePreviewModal` showed a checkbox list of parsed fields — useful for confirmation but didn't let the user fix errors before applying. Needed a complete in-modal edit experience without opening a separate page.
**Prompt:**
> when user uploads the CV, the data that is populated and modal is shown, I want to show all the data populated from cv in the modal and also allow user to edit the data on the same modal as well. the user should be able to update / remove data from the modal and after modification the final modal data should be populated in the profile form and then user can save from profile page.
**Why it worked:** Described the exact UX flow (upload → modal edit → apply to form → save). Naming the component, the direction of data flow ("populated in the profile form"), and the save boundary ("then user can save from profile page") meant the model understood this was a modal-local edit state pattern — not a second save endpoint. Led to `ExpDraft`/`EduDraft` local state, `editingExpIdx: number | 'new' | null` toggle pattern, and selective `handleApply` that only forwards non-empty fields.
**Output quality:** 5
**Model used:** Sonnet 4.6

### 5. "Root-cause diagnosis before reverting: Adzuna description truncation"
**Context:** Job description cards were showing truncated text (~300–500 chars). Attempted cheerio scraping on the server + a frontend collapsible — both landed but the description was still identical truncated content.
**Prompt:** Pasted the exact short description returned by the API alongside the job's `redirectUrl`. Asked why the description was still truncated after the backend enrichment.
**Why it worked (as a diagnostic, not a fix):** Identified that Adzuna's free-tier search API truncates at the data layer before sending — no field is omitted, the description IS the truncated version. The job's detail page on Adzuna has the full text, but fetching it requires authenticated scraping that violates ToS and is fragile to DOM changes. Once the root cause was clear (not a code bug, a data contract limitation), the right call was to revert and accept the limitation.
**Output quality:** 4 (diagnosis was correct; implementation was unnecessary work because root cause made it unsolvable within constraints)
**Model used:** Sonnet 4.6

---

## Bottom 3 prompts that wasted time

### 1. "Increase the waitForURL timeout to 60s"
**What I asked:** Bumping the timeout to mask test flakiness instead of debugging the root cause.
**What went wrong:** Tests still failed at 60s because the underlying issue (`load` event blocked by `.well-known` 404) persisted — they would have failed at 600s too. Wasted a 10-minute test run.
**What I should have done:** Inspected what `waitForURL` was actually waiting for *before* changing timeouts. Default `waitUntil: 'load'` was the real problem.

### 2. "Try `--retries=0` on the CLI"
**What I asked:** Override config retries via the Playwright CLI flag.
**What went wrong:** Playwright 1.59.1 silently ignored the CLI flag — config still had `retries: 1`, so each failing test ran twice, doubling the time-to-failure.
**What I should have done:** Edited `playwright.config.ts` directly. CLI flags are not always authoritative.

### 3. "Fix the description — it's still truncated" (after already patching the server)
**What I asked:** "I still get the same description as earlier. Please fix this issue as well."
**What went wrong:** The ask came after a backend enrichment was already live (cheerio scraping + a new `fetchFullDescription` function). The truncation was unchanged because Adzuna's API returns a pre-truncated string — no amount of post-processing changes the 300-char value already stored. The model attempted a second scraping strategy, still hitting the same ceiling. Two complete implementation passes wasted before reverting everything.
**What I should have done:** Before writing any code, run the Adzuna API response through a quick check to confirm whether the description field itself is already truncated in the raw JSON. If yes, no server-side fix will work — the constraint is in the data contract, not the code.

---

## Workflow patterns I'll keep using
- **Plan mode for greenfield work.** Forced an explicit architecture document before any code, which surfaced trade-offs (TTL caching strategy, refresh token rotation, scoring weights) up-front rather than mid-implementation.
- **Specs.md + claude.md per package.** Splitting product spec from engineering conventions kept the assistant aligned on both what to build (acceptance criteria) and how to build it (no models in controllers, no localStorage tokens, etc.).
- **Stack-explicit prompts.** Naming the exact versions (Next.js 14 App Router, Mongoose 8, Gemini 1.5 Pro) prevented the model from pattern-matching to outdated tutorials.
- **Paste raw logs over describing symptoms.** A single log line ("404 in 53274ms") got the right diagnosis on the first try; describing it as "tests are slow" would have triggered a guessing game.

## Workflow patterns I'll stop
- **Bumping timeouts before diagnosing.** It hides root cause and burns test-loop minutes.
- **Trusting CLI flag overrides without verifying.** Edit the config when behavior matters.

---

## Notes / running observations

- **2026-05-07** — Project kicked off in plan mode. Plan file: `C:\Users\user\.claude\plans\enumerated-hugging-pancake.md`. Specs + claude.md written to `server/` and `client/`. Implementation phases queued in todo list.
- **2026-05-07 (PM)** — E2E hardening pass: bcrypt 12→10 in test env, added Playwright global-setup for page pre-warming, switched nav helpers to `waitUntil: 'commit'`. Diagnosed `.well-known` 53s 404 blocking page `load` events. Created Notion project workspace + 4 sub-pages.
- **2026-05-09** — Bug fix: `auth.service.ts` `issueResult()` was not returning `isOnboarded` in the user payload. Login/register responses had `user: { _id, email, profile: { fullName } }` — `isOnboarded` was absent, so `user?.isOnboarded` always evaluated to `undefined` (falsy), causing every logged-in user to redirect to `/onboarding` instead of `/jobs`. Fixed by adding `isOnboarded: boolean` to the `AuthUser` interface and threading it through `issueResult()` for both `login()` and `register()`. Documentation and Notion updated.
- **2026-05-08** — Profile UX day. `ResumePreviewModal` fully rewritten from a passive checkbox-list to an active inline editor (all CV fields editable, ExpForm/EduForm sub-components, SkillsInput reused). Location field surgically removed from the profile form (server model left intact — optional field, no migration needed). Two "fix Adzuna truncated descriptions" loops attempted — the second one caused a full revert of both frontend (collapsible) and backend (cheerio scraping) changes. Lesson: inspect raw API response before writing enrichment code.
