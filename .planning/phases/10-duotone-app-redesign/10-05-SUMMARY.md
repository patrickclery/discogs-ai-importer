---
phase: 10-duotone-app-redesign
plan: 05
subsystem: ui
tags: [tailwind-v4, duotone, dropzone, upload, badge]

requires:
  - phase: 10-duotone-app-redesign
    provides: "10-01 tile-accent/tile-violet and global focus outline; 10-02 Button lg + secondary and destructive Badge; 10-04 upload page chrome and 320px demo/upload smoke"
provides:
  - "Dropzone with dashed --input edge, 8px radius, pink accept tile and violet reject tile"
  - "Flat upload queue (no markdown prefix) with muted centred empty line"
  - "Failed photo badge is solid pink (Badge destructive) with CircleX and its word"
affects: [10-11]

actuals:
  tokens: 4000
  tasks: 2
  commits: 2
plan_head_before: 03f6375506c80a3bb8f38254c8c05231bd2c3af7
plan_head_after: 10292eaa1bdfe8d7b8d7cf7bf7a680d353b17540
commits: 2

tech-stack:
  added: []
  patterns:
    - "Drag states are composed by cn() from .tile-accent / .tile-violet so token remaps (--input, --primary) restyle the edge and button with no extra classes"

key-files:
  created: []
  modified:
    - src/components/dropzone.tsx
    - src/components/upload-tip.tsx
    - src/components/photo-status-list.tsx
    - src/components/photo-status-row.tsx
    - src/components/photo-status-badge.tsx
    - src/components/density-badge.tsx
    - src/components/rescan-button.tsx

key-decisions:
  - "cn imported from @/lib/utils in dropzone and photo-status-badge (was the 'cn' package)"
  - "Tile classes written as separate `accept && 'tile-accent'` / `reject && 'tile-violet'` entries so both are greppable and the idle branch is `!accept && !reject && 'bg-card'`"

patterns-established:
  - "Failure shown by solid fill plus icon plus word; every other state is an outline badge"

requirements-completed: [D-05, D-06, D-13, D-14, D-19, D-20, D-23, D-25]

coverage:
  - id: D1
    description: "Dropzone accept/reject tiles, white-outline secondary Choose photos on violet, lg button"
    requirement: "D-06, D-13, D-23, D-25"
    verification:
      - kind: other
        ref: "grep acceptance (tile-accent|tile-violet >=2, rounded-2xl, secondary); corepack pnpm typecheck; biome check"
        status: pass
    human_judgment: true
    rationale: "Rendered look of the drag tiles is not screenshot-checked"
  - id: D2
    description: "Upload page does not scroll sideways at 320px with the dropzone button inside"
    requirement: "D-25"
    verification:
      - kind: e2e
        ref: "corepack pnpm demo:smoke ('[smoke] demo/upload/ at 320px OK')"
        status: pass
    human_judgment: false
  - id: D3
    description: "Failure badge is solid pink with CircleX and word; thumbnails untouched; flat rows and muted empty line"
    requirement: "D-05, D-14, D-19, D-20"
    verification:
      - kind: unit
        ref: "plan acceptance greps (banned tokens, off-scale spacing, no img filter classes) and src/components/rescan-button.test.ts"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-05
status: complete
---

# Phase 10 Plan 05: Upload surfaces Summary

**The /upload dropzone is now a dashed card that turns into a solid pink tile on accept and a solid violet tile (white-outline button) on reject, and the queue is a flat list with a solid pink failure badge, true-colour thumbnails and the global focus outline.**

## Performance

- **Duration:** 8 min
- **Tasks:** 2
- **Files modified:** 7 (upload-view.tsx reviewed, no change needed)

## Accomplishments

- Dropzone: `rounded-2xl border-2 border-dashed border-input`, `tile-accent` / `tile-violet` / `bg-card` states, 48px icon well, `text-heading font-extrabold` heading, size `lg` button that switches to `secondary` on reject; focus ring and outline removal dropped.
- Upload tip: yellow `Info` icon replaces the light bulb.
- Photos list: header `text-heading font-extrabold` with no markdown prefix, mono count, `divide-border` rows at `py-4`, centred muted empty line.
- Rows: filename `font-extrabold` truncated with title; thumbnail untouched.
- PhotoStatusBadge: `destructive` variant for failed tone with currentColor CircleX and label; other states outline.
- Density badge trigger `rounded-sm`, re-scan tooltip span without ring, compact icon `max-sm:size-10`.

## Task Commits

1. **Task 1: Dropzone tiles, upload tip, upload view** - `c0a02ee` (feat)
2. **Task 2: Queue list, rows, badge, density badge, re-scan** - `10292ea` (feat)

## Verification

- `rescan-button.test.ts` 3 passed; typecheck clean; biome clean on the eight files.
- All Task 2 acceptance greps return 0 (banned markdown tokens, weights, text sizes, focus tokens, `from 'cn'`, off-scale spacing, img filters).
- `demo:build` PASS (verify-export 386 files, verify-site 9 files); `demo:smoke` PASS, `[smoke] demo/upload/ at 320px OK`.
- Full `pnpm test`: 14 failures, all in the known-red `terminal-touches.test.ts` and `markdown-touches.test.ts` (plan 11). Nothing else red.

## Deviations from Plan

None - plan executed exactly as written. Plan-ledger note: the commit ledger file was written after the first commit from the pre-commit HEAD (`03f6375`), so `commits: 2` is the measured count.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-10-18 mitigated (solid fill + CircleX + word); T-10-19 mitigated (no filter, blend or opacity class on any img); T-10-SC accepted.

## Next Phase Readiness

Upload surfaces are final. Plan 11 should retire the terminal/markdown touch tests.

## Self-Check: PASSED

Seven modified files exist; commits `c0a02ee` and `10292ea` are ancestors of HEAD.
