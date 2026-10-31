// Phase 8 tilt report (RESEARCH Open Question 1). Developer-run, never part
// of `pnpm test`. Always pass the file path: the spike config also holds the
// live-call vision spike.
//
//   npx vitest run --config vitest.spike.config.ts scripts/spike/tilt-report.spike.ts
//
// Makes no Claude calls. It re-cuts every saved Opus/high real-photo read
// with cutSpine and checks the drop/rival thresholds (assumption A1) and the
// band model (A2): every straightened crop tilts 1 to 25 degrees and keeps at
// least 80% of today's crop height. Before/after montages for the owner's UAT
// go to fixtures/spike/out/tilt-report/<photo>.png (gitignored).
import fs from 'node:fs';
import path from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import { expect, it } from 'vitest';
import {
  SPINE_MEDIA_KINDS,
  VISION_MAX_EDGE,
  VISION_MAX_TOKENS,
} from '@/lib/vision-contract';
import {
  cropSpine,
  cutSpine,
  estimateRegionTilt,
  normalizeBox,
  padBox,
  scaleBox,
} from '@/server/images/crop';
import { cropSourceFor, normalizeImage } from '@/server/images/normalize';
import {
  TILT_MIN_DEG,
  TILT_RANGE_DEG,
  trustedTilt,
} from '@/server/images/tilt';
import type { RunResult } from '@/server/proc/run';
import { classifyVisionRun } from '@/server/vision/parse';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SPIKE = path.join(ROOT, 'fixtures/spike');
const READS = path.join(ROOT, 'test/fixtures/vision/spike');
const OUT = path.join(SPIKE, 'out/tilt-report');
const PHOTOS = [
  'cd-spines',
  ...Array.from({ length: 9 }, (_, i) => `img-${3554 + i}`),
];

/** Each montage cell fits inside this box; gap between and around cells. */
const CELL_W = 560;
const CELL_H = 120;
const GAP = 8;
const MIN_RATIO = 0.8;

type SavedRead = {
  image: { sentW: number; sentH: number };
  run: RunResult;
};

type Straightened = {
  idx: number;
  tilt: number;
  drop: number;
  rival: number;
  ratio: number;
  today: Buffer;
  cut: Buffer;
};

const heicFor = (name: string) =>
  path.join(
    SPIKE,
    name === 'cd-spines'
      ? 'cd-spines.heic'
      : `IMG_${name.slice('img-'.length)}.heic`,
  );

/** Fits a crop inside one montage cell. */
async function cell(webp: Buffer) {
  const { data, info } = await sharp(webp)
    .resize(CELL_W, CELL_H, { fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** One row per straightened spine: today's crop left, straightened right. */
async function writeMontage(name: string, rows: Straightened[]) {
  const width = GAP + CELL_W + GAP + CELL_W + GAP;
  const height = GAP + rows.length * (CELL_H + GAP);
  const layers: OverlayOptions[] = [];
  for (const [i, row] of rows.entries()) {
    const top = GAP + i * (CELL_H + GAP);
    const [a, b] = await Promise.all([cell(row.today), cell(row.cut)]);
    layers.push({ input: a.data, left: GAP, top });
    layers.push({ input: b.data, left: GAP + CELL_W + GAP, top });
  }
  fs.mkdirSync(OUT, { recursive: true });
  await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 0x80, g: 0x80, b: 0x80 },
    },
  })
    .composite(layers)
    .png()
    .toFile(path.join(OUT, `${name}.png`));
}

const fmt = (n: number, d = 2) => n.toFixed(d);

it('straightened crops hold the thresholds on every saved real read', async () => {
  // Start from an empty folder so no montage from an earlier run survives.
  fs.rmSync(OUT, { recursive: true, force: true });
  let processed = 0;
  const montages: string[] = [];
  const failures: string[] = [];
  for (const name of PHOTOS) {
    const heic = heicFor(name);
    const readPath = path.join(READS, `${name}.claude-opus-5-5.high.json`);
    if (!fs.existsSync(heic) || !fs.existsSync(readPath)) {
      console.log(`${name}: skipped (photo or read missing)`);
      continue;
    }
    const rec = JSON.parse(fs.readFileSync(readPath, 'utf8')) as SavedRead;
    const outcome = classifyVisionRun(rec.run);
    if (!outcome.ok) {
      console.log(`${name}: skipped (read is ${outcome.kind})`);
      continue;
    }
    const image = await normalizeImage(fs.readFileSync(heic), 'heic', {
      maxEdge: VISION_MAX_EDGE,
      maxTokens: VISION_MAX_TOKENS,
    });
    const vision = { w: image.vision.width, h: image.vision.height };
    if (vision.w !== rec.image.sentW || vision.h !== rec.image.sentH) {
      console.log(
        `${name}: skipped (vision ${vision.w}x${vision.h}, read saw ${rec.image.sentW}x${rec.image.sentH})`,
      );
      continue;
    }
    processed += 1;

    const source = await cropSourceFor(image);
    const to = { w: source.width, h: source.height };
    const rows: Straightened[] = [];
    let kept = 0;
    let noFit = 0;
    for (const [position, read] of outcome.result.spines.entries()) {
      const box = normalizeBox(read.bbox, vision.w, vision.h);
      if (!box || !SPINE_MEDIA_KINDS.includes(read.media_kind)) continue;
      kept += 1;
      const idx = Number.isFinite(read.index)
        ? Math.round(read.index)
        : position;
      const region = scaleBox(padBox(box, vision.w, vision.h), vision, to);
      const horizontal = box.x2 - box.x1 > box.y2 - box.y1;
      const est = await estimateRegionTilt(source, region, horizontal);
      const orientation = read.text_orientation;
      const today = await cropSpine(source, region, orientation);
      const cut = await cutSpine(source, box, vision, orientation);
      const trusted = trustedTilt(est);
      if (cut.tilt === null) {
        if (trusted !== null) {
          noFit += 1;
          console.log(
            `  ${name} #${idx} trusted but no fit: tilt ${fmt(trusted)} (cut as today, too near the photo edge)`,
          );
        } else if (est && Math.abs(est.tilt) >= TILT_MIN_DEG) {
          console.log(
            `  ${name} #${idx} rejected: tilt ${fmt(est.tilt)} drop ${fmt(est.drop, 3)} rival ${fmt(est.rival, 3)} atEdge ${est.atEdge}`,
          );
        }
        continue;
      }
      const ratio = cut.height / today.height;
      rows.push({
        idx,
        tilt: cut.tilt,
        drop: est?.drop ?? Number.NaN,
        rival: est?.rival ?? Number.NaN,
        ratio,
        today: today.webp,
        cut: cut.webp,
      });
      // cutSpine must straighten by exactly the trusted estimate, which is
      // itself inside 1..25 degrees.
      if (cut.tilt !== trusted) {
        failures.push(
          `${name} #${idx}: cut tilt ${fmt(cut.tilt)} is not the trusted estimate ${trusted === null ? 'null' : fmt(trusted)}`,
        );
      } else if (
        Math.abs(cut.tilt) < TILT_MIN_DEG ||
        Math.abs(cut.tilt) > TILT_RANGE_DEG
      ) {
        failures.push(`${name} #${idx}: tilt ${fmt(cut.tilt)} out of range`);
      }
      if (!(ratio >= MIN_RATIO)) {
        failures.push(
          `${name} #${idx}: height ratio ${fmt(ratio, 3)} (${cut.height}/${today.height}) below ${MIN_RATIO}`,
        );
      }
    }

    if (rows.length === 0) {
      console.log(`${name}: kept ${kept}, straightened 0, no fit ${noFit}`);
      continue;
    }
    const tilts = rows.map((r) => r.tilt);
    console.log(
      `${name}: kept ${kept}, straightened ${rows.length}, no fit ${noFit}, tilt ${fmt(Math.min(...tilts))}..${fmt(Math.max(...tilts))}, min drop ${fmt(Math.min(...rows.map((r) => r.drop)), 3)}, max rival ${fmt(Math.max(...rows.map((r) => r.rival)), 3)}, min ratio ${fmt(Math.min(...rows.map((r) => r.ratio)), 3)}`,
    );
    await writeMontage(name, rows);
    montages.push(name);
  }

  for (const f of failures) console.log(`FINDING ${f}`);
  expect(processed).toBeGreaterThan(0);
  expect(failures).toEqual([]);
  expect(montages).toContain('cd-spines');
  expect(fs.existsSync(path.join(OUT, 'cd-spines.png'))).toBe(true);
});
