// Spine tilt estimation (Phase 8, RESEARCH Pattern 1). Pure, no sharp: the
// caller hands in a greyscale downscale of today's padded spine region.
//
// Method: a projection-profile search on Sobel gradient energy. For each
// candidate angle, every strong-gradient pixel is projected onto the normal
// across the spine and binned, weighted by the gradient component along that
// normal. At the true angle the case edges and text baselines fall into a few
// bins, so sum(bin^2) / sum(bin)^2 peaks. A 1 degree coarse search over the
// range is refined in 0.1 degree steps, clamped to the range.
//
// Sign convention: tilt is the CLOCKWISE angle, in y-down image coordinates,
// of the spine's long axis from the image x axis (horizontal spine) or y axis
// (vertical spine), the same sense as sharp rotate() and SVG rotate(). A
// horizontal spine whose right end sits lower has a positive tilt; straighten
// it with a rotation of -tilt.
//
// The structure tensor (double-angle Sobel orientation) was rejected: printed
// text gave it spurious angles of +-10 to 12 degrees on real spines, where the
// profile varied smoothly between -3 and +3.

const DEG = Math.PI / 180;

/** Largest tilt the search covers; a best angle at this edge is not trusted. */
export const TILT_RANGE_DEG = 25;
/** Tilts smaller than this are ignored (the crop is cut as today). */
export const TILT_MIN_DEG = 1;
/** Minimum local peak sharpness for a trusted angle. */
export const TILT_MIN_DROP = 0.12;
/** Maximum score of a distant rival angle, relative to the peak. */
export const TILT_MAX_RIVAL = 0.9;

/**
 * tilt in degrees (one decimal); drop = 1 - best score at +-2 degrees over
 * the peak; rival = best coarse score more than 3 degrees away over the peak;
 * atEdge = the coarse best sat within half a coarse step of the range limit.
 */
export type TiltEstimate = {
  tilt: number;
  drop: number;
  rival: number;
  atEdge: boolean;
};

/**
 * Estimates the tilt of a spine in a w x h greyscale buffer, or null when
 * the region is too small or has fewer than minPoints strong edge points.
 */
export function estimateTilt(
  gray: Uint8Array,
  w: number,
  h: number,
  horizontal: boolean,
  opts: {
    range?: number;
    coarse?: number;
    fine?: number;
    keep?: number;
    minPoints?: number;
  } = {},
): TiltEstimate | null {
  const {
    range = TILT_RANGE_DEG,
    coarse = 1,
    fine = 0.1,
    keep = 0.5,
    minPoints = 50,
  } = opts;
  if (w < 3 || h < 3) return null;
  const n = w * h;
  const gx = new Float32Array(n);
  const gy = new Float32Array(n);
  const mag = new Float32Array(n);
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = y * w + x;
      const a = gray[i - w - 1];
      const b = gray[i - w];
      const c = gray[i - w + 1];
      const d = gray[i - 1];
      const f = gray[i + 1];
      const g = gray[i + w - 1];
      const k = gray[i + w];
      const m = gray[i + w + 1];
      gx[i] = c + 2 * f + m - a - 2 * d - g;
      gy[i] = g + 2 * k + m - a - 2 * b - c;
      mag[i] = Math.hypot(gx[i], gy[i]);
    }
  }
  // keep is a quantile: clamp it so the index stays inside the array.
  const q = Math.min(Math.max(keep, 0), 1 - 1 / n);
  const thr = Float32Array.from(mag).sort()[Math.floor(n * q)];

  // Strong points, centred on the region.
  const px: number[] = [];
  const py: number[] = [];
  const qx: number[] = [];
  const qy: number[] = [];
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = y * w + x;
      if (mag[i] > thr && mag[i] > 0) {
        px.push(x - w / 2);
        py.push(y - h / 2);
        qx.push(gx[i]);
        qy.push(gy[i]);
      }
    }
  }
  if (px.length < minPoints) return null;

  const R = Math.ceil(Math.hypot(w, h) / 2) + 2;
  const bins = new Float64Array(2 * R + 1);
  const score = (deg: number): number => {
    const t = deg * DEG;
    const ux = horizontal ? Math.cos(t) : -Math.sin(t);
    const uy = horizontal ? Math.sin(t) : Math.cos(t);
    const nx = -uy; // normal = across the spine
    const ny = ux;
    bins.fill(0);
    let tot = 0;
    for (let j = 0; j < px.length; j += 1) {
      const wt = Math.abs(qx[j] * nx + qy[j] * ny);
      bins[Math.round(px[j] * nx + py[j] * ny) + R] += wt;
      tot += wt;
    }
    let s = 0;
    for (const v of bins) s += v * v;
    return tot ? s / (tot * tot) : 0;
  };

  // Coarse search with integer stepping (no float accumulation).
  const coarseScores: Array<[number, number]> = [];
  let best = -range;
  let bestScore = -1;
  const steps = Math.round((2 * range) / coarse);
  for (let i = 0; i <= steps; i += 1) {
    const deg = -range + i * coarse;
    const s = score(deg);
    coarseScores.push([deg, s]);
    if (s > bestScore) {
      bestScore = s;
      best = deg;
    }
  }
  // Within half a coarse step of the limit: a step that does not divide the
  // range evenly never samples +-range itself.
  const atEdge = Math.abs(best) >= range - coarse / 2;

  // Fine search around the coarse best, clamped to the range (Pitfall 4).
  let fineBest = best;
  let fineScore = -1;
  for (let j = -10; j <= 10; j += 1) {
    const deg = best + j * fine;
    if (deg < -range || deg > range) continue;
    const s = score(deg);
    if (s > fineScore) {
      fineScore = s;
      fineBest = deg;
    }
  }
  const tilt = Math.round(fineBest * 10) / 10;
  const sT = score(tilt);
  const drop = sT > 0 ? 1 - Math.max(score(tilt - 2), score(tilt + 2)) / sT : 0;
  let far = 0;
  for (const [deg, s] of coarseScores) {
    if (Math.abs(deg - tilt) > 3 && s > far) far = s;
  }
  const rival = sT > 0 ? far / sT : 0;
  return { tilt, drop, rival, atEdge };
}

/**
 * The tilt to straighten by, or null to cut as today. The estimate must be
 * finite, off the range edge, at least TILT_MIN_DEG, and show a clear angle:
 * - drop (local peak sharpness: 1 minus the best score at +-2 degrees over
 *   the peak) at least TILT_MIN_DROP;
 * - rival (the best coarse score more than 3 degrees away, over the peak) at
 *   most TILT_MAX_RIVAL.
 * Both boundaries are inclusive. Peak/median is NOT used: correct real tilts
 * scored 1.5 to 3 while noise scored 1.9 (RESEARCH Pitfall 5). The thresholds
 * were calibrated on cd-spines, its rotations, noise and non-spine patches
 * (RESEARCH A1). With no clear angle the crop is cut as today; Claude is
 * never asked.
 */
export function trustedTilt(est: TiltEstimate | null): number | null {
  if (!est) return null;
  const { tilt, drop, rival } = est;
  if (![tilt, drop, rival].every(Number.isFinite) || est.atEdge) return null;
  if (Math.abs(tilt) < TILT_MIN_DEG) return null;
  if (drop < TILT_MIN_DROP || rival > TILT_MAX_RIVAL) return null;
  return tilt;
}
