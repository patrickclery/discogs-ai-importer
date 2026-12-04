// One-off: renders landing/shelf.webp, the duotone hero backdrop, from the
// demo's sample shelf photo (demo/assets/vision.jpg, already public in the
// demo). Run by hand after the palette changes:
//
//   node scripts/landing/render-shelf.ts
//
// Not run in CI; commit the resulting landing/shelf.webp. Each pixel's
// luminance is mapped between the two duotone colours below, which must match
// --duo-dark and --duo-light in landing/landing.css.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..', '..');
const DARK = [0x16, 0x0a, 0x3c];
const LIGHT = [0xff, 0x5c, 0x8a];

const { data, info } = await sharp(path.join(root, 'demo/assets/vision.jpg'))
  .rotate(-90)
  .resize({ width: 1600 })
  .grayscale()
  .normalise()
  .raw()
  .toBuffer({ resolveWithObject: true });

const pixels = info.width * info.height;
const rgb = Buffer.alloc(pixels * 3);
for (let i = 0; i < pixels; i++) {
  const t = data[i] / 255;
  for (let c = 0; c < 3; c++) {
    rgb[i * 3 + c] = Math.round(DARK[c] + (LIGHT[c] - DARK[c]) * t);
  }
}

const out = path.join(root, 'landing', 'shelf.webp');
await sharp(rgb, {
  raw: { width: info.width, height: info.height, channels: 3 },
})
  .webp({ quality: 72 })
  .toFile(out);

console.log(
  `wrote ${out} (${info.width}x${info.height}, ${fs.statSync(out).size} bytes)`,
);
