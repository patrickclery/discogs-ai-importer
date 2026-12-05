---
phase: 10-duotone-app-redesign
plan: 12
subsystem: ui
tags: [badge, contrast, duotone, gap-closure, G-10-3]
status: complete

requires:
  - phase: 10-duotone-app-redesign
    provides: "Plans 01-11; outline Badge and BulkStatusLine PILL as border-only chips"
provides:
  - "badgeVariants outline: border-input bg-muted text-foreground (sunken well fill)"
  - "BulkStatusLine PILL (compact note pill) with the same bg-muted fill"
  - "10-UI-SPEC Badge contract, status table and BulkStatusLine row name the fill"
affects: []

actuals:
  tokens: 9000
  tasks: 3
  commits: 3
plan_head_before: d5ea4a96204e67c7964c09bab080134833a123f4
plan_head_after: bf7dccdac83598dd724ed9c42fb5acd02d7c766d
commits: 3

key-files:
  modified:
    - src/components/ui/badge.tsx
    - src/components/bulk-status-line.tsx
    - src/components/duotone-variants.test.ts
    - src/components/compact-spine-card.test.ts
    - .planning/phases/10-duotone-app-redesign/10-UI-SPEC.md

key-decisions:
  - "Fill is bg-muted (#160a3c), the spec's existing well token: no new :root token (globals-css pin of 39 holds), violet TriangleAlert stays 3.60:1 on it"
  - "The failed line (LINE, unclamped) and the Detailed card's lines stay plain unfilled text"
  - "UI-SPEC drops the claim that the Edited secondary badge has a violet border (the code is borderless)"

requirements-completed: [D-05, D-09]

coverage:
  - id: D1
    description: "Outline badges render with the bg-muted fill inside the --input border; it is the only at-rest bg- token"
    verification:
      - kind: test
        ref: "src/components/duotone-variants.test.ts#outline (the status badge) is a quiet --input outline on the sunken bg-muted well (G-10-3)"
        status: pass
      - kind: test
        ref: "src/components/compact-spine-card.test.ts#status pills sit on the sunken well (G-10-3)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Compact note pills (fallback, skipped, finding) carry the fill; the failed line stays plain"
    verification:
      - kind: test
        ref: "src/components/compact-spine-card.test.ts#status pills sit on the sunken well (G-10-3)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Pills read as distinct chips against the card on the real instance"
    human_judgment: true
    rationale: "Visual contrast adequacy needs the owner's look at /spines on :4017"
---

# Phase 10 Plan 12: Status pill fill (G-10-3) Summary

Outline Badge variant and the compact card's note pill now carry the sunken `bg-muted` fill inside their `--input` border, so Imported, Waiting to import, Fallback: US and No Canadian pressing read as chips against the card.

## Accomplishments

- `badge.tsx` outline: `border-input bg-muted text-foreground` (about 30 render sites pick it up).
- `bulk-status-line.tsx` PILL: `border-input bg-muted`; LINE untouched, so the failed line and the Detailed card's lines stay unfilled.
- Tests pin `bg-muted` as the only at-rest `bg-` token on the variant, on every outline badge in a rendered US-fallback card's warnings row, on the Imported badge, on the fallback, skipped and finding pills, and assert the failed line has no fill.
- 10-UI-SPEC: Badge contract (fill, reason, surface limits, ban from `tile-accent`), both "Outline badge" status rows, the BulkStatusLine row; the Edited violet-border contradiction removed.

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | fe6a049 | outline fill + variant and rendered-card tests |
| 2 | 0e00357 | PILL fill + note pill, skipped, finding, failed-line tests |
| 3 | bf7dccd | UI-SPEC updates |

Discrimination proof (Task 1): removing `bg-muted` from the outline string turned three cases red (variant pin, Imported badge, warnings-row badges); restoring it turned them green. Task 2 cases were red (2 failed) before the PILL change.

## Deviations from Plan

None in code. Notes:
- The finding pill's text is "Looking for the ..." (from `findingLine`), not "Finding the pressing" as the plan named it; the test uses the real text.
- `src/server/scan/match.test.ts` (two CPU-heavy cases, 5 s timeout) timed out in full-suite runs under 136 parallel workers. Unrelated to this plan: the file passes alone, and the whole suite passes with `--maxWorkers=4` (136 files, 2814 tests). Not changed.

## Gates

`vitest run --maxWorkers=4`: 2814 passed, 2 skipped. `pnpm typecheck` and `pnpm lint` clean. globals-css pin (39 tokens) and duotone-guards green. Tile files render no Badge.

## Owner visual check (G-10-3 ready for re-verification)

On https://tower.tiger-alligator.ts.net:4017/spines: Imported, Fallback: US and No Canadian pressing show a darker sunken fill inside their border; the violet warning triangle stays clearly visible; failed badges are still solid pink; a photo section's sticky header badge is still outlined by its border; the selected-items bar shows no badge.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Files modified exist; commits fe6a049, 0e00357, bf7dccd are in HEAD history; all task acceptance greps returned expected values.
