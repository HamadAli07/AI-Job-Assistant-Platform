# theme-check

Audit one or more files for brand consistency against the AI Job Assistant design system.

## Input

The user provides a file path or component name to audit. Example:
- `/jobs/page.tsx`
- `components/proposals/ProposalCard.tsx`
- "all job components"

If no path is given, audit the entire `client/src/components/` directory.

## Design system reference

The project uses these fixed design tokens (defined in `client/src/app/globals.css`):

### Colors
- **Brand / primary:** `text-brand`, `bg-brand`, `border-brand` (indigo-600 family)
- **Brand accent:** `text-brand-accent` (indigo-500)
- **Ink (text):** `text-ink` (primary), `text-ink-secondary`, `text-ink-tertiary`
- **Surface:** `bg-surface`, `bg-surface-raised`
- **Edge (border):** `border-edge`
- **Status:** `bg-success-bg text-success`, `bg-warning-bg text-warning`, `bg-error-bg text-error`, `bg-info-bg text-info`

### Typography
- **Headings:** `text-heading` (1.5rem/700), `text-subheading` (1.125rem/600)
- **Body:** `text-body` (0.9375rem), `text-caption` (0.8125rem)
- Font family: Montserrat (headings) + Inter (body) via CSS variables

### Spacing & shape
- Cards: `rounded-card` (0.75rem)
- Buttons: `rounded-button` (0.5rem)
- Standard padding: `p-5` or `p-6` for cards

### Component conventions
- All interactive elements must have `cursor-pointer`
- Hover states: color/opacity transitions, `duration-200`, no layout-shifting scale
- Icons: Lucide React only (`lucide-react`). No emojis as icons.
- No `dangerouslySetInnerHTML` without sanitization

## What to check

For each file, flag:

1. **Off-palette colors** — raw hex codes, arbitrary Tailwind colors (e.g. `text-gray-900` instead of `text-ink`, `bg-indigo-600` instead of `bg-brand`)
2. **Wrong icon set** — emojis used as UI icons, or any icon library other than `lucide-react`
3. **Missing cursor-pointer** — clickable elements (`button`, `Link`, `onClick` divs) without `cursor-pointer`
4. **Inconsistent border-radius** — `rounded-lg`, `rounded-xl` etc. instead of `rounded-card` / `rounded-button`
5. **Layout-shifting hover** — `hover:scale-*` on cards or buttons
6. **Hardcoded font sizes** — `text-2xl`, `text-sm` instead of `text-heading`, `text-body`, `text-caption`
7. **Raw `res.json()`** (server files) — should always be `ApiResponse.success/created/noContent`
8. **Missing `transition-colors duration-200`** on interactive elements

## Output format

For each issue found, print:

```
FILE: client/src/components/jobs/JobCard.tsx
LINE: 42
ISSUE: Off-palette color — `text-gray-900` should be `text-ink`
FIX:  Replace `text-gray-900` with `text-ink`
```

Then print a summary:
- Total issues found: N
- Files audited: N
- Clean files: list them

If no issues found in a file, print `✅ CLEAN: <filename>`.
