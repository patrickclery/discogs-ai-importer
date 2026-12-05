import fs from 'node:fs';
import path from 'node:path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { EmptyTitle } from '@/components/ui/empty';

// Phase 10 (D-05, D-10, D-11, D-12): flat cards with a featured pink bar, the
// landing note alert, hard offset shadows on floating surfaces. Assert on whole
// class tokens, never substrings.

function tokens(classes: string): string[] {
  return classes.split(/\s+/).filter(Boolean);
}

/** Class tokens of the element carrying the given data-slot. */
function slotTokens(html: string, slot: string): string[] {
  const tag = html.match(new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`));
  const cls = tag?.[0].match(/class="([^"]*)"/)?.[1] ?? '';
  // renderToStaticMarkup escapes & and > inside attribute values.
  return tokens(
    cls
      .replaceAll('&gt;', '>')
      .replaceAll('&lt;', '<')
      .replaceAll('&amp;', '&'),
  );
}

const render = (el: Parameters<typeof renderToStaticMarkup>[0], slot: string) =>
  slotTokens(renderToStaticMarkup(el), slot);

describe('Card (Phase 10, D-10/D-12)', () => {
  const cardHtml = (variant?: 'default' | 'mini' | 'featured') =>
    renderToStaticMarkup(h(Card, variant ? { variant } : {}, 'x'));

  const FLAT = ['bg-card', 'rounded-md', 'text-card-foreground'];
  const NEVER = [
    'border',
    'shadow-sm',
    'card-mini',
    'card-featured',
    'overflow-hidden',
    'isolate',
  ];

  it('default is flat and carries no data-variant', () => {
    const html = cardHtml();
    const t = slotTokens(html, 'card');
    expect(t).toEqual(expect.arrayContaining(FLAT));
    for (const gone of NEVER) expect(t).not.toContain(gone);
    expect(html).not.toContain('data-variant');
  });

  it('mini is flat with data-variant="mini" and no left bar', () => {
    const html = cardHtml('mini');
    const t = slotTokens(html, 'card');
    expect(html).toContain('data-variant="mini"');
    expect(t).toEqual(expect.arrayContaining(FLAT));
    for (const gone of [...NEVER, 'border-l-[6px]', 'border-primary']) {
      expect(t).not.toContain(gone);
    }
  });

  it('featured is flat plus the 6px pink left bar', () => {
    const html = cardHtml('featured');
    const t = slotTokens(html, 'card');
    expect(html).toContain('data-variant="featured"');
    expect(t).toEqual(
      expect.arrayContaining([
        ...FLAT,
        'border-l-[6px]',
        'border-primary',
        'rounded-l-none',
      ]),
    );
    for (const gone of NEVER) expect(t).not.toContain(gone);
  });

  it('CardTitle is heading size, extra-bold and tight', () => {
    expect(render(h(CardTitle, null, 'x'), 'card-title')).toEqual(
      expect.arrayContaining([
        'text-heading',
        'font-extrabold',
        'tracking-[-0.02em]',
      ]),
    );
  });

  it('CardDescription is 14px muted, no prose font', () => {
    const t = render(h(CardDescription, null, 'x'), 'card-description');
    expect(t).toEqual(
      expect.arrayContaining(['text-sm', 'text-muted-foreground']),
    );
    expect(t).not.toContain('font-prose');
  });
});

describe('Alert (Phase 10, D-05: the landing note)', () => {
  it('default is a violet 6px bar on the card with a yellow icon and pink title', () => {
    const t = render(
      h(Alert, null, h(AlertTitle, null, 't'), h(AlertDescription, null, 'x')),
      'alert',
    );
    expect(t).toEqual(
      expect.arrayContaining([
        'border-l-[6px]',
        'border-violet',
        'bg-card',
        'rounded-r-md',
        'rounded-l-none',
        'px-6',
        'py-4',
        '[&>svg]:text-warning',
        '*:data-[slot=alert-title]:text-primary',
      ]),
    );
    expect(t).not.toContain('border');
  });

  it('destructive has a pink bar, destructive icon and title, foreground description', () => {
    const t = render(
      h(Alert, { variant: 'destructive' }, h(AlertDescription, null, 'x')),
      'alert',
    );
    expect(t).toEqual(
      expect.arrayContaining([
        'border-l-[6px]',
        'border-primary',
        'bg-card',
        'text-destructive',
        '[&>svg]:text-destructive',
        '*:data-[slot=alert-description]:text-foreground',
      ]),
    );
    expect(t).not.toContain('border-violet');
    expect(t).not.toContain('*:data-[slot=alert-description]:text-destructive');
  });

  it('AlertTitle is extra-bold and AlertDescription is 14px muted without prose', () => {
    expect(render(h(AlertTitle, null, 'x'), 'alert-title')).toContain(
      'font-extrabold',
    );
    const d = render(h(AlertDescription, null, 'x'), 'alert-description');
    expect(d).toEqual(
      expect.arrayContaining(['text-sm', 'text-muted-foreground']),
    );
    expect(d).not.toContain('font-prose');
  });

  it('alert text wraps long words (E17)', () => {
    expect(
      render(h(AlertDescription, null, 'x'), 'alert-description'),
    ).toContain('break-words');
  });
});

describe('titles carry no prose font (Phase 10, D-02)', () => {
  it('CardTitle, AlertTitle and EmptyTitle never use font-prose', () => {
    expect(render(h(CardTitle, null, 'x'), 'card-title')).not.toContain(
      'font-prose',
    );
    expect(render(h(AlertTitle, null, 'x'), 'alert-title')).not.toContain(
      'font-prose',
    );
    expect(render(h(EmptyTitle, null, 'x'), 'empty-title')).not.toContain(
      'font-prose',
    );
  });
});

// Source guard: the surface primitives carry no per-primitive focus ring, no
// outline removal (the global :focus-visible rule applies), no legacy cn
// package, no prose font, no medium weight and no dark: variant.
const SURFACE_FILES = ['card.tsx', 'alert.tsx'];

describe('SURFACE_FILES source guard (Phase 10, D-14/D-05)', () => {
  for (const file of SURFACE_FILES) {
    describe(file, () => {
      const src = fs.readFileSync(
        path.join(import.meta.dirname, 'ui', file),
        'utf8',
      );

      it('merges classes through @/lib/utils', () => {
        expect(src).not.toMatch(/from 'cn'/);
      });

      it('has no outline removal and no per-primitive focus ring', () => {
        expect(src).not.toMatch(/outline-none/);
        expect(src).not.toMatch(/focus-visible:ring|focus:ring/);
        expect(src).not.toMatch(/focus-visible:border-ring/);
      });

      it('has no prose font, medium weight or dark variant', () => {
        expect(src).not.toMatch(/font-prose/);
        expect(src).not.toMatch(/font-medium/);
        expect(src).not.toMatch(/(^|[\s'"`])dark:/);
      });
    });
  }
});
