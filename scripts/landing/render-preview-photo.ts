// One-off: embeds a crop of the demo's sample shelf photo
// (demo/assets/vision.jpg, already public in the demo) into the first card of
// landing/preview.svg, replacing the href of <image id="shelf-photo">. Run by
// hand after changing the crop, then re-render og.png:
//
//   node scripts/landing/render-preview-photo.ts
//   node scripts/landing/render-og.ts
//
// The image is embedded as a data: URI because an SVG shown through <img>
// never loads external files. The highlight boxes in preview.svg are placed
// for this exact crop (CROP below, drawn at 256x348 from x=40, y=104).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..', '..');
const CROP = { left: 830, top: 580, width: 470, height: 639 };

const jpeg = await sharp(path.join(root, 'demo/assets/vision.jpg'))
  .extract(CROP)
  .resize({ width: 512, height: 696, fit: 'fill' })
  .jpeg({ quality: 74, mozjpeg: true })
  .toBuffer();

const file = path.join(root, 'landing', 'preview.svg');
const svg = fs.readFileSync(file, 'utf8');
const re = /(<image id="shelf-photo"[^>]*? href=")[^"]*(")/;
if (!re.test(svg))
  throw new Error('no <image id="shelf-photo"> in preview.svg');
fs.writeFileSync(
  file,
  svg.replace(re, `$1data:image/jpeg;base64,${jpeg.toString('base64')}$2`),
);
console.log(`embedded ${jpeg.length} bytes of JPEG in ${file}`);
