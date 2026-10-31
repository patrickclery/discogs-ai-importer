import 'server-only';
import sharp from 'sharp';
import type { TextOrientation } from '@/lib/vision-contract';
import { estimateTilt, type TiltEstimate, trustedTilt } from './tilt';

// Crop geometry (RESEARCH Pattern 5). Boxes arrive in vision-image pixels as
// [x1, y1, x2, y2]. They are normalized, padded, scaled to the crop source,
// extracted and then rotated so the spine text reads left to right.

export type Box = { x1: number; y1: number; x2: number; y2: number };
export type Region = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/**
 * Clockwise sharp rotation that makes the glyphs upright. top_to_bottom text
 * (tops facing right) needs a quarter turn counter-clockwise, i.e. 270.
 */
export const ORIENTATION_ANGLE: Record<TextOrientation, 0 | 90 | 180 | 270> = {
  horizontal: 0,
  upside_down: 180,
  top_to_bottom: 270,
  bottom_to_top: 90,
};

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** A valid integer box inside the vision image, or null. */
export function normalizeBox(
  raw: unknown,
  visionW: number,
  visionH: number,
): Box | null {
  if (!Array.isArray(raw) || raw.length !== 4) return null;
  if (!raw.every((n) => typeof n === 'number' && Number.isFinite(n))) {
    return null;
  }
  const [a, b, c, d] = (raw as number[]).map(Math.round);
  const x1 = clamp(Math.min(a, c), 0, visionW);
  const x2 = clamp(Math.max(a, c), 0, visionW);
  const y1 = clamp(Math.min(b, d), 0, visionH);
  const y2 = clamp(Math.max(b, d), 0, visionH);
  if (x2 - x1 <= 0 || y2 - y1 <= 0) return null;
  return { x1, y1, x2, y2 };
}

/**
 * Today's padding of a w x h vision box: 15% of the short side (at least
 * 3 px) across the short axis and 2% of the long side along the long axis.
 */
export function padAmounts(
  w: number,
  h: number,
): { across: number; along: number } {
  return {
    across: Math.max(3, Math.round(Math.min(w, h) * 0.15)),
    along: Math.round(Math.max(w, h) * 0.02),
  };
}

/** Pads a vision box by padAmounts, then clamps it to the image. */
export function padBox(box: Box, visionW: number, visionH: number): Box {
  const w = box.x2 - box.x1;
  const h = box.y2 - box.y1;
  const { across, along } = padAmounts(w, h);
  const [px, py] = w <= h ? [across, along] : [along, across];
  return {
    x1: clamp(box.x1 - px, 0, visionW),
    y1: clamp(box.y1 - py, 0, visionH),
    x2: clamp(box.x2 + px, 0, visionW),
    y2: clamp(box.y2 + py, 0, visionH),
  };
}

/** Maps a box between two frames of the same image (floor/ceil outward). */
export function scaleBox(
  box: Box,
  from: { w: number; h: number },
  to: { w: number; h: number },
): Region {
  const sx = to.w / from.w;
  const sy = to.h / from.h;
  const left = clamp(Math.floor(box.x1 * sx), 0, to.w - 1);
  const top = clamp(Math.floor(box.y1 * sy), 0, to.h - 1);
  const right = clamp(Math.ceil(box.x2 * sx), left + 1, to.w);
  const bottom = clamp(Math.ceil(box.y2 * sy), top + 1, to.h);
  return { left, top, width: right - left, height: bottom - top };
}

/** Extracts the region from a raw RGB source, then rotates it upright. */
export async function cropSpine(
  source: { data: Buffer; width: number; height: number; channels: 3 },
  region: Region,
  orientation: TextOrientation,
): Promise<{ webp: Buffer; width: number; height: number }> {
  const { data, info } = await sharp(source.data, {
    raw: {
      width: source.width,
      height: source.height,
      channels: source.channels,
    },
  })
    .extract(region)
    .rotate(ORIENTATION_ANGLE[orientation])
    .webp({ quality: 85 })
    .toBuffer({ resolveWithObject: true });
  return { webp: data, width: info.width, height: info.height };
}

type RawSource = { data: Buffer; width: number; height: number; channels: 3 };

export type Rgb = { r: number; g: number; b: number };
/** Background of the straightening rotation in production. */
export const ROTATION_FILL: Rgb = { r: 0, g: 0, b: 0 };

/**
 * Maps a box between two frames as floats with no rounding, so the centre
 * of a straightened cut is not biased by scaleBox's outward rounding
 * (RESEARCH Pitfall 7).
 */
export function sourceBox(
  box: Box,
  from: { w: number; h: number },
  to: { w: number; h: number },
): Box {
  const sx = to.w / from.w;
  const sy = to.h / from.h;
  return { x1: box.x1 * sx, y1: box.y1 * sy, x2: box.x2 * sx, y2: box.y2 * sy };
}

/**
 * A straightened cut: the source region to extract, the ONE combined
 * clockwise rotation (tilt correction plus the ORIENTATION_ANGLE turn) and
 * the size of the centred cut taken from the rotated canvas.
 */
export type StraightCut = {
  region: Region;
  angle: number;
  cutW: number;
  cutH: number;
};

/**
 * Geometry of a straightened cut for an unpadded box in source pixels and a
 * clockwise tilt in degrees, or null when it cannot be cut cleanly.
 *
 * Band model: Claude's boxes are thickness bands that tile the stack, not
 * bounding boxes of the tilted case, so the spine thickness is S * cos|tilt|
 * and its length is L (S and L are the box's short and long sides). The
 * rotated-rectangle inversion (S*cos - L*sin) / cos(2*tilt) is rejected: it
 * halves real spines (60 to 30 px on cd-spines, RESEARCH Pitfall 1).
 *
 * Padding is today's (padAmounts), given in source pixels. cutSpine passes
 * padBox's vision-pixel amounts scaled to the source, so the 3 px floor is
 * 3 vision pixels as today; the default computes them from this box, which
 * is the same thing when source and vision frames match. The padding is
 * dropped (along first, then across) for a box near the photo edge. The
 * region is the bounding box of the padded cut rotated about the box centre
 * plus a 2 px margin, and the cut size is floored, so no fill colour from
 * the rotation ever reaches the cut.
 */
export function straightCut(
  box: Box,
  tilt: number,
  orientation: TextOrientation,
  srcW: number,
  srcH: number,
  pad: { across: number; along: number } = padAmounts(
    box.x2 - box.x1,
    box.y2 - box.y1,
  ),
): StraightCut | null {
  const w = box.x2 - box.x1;
  const h = box.y2 - box.y1;
  const horizontal = w > h;
  const L = Math.max(w, h);
  const S = Math.min(w, h);
  const c = Math.cos(Math.abs(tilt) * (Math.PI / 180));
  const s = Math.sin(Math.abs(tilt) * (Math.PI / 180));
  const t = S * c;
  const l = L;
  const cx = (box.x1 + box.x2) / 2;
  const cy = (box.y1 + box.y2) / 2;
  // Edge fit (RESEARCH Pitfall 6): full padding, then no along padding,
  // then no padding at all. Never clamp: that would let fill or a skewed
  // cut through, so a box that still does not fit is cut as today.
  const pads: Array<[number, number]> = [
    [pad.across, pad.along],
    [pad.across, 0],
    [0, 0],
  ];
  let fit: { a: number; b: number; region: Region } | null = null;
  for (const [across, along] of pads) {
    const a = l / 2 + along;
    const b = t / 2 + across;
    const ex = horizontal ? a * c + b * s : b * c + a * s;
    const ey = horizontal ? a * s + b * c : b * s + a * c;
    const left = Math.floor(cx - ex - 2);
    const top = Math.floor(cy - ey - 2);
    const right = Math.ceil(cx + ex + 2);
    const bottom = Math.ceil(cy + ey + 2);
    if (left < 0 || top < 0 || right > srcW || bottom > srcH) continue;
    const region = { left, top, width: right - left, height: bottom - top };
    fit = { a, b, region };
    break;
  }
  if (!fit) return null;
  const { a, b, region } = fit;
  const quarter = ORIENTATION_ANGLE[orientation];
  const angle = (((quarter - tilt) % 360) + 360) % 360;
  let [cutW, cutH] = horizontal
    ? [Math.floor(2 * a), Math.floor(2 * b)]
    : [Math.floor(2 * b), Math.floor(2 * a)];
  if (quarter === 90 || quarter === 270) [cutW, cutH] = [cutH, cutW];
  const values = [angle, cutW, cutH, ...Object.values(region)];
  if (!values.every(Number.isFinite) || cutW < 1 || cutH < 1) return null;
  return { region, angle, cutW, cutH };
}

/** Long edge of the greyscale downscale the tilt is estimated on. */
export const TILT_EST_MAX_EDGE = 512;
/**
 * The downscale keeps at least this many pixels across the spine. A thin
 * spine in a packed shelf squeezed to 11 to 21 px across reads as 0 degrees.
 */
export const TILT_EST_MIN_SHORT = 64;
/** Hard cap on the downscale's long edge, so the estimate stays cheap. */
export const TILT_EST_LONG_CAP = 2048;

/**
 * Scale of the tilt-estimation downscale: a 512 px long edge, raised so the
 * short side keeps TILT_EST_MIN_SHORT px, never past the long-edge cap and
 * never upscaled.
 */
export function tiltEstScale(region: Region): number {
  const long = Math.max(region.width, region.height);
  const short = Math.min(region.width, region.height);
  return Math.min(
    1,
    Math.max(TILT_EST_MAX_EDGE / long, TILT_EST_MIN_SHORT / short),
    TILT_EST_LONG_CAP / long,
  );
}

/** Estimates the tilt of the spine in a source region (see tilt.ts). */
export async function estimateRegionTilt(
  source: RawSource,
  region: Region,
  horizontal: boolean,
): Promise<TiltEstimate | null> {
  const scale = tiltEstScale(region);
  const { data, info } = await sharp(source.data, {
    raw: {
      width: source.width,
      height: source.height,
      channels: source.channels,
    },
  })
    .extract(region)
    .resize(
      Math.max(1, Math.round(region.width * scale)),
      Math.max(1, Math.round(region.height * scale)),
      { fit: 'fill' },
    )
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let gray = new Uint8Array(data.buffer, data.byteOffset, data.length);
  if (info.channels !== 1) {
    const one = new Uint8Array(info.width * info.height);
    for (let i = 0; i < one.length; i += 1) one[i] = gray[i * info.channels];
    gray = one;
  }
  return estimateTilt(gray, info.width, info.height, horizontal);
}

/**
 * Cuts a StraightCut from a raw source: extract the region, rotate it ONCE
 * by the combined angle (sharp keeps only the last rotate of a pipeline,
 * RESEARCH Pitfall 2), then take the centred cut from the exact rotated
 * size in a second pipeline. Null when the cut does not fit. `fill` is the
 * rotation background; it never reaches a correct cut, and tests pass a
 * colour found nowhere else to prove it.
 */
export async function cropStraight(
  source: RawSource,
  cut: StraightCut,
  fill: Rgb = ROTATION_FILL,
): Promise<{ webp: Buffer; width: number; height: number } | null> {
  const { region } = cut;
  if (
    region.left < 0 ||
    region.top < 0 ||
    region.left + region.width > source.width ||
    region.top + region.height > source.height
  ) {
    return null;
  }
  const rot = await sharp(source.data, {
    raw: {
      width: source.width,
      height: source.height,
      channels: source.channels,
    },
  })
    .extract(region)
    .rotate(cut.angle, { background: fill })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const left = Math.round((rot.info.width - cut.cutW) / 2);
  const top = Math.round((rot.info.height - cut.cutH) / 2);
  if (
    left < 0 ||
    top < 0 ||
    left + cut.cutW > rot.info.width ||
    top + cut.cutH > rot.info.height
  ) {
    return null;
  }
  const { data, info } = await sharp(rot.data, {
    raw: {
      width: rot.info.width,
      height: rot.info.height,
      channels: rot.info.channels,
    },
  })
    .extract({ left, top, width: cut.cutW, height: cut.cutH })
    .webp({ quality: 85 })
    .toBuffer({ resolveWithObject: true });
  return { webp: data, width: info.width, height: info.height };
}

/**
 * The single crop entry both production callers use (the scan job and the
 * demo builder). A vision box is straightened when its region shows a
 * trusted tilt (see trustedTilt) and the straightened cut fits inside the
 * source. Otherwise it is cut exactly as today, from the padded region:
 * no clear angle, a tilt under 1 or at the 25 degree edge, or a box too
 * close to the photo edge for a clean rotated cut.
 */
export async function cutSpine(
  source: RawSource,
  box: Box,
  vision: { w: number; h: number },
  orientation: TextOrientation,
  opts: { fill?: Rgb } = {},
): Promise<{
  webp: Buffer;
  width: number;
  height: number;
  tilt: number | null;
}> {
  const to = { w: source.width, h: source.height };
  const region = scaleBox(padBox(box, vision.w, vision.h), vision, to);
  const horizontal = box.x2 - box.x1 > box.y2 - box.y1;
  const tilt = trustedTilt(
    await estimateRegionTilt(source, region, horizontal),
  );
  if (tilt !== null) {
    // Today's padding in vision pixels, scaled to the source per axis.
    const p = padAmounts(box.x2 - box.x1, box.y2 - box.y1);
    const sx = to.w / vision.w;
    const sy = to.h / vision.h;
    const cut = straightCut(
      sourceBox(box, vision, to),
      tilt,
      orientation,
      source.width,
      source.height,
      {
        across: p.across * (horizontal ? sy : sx),
        along: p.along * (horizontal ? sx : sy),
      },
    );
    const crop = cut ? await cropStraight(source, cut, opts.fill) : null;
    if (crop) return { ...crop, tilt };
  }
  return { ...(await cropSpine(source, region, orientation)), tilt: null };
}
