import fs from 'node:fs';
import path from 'node:path';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PhotoStatusList } from './photo-status-list';

// Phase 10 (D-02, D-03): the terminal identity is gone. The asciiMono
// wordmark and the decorative ## / > prefix modules are deleted, no source
// imports them, and /upload opens with the duotone page title block and the
// plain `Photos` mini card.

const src = (...p: string[]) =>
  fs.readFileSync(path.join(import.meta.dirname, ...p), 'utf8');

const tokensOf = (html: string, re: RegExp): string[] =>
  (html.match(re)?.[1] ?? '').split(/\s+/).filter(Boolean);

describe('terminal components (deleted, D-02)', () => {
  it.each(['ascii-wordmark.tsx', 'md-prefix.tsx'])(
    '%s no longer exists',
    (file) => {
      expect(fs.existsSync(path.join(import.meta.dirname, file))).toBe(false);
    },
  );

  it('no non-test source imports either module', () => {
    const root = path.join(import.meta.dirname, '..');
    const files = (fs.readdirSync(root, { recursive: true }) as string[])
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
      .map((f) => f.split(path.sep).join('/'));
    expect(files.length).toBeGreaterThan(80);
    const offenders = files.filter((f) =>
      /ascii-wordmark|md-prefix/.test(
        fs.readFileSync(path.join(root, f), 'utf8'),
      ),
    );
    expect(offenders).toEqual([]);
  });
});

describe('PhotoStatusList (empty)', () => {
  const html = renderToStaticMarkup(
    h(
      QueryClientProvider,
      { client: new QueryClient() },
      h(PhotoStatusList, { initialPhotos: [] }),
    ),
  );

  it('is a mini card that keeps gap-0 and py-0, with no numeral', () => {
    const open = html.match(/<div[^>]*data-slot="card"[^>]*>/)?.[0] ?? '';
    expect(open).toContain('data-variant="mini"');
    const t = tokensOf(open, /class="([^"]*)"/);
    expect(t).toContain('gap-0');
    expect(t).toContain('py-0');
    expect(html).not.toContain('data-corner-numeral');
  });

  it('titles the card Photos, extra-bold heading, no ## prefix', () => {
    const h2 = html.match(/<h2([^>]*)>([^<]*)<\/h2>/);
    expect(h2?.[2]).toBe('Photos');
    const t = tokensOf(h2?.[0] ?? '', /class="([^"]*)"/);
    expect(t).toContain('text-heading');
    expect(t).toContain('font-extrabold');
    expect(html).not.toContain('select-none');
  });

  it('keeps the empty line wording, centred, with no prompt glyph', () => {
    const p = html.match(
      /<p([^>]*)>(No photos yet\. Photos you drop appear here with their progress\.)<\/p>/,
    );
    expect(p, 'empty line').not.toBeNull();
    const t = tokensOf(p?.[0] ?? '', /class="([^"]*)"/);
    expect(t).toContain('text-center');
    expect(t).toContain('py-8');
    expect(t).toContain('text-muted-foreground');
    expect(html).not.toContain('&gt; ');
  });
});

describe.each([['page.tsx'], ['page.demo.tsx']])(
  '/upload %s (source)',
  (file) => {
    const s = src('..', 'app', 'upload', file);
    const BAR =
      '<span aria-hidden="true" className="block h-[6px] w-12 bg-primary" />';
    const H1 =
      '<h1 className="text-display font-extrabold tracking-[-0.035em] text-title">';

    it('has the title bar, then the display h1, then the intro', () => {
      const bar = s.indexOf(BAR);
      const h1 = s.indexOf(H1);
      const intro = s.indexOf(
        '<p className="max-w-[62ch] text-sm text-foreground">',
      );
      expect(bar).toBeGreaterThan(-1);
      expect(h1).toBeGreaterThan(bar);
      expect(intro).toBeGreaterThan(h1);
    });

    it('keeps the intro wording', () => {
      expect(s.replace(/\s+/g, ' ')).toContain(
        'Drop photos of your CD shelves.',
      );
    });

    it('renders no wordmark, prefix or gradient title', () => {
      expect(s).not.toMatch(/AsciiWordmark|MdPrefix|gradient-text|ascii-art/);
    });
  },
);
