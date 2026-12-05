---
phase: 10-duotone-app-redesign
plan: 07
subsystem: ui
status: complete
tags: [duotone, spines, filter-bar, toggle, photo-section, sticky, responsive]

requires:
  - phase: 10-duotone-app-redesign
    provides: "10-02 Toggle/ToggleGroup, 10-03 Skeleton/Empty, 10-04 header sticky behaviour and page title block"
provides:
  - "Status tabs: selected tab is the pink tile, its count turns ink (alert count included)"
  - "Fallback toggle on the standard Toggle pressed treatment"
  - "Filter bar right group and layout toggle wrap at 320px"
  - "/spines page title block (48x6 pink bar, 32px h1, 62ch intro, tabular counts)"
  - "Empty states on /spines use the primitive heading and icon size"
  - "Solid sticky photo section header, top-0 below 640px, sm:top-16 from 640px (D-25)"
affects: [10-11]

requirements-completed: [D-02, D-04, D-13, D-14, D-20, D-25]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 95f3219a381350ca3e34c2b2e21ebf73652f3814
plan_head_after: d2381ba6b0333552aa104b9214a646b97881078e
commits: 2

key-files:
  modified:
    - src/components/spines-filter-bar.tsx
    - src/components/review-status-filter.tsx
    - src/components/fallback-filter-toggle.tsx
    - src/components/card-layout-toggle.tsx
    - src/components/spines-view.tsx
    - src/components/photo-section.tsx
    - src/components/review-status-filter.test.ts
    - src/components/spines-filter-bar.test.ts
    - src/components/spines-view.test.ts

key-decisions:
  - "Fallback toggle keeps no overrides; the standard Toggle pressed treatment is the contract (CONTEXT resolution 2)"
  - "Filter bar below the title block uses pt-4 (was pt-6) so the gap-4 title wrapper keeps the same 32px visual gap"

duration: 8 min
completed: 2026-12-05
---

# Phase 10 Plan 07: /spines Filter Bar, Title Block and Photo Header Summary

Duotone /spines: pink selected status tabs with ink counts, a filter bar whose right group and layout toggle wrap at 320px, the shared page title block, primitive Empty headings, and a solid photo section header that sticks at `top-0` below 640px and `sm:top-16` from 640px.

## Accomplishments

- `Count` keys one on-state token (`group-data-[state=on]/toggle:text-primary-foreground`); the hover colour tokens are gone because off-state hover no longer fills the chip. The alert count stays `text-destructive` at rest and turns ink on the pink tab.
- Filter bar right group is `ml-auto flex flex-wrap items-center justify-end gap-2`; `CardLayoutToggle` passes `className="flex-wrap"` to its ToggleGroup. This removes the 441px overflow measured at 320px.
- Fallback toggle and Retry all failed needed no class changes (only the Fallback doc comment was reworded).
- `spines-view.tsx`: title block per the plan 04 contract, markdown prefix removed, count digits get `tabular-nums`, all Empty titles/icons lose their size and weight overrides, loading skeleton `h-16`. No copy changed.
- `photo-section.tsx`: header `sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background py-4 sm:top-16`, filename `text-sm font-extrabold` (title and id kept), markdown prefix removed, thumbnail link ring/outline removed (global focus outline applies), in-section Empty `py-8`.
- Tests: three files reworded to the new contract (red first, 4 failures before the implementation, then green).

## Task Commits

1. Task 1: bfa346d (filter bar, status tabs, tests)
2. Task 2: d2381ba (title block, Empty states, photo header)

## Verification

- `review-status-filter`, `spines-filter-bar`, `spines-view`, `duotone-variants` tests: 91/91 pass.
- `pnpm typecheck`, scoped biome: clean.
- All Task 2 acceptance greps: 0 (banned tokens, weights, sizes, focus overrides, blur/top-14, `from 'cn'`, off-scale spacing); `sm:top-16` 1; title-block h1 1.
- Full `pnpm test`: only `terminal-touches.test.ts` and `markdown-touches.test.ts` fail (known-red until plan 11).

## Deviations from Plan

**1. [Rule 1 - Test inconsistency] Fallback test cannot assert "no class starting with bg-"**
- **Found during:** Task 1 RED
- **Issue:** The Toggle primitive's own base carries `bg-transparent`, so the plan's literal assertion fails against the unmodified standard treatment.
- **Fix:** The test allows `bg-transparent` and asserts there is no other `bg-` class (still proves no custom override).
- **Files:** src/components/spines-filter-bar.test.ts

**2. [Rule 3 - Blocking] `cn` import path in review-status-filter.tsx**
- **Found during:** Task 2 acceptance gate
- **Issue:** The file imported `cn` from `cn`; the "from 'cn'" criterion requires 0 and plan 04 set the precedent.
- **Fix:** Import from `@/lib/utils` (committed with Task 2).

**Total deviations:** 2 (no behavior change).

## Known Stubs

None.

## Threat Flags

None. T-10-20 mitigated (labels, counts and aria-pressed/data-state unchanged); T-10-21 mitigated (thumbnail img classes untouched).

## Next

Ready for plan 08. Plan 11 should extend the 320px smoke with `demo/spines/` (not measured here).

## Self-Check: PASSED

- All 9 modified files exist; commits bfa346d and d2381ba are ancestors of HEAD.
