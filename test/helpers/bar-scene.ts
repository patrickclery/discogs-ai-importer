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

const STACK_COLOURS = ['#c04040', '#40a060', '#d0b040', '#5070c0', '#a060b0'];

/**
 * A packed stack of touching parallel bars, `thickness` px thick and 1800 px
 * long, on a mid-grey 2200x900 background, turned by `angle` degrees
 * clockwise about the centre: the tight shelf the band model expects. The
 * box is the axis-aligned band of the middle bar (about 60:1).
 */
export async function stackScene(
  angle: number,
  thickness: number,
): Promise<{ raw: RawImage; box: Box; size: { w: number; h: number } }> {
  const W = 2200;
  const H = 900;
  const cy = H / 2;
  const bars: string[] = [];
  for (let i = -30; i <= 30; i += 1) {
    const y = cy - thickness / 2 + i * thickness;
    const fill = STACK_COLOURS[(i + 30) % STACK_COLOURS.length];
    bars.push(
      `<rect x="200" y="${y}" width="1800" height="${thickness}" fill="${fill}"/>`,
      `<rect x="260" y="${y + thickness * 0.3}" width="${600 + ((i * 97) % 400)}" height="${thickness * 0.4}" fill="#f0f0f0"/>`,
    );
  }
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`,
    `<rect width="${W}" height="${H}" fill="#808080"/>`,
    `<g transform="rotate(${angle} ${W / 2} ${cy})">`,
    ...bars,
    '</g></svg>',
  ].join('');
  const { data, info } = await sharp(Buffer.from(svg))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    raw: { data, width: info.width, height: info.height, channels: 3 },
    box: {
      x1: 200,
      y1: Math.round(cy - thickness / 2),
      x2: 2000,
      y2: Math.round(cy + thickness / 2),
    },
    size: { w: info.width, h: info.height },
  };
}
