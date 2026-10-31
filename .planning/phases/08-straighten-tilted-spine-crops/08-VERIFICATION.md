---
phase: 08-straighten-tilted-spine-crops
verified: 2026-10-31T07:39:22Z
status: human_needed
score: 12/12 must-haves verified
covered_files:
  - ".planning/phases/08-straighten-tilted-spine-crops/08-01-PLAN.md"
  - ".planning/phases/08-straighten-tilted-spine-crops/08-01-SUMMARY.md"
  - ".planning/phases/08-straighten-tilted-spine-crops/08-02-PLAN.md"
  - ".planning/phases/08-straighten-tilted-spine-crops/08-02-SUMMARY.md"
  - "demo/fixtures/shelf.json"
  - "scripts/demo/build-assets.demo.ts"
  - "scripts/spike/tilt-report.spike.ts"
  - "src/server/images/crop.ts"
  - "src/server/images/normalize.ts"
  - "src/server/images/tilt.test.ts"
  - "src/server/images/tilt.ts"
  - "src/server/jobs/handlers/scan-photo.test.ts"
  - "src/server/jobs/handlers/scan-photo.ts"
  - "test/fixtures/vision/synthetic-shelf.mjs"
  - "test/helpers/bar-scene.ts"
covered_digest: "v3:sha256:77f0004fc0a7a8bd50bd9fd05a3515f99f5ab888c9d10b7f3b4efb01a1f50b0c"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Open fixtures/spike/out/tilt-report/ and look at the before (left) and after (right) pictures for each photo, especially cd-spines.png, img-3559.png and img-3561.png. Then open the rebuilt demo, or upload a shelf photo where some spines lean at http://127.0.0.1:3001, and look at the spine pictures."
    expected: "Spines that leaned now have their writing running straight across. No black triangles at the corners. No strip of the next case shows at the picture's corners. Upside-down and sideways spines still read left to right. Spines that were already straight look the same as before."
    why_human: "Whether the text looks level and the corners look clean on real photos is a visual judgement. The automated checks prove this only on synthetic shelves and by numeric guards (tilt range, thickness ratio) on the real reads. Where Claude's box itself covers part of a neighbour (img-3559 at -24.4 degrees, and some long-side slices seen in img-3560), the owner decides whether the result is acceptable."
---

# Phase 8: Straighten tilted spine crops Verification Report

**Phase Goal:** A tilted spine's crop is rotated so its text runs perfectly horizontal and neighbouring spines no longer bleed into it
**Verified:** 2026-10-31T07:39:22Z
**Status:** human_needed
**Re-verification:** No (initial verification)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A tilted spine (1 to 25 degrees) in a new scan or re-scan gets a level crop: the case's top and bottom edges sit within 2 px at 15% and 85% of the width | ✓ VERIFIED | `scan-photo.ts:180` calls `cutSpine`. The test `runScanPhoto on a tilted shelf` runs the real scan job on the 6-spine tiltedShelf (+6 and -8 degrees), checks `edgeRows` at 15%/85% within 2 px, and passed in the full suite run |
| 2 | A straightened crop covers only the spine's own width (at least 4 background rows at both ends, no neighbour slice at the corners) | ✓ VERIFIED | Same e2e test: `top`/`bottom` at least 4 at both columns, and `nonBackgroundBorder` must be 0 (the whole border is #262626 ±16, so a neighbour bar or black fill would fail it) |
| 3 | No fill colour ever shows in a straightened crop | ✓ VERIFIED | `cropStraight` takes a `fill` parameter. The crop tests cut each spine twice, with magenta and green fill, and require byte-identical output. There is also a control test proving the check fires when a cut reaches the corners. Passed |
| 4 | Upside-down and sideways tilted spines still read left to right | ✓ VERIFIED | One combined rotate `(((quarter - tilt) % 360) + 360) % 360` (`crop.ts`, `.rotate(cut.angle` count 1). The e2e and crop tests check width > height and that the red marker sits in the left third for all four orientations |
| 5 | Tilts under 1 degree, over 25 degrees, and regions with no clear angle are cut exactly as today (byte-identical) | ✓ VERIFIED | `trustedTilt` gates on finite values, atEdge, ≥1, drop ≥0.12 and rival ≤0.9. tilt.test covers the rule table, noise, blank, 30/-35 degrees and axis-aligned shelves. The crop test `cuts every axis-aligned tracer spine byte-identically to today` passed |
| 6 | Band model: thickness S·cos\|θ\|. The inversion is rejected, and the real photo keeps at least 80% of today's crop height | ✓ VERIFIED | `straightCut` uses `t = S * c`, and the doc comment rejects the inversion. The real-photo test `straightened crops of the recorded boxes on the real photo ... keep full thickness` ran (8.3 s, not skipped). Tilt report min ratio across 10 photos: 0.929 |
| 7 | Still one vision call, no prompt/schema/DB/UI change, and CROP_SOURCE still picks the source | ✓ VERIFIED | The e2e test checks `calls()` is 1. `git diff d4550b5 HEAD -- src/server/db src/components src/server/vision src/lib/vision-contract.ts drizzle` is empty. `cropSourceFor` moved to normalize.ts unchanged and is shared by all 3 callers |
| 8 | The demo's crops are re-cut with the same cutSpine | ✓ VERIFIED | `build-assets.demo.ts:116` calls `cutSpine(source, box, vision, read.text_orientation)`. Re-running the builder gave "61 crops, 36 straightened" and left no diff (reproducible) |
| 9 | Demo crop total is under 1,650,000 bytes and the rebuilt export passes verifyExport | ✓ VERIFIED | 832,328 bytes. `build-demo.ts` printed `[verify-export] PASS: 399 files, rules a-i` (run with the deferred rule-h SECRETS_FILE workaround) |
| 10 | shelf.json dimensions match the re-cut files, and the src/demo tests pass | ✓ VERIFIED | Passed in the full suite run (131 files, 2538 tests, 0 failed) |
| 11 | Vision image and thumbnail of the demo are unchanged | ✓ VERIFIED | `demo/assets/vision.jpg` and `thumb.webp` are absent from `git diff d4550b5 HEAD`, and the rebuild left them clean |
| 12 | Across all ten real reads, every straightened tilt is within 1 to 25 degrees and keeps at least 80% height, and montages are written | ✓ VERIFIED | Ran the tilt report myself: exit 0 and all 10 photos processed. Tilt ranges are within ±24.4 and min ratio is 0.929. 10 montages were regenerated (the dir is cleared each run) and are gitignored |

**Score:** 12/12 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/server/images/tilt.ts` | estimateTilt, trustedTilt, thresholds; no sharp | ✓ VERIFIED | 192 lines, no `from 'sharp'` |
| `src/server/images/crop.ts` | sourceBox, straightCut, estimateRegionTilt, cropStraight, cutSpine | ✓ VERIFIED | All present. padBox refactored through `padAmounts` with identical output |
| `src/server/jobs/handlers/scan-photo.ts` | cropDetections via cutSpine | ✓ VERIFIED | No `cropSpine(` left |
| `test/fixtures/vision/synthetic-shelf.mjs` | tilt + tiltedShelf; old layouts byte-identical | ✓ VERIFIED | Hash check printed "synthetic shelves unchanged" |
| `src/server/images/tilt.test.ts`, `crop.test.ts`, `scan-photo.test.ts` | Contract tests | ✓ VERIFIED | All pass (crop.test: 44/44, none skipped) |
| `scripts/demo/build-assets.demo.ts` | cutSpine + straightened count | ✓ VERIFIED | |
| `demo/assets/crops/` | 61 re-cut crops | ✓ VERIFIED | 61 files. The tool reported "Not a file: path is a directory", which is a false negative |
| `demo/fixtures/shelf.json` | re-cut dimensions | ✓ VERIFIED | |
| `scripts/spike/tilt-report.spike.ts` | Dev report + montages | ✓ VERIFIED | |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| scan-photo.ts | crop.ts | `cutSpine(source, box` | WIRED |
| crop.ts | tilt.ts | `trustedTilt(` around `estimateRegionTilt` | WIRED |
| crop.ts | sharp rotate | `.rotate(cut.angle` (single rotate) | WIRED |
| build-assets.demo.ts | crop.ts | `cutSpine(source, box` | WIRED |
| build-demo.ts | verify-export.ts | CROPS_MAX_BYTES rule f | WIRED (PASS observed) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Full suite | `npx vitest run` | 131 files, 2538 passed | ✓ PASS |
| Real-photo test not skipped | `npx vitest run src/server/images/crop.test.ts --reporter=verbose` | 44 passed, real-photo test ran 8.3 s | ✓ PASS |
| Types / lint | `npx tsc --noEmit`, `npx biome check src scripts/...` | clean | ✓ PASS |
| Synthetic fixtures unchanged | node hash check | "synthetic shelves unchanged" | ✓ PASS |
| Tilt report | `npx vitest run --config vitest.spike.config.ts scripts/spike/tilt-report.spike.ts` | 1 passed, 10 photos | ✓ PASS |
| Demo reproducible | `npx vitest run --config vitest.demo.config.ts scripts/demo/build-assets.demo.ts` | 61 crops, 36 straightened, no diff | ✓ PASS |
| Demo export | `node scripts/demo/build-demo.ts` | `[verify-export] PASS` | ✓ PASS |

### Probe Execution

None declared for this phase (no `scripts/*/tests/probe-*.sh`).

### Requirements Coverage

| Requirement | Source Plan | Status | Evidence |
|-------------|-------------|--------|----------|
| BACKLOG-999.1 | 08-01, 08-02 | ✓ SATISFIED | Truths 1-12. There is no REQUIREMENTS.md, so no orphaned IDs |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (phase files) | - | TBD/FIXME/XXX/TODO/placeholder | none | grep found no matches |
| src/server/images/crop.ts | padBox | Body refactored through `padAmounts` although the plan said to keep existing exports unchanged | ℹ️ Info | Output is identical, and the byte-identical fallback test proves it |

### Human Verification Required

#### 1. Straightened crops look level and clean on real photos

**Test:** Look at the before/after montages in `fixtures/spike/out/tilt-report/` (left = today, right = straightened). Then look at the rebuilt demo or a fresh scan on port 3001.
**Expected:** The text runs level, there are no black corners, no slice of the neighbouring case at the corners, and flipped or sideways spines read left to right.
**Why human:** This is a visual judgement on real photos. My spot-check of the cd-spines and img-3560 montages looked level with no fill. Some crops still include part of a neighbour along the long side where Claude's box itself covers it. img-3559 straightens one multi-case box at -24.4 degrees.

### Gaps Summary

There are no gaps. Every must-have is backed by a passing test or a run I made myself. The only open item is the owner's visual check of the real-photo results.

Note: during verification, `src/server/images/crop.test.ts` got an uncommitted change from another process at 01:36:54 local time (a new "tilted spine between neighbours" test). It is not part of this verification or its fingerprint, and it was not committed here.

---

_Verified: 2026-10-31T07:39:22Z_
_Verifier: Claude (gsd-verifier)_
