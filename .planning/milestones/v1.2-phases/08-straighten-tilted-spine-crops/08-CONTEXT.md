# Phase 8: Straighten tilted spine crops - Context

**Gathered:** 2026-10-29
**Status:** Ready for planning

<domain>
## Phase Boundary

When a spine is tilted in the photo, its crop is rotated so the spine runs exactly vertical/horizontal before its 90/180 orientation turn, and the cut covers only the spine's own width, so neighbouring spines no longer bleed into it. Source: backlog 999.1 (Phase 02 UAT Test 4: "is it possible that it can rotate the spine to be perfectly horizontal?"). Today `cropSpine` extracts an axis-aligned box and only rotates in 90-degree steps.

In scope: tilt estimation, the rotated crop geometry, the scan pipeline using it, and re-cutting plus rebuilding the demo's crops. Out of scope: re-cutting crops of spines scanned before this change, any UI change, any change to the vision prompt or schema.

</domain>

<decisions>
## Implementation Decisions

### How the tilt is found
- The tilt angle is estimated locally from the photo's pixels (no Claude prompt or schema change, no extra calls; still exactly one vision call per photo).
- Tilts under 1° are ignored: the crop is cut as today.
- Tilts over 25° are not trusted: the crop is cut as today.
- If no clear angle is found, the crop is cut as today (axis-aligned box). Never fall back to asking Claude.

### What the straightened crop looks like
- Rotate first, then cut only the spine's own width (derived from the axis-aligned box and the angle), so neighbours stop bleeding in. Per research: thickness = short side × cos|θ|, length = long side; the textbook rotated-rectangle inversion is rejected (Claude's boxes are thickness bands, and the inversion halves the spine).
- Padding stays as today: 15% of the short side (min 3 px) across the spine, 2% of the long side along it.
- Corners exposed by the rotation never appear: the final cut stays inside the rotated photo content (no fill colour visible).
- The tilt correction is applied first, then the existing ORIENTATION_ANGLE quarter/half turn, so upside-down and sideways spines still end up reading left to right.

### Already-scanned spines and the demo
- Spines scanned before this change keep their existing crops; new scans and re-scans get straightened crops. No backfill script.
- The crop source stays whatever CROP_SOURCE selects today.
- The demo's crops ARE re-cut with the new geometry (re-run the demo assets builder, `scripts/demo/build-assets.demo.ts`, on the saved read) and the demo is rebuilt, so the published demo shows straightened crops. The crop-bytes limit in `scripts/demo/verify-export.ts` must still pass.
- No on-screen sign that a crop was straightened.

### Claude's Discretion
- The estimation method (e.g. projection-profile / edge-direction search over -25..25° on the padded region), its step size and its confidence rule for "no clear angle".
- Whether the tilt is stored on the spine row (a new column is allowed but not required).

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/server/images/crop.ts`: `normalizeBox`, `padBox`, `scaleBox`, `cropSpine` (sharp extract then `.rotate(ORIENTATION_ANGLE[orientation])`), `ORIENTATION_ANGLE`.
- `src/server/images/normalize.ts`: the upright raw RGB master (`image.upright`) and the vision JPEG.
- sharp is already a dependency: `.rotate(angle, { background })` handles arbitrary angles; raw pixel access is available for estimation. No new dependencies are needed.

### Established Patterns
- Pure geometry is unit-tested in Vitest (crop math tests sit next to crop.ts); never hit live APIs in tests.
- Boxes arrive as [x1, y1, x2, y2] vision-image pixels and are scaled to the crop source.

### Integration Points
- `src/server/jobs/handlers/scan-photo.ts` `cropDetections`: the only production caller of `cropSpine` (fresh scans, re-scans and reparse all go through it).
- `scripts/demo/build-assets.demo.ts`: mirrors the same loop for the demo (`pnpm demo:assets`, Vitest-run), then `node scripts/demo/build-demo.ts` rebuilds the demo.

</code_context>

<specifics>
## Specific Ideas

- The owner's complaint: "it's good, but is it possible that it can rotate the spine to be perfectly horizontal?" Success looks like a tilted spine's text running level in its crop with no slice of the neighbouring case visible at its corners.
- Demo: `fixtures/spike/cd-spines.heic` with the saved Opus/high read is the real tilted-shelf test photo.

</specifics>

<deferred>
## Deferred Ideas

- Re-cutting crops of spines scanned before this change (a free reparse-style script) — declined for now.

</deferred>
