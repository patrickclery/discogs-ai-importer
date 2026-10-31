import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  LAYOUTS,
  makeSyntheticShelf,
} from '../../../test/fixtures/vision/synthetic-shelf.mjs';
import { barScene } from '../../../test/helpers/bar-scene';
import { estimateRegionTilt, normalizeBox, padBox, scaleBox } from './crop';
import { estimateTilt, type TiltEstimate, trustedTilt } from './tilt';

// The tilt estimator's contract (Phase 8, RESEARCH Pattern 1 and the
// calibrated confidence rule): true angles on synthetic spines, no trusted
// angle on noise, blank, over-range or axis-aligned regions.

/** Small deterministic PRNG (mulberry32), as in synthetic-shelf.mjs. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function sceneEstimate(
  angle: number,
  vertical: boolean,
): Promise<TiltEstimate | null> {
  const { raw, box, size } = await barScene(angle, vertical);
  const region = scaleBox(padBox(box, size.w, size.h), size, size);
  return estimateRegionTilt(raw, region, !vertical);
}

const est = (over: Partial<TiltEstimate>): TiltEstimate => ({
  tilt: 5,
  drop: 0.5,
  rival: 0.5,
  atEdge: false,
  ...over,
});

describe('trustedTilt', () => {
  it.each<[string, TiltEstimate | null, number | null]>([
    ['a clear 5 degree tilt', est({}), 5],
    ['every boundary inclusive', est({ tilt: -1, drop: 0.12, rival: 0.9 }), -1],
    ['a tilt under 1 degree', est({ tilt: 0.9 }), null],
    ['a best angle at the range edge', est({ atEdge: true }), null],
    ['a flat peak (drop 0.11)', est({ drop: 0.11 }), null],
    ['a strong rival (0.91)', est({ rival: 0.91 }), null],
    ['a NaN tilt', est({ tilt: Number.NaN }), null],
    ['an infinite tilt', est({ tilt: Number.POSITIVE_INFINITY }), null],
    ['no estimate', null, null],
  ])('%s', (_name, input, want) => {
    expect(trustedTilt(input)).toBe(want);
  });
});

describe('estimateTilt on a tilted synthetic spine', () => {
  const angles = [-20, -3.3, 1.2, 8, 17.5];
  for (const vertical of [false, true]) {
    it.each(angles)(
      `${vertical ? 'vertical' : 'horizontal'} at %s degrees is found within 0.5`,
      async (angle) => {
        const e = await sceneEstimate(angle, vertical);
        expect(e).not.toBeNull();
        if (!e) return;
        expect(Math.abs(e.tilt - angle)).toBeLessThanOrEqual(0.5);
        expect(e.drop).toBeGreaterThanOrEqual(0.12);
        expect(e.rival).toBeLessThanOrEqual(0.9);
        expect(e.atEdge).toBe(false);
        expect(trustedTilt(e)).toBe(e.tilt);
      },
    );
  }

  it.each([false, true])(
    'a 30 degree tilt (vertical %s) lands at the range edge and is not trusted',
    async (vertical) => {
      const e = await sceneEstimate(30, vertical);
      expect(e?.atEdge).toBe(true);
      expect(trustedTilt(e)).toBeNull();
    },
  );

  it.each([false, true])(
    'a -35 degree tilt (vertical %s) is not trusted',
    async (vertical) => {
      expect(trustedTilt(await sceneEstimate(-35, vertical))).toBeNull();
    },
  );
});

describe('estimateTilt options', () => {
  async function sceneGray(angle: number) {
    const { raw } = await barScene(angle, false);
    const { data, info } = await sharp(raw.data, {
      raw: { width: raw.width, height: raw.height, channels: 3 },
    })
      .resize(300, 300)
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    return { gray: new Uint8Array(data), w: info.width, h: info.height };
  }

  it('flags the range edge when the coarse step skips +range itself', async () => {
    // coarse 0.6 samples -25 .. 24.8; a 30 degree bar peaks at 24.8.
    const { gray, w, h } = await sceneGray(30);
    const e = estimateTilt(gray, w, h, true, { coarse: 0.6 });
    expect(e?.atEdge).toBe(true);
    expect(trustedTilt(e)).toBeNull();
  });

  it('a keep of 1 or more keeps no points instead of reading past the end', async () => {
    const { gray, w, h } = await sceneGray(8);
    expect(estimateTilt(gray, w, h, true, { keep: 1 })).toBeNull();
    expect(estimateTilt(gray, w, h, true, { keep: 0.5 })).not.toBeNull();
  });
});

describe('estimateTilt with no clear angle', () => {
  it.each([1, 2, 3])('seeded noise (seed %s) is not trusted', (seed) => {
    const w = 300;
    const h = 80;
    const rand = mulberry32(seed);
    const gray = new Uint8Array(w * h);
    for (let i = 0; i < gray.length; i += 1) {
      gray[i] = Math.floor(rand() * 256);
    }
    const e = estimateTilt(gray, w, h, true);
    expect(e).not.toBeNull();
    expect(e?.drop as number).toBeLessThan(0.12);
    expect(trustedTilt(e)).toBeNull();
  });

  it('a blank region has no strong points and gives no estimate', () => {
    expect(
      estimateTilt(new Uint8Array(300 * 80).fill(128), 300, 80, true),
    ).toBe(null);
  });
});

describe('estimateTilt on axis-aligned shelves', () => {
  it.each([
    'calibrationPortrait',
    'calibrationLandscape',
    'calibrationHeavy',
    'tracerShelf',
  ] as const)(
    'every %s spine reads under 1 degree, so it is cut as today',
    async (name) => {
      const shelf = await makeSyntheticShelf(LAYOUTS[name]);
      const { data, info } = await sharp(shelf.jpeg)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const raw = {
        data,
        width: info.width,
        height: info.height,
        channels: 3 as const,
      };
      const size = { w: shelf.width, h: shelf.height };
      for (const s of shelf.truth) {
        const box = normalizeBox([s.x1, s.y1, s.x2, s.y2], size.w, size.h);
        expect(box).not.toBeNull();
        if (!box) continue;
        const region = scaleBox(padBox(box, size.w, size.h), size, size);
        const e = await estimateRegionTilt(
          raw,
          region,
          box.x2 - box.x1 > box.y2 - box.y1,
        );
        expect(e).not.toBeNull();
        expect(Math.abs(e?.tilt as number)).toBeLessThan(1);
        expect(trustedTilt(e)).toBeNull();
      }
    },
    60_000,
  );
});
