---
phase: 08-straighten-tilted-spine-crops
reviewed: 2026-10-29T17:40:00Z
depth: standard
files_reviewed: 10
files_reviewed_list:
  - src/server/images/tilt.ts
  - src/server/images/tilt.test.ts
  - src/server/images/crop.ts
  - src/server/images/crop.test.ts
  - src/server/jobs/handlers/scan-photo.ts
  - src/server/jobs/handlers/scan-photo.test.ts
  - scripts/demo/build-assets.demo.ts
  - scripts/spike/tilt-report.spike.ts
  - test/fixtures/vision/synthetic-shelf.mjs
  - test/helpers/bar-scene.ts
findings:
  critical: 0
  warning: 4
  info: 5
  total: 9
status: issues_found
---

# Phase 8: Code Review Report

**Reviewed:** 2026-10-29T17:40:00Z
**Depth:** standard
**Files Reviewed:** 10
**Status:** issues_found

## Narrative Findings (AI reviewer)

## Summary

The geometry checks out. I traced the sign convention, the combined rotation angle, the rotated-bbox extents and the containment margin, and they are correct. A scratch probe found no rotation fill in any barScene or tiltedShelf cut, including at -18 to 22 degrees and at 24.6 degrees (which correctly falls back). Every failure I could provoke fell back safely to the old axis-aligned cut, so no wrong angle was ever trusted. That is why there are no blockers.

The main defect is in tilt estimation itself. Downscaling the long edge to 512 px squeezes the across axis of real, tightly packed spines down to 11 to 21 px. The estimator then snaps to 0 degrees and nothing gets straightened. The synthetic tests cannot see this because every test region is a single fat bar at about 10:1. The other findings: the tests cannot detect the fill they claim to rule out, the padding drifts from the "padding stays as today" decision, and the spike has an assertion that can pass on stale output.

## Warnings

### WR-01: The 512 px long-edge downscale collapses the across axis, so packed spines at 3 to 12 degrees are never straightened

**File:** `src/server/images/crop.ts:205-229` (with the scoring in `src/server/images/tilt.ts:109-127`)
**Issue:** `estimateRegionTilt` scales the region by `512 / max(width, height)`. A spine region is long and thin, so the across axis ends up tiny. The score `sum(bin^2) / tot^2` also rewards angles whose projection covers few bins, and at 0 degrees a region 11 px tall covers only about 11 bins. That pulls the estimate toward the box axis. I probed a 1800 px stack of parallel bars, tilted about the box centre the way the band model assumes, and called `estimateTilt` at three downscale sizes:

| bar thickness | true tilt | edge 512 | edge 1024 | full res |
|---|---|---|---|---|
| 30 | 3 | 0 (untrusted) | 3 | 3 |
| 30 | 5 | 0 | 0 | 5 |
| 45 | 5 | 0.1 | 4.9 | 5 |
| 45 | 8 | 0.1 | 7.9 | 8 |

The failures are safe, because the crop is cut as before. But this is the phase's core feature quietly doing nothing for slim cases and thin spines in a packed shelf. No test covers it: barScene is one 600x60 bar on flat grey (the region stays about 63 px tall after the downscale), and the tiltedShelf boxes are also 10:1 with gaps between them.
**Fix:** Keep enough pixels across the spine. One option is to make the short side drive the scale and cap the long side by a pixel budget:
```ts
const long = Math.max(region.width, region.height);
const short = Math.min(region.width, region.height);
const scale = Math.min(1, Math.max(TILT_EST_MAX_EDGE / long, 64 / short), 2048 / long);
```
A second option is to normalise `score()` by how many bins the region spans at that angle, so short projections are not rewarded. Either way, add a test on a packed, roughly 30:1 stack (like the probe above) at 5 and 8 degrees.

### WR-02: Straightened padding is not "as today", and the doc comment says it matches padBox

**File:** `src/server/images/crop.ts:145, 171-175`
**Issue:** CONTEXT says "Padding stays as today: 15% of the short side (min 3 px)". `padBox` works in vision pixels from S. `straightCut` instead works in source pixels from `t = S*cos|tilt|`, and its `Math.max(3, ...)` floor applies in source pixels. With `CROP_SOURCE = 'master'` (about 3.13x on cd-spines), that floor is about 1 vision pixel instead of 3. Take a 15 px vision spine: today it gets 3 vision px, which is about 9.4 master px. The straightened cut gets `round(0.15 * 46.9) = 7` master px. Thin spines therefore lose about 25% of their margin, and the comment at line 145 is wrong.
**Fix:** Compute the pads in vision space, the same way padBox does, then scale them. For example, pass `vision` and `to` into `straightCut`:
```ts
const sAcross = to.w / vision.w; // ~= to.h / vision.h
const acrossV = Math.max(3, Math.round(Sv * 0.15));
const alongV = Math.round(Lv * 0.02);
const pads = [[acrossV * sAcross, alongV * sAcross], [acrossV * sAcross, 0], [0, 0]];
```
Otherwise, record the deviation as a decision and correct the comment.

### WR-03: The tests cannot detect the rotation fill they are meant to rule out

**File:** `src/server/jobs/handlers/scan-photo.test.ts:576-592, 660-664`; `src/server/images/crop.test.ts:66-77, 486-510`
**Issue:** The fill is black `{0,0,0}` (crop.ts:269). In the scan-photo tilted-shelf test, `edgeRows` counts any pixel whose channels are all within 40 of 38 as background, and that range covers 0 to 78. Black fill corners would therefore pass as "background margins at both ends". The crop.test tiltedShelf case has no fill check at all. `nearBlack` (all channels below 8, used only on barScene) misses pixels where fill blends with content at the cut edge. The current code does not leak fill (I verified this separately). The problem is that a regression in the margin, centring or `floor` logic would not turn any test red.
**Fix:** Make the fill colour a parameter of `cropStraight`, with production keeping black. In tests, pass a colour that appears nowhere else (for example `{ r: 255, g: 0, b: 255 }`) and assert that no pixel within about 60 of it appears in any tiltedShelf or barScene cut. Also add that assertion to the scan-photo tilted-shelf test, through an exported test seam or by asserting on the `cutSpine` output directly.

### WR-04: The tilt-report's montage assertion can pass on stale output

**File:** `scripts/spike/tilt-report.spike.ts:111, 202-205, 216`
**Issue:** The script never clears `OUT`. A montage is written only when a photo produces at least one straightened row. `expect(fs.existsSync(path.join(OUT, 'cd-spines.png'))).toBe(true)` therefore still passes when this run skipped cd-spines or straightened none of it, as long as an earlier run left the file behind. The owner's UAT montages could then be stale without anyone noticing.
**Fix:** Call `fs.rmSync(OUT, { recursive: true, force: true })` at the start of the test. Better still, assert on a counter set when cd-spines was actually processed and had straightened rows.

## Info

### IN-01: The independent rounding in the resize skews the measured angle

**File:** `src/server/images/crop.ts:225-228`
**Issue:** The width and height are rounded separately under `fit: 'fill'`. When the short side shrinks to about 11 px, that is up to about 4.5% anisotropy. The measured slope becomes `tan(t) * sy/sx`, which is about 0.2 degrees off at 5 degrees and about 0.7 degrees off at 20 degrees, and nothing corrects for it.
**Fix:** Correct the result with the actual scale factors, for example `tilt = atan(tan(est) * sx/sy)` for horizontal spines and the inverse for vertical ones. Alternatively, pass `sx` and `sy` into `estimateTilt` and project with scaled coordinates.

### IN-02: `cropSourceFor` exists in three copies

**File:** `src/server/jobs/handlers/scan-photo.ts:165-172`, `scripts/demo/build-assets.demo.ts:73-81`, `scripts/spike/tilt-report.spike.ts:82-89`
**Issue:** The demo and the spike both claim to mirror scan-photo, but they copy its code instead of sharing it. They will drift apart the first time `CROP_SOURCE` handling changes.
**Fix:** Export one `cropSourceFor` from `src/server/images/normalize.ts` (or crop.ts) and import it in all three places.

### IN-03: `estimateTilt` options misbehave with non-default values

**File:** `src/server/images/tilt.ts:89, 133-143`
**Issue:** With `keep >= 1`, `[Math.floor(n * keep)]` reads past the end, so `thr` is undefined and the function returns null without saying why. When `coarse` does not divide `2*range` evenly, `Math.round` can skip the `+range` sample (for example coarse 0.6 ends at 24.8). In that case `atEdge` can never be true on that side, and an angle at the range limit gets trusted.
**Fix:** Clamp `keep` to `[0, 1)`, and either always evaluate `+range` explicitly or set `atEdge` from `best >= range - coarse / 2`.

### IN-04: The spike's range check can never fail, and it never logs fit fallbacks

**File:** `scripts/spike/tilt-report.spike.ts:173-179, 191-194`
**Issue:** `cutSpine` only returns a non-null tilt after `trustedTilt` has passed it, so `abs < TILT_MIN_DEG || abs > TILT_RANGE_DEG` cannot fire. Separately, a spine whose tilt was trusted but whose cut did not fit near the photo edge comes back with `cut.tilt === null`, and the report skips it without a word. The report therefore cannot show how often the edge fit throws away a trusted angle.
**Fix:** Drop the range check, or have it check `est` instead. Log `trusted but no fit` when `trustedTilt(est) !== null && cut.tilt === null`.

### IN-05: The tiltedShelf promise is created when the test file is collected

**File:** `src/server/images/crop.test.ts:486-487`
**Issue:** `makeSyntheticShelf(LAYOUTS.tiltedShelf)` and `rawOf(...)` start running while the file is being collected. If either rejects before a test awaits it, Vitest reports an unhandled rejection that is not tied to the failing test.
**Fix:** Build the shelf in a `beforeAll` hook, or create the promise lazily inside the tests.

---

_Reviewed: 2026-10-29T17:40:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
