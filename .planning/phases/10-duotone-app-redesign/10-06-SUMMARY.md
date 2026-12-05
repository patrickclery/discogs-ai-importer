---
phase: 10-duotone-app-redesign
plan: 06
subsystem: ui
tags: [tailwind-v4, duotone, spine-cards, crop-well, tests]

requires:
  - phase: 10-duotone-app-redesign
    provides: "10-02 Badge/Input/Checkbox/Button sizes; 10-03 flat Card with featured pink bar"
provides:
  - "Spine cards: orphan card marked by a 6px violet left bar (replaces the warning outline)"
  - "Compact subgrid rows on the 4px scale (h-10 select, h-6 label, font-extrabold label)"
  - "Crop well with the 2px --input edge; crops never filtered, dimmed or blended"
  - "Spine field, selection and action menu on the duotone scale with global focus outline"
affects: [10-11]

actuals:
  tokens: 6000
  tasks: 2
  commits: 2
plan_head_before: 7c6d861ebcb5d4fcc33912d54d12a123cbb08d8b
plan_head_after: b32325b2e426bff7ef6fefac7a5defb7ae7b3ae3
commits: 2

tech-stack:
  added: []
  patterns:
    - "Orphan bar: cn('... ', orphaned && 'rounded-l-none border-l-[6px] border-violet') beats the featured border-primary via tailwind-merge"
    - "Crop unfiltered guard: test bans filter, opacity and blend tokens on the crop img and well"

key-files:
  created: []
  modified:
    - src/components/spine-card.tsx
    - src/components/compact-spine-card.tsx
    - src/components/spine-crop.tsx
    - src/components/spine-field.tsx
    - src/components/spine-selection.tsx
    - src/components/spine-action-menu.tsx
    - src/components/compact-spine-card.test.ts

key-decisions:
  - "Compact card keeps rounded-xl (D-19: radius via theme token, no sweep; existing test asserts it); SpineCard drops it as the plan specifies"
  - "Disc3 and the Sparkles latest-read icon go to size-3 (12px glyph exception); icons keep text-warning (violet, allowed)"
  - "expanded-cards.tsx, worst-field-badge.tsx, not-on-discogs-line.tsx reviewed, no class changes needed"

patterns-established:
  - "Focus: no outline-none or ring utilities on card internals; the global 3px outline shows"

requirements-completed: [D-05, D-06, D-10, D-14, D-19, D-20, D-23]

coverage:
  - id: D1
    description: "Orphaned spine cards (compact, expanded and Detailed) carry the violet 6px left bar and a plain muted explanation instead of the warning outline"
    requirement: "D-05, D-10"
    verification:
      - kind: unit
        ref: "src/components/compact-spine-card.test.ts#an orphaned compact card carries the violet left bar (Phase 10, D-10)"
        status: pass
      - kind: unit
        ref: "src/components/compact-spine-card.test.ts#an expanded orphaned card shows the violet bar over the pink one"
        status: pass
      - kind: unit
        ref: "src/components/compact-spine-card.test.ts#an orphaned card carries the violet left bar and a plain muted explanation (Phase 10)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Compact card subgrid rows sit on the 4px scale"
    requirement: "D-20"
    verification:
      - kind: unit
        ref: "src/components/compact-spine-card.test.ts#compact rows sit on the 4px scale (h-10 select, h-6 label)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Spine crops stay true colour in the bordered muted well; the unavailable state shares the well"
    requirement: "D-14, D-23"
    verification:
      - kind: unit
        ref: "src/components/compact-spine-card.test.ts#a crop image is never filtered or dimmed (D-14)"
        status: pass
      - kind: unit
        ref: "src/components/compact-spine-card.test.ts#the Crop unavailable well shares the crop well edge (D-23)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Field, selection and action menu follow the inventory (focus outline, 4px textarea limits, size-10 pending placeholder)"
    requirement: "D-06, D-19, D-20"
    verification:
      - kind: other
        ref: "plan acceptance greps (outline-none/ring, off-scale spacing, font weights) all 0; pnpm typecheck; biome check"
        status: pass
    human_judgment: true
    rationale: "Visual fit of the low-confidence field, link underline and keyboard focus is a judgment call; no screenshot test covers it"

duration: 2min
completed: 2026-12-05
status: complete
---

# Phase 10 Plan 06: Spine cards Summary

**Spine cards on the duotone surface: violet 6px orphan bar, h-10/h-6 compact rows, bordered true-colour crop wells, and field/selection/menu internals relying on the global focus outline**

## Performance

- **Duration:** 2 min
- **Started:** 2026-12-05T06:12:54Z
- **Completed:** 2026-12-05T06:14:15Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Orphaned cards swap `border-warning/60` for `rounded-l-none border-l-[6px] border-violet`; on an expanded orphan the violet bar wins over the pink featured bar
- Compact select row h-10, label row h-6 with font-extrabold; subgrid, row hooks and the Imported badge unchanged
- Crop well gets `border-2 border-input`; the unavailable well shares it, so a missing crop occupies the same box; no filter/opacity/blend anywhere on a crop
- Field label `text-sm font-extrabold` on an h-6 row, 4px textarea limits, white pink-underlined inline link, 12px glyphs, size-10 pending menu placeholder

## Task Commits

1. **Task 1: Spine cards and the crop well** - `f872498` (feat)
2. **Task 2: Spine field, selection, action menu** - `b32325b` (feat)

**Plan metadata:** committed with this SUMMARY (docs)

## Files Created/Modified
- `src/components/spine-card.tsx` - orphan violet bar, plain muted explanation
- `src/components/compact-spine-card.tsx` - orphan bar, h-10/h-6 rows, extrabold label, size-3 Disc3
- `src/components/spine-crop.tsx` - bordered well, outline/ring classes removed
- `src/components/spine-field.tsx` - label, low-confidence border, link, textarea limits, icon sizes
- `src/components/spine-selection.tsx` - hit area without ring/outline removal
- `src/components/spine-action-menu.tsx` - size-10 pending placeholder
- `src/components/compact-spine-card.test.ts` - rewritten orphan assertions; new row-scale, crop-unfiltered and unavailable-well tests

## Decisions Made
- Compact card keeps `rounded-xl` (radius is remapped by the theme, D-19; the existing token test asserts it). SpineCard drops the caller radius as the plan says.
- The plan referenced a TriangleAlert at spine-field line 363; the element there is the Sparkles latest-read icon (keeps `mt-px shrink-0 text-warning`, now size-3). The low-confidence TriangleAlert in the tooltip trigger stays size-4 (on scale).
- expanded-cards.tsx, worst-field-badge.tsx and not-on-discogs-line.tsx needed no changes (class review only).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

Full `pnpm test`: 14 failures, all in the known-red src/components/terminal-touches.test.ts and src/components/markdown-touches.test.ts (plan 11). Nothing else failed.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
Spine card surfaces done. Plan 11's repo-wide guard can rely on the crop-unfiltered test already in place.

## Self-Check: PASSED

- Files present; commits f872498 and b32325b are ancestors of HEAD
- All Task 1 and Task 2 acceptance greps pass; vitest (compact-spine-card, spine-action-menu), typecheck and biome pass

---
*Phase: 10-duotone-app-redesign*
*Completed: 2026-12-05*
