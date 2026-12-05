import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Phase 10 (D-11, D-13): dialogs and alert dialogs sit on the card surface
// with a hard violet offset shadow; the bulk bar is a solid pink tile. Radix
// content renders in a portal and the bulk bar needs the selection context, so
// these check the source, scoped to one function's region.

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
function tokens(code: string): string[] {
  const strings = code.match(/'[^'\n]*'|"[^"\n]*"/g) ?? [];
  return strings.flatMap((s) => s.slice(1, -1).split(/\s+/)).filter(Boolean);
}

const dialog = read('ui', 'dialog.tsx');
const alertDialog = read('ui', 'alert-dialog.tsx');

describe('dialog surfaces (Phase 10, D-11)', () => {
  for (const [file, src, name] of [
    ['dialog.tsx', dialog, 'DialogContent'],
    ['alert-dialog.tsx', alertDialog, 'AlertDialogContent'],
  ] as const) {
    it(`${file} ${name} is a card with a 1px input border and an 8px violet shadow`, () => {
      const t = tokens(region(src, name));
      expect(t).toEqual(
        expect.arrayContaining([
          'bg-card',
          'rounded-md',
          'border',
          'border-input',
          'p-6',
          'gap-4',
          'shadow-[8px_8px_0_var(--violet)]',
          'z-50',
          'max-w-[calc(100%-2rem)]',
          'data-[state=open]:animate-in',
          'data-[state=closed]:animate-out',
          'data-[state=open]:zoom-in-95',
        ]),
      );
      for (const gone of [
        'card-featured',
        'bg-background',
        'shadow-lg',
        'outline-none',
      ]) {
        expect(t).not.toContain(gone);
      }
      expect(t.filter((c) => c.startsWith('focus-visible:ring'))).toEqual([]);
    });
  }

  for (const [file, src, name] of [
    ['dialog.tsx', dialog, 'DialogOverlay'],
    ['alert-dialog.tsx', alertDialog, 'AlertDialogOverlay'],
  ] as const) {
    it(`${file} ${name} is an 80% ink veil`, () => {
      const t = tokens(region(src, name));
      expect(t).toContain('bg-ink/80');
      expect(t).not.toContain('bg-black/50');
    });
  }

  for (const [file, src, name] of [
    ['dialog.tsx', dialog, 'DialogTitle'],
    ['alert-dialog.tsx', alertDialog, 'AlertDialogTitle'],
  ] as const) {
    it(`${file} ${name} is heading size and extra-bold`, () => {
      const t = tokens(region(src, name));
      expect(t).toEqual(
        expect.arrayContaining(['text-heading', 'font-extrabold']),
      );
      expect(t).not.toContain('font-medium');
    });
  }

  for (const [file, src, name] of [
    ['dialog.tsx', dialog, 'DialogDescription'],
    ['alert-dialog.tsx', alertDialog, 'AlertDialogDescription'],
  ] as const) {
    it(`${file} ${name} is 14px muted without the prose font`, () => {
      const t = tokens(region(src, name));
      expect(t).toEqual(
        expect.arrayContaining(['text-sm', 'text-muted-foreground']),
      );
      expect(t).not.toContain('font-prose');
    });
  }

  for (const [file, src, name] of [
    ['dialog.tsx', dialog, 'DialogFooter'],
    ['alert-dialog.tsx', alertDialog, 'AlertDialogFooter'],
  ] as const) {
    it(`${file} ${name} right-aligns with gap-2`, () => {
      expect(tokens(region(src, name))).toEqual(
        expect.arrayContaining(['gap-2', 'sm:justify-end']),
      );
    });
  }

  it('alert dialog actions keep the button variants (T-10-16)', () => {
    expect(region(alertDialog, 'AlertDialogAction')).toContain(
      "variant = 'default'",
    );
    expect(region(alertDialog, 'AlertDialogCancel')).toContain(
      "variant = 'outline'",
    );
  });
});

describe('bulk import bar is a pink tile (Phase 10, D-13)', () => {
  const src = read('bulk-import-bar.tsx');

  it('the sticky wrapper is a rounded tile-accent bar', () => {
    const sticky = (
      src.match(/"[^"\n]*sticky bottom-4 z-30[^"\n]*"/g) ?? []
    ).map((s) => s.slice(1, -1).split(/\s+/));
    expect(sticky).toHaveLength(1);
    const t = sticky[0];
    expect(t).toEqual(
      expect.arrayContaining([
        'sticky',
        'bottom-4',
        'z-30',
        'tile-accent',
        'rounded-md',
        'px-6',
        'py-4',
      ]),
    );
    for (const gone of [
      'card-featured',
      'bg-card',
      'shadow-sm',
      'rounded-xl',
      'px-4',
      'py-2',
    ]) {
      expect(t).not.toContain(gone);
    }
  });

  it('the selected count is extra-bold with a tabular mono number', () => {
    expect(src).toContain('className="text-sm font-extrabold"');
    expect(src).toContain('font-mono tabular-nums');
  });

  it('its tooltip trigger carries no ring or outline removal', () => {
    expect(src).not.toMatch(/outline-none|focus-visible:ring/);
  });

  it('still wraps at 320px', () => {
    expect(src).toContain('flex flex-wrap items-center');
  });
});
