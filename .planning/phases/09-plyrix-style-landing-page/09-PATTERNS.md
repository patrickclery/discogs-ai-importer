# Phase 9: Plyrix-style landing page - Pattern Map

**Mapped:** 2026-12-03
**Files analyzed:** 17
**Analogs found:** 15 / 17

All in-repo analogs are git-tracked (`git ls-files` confirmed for scripts/demo and src/demo). Plyrix analogs are outside this repo (read-only visual reference, no code import).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `landing/index.html` | static page | request-response (static) | Plyrix `Hero.astro` + `Compare.astro` + `Footer.astro` | role-match (visual) |
| `landing/landing.css` | styles | static | Plyrix `Hero.astro` `<style>`, `Compare.astro` `<style>`, `styles/custom.css` | role-match |
| `landing/preview.svg` | asset | static | copy of `patrickclery.github.io/public/images/discogs-ai-importer-preview.svg` | exact (copy) |
| `landing/og.png` | asset | batch (one-off render) | none (RESEARCH og.png recipe) | no analog |
| `scripts/landing/render-og.ts` | utility script | file-I/O | `scripts/demo/build-assets.demo.ts` (ESM script style), RESEARCH recipe | role-match |
| `scripts/demo/site.ts` | utility | file-I/O, transform | `scripts/demo/build-demo.ts` (`copyAssets`, exported helpers) and `verify-export.ts` (`demoPageRoutes`) | role-match |
| `scripts/demo/build-demo.ts` (mod) | build script | batch | itself, `afterBuild()` | exact |
| `scripts/demo/verify-export.ts` (mod) | verifier | batch | itself (rules a-i, `hasDarkColorSchemeMeta`, `reportVerify`) | exact |
| `scripts/demo/smoke.ts` (mod) | smoke script | request-response | itself (`startStatic`, `dumpDom`, `pageUrl`) | exact |
| `next.config.ts` (mod) | config | config | itself (`DEMO_BASE_PATH`, line 40) | exact |
| `.github/workflows/demo-pages.yml` (mod) | CI | batch | itself (comments only; `--expect` keys unchanged) | exact |
| `README.md` (mod) | docs | static | itself, Demo section lines 7-16 | exact |
| `src/demo/landing.test.ts` | test | transform (read file, regex assert) | `src/demo/workflow.test.ts` (reads repo file by `import.meta.dirname`, text checks) | exact |
| `src/demo/site.test.ts` | test | file-I/O (tmp dir) | `src/demo/verify-export.test.ts` (synthetic out in tmp dir) | exact |
| `src/demo/verify-export.test.ts` (mod/extend) | test | file-I/O | itself | exact |
| `src/demo/next-config.test.ts` (mod, lines 95, 100) | test | config | itself | exact |
| `src/demo/asset-urls.test.ts`, `src/demo/ops/account.test.ts` (mod, fidelity) | test | config | themselves | exact |

## Pattern Assignments

### `landing/index.html` (static page)

**Analogs (visual only):** `/home/patrick/github.com/patrickclery/plyrix/site/src/components/Hero.astro`, `Compare.astro`, `Footer.astro`. These are Astro; reproduce the markup structure and class names in plain HTML, no framework.

**Hero structure** (Hero.astro lines 11-28): centred column; `h1`, `.tagline`, `.actions` (flex, wrap, centred), then the picture.
```html
<div class="plyrix-hero">
  <h1>...</h1>
  <p class="tagline">...</p>
  <div class="actions"> <!-- LinkButtons: primary + secondary --> </div>
  <Scene />   <!-- here: <img src="/discogs-ai-importer/preview.svg" width="960" height="540" alt="..."> -->
</div>
```

**Compare structure** (Compare.astro lines 25-62): two `<section class="side online|own">`, each `h3` + `ul` of `li` with an `aria-hidden` svg mark and a `sr-only` "No: " / "Yes: " prefix. Copy the exact SVG marks:
```html
<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" /><path d="M8 8 L16 16 M16 8 L8 16" /></svg>   <!-- red cross -->
<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" /><path d="M7 12.5 L10.5 16 L17 8.5" /></svg> <!-- green tick -->
```
Content rule: 4 rows each side (RESEARCH landing test asserts 4 + 4), 3 step `<li>`, one `<h1>`.

**Footer** (Footer.astro): small credits block, `font-size` xs, gray text, `p { margin: .25rem 0 }`.

**Page-level rules from RESEARCH/CONTEXT (no analog, follow contract):** `<html lang="en">`, `<meta name="color-scheme" content="dark">` (rule i uses `hasDarkColorSchemeMeta`, so no `class="dark"`), title, description, canonical `https://patrickclery.com/discogs-ai-importer/`, `og:*`, `twitter:card`, `<link rel="icon" href="data:,">`, root-relative `/discogs-ai-importer/...` hrefs everywhere (stubs live one level down), no `<script`, no `@import`, no external font. Avoid the literal strings `server-only`, `node:fs`, `child_process`, `drizzle-orm`, `better-sqlite3`, `heic-decode` in copy (verify-export forbidden-string scan).

### `landing/landing.css` (styles)

**Analog:** Plyrix `Hero.astro` style block, `Compare.astro` style block, `styles/custom.css`.

**Hero CSS** (Hero.astro lines 31-66):
```css
.plyrix-hero { display:flex; flex-direction:column; align-items:center; gap:1.5rem;
  padding-block: clamp(1.5rem, 4vmin, 3rem) 1.5rem; text-align:center;
  background: radial-gradient(30rem 18rem at top, var(--plyrix-glow), transparent); }
h1 { max-width:26ch; font-size: clamp(...,calc(0.5rem + 5vw),...); font-weight:700;
  line-height:1.1; letter-spacing:-0.02em; text-wrap:balance; }
.tagline { max-width:56ch; text-wrap:pretty; }
.actions { display:flex; flex-wrap:wrap; justify-content:center; gap:1rem 1.5rem; }
```
**Compare CSS** (Compare.astro lines 66-120): dark-theme tokens `--no:#f87171; --no-soft:rgba(248,113,113,.1); --yes:#4ade80; --yes-soft:rgba(74,222,128,.1)`; `display:grid; gap:1.25rem`; two columns at `@media (min-width:50rem)`; `.side { padding:1.5rem; border:1px solid var(--mark); border-radius:.75rem; background:var(--soft) }`; `.online{--mark:var(--no);--soft:var(--no-soft)}`, `.own{--mark:var(--yes);--soft:var(--yes-soft)}`. Drop the `:global([data-theme='light'])` block (dark only).
**Glow, cards, reduced motion** (custom.css lines 12-40):
```css
:root { --plyrix-glow: rgba(163,255,60,0.09); --plyrix-pill-rule: rgba(163,255,60,0.3); }
.card { border-radius:.75rem; transition: border-color 200ms ease, box-shadow 200ms ease; }
.card:hover { border-color: var(--plyrix-pill-rule); box-shadow: 0 0 20px var(--plyrix-glow); }
@media (prefers-reduced-motion: reduce) { .card { transition: none; } }
```
Palette per CONTEXT: `#0F172A` background, lime `#a3ff3c`. Pitfall 7: run `pnpm exec biome check --write landing` (Biome lowercases hex, expands rules); tests compare case-insensitively. Replace Starlight vars (`--sl-color-white`, `--sl-color-gray-2`, `--sl-text-*`) with local custom properties and a system font stack. Add `.sr-only`. Verify no horizontal scroll at 320px.

### `landing/preview.svg`
Byte copy of `/home/patrick/github.com/patrickclery/patrickclery.github.io/public/images/discogs-ai-importer-preview.svg` (960x540, `.still`/`.anim` classes with a `prefers-reduced-motion` media query in its own `<style>`). Used as `<img>` so the media query keeps working. `.svg` is in verify-export `TEXT_EXT`, so it is scanned (RESEARCH confirms it is clean).

### `scripts/landing/render-og.ts` (one-off, not in CI)
**Analog:** RESEARCH "og.png recipe" (tested). Use it verbatim: read `landing/preview.svg`, replace the `<style>` block with `.anim{display:none}.still{display:inline}`, `sharp(Buffer.from(svg), { density: 90 }).png({ compressionLevel: 9 }).toFile(landing/og.png)`; path via `path.resolve(import.meta.dirname, '..', '..', 'landing')`. Covered by `pnpm lint` and `tsc`, so keep it type-clean.

### `scripts/demo/site.ts` (utility, file-I/O)

**Analog:** `scripts/demo/build-demo.ts` (header convention, `copyAssets`) and `verify-export.ts` (`demoPageRoutes`).

**Header/imports convention** (build-demo.ts lines 1-21): leading `//` comment block, "Node built-ins only", `import fs from 'node:fs'; import path from 'node:path';`, local imports with `.ts` extension, erasable TS only (run via `node file.ts`). Must execute nothing at import (tests import it; `import.meta.main` guard if any CLI).
**Copy helper style** (build-demo.ts lines 201-210):
```ts
function copyAssets(root: string, outDir: string): void {
  const assets = path.join(root, 'demo', 'assets');
  if (!fs.existsSync(assets)) { log('no demo/assets yet; skipping the asset copy'); return; }
  fs.cpSync(assets, path.join(outDir, 'demo-assets'), { recursive: true });
}
```
**Route source** (verify-export.ts lines 90-108): `demoPageRoutes(repoRoot)` returns `['/', 'settings/', 'spines/', 'upload/']`; stubs are every route except `'/'`.
**Core shape:** RESEARCH Pattern 1 `assembleSite(outDir, landingDir, routes)`: mkdir `out/demo`, `renameSync` every entry into it (refuse if `demo` already exists), copy `demo/404.html` to `out/404.html`, `cpSync(landingDir, outDir)`, write `renderStub(route)` to `out/<route>/index.html`. Exports `SITE_BASE='/discogs-ai-importer'`, `DEMO_BASE=`${SITE_BASE}/demo``. Stub: meta refresh `0; url=/discogs-ai-importer/demo/<route>`, `<meta name="robots" content="noindex">`, canonical `https://patrickclery.com/discogs-ai-importer/demo/<route>`, `<meta name="color-scheme" content="dark">`, visible `<a>`, no `<script`; route comes from `demoPageRoutes`, never request data.

### `scripts/demo/build-demo.ts` (modify)

**Analog:** itself, `afterBuild` (lines 220-232 of the file as read):
```ts
async function afterBuild(root: string, outDir: string): Promise<void> {
  copyAssets(root, outDir);
  const ok = reportVerify(verifyExport({ outDir, nextDir: path.join(root, '.next'),
      secretsPath: resolveSecretsPath(REPO), repoRoot: root }));
  if (!ok) throw new Error('verify-export failed; the export is not publishable');
}
```
Change: after `copyAssets` (must stay first so `demo-assets` ends up under `demo/`), call `assembleSite(outDir, path.join(root, 'landing'), demoPageRoutes(root))`; run `verifyExport({ outDir: path.join(outDir, 'demo'), ... })` then `verifySite({ outDir, repoRoot: root })`; fail if either is not ok. Use `root` (not module-level `REPO`) so the scratch copy's `landing/` is used. Both `buildInPlace` (line 258) and `buildInScratch` (line 269) already flow through `afterBuild` before `LATEST_OUT` is written; no other change.

### `scripts/demo/verify-export.ts` (modify)

**Analog:** itself.
- Line 11 `const BASE = '/discogs-ai-importer';` becomes the demo base (rule e then requires `/discogs-ai-importer/demo/` on demo files). Import or mirror `DEMO_BASE` from `site.ts`.
- `hasDarkColorSchemeMeta` (lines 121-128) is reused for landing and stubs (rule i fails on them otherwise, Pitfall 4).
- `reportVerify` (lines 355-367): keep message `rules a-i` (asserted by the test "reports rules a-i on PASS"); give `verifySite` its own line `rules j-n`.
- Factor the per-file scan loop (about lines 261-315: forbidden strings, secret patterns, family photo) into a helper shared by `verifyExport` and `verifySite`.
- New `verifySite` rules j-n per RESEARCH table (layout allowlist outside `demo/`, landing present and og.png IHDR 1200x675 read at byte offsets 16 and 20, stubs content, root URL prefix `/discogs-ai-importer/`, no scripts).
- CLI block (lines 371-387, guarded by `import.meta.main`): call `verifyExport` on `<out>/demo` and `verifySite` on `<out>`.

### `scripts/demo/smoke.ts` (modify)

**Analog:** itself. Keep `BASE='/discogs-ai-importer'` (site base; `startStatic` lines 86-141 already 301s `BASE` and 404-falls back to `404.html`). Add `DEMO_BASE`.
- `dumpDom` (lines 167-195): reuse unchanged for landing, demo pages and a stub (Chrome follows the meta refresh; assert the demo `BANNER`).
- `pageUrl` (lines 197-200): demo pages become `pageUrl(`${base}demo/`, route)`.
- Request check (lines 255-275): failing 404 prefixes become `${DEMO_BASE}/_next/`, `${DEMO_BASE}/demo-assets/`, plus `${BASE}/landing.css` and `${BASE}/preview.svg` (Pitfall 5). "Left the base path" stays at `BASE`.
- 320px check: serve the iframe harness from memory at `/__smoke__/overflow.html` (not from `out/`), exclude it from the request log, parse `/SCROLLW=(\d+) CLIENTW=(\d+)/`, skip in `--url` mode. Code in RESEARCH Pattern 3.
- Do not import smoke.ts from tests (no `import.meta.main` guard); testable logic goes in `site.ts`.
- Workflow `--expect` keys (`spines/=cd-spines.heic`, `settings/=demo-user`) stay relative to `demo/`; no workflow step change besides comments.

### `next.config.ts` (modify)
Line 40 `const DEMO_BASE_PATH = '/discogs-ai-importer';` becomes `'/discogs-ai-importer/demo'`; lines 44 and 48 follow; update comment at 33-39. Keep a literal (do not import `.ts` helpers into Next config); a test asserts equality with `DEMO_BASE` from `site.ts`.

### `src/demo/landing.test.ts` (test, transform)

**Analog:** `src/demo/workflow.test.ts` lines 1-30.
```ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const WORKFLOW = fs.readFileSync(
  path.join(import.meta.dirname, '..', '..', '.github/workflows/demo-pages.yml'), 'utf8');
describe('demo-pages workflow', () => { it('...', () => { /* regex over text, no YAML dependency */ }); });
```
Use the same pattern with `landing/index.html` and `landing/landing.css`; regex assertions only (no DOM lib). Assertions listed in RESEARCH "Test setup" (h1 text, demo and GitHub links, img with width/height/alt, 3 steps, 4+4 compare rows, meta tags, no `<script`/`@import`/`@font-face`/`url(http`, absolute URL allowlist, every root-relative href/src resolves to a file in `landing/` or to a demo/stub path). CSS colours case-insensitive. Must live under `src/` (vitest include is `src/**/*.test.ts`).

### `src/demo/site.test.ts` and `verify-export.test.ts` additions (test, file-I/O)

**Analog:** `src/demo/verify-export.test.ts` lines 1-50: tmp dir per test, helper writers.
```ts
let root: string; let outDir: string;
function write(file: string, text: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}
beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'dai-verify-export-')); /* build synthetic out */ });
```
Import script modules with `.ts` extension (`'../../scripts/demo/build-demo.ts'`). Cases for `site.test.ts`: `assembleSite` moves into `demo/`, refuses a second run, root `404.html` present, stubs generated from routes; `renderStub` content; `verifySite` fails on a stray root `_next/`, on stubs with no `demo/upload/index.html` (rule a false-pass guard, Pitfall 2), on a demo file with the old `/discogs-ai-importer/` prefix (Pitfall 3); `DEMO_BASE` equals the `DEMO_BASE_PATH` literal in `next.config.ts`.

### Existing test value updates
`src/demo/next-config.test.ts:95,100` set `/discogs-ai-importer/demo` (the only test that fails on the value change). Fidelity updates: `src/demo/asset-urls.test.ts:14`, `src/demo/ops/account.test.ts:69,74` (`/discogs-ai-importer/demo/settings/?discogs=connected`).

## Shared Patterns

### Absolute-path discipline
**Apply to:** landing HTML, CSS, stubs. All asset/links are root-relative with the site prefix (`/discogs-ai-importer/...`); demo files use `/discogs-ai-importer/demo/...`. Enforced by verify rule m and the landing test.

### Dark-only declaration
**Source:** `verify-export.ts` lines 121-128 (`hasDarkColorSchemeMeta`). **Apply to:** landing `index.html`, stubs, root `404.html` if restyled: `<meta name="color-scheme" content="dark">`.

### No-script, no-third-party
**Apply to:** landing and stubs. Scans via `FORBIDDEN_STRINGS`/`SECRET_PATTERNS` (verify-export.ts lines 12+); content test forbids `<script`, `@import`, `@font-face`, external fonts.

### Script module convention
**Source:** `build-demo.ts` lines 1-21. Node built-ins only, `.ts` import extensions, erasable TS, `import.meta.main` guard for CLI, no side effects at import.

### Reporting
**Source:** `reportVerify` (verify-export.ts 355-367): `console.error('[verify-export] FAIL ...')` per failure, `PASS` line with rules label; never print secret values.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| `landing/og.png` | asset | Rendered once from `preview.svg` via the RESEARCH recipe; committed binary |
| Iframe 320px overflow harness (in `smoke.ts`) | smoke check | No existing in-page assertion; use RESEARCH Pattern 3 code |
| `verifySite` (rules j-n) | verifier | New function; mirror the style of `verifyExport` failures array (use RESEARCH rule table) |

## Metadata

**Analog search scope:** `scripts/demo/`, `src/demo/`, Plyrix `site/src/components` and `styles/custom.css`.
**Files scanned:** ~12 read in whole or in part (RESEARCH.md read through line 469 of 637; remaining part was Code Examples and validation, not needed for pattern selection).
**Pattern extraction date:** 2026-12-03
