---
phase: 08-straighten-tilted-spine-crops
plan: 01
subsystem: images
status: complete
tags: [sharp, tilt, deskew, crop, projection-profile]

requires:
  - phase: 02
    provides: cropSpine, padBox, scaleBox, normalizeBox, ORIENTATION_ANGLE, cropDetections
provides:
  - estimateTilt / trustedTilt (pure projection-profile tilt estimator, calibrated confidence rule)
  - sourceBox, straightCut (band model + edge fit), estimateRegionTilt, cropStraight, cutSpine
  - cropDetections cuts every spine through cutSpine
  - LAYOUTS.tiltedShelf and optional per-spine tilt in synthetic-shelf.mjs
affects: [08-02 demo re-cut, scripts/demo/build-assets.demo.ts]

actuals:
  tokens: 10500
  tasks: 3
  commits: 3
plan_head_before: d4550b5ff288d5c1c2fa77da252543dcf9baab25
plan_head_after: 9c5812463c67c9cef50ac11fdb8fba95c589ce7b

tech-stack:
  added: []
  patterns:
    - "One sharp rotate per pipeline: tilt and orientation turn combined into one angle"
    - "Straighten only on a trusted estimate; every other path is today's byte-identical cut"

key-files:
  created:
    - src/server/images/tilt.ts
    - src/server/images/tilt.test.ts
    - test/helpers/bar-scene.ts
  modified:
    - src/server/images/crop.ts
    - src/server/images/crop.test.ts
    - src/server/jobs/handlers/scan-photo.ts
    - src/server/jobs/handlers/scan-photo.test.ts
    - test/fixtures/vision/synthetic-shelf.mjs

key-decisions:
  - "Band model for straightened thickness (S*cos|tilt|); the rotated-rectangle inversion is rejected in a doc comment"
  - "Tilt is not stored on the spine row and not logged (no reader needs it; avoids a migration)"

requirements-completed: [BACKLOG-999.1]

coverage:
  - id: D1
    description: "A tilted shelf scanned end to end stores level, left-to-right crops with background margins at both ends"
    requirement: BACKLOG-999.1
    verification:
      - kind: integration
        ref: "src/server/jobs/handlers/scan-photo.test.ts#runScanPhoto on a tilted shelf"
        status: pass
  - id: D2
    description: "No clear angle, tiny or over-range tilts, and axis-aligned spines keep today's exact cut"
    requirement: BACKLOG-999.1
    verification:
      - kind: unit
        ref: "src/server/images/tilt.test.ts"
        status: pass
      - kind: integration
        ref: "src/server/images/crop.test.ts#cuts every axis-aligned tracer spine byte-identically to today"
        status: pass
  - id: D3
    description: "Edge spines straightened when an unpadded cut fits; no fill; real photo keeps at least 80% thickness"
    requirement: BACKLOG-999.1
    verification:
      - kind: integration
        ref: "src/server/images/crop.test.ts#straightCut, cutSpine, recorded spike boxes"
        status: pass

duration: 6min
completed: 2026-10-29
---

# Phase 8 Plan 01: Straighten tilted spine crops Summary

**Tilted spines are now cut level: a local projection-profile estimate on Sobel gradient energy, a band-model cut and one combined sharp rotate, all behind `cutSpine`, with today's byte-identical cut as the fallback.**

## Performance

- Duration: about 6 min (2026-10-29T23:09Z to 23:15Z)
- Tasks: 3 of 3
- Files: 8 (3 created, 5 modified)

## Accomplishments

- `tilt.ts` (pure, no sharp): `estimateTilt` (coarse 1 degree over -25..25, fine 0.1 clamped to the range) and `trustedTilt` (finite, not at the edge, at least 1 degree, drop at least 0.12, rival at most 0.9).
- `crop.ts`: `sourceBox`, `straightCut` (band model, 2 px margin, edge fit), `estimateRegionTilt` (512 px greyscale downscale), `cropStraight` (two pipelines, one rotate) and `cutSpine`. Existing exports unchanged.
- `cropDetections` calls `cutSpine(source, box, vision, read.text_orientation)`. Still one vision call, `CROP_SOURCE` still picks the source.
- Fixture: optional `tilt` and `LAYOUTS.tiltedShelf`. The four existing layouts hash identically.

## Task Commits

1. Task 1 (tracer): straighten tilted spine crops in the scan job: `4d7f36f`
2. Task 2: trust a tilt only when the angle is clear: `01fd8a9`
3. Task 3: edge fit and crop geometry tests: `9c58124`

## Deviations from Plan

**1. [Rule 3 - Blocking] Shared test helper `test/helpers/bar-scene.ts`**
- Found during: Task 2
- Issue: Task 3's no-fill test reuses Task 2's single-bar scene, and importing one test file from another would register its tests twice.
- Fix: put the scene in a small helper both test files import.
- Commit: `01fd8a9`

**2. [Style] `cropDetections` builds `const vision = { w: visionW, h: visionH }` before the loop**
- Why: so Biome keeps the call `cutSpine(source, box, vision, ...)` on one line, which the acceptance grep `cutSpine(source, box` needs. The behaviour is the same.

## Verification

- `npx vitest run`: 131 files, 2529 tests, all pass, none flaky this run.
- `npx tsc --noEmit` and `npx biome check src`: clean.
- The real-photo test ran (not skipped): every crop is wider than tall, at least 10 were straightened with |tilt| at most 5, and each straightened crop kept at least 80% of today's height.
- Fixture hash check printed "synthetic shelves unchanged". No diff under src/server/db, src/components, src/server/vision or src/lib/vision-contract.ts.
- Tracer gate (auto mode): Task 1's `<verify>` re-ran green before expansion.

## Known Stubs

None.

## Next Phase Readiness

Plan 08-02 can call the same `cutSpine` from `scripts/demo/build-assets.demo.ts` for the demo re-cut.

## Self-Check: PASSED
