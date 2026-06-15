# responsive-audit

Review one or more components/pages for responsive layout correctness across the three primary breakpoints used in the AI Job Assistant: mobile (375px), tablet (768px), and desktop (1280px+).

## Input

The user provides a file path, component name, or page to audit. Example:
- `jobs/page.tsx`
- `components/jobs/JobCard.tsx`
- "the entire dashboard"

If no path is given, audit all pages under `client/src/app/(dashboard)/`.

## Breakpoints reference

This project targets:
- **Mobile:** 375px (default / no prefix)
- **Tablet:** `md:` (768px)
- **Desktop:** `lg:` (1024px) and `xl:` (1280px)

The sidebar is hidden on mobile (`hidden lg:flex`) and the main content takes full width.

## What to check

### 1. Touch targets
- All interactive elements (buttons, links, icon buttons) must be at least **44×44 px** on mobile.
- Flag: elements with `h-8 w-8` or smaller without padding compensation, icon-only buttons without `p-2` minimum.

### 2. Horizontal overflow
- No fixed-width elements that exceed the viewport at 375px.
- Flag: `w-[600px]`, `min-w-[400px]`, tables without `overflow-x-auto`, flex rows without `flex-wrap` or `overflow-hidden`.

### 3. Text readability
- Body text must be ≥16px (≥`text-base`) on mobile. `text-caption` (13px) is acceptable for metadata only.
- Flag: primary content text set to `text-xs` or `text-[12px]` without a larger mobile override.

### 4. Image sizing
- `<img>` tags must have `width` + `height` or use Next.js `<Image>` with `sizes` prop.
- Flag: `<img>` without dimensions, `<Image>` without `sizes`.

### 5. Grid/Flex layout
- Multi-column grids must collapse on mobile: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`.
- Flag: `grid-cols-3` without a mobile-first fallback.

### 6. Modal / drawer dimensions
- Modals must not exceed `max-w-[95vw]` on mobile and must have internal scroll if tall: `max-h-[90vh] overflow-y-auto`.
- Flag: modals with fixed pixel widths that overflow on mobile.

### 7. Padding/margin on mobile
- Pages should have at minimum `px-4` on mobile. Large desktop padding (`px-12`, `px-16`) must have a mobile override.
- Flag: `px-10 py-8` without a smaller mobile-first value.

### 8. Kanban board (applications page)
- Columns must be horizontally scrollable on mobile: `flex overflow-x-auto gap-4`.
- Cards inside columns must not be too narrow to read.

## Output format

For each issue:

```
FILE: client/src/app/(dashboard)/jobs/page.tsx
LINE: 87
BREAKPOINT: mobile (375px)
ISSUE: Touch target too small — icon button is w-8 h-8 (32px) with no padding
FIX:  Add `p-2` to give it a 48px effective touch area, or replace with `w-11 h-11`
```

After all issues, print:
- **Total issues:** N
- **Critical (overflow / unreadable text):** N
- **Warnings (touch targets / images):** N
- **Clean files:** list them

Then suggest the **three highest-priority fixes** to apply first.
