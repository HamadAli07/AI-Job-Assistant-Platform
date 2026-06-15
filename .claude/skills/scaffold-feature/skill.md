# scaffold-feature

Scaffold a complete new feature end-to-end for the AI Job Assistant platform (Next.js 14 App Router frontend + Express 4 backend).

## Input

The user provides a feature name and brief description. Example:
- "notifications — in-app notifications for stage changes"
- "saved-searches — save a job search query and replay it later"

## What to build

For every new feature, create ALL of the following in one pass:

### Backend (server/src/)
1. **Model** (`models/<Name>.model.ts`) — Mongoose schema with TypeScript interface. Include `userId` ref, timestamps, and any TTL/unique indexes needed.
2. **Service** (`services/<name>.service.ts`) — All DB access and business logic. Export named async functions only. No controllers, no models imported anywhere else.
3. **Controller** (`controllers/<name>.controller.ts`) — Thin wrapper: destructure validated req → call one service function → `ApiResponse.success(res, data)`. Wrap every export in `asyncHandler`.
4. **Routes** (`routes/<name>.routes.ts`) — Route definitions + Zod schemas inline. Apply `authenticate` and any rate limiter. Mount in `app.ts`.
5. **Wire into app.ts** — Add `app.use('/api/v1/<name>', <name>Routes)` in the correct position (before 404 handler).

### Frontend (client/src/)
6. **Types** (`types/index.ts`) — Add the new TypeScript interface(s) to the shared types file.
7. **Store** (`store/<name>Store.ts`) — Zustand store with state, actions, and loading/error flags. Follow the `authStore` / `jobStore` pattern.
8. **Page** (`app/(dashboard)/<name>/page.tsx`) — Server component shell. Push all interactivity into child client components.
9. **Components** (`components/<name>/`) — At minimum: a list component and a card/item component. Use `cn()`, Tailwind utilities, and existing ui/ primitives.
10. **Sidebar link** — Add a `<NavLink>` entry in `components/layout/Sidebar.tsx`.

## Conventions to follow

- **Server errors:** always `throw ApiError.<factory>()` — never `new Error()`.
- **Response envelope:** always `ApiResponse.success(res, data)` — never `res.json()`.
- **DB access:** only inside `services/` — controllers must never import Mongoose models.
- **Validation:** every route with a body or params gets a Zod schema in the route file.
- **Client state:** shared → Zustand store. Local → `useState`.
- **Imports:** use `@/` path alias for all client imports.
- **`'use client'`:** add to any component that uses state, effects, or Zustand stores.

## Output

After generating all files, print a summary table:

| File | Purpose |
|------|---------|
| server/src/models/<Name>.model.ts | ... |
| ... | ... |

Then run `npm run typecheck` in both `server/` and `client/` and report any errors.
