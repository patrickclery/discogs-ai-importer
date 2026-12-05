import fs from 'node:fs';
import path from 'node:path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { badgeVariants } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { EmptyDescription } from '@/components/ui/empty';
import { FieldDescription } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

// Phase 10 (D-05, D-08, D-09, D-25): the landing button (4px, 2px border,
// uppercase 800), the app heights 24/32/40/48, and 4px sentence-case badges.
// Assert on whole class tokens so `hover:bg-primary-hover` is not mistaken for
// a `hover:bg-primary/90` substring.

function tokens(classes: string): string[] {
  return classes.split(/\s+/).filter(Boolean);
}

describe('buttonVariants (Phase 10, D-08/D-25)', () => {
  it('base is the landing button: 4px, 2px border, uppercase 800, no ring', () => {
    const t = tokens(buttonVariants());
    expect(t).toEqual(
      expect.arrayContaining([
        'rounded-md',
        'border-2',
        'border-transparent',
        'font-extrabold',
        'uppercase',
        'tracking-[0.06em]',
        'text-sm',
        'transition-colors',
        'duration-200',
      ]),
    );
    for (const gone of [
      'outline-none',
      'focus-visible:border-ring',
      'font-medium',
      'font-sans',
      'transition-all',
      'shadow-xs',
    ]) {
      expect(t).not.toContain(gone);
    }
    expect(t.filter((c) => /focus-visible:ring|^dark:|:dark:/.test(c))).toEqual(
      [],
    );
  });

  it.each([
    ['default', ['h-10', 'px-4', 'sm:px-6']],
    ['xs', ['h-6', 'px-2', 'text-xs']],
    ['sm', ['h-8', 'px-4']],
    ['lg', ['h-12', 'px-4', 'sm:px-6']],
    ['icon', ['h-10', 'w-10']],
    ['icon-xs', ['size-6']],
    ['icon-sm', ['size-8']],
    ['icon-lg', ['size-12']],
  ] as const)('%s size carries %j', (size, expected) => {
    expect(tokens(buttonVariants({ size }))).toEqual(
      expect.arrayContaining([...expected]),
    );
  });

  it('no size uses a half step or has-[>svg] padding', () => {
    for (const size of [
      'default',
      'xs',
      'sm',
      'lg',
      'icon',
      'icon-xs',
      'icon-sm',
      'icon-lg',
    ] as const) {
      const t = tokens(buttonVariants({ size }));
      expect(t.filter((c) => /\d\.5|has-\[>svg\]/.test(c))).toEqual([]);
    }
  });

  it('default is the pink fill with ink text and a lavender hover', () => {
    const t = tokens(buttonVariants({ variant: 'default' }));
    expect(t).toEqual(
      expect.arrayContaining([
        'bg-primary',
        'text-primary-foreground',
        'hover:bg-primary-hover',
      ]),
    );
    expect(t).not.toContain('hover:bg-primary/90');
  });

  it('secondary is a white outline that fills white on hover', () => {
    expect(tokens(buttonVariants({ variant: 'secondary' }))).toEqual(
      expect.arrayContaining([
        'border-title',
        'text-title',
        'bg-transparent',
        'hover:bg-title',
        'hover:text-ink',
      ]),
    );
  });

  it('outline is the quiet --input outline', () => {
    expect(tokens(buttonVariants({ variant: 'outline' }))).toEqual(
      expect.arrayContaining([
        'border-input',
        'text-foreground',
        'bg-transparent',
        'hover:border-title',
        'hover:text-title',
      ]),
    );
  });

  it('ghost is the violet highlight with white text', () => {
    expect(tokens(buttonVariants({ variant: 'ghost' }))).toEqual(
      expect.arrayContaining([
        'text-foreground',
        'hover:bg-accent',
        'hover:text-accent-foreground',
      ]),
    );
  });

  it('destructive is a pink outline that fills pink, never the solid default (T-10-03)', () => {
    const d = tokens(buttonVariants({ variant: 'destructive' }));
    expect(d).toEqual(
      expect.arrayContaining([
        'border-primary',
        'text-primary',
        'bg-transparent',
        'hover:bg-primary',
        'hover:text-primary-foreground',
      ]),
    );
    expect(d).not.toContain('bg-primary');
    expect(d).not.toContain('bg-destructive');
    expect(tokens(buttonVariants({ variant: 'default' }))).toContain(
      'bg-primary',
    );
  });

  it('link is white text with a pink underline and no button box', () => {
    const t = tokens(buttonVariants({ variant: 'link' }));
    expect(t).toEqual(
      expect.arrayContaining([
        'text-title',
        'underline',
        'decoration-primary',
        'decoration-2',
        'underline-offset-4',
        'hover:decoration-[3px]',
        'normal-case',
        'tracking-normal',
        'font-normal',
        'border-0',
      ]),
    );
  });

  it('a link button drops the size height and padding (compound variant wins)', () => {
    const merged = tokens(cn(buttonVariants({ variant: 'link' })));
    expect(merged).toContain('h-auto');
    expect(merged).toContain('px-0');
    expect(merged).not.toContain('h-10');
    expect(merged).not.toContain('px-4');
    expect(merged).not.toContain('sm:px-6');
  });

  it.each(['default', 'destructive', 'outline', 'secondary', 'ghost'] as const)(
    '%s button is extra-bold uppercase with no old font pin',
    (variant) => {
      const t = tokens(buttonVariants({ variant }));
      expect(t).toContain('font-extrabold');
      expect(t).toContain('uppercase');
      expect(t).not.toContain('font-sans');
      expect(t).not.toContain('font-medium');
      expect(t).not.toContain('font-prose');
    },
  );
});

describe('badgeVariants (Phase 10, D-05/D-09)', () => {
  it('base is a 4px sentence-case extra-bold badge, no pill, no ring', () => {
    const t = tokens(badgeVariants());
    expect(t).toEqual(
      expect.arrayContaining([
        'rounded-sm',
        'border',
        'px-2',
        'py-1',
        'text-xs',
        'font-extrabold',
      ]),
    );
    for (const gone of ['rounded-full', 'py-0.5', 'font-medium', 'uppercase']) {
      expect(t).not.toContain(gone);
    }
    expect(t.filter((c) => /focus-visible:ring|dark:/.test(c))).toEqual([]);
  });

  it('default and destructive are the solid pink badge with ink text', () => {
    for (const variant of ['default', 'destructive'] as const) {
      expect(tokens(badgeVariants({ variant }))).toEqual(
        expect.arrayContaining(['bg-primary', 'text-primary-foreground']),
      );
    }
  });

  it('default link-badge hovers to solid lavender', () => {
    const t = tokens(badgeVariants({ variant: 'default' }));
    expect(t).toContain('[a&]:hover:bg-primary-hover');
    expect(t).not.toContain('[a&]:hover:bg-primary/90');
  });

  it('outline (the status badge) is a quiet --input outline', () => {
    const t = tokens(badgeVariants({ variant: 'outline' }));
    expect(t).toEqual(
      expect.arrayContaining(['border-input', 'text-foreground']),
    );
    expect(t).not.toContain('bg-primary');
  });

  it('link hovers to lavender', () => {
    const t = tokens(badgeVariants({ variant: 'link' }));
    expect(t).toContain('[a&]:hover:text-primary-hover');
  });
});

// The eleven control primitives of plan 10-02. Class-string guard: the global
// :focus-visible rule does the focus job, so a primitive must not hide it or
// bring its own ring, and the cn comes from @/lib/utils (createCn).
const CONTROL_FILES = ['button', 'badge'];

describe('control primitives source guard (Phase 10, Pitfall 9)', () => {
  it.each(CONTROL_FILES)('ui/%s.tsx is on the duotone contract', (name) => {
    const src = fs.readFileSync(
      path.join(import.meta.dirname, 'ui', `${name}.tsx`),
      'utf8',
    );
    expect(src).not.toMatch(/from 'cn'/);
    expect(src).toContain("from '@/lib/utils'");
    expect(src).not.toMatch(/outline-none/);
    expect(src).not.toMatch(/focus-visible:ring|focus:ring/);
    expect(src).not.toMatch(/font-prose/);
    expect(src).not.toMatch(/font-medium/);
    expect(src).not.toMatch(/(^|[\s"'`])dark:/);
  });
});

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

describe('description links (Mocha)', () => {
  it('EmptyDescription links underline in pink and thicken on hover (Phase 10)', () => {
    const html = renderToStaticMarkup(
      h(EmptyDescription, null, h('a', { href: '/settings' }, 'Settings')),
    );
    const t = slotTokens(html, 'empty-description');
    expect(t).toContain('[&>a]:decoration-primary');
    expect(t).toContain('[&>a:hover]:decoration-[3px]');
    expect(t).not.toContain('[&>a:hover]:text-primary-hover');
  });

  it('FieldDescription links hover to lavender', () => {
    const html = renderToStaticMarkup(
      h(FieldDescription, null, h('a', { href: '/settings' }, 'Settings')),
    );
    const t = slotTokens(html, 'field-description');
    expect(t).toContain('[&>a:hover]:text-primary-hover');
    expect(t).not.toContain('[&>a:hover]:text-primary');
  });
});

describe('Input selection (Mocha)', () => {
  it('uses the global 15% mauve ::selection, not a solid primary fill', () => {
    const t = slotTokens(renderToStaticMarkup(h(Input)), 'input');
    expect(t.filter((c) => c.startsWith('selection:'))).toEqual([]);
  });
});

describe('description prose (Phase 10)', () => {
  const render = (
    el: Parameters<typeof renderToStaticMarkup>[0],
    slot: string,
  ) => slotTokens(renderToStaticMarkup(el), slot);

  it('EmptyDescription is the system font with its size, colour and 62ch measure (Phase 10)', () => {
    const t = render(h(EmptyDescription, null, 'x'), 'empty-description');
    expect(t).not.toContain('font-prose');
    expect(t).toEqual(
      expect.arrayContaining([
        'text-sm',
        'text-muted-foreground',
        'max-w-[62ch]',
        '[&>a]:decoration-primary',
        '[&>a:hover]:decoration-[3px]',
      ]),
    );
  });

  it('FieldDescription is prose and keeps its size, weight and color', () => {
    const t = render(h(FieldDescription, null, 'x'), 'field-description');
    expect(t).toContain('font-prose');
    expect(t).toEqual(
      expect.arrayContaining([
        'text-sm',
        'leading-normal',
        'font-normal',
        'text-muted-foreground',
      ]),
    );
  });
});
