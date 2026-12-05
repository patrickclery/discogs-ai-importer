import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// UI-SPEC Phase-level decision "demo parity": the demo layout cannot drift
// from the live one. Both layouts must carry the same html class, viewport
// and main column, stay free of next/font and the retired look, and the font
// files must stay deleted.

const here = import.meta.dirname;
const read = (f: string) => fs.readFileSync(path.join(here, f), 'utf8');

const LAYOUTS = { live: read('layout.tsx'), demo: read('layout.demo.tsx') };

const HTML_CLASS = 'dark h-full antialiased';
const THEME_COLOR = '#0d0820';
const MAIN_CLASS = 'mx-auto max-w-[1120px] px-6 pt-8 pb-16';

const BANNED = [
  'next/font',
  "from './fonts'",
  'geistMono',
  'plexSans',
  'asciiMono',
  'AsciiWordmark',
  'MdPrefix',
  'font-prose',
  'glow',
  'gradient-text',
  'cursor-blink',
  'card-featured',
  'card-mini',
  'Disc3',
];

const CATPPUCCIN = [
  '#1e1e2e',
  '#cdd6f4',
  '#313244',
  '#cba6f7',
  '#b4befe',
  '#45475a',
  '#181825',
  '#a6adc8',
  '#f38ba8',
  '#89dcfe',
  '#a6e3a1',
  '#f9e2af',
];

function htmlClass(src: string): string | undefined {
  return src.match(/<html[^>]*?className="([^"]*)"/)?.[1];
}

function viewport(src: string): string | undefined {
  return src.match(/export const viewport[^=]*=\s*(\{[^}]*\})/)?.[1];
}

function mainClass(src: string): string | undefined {
  return src.match(/<main className="([^"]*)"/)?.[1];
}

describe('layout parity (live vs demo)', () => {
  for (const [name, src] of Object.entries(LAYOUTS)) {
    it(`${name} layout uses the duotone shell literals`, () => {
      expect(htmlClass(src)).toBe(HTML_CLASS);
      expect(viewport(src)).toContain(`themeColor: '${THEME_COLOR}'`);
      expect(viewport(src)).toContain("colorScheme: 'dark'");
      expect(mainClass(src)).toBe(MAIN_CLASS);
    });

    it(`${name} layout carries none of the retired look`, () => {
      for (const banned of BANNED) {
        expect(src, `${name} contains ${banned}`).not.toContain(banned);
      }
      for (const hex of CATPPUCCIN) {
        expect(src.toLowerCase(), `${name} contains ${hex}`).not.toContain(hex);
      }
    });
  }

  it('the two layouts agree on html class, viewport and main class', () => {
    expect(htmlClass(LAYOUTS.demo)).toBe(htmlClass(LAYOUTS.live));
    expect(viewport(LAYOUTS.demo)).toBe(viewport(LAYOUTS.live));
    expect(mainClass(LAYOUTS.demo)).toBe(mainClass(LAYOUTS.live));
  });

  it('both layouts import the one globals.css', () => {
    for (const src of Object.values(LAYOUTS)) {
      expect(src).toContain("import './globals.css';");
    }
  });

  it('the demo error page renders the app error page', () => {
    expect(read('error.demo.tsx')).toContain("from './error'");
  });
});

describe('font removal guard (D-02, D-03)', () => {
  it('src/app/fonts.ts and src/app/fonts are gone', () => {
    expect(fs.existsSync(path.join(here, 'fonts.ts'))).toBe(false);
    expect(fs.existsSync(path.join(here, 'fonts'))).toBe(false);
  });
});
