---
phase: 10-duotone-app-redesign
plan: 04
subsystem: ui
status: complete
tags: [duotone, header, nav, status-indicator, page-title-block, smoke, responsive]

requires:
  - phase: 10-duotone-app-redesign
    provides: "10-01 tokens, .disc-glyph, cn from @/lib/utils, global :focus-visible outline"
provides:
  - "Duotone AppHeader: disc glyph, solid bordered bar, sticky 64px from sm, wraps below (D-24)"
  - "Uppercase extra-bold NavLink with a 4px square pink active bar"
  - "StatusIndicator with a pink CircleX failed suffix and 44px target"
  - "Page title block (48x6 pink bar, 32px h1, 62ch intro) on /upload and /settings, live and demo twins"
  - "Loading skeletons with the same bar and the real page heights"
  - "demo:smoke 320px overflow harness over PHONE_ROUTES (landing + demo/upload/)"
affects: [10-07, 10-11]

requirements-completed: [D-02, D-03, D-04, D-15, D-20, D-24]

actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: 8597304164a8348573bcbd8e12e386ec692a258a
plan_head_after: b81816e90fc95f8675688edfb1c825041be23c56
commits: 2

key-files:
  modified:
    - src/components/app-header.tsx
    - src/components/nav-link.tsx
    - src/components/status-indicator.tsx
    - src/components/app-header.test.ts
    - scripts/demo/smoke.ts
    - src/app/upload/page.tsx
    - src/app/upload/page.demo.tsx
    - src/app/upload/loading.tsx
    - src/app/settings/page.tsx
    - src/app/settings/page.demo.tsx
    - src/app/settings/loading.tsx
    - src/app/spines/loading.tsx

key-decisions:
  - "Smoke harness selects its page by a decimal index into PHONE_ROUTES only; any other value answers 404 (T-10-05)"
  - "Harness waits 2s virtual time after iframe load before measuring, so hydrated demo pages are measured"

duration: 12 min
completed: 2026-12-05
---

# Phase 10 Plan 04: App Shell and Page Title Blocks Summary

Duotone header (disc glyph, uppercase nav, pink 4px active bar, wraps below 640px), restyled status indicator, page title blocks on /upload and /settings, and a smoke harness that checks landing and demo upload for horizontal overflow at 320px.

## Accomplishments

- Header is a solid `bg-background` bar with a 1px `border-border` bottom edge, no blur. Below 640px it wraps and scrolls with the page; from 640px it is the sticky 64px row. The 24px `.disc-glyph` leads; the text shows from `lg`.
- NavLink: 12px (14px from sm), extra-bold, uppercase, 0.06em tracking; active is white with a square 4px pink bar; inactive is foreground turning pink on hover. No outline or ring overrides (global focus outline applies).
- StatusIndicator: 44px trigger, foreground text, failed suffix is `text-destructive` with a leading `CircleX` (size-3); still not a live region.
- /upload and /settings (live and demo twins): title block with the 6px pink bar, 32px extra-bold white h1, 62ch intro; wordmark, `MdPrefix` and gradient text removed. Settings card titles use the primitive's size.
- Loading skeletons carry the same bar; spines placeholders are `h-8` toggles and an `h-16` filter bar.
- `demo:smoke` prints `[smoke] landing at 320px OK` and `[smoke] demo/upload/ at 320px OK` (scrollWidth 305 = clientWidth 305 for both) and would fail with the widest offending element named.

## Task Commits

1. Task 1: 4e19129 (header trio, rewritten header test, smoke harness)
2. Task 2: b81816e (page title blocks and skeletons)

## Verification

- `app-header.test.ts`: 12/12 pass (red first: 11 failed before the rewrite).
- `pnpm typecheck`, scoped biome: clean.
- `demo:build` and `demo:smoke` (env-unset): PASS, both 320px lines present, PASS line unchanged.
- Full vitest: only `terminal-touches.test.ts` and `markdown-touches.test.ts` fail (known-red until plan 11).

## Deviations from Plan

**1. [Rule 3 - Plan inconsistency] Last spacing-scale acceptance grep prints 1, not 0**
- **Found during:** Task 2 gates
- **Issue:** The criterion excludes `size-3` and `min-h-11` from the forbidden off-scale values but not `min-w-11`, which the plan's own action prescribes for the status trigger (44px square target).
- **Fix:** Kept `min-w-11` as specified; the single hit is that class. Every other value in the grep is on the scale.
- **Files:** src/components/status-indicator.tsx

**2. [Rule 3 - Blocking] `cn` import path**
- The plan said `cn` from `@/lib/utils`; `nav-link.tsx` and `status-indicator.tsx` imported it from `cn` directly, so both were switched (also satisfies the "from 'cn'" criterion).

**Total deviations:** 2 (both plan-consistency, no behavior change).

## Known Stubs

None.

## Threat Flags

None. T-10-05 mitigated (index-only route parameter, iframe src from the constant, reserved ports 3000/3001 still refused); T-10-06 mitigated (failed state is pink + CircleX + text).

## Next

Ready for plan 05. Plan 07 reuses the page title block on /spines and sets the photo-section offset to `top-0 sm:top-16`; plan 11 appends `demo/spines/` and `demo/settings/` to `PHONE_ROUTES`.

## Self-Check: PASSED

- All 12 modified files exist; commits 4e19129 and b81816e are ancestors of HEAD.
