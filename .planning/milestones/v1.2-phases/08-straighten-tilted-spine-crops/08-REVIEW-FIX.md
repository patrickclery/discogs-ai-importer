---
phase: 08-straighten-tilted-spine-crops
fixed_at: 2026-10-31T01:40:00Z
review_path: .planning/phases/08-straighten-tilted-spine-crops/08-REVIEW.md
iteration: 1
fix_scope: critical_warning (+ trivial, safe Info items)
findings_in_scope: 4
fixed: 4
skipped: 0
info_fixed: 4
info_skipped: 1
status: all_fixed
---

# Phase 8: Code Review Fix Report

**Fixed at:** 2026-10-31T01:40:00Z
**Source review:** .planning/phases/08-straighten-tilted-spine-crops/08-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope (Critical + Warning): 4
- Fixed: 4 (WR-01 to WR-04)
- Info: 4 fixed (IN-02 to IN-05), 1 skipped (IN-01)
- Demo re-cut and rebuilt: yes (commit 4d19ebd)

**Where verification ran:** in the main checkout (`workflow.use_worktrees: false`, so there was no worktree). After the last commit: `npx vitest run` gave 131 files and 2538 tests passed, `npx tsc --noEmit` was clean and `npx biome check src` was clean. The tilt report (`npx vitest run --config vitest.spike.config.ts scripts/spike/tilt-report.spike.ts`) passed with no findings.

## Fixed Issues

### WR-01: The 512 px long-edge downscale collapses the across axis

**Files modified:** `src/server/images/crop.ts`, `src/server/images/crop.test.ts`, `test/helpers/bar-scene.ts`
**Commit:** 0bc7b74
**Applied fix:** A new `tiltEstScale(region)` sets the estimator's downscale. It starts from a 512 px long edge and raises the scale so the short side keeps at least 64 px (`TILT_EST_MIN_SHORT`). The long edge is capped at 2048 px (`TILT_EST_LONG_CAP`) and the region is never upscaled. A new `stackScene` helper draws a packed stack of touching bars, about 60:1. The new test runs it at 30 px and 3, 5 and 8 degrees, and at 45 px and 5 and 8 degrees. All 5 cases failed before the fix (null tilt) and pass after it. On the saved real reads, the number of straightened spines rose slightly: cd-spines went from 34 to 36, img-3557 from 52 to 55 and img-3561 from 65 to 69. Every threshold still holds.
**Status:** fixed: requires human verification. This changes the estimator's input, so look over the tilt-report montages in `fixtures/spike/out/tilt-report/`.

### WR-02: Straightened padding is not "as today"

**Files modified:** `src/server/images/crop.ts`, `src/server/images/crop.test.ts`
**Commit:** c0a9f3d
**Applied fix:** The padding formula now lives in one place, `padAmounts(w, h)`, and `padBox` uses it unchanged. `straightCut` takes an optional `pad` in source pixels. `cutSpine` passes padBox's vision-pixel amounts, scaled to the source per axis, so the 3 px floor is 3 vision pixels again. The doc comment now describes this. The new test sees a 32 px source spine at half size: it expects a 3 vision px (6 source px) margin and checks the exact cut height. Untilted spines still match today's crops byte for byte.
**Status:** fixed: requires human verification (geometry change, covered by the test).

### WR-03: The tests cannot detect rotation fill

**Files modified:** `src/server/images/crop.ts`, `src/server/images/crop.test.ts`, `src/server/jobs/handlers/scan-photo.test.ts`
**Commit:** 317b7bb
**Applied fix:** `cropStraight` and `cutSpine` take an optional rotation fill. Production keeps `ROTATION_FILL`, which is black. The barScene and tiltedShelf crop tests now cut each spine twice, with magenta fill and then green fill, and require the two outputs to be byte-identical. Any fill pixel, blended or not, breaks that. A plain colour-match check would have given false positives: the red marker blended with the purple bar reads as magenta. A new test confirms the check fires on a cut that reaches the rotated corners. In the scan-photo tilted-shelf test, the background band is now 38±16, so black no longer counts as margin, and the whole crop border must be background. I checked both suites by temporarily growing the cut by 6 px: the crop tests failed 9 times and the scan-photo test failed. The change was then reverted.

### WR-04: The tilt-report montage assertion can pass on stale output

**Files modified:** `scripts/spike/tilt-report.spike.ts`
**Commit:** f0bef51
**Applied fix:** The report now runs `fs.rmSync(OUT, { recursive: true, force: true })` at the start of the test. It also asserts that this run wrote the cd-spines montage (a `montages` list), in addition to checking that the file exists.

### IN-02: `cropSourceFor` existed in three copies

**Files modified:** `src/server/images/normalize.ts`, `src/server/jobs/handlers/scan-photo.ts`, `scripts/demo/build-assets.demo.ts`, `scripts/spike/tilt-report.spike.ts`
**Commit:** 2440c45
**Applied fix:** One exported `cropSourceFor` now lives in normalize.ts, and all three callers import it.

### IN-03: `estimateTilt` options misbehave with non-default values

**Files modified:** `src/server/images/tilt.ts`, `src/server/images/tilt.test.ts`
**Commit:** a645355
**Applied fix:** `keep` is clamped so the index stays inside the array. `atEdge` now means within half a coarse step of the range limit. The defaults behave exactly as before. The new test runs a 30 degree bar with `coarse: 0.6`: it gets `atEdge` true and is not trusted. That test failed before the fix.

### IN-04: The spike's range check could never fail and fit fallbacks were not logged

**Files modified:** `scripts/spike/tilt-report.spike.ts`
**Commit:** 8e829ef
**Applied fix:** The cut tilt must now equal `trustedTilt(est)` and then fall in range. The report logs and counts spines that were "trusted but no fit": 14 of 617 kept spines, in img-3554 (3), img-3558 (8) and img-3561 (3).

### IN-05: The synthetic shelves were built at collection time

**Files modified:** `src/server/images/crop.test.ts`
**Commit:** a30bce2
**Applied fix:** The tracer shelf and the tilted shelf are now built in `beforeAll` hooks.

### Demo re-cut

**Files modified:** `demo/assets/crops/*.webp` (35 crops), `demo/fixtures/shelf.json`
**Commit:** 4d19ebd
**Applied fix:** I re-ran `npx vitest run --config vitest.demo.config.ts scripts/demo/build-assets.demo.ts`. Crop heights moved by about a pixel. `node scripts/demo/build-demo.ts` passed verify-export (399 files, rules a to i). It ran with `SECRETS_FILE` pointing at a scratch copy of secrets.json without `discogsUsername` (see deferred-items.md), and the copy was deleted afterwards.

## Skipped Issues

### IN-01: The independent rounding in the resize skews the measured angle

**File:** `src/server/images/crop.ts:225-228`
**Reason:** Not trivial. Correcting it changes every estimate, which means recalibrating the drop/rival thresholds against the real photos. After WR-01 the short side keeps at least 64 px, so the anisotropy is at most about 0.8% (under 0.1 degrees at 5 degrees). The original concern assumed an 11 px short side.
**Original issue:** Width and height are rounded separately under `fit: 'fill'`, so the measured slope is `tan(t)*sy/sx`, and nothing corrects for that.

---

_Fixed: 2026-10-31T01:40:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
