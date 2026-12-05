# Phase 10: Duotone app redesign - Pattern Map

**Mapped:** 2026-12-04
**Files analyzed:** ~75 modified, 3 new tests, 5 deleted (grouped below by RESEARCH's coarse plan 10-01..10-07; the final split is 10-01..10-11, see ROADMAP: its 10-07 sweep is plan 10-11)
**Analogs found:** all in-repo; every analog below is git-tracked (`git ls-files` verified for the style tests and `landing/landing.css`).

No new dependencies. Pure restyle: class strings and CSS only. RESEARCH.md "Exact File Inventory" is the authoritative per-file list; this map gives the pattern to copy per file group.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `src/app/globals.css` (rewrite) | config (tokens) | transform | `landing/landing.css` `:root` lines 5-30 plus current `globals.css` structure | exact |
| `src/lib/utils.ts` | utility | transform | itself (`export { cn } from 'cn';`) | self |
| `src/app/layout.tsx`, `layout.demo.tsx` | component (layout) | request-response | themselves (fonts import line 6 / 8 and `className` with font vars) | self |
| `src/components/ui/*.tsx` (23) | component (cva primitive) | request-response | `ui/button.tsx`, `ui/badge.tsx` | exact |
| `bulk-import-bar.tsx` | component | event-driven | `.note` / `.card` in `landing.css` | partial |
| shell, upload, spines, matches, settings components | component | request-response | class-sweep only; rules in Shared Patterns | n/a |
| `src/app/globals-css.test.ts` (rewrite) | test | file-I/O (reads CSS) | itself lines 1-60 helpers | exact |
| `src/components/duotone-variants.test.ts` (git mv from `mocha-variants.test.ts`) | test | transform | `mocha-variants.test.ts` | exact |
| `src/app/demo-parity.test.ts` (new) | test | file-I/O | `src/demo/landing.test.ts:345-365` plus `globals-css.test.ts` helpers | role-match |
| `src/app/duotone-guards.test.ts` (new) | test | file-I/O | `terminal-touches.test.ts` `src()` helper | role-match |
| `terminal-touches.test.ts`, `markdown-touches.test.ts` | test | file-I/O | themselves | self |
| 320px app smoke (10-07) | script | request-response | `scripts/demo/smoke.ts` harness | role-match |

## Pattern Assignments

### `src/app/globals.css` (config, transform)

**Analog:** `landing/landing.css` (palette and component idioms) plus the current file's block structure.

**Landing tokens to mirror** (`landing/landing.css:5-30`):
```css
:root {
  color-scheme: dark;
  --bg: #0d0820;  --surface: #1f1250;  --border: #2e2160;  --border-strong: #8f7aa8;
  --heading: #ffffff;  --text: #e9dcf0;  --text-muted: #b3a3c7;  --duo-dark: #160a3c;
  --accent: #ff5c8a;  --accent-hover: #ff86a8;  --violet: #6e4bff;  --ink: #0d0820;
}
```
App token map must follow RESEARCH Pitfall 3 (shadcn `--accent` is violet, `--primary` is landing `--accent` pink). Define landing-named aliases (`--violet`, `--ink`, `--title`, `--pink`) in `:root`; `--color-*` literal hex in `@theme inline` are not runtime-remappable.

**Focus ring** (`landing.css:76-79`, port to a global base rule):
```css
a:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
```
App version (RESEARCH Code Examples): `:focus-visible { outline: 3px solid var(--ring); outline-offset: 3px; }` in `@layer base`, plus reduced-motion block scoped to skeleton/pulse (not `animate-spin`).

**`.note` bar to port** (`landing.css:452-458`), basis for Alert and featured left bar:
```css
.note { padding: var(--sp-md) var(--sp-lg); border-left: 6px solid var(--caution);
  border-radius: 0 4px 4px 0; background: var(--surface); color: var(--heading); }
.content .note-title { color: var(--accent); font-weight: 800; }
```
Write the bar as `border-l-[6px]` (or `h-[6px]`), not `h-1.5` (RESEARCH Open Q4).

**Tiles to port** (`landing.css:326-350` `.step`, `:480-520` `.card`):
```css
.step { padding: var(--sp-lg); border-radius: 4px; background: var(--violet); color: var(--heading); }
.card { padding: var(--sp-xl) var(--sp-lg); border-radius: 4px; background: var(--accent); color: var(--ink); }
.card:hover { transform: translate(-4px, -4px); box-shadow: 4px 4px 0 var(--heading); }
```
Becomes `.tile-accent` / `.tile-violet`. Use a literal fill, never `background: var(--primary)` in the rule that remaps `--primary` (Pitfall 2):
```css
.tile-accent { background: #ff5c8a; color: #0d0820;
  --foreground: #0d0820; --muted-foreground: #0d0820; --ring: #0d0820; --input: #0d0820;
  --primary: #0d0820; --primary-foreground: #ffffff; --primary-hover: #1f1250; }
```

**Disc glyph** (`landing.css:108-121`, `.wordmark::before`) is the header logo replacement for the removed `Disc3` in `app-header.tsx`:
```css
radial-gradient(circle, var(--ink) 0 2px, var(--violet) 3px 5px, var(--accent) 6px)
```

**Constraints:** keep `@theme inline` and `:root` flat (no nested braces; tests regex them with `[^}]*`). Delete scanline, `.card-featured/.card-mini/.gradient-text/.glow/.cursor-blink/.ascii-art`, `@keyframes blink`, `--glow`, `--cyan`. Keep `--sidebar*`, `--chart-1..5`, `--success`, `--warning`, `--selection`. File is stored Biome-formatted; run `biome check --write`.

---

### `src/lib/utils.ts` (utility)

Current: `export { cn } from 'cn';`. Replace with (RESEARCH Pitfall 1, verified):
```ts
import { createCn } from 'cn/config';
export const cn = createCn({
  extend: { classGroups: { 'font-size': [{ text: ['heading', 'display'] }] } },
});
```
Every file doing `import { cn } from 'cn'` (26: `ui/*` plus `collection-folder-field`, `dropzone`, `nav-link`, `photo-status-badge`, `review-status-filter`, `status-indicator`) switches to `@/lib/utils` in the plan that owns it. Guard test: `cn('text-heading text-foreground')` contains both.

---

### `src/components/ui/button.tsx`, `badge.tsx` (and sibling primitives) (component, cva)

**Analog:** the files themselves; the cva shape stays, only strings change.

**Imports** (`button.tsx:1-4`):
```ts
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';            // becomes '@/lib/utils'
import { Slot } from 'radix-ui';
import type * as React from 'react';
```

**Base string to restyle** (`button.tsx:6`): remove `outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50` (global focus ring replaces them; `outline-none` beats the base-layer rule). Keep `[&_svg:not([class*='size-'])]:size-4`, `aria-invalid:*`, `disabled:*`. Remove `dark:` variants (dark only).

**Variants and sizes to change** (`button.tsx:9-31`): default `hover:bg-primary-hover` stays; destructive `bg-destructive text-destructive-foreground hover:bg-destructive/90` loses `dark:*`; sizes `default h-9 -> h-10`, `lg h-10 -> h-12`, `icon size-9 -> h-10 w-10`. Keep `data-slot`, `data-variant`, `data-size` hooks (`button.tsx:55-57`).

**Badge** (`badge.tsx:6`): `rounded-full -> rounded-sm` (4px), drop `py-0.5`, `font-medium -> font-extrabold` per spec, drop `focus-visible:*`. Keep `[a&]:hover:*` link-badge pattern.

**Card** (`card.tsx:69`, `font-prose text-sm text-muted-foreground`): drop `font-prose` (9 sites listed in RESEARCH). Card variants: default/mini = flat `bg-card rounded-md`; featured = `border-l-[6px] border-primary rounded-l-none`. Dialog/AlertDialog content: `bg-card border border-input shadow-[8px_8px_0_var(--violet)]` replaces `card-featured`.

**Toggle:** must keep the `group/toggle` class (`review-status-filter.test.ts` asserts `toggleVariants()` has it).

**Shared rule:** never add `filter/opacity/grayscale` to any file that renders an `<img>` (10 files in RESEARCH). Only `dropzone.tsx:47` `opacity-60` is allowed.

---

### `src/app/layout.tsx` / `layout.demo.tsx` (layout)

Current wiring to remove (`layout.tsx:6,19`):
```tsx
import { asciiMono, geistMono, plexSans } from './fonts';
className={`dark ${geistMono.variable} ${plexSans.variable} ${asciiMono.variable} h-full antialiased`}
```
Becomes `className="dark h-full antialiased"`. `<main className="mx-auto max-w-6xl px-6 py-8">` and `viewport` stay byte-identical between the two layouts (demo-parity test). Delete `src/app/fonts.ts`, `src/app/fonts/*`. Demo banner in `src/demo/demo-root.tsx` changes in the same task.

---

### `src/app/globals-css.test.ts` (test, file-I/O) rewrite in place

**Keep helpers** (`globals-css.test.ts:1-33`, plus `contrastRatio` ~60-95):
```ts
const css = fs.readFileSync(path.join(import.meta.dirname, 'globals.css'), 'utf8');
function rootBlock(): string {
  const m = css.match(/^:root\s*\{([^}]*)\}/m);
  if (!m) throw new Error(':root block not found');
  return m[1];
}
function rootVars(): Record<string, string> { /* matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g) */ }
function themeInline(): string { /* css.match(/@theme inline\s*\{([^}]*)\}/) */ }
```
Replace the `MOCHA` map (line 33+) with the UI-SPEC token map (`const DUOTONE = {...}`), swap contrast pairs for the spec table, delete font/ascii_mono/card-mini/scanline blocks, add absence assertions (no `body::before`, `.gradient-text`, `.glow`, `.cursor-blink`) and presence of `:focus-visible`, `tile-accent`, `tile-violet`, reduced-motion.

### `src/app/demo-parity.test.ts` (new, test)

**Analog:** landing regex at `src/demo/landing.test.ts:345-365` (`expect(CSS).toMatch(new RegExp(\`--${name}:\\s*\\S\`))`) and `globals-css.test.ts` helpers. Parse `landing/landing.css` `:root` (lines 5-30) with the same `--name: #hex;` regex and compare through the explicit map in RESEARCH Code Examples (`PAIRS`). Never match by name (`--accent` differs). Also assert `layout.tsx` and `layout.demo.tsx` share `<main>` classes, `viewport`, no font imports, no `Disc3`.

### `src/components/duotone-variants.test.ts` (git mv, rewrite)

**Analog** (`mocha-variants.test.ts:1-60`): the whole-token assertion style.
```ts
function tokens(classes: string): string[] { return classes.split(/\s+/).filter(Boolean); }
it('default hovers to solid ...', () => {
  const t = tokens(buttonVariants({ variant: 'default' }));
  expect(t).toContain('hover:bg-primary-hover');
  expect(t).not.toContain('hover:bg-primary/90');
});
```
Keep the imports (`Alert*`, `badgeVariants`, `buttonVariants`, `CardDescription/Title`, `EmptyDescription/Title`, `FieldDescription`, `Input`, `renderToStaticMarkup`, `createElement as h`). Rewrite expectations to spec strings: `h-10`, `rounded-sm` badge, no `font-prose`, no `focus-visible:ring-*`, no `outline-none`. Use `git mv` so history follows.

### `src/app/duotone-guards.test.ts` (new, test)

**Analog:** the `src()` helper in `terminal-touches.test.ts:14-18`:
```ts
const src = (...p: string[]) => fs.readFileSync(path.join(import.meta.dirname, ...p), 'utf8');
```
Walk `src/**/*.tsx` (non-test) asserting absence of: `gradient-text`, `font-prose`, `glow`, `cursor-blink`, `card-mini|card-featured`, `MdPrefix`, `AsciiWordmark`, `outline-none`, `asciiMono`; `text-warning` only on icon lines; plus the `cn('text-heading text-foreground')` check.

### `terminal-touches.test.ts`, `markdown-touches.test.ts` (rewrite, 10-07)

Keep the `PhotoStatusList` render harness (`terminal-touches.test.ts:1-12`, `QueryClientProvider` plus `renderToStaticMarkup`) and the "Photos card is a mini Card" assertion. Delete `WORDMARK`/`AsciiWordmark`/`MdPrefix` blocks (imports at lines 7-8 die with the modules). Replace gradient/`>` assertions with page-title-block assertions and "no gradient-text anywhere".

### 320px app smoke (10-07, script)

**Analog:** `scripts/demo/smoke.ts:36-60` in-memory harness: iframe at `PHONE_WIDTH`, script writes `SCROLLW=... CLIENTW=...` into `<pre id="r">`, read via headless Chrome `--dump-dom`; served from memory at `HARNESS_PATH`, never written to `<out>`, ports 3000/3001 reserved (`RESERVED_PORTS`). Extend the harness to loop over the demo page routes (`demoPageRoutes` from `verify-export.ts`) instead of only the site root. Run with `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE corepack pnpm demo:smoke` (Pitfall 4).

## Shared Patterns

### Class sweep rules (apply to all ~70 `.tsx` files)
**Source:** UI-SPEC + RESEARCH inventory.
- Remove `MdPrefix`, `gradient-text`, `font-prose`, `glow*`, `card-mini`, `card-featured`, `cursor-blink`, `ascii-art`.
- `font-medium -> font-extrabold` where spec says (38 sites); `text-2xl/lg/base -> text-heading/text-display`; off-scale spacing to the 4/8/16/24/32/48/64 scale.
- Delete every `outline-none` and `focus-visible:ring*` (26 files) so the global ring applies.
- Remove `backdrop-blur` and `bg-background/95` on sticky header and `photo-section.tsx:329` (becomes `top-16`, solid).
- Keep every string, `aria-*`, `data-*`, DOM order, except the named label renames (RESEARCH lines 248).

### Status colours
Never use `text-warning` as text colour (`claude-cli-card.tsx:26,141`); success and failure are both pink, so keep icon and word in every badge. Orphan cards use the violet left bar instead of `border-warning/60`.

### Test hygiene
Tests assert whole class tokens via `tokens()` split, never substrings. Run `corepack pnpm biome check --write <paths>` after sweeps (organizeImports). Per-plan gate is scoped `vitest run <files>` plus typecheck plus lint; the full suite is the wave gate (Pitfall 7).

### Disc3 and MdPrefix deletion order
`Disc3` stays in `candidate-row`, `top-match-row`, `search-state-badge`, `compact-spine-card` (cover placeholder); only the header's goes. Edit all 9 `MdPrefix` importers and 2 `AsciiWordmark` importers before deleting the modules (10-07).

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| App-wide 320px overflow check | script | request-response | Existing harness only covers the landing page; extend `smoke.ts` pattern |
| `.tile-accent` / `.tile-violet` utilities | config | transform | Only the landing's `.card` / `.step` exist; port per snippet above (fix self-reference bug) |

## Metadata

**Analog search scope:** `landing/`, `scripts/demo/`, `src/app/`, `src/components/`, `src/components/ui/`, `src/demo/`, `src/lib/`
**Files read:** RESEARCH.md (lines 1-414), globals-css/mocha-variants/terminal-touches tests, button/badge/card/layout, landing.css, smoke.ts, landing.test.ts
**Pattern extraction date:** 2026-12-04
