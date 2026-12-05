import fs from 'node:fs';
import path from 'node:path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { EmptyTitle } from '@/components/ui/empty';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';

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

const read = (...p: string[]) =>
  fs.readFileSync(path.join(import.meta.dirname, ...p), 'utf8');

/** From `function name(` up to the next top-level `function `. */
function region(src: string, name: string): string {
  const start = src.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`function ${name} not found`);
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next < 0 ? undefined : next);
}

/** Every whole class token in the region's string literals. */
function sourceTokens(code: string): string[] {
  const strings = code.match(/'[^'\n]*'|"[^"\n]*"|`[^`\n]*`/g) ?? [];
  return strings.flatMap((x) => x.slice(1, -1).split(/\s+/)).filter(Boolean);
}

describe('DropdownMenu (Phase 10, D-11)', () => {
  // A Radix menu needs a portal to render, so check the source.
  const src = read('ui', 'dropdown-menu.tsx');

  it('content is a popover with an input border and a 4px violet shadow', () => {
    for (const name of ['DropdownMenuContent', 'DropdownMenuSubContent']) {
      const t = sourceTokens(region(src, name));
      expect(t).toEqual(
        expect.arrayContaining([
          'bg-popover',
          'rounded-md',
          'border',
          'border-input',
          'p-1',
          'shadow-[4px_4px_0_var(--violet)]',
        ]),
      );
      expect(t).not.toContain('shadow-md');
      expect(t).not.toContain('shadow-lg');
    }
  });

  it('items highlight violet with white text', () => {
    for (const name of [
      'DropdownMenuItem',
      'DropdownMenuCheckboxItem',
      'DropdownMenuRadioItem',
      'DropdownMenuSubTrigger',
    ]) {
      expect(sourceTokens(region(src, name))).toEqual(
        expect.arrayContaining([
          'focus:bg-accent',
          'focus:text-accent-foreground',
        ]),
      );
    }
  });

  it('the destructive item focuses pink with ink text, never a destructive tint (replaces C-6)', () => {
    const t = sourceTokens(region(src, 'DropdownMenuItem'));
    expect(t).toEqual(
      expect.arrayContaining([
        'data-[variant=destructive]:text-destructive',
        'data-[variant=destructive]:focus:bg-primary',
        'data-[variant=destructive]:focus:text-primary-foreground',
      ]),
    );
    expect(src).not.toMatch(/focus:bg-destructive\/(5|10|20)/);
  });

  it('check icons are pink and labels are small caps', () => {
    expect(sourceTokens(region(src, 'DropdownMenuCheckboxItem'))).toContain(
      'text-primary',
    );
    expect(sourceTokens(region(src, 'DropdownMenuLabel'))).toEqual(
      expect.arrayContaining([
        'text-xs',
        'font-extrabold',
        'uppercase',
        'tracking-[0.06em]',
        'text-muted-foreground',
      ]),
    );
  });
});

describe('Tooltip (Phase 10)', () => {
  const t = sourceTokens(region(read('ui', 'tooltip.tsx'), 'TooltipContent'));

  it('is white with ink text', () => {
    expect(t).toEqual(
      expect.arrayContaining([
        'bg-title',
        'text-ink',
        'rounded-sm',
        'px-4',
        'py-2',
        'text-xs',
        'fill-title',
      ]),
    );
    expect(t).not.toContain('bg-foreground');
    expect(t).not.toContain('text-background');
  });
});

describe('Sonner (Phase 10)', () => {
  const src = read('ui', 'sonner.tsx');

  it('toasts sit on the card surface with an input border, 4px radius, no shadow', () => {
    expect(src).toContain("'--normal-bg': 'var(--card)'");
    expect(src).toContain("'--normal-text': 'var(--foreground)'");
    expect(src).toContain("'--normal-border': 'var(--input)'");
    expect(src).toContain("'--border-radius': '4px'");
    expect(src).not.toMatch(/shadow/);
    expect(src).toContain('theme="dark"');
  });

  it('icons: pink success and error, violet warning, input info', () => {
    expect(src).toMatch(/<CircleCheckIcon className="[^"]*text-primary/);
    expect(src).toMatch(/<OctagonXIcon className="[^"]*text-primary/);
    expect(src).toMatch(/<TriangleAlertIcon className="[^"]*text-warning/);
    expect(src).toMatch(/<InfoIcon className="[^"]*text-input/);
    expect(src).toMatch(/<Loader2Icon className="[^"]*animate-spin/);
  });
});

describe('Skeleton, Separator, Spinner (Phase 10)', () => {
  it('Skeleton keeps its size, sits in bg-border and pulses only under motion-safe', () => {
    const t = render(h(Skeleton, { className: 'h-48' }), 'skeleton');
    expect(t).toEqual(
      expect.arrayContaining([
        'rounded-md',
        'bg-border',
        'motion-safe:animate-pulse',
        'h-48',
      ]),
    );
    expect(t).not.toContain('animate-pulse');
    expect(t).not.toContain('bg-accent');
  });

  it('Separator is bg-border', () => {
    expect(render(h(Separator), 'separator')).toContain('bg-border');
  });

  it('Spinner still spins in currentColor', () => {
    const html = renderToStaticMarkup(h(Spinner));
    expect(html).toContain('animate-spin');
    expect(html).toContain('stroke="currentColor"');
  });
});

// Source guard: the surface primitives carry no per-primitive focus ring, no
// outline removal (the global :focus-visible rule applies), no legacy cn
// package, no prose font, no medium weight and no dark: variant.
const SURFACE_FILES = [
  'card.tsx',
  'alert.tsx',
  'dialog.tsx',
  'alert-dialog.tsx',
  'dropdown-menu.tsx',
  'tooltip.tsx',
  'sonner.tsx',
  'skeleton.tsx',
  'separator.tsx',
  'spinner.tsx',
];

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
        expect(src).not.toMatch(/outline-none|outline-hidden/);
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
