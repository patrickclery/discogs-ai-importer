---
phase: 10-duotone-app-redesign
plan: 08
subsystem: ui
status: complete
tags: [duotone, discogs, candidates, badges, prose-links, copy]

requires:
  - phase: 10-duotone-app-redesign
    provides: "10-02 Badge destructive and Button link variants, 10-03 Alert note and Tooltip"
provides:
  - "Search failed and Import failed as solid pink destructive badges with CircleX and the word"
  - "Candidate-list D-21 labels: Reload matches, Show all {n} matches, Show fewer matches (link-variant trigger)"
  - "Candidate rows with size-12 cover well, extra-bold clamped titles, py-4 rhythm"
  - "Confirmed match panel as a bg-muted well"
  - "Prose link style on every inline Discogs/Settings link (white, pink underline)"
  - "Bulk status line as a 4px outline-badge look (no pills)"
affects: [10-11]

requirements-completed: [D-05, D-09, D-14, D-20, D-21]

actuals:
  tokens: 4500
  tasks: 2
  commits: 2
plan_head_before: 5ac6d64f06fc17b24974becf9fc711acedd73524
plan_head_after: 2f8a23aece9e62be0f423b1a63fe52a83e031336
commits: 2

key-files:
  modified:
    - src/components/candidate-list.tsx
    - src/components/candidate-row.tsx
    - src/components/top-match-row.tsx
    - src/components/discogs-matches.tsx
    - src/components/search-state-badge.tsx
    - src/components/confirmed-match.tsx
    - src/components/add-to-collection-button.tsx
    - src/components/import-state-badge.tsx
    - src/components/bulk-status-line.tsx
    - src/components/discogs-not-connected-alert.tsx

key-decisions:
  - "country-badge, already-in-collection and discogs-connect-notice needed no change on class review (outline badge / text-warning / 12px muted already conform)"
  - "Cover img width/height attributes stay 64 (intrinsic hint of the cached thumb); only the rendered size became size-12"
  - "Failure lines in confirmed-match and bulk-status-line keep text-destructive (pink text with CircleX), per plan"

duration: 6 min
completed: 2026-12-05
---

# Phase 10 Plan 08: Discogs Match and Import Surfaces Summary

**Match, candidate and import surfaces restyled: solid pink Search/Import failed badges, link-style Reload/Show all/Show fewer matches controls, bg-muted confirmed-match well, and white pink-underlined prose links with href/target/rel untouched.**

## Performance

- **Duration:** 6 min
- **Completed:** 2026-12-05T06:18Z
- **Tasks:** 2
- **Files modified:** 10 (3 reviewed, unchanged)

## Accomplishments
- Failed search and failed import read as failure without colour alone: solid destructive badge, CircleX, and the word.
- Candidate list labels renamed per D-21; the Show all trigger is the `link` button variant.
- Candidate rows: size-12 cover/placeholder well, extra-bold titles with unchanged line clamps, py-4 rows; top-match title text-xs extra-bold with pinned clamp tokens unchanged.
- Confirmed panel is a `rounded-md bg-muted p-4` well; bulk status line drops `rounded-full` for `rounded-sm border-input`.
- All browser outline removal / ring utilities, `font-medium`, `hover:text-primary-hover` and off-scale spacing removed from the 13 files.

## Task Commits

1. **Task 1: matches, candidate rows, search badge, D-21 labels** - `7267e07` (feat)
2. **Task 2: confirmed match, import controls, bulk line, notices** - `2f8a23a` (feat)

## Files Created/Modified
See key-files; all under `src/components/`.

## Decisions Made
See key-decisions.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None. Verification: discogs-matches.test.ts, src/lib (bulk-copy pins retry prose) and compact-spine-card.test.ts (extra sanity check) green (556 tests); `pnpm typecheck` clean; biome clean on the 13 files; all acceptance greps at expected values.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
Ready for plan 09/10/11. Plan 11's phase gate covers the full suite.

---
*Phase: 10-duotone-app-redesign*
*Completed: 2026-12-05*

## Self-Check: PASSED
