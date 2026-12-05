---
phase: 10-duotone-app-redesign
plan: 09
subsystem: ui
tags: [dialogs, copy, focus, tailwind, radix, vitest]

requires:
  - phase: 10-duotone-app-redesign
    provides: "Button variants (plan 02) and Dialog/AlertDialog floating surface (plan 03)"
provides:
  - "Duplicate dialog dismiss 'Keep one copy' with matching body copy"
  - "Bulk import title text-heading font-extrabold, still wrapping long folder names"
  - "Search submit 'Search releases'"
  - "Scroll lists padded p-2 so the 3px focus outline is not clipped"
  - "Dismiss spine trigger with pink-fill/ink-text hover (no pink on violet)"
affects: [10-11]

actuals:
  tokens: 2500
  tasks: 2
  commits: 2
plan_head_before: c092499dbfb1764b63da8b6445b4149263c7244c
plan_head_after: 21b8d8cccc38b2d6c2700493fa338a6bf128b2d4
commits: 2

tech-stack:
  added: []
  patterns:
    - "Scroll boxes holding focusable items get p-2 so the global 3px outline (3px offset) is visible"
    - "Destructive ghost text button overrides hover with hover:bg-primary hover:text-primary-foreground"

key-files:
  created: []
  modified:
    - src/components/duplicate-import-dialog.tsx
    - src/components/bulk-import-dialog.tsx
    - src/components/duplicate-import-dialog.test.ts
    - src/components/bulk-import-dialog.test.ts
    - src/components/discogs-search-dialog.tsx
    - src/components/reattach-dialog.tsx
    - src/components/dismiss-spine-button.tsx

key-decisions:
  - "Dropped the tooltip span ring/outline-none classes on the disabled-reason wrappers so the global focus outline applies (also required by the plan's grep gate)"

requirements-completed: [D-06, D-11, D-14, D-20, D-21]

coverage:
  - id: D1
    description: "Duplicate dialog dismiss reads 'Keep one copy' and the body ends 'keep one copy. Add another copy only if you own two.'"
    requirement: D-21
    verification:
      - kind: unit
        ref: "src/components/duplicate-import-dialog.test.ts#names what the dismiss keeps (Phase 10, D-21)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Bulk import title is text-heading font-extrabold and still wraps"
    requirement: D-11
    verification:
      - kind: unit
        ref: "src/components/bulk-import-dialog.test.ts#lets the title wrap a long folder name"
        status: pass
    human_judgment: false
  - id: D3
    description: "Search submit reads 'Search releases'; search and re-attach lists are padded p-2 so focus is not clipped; Dismiss spine hover is pink fill with ink text"
    requirement: D-06
    verification:
      - kind: other
        ref: "plan-level grep acceptance gates, typecheck, biome"
        status: pass
    human_judgment: true
    rationale: "Visible focus outline inside scroll boxes and hover colours are visual; no test asserts them"

duration: 5min
completed: 2026-12-05
status: complete
---

# Phase 10 Plan 09: Dialogs Summary

**Five /spines dialogs restyled: "Keep one copy" dismiss, "Search releases" submit, extra-bold wrapping bulk title, unclipped focus in scroll lists, and a pink-fill hover on Dismiss spine.**

## Performance

- **Duration:** ~5 min
- **Completed:** 2026-12-05T06:19:29Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Duplicate dialog dismiss and body now name what they keep; test pins label and body ending (RED then GREEN).
- Bulk import title is `text-heading font-extrabold` with wrap utilities intact; existing test updated.
- Search submit renamed; search results list and re-attach list use `p-2`; tooltip span rings removed.
- Dismiss spine trigger uses `text-destructive hover:bg-primary hover:text-primary-foreground`.

## Task Commits

1. **Task 1: Duplicate and bulk import dialogs** - `072cb05` (feat)
2. **Task 2: Search, re-attach, dismiss** - `21b8d8c` (feat)

## Decisions Made
None beyond the plan.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
`src/components` run shows only the known-red `terminal-touches.test.ts` and `markdown-touches.test.ts` (plan 11). Scoped tests, `src/lib`, typecheck and biome are green.

## Known Stubs
None.

## Next Phase Readiness
Ready for plan 10-10 / 10-11.

## Self-Check: PASSED
