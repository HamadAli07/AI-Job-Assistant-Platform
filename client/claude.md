# AI Job Assistant — Frontend (Claude Notes)

## Stack
- Language: TypeScript 5.4
- Framework: Next.js 14 App Router
- Styling: Tailwind CSS 3
- State: Zustand 4
- HTTP: Axios 1
- Forms: react-hook-form 7 + Zod 3
- Drag & drop: @dnd-kit/core (kanban board)
- Package manager: npm
- Runtime: Node 20

---

## Architecture

Next.js App Router app with two route groups:
- `(auth)/` — public pages (login, register). No auth check. Layout centers content on a neutral background.
- `(dashboard)/` — protected pages. `layout.tsx` checks `authStore.isAuthenticated` on mount and redirects to `/login` if false. Shows spinner while `isLoading` is true to avoid flash-before-redirect.

Zustand stores hold global state. All HTTP calls go through `lib/api.ts`, an Axios instance with two interceptors: one attaches the Bearer token; one catches 401s and triggers a single-flight refresh before retrying. Pages compose feature components from `components/<domain>/`. Forms use react-hook-form + Zod schemas from `lib/validators.ts`.

**Auth guard pattern:**
```tsx
// (dashboard)/layout.tsx — simplified
'use client';
const { isAuthenticated, isLoading } = useAuthStore();
useEffect(() => {
  if (!isLoading && !isAuthenticated) router.replace('/login');
}, [isAuthenticated, isLoading]);
```
This is client-side only — no middleware-based server redirect. Keeps the refresh-token flow purely client-driven.

---

## Directory Map

```
src/
├── app/
│   ├── layout.tsx             Root layout — mounts <PostHogProvider>, <ToastContainer>, <ConfirmDialog>
│   ├── (auth)/                Public: login/, register/ (both pages link to /privacy and /terms)
│   ├── privacy/               Public static page — Privacy Policy (13 sections, no auth required)
│   ├── terms/                 Public static page — Terms of Service (13 sections, no auth required)
│   └── (dashboard)/           Protected: jobs/, jobs/[jobId]/, proposals/, applications/, profile/
├── components/
│   ├── ui/                    Primitives: Button, Badge, Modal, Toast, ConfirmDialog
│   ├── layout/                Sidebar, TopBar, NavLink
│   ├── jobs/                  JobCard, JobFilters (source pills + country/type/remote), MatchScoreBadge
│   ├── proposals/             ProposalCard, ProposalGenerator, CopyButton
│   ├── dashboard/             KanbanBoard, KanbanColumn, ApplicationCard
│   ├── profile/               ResumePreviewModal.tsx (full CV edit modal), (rest inline in profile/page.tsx)
│   └── providers/             PostHogProvider — init, page-view tracking, user identity sync
├── store/                     Zustand stores (one file per concern)
├── hooks/                     Reusable hooks
├── lib/                       api.ts, posthog.ts, validators.ts, utils.ts, errorMessages.ts
└── types/                     index.ts — all shared TS interfaces
```

---

## Zustand Stores

### `authStore.ts`
Holds `{ user, accessToken, isAuthenticated, isLoading }`.

Critical wiring at the bottom of the file (runs once on client import):
```ts
if (typeof window !== 'undefined') {
  setTokenGetter(() => useAuthStore.getState().accessToken);
  setRefreshFn(() => useAuthStore.getState().refreshAccessToken());
}
```
This connects the Axios interceptors in `lib/api.ts` to the store without circular imports. Do not remove or move this block.

### `jobStore.ts`
Holds `{ jobs[], filters, isLoading, currentPage, lastUsedQ }`.
- `filters` — `{ q, location, country, jobType, remote, sources }`. Defaults: `{ q: '', location: '', country: '', jobType: '', remote: false, sources: [] }`. `country: ''` means Worldwide (no country restriction sent to the server). `sources: []` means all platforms are shown.
- `lastUsedQ` — the effective query string used for the most recent fetch. Needed for pagination when `filters.q` is empty (implicit query flow).
- `fetchJobs(filterOverrides?, page, implicitQ?)` — merges overrides with current filters; if `filters.q` is empty, falls back to `implicitQ` (transparent to the user, not written back to `filters`). Server returns a paginated slice (20 items) and `meta.total`; store saves `totalCount` for pagination controls.
- `totalCount` — full pool size from `meta.total`; used to compute "Page X of Y" and disable the Next button on the last page.
- `fetchMatchedJobs()` — server-side AI match, populates jobs with pre-scored results.
- `clearFilters()` — resets filter values only; does NOT clear `jobs[]` to avoid empty-state flash.

### `applicationStore.ts`
Holds a `StageMap` — `Record<ApplicationStage, Application[]>`. `moveStage(id, newStage)` is **optimistic**: mutates local state immediately, calls the API, rolls back on failure with a toast. Never await the API before updating the kanban UI.

### Client-side post-filtering (`jobs/page.tsx`)
Because Remotive, The Muse, and Arbeitnow ignore the `country` and `jobType` params the server sends, these filters are re-applied client-side on the already-fetched results. The `displayedJobs` computed value (not stored in Zustand) filters `jobs[]` by:
- **Source** — `filters.sources.includes(job.source)` when `sources` is non-empty; otherwise all sources pass.
- **Country** — `job.country === filters.country`, OR `!job.country && job.remoteAllowed` (global/remote listings have no country field and should pass through when a country is selected).
- **Job type** — exact match on `job.jobType`.

The `sources` filter is **purely client-side** — it never triggers a refetch. The other two do trigger a refetch (via `handleFilterChange`) but the server-side filtering is supplemented by this client-side pass.

### `uiStore.ts`
Holds toasts and modal state.
- `showToast(message, type?)` — auto-dismisses after 4 s. Types: `'success' | 'error' | 'warning' | 'info'`.
- `openModal(name, props?)` / `closeModal()` — modal names: `'proposal' | 'jobDetail' | 'confirmDelete' | 'stageNote' | 'confirm' | null`.
- **`'confirm'` modal** — driven by `<ConfirmDialog />` mounted in `app/layout.tsx`. Pass `{ title, message, confirmLabel?, cancelLabel?, variant?, icon?, onConfirm }` as props. `variant: 'danger'` renders a red confirm button. `icon` can be `'logout'` | `'delete'` | `'alert'`. `onConfirm` is a function stored in `modalProps` and cast at usage site.

---

## `lib/` Modules

### `api.ts`
Single Axios instance. Base URL from `NEXT_PUBLIC_API_BASE_URL`. Never create a second instance; never use `fetch` directly.
- **Request interceptor** — attaches `Authorization: Bearer <token>` via getter registered by `authStore`.
- **Response interceptor** — catches 401 `TOKEN_EXPIRED`, deduplicates concurrent refresh calls via module-level `refreshPromise`, retries original request. On refresh failure: `clearAuth()` + rethrow. Also fires PostHog `api_error` event for every non-401-refresh HTTP error.

### `posthog.ts`
PostHog analytics singleton. All other files import from here — never import `posthog-js` directly elsewhere.
- `initPostHog()` — initialises once (guards against double-init). Called by `PostHogProvider` on mount. Automatically opts out of capturing in `development` to keep test data clean.
- `capture(event, props)` — typed event names via `PostHogEvent` union type.
- `identifyUser(userId, traits)` — called on login/register; attributes all subsequent events to the user.
- `resetUser()` — called on logout; dissociates the browser session.
- `capturePageView(url)` — called by `PostHogProvider` on every route change.

### `validators.ts`
Zod schemas for forms: `loginSchema`, `registerSchema`, `profileSchema`, `proposalGenerateSchema`. Always pair with `zodResolver`. Server has independent Zod schemas — these are client-only.

`profileSchema` fields: `fullName`, `bio`, `desiredRole`, `yearsOfExperience`, `experienceLevel`, `linkedinUrl`, `portfolioUrl`, `skills[]`. **`location` was removed** — it is no longer part of the profile form (the field remains optional in the server `UserProfile` schema for backwards compatibility).

### `utils.ts`
`cn()` (class merge), `formatDate()`, `formatSalary()`, `truncate()`, `stripHtml()`, `wordCount()`.

Date helpers in `profile/page.tsx`:
- `toYearMonth(dateStr?)` — normalizes ISO or `YYYY-MM` → `YYYY-MM` for `<input type="month">` using UTC methods to avoid timezone shifts.
- `formatMonthYear(dateStr?)` — formats to "Jul 2025" display string (appends `-01` before parse, forces `timeZone: 'UTC'`).

### `errorMessages.ts`
Maps server `code` strings → user-facing messages. Add entries when new `ApiError` codes are introduced. Unknown codes fall back to a generic message.

---

## Conventions

- **Client components:** any component using state, effects, or stores starts with `"use client"`.
- **Server components:** pages are server components by default. Push interactivity to child client components.
- **API calls:** always `import { api } from "@/lib/api"`. Never `fetch` directly.
- **State:** shared across routes → Zustand store. Component-local → `useState`.
- **Forms:** always react-hook-form + Zod resolver. No uncontrolled forms.
- **Errors:** map server `code` via `lib/errorMessages.ts`, show via `uiStore.showToast`.
- **Auth:** never read tokens from `localStorage`. Access token lives in `authStore` (memory only).
- **Styling:** Tailwind utilities only. Use `cn()` from `lib/utils.ts`. No CSS modules.
- **Naming:** components → PascalCase. Hooks → `use<Name>`. Stores → `<domain>Store`.
- **Imports:** use `@/` path alias for everything in `src/`.
- **Confirmation dialogs:** use `uiStore.openModal('confirm', { ...props })` — never `window.confirm()`.

---

## Profile Page Notes

### ResumePreviewModal (`components/profile/ResumePreviewModal.tsx`)
Full inline editor that opens after CV parse. All fields are editable inside the modal before data is applied to the profile form.

**Local draft state (initialized from `parsed` on modal open):**
- Scalar fields: `fullName`, `bio`, `desiredRole`, `yearsOfExp`, `expLevel`, `linkedinUrl`, `portfolioUrl`
- Array: `skills: string[]` (edited via `SkillsInput`)
- Lists: `experiences: Experience[]`, `education: Education[]`
- Inline-form toggles: `editingExpIdx: number | 'new' | null`, `editingEduIdx: number | 'new' | null`

**Sub-components:**
- `ExpForm` — receives `{ draft: ExpDraft, onChange, onSave, onCancel }`. Uses `SkillsInput` for per-experience skills.
- `EduForm` — receives `{ draft: EduDraft, onChange, onSave, onCancel }`.
- `SectionHeading` — renders uppercase section labels.

**`handleApply`:** only forwards non-empty fields to `onApply(result: ParsedResume)`. The caller (`profile/page.tsx`) merges skills (case-insensitive dedup, capped at 50) and replaces arrays.

**Modal dimensions:** `max-w-[620px]`, `max-h-[90vh]` with internal scroll.

---

## `JobFilters` Component Notes

`components/jobs/JobFilters.tsx` renders four filter groups:
- **Job type** — `<select>` bound to `filters.jobType`. Triggers refetch via `onFilterChange`.
- **Country / Region** — `<select>` bound to `filters.country`. Default `''` = Worldwide. Triggers refetch.
- **Remote only** — toggle switch bound to `filters.remote`. Triggers refetch.
- **Platform** — pill buttons for each job source (`adzuna`, `remotive`, `themuse`, `arbeitnow`). Bound to `filters.sources[]`. **Does NOT trigger a refetch** — it narrows the already-fetched `displayedJobs` client-side only.

`hasActiveFilters` in `jobs/page.tsx` is true when any of `jobType`, `country`, `remote`, or `sources.length > 0` is non-default. It drives the filter-active badge count and active-filter summary pills.

---

## Known Quirks

- The `(dashboard)/layout.tsx` auth check runs on mount — brief flash of layout before redirect is intentional (no SSR auth to keep refresh flow simple).
- Match scores are computed server-side per request — don't cache them across sessions; they depend on the user's current profile.
- Application cards use `jobSnapshot` not `jobId` — the underlying `Job` document may have been TTL-evicted. Never refetch by `jobId` after potential expiry.
- Refresh is single-flight: module-level `refreshPromise` deduplicates concurrent 401 retries.
- `filters.q` is never overwritten with the implicit query — the search box stays blank even when an implicit role drives the API call.
- When `filters.q` is set (explicit keyword search), the server scores job titles against the typed keyword, not the profile `desiredRole`. This means searching "backend developer" returns and ranks backend jobs correctly even for a frontend-profile user.
- Pagination shows "Page X of Y" and disables Next when `currentPage * 20 >= totalCount`. The guard condition is `totalCount > 20` (not `jobs.length >= 20`) since each page now returns exactly 20 items.
- Job descriptions from Adzuna are truncated (~300–500 chars) at the API level — this is a free-tier data contract limitation, not a code bug. No server-side enrichment can recover data never received.
- Non-Adzuna job sources (Remotive, The Muse, Arbeitnow) return no `country` field — their jobs pass through the country filter only when `remoteAllowed` is true (treated as globally accessible). This is intentional.
- The `sources` filter is client-side only. Changing it does not hit the API — it re-slices the current `jobs[]` in memory.
- `isOnboarded` is included in the login **and** register API response user object. The post-login redirect (`/jobs` vs `/onboarding`) reads `useAuthStore.getState().user?.isOnboarded` immediately after `login()` resolves — no second `/user/` fetch required. If this field is absent from the server response, the check evaluates to `undefined` (falsy) and every user always redirects to `/onboarding` regardless of their actual state.

---

## Things to NEVER Do

- Never store the access token or any secret in `localStorage` / `sessionStorage` / non-httpOnly cookies.
- Never put API keys in `NEXT_PUBLIC_*` env vars. The frontend only knows `NEXT_PUBLIC_API_BASE_URL`.
- Never call Adzuna, Remotive, The Muse, Arbeitnow, or Groq directly from the client. Always go through the backend.
- Never bypass the Zustand store with prop drilling for global state (auth, applications).
- Never use `dangerouslySetInnerHTML` with un-sanitized server-side text (job descriptions may contain HTML — sanitize first).
- Never block the kanban drag-drop on the API — optimistic update first, rollback on error.
- Never render `localStorage`-dependent code without guarding for SSR (`typeof window !== "undefined"`).
- Never hardcode the API base URL — read from `process.env.NEXT_PUBLIC_API_BASE_URL`.
- Never use `window.confirm()` — use `uiStore.openModal('confirm', ...)` instead.
- Never trigger a refetch for the `sources` filter change — it is client-side only and narrows `displayedJobs` in memory.

---

## Useful Files
- `specs.md` — product specs, must-haves, demo flow
- `../server/CLAUDE.md` — backend conventions (response envelope, error codes, service map)
