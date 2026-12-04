// One-off: renders landing/og.png (the social preview) from the still frame of
// landing/preview.svg. Run by hand after the graphic changes:
//
//   node scripts/landing/render-og.ts
//
// Not run in CI; commit the resulting landing/og.png. Social scrapers do not
// render SVG, and sharp ignores both the prefers-reduced-motion media query and
// the SMIL animation, so a raw render would show the empty animation start
// frame. The style block is therefore replaced in memory (preview.svg on disk
// is never modified) to hide .anim and show .still.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const landing = path.resolve(import.meta.dirname, '..', '..', 'landing');

const svg = fs
  .readFileSync(path.join(landing, 'preview.svg'), 'utf8')
  .replace(
    /<style>[\s\S]*?<\/style>/,
    '<style>.anim{display:none}.still{display:inline}</style>',
  );

// 960x540 viewBox at density 90 (90/72) is exactly 1200x675.
const out = path.join(landing, 'og.png');
await sharp(Buffer.from(svg), { density: 90 })
  .png({ compressionLevel: 9 })
  .toFile(out);

console.log(`wrote ${out} (${fs.statSync(out).size} bytes)`);
