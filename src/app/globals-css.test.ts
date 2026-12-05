import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cn } from '@/lib/utils';

// Phase 10: one Dark Duotone :root matching landing/landing.css (10-UI-SPEC
// token map). The token map, the contrast pairings, the landing parity, the
// base and tile rules and the removed terminal look are all read from
// globals.css, so a later edit cannot drift silently.

const css = fs.readFileSync(
  path.join(import.meta.dirname, 'globals.css'),
  'utf8',
);

const landingCss = fs.readFileSync(
  path.join(import.meta.dirname, '..', '..', 'landing', 'landing.css'),
  'utf8',
);

function rootBlock(): string {
  const m = css.match(/^:root\s*\{([^}]*)\}/m);
  if (!m) throw new Error(':root block not found');
  return m[1];
}

function rootVars(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const m of rootBlock().matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    vars[m[1]] = m[2].trim();
  }
  return vars;
}

function themeInline(): string {
  const m = css.match(/@theme inline\s*\{([^}]*)\}/);
  if (!m) throw new Error('@theme inline block not found');
  return m[1];
}

function landingVars(): Record<string, string> {
  const m = landingCss.match(/^:root\s*\{([^}]*)\}/m);
  if (!m) throw new Error('landing :root block not found');
  const vars: Record<string, string> = {};
  for (const v of m[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    vars[v[1]] = v[2].trim();
  }
  return vars;
}

/** Declarations of the first flat rule whose selector is exactly `selector`. */
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\:]/g, '\\$&');
  const m = css.match(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`));
  if (!m) throw new Error(`rule not found: ${selector}`);
  return m[1];
}

/** Text of an @media block (closing brace at column 0). */
function mediaBlock(query: string): string {
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp(`@media ${escaped}\\s*\\{[\\s\\S]*?\\n\\}`));
  if (!m) throw new Error(`@media block not found: ${query}`);
  return m[0];
}

const DUOTONE = {
  '--radius': '0.25rem',
  '--background': '#0d0820',
  '--foreground': '#e9dcf0',
  '--card': '#1f1250',
  '--card-foreground': '#e9dcf0',
  '--popover': '#1f1250',
  '--popover-foreground': '#e9dcf0',
  '--primary': '#ff5c8a',
  '--primary-foreground': '#0d0820',
  '--primary-hover': '#ff86a8',
  '--secondary': '#2e2160',
  '--secondary-foreground': '#e9dcf0',
  '--muted': '#160a3c',
  '--muted-foreground': '#b3a3c7',
  '--accent': '#6e4bff',
  '--accent-foreground': '#ffffff',
  '--destructive': '#ff5c8a',
  '--destructive-foreground': '#0d0820',
  '--border': '#2e2160',
  '--input': '#8f7aa8',
  '--ring': '#ff5c8a',
  '--chart-1': '#ff5c8a',
  '--chart-2': '#6e4bff',
  '--chart-3': '#8f7aa8',
  '--chart-4': '#e9dcf0',
  '--chart-5': '#ff86a8',
  '--sidebar': '#1f1250',
  '--sidebar-foreground': '#e9dcf0',
  '--sidebar-primary': '#ff5c8a',
  '--sidebar-primary-foreground': '#0d0820',
  '--sidebar-accent': '#6e4bff',
  '--sidebar-accent-foreground': '#ffffff',
  '--sidebar-border': '#2e2160',
  '--sidebar-ring': '#ff5c8a',
  '--success': '#ff5c8a',
  '--warning': '#6e4bff',
  '--selection': '#ff5c8a40',
  '--violet': '#6e4bff',
  '--ink': '#0d0820',
};

/** WCAG 2.x relative luminance of an opaque #rrggbb color. */
function luminance(hex: string): number {
  const m = hex.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) throw new Error(`not an opaque #rrggbb color: ${hex}`);
  const [r, g, b] = m.slice(1).map((h) => {
    const c = Number.parseInt(h, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.x contrast ratio between two opaque colors. */
function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const round2 = (n: number) => Math.round(n * 100) / 100;

describe('globals.css: duotone tokens (Phase 10)', () => {
  it(':root holds exactly the 39 UI-SPEC tokens', () => {
    expect(rootVars()).toEqual(DUOTONE);
    expect(Object.keys(DUOTONE)).toHaveLength(39);
  });

  it(':root declares color-scheme: dark', () => {
    expect(rootBlock()).toMatch(/(^|[;\s])color-scheme:\s*dark;/);
  });

  it('has no dark-class block, OKLCH value, light value or media colour scheme', () => {
    expect(css).not.toMatch(/^\.dark\s*\{/m);
    expect(css).not.toContain('oklch(');
    for (const old of ['#fafafa', '#0a0a0a', '#4f46e5', '#818cf8']) {
      expect(css.toLowerCase()).not.toContain(old);
    }
    expect(css).not.toContain('prefers-color-scheme');
  });
});

describe('globals.css: @theme inline (Phase 10)', () => {
  const theme = themeInline();

  it('maps the system font stack and ui-monospace, with no prose font', () => {
    expect(theme).toMatch(/--font-sans:\s*system-ui,/);
    expect(theme).toMatch(/--font-mono:\s*ui-monospace,/);
    expect(theme).not.toContain('--font-prose');
    expect(theme).not.toMatch(/geist|plex|ibm/i);
  });

  it('defines the heading and display type tokens with their line heights', () => {
    expect(theme).toMatch(/--text-heading:\s*1\.25rem;/);
    expect(theme).toMatch(/--text-heading--line-height:\s*1\.2;/);
    expect(theme).toMatch(/--text-display:\s*2rem;/);
    expect(theme).toMatch(/--text-display--line-height:\s*1\.05;/);
  });

  it('adds the ink, violet and title colours', () => {
    expect(theme).toMatch(/--color-ink:\s*#0d0820;/);
    expect(theme).toMatch(/--color-violet:\s*#6e4bff;/);
    expect(theme).toMatch(/--color-title:\s*#ffffff;/);
  });

  it('sets radius sm-xl to var(--radius) and 2xl-4xl to 8px', () => {
    for (const r of ['sm', 'md', 'lg', 'xl']) {
      expect(theme).toMatch(new RegExp(`--radius-${r}:\\s*var\\(--radius\\);`));
    }
    for (const r of ['2xl', '3xl', '4xl']) {
      expect(theme).toMatch(new RegExp(`--radius-${r}:\\s*8px;`));
    }
  });

  it('keeps the dark custom variant for the shadcn dark: utilities', () => {
    expect(css).toMatch(/@custom-variant dark \(&:is\(\.dark \*\)\);/);
  });
});

describe('globals.css: WCAG contrast (Phase 10)', () => {
  const TEXT: [string, string, number][] = [
    ['#e9dcf0', '#0d0820', 14.88],
    ['#e9dcf0', '#1f1250', 12.66],
    ['#b3a3c7', '#0d0820', 8.37],
    ['#b3a3c7', '#1f1250', 7.12],
    ['#b3a3c7', '#160a3c', 7.86],
    ['#ffffff', '#0d0820', 19.58],
    ['#ffffff', '#1f1250', 16.66],
    ['#ff5c8a', '#0d0820', 6.67],
    ['#ff5c8a', '#1f1250', 5.67],
    ['#ff5c8a', '#160a3c', 6.26],
    ['#0d0820', '#ff5c8a', 6.67],
    ['#0d0820', '#ff86a8', 8.6],
    ['#ffffff', '#6e4bff', 5.11],
  ];
  const NON_TEXT: [string, string, number][] = [
    ['#8f7aa8', '#0d0820', 5.14],
    ['#8f7aa8', '#1f1250', 4.38],
    ['#6e4bff', '#0d0820', 3.83],
    ['#6e4bff', '#1f1250', 3.26],
  ];

  for (const [fg, bg, want] of TEXT) {
    it(`${fg} on ${bg} is ${want} and passes 4.5`, () => {
      const ratio = contrastRatio(fg, bg);
      expect(ratio).toBeCloseTo(want, 1);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
  }

  for (const [fg, bg, want] of NON_TEXT) {
    it(`${fg} on ${bg} is ${want} and passes the 3.0 non-text rule`, () => {
      const ratio = contrastRatio(fg, bg);
      expect(ratio).toBeCloseTo(want, 1);
      expect(ratio).toBeGreaterThanOrEqual(3.0);
    });
  }

  it('the hairline border stays below 3.0, so it is never a control boundary', () => {
    expect(round2(contrastRatio('#2e2160', '#0d0820'))).toBe(1.4);
    expect(round2(contrastRatio('#2e2160', '#1f1250'))).toBe(1.19);
  });

  it('the three banned pairings stay below 4.5, so the bans stay justified', () => {
    expect(contrastRatio('#e9dcf0', '#6e4bff')).toBeCloseTo(3.88, 1);
    expect(contrastRatio('#0d0820', '#6e4bff')).toBeCloseTo(3.83, 1);
    expect(contrastRatio('#ff5c8a', '#6e4bff')).toBeCloseTo(1.74, 1);
    for (const [fg, bg] of [
      ['#e9dcf0', '#6e4bff'],
      ['#0d0820', '#6e4bff'],
      ['#ff5c8a', '#6e4bff'],
    ]) {
      expect(contrastRatio(fg, bg)).toBeLessThan(4.5);
    }
  });
});

describe('landing parity (D-17)', () => {
  // Explicit app -> landing map. Never match by name: shadcn --accent is
  // violet while landing --accent is pink (RESEARCH Pitfall 3).
  const PAIRS: [string, string][] = [
    ['--background', '--bg'],
    ['--card', '--surface'],
    ['--muted', '--duo-dark'],
    ['--border', '--border'],
    ['--input', '--border-strong'],
    ['--foreground', '--text'],
    ['--muted-foreground', '--text-muted'],
    ['--primary', '--accent'],
    ['--primary-hover', '--accent-hover'],
    ['--accent', '--violet'],
    ['--primary-foreground', '--ink'],
    ['--accent-foreground', '--heading'],
    ['--violet', '--violet'],
    ['--ink', '--ink'],
  ];

  it('reads a landing :root with every paired token', () => {
    const landing = landingVars();
    for (const [, l] of PAIRS) {
      expect(landing[l], `landing ${l}`).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  for (const [app, landing] of PAIRS) {
    it(`app ${app} equals landing ${landing}`, () => {
      expect(rootVars()[app].toLowerCase()).toBe(
        landingVars()[landing].toLowerCase(),
      );
    });
  }
});

describe('cn keeps the type tokens (Pitfall 1)', () => {
  it('keeps text-heading next to a colour class', () => {
    const t = cn('text-heading text-foreground').split(/\s+/);
    expect(t).toContain('text-heading');
    expect(t).toContain('text-foreground');
  });

  it('keeps text-display, weight and colour together', () => {
    const t = cn('text-display font-extrabold text-title').split(/\s+/);
    expect(t).toEqual(
      expect.arrayContaining(['text-display', 'font-extrabold', 'text-title']),
    );
  });

  it('collapses two font sizes to the last one', () => {
    expect(cn('text-sm text-heading')).toBe('text-heading');
  });
});

describe('base and tile rules (Phase 10)', () => {
  it('keyboard focus is a 3px solid ring outline offset 3px', () => {
    const body = ruleBody(':focus-visible');
    expect(body).toMatch(/outline:\s*3px solid var\(--ring\);/);
    expect(body).toMatch(/outline-offset:\s*3px;/);
  });

  it('::selection tints the background on --selection', () => {
    expect(ruleBody('::selection')).toMatch(
      /background-color:\s*var\(--selection\);/,
    );
  });

  it('body is 14px with a 1.5 line height', () => {
    const body = ruleBody('body');
    expect(body).toMatch(/font-size:\s*14px;/);
    expect(body).toMatch(/line-height:\s*1\.5;/);
  });

  it('.tile-accent fills with the literal pink and remaps the primary family to ink', () => {
    const body = ruleBody('.tile-accent');
    expect(body).toMatch(/background:\s*#ff5c8a;/);
    expect(body).toMatch(/color:\s*#0d0820;/);
    expect(body).toMatch(/--primary:\s*#0d0820;/);
    expect(body).toMatch(/--ring:\s*#0d0820;/);
    expect(body).toMatch(/--input:\s*#0d0820;/);
    expect(body).toMatch(/--primary-foreground:\s*#ffffff;/);
    expect(body).not.toMatch(/background:\s*var\(--primary\)/);
  });

  it('.tile-violet fills violet and remaps the ring to white', () => {
    const body = ruleBody('.tile-violet');
    expect(body).toMatch(/background:\s*#6e4bff;/);
    expect(body).toMatch(/color:\s*#ffffff;/);
    expect(body).toMatch(/--ring:\s*#ffffff;/);
  });

  it('.disc-glyph is the landing radial gradient on ink, violet and primary', () => {
    const body = ruleBody('.disc-glyph');
    expect(body).toMatch(/radial-gradient\(/);
    expect(body).toContain('var(--ink)');
    expect(body).toContain('var(--violet)');
    expect(body).toContain('var(--primary)');
  });

  it('reduced motion stops transitions and every animate-* except the spinner', () => {
    const block = mediaBlock('(prefers-reduced-motion: reduce)');
    expect(block).toMatch(/transition:\s*none/);
    expect(block).toMatch(/\[class\*="animate-"\]:not\(\.animate-spin\)/);
    expect(block).toMatch(/animation:\s*none/);
  });

  it('forced colors fall back to Highlight for the focus outline', () => {
    const block = mediaBlock('(forced-colors: active)');
    expect(block).toMatch(/:focus-visible/);
    expect(block).toMatch(/outline-color:\s*Highlight;/);
  });
});

describe('terminal look removed (D-02)', () => {
  it('has no scanline, card gradient, gradient text, glow, cursor or ascii rule', () => {
    expect(css).not.toMatch(/body::before/);
    expect(css).not.toMatch(/\.card-(featured|mini)\s*[{:,]/);
    expect(css).not.toMatch(/\.gradient-text\s*[{:,]/);
    expect(css).not.toMatch(/\.glow(-intense)?\s*[{:,]/);
    expect(css).not.toMatch(/\.cursor-blink\s*[{:,]/);
    expect(css).not.toMatch(/@keyframes\s+blink/);
    expect(css).not.toMatch(/\.ascii-art\s*[{:,]/);
  });

  it('has no glow or cyan token and no Geist, Plex or ascii font variable', () => {
    expect(css).not.toMatch(/--glow\s*:/);
    expect(css).not.toMatch(/--cyan\s*:/);
    expect(css).not.toMatch(/var\(--font-(geist|ibm|plex|ascii)/);
    expect(css).not.toMatch(/--font-(geist|ibm|plex|ascii)[\w-]*\s*:/);
  });
});
