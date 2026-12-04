import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEMO_BASE,
  LANDING_FILES,
  SITE_BASE,
} from '../../scripts/demo/site.ts';

// Phase 9 content test for the hand-written landing page. Text checks on the
// raw files (no DOM library), the same way workflow.test.ts reads the
// workflow. The copy is pinned by exact strings from the UI contract, so a
// paraphrase fails.

const LANDING_DIR = path.join(import.meta.dirname, '..', '..', 'landing');

function read(name: string): string {
  return fs.readFileSync(path.join(LANDING_DIR, name), 'utf8');
}

const HTML = read('index.html');
const CSS = read('landing.css');
const CSS_LOWER = CSS.toLowerCase();
const SVG = read('preview.svg');

const H1 = 'Add a whole stack of CDs to Discogs with one photo.';
const LEAD =
  'Why type in albums one at a time? Take a photo of the spines, let AI read every one, and import them all into your Discogs library.';
const TITLE =
  'Discogs AI Importer: add a stack of CDs to Discogs with one photo';
const DESCRIPTION =
  'Take a photo of your CD spines, let AI read every one, and import them all into your Discogs library. Try the demo in your browser.';
const CANONICAL = 'https://patrickclery.com/discogs-ai-importer/';
const REPO = 'https://github.com/patrickclery/discogs-ai-importer';
const ALT =
  'A photo of a stack of CD spines; Claude reads the artist, title and label from each spine in turn; each album is then added to a Discogs collection.';

const NO_ROWS = [
  'You type the artist and title of every disc.',
  'You search Discogs again for each album.',
  'A slip while typing can add the wrong release.',
  'You add each release to your collection by hand.',
];
const YES_ROWS = [
  'One photo covers every spine on the shelf.',
  'The app searches Discogs for each spine it read.',
  "The spine's picture sits next to what was read, so a mistake shows.",
  'You confirm each match before it goes into your collection.',
];

/** Positions of each needle in the page, asserting each is present. */
function positions(needles: string[]): number[] {
  return needles.map((needle) => {
    const at = HTML.indexOf(needle);
    expect(at, `missing: ${needle}`).toBeGreaterThanOrEqual(0);
    return at;
  });
}

function expectIncreasing(at: number[]): void {
  for (let i = 1; i < at.length; i++) {
    expect(at[i]).toBeGreaterThan(at[i - 1]);
  }
}

function count(re: RegExp, text = HTML): number {
  return [...text.matchAll(re)].length;
}

function metaContent(attr: 'name' | 'property', key: string): string {
  const m = HTML.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)">`));
  if (!m) throw new Error(`meta ${key} missing`);
  return m[1];
}

describe('landing page head', () => {
  it('declares language, viewport, dark colour scheme and theme colour', () => {
    expect(HTML).toContain('<html lang="en">');
    expect(HTML).toContain(
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
    );
    expect(HTML).toContain('<meta name="color-scheme" content="dark">');
    expect(HTML).toContain('<meta name="theme-color" content="#0D0820">');
  });

  it('carries the exact title, description and canonical URL', () => {
    expect(HTML).toContain(`<title>${TITLE}</title>`);
    expect(metaContent('name', 'description')).toBe(DESCRIPTION);
    expect(HTML).toContain(`<link rel="canonical" href="${CANONICAL}">`);
  });

  it('uses an empty data: icon and the one site stylesheet', () => {
    expect(HTML).toContain('<link rel="icon" href="data:,">');
    expect(HTML).toContain(
      `<link rel="stylesheet" href="${SITE_BASE}/landing.css">`,
    );
  });
});

describe('landing page hero', () => {
  it('has exactly one h1 with the final headline', () => {
    expect(count(/<h1[\s>]/g)).toBe(1);
    expect(HTML).toContain(`<h1>${H1}</h1>`);
  });

  it('has the exact lead paragraph', () => {
    expect(HTML).toContain(`<p class="lead">${LEAD}</p>`);
  });

  it('shows the graphic after the lead and before the hero buttons', () => {
    const lead = HTML.indexOf('<p class="lead">');
    const picture = HTML.indexOf('class="hero-picture"');
    const actions = HTML.indexOf('<div class="actions">');
    expect(lead).toBeGreaterThan(-1);
    expect(picture).toBeGreaterThan(lead);
    expect(actions).toBeGreaterThan(picture);
  });

  it('links the demo and the source from the hero buttons', () => {
    expect(HTML).toContain(
      `<a class="button button-primary" href="${DEMO_BASE}/">Try the live demo</a>`,
    );
    expect(HTML).toContain(
      `<a class="button button-secondary" href="${REPO}">Source on GitHub</a>`,
    );
  });

  it('shows the three-step graphic with reserved size and the exact alt text', () => {
    const img = HTML.match(/<img [^>]*class="hero-picture"[^>]*>/);
    expect(img).not.toBeNull();
    const tag = img?.[0] ?? '';
    expect(tag).toContain(`src="${SITE_BASE}/preview.svg"`);
    expect(tag).toContain('width="960"');
    expect(tag).toContain('height="540"');
    expect(tag).toContain(`alt="${ALT}"`);
  });
});

describe('landing page sections', () => {
  it('has the five section headings in order, then the footer', () => {
    const h2s = [...HTML.matchAll(/<h2 id="([a-z-]+)">([^<]+)<\/h2>/g)].map(
      (m) => [m[1], m[2]],
    );
    expect(h2s).toEqual([
      ['how', 'How it works'],
      ['compare', 'One photo, not one album at a time'],
      ['demo-note', 'What the demo is'],
      ['run', 'Run it yourself'],
      ['start', 'Get started'],
    ]);
    for (const [id] of h2s) {
      expect(HTML).toContain(`aria-labelledby="${id}"`);
    }
    expectIncreasing(
      positions([
        '<header',
        '<h1>',
        '<h2 id="how">',
        '<h2 id="compare">',
        '<h2 id="demo-note">',
        '<h2 id="run">',
        '<h2 id="start">',
        '<footer',
      ]),
    );
  });

  it('keeps the document structure: one main, one footer, h3 only in the comparison', () => {
    expect(count(/<main[\s>]/g)).toBe(1);
    expect(count(/<footer[\s>]/g)).toBe(1);
    expect(count(/<h3[\s>]/g)).toBe(2);
    expect(count(/<header[\s>]/g)).toBe(1);
    expect(HTML).toContain('<main id="main">');
    expect(HTML).toContain('href="#main"');
  });

  it('has exactly 3 steps with the exact titles and text, in order', () => {
    expect(count(/class="step"/g)).toBe(3);
    const titles = [
      ...HTML.matchAll(/<p class="step-title">([^<]+)<\/p>/g),
    ].map((m) => m[1]);
    expect(titles).toEqual([
      'Take a photo',
      'Let AI read it',
      'Add to Discogs',
    ]);
    expect(HTML).toContain(
      'The picture of each spine stays next to what the AI read, so a wrong read is easy to see and fix.',
    );
    expectIncreasing(
      positions([
        'Photograph a shelf of CDs with the spines facing the camera. One photo can hold a whole stack.',
        'Claude reads every spine in the photo in a single call. Each spine is cropped and kept beside what was read from it.',
        'The app looks up each spine on Discogs. You confirm each match, then it goes into your collection.',
      ]),
    );
    expect(
      count(/<span class="step-num" aria-hidden="true">[123]<\/span>/g),
    ).toBe(3);
  });

  it('has exactly 4 + 4 comparison rows with the exact sentences, paired in order', () => {
    expect(count(/class="row-no"/g)).toBe(4);
    expect(count(/class="row-yes"/g)).toBe(4);
    expect(count(/<span class="sr-only">No: <\/span>/g)).toBe(4);
    expect(count(/<span class="sr-only">Yes: <\/span>/g)).toBe(4);
    expect(HTML).toContain('<h3>Typing albums in one at a time</h3>');
    expect(HTML).toContain('<h3>One photo with Discogs AI Importer</h3>');
    expectIncreasing(
      positions([
        'side side-no',
        ...NO_ROWS.map((row) => `No: </span>${row}</span>`),
        'side side-yes',
        ...YES_ROWS.map((row) => `Yes: </span>${row}</span>`),
      ]),
    );
  });

  it('draws each comparison glyph as an aria-hidden inline svg', () => {
    expect(
      count(/<svg class="mark" viewBox="0 0 24 24" aria-hidden="true">/g),
    ).toBe(8);
    expect(count(/M8 8 L16 16 M16 8 L8 16/g)).toBe(4);
    expect(count(/M7 12\.5 L10\.5 16 L17 8\.5/g)).toBe(4);
    expect(HTML).not.toContain('xmlns');
  });

  it('has the caution note with its role, title and exact body', () => {
    expect(HTML).toContain('<div class="note" role="note">');
    expect(HTML).toContain('<p class="note-title">The demo is simulated</p>');
    expect(HTML).toContain(
      'Claude and Discogs are simulated in your browser. The demo has one sample photo, and any change you make resets when you reload the page. Nothing is sent anywhere.',
    );
  });

  it('has the four run-it-yourself items with bold lead-ins and the README link', () => {
    expect(HTML).toContain(
      'Discogs AI Importer is a local app. It is made for CDs.',
    );
    const leads = [...HTML.matchAll(/<li><strong>([^<]+)<\/strong>/g)].map(
      (m) => m[1],
    );
    expect(leads).toEqual([
      'On your machine:',
      'Your Claude subscription:',
      'Your Discogs account:',
      'One call per photo:',
    ]);
    expectIncreasing(
      positions([
        'it runs on your own computer and keeps everything in one folder you can copy elsewhere.',
        'spines are read through the Claude Code CLI, so there is no API key to set up.',
        'you sign in to your own account, and nothing is added until you confirm the match.',
        'each photo is sent to Claude once, however many spines are in it.',
      ]),
    );
    expect(HTML).toContain(
      `Setup steps are in the <a href="${REPO}#readme">README on GitHub</a>.`,
    );
  });

  it('has two link cards with the exact titles, descriptions and hrefs', () => {
    expect(count(/<a class="card" /g)).toBe(2);
    expect(HTML).toContain(
      `<a class="card" href="${DEMO_BASE}/"><span class="card-title">Try the live demo<span aria-hidden="true"> →</span></span><span class="card-desc">One sample photo, simulated in your browser.</span></a>`,
    );
    expect(HTML).toContain(
      `<a class="card" href="${REPO}"><span class="card-title">Source on GitHub<span aria-hidden="true"> →</span></span><span class="card-desc">Run it yourself. Setup steps are in the README.</span></a>`,
    );
  });

  it('has the footer lines, linking patrickclery.com', () => {
    expect(HTML).toContain('<footer class="site-footer">');
    expect(HTML).toContain(
      '<p>Not affiliated with Discogs or Anthropic. Their names are used only to say what the app works with.</p>',
    );
    expect(HTML).toContain(
      '<p>Built by Patrick Clery. More projects at <a href="https://patrickclery.com/">patrickclery.com</a>.</p>',
    );
  });
});

describe('landing page has no third-party loading', () => {
  it('has no script element, inline handler or target attribute', () => {
    expect(HTML).not.toMatch(/<script/i);
    expect(HTML).not.toMatch(/\son[a-z]+\s*=/i);
    expect(HTML).not.toMatch(/\starget\s*=/i);
    expect(HTML).not.toMatch(/<iframe|<object|<embed|<link[^>]+preload/i);
  });

  it('only mentions the allowed absolute URLs', () => {
    const allowed = new Set([
      REPO,
      `${REPO}#readme`,
      'https://patrickclery.com/',
      CANONICAL,
      `${CANONICAL}og.png`,
    ]);
    const urls = [...HTML.matchAll(/https?:\/\/[^\s"'<>)]+/g)].map((m) => m[0]);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(allowed.has(url), `unexpected URL: ${url}`).toBe(true);
    }
  });

  it('keeps every root-relative src and href under the site base and resolvable', () => {
    const urls = [...HTML.matchAll(/\s(?:src|href)="(\/[^"]*)"/g)].map(
      (m) => m[1],
    );
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.startsWith(`${SITE_BASE}/`), `outside base: ${url}`).toBe(
        true,
      );
      if (url === `${SITE_BASE}/` || url === `${DEMO_BASE}/`) continue;
      const name = url.slice(SITE_BASE.length + 1);
      expect(LANDING_FILES, `not shipped: ${url}`).toContain(name);
      expect(
        fs.existsSync(path.join(LANDING_DIR, name)),
        `missing landing/${name}`,
      ).toBe(true);
    }
  });
});

describe('landing.css', () => {
  it('loads nothing: no @import, @font-face or url()', () => {
    expect(CSS).not.toMatch(/@import/i);
    expect(CSS).not.toMatch(/@font-face/i);
    expect(CSS).not.toMatch(/url\(/i);
  });

  it('declares every UI contract custom property', () => {
    for (const name of [
      'bg',
      'surface',
      'border',
      'border-strong',
      'heading',
      'text',
      'text-muted',
      'accent',
      'violet',
      'ink',
      'duo-dark',
      'duo-light',
      'no',
      'yes',
      'caution',
      'sp-xs',
      'sp-sm',
      'sp-md',
      'sp-lg',
      'sp-xl',
      'sp-2xl',
      'sp-3xl',
    ]) {
      expect(CSS).toMatch(new RegExp(`--${name}:\\s*\\S`));
    }
    expect(CSS_LOWER).toContain('--duo-dark: #160a3c');
    expect(CSS_LOWER).toContain('--duo-light: #ff5c8a');
    expect(CSS_LOWER).toContain('--bg: #0d0820');
  });

  it('has the 800px breakpoint, reduced motion and the new component classes', () => {
    expect(CSS).toMatch(/@media \(min-width: 800px\)/);
    expect(CSS).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    for (const cls of [
      'content',
      'steps',
      'step',
      'step-num',
      'step-title',
      'compare',
      'side',
      'side-no',
      'side-yes',
      'mark',
      'note',
      'note-title',
      'features',
      'cards',
      'card',
      'card-title',
      'card-desc',
      'site-footer',
    ]) {
      expect(CSS, `no rule for .${cls}`).toMatch(
        new RegExp(`\\.${cls}[\\s,{:.]`),
      );
    }
  });

  it('turns every transition off under reduced motion', () => {
    const block = CSS.slice(CSS.indexOf('@media (prefers-reduced-motion'));
    const transitioning = [
      ...CSS.matchAll(/([^{}]+)\{[^{}]*\btransition:/g),
    ].map((m) => m[1].trim());
    expect(transitioning.length).toBeGreaterThan(0);
    for (const selectors of transitioning) {
      for (const selector of selectors.split(',')) {
        expect(block, `reduced motion misses ${selector.trim()}`).toContain(
          selector.trim(),
        );
      }
    }
    expect(block).toContain('transition: none');
  });

  it('never hides horizontal overflow on html or body', () => {
    for (const m of CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selector = m[1].trim();
      const declarations = m[2];
      if (/(^|,)\s*(html|body)\s*(,|$)/.test(selector)) {
        expect(declarations).not.toMatch(/overflow(-x)?\s*:\s*(hidden|clip)/);
      }
    }
  });

  it('never sets a font size below 14px', () => {
    for (const m of CSS.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) {
      expect(Number(m[1])).toBeGreaterThanOrEqual(14);
    }
  });
});

describe('landing graphic', () => {
  it('keeps its own reduced-motion still frame', () => {
    expect(SVG).toContain('prefers-reduced-motion');
    expect(SVG).toContain('.still');
    expect(SVG).toContain('.anim');
  });

  it('embeds the real shelf photo crop and loads nothing external', () => {
    expect(SVG).toMatch(
      /<image id="shelf-photo"[^>]* href="data:image\/jpeg;base64,[A-Za-z0-9+/=]{1000,}"/,
    );
    const urls = SVG.match(/https?:\/\/[^\s"')]+/g) ?? [];
    expect(urls).toEqual(['http://www.w3.org/2000/svg']);
  });

  it('reads the five albums highlighted in the photo', () => {
    for (const album of [
      'Dr. Octagonecologyst',
      'a.k.a. I-D-I-O-T',
      'The Campfire Headphase',
      'God Loves Ugly',
      'Big Dada · 2001',
    ]) {
      expect(SVG).toContain(`>${album}</text>`);
    }
  });
});

describe('landing social preview', () => {
  it('ships og.png as a 1200x675 PNG', () => {
    const png = fs.readFileSync(path.join(LANDING_DIR, 'og.png'));
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(675);
  });

  it('copies og.png to the artifact root and every shipped file exists', () => {
    expect(LANDING_FILES).toContain('og.png');
    for (const name of LANDING_FILES) {
      expect(
        fs.existsSync(path.join(LANDING_DIR, name)),
        `missing landing/${name}`,
      ).toBe(true);
    }
  });

  it('has every Open Graph and Twitter card tag with its exact value', () => {
    expect(metaContent('property', 'og:type')).toBe('website');
    expect(metaContent('property', 'og:site_name')).toBe('Discogs AI Importer');
    expect(metaContent('property', 'og:title')).toBe(H1);
    expect(metaContent('property', 'og:description')).toBe(DESCRIPTION);
    expect(metaContent('property', 'og:url')).toBe(CANONICAL);
    expect(metaContent('property', 'og:image')).toBe(`${CANONICAL}og.png`);
    expect(metaContent('property', 'og:image:width')).toBe('1200');
    expect(metaContent('property', 'og:image:height')).toBe('675');
    expect(metaContent('property', 'og:image:alt')).toBe(ALT);
    expect(metaContent('name', 'twitter:card')).toBe('summary_large_image');
  });

  it('keeps og:title equal to the h1 and og:image:alt equal to the img alt', () => {
    const h1 = HTML.match(/<h1>([^<]+)<\/h1>/)?.[1];
    const alt = HTML.match(
      /<img [^>]*class="hero-picture"[^>]*alt="([^"]*)"/,
    )?.[1];
    expect(metaContent('property', 'og:title')).toBe(h1);
    expect(metaContent('property', 'og:image:alt')).toBe(alt);
  });
});
