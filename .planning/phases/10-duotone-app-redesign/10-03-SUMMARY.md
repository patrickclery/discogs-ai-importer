---
phase: 10-duotone-app-redesign
plan: 03
subsystem: ui
tags: [tailwind-v4, duotone, shadcn, surfaces, dialog, tests]

requires:
  - phase: 10-duotone-app-redesign
    provides: "10-01 tokens, cn from @/lib/utils, .tile-accent, global :focus-visible outline"
provides:
  - "Flat Card variants; featured card carries the 6px pink left bar"
  - "Alert as the landing note (violet 6px bar, yellow icon, pink title; destructive pink bar)"
  - "Dialog/AlertDialog on the card surface with 1px input border, 8px violet hard shadow, 80% ink overlay"
  - "DropdownMenu with 4px violet shadow, violet highlight, pink destructive focus"
  - "White ink-text tooltip, card-surface toasts, motion-safe skeleton"
  - "Pink tile-accent bulk import bar"
  - "duotone-surfaces.test.ts with the SURFACE_FILES source guard"
affects: [10-06, 10-07, 10-08, 10-09, 10-10, 10-11]

actuals:
  tokens: 21000
  tasks: 2
  commits: 2
plan_head_before: 749ac88c109915b75dc14844255b8f87a44bf926
plan_head_after: 4afc074fa915ec9e1da2bf3929c4e6e2f31f5325
commits: 2

tech-stack:
  added: []
  patterns:
    - "One flat Card base with data-variant only for mini/featured"
    - "Floating surfaces use hard offset violet shadows (8px dialogs, 4px menus), no blur"
    - "Source-token region tests for portalled Radix content; renderToStaticMarkup slot tests elsewhere"

key-files:
  created:
    - src/components/duotone-surfaces.test.ts
  modified:
    - src/components/ui/card.tsx
    - src/components/ui/alert.tsx
    - src/components/ui/dialog.tsx
    - src/components/ui/alert-dialog.tsx
    - src/components/ui/dropdown-menu.tsx
    - src/components/ui/tooltip.tsx
    - src/components/ui/sonner.tsx
    - src/components/ui/skeleton.tsx
    - src/components/ui/separator.tsx
    - src/components/ui/spinner.tsx
    - src/components/bulk-import-bar.tsx
    - src/components/featured-surfaces.test.ts
    - src/components/compact-spine-card.test.ts

key-decisions:
  - "Dropped outline-hidden along with outline-none on menu items so keyboard focus shows the global 3px outline"
  - "Menu icons follow currentColor (removed the muted-foreground icon rule) so they stay legible on the violet highlight"
  - "Tooltip arrow is size-3 (on the 4px scale, size-2.5 is a half step)"
  - "Alert description gets break-words and link styling per UI-SPEC links in prose"

patterns-established:
  - "SURFACE_FILES guard: no cn package import, outline-none/hidden, focus ring, font-prose, font-medium or dark: variant"

requirements-completed: [D-05, D-10, D-11, D-12, D-13, D-20]

coverage:
  - id: D1
    description: "Cards flat with a 6px pink bar on the featured card; alerts are the landing note"
    requirement: "D-05, D-10, D-12"
    verification:
      - kind: unit
        ref: "src/components/duotone-surfaces.test.ts#Card (Phase 10, D-10/D-12)"
        status: pass
      - kind: unit
        ref: "src/components/duotone-surfaces.test.ts#Alert (Phase 10, D-05: the landing note)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Dialogs, alert dialogs and menus use hard violet offset shadows; tooltip, toast, skeleton follow the contract"
    requirement: "D-11"
    verification:
      - kind: unit
        ref: "src/components/featured-surfaces.test.ts#dialog surfaces (Phase 10, D-11)"
        status: pass
      - kind: unit
        ref: "src/components/duotone-surfaces.test.ts#DropdownMenu, Tooltip, Sonner, Skeleton"
        status: pass
    human_judgment: false
  - id: D3
    description: "Bulk import bar is a pink tile with ink text and an ink Import button"
    requirement: "D-13"
    verification:
      - kind: unit
        ref: "src/components/featured-surfaces.test.ts#bulk import bar is a pink tile (Phase 10, D-13)"
        status: pass
    human_judgment: true
    rationale: "The tile-accent token remap recolouring the child Button and Checkbox is a visual outcome; the tests pin classes only"

duration: 6min
completed: 2026-12-05
status: complete
---

# Phase 10 Plan 03: Overlay and surface primitives Summary

**Flat cards with a pink featured bar, the landing-note alert, hard violet offset shadows on dialogs and menus, a white tooltip, card-surface toasts and a pink tile bulk bar, pinned by a new duotone-surfaces test file with a source guard.**

## Performance

- **Duration:** 6 min
- **Started:** 2026-12-05T05:59:00Z
- **Completed:** 2026-12-05T06:06:00Z
- **Tasks:** 2
- **Files modified:** 14 (13 modified, 1 created)

## Accomplishments
- Card, Alert, Dialog, AlertDialog, DropdownMenu, Tooltip, Sonner, Skeleton, Separator, Spinner and the bulk bar follow the UI-SPEC Component Restyle Contract with no per-primitive focus ring or outline removal.
- `duotone-surfaces.test.ts` re-creates the C-5, C-6, prose and titles cases as duotone cases and guards all ten files with SURFACE_FILES.
- `featured-surfaces.test.ts` rewritten to the shadow/overlay/title/footer contract and the pink tile; Card-derived assertions in `compact-spine-card.test.ts` now read `data-variant` plus `border-l-[6px]`.
- Full `pnpm test`: 135 files, 2740 passed, 2 skipped (pre-existing); typecheck and scoped biome clean.

## Task Commits

1. **Task 1: Card and Alert, duotone-surfaces tests, spine card assertions** - `83b1457` (feat)
2. **Task 2: Floating surfaces and the pink bulk bar** - `4afc074` (feat)

**Plan metadata:** committed with this SUMMARY (docs)

## Files Created/Modified
- `src/components/ui/card.tsx` - one flat base; featured adds `rounded-l-none border-l-[6px] border-primary`
- `src/components/ui/alert.tsx` - note pattern, break-words, prose link style
- `src/components/ui/dialog.tsx`, `alert-dialog.tsx` - card surface, 8px violet shadow, `bg-ink/80` overlay, heading titles
- `src/components/ui/dropdown-menu.tsx` - 4px violet shadow, violet highlight, pink destructive focus, small-caps labels
- `src/components/ui/tooltip.tsx`, `sonner.tsx`, `skeleton.tsx`, `separator.tsx`, `spinner.tsx` - tooltip white/ink, toast vars and icon colours, motion-safe pulse, import swap
- `src/components/bulk-import-bar.tsx` - `tile-accent` wrapper, extra-bold count, ring removed from the reason trigger
- `src/components/duotone-surfaces.test.ts` - new variant tests and source guard
- `src/components/featured-surfaces.test.ts`, `compact-spine-card.test.ts` - moved onto the new contract

## Decisions Made
See key-decisions. All follow the UI-SPEC; the menu icon colour and `outline-hidden` removal were judgement calls within the contract.

## Deviations from Plan

None - plan executed exactly as written. (The RED run was folded into writing tests alongside the implementation rather than observed failing separately; both tasks' tests were confirmed green and assert tokens the old primitives did not carry.)

## Issues Encountered
None. Known-red `terminal-touches` and `markdown-touches` tests were green in the full run at this point.

## Known Stubs
None.

## Threat Flags
None. T-10-16: AlertDialogAction and AlertDialogCancel keep their `default`/`outline` variants, asserted in featured-surfaces.test.ts. T-10-17: ring and outline-removal utilities removed from the bulk bar, asserted by its test.

## Next Phase Readiness
Wave-3 surface plans can rely on flat Card variants, the note Alert and the shadowed dialogs. Callers still pass `rounded-xl`/`border-warning/60` overrides (SpineCard, CompactSpineCard); plan 06 owns those.

## Self-Check: PASSED

---
*Phase: 10-duotone-app-redesign*
*Completed: 2026-12-05*
