# AI Job Assistant Platform — Frontend

## What it is (1 sentence)
A Next.js dashboard where job seekers see ranked job matches, generate AI cover letters with one click, and track applications across a kanban pipeline.

## Track
[x] Free-form   [ ] Internal Tool   [ ] Fintech Mini-App   [ ] Crypto/Web3

## Target user (1 sentence)
Job seekers who want a single, fast UI for searching jobs, judging fit, and applying — no tab-switching between job boards, doc editors, and trackers.

## The user's job-to-be-done (1 sentence)
Go from "I need a job" to "I sent 5 quality applications today" in under 30 minutes.

## Must-have features (3–5, no more)
1. **Auth + Profile setup** — Login/Register pages + profile editor with skills tag input. Acceptance: user can create account, complete profile (skills + desiredRole), and is redirected to dashboard.
2. **Job board with match scores** — List view with match score badges, filters (query, location, remote), pagination. Acceptance: scores render visually (color-coded), top match shows "Excellent Match" badge, filters update results without full reload.
3. **Proposal generator** — Per-job "Generate Proposal" button → AI-powered cover letter (Groq / LLaMA 3.3) → editable + one-click copy + redirect to job URL. Acceptance: generates proposal in <15s, copy button confirms via toast, "Apply" opens job URL in new tab.
4. **Application kanban dashboard** — 5-column board (saved/applied/interview/offered/rejected) with drag-to-move + notes. Acceptance: drag a card between columns updates status; notes persist; counts per column visible.
5. **Resilient auth flow** — Silent token refresh on 401, clean logout. Acceptance: user stays logged in past 15-min access token expiry without manual intervention; logout clears all client state.

## Nice-to-have (won't block demo)
- Dark mode toggle
- Saved-job bookmarks (heart icon outside the tracker)
- Match score breakdown modal (per-factor explainer)
- Inline proposal editing with autosave
- Empty-state illustrations

## Tech stack
- Frontend: Next.js 14 (App Router) + React 18 + TypeScript 5
- Styling: Tailwind CSS 3 + shadcn-style primitives
- State: Zustand (auth, jobs, applications, ui)
- Forms / validation: react-hook-form + Zod
- HTTP: Axios with interceptors (token injection + 401 refresh retry)
- Drag & drop: `@dnd-kit/core` for kanban
- Auth: JWT (access token in memory, refresh in httpOnly cookie set by API)

## Architecture (5 lines max)
Next.js App Router with two route groups: `(auth)` for login/register and `(dashboard)` for the protected app shell. Zustand stores hold auth, jobs, and applications globally; component-local state for forms and UI ephemera. All API calls go through `lib/api.ts` (Axios) which auto-attaches the access token and silently refreshes on 401. Pages are server components; interactive parts are client components ("use client"). No data fetching from server components — all client-side via stores so auth state and refresh flow stay consistent.

## Out of scope
- SSR-rendered job pages (everything client-fetched for auth simplicity)
- PWA / offline support
- Mobile-native app
- Multi-language support (English only)

## Risks I see
- **Token refresh race conditions** — Mitigated by a single-flight refresh promise in the Axios interceptor; concurrent 401s share the same refresh call.
- **AI generation latency UX** — Mitigated by skeleton loader + abort controller on unmount; "Generating..." state with cancel option.
- **Drag-drop state desync** — Mitigated by optimistic update + rollback on API error + toast notification.

## How I'll demo it (3 lines)
1. Open `/login`, sign in → redirect to dashboard.
2. Click `/jobs` → see ranked jobs with match scores → click top job → click "Generate Proposal" → Groq-powered text appears → click "Copy & Apply" → opens external job URL.
3. From job page click "Save to Tracker" → navigate to `/applications` → drag the card from "Saved" to "Applied" column.
