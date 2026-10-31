import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  SPINE_MEDIA_KINDS,
  TEXT_ORIENTATIONS,
  VISION_MAX_EDGE,
  VISION_MAX_TOKENS,
} from '@/lib/vision-contract';
import { classifyVisionRun } from '@/server/vision/parse';
import {
  LAYOUTS,
  makeSyntheticShelf,
} from '../../../test/fixtures/vision/synthetic-shelf.mjs';
import { barScene, stackScene } from '../../../test/helpers/bar-scene';
import {
  type Box,
  cropSpine,
  cropStraight,
  cutSpine,
  normalizeBox,
  ORIENTATION_ANGLE,
  padAmounts,
  padBox,
  type Rgb,
  type StraightCut,
  scaleBox,
  sourceBox,
  straightCut,
} from './crop';
import { normalizeImage, type RawImage } from './normalize';

// Crop geometry (VIS-04, RESEARCH Pattern 5 and A4). Synthetic spines carry a
// red square at their reading-start end; an upright crop has it on the left.

const ROOT = path.resolve(import.meta.dirname, '../../..');
const W = 1449;
const H = 2576;

type Shelf = Awaited<ReturnType<typeof makeSyntheticShelf>>;

async function rawOf(jpeg: Buffer): Promise<RawImage> {
  const { data, info } = await sharp(jpeg)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: 3 };
}

/** Mean x of the red marker pixels as a fraction of the width, or null. */
async function markerX(webp: Buffer): Promise<number | null> {
  const { data, info } = await sharp(webp)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  let n = 0;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const i = (y * info.width + x) * 3;
      if (data[i] > 180 && data[i + 1] < 80 && data[i + 2] < 80) {
        sum += x;
        n += 1;
      }
    }
  }
  return n ? sum / n / info.width : null;
}

/** Two rotation fills that differ in every channel. */
const FILLS = [
  { r: 255, g: 0, b: 255 },
  { r: 0, g: 255, b: 0 },
] as const;

/**
 * Cuts twice, once per fill. Any fill pixel in the cut, even one blended
 * into content at the edge, makes the two outputs differ; with none they are
 * byte-identical. Returns the first cut and whether it is fill-free.
 */
async function withoutFill<T extends { webp: Buffer }>(
  cut: (fill: Rgb) => Promise<T | null>,
): Promise<{ crop: T; fillFree: boolean }> {
  const [a, b] = await Promise.all(FILLS.map((f) => cut(f)));
  if (!a || !b) throw new Error('no cut');
  return { crop: a, fillFree: a.webp.equals(b.webp) };
}

describe('ORIENTATION_ANGLE', () => {
  it('maps each text_orientation to the clockwise angle that makes it upright', () => {
    expect(ORIENTATION_ANGLE).toEqual({
      horizontal: 0,
      upside_down: 180,
      top_to_bottom: 270,
      bottom_to_top: 90,
    });
  });
});

describe('cropSpine on synthetic spines', () => {
  // Built in beforeAll, not at collection, so a failure belongs to a test.
  let shelf: Shelf;
  let raw: RawImage;
  beforeAll(async () => {
    shelf = await makeSyntheticShelf(LAYOUTS.tracerShelf);
    raw = await rawOf(shelf.jpeg);
  });

  it.each(TEXT_ORIENTATIONS)(
    '%s crop comes out horizontal with the start marker in the left third',
    async (orientation) => {
      const { truth, width, height } = shelf;
      const spine = truth.find((s) => s.orientation === orientation);
      expect(spine).toBeDefined();
      if (!spine) return;
      const box = normalizeBox(
        [spine.x1, spine.y1, spine.x2, spine.y2],
        width,
        height,
      );
      expect(box).not.toBeNull();
      if (!box) return;
      const region = scaleBox(
        padBox(box, width, height),
        { w: width, h: height },
        { w: width, h: height },
      );
      const crop = await cropSpine(raw, region, orientation);
      expect(crop.width).toBeGreaterThan(crop.height);
      const mx = await markerX(crop.webp);
      expect(mx).not.toBeNull();
      expect(mx as number).toBeLessThan(1 / 3);
    },
  );
});

describe('normalizeBox', () => {
  it('keeps coordinates exactly at 0 and exactly at the vision width and height', () => {
    expect(normalizeBox([0, 0, W, H], W, H)).toEqual({
      x1: 0,
      y1: 0,
      x2: W,
      y2: H,
    });
  });

  it('clamps coordinates beyond the image to its edges', () => {
    expect(normalizeBox([-5, -5, W + 9, H + 9], W, H)).toEqual({
      x1: 0,
      y1: 0,
      x2: W,
      y2: H,
    });
  });

  it('rounds with Math.round before clamping', () => {
    expect(normalizeBox([10.5, 2.4, 20.6, 30.5], W, H)).toEqual({
      x1: 11,
      y1: 2,
      x2: 21,
      y2: 31,
    });
    expect(normalizeBox([-0.4, 0, W + 0.4, 10], W, H)).toEqual({
      x1: 0,
      y1: 0,
      x2: W,
      y2: 10,
    });
  });

  it('returns null for a box that is zero-area, before or after clamping', () => {
    expect(normalizeBox([10, 10, 10, 50], W, H)).toBeNull();
    expect(normalizeBox([W + 1, 0, W + 9, 9], W, H)).toBeNull();
  });

  it('returns null for a box that is not four finite numbers', () => {
    for (const bad of [
      [1, 2, 3],
      [1, 2, 3, 4, 5],
      ['a', 0, 1, 1],
      [0, 0, Number.NaN, 5],
      [0, 0, Number.POSITIVE_INFINITY, 5],
      null,
      'box',
    ]) {
      expect(normalizeBox(bad, W, H)).toBeNull();
    }
  });
});

describe('scaleBox', () => {
  it('floors left/top and ceils right/bottom so a crop never loses spine pixels', () => {
    const box = { x1: 101, y1: 203, x2: 150, y2: 1999 };
    const from = { w: 1449, h: 2576 };
    const to = { w: 4536, h: 8064 };
    const r = scaleBox(box, from, to);
    const sx = to.w / from.w;
    const sy = to.h / from.h;
    expect(r.left).toBe(Math.floor(box.x1 * sx));
    expect(r.top).toBe(Math.floor(box.y1 * sy));
    expect(r.left + r.width).toBe(Math.ceil(box.x2 * sx));
    expect(r.top + r.height).toBe(Math.ceil(box.y2 * sy));
    expect(r.left).toBeLessThanOrEqual(box.x1 * sx);
    expect(r.left + r.width).toBeGreaterThanOrEqual(box.x2 * sx);
  });

  it('clamps the scaled region inside the target image', () => {
    const r = scaleBox(
      { x1: 0, y1: 0, x2: 1449, y2: 2576 },
      { w: 1449, h: 2576 },
      { w: 4536, h: 8064 },
    );
    expect(r).toEqual({ left: 0, top: 0, width: 4536, height: 8064 });
  });
});

describe('adjacent spines', () => {
  it('two touching boxes give two independent padded crops that overlap', async () => {
    const width = 400;
    const height = 300;
    const src = await rawOf(
      await sharp({
        create: {
          width,
          height,
          channels: 3,
          background: { r: 90, g: 90, b: 90 },
        },
      })
        .jpeg()
        .toBuffer(),
    );
    const a = normalizeBox([50, 20, 350, 60], width, height);
    const b = normalizeBox([50, 60, 350, 100], width, height);
    expect(a && b).toBeTruthy();
    if (!a || !b) return;
    const ra = scaleBox(
      padBox(a, width, height),
      { w: width, h: height },
      { w: width, h: height },
    );
    const rb = scaleBox(
      padBox(b, width, height),
      { w: width, h: height },
      { w: width, h: height },
    );
    // Overlap along y: a's padded bottom is below b's padded top.
    expect(ra.top + ra.height).toBeGreaterThan(rb.top);
    const ca = await cropSpine(src, ra, 'horizontal');
    const cb = await cropSpine(src, rb, 'horizontal');
    expect([ca.width, ca.height]).toEqual([ra.width, ra.height]);
    expect([cb.width, cb.height]).toEqual([rb.width, rb.height]);
  });
});

describe('recorded spike boxes', () => {
  const recordFile = path.join(
    ROOT,
    'test/fixtures/vision/spike/cd-spines.claude-opus-5-5.medium.json',
  );
  const photo = path.join(ROOT, 'fixtures/spike/cd-spines.heic');
  const record = JSON.parse(fs.readFileSync(recordFile, 'utf8'));
  const outcome = classifyVisionRun(record.run);
  const sentW: number = record.image.sentW;
  const sentH: number = record.image.sentH;

  it('every kept spine of the recorded run normalizes to a box inside the sent image', () => {
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const kept = outcome.result.spines.filter((s) =>
      SPINE_MEDIA_KINDS.includes(s.media_kind),
    );
    expect(kept.length).toBeGreaterThan(0);
    for (const s of kept) {
      const box = normalizeBox(s.bbox, sentW, sentH);
      expect(box).not.toBeNull();
      if (!box) continue;
      expect(box.x2).toBeLessThanOrEqual(sentW);
      expect(box.y2).toBeLessThanOrEqual(sentH);
    }
  });

  it.skipIf(!fs.existsSync(photo))(
    'straightened crops of the recorded boxes on the real photo read left to right and keep full thickness',
    async () => {
      if (!outcome.ok) throw new Error(outcome.detail);
      const norm = await normalizeImage(fs.readFileSync(photo), 'heic', {
        maxEdge: VISION_MAX_EDGE,
        maxTokens: VISION_MAX_TOKENS,
      });
      expect([norm.vision.width, norm.vision.height]).toEqual([sentW, sentH]);
      const { upright } = norm;
      const vision = { w: sentW, h: sentH };
      const kept = outcome.result.spines.filter((s) =>
        SPINE_MEDIA_KINDS.includes(s.media_kind),
      );
      let straightened = 0;
      for (const s of kept) {
        const box = normalizeBox(s.bbox, sentW, sentH);
        if (!box) continue;
        const crop = await cutSpine(upright, box, vision, s.text_orientation);
        expect(crop.width).toBeGreaterThan(crop.height);
        if (crop.tilt === null) continue;
        straightened += 1;
        expect(Math.abs(crop.tilt)).toBeLessThanOrEqual(5);
        // Band model guard: the rejected inversion would keep about 0.55.
        const today = await cropSpine(
          upright,
          scaleBox(padBox(box, sentW, sentH), vision, {
            w: upright.width,
            h: upright.height,
          }),
          s.text_orientation,
        );
        expect(crop.height).toBeGreaterThanOrEqual(0.8 * today.height);
      }
      expect(straightened).toBeGreaterThanOrEqual(10);
    },
    180_000,
  );
});

describe('sourceBox', () => {
  it('scales the unpadded box as exact floats', () => {
    const box = { x1: 101, y1: 203, x2: 150, y2: 1999 };
    const sx = 4536 / 1449;
    const sy = 8064 / 2576;
    expect(sourceBox(box, { w: 1449, h: 2576 }, { w: 4536, h: 8064 })).toEqual({
      x1: 101 * sx,
      y1: 203 * sy,
      x2: 150 * sx,
      y2: 1999 * sy,
    });
  });
});

describe('straightCut', () => {
  const SRC = 1000;

  /** Region inside the source; the tilted cut rectangle inside the region. */
  function expectContained(
    box: Box,
    tilt: number,
    cut: StraightCut,
    quarter: number,
  ) {
    const { region } = cut;
    expect(region.left).toBeGreaterThanOrEqual(0);
    expect(region.top).toBeGreaterThanOrEqual(0);
    expect(region.left + region.width).toBeLessThanOrEqual(SRC);
    expect(region.top + region.height).toBeLessThanOrEqual(SRC);
    const [pw, ph] =
      quarter === 90 || quarter === 270
        ? [cut.cutH, cut.cutW]
        : [cut.cutW, cut.cutH];
    const t = (tilt * Math.PI) / 180;
    const cx = (box.x1 + box.x2) / 2;
    const cy = (box.y1 + box.y2) / 2;
    for (const [x, y] of [
      [-pw / 2, -ph / 2],
      [pw / 2, -ph / 2],
      [pw / 2, ph / 2],
      [-pw / 2, ph / 2],
    ]) {
      const rx = cx + x * Math.cos(t) - y * Math.sin(t);
      const ry = cy + x * Math.sin(t) + y * Math.cos(t);
      expect(rx).toBeGreaterThanOrEqual(region.left);
      expect(rx).toBeLessThanOrEqual(region.left + region.width);
      expect(ry).toBeGreaterThanOrEqual(region.top);
      expect(ry).toBeLessThanOrEqual(region.top + region.height);
    }
  }

  it.each<
    [string, Box, number, (typeof TEXT_ORIENTATIONS)[number], StraightCut]
  >([
    [
      'horizontal at 2 degrees',
      { x1: 100, y1: 200, x2: 700, y2: 260 },
      2,
      'horizontal',
      {
        region: { left: 84, top: 178, width: 632, height: 104 },
        angle: 358,
        cutW: 624,
        cutH: 77,
      },
    ],
    [
      'upside down at 2 degrees',
      { x1: 100, y1: 200, x2: 700, y2: 260 },
      2,
      'upside_down',
      {
        region: { left: 84, top: 178, width: 632, height: 104 },
        angle: 178,
        cutW: 624,
        cutH: 77,
      },
    ],
    [
      'top to bottom at -3 degrees',
      { x1: 400, y1: 100, x2: 460, y2: 700 },
      -3,
      'top_to_bottom',
      {
        region: { left: 372, top: 84, width: 116, height: 632 },
        angle: 273,
        cutW: 624,
        cutH: 77,
      },
    ],
    [
      'bottom to top at -3 degrees',
      { x1: 400, y1: 100, x2: 460, y2: 700 },
      -3,
      'bottom_to_top',
      {
        region: { left: 372, top: 84, width: 116, height: 632 },
        angle: 93,
        cutW: 624,
        cutH: 77,
      },
    ],
    [
      'near the left edge drops the along padding',
      { x1: 14, y1: 200, x2: 614, y2: 260 },
      2,
      'horizontal',
      {
        region: { left: 10, top: 178, width: 608, height: 104 },
        angle: 358,
        cutW: 600,
        cutH: 77,
      },
    ],
    [
      'near the top edge drops both paddings',
      { x1: 100, y1: 15, x2: 700, y2: 75 },
      2,
      'horizontal',
      {
        region: { left: 97, top: 2, width: 606, height: 86 },
        angle: 358,
        cutW: 600,
        cutH: 59,
      },
    ],
  ])('%s', (_name, box, tilt, orientation, want) => {
    const cut = straightCut(box, tilt, orientation, SRC, SRC);
    expect(cut).toEqual(want);
    if (cut) expectContained(box, tilt, cut, ORIENTATION_ANGLE[orientation]);
  });

  it('returns null when even the unpadded cut leaves the image', () => {
    expect(
      straightCut(
        { x1: 100, y1: 5, x2: 700, y2: 65 },
        2,
        'horizontal',
        SRC,
        SRC,
      ),
    ).toBeNull();
  });

  it('keeps the band thickness: the cut is at least the box short side', () => {
    const cut = straightCut(
      { x1: 100, y1: 200, x2: 700, y2: 260 },
      2,
      'horizontal',
      SRC,
      SRC,
    );
    // The rejected inversion would give a thickness of 39.1 and cutH near 51.
    expect(cut?.cutH).toBe(77);
    expect(cut?.cutH as number).toBeGreaterThanOrEqual(60);
  });
});

describe('cutSpine', () => {
  for (const orientation of ['horizontal', 'top_to_bottom'] as const) {
    it.each([-18, 3, 12, 22])(
      `${orientation} at %s degrees is straightened with no fill`,
      async (angle) => {
        const { raw, box, size } = await barScene(
          angle,
          orientation !== 'horizontal',
        );
        const { crop, fillFree } = await withoutFill((fill) =>
          cutSpine(raw, box, size, orientation, { fill }),
        );
        expect(crop.tilt).not.toBeNull();
        expect(Math.abs((crop.tilt as number) - angle)).toBeLessThanOrEqual(
          0.5,
        );
        expect(fillFree).toBe(true);
      },
    );
  }

  it.each([
    [30, 3],
    [30, 5],
    [30, 8],
    [45, 5],
    [45, 8],
  ])(
    'a %s px spine in a packed stack at %s degrees is straightened',
    async (thickness, angle) => {
      const { raw, box, size } = await stackScene(angle, thickness);
      const crop = await cutSpine(raw, box, size, 'horizontal');
      expect(crop.tilt).not.toBeNull();
      expect(Math.abs((crop.tilt as number) - angle)).toBeLessThanOrEqual(0.5);
    },
  );

  it('pads a straightened spine as today, in vision pixels, when the source is larger', async () => {
    // A 32 px source spine seen at half size: 16 vision px thick, so today's
    // across padding is the 3 px floor in vision pixels, 6 source px.
    const { raw, box } = await stackScene(5, 32);
    const vision = { w: raw.width / 2, h: raw.height / 2 };
    const vbox = {
      x1: box.x1 / 2,
      y1: box.y1 / 2,
      x2: box.x2 / 2,
      y2: box.y2 / 2,
    };
    expect(padAmounts(vbox.x2 - vbox.x1, vbox.y2 - vbox.y1).across).toBe(3);
    const crop = await cutSpine(raw, vbox, vision, 'horizontal');
    expect(crop.tilt).not.toBeNull();
    const c = Math.cos(((crop.tilt as number) * Math.PI) / 180);
    expect(crop.height).toBe(Math.floor(32 * c + 2 * 6));
  });

  let tilted: Shelf;
  let tiltedRaw: RawImage;
  beforeAll(async () => {
    tilted = await makeSyntheticShelf(LAYOUTS.tiltedShelf);
    tiltedRaw = await rawOf(tilted.jpeg);
  });

  it.each(TEXT_ORIENTATIONS)(
    'a tilted %s spine is straightened and reads left to right',
    async (orientation) => {
      const { truth, width, height } = tilted;
      const spine = truth.find((s) => s.orientation === orientation);
      expect(spine).toBeDefined();
      if (!spine) return;
      const box = normalizeBox(
        [spine.x1, spine.y1, spine.x2, spine.y2],
        width,
        height,
      );
      if (!box) throw new Error('no box');
      const size = { w: width, h: height };
      const src = tiltedRaw;
      const { crop, fillFree } = await withoutFill((fill) =>
        cutSpine(src, box, size, orientation, { fill }),
      );
      expect(crop.tilt).not.toBeNull();
      expect(fillFree).toBe(true);
      expect(
        Math.abs((crop.tilt as number) - (spine.tilt ?? 0)),
      ).toBeLessThanOrEqual(0.5);
      expect(crop.width).toBeGreaterThan(crop.height);
      expect((await markerX(crop.webp)) as number).toBeLessThan(1 / 3);
    },
  );

  it('the fill check sees fill when a cut reaches the rotated corners', async () => {
    const { raw, box } = await barScene(12, false);
    const cut = straightCut(box, 12, 'horizontal', raw.width, raw.height);
    if (!cut) throw new Error('no cut');
    // Ask for the whole rotated canvas, corners and all.
    const c = Math.cos((12 * Math.PI) / 180);
    const s = Math.sin((12 * Math.PI) / 180);
    const { width: rw, height: rh } = cut.region;
    const wide = {
      ...cut,
      cutW: Math.floor(rw * c + rh * s),
      cutH: Math.floor(rw * s + rh * c),
    };
    const { fillFree } = await withoutFill((fill) =>
      cropStraight(raw, wide, fill),
    );
    expect(fillFree).toBe(false);
  });

  it('cuts every axis-aligned tracer spine byte-identically to today', async () => {
    const shelf = await makeSyntheticShelf(LAYOUTS.tracerShelf);
    const raw = await rawOf(shelf.jpeg);
    const size = { w: shelf.width, h: shelf.height };
    for (const s of shelf.truth) {
      const box = normalizeBox([s.x1, s.y1, s.x2, s.y2], size.w, size.h);
      if (!box) throw new Error('no box');
      const crop = await cutSpine(raw, box, size, s.orientation);
      const today = await cropSpine(
        raw,
        scaleBox(padBox(box, size.w, size.h), size, size),
        s.orientation,
      );
      expect(crop.tilt).toBeNull();
      expect(crop.webp.equals(today.webp)).toBe(true);
    }
  });
});

/** Pure-green neighbour pixels in a webp crop. */
async function neighbourPixels(webp: Buffer): Promise<number> {
  const { data, info } = await sharp(webp)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let n = 0;
  for (let i = 0; i < info.width * info.height * 3; i += 3) {
    if (data[i] < 60 && data[i + 1] > 200 && data[i + 2] < 60) n += 1;
  }
  return n;
}

describe('tilted spine between neighbours', () => {
  // A 600x60 spine with pure-green neighbours 20 px off each long side,
  // more than the 9 px across padding, all turned 12 degrees.
  async function neighbourScene(angle: number) {
    const svg = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900">',
      '<rect width="900" height="900" fill="#808080"/>',
      `<g transform="rotate(${angle} 450 450)">`,
      '<rect x="150" y="340" width="600" height="60" fill="#00ff00"/>',
      '<rect x="150" y="420" width="600" height="60" fill="#c04040"/>',
      '<rect x="170" y="430" width="40" height="40" fill="#f0f0f0"/>',
      '<rect x="230" y="440" width="400" height="20" fill="#3050c0"/>',
      '<rect x="150" y="500" width="600" height="60" fill="#00ff00"/>',
      '</g></svg>',
    ].join('');
    const { data, info } = await sharp(Buffer.from(svg))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const raw: RawImage = {
      data,
      width: info.width,
      height: info.height,
      channels: 3,
    };
    const box = { x1: 150, y1: 420, x2: 750, y2: 480 };
    return { raw, box, size: { w: info.width, h: info.height } };
  }

  it('the straightened cut has no neighbour colour and no fill; today cut does have neighbour colour', async () => {
    const { raw, box, size } = await neighbourScene(12);
    expect(padAmounts(600, 60).across).toBeLessThan(20);
    const { crop, fillFree } = await withoutFill((fill) =>
      cutSpine(raw, box, size, 'horizontal', { fill }),
    );
    expect(crop.tilt).not.toBeNull();
    expect(fillFree).toBe(true);
    expect(await neighbourPixels(crop.webp)).toBe(0);
    // Control: today's axis-aligned padded cut of the same box.
    const today = await cropSpine(
      raw,
      scaleBox(padBox(box, size.w, size.h), size, size),
      'horizontal',
    );
    expect(await neighbourPixels(today.webp)).toBeGreaterThan(100);
  });
});
