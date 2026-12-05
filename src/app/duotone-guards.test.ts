import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Phase 10 repo-wide guards (10-UI-SPEC Hard rules, Spacing Scale, Copywriting
// Contract; D-05, D-06, D-14, D-16, D-21). Every non-test .tsx under src is
// scanned, so the Catppuccin / terminal look and the contrast-breaking pairs
// cannot come back unnoticed. A failure names the file and the token.

const SRC = path.join(import.meta.dirname, '..');

const SOURCES: { file: string; text: string; lines: string[] }[] = (
  fs.readdirSync(SRC, { recursive: true }) as string[]
)
  .map((f) => f.split(path.sep).join('/'))
  .filter((f) => f.endsWith('.tsx') && !/\.test\./.test(f))
  .sort()
  .map((file) => {
    const text = fs.readFileSync(path.join(SRC, file), 'utf8');
    return { file, text, lines: text.split('\n') };
  });

// Template-literal fragments the sources contain verbatim.
const ICON_INTERP = ['$', '{ICON}'].join('');
const SHOW_ALL_TEMPLATE = ['Show all $', '{total} matches'].join('');

const source = (file: string): string => {
  const s = SOURCES.find((x) => x.file === file);
  expect(s, `source ${file} is scanned`).toBeDefined();
  return s?.text ?? '';
};

/** Every match of `re` in every source, as `file: token` strings. */
function hits(re: RegExp): string[] {
  const flags = re.flags.includes('g') ? re.flags : `${re.flags}g`;
  const g = new RegExp(re.source, flags);
  return SOURCES.flatMap(({ file, text }) =>
    [...text.matchAll(g)].map((m) => `${file}: ${m[0]}`),
  );
}

/** A class token: not glued to a word, dash or colon-less prefix char. */
const token = (body: string): RegExp =>
  new RegExp(`(?<![\\w-])(?:${body})(?![\\w-])`);

describe('scan', () => {
  it('reads every non-test .tsx under src (not an empty glob)', () => {
    expect(SOURCES.length).toBeGreaterThanOrEqual(80);
    expect(SOURCES.some((s) => s.file === 'components/spines-view.tsx')).toBe(
      true,
    );
  });
});

describe('banned classes and imports', () => {
  const BANNED: [string, RegExp][] = [
    [
      'medium/semibold/bold weight',
      token('font-medium|font-semibold|font-bold'),
    ],
    ['Plex prose font', token('font-prose')],
    ['glow', token('glow(?:-[\\w-]+)?')],
    ['gradient text', token('gradient-text')],
    ['blinking cursor', token('cursor-blink')],
    ['terminal card variants', token('card-featured|card-mini')],
    ['ascii art', token('ascii-art')],
    ['MdPrefix', /MdPrefix/],
    ['AsciiWordmark', /AsciiWordmark/],
    ['asciiMono font', /asciiMono/],
    ['next/font', /next\/font/],
    ['transition-all', token('transition-all')],
    ['backdrop blur', /(?<![\w-])backdrop-blur(?:-[\w-]+)?/],
    ['outline removal', token('outline-none')],
    ['per-element focus ring', /(?<![\w-])(?:focus-visible|focus):ring/],
    ['cn package import', /from\s+['"]cn['"]/],
    ['dark: variant', /(?<![\w-])dark:/],
    ['text-2xl/xl/lg/base', token('text-2xl|text-xl|text-lg|text-base')],
    ['pink hover text on destructive', /hover:text-destructive/],
    ['extra-small shadow', token('shadow-xs')],
    ['translucent warning border', /border-warning\/60/],
  ];

  it.each(BANNED)('no source uses %s', (_label, re) => {
    expect(hits(re)).toEqual([]);
  });
});

describe('spacing scale', () => {
  // Half steps and the off-scale 12/20/28/36/44/56px steps on spacing and
  // size utilities. size-3 (12px glyph) and min-h-11 (44px target) are the
  // declared exceptions; bracket values such as h-[6px] are never matched.
  const PROPS =
    'gap|gap-x|gap-y|space-x|space-y|p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|size|h|w|top|bottom|left|right|inset|inset-x|inset-y|min-h|min-w|max-h|max-w';
  const OFF = new RegExp(
    `(?<![\\w-])-?(?:${PROPS})-(?:\\d+\\.5|3|5|7|9|11|14)(?![\\w./%-])`,
    'g',
  );
  const ALLOWED = new Set(['size-3', 'min-h-11']);
  // The status trigger is a 44px square touch target (plan 10-04: min-h-11
  // with min-w-11), the same declared 44px exception as the nav links.
  const ALLOWED_IN: Record<string, string[]> = {
    'components/status-indicator.tsx': ['min-w-11'],
  };

  it('finds no half step or off-scale utility', () => {
    const bad = SOURCES.flatMap(({ file, text }) =>
      [...text.matchAll(OFF)]
        .map((m) => m[0])
        .filter((t) => !ALLOWED.has(t.replace(/^-/, '')))
        .filter((t) => !ALLOWED_IN[file]?.includes(t))
        .map((t) => `${file}: ${t}`),
    );
    expect(bad).toEqual([]);
  });
});

describe('colour: violet is icon-only (D-05, D-06)', () => {
  it('text-warning only colours icons', () => {
    const bad = SOURCES.flatMap(({ file, lines }) =>
      lines
        .map((line, i) => ({ line, n: i + 1 }))
        .filter(({ line }) => /(?<![\w-])text-warning(?![\w-])/.test(line))
        .filter(
          ({ line }) =>
            !(
              line.includes('aria-hidden') ||
              /(?<![\w-])size-\d/.test(line) ||
              line.includes(ICON_INTERP) ||
              line.includes('[&>svg]:text-warning')
            ),
        )
        .map(({ line, n }) => `${file}:${n}: ${line.trim()}`),
    );
    expect(bad).toEqual([]);
  });

  it('violet is never a text colour', () => {
    expect(hits(token('(?:[\\w-]+:)*text-violet'))).toEqual([]);
  });

  it('pink text never sits on a violet hover or highlight', () => {
    const VIOLET_HOVER =
      /(?:hover|focus|focus-visible|data-\[highlighted\]|data-\[state=on\]|aria-selected):bg-(?:accent|violet)(?![\w-])/;
    const PINK_BASE = /(?<![\w:-])text-(?:primary|destructive)(?![\w/-])/;
    const PINK_HOVER =
      /(?:hover|focus|focus-visible|data-\[highlighted\]):text-(?:primary|destructive)(?![\w/-])/;
    const ANY_VARIANT_TEXT =
      /(?:hover|focus|focus-visible|data-\[highlighted\]|data-\[state=on\]|aria-selected):text-/;
    const bad = SOURCES.flatMap(({ file, lines }) =>
      lines
        .map((line, i) => ({ line, n: i + 1 }))
        .filter(({ line }) => VIOLET_HOVER.test(line))
        .filter(
          ({ line }) =>
            PINK_HOVER.test(line) ||
            (PINK_BASE.test(line) && !ANY_VARIANT_TEXT.test(line)),
        )
        .map(({ line, n }) => `${file}:${n}: ${line.trim()}`),
    );
    expect(bad).toEqual([]);
  });
});

describe('shapes: only the disc glyph, status dot and radio are round', () => {
  const ALLOWED = new Set([
    'components/app-header.tsx',
    'components/status-indicator.tsx',
    'components/ui/radio-group.tsx',
    'components/ui/spinner.tsx',
  ]);

  it('rounded-full appears only in the allowlisted files', () => {
    const files = SOURCES.filter(({ text }) =>
      /(?<![\w-])rounded-full(?![\w-])/.test(text),
    ).map((s) => s.file);
    expect(files.filter((f) => !ALLOWED.has(f))).toEqual([]);
  });
});

describe('images stay true colour (D-14)', () => {
  const withImg = SOURCES.filter(({ text }) => text.includes('<img'));
  const FILTER = token(
    'grayscale|sepia|saturate-[\\w.]+|brightness-[\\w.]+|contrast-[\\w.]+|hue-rotate-[\\w.]+|invert|mix-blend-[\\w-]+|duotone',
  );

  it('finds the img-rendering components (not an empty scan)', () => {
    expect(withImg.length).toBeGreaterThanOrEqual(6);
  });

  it.each(withImg.map((s) => [s.file, s.text] as const))(
    '%s has no filter, blend or duotone token',
    (file, text) => {
      expect(text.match(FILTER)?.[0], `${file} filter token`).toBeUndefined();
    },
  );

  it.each(withImg.map((s) => [s.file, s.text] as const))(
    '%s gives no img element an opacity class',
    (file, text) => {
      const imgs = text.match(/<img\b[\s\S]*?\/>/g) ?? [];
      expect(imgs.length, `${file} img elements`).toBeGreaterThan(0);
      for (const el of imgs) {
        expect(el, `${file} img opacity`).not.toMatch(
          /(?<![\w-])(?:[\w-]+:)*opacity-/,
        );
      }
    },
  );
});

describe('button labels name their action (D-21)', () => {
  it('error.tsx reloads the page', () => {
    const t = source('app/error.tsx');
    expect(t).toContain('Reload page');
    expect(t).toContain('Reload the page');
  });

  it('candidate-list reloads and toggles matches', () => {
    const t = source('components/candidate-list.tsx');
    expect(t).toContain('Reload matches');
    expect(t).toContain('Show fewer matches');
    expect(t).toContain(SHOW_ALL_TEMPLATE);
  });

  it('collection-folder-field reloads folders as a label line', () => {
    expect(source('components/collection-folder-field.tsx')).toMatch(
      /^\s*Reload folders\s*$/m,
    );
  });

  it('duplicate-import-dialog keeps one copy', () => {
    const t = source('components/duplicate-import-dialog.tsx');
    expect(t).toContain('Keep one copy');
    expect(t).toContain('same CD, keep one copy');
  });

  it('secret-field keeps the saved value', () => {
    expect(source('components/secret-field.tsx')).toContain('Keep saved value');
  });

  it('discogs-search-dialog searches releases', () => {
    expect(source('components/discogs-search-dialog.tsx')).toContain(
      'Search releases',
    );
  });

  // Built at runtime: the retry, dismiss, search and show-fewer labels the
  // spec renamed, plus the generic confirmations it bans.
  const BARE = [
    ['Try', 'again'].join(' '),
    'Cancel',
    'Search',
    ['Show', 'fewer'].join(' '),
    ['Show', 'all'].join(' '),
    'OK',
    'Yes',
    'No',
    'Submit',
    'Continue',
  ];

  it.each(BARE)('no JSX text line is the bare label "%s"', (label) => {
    const line = new RegExp(`^\\s*${label}\\s*$`);
    const between = new RegExp(`>\\s*${label}\\s*<`);
    const bad = SOURCES.flatMap(({ file, lines }) =>
      lines
        .map((l, i) => ({ l, n: i + 1 }))
        .filter(({ l }) => line.test(l) || between.test(l))
        .map(({ n }) => `${file}:${n}`),
    );
    expect(bad).toEqual([]);
  });
});

describe('no shelf photo backdrop (D-16)', () => {
  it('no non-test source references shelf.webp', () => {
    expect(hits(/shelf\.webp/)).toEqual([]);
  });
});
