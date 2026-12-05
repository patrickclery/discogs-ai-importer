import fs from 'node:fs';
import path from 'node:path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { badgeVariants } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { EmptyDescription } from '@/components/ui/empty';
import { FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { toggleVariants } from '@/components/ui/toggle';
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

  it('outline (the status badge) is a quiet --input outline on the sunken bg-muted well (G-10-3)', () => {
    const t = tokens(badgeVariants({ variant: 'outline' }));
    expect(t).toEqual(
      expect.arrayContaining(['border-input', 'bg-muted', 'text-foreground']),
    );
    expect(t).not.toContain('bg-primary');
    // The only at-rest fill is bg-muted: a lighter tint would drop the violet
    // TriangleAlert under 3:1. Variant-prefixed hover tokens do not start with bg-.
    expect(t.filter((c) => c.startsWith('bg-'))).toEqual(['bg-muted']);
    expect(t).toEqual(
      expect.arrayContaining([
        '[a&]:hover:bg-accent',
        '[a&]:hover:text-accent-foreground',
      ]),
    );
  });

  it('link hovers to lavender', () => {
    const t = tokens(badgeVariants({ variant: 'link' }));
    expect(t).toContain('[a&]:hover:text-primary-hover');
  });
});

// The eleven control primitives of plan 10-02. Class-string guard: the global
// :focus-visible rule does the focus job, so a primitive must not hide it or
// bring its own ring, and the cn comes from @/lib/utils (createCn).
const CONTROL_FILES = [
  'button',
  'badge',
  'input',
  'textarea',
  'checkbox',
  'radio-group',
  'select',
  'toggle',
  'toggle-group',
  'label',
  'field',
];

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

describe('description links (Phase 10)', () => {
  it('EmptyDescription links underline in pink and thicken on hover (Phase 10)', () => {
    const html = renderToStaticMarkup(
      h(EmptyDescription, null, h('a', { href: '/settings' }, 'Settings')),
    );
    const t = slotTokens(html, 'empty-description');
    expect(t).toContain('[&>a]:decoration-primary');
    expect(t).toContain('[&>a:hover]:decoration-[3px]');
    expect(t).not.toContain('[&>a:hover]:text-primary-hover');
  });

  it('FieldDescription links underline in pink and thicken on hover (Phase 10)', () => {
    const html = renderToStaticMarkup(
      h(FieldDescription, null, h('a', { href: '/settings' }, 'Settings')),
    );
    const t = slotTokens(html, 'field-description');
    expect(t).toContain('[&>a]:decoration-primary');
    expect(t).toContain('[&>a:hover]:decoration-[3px]');
    expect(t).not.toContain('[&>a:hover]:text-primary-hover');
  });
});

describe('Input and Textarea (Phase 10)', () => {
  const well = [
    'h-10',
    'rounded-md',
    'border-2',
    'border-input',
    'bg-muted',
    'px-4',
    'text-sm',
    'text-foreground',
    'placeholder:text-muted-foreground',
    'focus-visible:border-primary',
    'aria-invalid:border-destructive',
  ];

  it('input is a 40px well in the muted colour', () => {
    const t = slotTokens(renderToStaticMarkup(h(Input)), 'input');
    expect(t).toEqual(expect.arrayContaining(well));
  });

  it('input drops the old shadow, 16px mobile text, dark tokens and selection fill', () => {
    const t = slotTokens(renderToStaticMarkup(h(Input)), 'input');
    for (const gone of ['shadow-xs', 'text-base', 'md:text-sm']) {
      expect(t).not.toContain(gone);
    }
    expect(t.filter((c) => c.startsWith('dark:'))).toEqual([]);
    // The global ::selection applies; no solid selection: fill.
    expect(t.filter((c) => c.startsWith('selection:'))).toEqual([]);
  });

  it('textarea is the same well with a minimum height instead of h-10', () => {
    const t = slotTokens(renderToStaticMarkup(h(Textarea)), 'textarea');
    expect(t).toEqual(
      expect.arrayContaining(
        well.filter((c) => c !== 'h-10').concat(['min-h-16', 'py-2']),
      ),
    );
    expect(t).not.toContain('h-10');
    expect(t).not.toContain('shadow-xs');
    expect(t).not.toContain('md:text-sm');
  });
});

describe('Select (Phase 10)', () => {
  // A Radix select renders in a portal, so assert on the source tokens.
  const src = fs.readFileSync(
    path.join(import.meta.dirname, 'ui', 'select.tsx'),
    'utf8',
  );

  it('trigger is a 40px well, 32px when small', () => {
    for (const c of [
      'rounded-md',
      'border-2',
      'border-input',
      'bg-muted',
      'px-4',
      'text-sm',
      'data-[size=default]:h-10',
      'data-[size=sm]:h-8',
      'focus-visible:border-primary',
    ]) {
      expect(src).toContain(c);
    }
    expect(src).not.toContain('shadow-xs');
  });

  it('content is a popover with the violet hard shadow and a pink check', () => {
    expect(src).toContain('bg-popover');
    expect(src).toContain('border-input');
    expect(src).toContain('shadow-[4px_4px_0_var(--violet)]');
    expect(src).toContain('focus:bg-accent');
    expect(src).toContain('focus:text-accent-foreground');
    expect(src).toContain('text-primary');
  });
});

describe('Checkbox and RadioGroup (Phase 10, D-13)', () => {
  it('checkbox is a 16px box that fills pink with an ink glyph', () => {
    const html = renderToStaticMarkup(h(Checkbox));
    const t = slotTokens(html, 'checkbox');
    expect(t).toEqual(
      expect.arrayContaining([
        'size-4',
        'rounded-sm',
        'border-2',
        'border-input',
        'bg-muted',
        'data-[state=checked]:bg-primary',
        'data-[state=checked]:border-primary',
        'data-[state=checked]:text-primary-foreground',
        'data-[state=indeterminate]:bg-primary',
        'data-[state=indeterminate]:border-primary',
        'data-[state=indeterminate]:text-primary-foreground',
      ]),
    );
    expect(t).not.toContain('shadow-xs');
  });

  it('checkbox glyph is size-3, not a half step', () => {
    const src = fs.readFileSync(
      path.join(import.meta.dirname, 'ui', 'checkbox.tsx'),
      'utf8',
    );
    expect(src).toContain('size-3 ');
    expect(src).not.toContain('size-3.5');
  });

  it('radio is a 16px circle with a pink dot', () => {
    const html = renderToStaticMarkup(
      h(RadioGroup, null, h(RadioGroupItem, { value: 'a' })),
    );
    expect(slotTokens(html, 'radio-group')).toContain('gap-2');
    const t = slotTokens(html, 'radio-group-item');
    expect(t).toEqual(
      expect.arrayContaining([
        'size-4',
        'rounded-full',
        'border-2',
        'border-input',
        'bg-muted',
        'data-[state=checked]:border-primary',
      ]),
    );
    // The indicator only renders when checked, so read the dot from source.
    const src = fs.readFileSync(
      path.join(import.meta.dirname, 'ui', 'radio-group.tsx'),
      'utf8',
    );
    expect(src).toContain('size-2');
    expect(src).toContain('fill-primary');
  });
});

describe('toggleVariants (Phase 10, D-13)', () => {
  it('keeps the group/toggle hook the status tab counts key off', () => {
    expect(tokens(toggleVariants())).toContain('group/toggle');
    expect(tokens(toggleVariants({ variant: 'outline' }))).toContain(
      'group/toggle',
    );
  });

  it('is an uppercase chip whose selected state fills pink with ink text', () => {
    const t = tokens(toggleVariants());
    expect(t).toEqual(
      expect.arrayContaining([
        'h-8',
        'px-4',
        'rounded-md',
        'border-2',
        'border-input',
        'text-xs',
        'font-extrabold',
        'uppercase',
        'tracking-[0.06em]',
        'bg-transparent',
        'data-[state=on]:bg-primary',
        'data-[state=on]:border-primary',
        'data-[state=on]:text-primary-foreground',
        'data-[state=off]:hover:border-title',
        'data-[state=off]:hover:text-title',
      ]),
    );
    expect(t).not.toContain('hover:bg-muted');
    expect(t).not.toContain('outline-none');
    expect(
      t.filter((c) => /focus-visible:ring|focus-visible:border/.test(c)),
    ).toEqual([]);
  });

  it.each([
    ['sm', ['h-8', 'px-4']],
    ['default', ['h-8', 'px-4']],
    ['lg', ['h-10', 'px-4']],
  ] as const)('%s size carries %j with no min width', (size, expected) => {
    const t = tokens(toggleVariants({ size }));
    expect(t).toEqual(expect.arrayContaining([...expected]));
    expect(t.filter((c) => /^min-w-|px-1\.5|px-2\.5/.test(c))).toEqual([]);
  });
});

describe('Field and Label (Phase 10, D-20)', () => {
  it('label is 14px extra-bold with an 8px gap to the control', () => {
    const t = slotTokens(renderToStaticMarkup(h(Label, null, 'x')), 'label');
    expect(t).toEqual(
      expect.arrayContaining(['text-sm', 'font-extrabold', 'gap-2']),
    );
    expect(t).not.toContain('font-medium');
  });

  it('field label is extra-bold and sits gap-2 from its control', () => {
    const t = slotTokens(
      renderToStaticMarkup(h(FieldLabel, null, 'x')),
      'field-label',
    );
    expect(t).toContain('font-extrabold');
    expect(t).not.toContain('font-medium');
    expect(t.filter((c) => c.startsWith('dark:'))).toEqual([]);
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

  it('FieldDescription is the system font at 12px, muted', () => {
    const t = render(h(FieldDescription, null, 'x'), 'field-description');
    expect(t).not.toContain('font-prose');
    expect(t).toEqual(
      expect.arrayContaining(['text-xs', 'text-muted-foreground']),
    );
  });
});
