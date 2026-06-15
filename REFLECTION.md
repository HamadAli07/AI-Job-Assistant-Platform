# Reflection — Hammad Ali

## Before the hackathon, my honest take on Claude Code was:
A faster autocomplete with a chat window — useful for boilerplate but not something I'd trust to architect a system or debug timing-sensitive infrastructure on its own.

## Now, my take is:
With explicit planning prompts and per-package conventions files, it operates closer to a junior engineer who reads docs first — it shipped a layered Express API, JWT rotation, Gemini prompt scaffolding, and a Playwright suite end-to-end, and (more importantly) caught a 53-second `.well-known` 404 that I would have spent an hour misdiagnosing.

## The 3 patterns I'll bring to my real work
1. **Plan mode before any greenfield code.** Force the architecture decision up-front; the plan becomes the reviewable artifact, not the half-built code.
2. **One `CLAUDE.md` per package + a root one.** Prevents drift between "what we said the conventions are" and "what the model thinks they are." Kept services-own-DB-access intact across 30+ files.
3. **Paste raw logs, not symptom descriptions.** "Tests are slow" gets a guessing game; the actual `404 in 53274ms` log line gets the right diagnosis on the first try.

## The 2 patterns I'll NOT bring (and why)
1. **Bumping timeouts to mask flakiness.** I burned a 10-minute test loop raising `waitForURL` to 60s before realizing the problem wasn't time — it was `waitUntil: 'load'` waiting on a network request that would never finish.
2. **Trusting CLI flag overrides without verifying.** Playwright 1.59.1 silently ignored `--retries=0`; tests retried, time-to-failure doubled. Edit the config when behavior matters.

## What I'd want to change in our team's workflow
Adopt per-package `CLAUDE.md` files in our existing repos so that AI-generated PRs stop drifting from our conventions on the third or fourth iteration. Pair that with a "paste the log, not the symptom" rule in code-review comments — half our debugging tickets describe what the developer felt rather than what the system actually said.

## My answer to: "would I want to keep using this on real tickets?"
[x] Yes, default to it
[ ] Yes, for some kinds of work
[ ] No, prefer manual

Why: The marginal cost of a planning round + a conventions file is 10 minutes; the upside is hours saved on the first refactor where the model would otherwise have invented a new pattern. The dev-loop savings on E2E debugging today alone paid for the setup overhead twice over.

---

## Day 2 — 2026-05-08 — Running reflection

### What shipped
- **`ResumePreviewModal` full rewrite** — from a passive checkbox confirm-list to a live inline editor. All CV fields (name, bio, role, years, experience level, LinkedIn, portfolio, skills, experience entries, education entries) are editable inside the modal before the data touches the profile form. ExpForm / EduForm sub-components each manage their own draft state; a `editingExpIdx: number | 'new' | null` toggle pattern cleanly handles add/edit/cancel without duplicating list render code. `SkillsInput` reused across both top-level skills and per-experience skills.
- **Location field removal** — cleanly excised from Zod schema, react-hook-form defaults, reset, submit payload, and JSX. Server model left untouched (`location` is optional on `UserProfile` — no migration needed, existing saved data is preserved).

### What got attempted but reverted
- **Adzuna enriched descriptions** — two full implementation passes (cheerio scraping + a frontend collapsible) were written, tested, and reverted. Root cause: Adzuna free-tier API truncates descriptions before they leave Adzuna's servers. The value stored in MongoDB is already the truncated string; no post-processing on our side can restore data we never received. Accepted as a product limitation.

### Pattern reinforced today
**Inspect the data before writing the fix.** The description truncation had nothing to do with our code — the field in the raw Adzuna API JSON was already short. A 2-minute `console.log(data.results[0].description)` check before opening an editor would have avoided both implementation passes. Going forward: when a "data looks wrong" bug appears, log the raw upstream payload first. If the upstream is already wrong, close the ticket as "external limitation" and move on.

### Pattern surfaced for the first time
**Explicit revert instructions are faster than iterative patching.** When the cheerio approach still didn't work, trying to "improve" the existing implementation added complexity without solving the root cause. The moment the user said "undo your changes," both reverts were clean single-file operations. Knowing when to hard-revert vs. iterate is a skill — use it sooner.

---

## Day 3 — 2026-05-09 — Running reflection

### What shipped
- **Post-login redirect bug fix** — `auth.service.ts` `issueResult()` was returning `user: { _id, email, profile: { fullName } }` without `isOnboarded`. The login page's redirect check (`user?.isOnboarded ? '/jobs' : '/onboarding'`) always evaluated `undefined` as falsy → always sent users to `/onboarding`, even those who had already completed it. Fixed by adding `isOnboarded: boolean` to the `AuthUser` interface and threading it through `issueResult()` for both `login()` and `register()`. Three-line change; typecheck clean on first try.

- **Sentry removed from frontend** — `@sentry/nextjs` uninstalled from the client package. Client-side observability is PostHog only (error events via `api_error` capture + user funnel tracking). Sentry stays on the backend (`@sentry/node`). `next.config.js` reverted to plain config; `instrumentation.ts`, `sentry.client.config.ts`, `sentry.server.config.ts` cleared to no-ops; `NEXT_PUBLIC_SENTRY_DSN` removed from `.env` and `.env.example`.
- **Dark/light theme docs updated** — theme toggle was already shipped but incorrectly listed under "What's Missing P1" in Notion. Moved to "What's Built" in Hackathon Checklist; added to README status table.

### Pattern reinforced today
**Read the full response shape before assuming client-side routing is wrong.** The dashboard layout guard (`user && !user.isOnboarded → redirect('/onboarding')`) and the login page redirect check were both correct. The bug was invisible from the client — it looked like a routing loop but was actually a missing field in the server's auth response shape. The fix took 3 lines; finding it required reading the `auth.service.ts` → `auth.controller.ts` → `authStore.ts` chain in sequence. Start from the data, not the UI.

### Pattern surfaced for the first time
**Don't run two observability tools doing the same job on the same layer.** PostHog already captures client-side errors via the `api_error` event in `lib/api.ts`. Adding `@sentry/nextjs` on top added 178 packages of build overhead and a `withSentryConfig` next.config wrapper for zero additional signal. Single-purpose: PostHog owns the frontend; Sentry owns the backend.

### Feature removed: keyword + location search
**Keyword search removed — profile-based search only.** The search box sent user-typed keywords directly to Adzuna. Adzuna's API treats `what=` as a job-category field, not a free-text title search, so "backend developer" returned noisy/irrelevant results. Removal approach: server now derives `q` from `user.profile.desiredRole` (never from the client). Location search was already removed from the UI; cleaned up from all server layers (routes, controller, service, cache key, adapters). `titleScore` simplified to use `desiredRole` only. Client: search input + Search button removed from jobs page; store no longer has `q`, `location`, `country`, `lastUsedQ`.

### Bug fixed: page 2 showing random jobs
**Root cause — non-paginating adapters returned different results on page 2.** Remotive already returned `[]` for page > 1, but The Muse fetched its `page=1` (0-indexed) bucket and Arbeitnow fetched its `page=2` bucket, both completely unrelated to the user's keyword search. The scored pool on every page request is independently assembled — so page 2's pool was a different set of jobs entirely, not a continuation of page 1. Fix: added `if (params.page > 1) return []` to The Muse and Arbeitnow adapters (same as Remotive). Pages 2+ are now Adzuna-only, which genuinely paginates. Client: `totalCount` now preserved from page 1 so "Page X of Y" stays consistent across pages.
