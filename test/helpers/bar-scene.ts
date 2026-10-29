import sharp from 'sharp';
import type { Box } from '@/server/images/crop';
import type { RawImage } from '@/server/images/normalize';

/**
 * A single tilted spine for the tilt tests: a 600x60 bar with a light square
 * and a blue stripe on a mid-grey 900x900 background (no near-black pixels),
 * turned by `angle` degrees clockwise about the centre. Vertical scenes add a
 * quarter turn. The box is the axis-aligned band Claude would draw.
 */
export async function barScene(
  angle: number,
  vertical: boolean,
): Promise<{ raw: RawImage; box: Box; size: { w: number; h: number } }> {
  const r = vertical ? angle + 90 : angle;
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900">',
    '<rect width="900" height="900" fill="#808080"/>',
    `<g transform="rotate(${r} 450 450)">`,
    '<rect x="150" y="420" width="600" height="60" fill="#c04040"/>',
    '<rect x="170" y="430" width="40" height="40" fill="#f0f0f0"/>',
    '<rect x="230" y="440" width="400" height="20" fill="#3050c0"/>',
    '</g></svg>',
  ].join('');
  const { data, info } = await sharp(Buffer.from(svg))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const box = vertical
    ? { x1: 420, y1: 150, x2: 480, y2: 750 }
    : { x1: 150, y1: 420, x2: 750, y2: 480 };
  return {
    raw: { data, width: info.width, height: info.height, channels: 3 },
    box,
    size: { w: info.width, h: info.height },
  };
}
