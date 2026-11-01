# Phase 8: Straighten tilted spine crops - Research

**Researched:** 2026-10-29
**Domain:** Local image geometry (deskew estimation + rotated crop) with sharp 0.35 and plain TypeScript
**Confidence:** HIGH for sharp behaviour, the estimator and the geometry (all prototyped and measured this session on the real fixture and on synthetic images). MEDIUM for the confidence thresholds, which were calibrated on one real photo.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
#### How the tilt is found
- The tilt angle is estimated locally from the photo's pixels (no Claude prompt or schema change, no extra calls; still exactly one vision call per photo).
- Tilts under 1° are ignored: the crop is cut as today.
- Tilts over 25° are not trusted: the crop is cut as today.
- If no clear angle is found, the crop is cut as today (axis-aligned box). Never fall back to asking Claude.

#### What the straightened crop looks like
- Rotate first, then cut only the spine's own width (derived from the axis-aligned box and the angle), so neighbours stop bleeding in.
- Padding stays as today: 15% of the short side (min 3 px) across the spine, 2% of the long side along it.
- Corners exposed by the rotation never appear: the final cut stays inside the rotated photo content (no fill colour visible).
- The tilt correction is applied first, then the existing ORIENTATION_ANGLE quarter/half turn, so upside-down and sideways spines still end up reading left to right.

#### Already-scanned spines and the demo
- Spines scanned before this change keep their existing crops; new scans and re-scans get straightened crops. No backfill script.
- The crop source stays whatever CROP_SOURCE selects today.
- The demo's crops ARE re-cut with the new geometry (re-run the demo assets builder, `scripts/demo/build-assets.demo.ts`, on the saved read) and the demo is rebuilt, so the published demo shows straightened crops. The crop-bytes limit in `scripts/demo/verify-export.ts` must still pass.
- No on-screen sign that a crop was straightened.

### Claude's Discretion
- The estimation method (e.g. projection-profile / edge-direction search over -25..25° on the padded region), its step size and its confidence rule for "no clear angle".
- Whether the tilt is stored on the spine row (a new column is allowed but not required).

### Deferred Ideas (OUT OF SCOPE)
- Re-cutting crops of spines scanned before this change (a free reparse-style script) — declined for now.
</user_constraints>

## Project Constraints (from CLAUDE.md)

- Exactly one Claude vision call per photo; no per-spine AI calls. This phase adds none.
- Stack: Next.js 16, TypeScript `~6.0.3`, sharp 0.35, Vitest 5, Biome. No new dependencies needed or allowed without approval.
- Never hit live APIs in tests; test the pure parts (geometry math) in Vitest.
- Port 3001 for any UAT, never 3000.
- Portability: all state under `data/`; crops stay WebP files under `crops/<photoId>/`.
- GSD workflow: edits go through `/gsd-execute-phase`.
- Tooling note from the orchestrator: pnpm is not on PATH. Use `npx vitest run`, `npx tsc --noEmit`, `npx biome check src`.

## Summary

Use a **projection-profile search on gradient energy** over the padded axis-aligned region, downscaled to a 512 px long edge: 1° coarse steps over −25..25°, then 0.1° fine steps within ±1° of the best. I prototyped it this session. On SVG-drawn synthetic shelves it returns the true angle exactly (to 0.1°) for horizontal and vertical spines from −20° to +17.5°. On the real `cd-spines` photo, all 61 spines get a plausible tilt between −2.6° and +2.8°, varying smoothly down each stack. When the whole photo is rotated by a known +10°, −15° or +22°, every estimate shifts by that amount to within about 0.2°. The structure-tensor (Sobel orientation) alternative was noisy on real spines: printed text gives it spurious angles of ±10–12°. Reject it.

**Critical geometry finding:** the CONTEXT's "spine width derived from the axis-aligned box and the angle" must NOT use the textbook rotated-rectangle inversion (`h = (H·cosθ − W·sinθ)/cos2θ`). Claude's boxes on the real photo are **bands**: the box height is the spine's thickness and the boxes tile the stack with no overlap. They are not the bounding box of the tilted rectangle. The inversion halves the thickness (for example 60 → 30 px), cuts the case edges off and nearly clips the text. I rendered both versions and compared them. Use the **band model**: thickness `t = S·cos|θ|` and length `l = L`, where S and L are the box's short and long sides. That is still "derived from the box and the angle", and it removes the neighbour slices at the corners.

sharp 0.35.5 allows **only one `rotate()` per pipeline**, and later calls replace earlier ones. So the tilt and the quarter/half turn must be combined into one angle: `total = ORIENTATION_ANGLE[o] − tilt`. Pre-extract a source region big enough to contain the rotated cut (plus a 2 px margin), rotate, then extract the centred cut. With that margin, 30 real straightened crops had zero fill pixels. Cost: about 0.75 s more per 61-spine photo at master resolution, nearly all of it in estimation.

**Primary recommendation:** Add `estimateTilt()` (pure, typed arrays) and `straightCut()` (pure geometry) to `src/server/images/`. Extend `cropSpine` to take the unpadded source-pixel box, try the straightened cut, and fall back to today's exact path whenever the estimate is untrusted, under 1°, at the ±25° edge, or does not fit inside the image.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Tilt estimation from pixels | API / Backend (server job, `src/server/images`) | — | Runs inside the `scan_photo` job on the raw master. Pure CPU, no I/O. |
| Rotated crop geometry and cut | API / Backend (`crop.ts`) | — | Same place as today's `cropSpine`. |
| Crop persistence (`crop_w`/`crop_h`) | Database / Storage | — | Unchanged columns. The new dimensions flow through as-is. |
| Crop display | Browser / Client | — | No change. `<img width height>` already uses the stored dimensions. |
| Demo crops | Build script (`scripts/demo`) | CDN / Static (published demo) | Re-run the asset builder, then `demo:build`. |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| sharp | 0.35.5 (libvips 8.18.7) [VERIFIED: `sharp.versions` printed this session] | extract, greyscale, resize, arbitrary-angle rotate, WebP | Already the project's image library. Arbitrary-angle `rotate(angle, {background})` is supported. |
| Plain TypeScript | TS ~6.0.3 | Sobel, projection-profile search, geometry | About 80 lines. Typed arrays keep it at roughly 7–35 ms per spine. |
| Vitest | 5.0.5 [VERIFIED: package.json] | Unit tests with synthetic SVG-rendered images | Already used. `src/**/*.test.ts` is the include pattern. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Projection profile | Structure tensor (double-angle Sobel) | Closed-form and faster, but measured on real spines it returned −12°…+12° outliers (coherence 0.07–0.25) where the profile gave a smooth −2…+3°. Text strokes and italics bias it. Rejected. |
| Projection profile | Hough lines / OpenCV | Needs a native dependency (opencv4nodejs) or a hand-rolled Hough. Not justified. |
| Band thickness `S·cosθ` | Rectangle inversion `(S·cosθ − L·sinθ)/cos2θ` | Correct only if Claude drew the full bounding box of the tilted spine. Measured: it does not on the real photo, so the inversion clips the spine. See Pitfall 1. |

**Installation:** none. No new packages.

## Package Legitimacy Audit

No external packages are installed in this phase. **Packages removed:** none. **Packages flagged:** none.

## Architecture Patterns

### System Architecture Diagram

```
vision box [x1,y1,x2,y2] (vision px) + text_orientation       raw RGB master (CROP_SOURCE)
        │                                                              │
        ▼                                                              │
 normalizeBox ─► padBox ─► scaleBox ──► padded region (today) ─────────┤
        │                                    │                         │
        │                                    ▼                         │
        │                     extract ► resize(long ≤512) ► greyscale ◄┘
        │                                    │
        │                                    ▼
        │                     estimateTilt(gray,w,h,horizontal)
        │                     coarse 1° −25..25 ► fine 0.1° ±1°
        │                                    │
        │             ┌──── untrusted / |θ|<1 / atEdge ────┐
        │             ▼                                     ▼
        └──► straightCut(boxInSourcePx, θ, orientation, srcW, srcH)    today's path:
                      │ band model t=S·cosθ, l=L, padding, AABB+2px     extract(region)
                      │ edge fit (drop along pad, then across pad)       .rotate(ORIENTATION_ANGLE)
                      │ └─ does not fit ──────────────────────────────►  .webp(85)
                      ▼
       extract(R) ► rotate(total=ORIENT−θ) ► raw ► extract(centred cut) ► webp(85)
                      │
                      ▼
              { webp, width, height } ► crops/<photoId>/<id>.webp, crop_w/crop_h
```

### Recommended Project Structure
```
src/server/images/
├── crop.ts           # cropSpine gains the straightened path; ORIENTATION_ANGLE unchanged
├── tilt.ts           # NEW: estimateTilt(), pure, no sharp import (sharp prep stays in crop.ts)
├── tilt.test.ts      # NEW: synthetic SVG shelves, noise negative, axis-aligned regression
└── crop.test.ts      # extend: straightCut geometry, no-fill, no-bleed, tilted orientation marker
test/fixtures/vision/synthetic-shelf.mjs   # optional `tilt` per spine (default 0 = identical output)
```

### Pattern 1: Projection-profile tilt estimator (recommended)

**What:** For each candidate angle a, project every strong-gradient pixel onto the spine's normal n(a) and bin it by `round(p·n)`. The weight is the gradient component along n, `|g·n|`, which counts only edges parallel to the hypothesised long axis. At the true angle, the case edges and text baselines fall into a few bins, so `Σbin²/(Σbin)²` peaks.

**Sign convention (verified):** tilt = the **clockwise** angle, in y-down image coordinates, of the spine's long axis from the image x axis (horizontal spine) or the y axis (vertical spine). This is the same sense as sharp's `rotate()` and SVG `rotate()`. A horizontal spine whose right end sits lower has a positive tilt. Straighten with `rotate(-tilt)`.
[VERIFIED: sharp probe this session. `rotate(10)` on 100×200 moved a top-left marker to (38.7, 5.2), against a predicted (38.7, 5.6) for clockwise rotation about the centre. Spine 0 of cd-spines, whose right end is visibly lower, gives +1.9°.]

**Orientation of the axis:** `horizontal = boxW > boxH`. This matches `padBox`, which treats `w <= h` as vertical (`const [px, py] = w <= h ? [across, along] : [along, across];` [VERIFIED: src/server/images/crop.ts:56-66]).

**Parameters (measured):**
- Input: today's padded region (`scaleBox(padBox(box))`) from the crop source. `.extract(region).resize(round(w·s), round(h·s), {fit:'fill'}).greyscale().raw()` with `s = min(1, 512/long)`.
- Keep pixels whose Sobel magnitude is above the median (`keep = 0.5`). Return `null` if fewer than 50 points.
- Coarse: −25..25 in 1° steps (51 evaluations). Fine: `max(−25, best−1)..min(25, best+1)` in 0.1° steps (21 evaluations). **Clamp the fine search to the range.** Without the clamp, the prototype returned 26° for true 30° inputs.
- `atEdge = |coarseBest| >= 25`, which means "over 25°, not trusted". True tilts of 30° and −35° both landed at the edge.

**Confidence rule for "no clear angle" (calibrated):**
- `drop = 1 − max(score(θ−2), score(θ+2)) / score(θ)`. Trust only if `drop ≥ 0.12`.
- `rival = (best coarse score more than 3° from θ) / score(θ)`. Trust only if `rival ≤ 0.9`.
- Measured values:

| Input | drop | rival |
|-------|------|-------|
| Real spines, photo as shot | 0.16–0.6+ | max 0.76 |
| Real spines, photo rotated +10/−15/+22° | min 0.19 / 0.25 / 0.26 | max 0.94 (one blank case) / 0.77 / 0.80 |
| Synthetic SVG bars | about 0.70 | 0.22–0.38 |
| Seeded noise | 0.08 | 0.84 |
| Non-spine floor and box patches that returned a non-zero tilt | 0.01 (at 14.2°), 0.16 (at 4°, a real slanted box edge) | 0.95, 0.87 |

- The peak/median ratio is **not** usable. Correct tilted spines scored 1.5–3 while noise scored 1.9.
- Final rule: straighten only if `est !== null && !atEdge && |θ| ≥ 1 && drop ≥ 0.12 && rival ≤ 0.9`. Otherwise cut as today.

**Example (TypeScript skeleton, transcribed from the prototype that produced all the numbers above):**
```typescript
// src/server/images/tilt.ts — pure, no sharp import.
const DEG = Math.PI / 180;
export type TiltEstimate = { tilt: number; drop: number; rival: number; atEdge: boolean };

export function estimateTilt(
  gray: Uint8Array, w: number, h: number, horizontal: boolean,
  { range = 25, coarse = 1, fine = 0.1, keep = 0.5, minPoints = 50 } = {},
): TiltEstimate | null {
  const n = w * h;
  const gx = new Float32Array(n), gy = new Float32Array(n), mag = new Float32Array(n);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const a = gray[i - w - 1], b = gray[i - w], c = gray[i - w + 1], d = gray[i - 1];
    const f = gray[i + 1], g = gray[i + w - 1], k = gray[i + w], m = gray[i + w + 1];
    gx[i] = c + 2 * f + m - a - 2 * d - g;
    gy[i] = g + 2 * k + m - a - 2 * b - c;
    mag[i] = Math.hypot(gx[i], gy[i]);
  }
  const thr = Float32Array.from(mag).sort()[Math.floor(n * keep)];
  // collect strong points centred on the region
  const px: number[] = [], py: number[] = [], qx: number[] = [], qy: number[] = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (mag[i] > thr && mag[i] > 0) { px.push(x - w / 2); py.push(y - h / 2); qx.push(gx[i]); qy.push(gy[i]); }
  }
  if (px.length < minPoints) return null;
  const R = Math.ceil(Math.hypot(w, h) / 2) + 2;
  const bins = new Float64Array(2 * R + 1);
  const score = (deg: number): number => {
    const t = deg * DEG;
    const ux = horizontal ? Math.cos(t) : -Math.sin(t);
    const uy = horizontal ? Math.sin(t) : Math.cos(t);
    const nx = -uy, ny = ux; // normal = across the spine
    bins.fill(0);
    let tot = 0;
    for (let j = 0; j < px.length; j++) {
      const wt = Math.abs(qx[j] * nx + qy[j] * ny);
      bins[Math.round(px[j] * nx + py[j] * ny) + R] += wt;
      tot += wt;
    }
    let s = 0;
    for (const v of bins) s += v * v;
    return tot ? s / (tot * tot) : 0;
  };
  // coarse search, then fine search clamped to [-range, range], then drop/rival -> TiltEstimate
  // ...
}
```

### Pattern 2: Band-model straightened cut (pure geometry)

Inputs: `box` = the **unpadded** vision box scaled to source pixels as floats (`x·srcW/visionW`, `y·srcH/visionH`), `θ` (degrees, clockwise), the orientation, and `srcW`/`srcH`.

```
horizontal = boxW > boxH;  L = long side;  S = short side
c = cos|θ|, s = sin|θ|
t = S·c          // spine thickness (band model). NOT (S·c − L·s)/cos2θ
l = L            // spine length (generous by < 0.1% at 2°; along padding covers it)
across = max(3, round(t·0.15));  along = round(l·0.02)     // same rule as padBox
a = l/2 + along  // half extent along the spine
b = t/2 + across // half extent across the spine
(cx, cy) = box centre
// AABB in the source of the cut rectangle rotated by θ, plus a 2 px safety margin:
ex = horizontal ? a·c + b·s : b·c + a·s
ey = horizontal ? a·s + b·c : b·s + a·c
R  = { left: floor(cx−ex−2), top: floor(cy−ey−2), right: ceil(cx+ex+2), bottom: ceil(cy+ey+2) }
Edge fit: if R leaves the image, set along=0 and recompute; then across=0; still outside → return null (cut as today)
total = ((ORIENTATION_ANGLE[o] − θ) % 360 + 360) % 360       // ONE rotate call
cut size: (cutW, cutH) = horizontal ? (2a, 2b) : (2b, 2a), floored; swap when ORIENTATION_ANGLE[o] is 90 or 270
```

Why this never shows fill: every pixel of the cut rectangle maps back inside R by construction. R is the bounding box of the rotated cut, and the margin absorbs the ±0.5 px rounding of the rotated canvas and the interpolation footprint. [VERIFIED: all 30 straightened crops at master scale had 0 pixels of the magenta background.]

Edge fit is not theoretical. On the real photo, **4 of the 34** spines over 1° had boxes near the photo's left or right edge (vision x1 = 6) where the padded AABB left the image. [VERIFIED: prototype run]

### Pattern 3: sharp pipeline

Use two pipelines so the second extract works from the exact rotated size instead of a predicted one:

```typescript
// Source: sharp 0.35.5 lib/index.d.ts:371-377 (one rotate per pipeline; method order matters) + probes this session
const rot = await sharp(source.data, { raw: { width: source.width, height: source.height, channels: 3 } })
  .extract(R)                                   // pre-rotate extract
  .rotate(total, { background: { r: 0, g: 0, b: 0 } })
  .raw()
  .toBuffer({ resolveWithObject: true });
const left = Math.round((rot.info.width - cutW) / 2);
const top = Math.round((rot.info.height - cutH) / 2);
const { data, info } = await sharp(rot.data, { raw: { width: rot.info.width, height: rot.info.height, channels: 3 } })
  .extract({ left, top, width: cutW, height: cutH })
  .webp({ quality: 85 })
  .toBuffer({ resolveWithObject: true });
```

Facts verified this session:
- **One rotate per pipeline.** The typings say: "Only one rotation can occur per pipeline (aside from an initial call without arguments to orient via EXIF data). Previous calls to `rotate` in the same pipeline will be ignored." [VERIFIED: sharp lib/index.d.ts:371-373]. Probe: `.rotate(10).rotate(90)` on 100×200 produced 200×100, so only the 90 applied.
- **Expanded canvas size** = the rotated bounding box rounded to the nearest pixel. Measured: 10° → 133×214 (exact 133.21×214.33), 25° → 175×224 (175.15×223.52), 0.5° → 102×201 (101.74×200.87), 45° → 212×212.
- **The input centre maps to the output centre** (W'/2, H'/2), within about 0.5 px.
- **`extract → rotate → extract` in one pipeline works** (the probe produced 40×60). A single pipeline with predicted dimensions also produced 0 fill pixels. The two-pipeline form is recommended because it reads the exact `info.width/height` and costs about 1 ms more per spine.
- Negative angles are accepted ("converted to a valid positive degree rotation" [VERIFIED: index.d.ts:359-360]).

### Pattern 4: Integration (one function, both callers)

Change `cropSpine(source, region, orientation)` to `cropSpine(source, region, orientation, box?)`, where `box` is the unpadded source-pixel box. Alternatively, add a new `cutSpine` that wraps it. Both production callers already hold `box`, `padded` and `region`:
- `src/server/jobs/handlers/scan-photo.ts:186-203` (`cropDetections`). This is the only production caller; fresh scans, re-scans and reparse all go through it [VERIFIED: read lines 176-215].
- `scripts/demo/build-assets.demo.ts:127-151`, which mirrors the loop and then downscales to `CROP_MAX_EDGE = 1200`, `CROP_WEBP_QUALITY = 80` [VERIFIED: lines 56-58].

Keep both call sites identical so the demo uses the same geometry. The cleanest option is a tiny shared helper, `sourceBox(box, vision, source)`, that returns float source pixels. Put it next to `scaleBox`.

### Anti-Patterns to Avoid
- **Inverting the AABB (`(H·cosθ − W·sinθ)/cos2θ`).** It clips the spine on real Claude boxes. See Pitfall 1.
- **Chaining `.rotate(-θ).rotate(90)`.** The first rotate is silently dropped.
- **Estimating on the vision JPEG while cutting from the master.** This is acceptable (same frame), but the estimate must run on the same region frame as the cut. Use the crop source with the downscale. This also keeps CROP_SOURCE in charge.
- **Filling with a visible colour and hoping it is hidden.** The decision is that fill never appears. Rely on the geometry and the margin, and keep the background black (the default).
- **Running estimation for non-crop media.** Only `SPINE_MEDIA_KINDS` detections are cut today. Keep it that way.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Arbitrary-angle resampling | Bilinear rotation in JS | `sharp().rotate(angle)` | libvips interpolation is fast and correct. |
| Greyscale/downscale for estimation | JS loops over RGB | `sharp().extract().resize({fit:'fill'}).greyscale().raw()` | Already proven in the codebase's raw-buffer style. |
| Tilted test images | Hand-drawn pixel buffers | SVG `<g transform="rotate(θ cx cy)">` rendered by sharp (librsvg 2.63.2 is bundled) | Exact known angle. The existing `synthetic-shelf.mjs` already draws bars this way (`translate(cx cy) rotate(SVG_ANGLE)` [VERIFIED: synthetic-shelf.mjs:258]). |

**Key insight:** what is hand-rolled here is about 80 lines of estimator plus about 40 lines of geometry. Both are pure functions and easy to unit-test. Everything that touches pixels at scale stays in sharp.

## Common Pitfalls

### Pitfall 1: Claude's boxes are bands, not tilted-rectangle bounding boxes
**What goes wrong:** The textbook inversion gives a thickness of 30.5 px for spine 60 (box 657×60, θ = −2.6°) and 31.8 px for spine 0 (670×54, θ = +1.9°). The real cases are about 54–60 px thick. The straightened crop loses both case edges and nearly clips the text.
**Why it happens:** On the real photo, consecutive boxes tile the stack: y = 339–393, 402–453, 457–505, 506–560, about 53 px pitch, and no overlap. Bounding boxes of 2° tilted 670 px spines would overlap their neighbours by about 23 px.
**How to avoid:** Use the band model, `t = S·cos|θ|`. I rendered today's crop, the band crop and the inversion crop side by side for spines 0 and 60. The band crop is level, keeps both case edges and drops the neighbour slices at the corners.
**Warning signs:** Straightened crops noticeably thinner than today's (crop_h well under 70% of the old value).
**Caveat:** If a future photo is strongly tilted and Claude draws true bounding boxes, the band model gives a thicker cut that includes some neighbour on the long sides. That is no worse than today. I tested a pixel-evidence switch (edge energy at ±t/2) and it did **not** reliably pick the right model on real or rotated data. Do not ship it.

### Pitfall 2: Only one rotate per sharp pipeline
**What goes wrong:** `.rotate(-θ).rotate(ORIENTATION_ANGLE)` drops the tilt.
**How to avoid:** Use a single `rotate(((ORIENTATION_ANGLE[o] − θ) % 360 + 360) % 360)`. When the orientation is 90 or 270, swap the cut width and height. Read the dimensions from the rotated `info`.

### Pitfall 3: Fill corners from rounding
**What goes wrong:** Without a margin, a magenta (fill) column appeared at the end of one prototype crop (spine 60).
**How to avoid:** Add a 2 px margin to R and floor the cut size. Test with a source that has no near-black pixels, and assert that no output pixel has all channels below 8.

### Pitfall 4: Fine search escaping the ±25° range
**What goes wrong:** The fine search around a coarse best of 25 returned 26. Also, |θ| > 25 never appears as such: it shows up as `atEdge`.
**How to avoid:** Clamp the fine range. Treat `atEdge` as "over 25°, not trusted".

### Pitfall 5: Peak-to-median is a false confidence signal
**What goes wrong:** On a rotated real photo, correct estimates scored a peak/median of 1.5–3, while noise scored 1.9.
**How to avoid:** Use local `drop` (±2°) and `rival` (more than 3° away), as above.

### Pitfall 6: Box at the photo edge
**What goes wrong:** R extends outside the image, so sharp's `extract` throws or the cut includes fill.
**How to avoid:** Edge fit: drop the along padding, then the across padding. If R still does not fit, fall back to today's axis-aligned cut. This happened on 4 of 34 real spines.

### Pitfall 7: Integer vs float boxes
`scaleBox` floors and ceils outward and returns integers. For geometry, scale the **unpadded** box as floats, so the centre is not biased by up to 1.5 px at master scale (3.13×). Keep `scaleBox` for today's padded region and the estimator input.

## Code Examples

### Synthetic tilted shelf for tests (verified to render and estimate exactly)
```typescript
// sharp renders SVG via librsvg; SVG rotate(θ) is clockwise in y-down, same as sharp.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900">
  <rect width="100%" height="100%" fill="#222"/>
  <g transform="rotate(${vertical ? angle + 90 : angle} 450 450)">${bars}</g></svg>`;
const { data, info } = await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
// box = AABB of the middle bar: ex = (L/2)·cos|θ| + (T/2)·sin|θ|, ey = (L/2)·sin|θ| + (T/2)·cos|θ| (swap for vertical)
```
Measured: horizontal and vertical at −20, −3.3, 1.2, 8 and 17.5° each returned the exact angle, with drop about 0.70 and rival 0.22–0.38.

Note that this synthetic box is the bounding box of the tilted bar, which is the AABB model. To test the band model, draw the box as a band instead: centre ± (L/2, S/2) axis-aligned, with S the bar thickness. To test no-bleed, draw neighbours of a distinct colour separated by a gap larger than the across padding.

### Existing axis-aligned shelves stay untouched
Every spine of `calibrationPortrait`, `calibrationLandscape`, `calibrationHeavy` and `tracerShelf` estimates 0.0° (one at 0.1°), with drop 0.49–0.81 [VERIFIED: prototype run]. So `scan-photo.test.ts:153` (`s.crop.width > s.crop.height`) and the existing `cropSpine` marker tests keep their current byte path.

## Integration Inventory: does anything read crop dimensions?

| Reader | What it does | Impact |
|--------|--------------|--------|
| `src/server/db/schema.ts:159-160` `cropW: integer('crop_w'), cropH: integer('crop_h')` | Stores the dimensions | None. New values are just slightly different integers. No migration. |
| `src/server/scan/queries.ts:253-254` `{ url, width: r.crop_w, height: r.crop_h }` | DTO | None. |
| `src/components/spine-crop.tsx:59-60`, `reattach-dialog.tsx:64-65`, `discogs-search-dialog.tsx:162-163` | `<img width height>` with `h-auto max-h-32 w-full object-contain` | None. The aspect ratio still comes from the real file. |
| `src/demo/read-model.ts:617` | Demo DTO from `shelf.json` | Regenerated by `demo:assets`. |
| `scripts/verify-scan.ts:414`, `scan-photo.test.ts:153` | Assert `crop.width > crop.height` | Still true. Synthetic spines are axis-aligned, and straightened horizontal crops stay wide. |
| `src/server/scan/match.ts` | Re-scan matching uses **boxes**, not crops | None. Boxes are unchanged. |
| `CROP_SOURCE: CropSource = 'master'` [VERIFIED: src/lib/vision-contract.ts:93] | Picks the source | The straightened path uses the same `source`. Nothing changes. |

**Storing the tilt:** not recommended. No reader needs it, and a column means a migration. If debugging needs it, `console.debug` in `cropDetections` is enough. (Discretion.)

**Demo bytes:** today the 61 crops total **885,912** bytes [VERIFIED: `du -cb demo/assets/crops/*.webp`]. The limit is `const CROPS_MAX_BYTES = 1_650_000;`, checked as `cropBytes >= CROPS_MAX_BYTES` → fail [VERIFIED: scripts/demo/verify-export.ts:12, 343]. Band crops have about the same area (`t ≈ S`, `l = L`), so expect a total within a few percent of today. There is about 760 KB of headroom.

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| Axis-aligned extract plus `.rotate(ORIENTATION_ANGLE)` only (90° steps) | Estimated tilt, then a single `rotate(ORIENT − θ)` plus a centred band cut | Level text, no neighbour slices at the corners |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The thresholds `drop ≥ 0.12`, `rival ≤ 0.9` generalise beyond cd-spines and the 5 other fixture photos. They were calibrated on one real photo, its rotations, noise and 8 non-spine patches. | Pattern 1 | A wrong-angle straighten on an unusual spine (blank or glossy case), or a missed straighten. Both are bounded: the worst case is a tilted crop of under 25°. |
| A2 | Claude draws band-style boxes on most photos (seen on the Opus/high read of cd-spines). | Pitfall 1 | On strongly tilted photos where Claude draws true bounding boxes, the cut includes some neighbour on the long sides. That is the same as today, not worse. |
| A3 | The estimation cost of about 0.75 s per 61-spine photo is acceptable for a background job. | Summary | A slower scan. Tuning knobs: `keep 0.25`, long edge 384, coarse step 2°. |

## Open Questions (RESOLVED)

1. **Should the IMG_3554–3559 fixtures also be checked?** They have saved reads (`test/fixtures/vision/spike/img-355x.*.json`) and the HEICs are present locally. A developer-only check over all 7 photos would strengthen A1 and A2. Recommendation: one optional dev script or `.demo.ts`-style test, not part of `pnpm test`, that prints per-spine tilt/drop/rival plus a montage of before/after crops for the owner's UAT.
   RESOLVED: plan 08-02 Task 2 adds the developer-only tilt report over every saved real read, with before/after montages.
2. **Wording of "derived from the axis-aligned box and the angle".** The band formula satisfies it. The planner should state explicitly that the inversion formula is rejected, so the executor does not "fix" it back.
   RESOLVED: plan 08-01 states the inversion is rejected and requires a doc comment saying so next to the band formula.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | runtime/tests | ✓ | v24.22.0 | — |
| sharp + libvips (incl. librsvg for SVG test images) | rotate, extract, SVG render | ✓ | 0.35.5 / 8.18.7 / rsvg 2.63.2 | — |
| `fixtures/spike/cd-spines.heic` | `demo:assets` re-cut | ✓ (local, gitignored) | — | none: the demo rebuild needs it |
| pnpm | `pnpm demo:assets` | ✗ on PATH | — | `npx vitest run --config vitest.demo.config.ts scripts/demo/build-assets.demo.ts`, then `node scripts/demo/build-demo.ts` |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.0.5 (`pool: 'forks'`, include `src/**/*.test.ts`) |
| Config file | `vitest.config.ts` (unit), `vitest.demo.config.ts` (demo scripts) |
| Quick run command | `npx vitest run src/server/images/` (currently 36 tests, about 9 s) |
| Full suite command | `npx vitest run && npx tsc --noEmit && npx biome check src` |

### Phase Behaviours → Test Map
| Behaviour | Test Type | Automated Command | File Exists? |
|-----------|-----------|-------------------|-------------|
| estimateTilt returns the true angle ±0.5° for horizontal and vertical synthetic spines at −20, −3.3, 1.2, 8, 17.5 | unit | `npx vitest run src/server/images/tilt.test.ts` | ❌ Wave 0 |
| Noise or blank → untrusted (drop < 0.12 or null). True 30° → atEdge. | unit | same | ❌ Wave 0 |
| Axis-aligned synthetic shelves → \|θ\| < 1 (today's path) | unit | same | ❌ Wave 0 |
| straightCut: band thickness `S·cosθ`, R contains the rotated cut rect, total angle per orientation, cut size swap at 90/270 | unit (pure) | `npx vitest run src/server/images/crop.test.ts` | ✅ extend |
| Edge fit: box at x=0 drops padding, then returns null when even the unpadded rect cannot fit | unit (pure) | same | ✅ extend |
| Tilted spine crop has no fill (no pixel with all channels < 8 on a source with none) and no neighbour colour (neighbours separated by a gap larger than the padding). Today's cut of the same box DOES contain neighbour colour (control). | integration (sharp) | same | ✅ extend |
| Tilted spine in each TEXT_ORIENTATION: width > height and red start marker in the left third | integration | same | ✅ extend (needs `tilt` in synthetic-shelf.mjs) |
| \|θ\| < 1 → output identical to today (same width/height as the old path) | integration | same | ✅ extend |
| scan-photo end-to-end still crops and persists | integration | `npx vitest run src/server/jobs/handlers/scan-photo.test.ts` | ✅ |
| Demo re-cut, under the bytes limit | dev script | `npx vitest run --config vitest.demo.config.ts scripts/demo/build-assets.demo.ts && node scripts/demo/build-demo.ts` | ✅ (build-demo calls verifyExport) |
| Owner sees level text with no neighbour corners | manual UAT | open the demo or a fresh scan on port 3001 | manual |

### Sampling Rate
- **Per task commit:** `npx vitest run src/server/images/`
- **Per wave merge:** `npx vitest run && npx tsc --noEmit && npx biome check src`
- **Phase gate:** full suite green, demo rebuilt and `verifyExport` passing, before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `src/server/images/tilt.test.ts` — estimator accuracy, negatives, axis-aligned regression
- [ ] `test/fixtures/vision/synthetic-shelf.mjs` — optional per-spine `tilt` (rotate `SVG_ANGLE + tilt`; truth box = AABB or band as the test needs). Default 0 must keep the existing output byte-identical, because the calibration and fake-CLI fixtures depend on it.

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | — |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | yes (boxes from the model) | Existing `normalizeBox` (finite, clamped, non-empty). The new geometry must clamp R to the image or return null. Never pass an out-of-range region to sharp. |
| V6 Cryptography | no | — |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Pathological box (huge or degenerate) causing a large rotated buffer or CPU blow-up | DoS | R is bounded by the image (already capped at 100 MP by `MAX_SOURCE_PIXELS = 100_000_000` in normalize.ts). Estimation runs on a ≤512 px downscale. Return null on fewer than 50 points. |
| NaN or Infinity in the angle reaching sharp | Tampering/DoS | Guard with `Number.isFinite`. Fall back to today's path. |

## Sources

### Primary (HIGH confidence)
- `node_modules/sharp/lib/index.d.ts:355-407` (sharp 0.35.5): one rotate per pipeline, negative angles, method order.
- Empirical probes this session (scratchpad scripts on sharp 0.35.5 / libvips 8.18.7): rotate canvas size and centre, clockwise sign, extract→rotate→extract, double-rotate behaviour; estimator accuracy on synthetic, real and rotated-real inputs; no-fill check on 30 master-scale crops; timing.
- Repo files read: `src/server/images/crop.ts`, `crop.test.ts`, `normalize.ts`, `src/server/jobs/handlers/scan-photo.ts`, `scripts/demo/build-assets.demo.ts`, `scripts/demo/verify-export.ts`, `src/lib/vision-contract.ts`, `src/server/db/schema.ts`, `test/fixtures/vision/synthetic-shelf.mjs`, `test/fixtures/vision/spike/cd-spines.claude-opus-5-5.high.json`.

### Secondary (MEDIUM confidence)
- Confidence thresholds: calibrated on one real photo plus synthetic and noise inputs (see A1).

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH. No new dependencies; sharp behaviour was probed directly.
- Architecture: HIGH. The pipeline was prototyped end to end at master scale.
- Pitfalls: HIGH for geometry and sharp. MEDIUM for threshold generality.

**Research date:** 2026-10-29
**Valid until:** 2026-11-28 (stable; re-probe if sharp moves past 0.35)
