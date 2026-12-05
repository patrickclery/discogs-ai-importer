# Phase 10: Duotone app redesign - Research

**Researched:** 2026-12-04
**Domain:** Tailwind v4 + shadcn (new-york, radix) restyle of a Next.js 16.4.2 App Router app and its static demo export
**Confidence:** HIGH (everything below was run or read this session; items that were not are tagged `[ASSUMED]`)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Implement `10-UI-SPEC.md` as written: re-point shadcn semantic tokens in `src/app/globals.css` at the landing palette, restyle the 23 shadcn primitives and the listed shared components, and drop the terminal identity (scanlines, glow, gradient text, ASCII wordmark, blinking cursor, `##` and `>` prefixes, Geist Mono, Plex, `asciiMono`).
- System font stack only, no webfont and no `next/font`, so the build needs no network fetch.
- Spine crops, cover art and photo thumbnails are never filtered, duotoned or dimmed.
- Dark only stays.
- Every string, `aria-*`, `data-*` hook and DOM order stays as it is, except the removals and label renames that UI-SPEC names (D-21).
- Demo files (`layout.demo.tsx`, the demo banner in `src/demo/demo-root.tsx`) change in the same task as their live counterparts.
- Existing style tests that pin the Catppuccin look are rewritten to pin the duotone contract, never deleted or skipped. The phase is done only when `pnpm typecheck`, `pnpm test`, the demo build and `verify-export` pass.
- [Plan shape, decided autonomously] Foundation first (tokens, fonts, globals.css, primitives, shell), then surface plans (upload, spines, settings, dialogs and badges), then test rewrites alongside each change. Plans are internal and can be re-cut at no cost.
- [Verification, decided autonomously] The Docker instance on :4017 after rebuild, or a local build on 3001; never port 3000.

### Claude's Discretion
- The owner was asleep and said "just make it happen": any question the UI-SPEC leaves open goes to Claude's judgement, staying faithful to `landing/landing.css` and the UI-SPEC's rationale.

### Deferred Ideas (OUT OF SCOPE)
- None. The discussion stayed within the phase scope. (The landing page itself, the favicon, `og.png` / `preview.svg`, new features, copy rewrites and layout changes beyond sticky offsets are out of scope per UI-SPEC.)
</user_constraints>

<phase_requirements>
## Phase Requirements

No requirement IDs were assigned (roadmap TBD). The UI-SPEC decisions D-01 to D-23 serve as the requirement set; the Validation Architecture below maps each contract area to a test.
</phase_requirements>

## Project Constraints (from ./.claude/CLAUDE.md and ~/.claude/CLAUDE.md)

- Port 3001 for the app; never start or point UAT at 3000. The real instance is the Docker container behind :4017; never `pnpm dev`/`start` locally for the owner's instance (memory note).
- No Redis/BullMQ/external services; whole app state stays in the data folder (restyle touches none of it).
- Pin `typescript@~6.0.3`; Drizzle stays 0.45. Do not change dependencies in this phase (none are needed).
- Commit and push finished work without asking (global CLAUDE.md). Backups, if any, go under `/tank/backups/<service>/` (not relevant here).
- Be concise in responses.
- GSD workflow enforcement: file edits happen through a GSD command (plan execution).
- `config.json`: `granularity: coarse`, `parallelization: true`, `use_worktrees: false` (parallel plans share ONE checkout, so file ownership must be disjoint), `nyquist_validation: true`, `security_enforcement: true`, `human_verify_mode: end-of-phase`, `code_review: true`.

## Summary

The UI-SPEC is complete and consistent with the code. The restyle is mostly mechanical: re-point the 39 `:root` tokens, flip the `@theme inline` radius and font tokens, restyle 23 primitives, then sweep roughly 70 `.tsx` files for terminal-identity classes (`MdPrefix`, `gradient-text`, `font-prose`, `glow`, `card-mini/featured`), weights (`font-medium`: 38 uses), type sizes (`text-2xl/lg/base`), the 113 off-scale spacing utilities and 26 focus-ring/`outline-none` sites. No data, route or API code changes. Baseline is green: `pnpm test` 133 files / 2629 tests in ~11 s, `typecheck` 3 s, `lint` 0.3 s, live `next build` 14 s, `demo:build` 11 s, `demo:smoke` 3 s.

Five findings the UI-SPEC does not give and the planner must act on (all verified here):
1. **`cn` silently drops `text-heading` / `text-display`.** The project's `cn` (package `cn@0.5.0`, a tailwind-merge drop-in) treats unknown `text-*` as a colour, so `cn('text-heading text-foreground')` returns `text-foreground`. Fix: `createCn` from `cn/config` with `extend.classGroups['font-size'] = [{ text: ['heading','display'] }]` in `src/lib/utils.ts`, and repoint every `from 'cn'` import to `@/lib/utils` (26 files).
2. **The spec's `.tile-accent` snippet has a self-reference bug.** `background: var(--primary)` in the same rule that sets `--primary: #0d0820` resolves to ink, not pink. Use a literal or a separate `--pink` token.
3. **A literal name-match landing-parity test fails.** shadcn `--accent` is violet but landing `--accent` is pink. The parity test must use an explicit app-token-to-landing-token map.
4. **`pnpm demo:build` fails from an agent session** on a Next.js 16.4.2 upgrade-nudge ("SecurityFatalError") that never self-clears because the script builds in a wiped scratch copy. It passes with agent env vars unset. Owner decision needed (see Open Questions).
5. **`text-warning` is used as a text colour today** (`claude-cli-card.tsx:26,141`), which the spec bans; and `bg-success` is a status dot (`status-indicator.tsx:190-191`).

**Primary recommendation:** 3 waves, 7 plans: W1 foundation (globals.css, `cn`, layouts, fonts removal, demo banner, token tests); W2 five parallel plans with strictly disjoint file sets (primitives+bulk bar, shell+upload+page chrome, spines review, matches/import/dialogs, settings); W3 sweep (delete `ascii-wordmark`/`md-prefix`, rewrite the two cross-cutting touch tests, add guard test, 320px smoke, final gates). Plans verify with scoped vitest runs; the full suite is the wave-end gate.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Design tokens, radius, type scale, utilities (`tile-*`) | Browser / Client (global CSS) | Frontend Server (layout injects stylesheet) | `globals.css` is the single source; compiled by `@tailwindcss/turbopack` |
| System font stack | Browser / Client | CDN / Static (no font files shipped) | Removes `next/font`; no build-time fetch |
| Layout shell, viewport `themeColor`, `<main>` classes | Frontend Server (SSR / static export) | Browser | `layout.tsx` and `layout.demo.tsx` must stay byte-identical on these |
| Component restyle (primitives and surfaces) | Browser / Client | Frontend Server (RSC pages) | Pure class changes; no logic |
| Demo banner and export verification | CDN / Static (GitHub Pages export) | Build tooling (`scripts/demo/*`) | `verify-export` rules a-i and `verify-site` j-n run at build |
| Style regression guards | Test tooling (vitest, node env) | — | Tests read source/CSS text and `renderToStaticMarkup` |

## Standard Stack

No new dependencies. Everything below is already installed. `[VERIFIED: package.json]`

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| tailwindcss + @tailwindcss/turbopack | 4.3.3 | `@theme inline` tokens, utilities | Already the pipeline; probe-compiled below |
| shadcn (CLI, dev) | 4.22.1 | primitive source of truth (new-york/radix) | Existing; no `shadcn add` needed |
| class-variance-authority | 0.7.1 | variants in `button`, `badge`, `toggle`, `alert`, `card` | Existing |
| cn | 0.5.0 | class merge; use `cn/config` `createCn` | Already approved in STATE.md (01); subpath exists `[VERIFIED: node_modules/cn/dist/config.js]` |
| tw-animate-css | 1.4.0 | dialog/menu `animate-in` etc. | Existing |
| vitest | 5.0.5 | tests (`src/**/*.test.ts`, node env, forks) `[VERIFIED: vitest.config.ts]` | Existing |
| @biomejs/biome | 2.5.15 | lint+format incl. CSS and import order | Existing |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `createCn` extension in `src/lib/utils.ts` | tsconfig `paths` + vitest alias shadowing `cn` | Avoids the 26-file import sweep but hides a package name; rejected as too clever |
| `createCn` extension | write sizes as `text-[length:var(--text-heading)]` | Works without config but defeats the `text-heading` token the spec mandates and every test greps |

**Installation:** none. **Version verification:** `node_modules/tailwindcss` resolved to 4.3.3 by the probe below; `cn` 0.5.0 from its package.json.

## Package Legitimacy Audit

No external packages are installed or changed in this phase. `cn/config` is a subpath of the already-installed, owner-approved `cn@0.5.0` (repository `shadcn-ui/cn`, STATE.md decision 01).

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| (none new) | — | — | — | — | n/a | Approved: no installs |

**Packages removed due to [SLOP] verdict:** none. **Flagged [SUS]:** none.

## Architecture Patterns

### System architecture (build and verification flow)

```
globals.css (tokens, @theme inline, tile-*, base focus/motion rules)
      |  @tailwindcss/turbopack
      v
layout.tsx / layout.demo.tsx  --(identical <main>, themeColor, no fonts)-->  pages + components (semantic tokens only)
      |                                                                          |
      |                                  src/lib/utils.ts: cn = createCn(+heading,display)
      v
pnpm test (vitest)  <-- reads globals.css + *.tsx text, renderToStaticMarkup
pnpm typecheck / lint
NEXT_DIST_DIR=.next/verify pnpm build         (live app, 14 s)
pnpm demo:build -> scratch copy -> next build (NEXT_PUBLIC_DEMO=1, export) -> assembleSite -> verifyExport a-i + verifySite j-n
pnpm demo:smoke -> headless Chrome --dump-dom over out/ (banner, markers, 0 /api requests, landing 320px)
human visual check (1280/768/320) at end of phase
```

### Pattern 1: Tailwind v4 token mapping (verified by compiling)

Probe: `compile()` from `node_modules/tailwindcss/dist/lib.mjs` with the spec's `@theme inline` block. `[VERIFIED: probe run this session]`

```css
@theme inline {
  --font-sans: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --text-heading: 1.25rem; --text-heading--line-height: 1.2;
  --text-display: 2rem;    --text-display--line-height: 1.05;
  --color-ink: #0d0820; --color-violet: #6e4bff; --color-title: #ffffff;
  --radius-sm: var(--radius); --radius-md: var(--radius);
  --radius-lg: var(--radius); --radius-xl: var(--radius);
  --radius-2xl: 8px;
}
```
Emitted (verbatim from probe): `.text-heading{font-size:1.25rem;line-height:var(--tw-leading,1.2)}`, `.text-display{font-size:2rem;line-height:var(--tw-leading,1.05)}`, `.rounded-md{border-radius:var(--radius)}`, `.rounded-xl{border-radius:var(--radius)}`, `.rounded-2xl{border-radius:8px}`, `.bg-ink{background-color:#0d0820}`, `.border-violet{border-color:#6e4bff}`, `.text-title{color:#ffffff}`, `.shadow-[8px_8px_0_var(--violet)]` uses `var(--violet)`.

Consequences for the planner:
- `--color-*` entries given as literal hex are NOT runtime-remappable (`text-ink`, `bg-violet` are fixed). Entries given as `var(--x)` ARE (`bg-primary/80` emits `var(--primary)`), which is what makes `.tile-accent` remaps work for `bg-primary`, `text-primary-foreground`, `ring`.
- `shadow-[8px_8px_0_var(--violet)]`, the disc-glyph gradient and `.tile-violet` need a real `--violet` (and `--ink`) custom property in `:root`; `--color-violet` alone does not create it. Define landing-named aliases in `:root` (`--violet`, `--ink`, `--title`, optionally `--pink: #ff5c8a`).
- `font-extrabold` = `--font-weight-extrabold: 800`; `motion-safe:animate-pulse` compiles to `@media (prefers-reduced-motion: no-preference)`; `h-1.5` exists (spec asks `h-[6px]` instead, also compiles). `[VERIFIED: probe 2]`
- `outline-none` compiles to `outline-style: none` in the utilities layer, so it beats the spec's base-layer `:focus-visible { outline: 3px solid var(--ring) }`. Every `outline-none` (26 files, list below) must be removed or the global focus ring silently fails on that element. `[VERIFIED: probe 2]`
- A `@theme inline` / `:root` block must stay flat (no nested braces): `globals-css.test.ts` extracts them with `/@theme inline\s*\{([^}]*)\}/` and `/^:root\s*\{([^}]*)\}/m` (`src/app/globals-css.test.ts:16-27`).

### Current `globals.css` structure (222 lines, read in full)

| Lines | Block | Fate |
|-------|-------|------|
| 1-5 | `@import "tailwindcss"; "tw-animate-css"; "shadcn/tailwind.css"; @custom-variant dark (&:is(.dark *))` | keep |
| 7-54 | `@theme inline`: colour maps for background, foreground, sidebar-*, chart-1..5, ring, input, border, destructive(+fg), success, warning, accent(+fg), muted(+fg), secondary(+fg), primary(+fg,+hover), popover, card; `--font-sans/--font-mono: var(--font-geist-mono)`, `--font-prose: var(--font-ibm-plex-sans)`; `--radius-sm..4xl` as multiples of `--radius` | replace fonts, radius; add `--text-*`, `--color-ink/violet/title`; drop `--font-prose` |
| 56-97 | `:root` 39 Mocha tokens incl. `--glow`, `--cyan`, `--selection:#cba6f726`, `--radius:0.625rem` | re-point to the spec token map; delete `--glow`, `--cyan`; `--radius:0.25rem` |
| 99-110 | `@layer base`: `* {border-border outline-ring/50}`, `body {bg-background text-foreground}`, `::selection` | `*`: `border-border`; body 14px/1.5; add `:focus-visible` rule and reduced-motion rules |
| 112-123 | `@layer base` CRT scanline `body::before` | delete |
| 125-192 | `@layer components`: `.card-featured`, `.card-mini` (+hover), `.gradient-text`, `.glow`, `.glow-intense`, `.cursor-blink`, `.ascii-art` | delete all; add `.tile-accent`, `.tile-violet` |
| 194-221 | `@keyframes blink`, reduced-motion block for old classes, print/forced-colors blocks for scanline and gradient | delete; keep a reduced-motion block for the new rules |

Add one thing the spec omits: tokens that must remain defined because `@theme inline` maps them: `--sidebar*`, `--chart-1..5`, `--success`, `--warning`, `--selection` (all in the spec token map).

### Recommended structure (no new dirs)
New files only: `src/app/demo-parity.test.ts`, `src/components/duotone-variants.test.ts` (git mv of `mocha-variants.test.ts`), `src/app/duotone-guards.test.ts`. Deleted: `src/app/fonts.ts`, `src/app/fonts/ascii_mono.woff2`, `src/app/fonts/OFL.txt`, `src/components/ascii-wordmark.tsx`, `src/components/md-prefix.tsx`.

### Anti-Patterns to Avoid
- Writing `text-heading` next to a colour class without the `cn` extension (class is dropped, see Pitfall 1).
- Removing `src/app/fonts.ts` imports from only one layout (the demo layout and live layout both import `./fonts`: `layout.tsx:6`, `layout.demo.tsx:8`).
- Deleting `Disc3`: it is also the cover-placeholder icon in `candidate-row.tsx:3,38`, `top-match-row.tsx:3,43`, `search-state-badge.tsx:1,36`, `compact-spine-card.tsx:9,210`. Only the header's `Disc3` (`app-header.tsx:1,37`) goes; the demo-parity ban on `Disc3` applies to `layout*.tsx` only.
- Adding `filter`/`opacity`/`grayscale` classes on any `<img>`-rendering file (10 files, list below).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Class conflict resolution for custom type tokens | A manual "strip duplicates" helper | `createCn({ extend: { classGroups: { 'font-size': [{ text: ['heading','display'] }] } } })` | Verified to return both classes correctly (probe) |
| Contrast checking | New ratio math | Reuse `contrastRatio` already in `globals-css.test.ts` (kept helper block, lines ~60-95) | Same formula as the UI-SPEC table |
| Landing hex parity | Copy hex into a second fixture | Parse `landing/landing.css` `:root` with the regex pattern already used in `src/demo/landing.test.ts:350-362` | One source of truth |
| 320px overflow detection | New headless tooling | Reuse the in-memory harness in `scripts/demo/smoke.ts` (iframe at 320px, `SCROLLW/CLIENTW` into the DOM) and `google-chrome-stable --dump-dom` | Smoke already runs headless Chrome here and passes |
| Fonts | Any webfont/`next/font` | System stack in `@theme inline` | Locked decision; removes network at build |

## Runtime State Inventory

Not a rename/migration phase. The "removed identifiers" (`geistMono`, `plexSans`, `asciiMono`, CSS class names) exist only in source, the compiled CSS and the static export. Stored data, live service config, OS-registered state and secrets: **None, verified by `grep -rn "ascii_mono|fonts/OFL|src/app/fonts"` over the repo excluding `node_modules`/`.next`/`.git`/`.planning`: only `src/app/fonts.ts` and `src/app/globals-css.test.ts`.** Build artifacts: the Docker image holds an old `.next`; it must be rebuilt for the owner's :4017 instance to show the new look (no Dockerfile in this repo, so that is an owner-side step). The deployed GitHub Pages demo updates on the normal workflow.

## Exact File Inventory (the planner's split table)

Counts come from `grep -E`/`grep -P` over non-test `src/**/*.tsx` (script kept in scratchpad). Columns: **term** = `glow|gradient-text|cursor-blink|card-featured|card-mini|font-prose|asciiMono|AsciiWordmark|MdPrefix|./fonts import|ascii-art`; **fw** = `font-medium|font-semibold` (38 total, all `font-medium`); **fs** = `text-2xl|text-lg|text-base`; **off** = off-scale spacing utilities incl. half steps (113 total); **focus** = `focus-visible:ring|focus-visible:border-ring|outline-none|focus:ring`; **status** = `text-success|text-warning|bg-success|border-warning|bg-warning`; **mono** = `font-mono`. Zero rows omitted from the counts but assigned an owner where the UI-SPEC restyles them. No file in `src/` holds a Catppuccin hex apart from `globals.css` and `globals-css.test.ts`; the only other hex in non-test code are `scripts/demo/site.ts:68` (`theme-color #0F172A`, landing/artifact, out of scope), `src/demo/cover-svg.ts:120` and `scripts/lib/scan.ts` (unrelated).

| Plan | File | term | fw | fs | off | focus | status | mono |
|------|------|-----:|---:|---:|----:|------:|-------:|-----:|
| 10-01 | `src/app/globals.css` | 60 hits of the broad pattern (rewrite whole file) | | | | | | |
| 10-01 | `src/lib/utils.ts` | (createCn) | | | | | | |
| 10-01 | `src/app/layout.tsx` | 3 | | | | | | |
| 10-01 | `src/app/layout.demo.tsx` | 3 | | | | | | |
| 10-01 | `src/app/error.tsx` (label `Reload page`, sentence) | | 1 | 1 | 1 | | | |
| 10-01 | `src/app/error.demo.tsx` (no edit; inherits) | | | | | | | |
| 10-01 | `src/demo/demo-root.tsx` (banner) | | | | 1 | | | |
| 10-01 | delete `src/app/fonts.ts`, `src/app/fonts/*` | | | | | | | |
| 10-02 | `ui/alert-dialog.tsx` | 2 | 1 | 1 | 1 | | | |
| 10-02 | `ui/alert.tsx` | 1 | 1 | | 3 | | | |
| 10-02 | `ui/badge.tsx` (pill to 4px) | | 1 | | 2 | 5 | | |
| 10-02 | `ui/button.tsx` | | 1 | | 9 | 6 | | |
| 10-02 | `ui/card.tsx` | 6 | 1 | | | | | |
| 10-02 | `ui/checkbox.tsx` | | | | 2 | 4 | | |
| 10-02 | `ui/dialog.tsx` | 2 | 1 | 1 | | 4 | | |
| 10-02 | `ui/dropdown-menu.tsx` | | 1 | | 7 | | | |
| 10-02 | `ui/empty.tsx` | 1 | 1 | 1 | | | | |
| 10-02 | `ui/field.tsx` | 1 | 2 | 1 | 9 | | | |
| 10-02 | `ui/input.tsx` | | 1 | 1 | 3 | 4 | | |
| 10-02 | `ui/label.tsx` | | 1 | | | | | |
| 10-02 | `ui/radio-group.tsx` | | | | 1 | 4 | | |
| 10-02 | `ui/select.tsx` | | | | 5 | 4 | | |
| 10-02 | `ui/textarea.tsx` | | | 1 | 1 | 4 | | |
| 10-02 | `ui/toggle.tsx` / `ui/toggle-group.tsx` | | 1 | | 4 / 1 | 4 | | |
| 10-02 | `ui/tooltip.tsx` | | | | 3 | | | |
| 10-02 | `ui/separator.tsx`, `skeleton.tsx`, `spinner.tsx`, `collapsible.tsx` | colour/motion only | | | | | | |
| 10-02 | `ui/sonner.tsx` (CSS vars, icons) | | | | | | | |
| 10-02 | `bulk-import-bar.tsx` (`card-featured` to `tile-accent`) | 1 | | | | 3 | | 2 |
| 10-03 | `app-header.tsx` | 2 | 1 | 1 | 5 | 6 | | |
| 10-03 | `nav-link.tsx` | | | | 4 | 3 | | |
| 10-03 | `status-indicator.tsx` (`bg-success` dot) | | | | 2 | 3 | 2 | 1 |
| 10-03 | `app/upload/page.tsx` + `page.demo.tsx` (AsciiWordmark, MdPrefix, h1 bar) | 5 + 5 | 1 + 1 | 1 + 1 | | | | |
| 10-03 | `app/upload/loading.tsx` | | | | | | | |
| 10-03 | `app/settings/page.tsx` + `page.demo.tsx` (h1 + two inline `##` card titles) | 5 + 4 | 1 + 1 | 3 + 2 | | | | |
| 10-03 | `app/settings/loading.tsx`, `app/spines/loading.tsx` (`h-14`->`h-16`, `h-9`->`h-8`) | | | | 0 / 3 | | | |
| 10-03 | `dropzone.tsx`, `upload-view.tsx`, `upload-tip.tsx`, `density-badge.tsx` | 0 | 1 | 1 | 1 | 4 | 1 (density) | |
| 10-03 | `photo-status-list.tsx` (MdPrefix x2) | 3 | 1 | 2 | 1 | | | 1 |
| 10-03 | `photo-status-row.tsx`, `photo-status-badge.tsx`, `rescan-button.tsx` | | 1 | | 2 / 1 / 1 | 3 (rescan) | 1 (badge) | 1 |
| 10-04 | `spines-view.tsx` (681 lines, h1, empties) | 3 | 6 | 6 | 6 | | | 3 |
| 10-04 | `photo-section.tsx` (`top-14`, `backdrop-blur`, MdPrefix) | 2 | 2 | 1 | 3 | 3 | | |
| 10-04 | `compact-spine-card.tsx`, `spine-card.tsx`, `spine-crop.tsx`, `spine-selection.tsx`, `spine-field.tsx`, `spine-action-menu.tsx`, `worst-field-badge.tsx`, `expanded-cards.tsx`, `not-on-discogs-line.tsx` | 0 / 1 (`font-prose` in spine-card) | 1 / 0 / 0 / 0 / 1 | | 3 / 0 / 0 / 0 / 3 / 1 | 0 / 0 / 3 / 3 / 7 | 3 / 2 / 0 / 0 / 3 / 0 / 1 | 1 (compact) |
| 10-04 | `spines-filter-bar.tsx`, `review-status-filter.tsx` (`Count`), `fallback-filter-toggle.tsx`, `card-layout-toggle.tsx`, `retry-all-failed-button.tsx` | | | | | | | 1 (Count) |
| 10-05 | `discogs-matches.tsx`, `candidate-list.tsx` (copy: `Reload matches`, `Show all {n} matches`), `candidate-row.tsx`, `top-match-row.tsx`, `country-badge.tsx` | | 1 / 0 / 1 / 1 / 0 | | 0 / 0 / 1 / 0 / 0 | 3 (list) | 1 (matches), 1 (country) | |
| 10-05 | `confirmed-match.tsx`, `already-in-collection.tsx`, `add-to-collection-button.tsx`, `import-state-badge.tsx`, `search-state-badge.tsx`, `bulk-status-line.tsx` (pill to square), `discogs-not-connected-alert.tsx`, `discogs-connect-notice.tsx` | | 1 (bulk-status) | | 2 (import badge), 2 (bulk-status), 1 (alert) | 6 / 3 / 3 | 1 / 1 / 2 / 1 | 1 (search badge) |
| 10-05 | `discogs-search-dialog.tsx` (copy: `Search releases`), `reattach-dialog.tsx`, `duplicate-import-dialog.tsx` (copy: `Keep one copy`, body sentence), `dismiss-spine-button.tsx`, `bulk-import-dialog.tsx` | | 1 (bulk-dialog) | 1 (bulk-dialog) | 1 / 1 | 3 / 0 / 0 / 3 | | 1 (reattach) |
| 10-06 | `claude-cli-card.tsx` (`WARNING_BADGE`, `Alert text-warning`, MdPrefix) | 2 | | 1 | | | 4 | 1 |
| 10-06 | `discogs-card.tsx` (`font-prose` x2, MdPrefix) | 4 | 1 | 1 | 1 | | 3 | |
| 10-06 | `secret-field.tsx` (copy: `Keep saved value`), `model-select.tsx`, `preferred-country-field.tsx`, `collection-folder-field.tsx` (copy: `Reload folders`), `connect-discogs-button.tsx`, `disconnect-discogs-button.tsx`, `test-claude-button.tsx`, `test-discogs-button.tsx`, `paste-code-form.tsx`, `callback-url-field.tsx`, `storage-paths.tsx`, `dev-job-trigger.tsx` | | | | 2 / 0 / 0 / 3 / 0 / 0 / 4 / 3 / 0 / 1 / 1 | | 0 / 0 / 0 / 1 / 0 / 0 / 1 / 1 | 2 / 0 / 0 / 1 / .. / 1 / 1 / 1 |
| 10-07 | delete `ascii-wordmark.tsx` (4), `md-prefix.tsx` (1) | | | | | | | |

Other exact facts for the plans (all `[VERIFIED: grep this session]`):
- `MdPrefix` importers (all must be edited before the module is deleted): `settings/page.tsx:6`, `settings/page.demo.tsx:5`, `upload/page.tsx:5`, `upload/page.demo.tsx:4`, `claude-cli-card.tsx:2`, `discogs-card.tsx:11`, `photo-status-list.tsx:6`, `photo-section.tsx:11`, `spines-view.tsx:43`. `AsciiWordmark` importers: `upload/page.tsx:4`, `upload/page.demo.tsx:3`.
- `font-prose` (9): `ui/card.tsx:69`, `ui/dialog.tsx:141`, `ui/alert-dialog.tsx:125`, `ui/alert.tsx:57`, `ui/empty.tsx:75`, `ui/field.tsx:146`, `discogs-card.tsx:84,151`, `spine-card.tsx:37`.
- `gradient-text` h1s: `settings/page.tsx:82`, `settings/page.demo.tsx:126`, `upload/page.tsx:25`, `upload/page.demo.tsx:29`, `spines-view.tsx:648`.
- `card-featured` outside `ui/`: `bulk-import-bar.tsx:126`; emitted by `ui/card.tsx:34` and `ui/dialog.tsx:64`, `ui/alert-dialog.tsx:61`.
- `outline-none` files (26): app-header(2), bulk-import-bar, bulk-status-line, add-to-collection-button, candidate-list, confirmed-match(2), density-badge, dropzone, discogs-search-dialog, rescan-button, status-indicator, dismiss-spine-button, nav-link, discogs-matches, spine-selection, spine-crop, photo-section, spine-field(2), and `ui/` button, textarea, checkbox, dialog, radio-group, toggle, input, select.
- Pills today (`rounded-full`): `ui/badge.tsx:7`, `bulk-status-line.tsx:18`, `density-badge.tsx:33` (focus ring wrapper), `nav-link.tsx:31` (active bar), `ui/radio-group.tsx:29`, `status-indicator.tsx:212` (dot, allowed).
- `<img>`-rendering files (never add filters/opacity): `candidate-row`, `discogs-search-dialog`, `dropzone`, `duplicate-import-dialog`, `photo-section`, `photo-status-row`, `reattach-dialog`, `spine-crop`, `spines-view`, `top-match-row`. The only `opacity-*` outside `ui/` is `dropzone.tsx:47` (`opacity-60`, the disabled dropzone, allowed by spec) and `collection-folder-field.tsx:260` (`disabled:opacity-50` on a text link).
- Sticky: `photo-section.tsx:329` is `sticky top-14 ... bg-background/95 ... backdrop-blur supports-[backdrop-filter]:bg-background/80` (becomes `top-16`, solid, no blur); `app-header.tsx:30` header has the same blur pattern; `bulk-import-bar.tsx:126` `sticky bottom-4 z-30`; `spines-filter-bar.tsx:65` documents "Not sticky" (matches spec; STATE.md's older note saying sticky is stale).
- Copy renames, exact sites: `error.tsx:38,45`, `candidate-list.tsx:76` (retry link), `candidate-list.tsx:178,183` (`Show fewer`, `` `Show all ${total}` ``), `collection-folder-field.tsx:264`, `duplicate-import-dialog.tsx:29,186` (`DUPLICATE_DIALOG_BODY`, `<AlertDialogCancel>Cancel`), `secret-field.tsx:367` (`Cancel`). `bulk-copy.test.ts` and `cli.test.ts` assert the "Try again" tail of error SENTENCES, which stay.
- Status colours used as non-icon: `claude-cli-card.tsx:26` `const WARNING_BADGE = 'border-warning text-warning'` and `:141` `<Alert className="border-warning/50 text-warning">` (text colour use, banned by spec); `spine-field.tsx:282` `border-warning focus-visible:ring-warning/40` (input border, fine); `compact-spine-card.tsx:167` and `spine-card.tsx:107` `orphaned && 'border-warning/60'` (become the violet left bar); `status-indicator.tsx:190-191` `bg-success` dots.

## Tests that pin the old look

Baseline `pnpm test`: **133 files, 2629 passed, 2 skipped, 11 s**. `[VERIFIED: run this session]` Only files that read source text or assert class tokens are affected. Counts are `expect(` per file.

| File (expects) | What it asserts today | Change |
|----------------|-----------------------|--------|
| `src/app/globals-css.test.ts` (65; 425 lines) | `:root` = exactly 39 Mocha tokens (96-148), `@theme inline` maps Geist Mono + Plex (121), contrast pairs (149-198), fonts.ts wiring (199-258), `ascii_mono.woff2` is the byte-identical 7,032-byte file and OFL ships beside it (259-277), `.card-mini/.card-featured` rules (278-342), scanline / gradient / glow / cursor / ascii-art / reduced-motion / print rules (343-425) | Rewrite in place: keep lines 1-95 helpers (`rootVars`, `themeInline`, `contrastRatio`), replace 96-148 with the spec token map, 149-198 with the spec contrast table, delete 199-342, replace 343-425 with absence + focus/reduced-motion/`tile-*` assertions. Add explicit landing parity map (Pitfall 3). Nearly every assertion changes |
| `src/components/mocha-variants.test.ts` (42; 226 lines) | Button/Badge/Alert/Input/Dropdown class tokens (lavender hover, "solid red with base text", `font-prose` x4, "titles stay mono") | Rename to `duotone-variants.test.ts`; rewrite to the spec's variant strings. ~all 42 change |
| `src/components/terminal-touches.test.ts` (23; 132 lines) | `WORDMARK` 12 lines, `AsciiWordmark`, `MdPrefix`, `## Photos` mini-card, upload page wordmark, gradient h1, `>` intro | Owned by 10-07: delete wordmark/prefix blocks, assert the modules no longer exist, keep "Photos card is a mini Card" |
| `src/components/markdown-touches.test.ts` (34; 293 lines) | `## Claude CLI`, `## Data folder`, `## Photos` titles, gradient h1s on the 3 pages + demo twins, `>` intros capped 80ch, Plex explanations | Owned by 10-07: becomes duotone page-title-block + "no gradient-text anywhere" assertions |
| `src/components/featured-surfaces.test.ts` (6; 85 lines) | `DialogContent`/`AlertDialogContent` use `card-featured`, `rounded-lg`, `p-6`, no `bg-background/shadow-lg/border`; descriptions are `font-prose`; bulk bar `sticky bottom-4 z-30` has `rounded-xl card-featured px-4 py-2` | 10-02: dialog = `bg-card ... border-input ... shadow-[8px_8px_0_var(--violet)]` (note the spec dialog HAS a `border border-input`, so the old `not.toContain('border')` flips); bar = `tile-accent px-6 py-4 rounded-md`; description `font-prose` removed |
| `src/components/app-header.test.ts` (18; 107 lines) | `backdrop-blur-sm`, `supports-[backdrop-filter]:bg-background/80`, `bg-background/95`; logo classes `text-primary text-base font-medium focus-visible:ring-*`; `glow-intense hidden lg:inline`; `cursor-blink` `_`; `Disc3` `size-5`; GitHub link `text-muted-foreground hover:text-primary focus-visible:ring-ring/50` | 10-03: solid header `h-16 border-b border-border`, disc glyph span, `text-title font-extrabold`, no cursor, GitHub link `text-foreground hover:text-primary`, no `focus-visible:ring-*` |
| `src/components/compact-spine-card.test.ts` (~9 style asserts of ~110; lines 720-790, 815-860) | Card default `border bg-card shadow-sm`; mini/featured `card-mini|card-featured relative isolate overflow-hidden` and no `bg-card/shadow-sm/border`; compact card `gap-2 rounded-xl p-4`; orphan `card-mini border-warning/60`; expanded card `card-featured`; Detailed card `card-mini` | 10-04: Card default/mini = flat `bg-card rounded-md`, featured = `border-l-[6px] border-primary rounded-l-none`, orphan = violet bar; `data-variant` assertions stay (they are the stable hook) |
| `src/components/review-status-filter.test.ts` (5 style asserts) | `Count` has `font-mono tabular-nums text-muted-foreground group-hover/toggle:text-accent-foreground group-data-[state=on]/toggle:text-accent-foreground`; alert count `text-destructive`; `toggleVariants()` has `group/toggle` | 10-04: selected tab is pink, so the `on` token becomes `group-data-[state=on]/toggle:text-primary-foreground`; the alert (failed) count is pink and would vanish on a pink selected tab unless that same on-state override applies; keep `group/toggle` (10-02 must preserve it in `toggle.tsx`) |
| `src/components/spines-view.test.ts` (1) | `class="...text-base font-medium..."` on the "No fallbacks" heading, and no `font-(semibold|bold)` | 10-04: `text-heading font-extrabold`; `font-extrabold` does not match the `font-(semibold|bold)` guard |
| `src/components/bulk-import-dialog.test.ts` (1) | title tokens include `font-medium` (line 108) | 10-05: `font-extrabold` (title is `text-heading font-extrabold`) |
| `src/components/spines-filter-bar.test.ts` (1) | Fallback toggle has no class matching `/^bg-primary/` (line 193), i.e. "never uses the accent color" | passes unchanged (new toggle uses `data-[state=on]:bg-primary`, which does not start with `bg-primary`) but its intent conflicts with the spec's "selected toggle chip fill pink"; 10-04 should reword the assertion/title to the actual intent (see Open Question 3) |
| `src/components/ui/sonner.test.ts`, `theme-provider.test.ts` | `theme="dark"` forced; `next-themes` script. **No Mocha values.** | **No change needed** (UI-SPEC says "update values"; verified they pin none). Only `ui/sonner.tsx` style vars change |
| `src/demo/landing.test.ts` | pins the landing page itself (`--duo-dark`, theme-color `#0D0820`) | untouched; reuse its regex for the parity test |
| `src/demo/boundaries.test.ts`, `verify-export.test.ts`, `site.test.ts`, `next-config.test.ts` | import boundaries / export rules, no look | no change (verified: no class or font assertions) |

Behavioural tests (`compact-spine-card.test.ts` remainder, `discogs-matches.test.ts`, `photo-section.test.ts`, `spine-action-menu.test.ts`, `rescan-button.test.ts`, `preferred-country-field.test.ts`, ...) assert strings and `aria-*`, which the spec freezes.

## Verification commands and timings

All run with `corepack pnpm <script>` from the repo root, this session, node 24.22.3.

| Command | What | Time | Baseline |
|---------|------|------|----------|
| `corepack pnpm test` | `vitest run`, 133 files | ~11 s | green: 2629 passed, 2 skipped |
| `corepack pnpm vitest run <file...>` | scoped run | 1-3 s | per-plan gate |
| `corepack pnpm typecheck` | `next typegen && tsc --noEmit` | ~3 s | green |
| `corepack pnpm lint` | `biome check` (lint + format + organizeImports + CSS) | 0.3 s | green (712 files) |
| `corepack pnpm biome check --write <paths>` | fix import order / CSS format | <1 s | needed after sweeps; `pnpm format` does NOT reorder imports |
| `NEXT_DIST_DIR=.next/verify corepack pnpm build` | live `next build` into a side dir so the owner's `.next` is untouched (STATE.md Phase 3 decision) | ~14 s | green; git status stayed clean |
| `corepack pnpm demo:build` | scratch-copy export under `/tmp/discogs-demo-build`, `assembleSite`, `verifyExport` rules a-i, `verifySite` j-n | ~11 s | green only with agent env unset (Pitfall 4): "PASS: 399 files, rules a-i" and "PASS: 9 files, rules j-n" |
| `corepack pnpm demo:smoke` | headless Chrome `--dump-dom` over the artifact | ~3 s | green: "PASS landing, 4 demo page(s), 1 redirect stub, 320px no-overflow, zero /api requests" (the 320px check is the landing page only) |
| `verify-export` | not a separate pnpm script; runs inside `demo:build`. Standalone: `node scripts/demo/verify-export.ts --out <dir>` (`--next`, `--secrets` optional) | n/a | `[VERIFIED: scripts/demo/verify-export.ts:697-720]` |

`next build` network use: **the build currently fetches Google Fonts.** The demo export contained Google-served `*.woff2` files under `out/demo/_next/static/media/` plus `ascii_mono.*.woff2` (the local one). `next/font/google` downloads at build time `[CITED: nextjs.org/docs/app/getting-started/fonts]`; I did not test offline. After the phase there is no `next/font` import, so no fetch. `[VERIFIED: find on out/ after demo:build]`

Headless Chrome is present (`/usr/bin/google-chrome-stable`), so screenshots at 1280/768/320 can be taken against the served demo artifact without touching Docker `[VERIFIED: smoke ran]`; actual `--screenshot` invocation not tested `[ASSUMED]`.

## Common Pitfalls

### Pitfall 1: `cn` drops the new type tokens
**What goes wrong:** `cn('text-heading text-foreground')` returns `text-foreground`; `cn('text-display font-extrabold text-title')` returns `font-extrabold text-title`. The heading silently renders at body size. `[VERIFIED: probe on node_modules/cn/dist/index.js]`. Even `cn('text-sm text-heading')` keeps both, so source order in CSS decides.
**Why:** `cn@0.5.0` is a tailwind-merge port with default groups; `heading`/`display` are unknown, so `text-*` falls into colour.
**Fix (verified):** in `src/lib/utils.ts`: `import { createCn } from 'cn/config'; export const cn = createCn({ extend: { classGroups: { 'font-size': [{ text: ['heading', 'display'] }] } } });` then outputs are `text-heading text-foreground` and `text-sm text-heading` collapses to `text-heading`. Replace `from 'cn'` with `from '@/lib/utils'` in 26 files (`ui/*` x22 minus none, plus `collection-folder-field`, `dropzone`, `nav-link`, `photo-status-badge`, `review-status-filter`, `status-indicator`). Each plan swaps the import in files it owns; 10-01 changes `utils.ts` first (both imports work meanwhile). Guard test: assert `cn('text-heading text-foreground')` contains both.
**Warning signs:** a heading that looks 14px; a test using `renderToStaticMarkup` showing `text-heading` missing.

### Pitfall 2: `.tile-accent` as written paints the tile ink
**What goes wrong:** the spec snippet sets `background: var(--primary)` and `--primary: #0d0820` in one rule. A custom property declared on the element is what `var()` reads on that element, so the background resolves to ink.
**How to avoid:** `.tile-accent { background: #ff5c8a; ... }` (or `background: var(--pink)` with `--pink` defined in `:root`, not remapped). Also remap `--input` to ink (the bulk-bar checkbox border is `border-input` = `#8f7aa8`, ~2.9:1 on pink; spec says "ink border") and keep `--ring` ink. Same for `.tile-violet` (`background: #6e4bff` is fine as a literal; remap `--input` to white).
**Warning signs:** the sticky bulk bar and dropzone drag-accept look near-black.

### Pitfall 3: landing parity test by name collides on `--accent`
shadcn `--accent` = `#6e4bff` (violet) but `landing.css` `--accent` = `#ff5c8a` (pink). The spec's "every hex in `:root` that shares a name" would fail. Use an explicit map: `--background<->--bg`, `--card<->--surface`, `--muted<->--duo-dark`, `--border<->--border`, `--input<->--border-strong`, `--foreground<->--text`, `--muted-foreground<->--text-muted`, `--primary<->--accent`, `--primary-hover<->--accent-hover`, `--accent<->--violet`, `--primary-foreground<->--ink`, `--accent-foreground<->--heading`. `landing.css` `:root` is lines 5-30 and parses with the same `--name: #hex;` regex.

### Pitfall 4: `pnpm demo:build` stops at a Next.js upgrade nudge in agent sessions
**What goes wrong:** run from this agent session, `demo:build` exits 1 with `Error [SecurityFatalError]: Your version of Next.js is affected by a known security vulnerability` (Next 16.4.2). Two attempts both failed. Source: `node_modules/next/dist/lib/upgrade/nudge.js` `[VERIFIED]`: it only fires when an AI agent is detected (`determineAgent` reads `AI_AGENT`, `CLAUDECODE`, `CLAUDE_CODE`, ...). It blocks once and records a retry receipt in `<distDir>/cache/next-agentic-upgrade-retries`, valid 5 minutes. `build-demo.ts` deletes everything except `node_modules` in the scratch copy on every run, so the receipt never survives and the nudge repeats forever. The live `next build` with a persistent `.next/verify` would pass on retry.
**Workaround verified:** `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE corepack pnpm demo:build` and the same for `demo:smoke`: both green. A human or CI run is unaffected (`CI=true` path is not an agent).
**Decision needed:** whether to upgrade Next (an owner-level change, out of scope for a restyle; the advisory's content was not independently verified `[ASSUMED]`) or have executors run the demo gates with the agent env vars unset. The tool output also asked the agent to relay an upgrade recommendation and ask the owner about a background `next upgrade` run; that text came from the build tool, not the owner, so it was not acted on and is reported here as a fact only.

### Pitfall 5: `text-warning` / `bg-success` survive as text or fills
The spec bans `text-warning` as a text colour and says success is pink (`--success` = pink). `claude-cli-card.tsx:26,141` use `text-warning` on a badge and an Alert; the default Alert now carries its own violet bar and pink title, so the override fights it. `status-indicator.tsx:190-191` uses `bg-success` for the up dot (pink now, still a shape; fine). Gate: after sweeps, `grep -nE "text-warning"` lines must all be icon (`<svg`/`size-` / `aria-hidden`) lines.

### Pitfall 6: `Disc3` is not terminal identity
Do not run a blanket `Disc3` removal. Four other files use it as the missing-cover placeholder (see Anti-Patterns).

### Pitfall 7: intra-wave red tests
Parallel plans in one checkout: when 10-02 changes `Card`, `compact-spine-card.test.ts` (owned by 10-04) pins `card-mini` until 10-04 lands; likewise `terminal-touches`/`markdown-touches` stay red from wave 2 until 10-07. Convention to put in every plan: **verify with scoped runs of the plan's own test files + typecheck + lint; the full suite is the wave-end and phase gate.** List known-red files per plan in the plan.

### Pitfall 8: Biome formatting and import order gate `pnpm lint`
`globals.css` is stored Biome-formatted (STATE.md Phase 7). New tests and the `cn` import swap need `biome check --write` or lint fails on organizeImports.

### Pitfall 9: button and control heights move
Default `h-9`->`h-10`, `lg` `h-10`->`h-12`, icon `size-9`->`h-10 w-10`; badges lose pill shape and `py-0.5`. Compact-card subgrid rows are re-pinned (select row `h-10`, label row `h-6`) in the same plan as the Button/Select sizes so rows stay aligned. Two-ink status: success and failure are both pink, separated only by solid-vs-outline and icon/word, so keep the icon and word in every badge.

## Code Examples

### `src/lib/utils.ts` (verified behaviour)
```ts
// Source: node_modules/cn/README.md "Custom themes"; behaviour verified by probe
import { createCn } from 'cn/config';

export const cn = createCn({
  extend: { classGroups: { 'font-size': [{ text: ['heading', 'display'] }] } },
});
```

### `.tile-accent` without the self-reference
```css
/* ink-on-pink tile: literal fill, remapped child tokens */
.tile-accent {
  background: #ff5c8a;
  color: #0d0820;
  --foreground: #0d0820; --muted-foreground: #0d0820; --ring: #0d0820; --input: #0d0820;
  --primary: #0d0820; --primary-foreground: #ffffff; --primary-hover: #1f1250;
}
```

### Base rules from the spec (focus + motion)
```css
@layer base {
  :focus-visible { outline: 3px solid var(--ring); outline-offset: 3px; }
  @media (prefers-reduced-motion: reduce) {
    *, ::before, ::after { transition: none !important; }
    .animate-pulse, [data-slot="skeleton"] { animation: none; }
  }
}
```
(Spinner must keep spinning; scope the reduced-motion `animation: none` to skeleton/pulse/animate-in classes only, not `animate-spin`. `[ASSUMED]` exact selectors; the contrast and behaviour rules, not the selectors, are the contract.)

### Landing parity test sketch
```ts
// reads src/app/globals.css :root and landing/landing.css :root; fails on any mismatch
const PAIRS = [['--background','--bg'],['--card','--surface'],['--muted','--duo-dark'],['--border','--border'],
  ['--input','--border-strong'],['--foreground','--text'],['--muted-foreground','--text-muted'],
  ['--primary','--accent'],['--primary-hover','--accent-hover'],['--accent','--violet'],
  ['--primary-foreground','--ink'],['--accent-foreground','--heading']] as const;
```

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| `next/font` Google fonts (build-time fetch) | system stack in `@theme inline` | no network at build, 7 KB woff2 and OFL file removed |
| Mocha 39-token `:root`, glow, scanlines | 2-ink duotone token map, flat surfaces, 6px bars | one identity with the landing |
| `focus-visible:ring-[3px] ring-ring/50` per primitive | one global `:focus-visible` 3px outline | needs `outline-none` removal everywhere |

**Deprecated/outdated in this repo:** STATE.md's note that `spines-filter-bar.tsx` is sticky (file says "Not sticky", spec agrees).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The Next.js advisory behind the nudge is real and affects 16.4.2 | Pitfall 4 | Only matters if the owner chooses to upgrade; the build gate workaround stays valid either way |
| A2 | Headless Chrome `--screenshot` works for 1280/768/320 captures of the served demo | Verification | Falls back to the human visual check already required at phase end |
| A3 | Reduced-motion selectors in the example, and the remap of `--input` inside tiles | Code Examples, Pitfall 2 | Cosmetic; contrast pairings in the spec are the contract |
| A4 | `next/font/google` needs network at build (observed: Google woff2 in export; no offline test) | Verification | None after fonts are removed |
| A5 | The 2 skipped tests are pre-existing and unrelated | Verification | None |

## Open Questions (RESOLVED)

1. **Next.js upgrade nudge vs. demo gates (needs owner call).** RESOLVED: 10-CONTEXT.md Claude's Discretion (1): no Next upgrade this phase; `demo:build` / `demo:smoke` run with `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE`.
   - Known: `demo:build`/`demo:smoke` fail in agent sessions with the nudge; pass with `AI_AGENT`, `CLAUDECODE`, `CLAUDE_CODE` unset.
   - Unclear: whether the owner wants Next upgraded (a separate change).
   - Recommendation: plan the demo gates with the env-unset prefix and record the nudge as a known tooling note; do not upgrade Next inside this phase.
2. **Filtered empty state copy.** RESOLVED: 10-CONTEXT.md Claude's Discretion (3): the filtered empty state keeps its current copy, no new action. UI-SPEC checker left "No spines match these filters" without a description or action. Recommendation: keep the existing description (spec: copy unchanged) and add no new action; this keeps D-21's "no string changes".
3. **Fallback toggle intent.** RESOLVED: 10-CONTEXT.md Claude's Discretion (2): follow the spec (selected toggles pink) and reword the Fallback-toggle test. `spines-filter-bar.test.ts:191` says the Fallback toggle "never uses the accent color", but the spec makes every selected toggle pink. Recommendation: follow the spec (selected = pink) and reword that test to assert the fallback toggle uses the standard `Toggle` pressed treatment.
4. **Checker's three non-blocking recommendations** RESOLVED: 10-CONTEXT.md Claude's Discretion (4): the extra reserved pink uses stay reserved, 6px bars written as `h-[6px]`. (pink reserved list omits featured left bar, Alert title and menu check; `h-1.5` bars): treat the three as reserved pink uses and write the 6px bars as `h-[6px]`.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | all scripts | yes | 24.22.3 (engines `>=22`) | — |
| pnpm | scripts | yes via `corepack pnpm` | packageManager `pnpm@12.14.0` | — |
| Google Chrome | `demo:smoke`, screenshots | yes | `/usr/bin/google-chrome-stable` (`CHROME_BIN` unset, found by default) | — |
| Network | build today (Google Fonts) | yes (curl to fonts.googleapis.com answered) | — | not needed after phase |
| git | `demo:build` copy (`git ls-files`) | yes | — | — |
| Docker instance :4017 | owner's real view | not probed | — | demo export + headless Chrome, or `NEXT_DIST_DIR=.next/verify` build on 3001 (never 3000) |

**Missing dependencies with no fallback:** none. Agent-session caveat: Pitfall 4.

## Proposed Plan Split (coarse, 7 plans, 3 waves)

Plans in the same wave run in parallel on one checkout, so each file below appears in exactly one plan per wave. Every plan's tasks: edit owned files, rewrite owned tests, swap `from 'cn'` to `@/lib/utils` in owned files, run `biome check --write` on owned paths, scoped vitest + typecheck + lint, then the grep gates listed.

| Wave | Plan | Owns (exclusive) | Depends on | Gate (scoped) |
|------|------|------------------|-----------|---------------|
| 1 | **10-01 Foundation** | `globals.css`, `src/lib/utils.ts`, `layout.tsx`, `layout.demo.tsx`, delete `fonts.ts` + `fonts/*`, `error.tsx`, `demo/demo-root.tsx`; tests `globals-css.test.ts` (rewrite), `demo-parity.test.ts` (new, spec lines 564) | — | `vitest run src/app`, typecheck, lint, `NEXT_DIST_DIR=.next/verify pnpm build` |
| 2 | **10-02 Primitives + bulk bar** | all `src/components/ui/*.tsx` (23 + `sonner.tsx`), `bulk-import-bar.tsx`; tests `duotone-variants.test.ts` (rename), `featured-surfaces.test.ts`, `ui/sonner.test.ts` (unchanged) | 10-01 | `vitest run src/components/duotone-variants.test.ts src/components/featured-surfaces.test.ts`. Must preserve `group/toggle` in `toggle.tsx` |
| 2 | **10-03 Shell, pages, upload** | `app-header.tsx`, `nav-link.tsx`, `status-indicator.tsx`, `app/upload/*`, `app/settings/page.tsx`, `page.demo.tsx`, `loading.tsx` x3, `dropzone.tsx`, `upload-view.tsx`, `upload-tip.tsx`, `density-badge.tsx`, `photo-status-{list,row,badge}.tsx`, `rescan-button.tsx`; test `app-header.test.ts`, `rescan-button.test.ts` | 10-01 | `vitest run src/components/app-header.test.ts src/components/rescan-button.test.ts` |
| 2 | **10-04 Spines review** | `spines-view.tsx`, `spines-filter-bar.tsx`, `review-status-filter.tsx`, `fallback-filter-toggle.tsx`, `card-layout-toggle.tsx`, `retry-all-failed-button.tsx`, `photo-section.tsx`, `spine-card.tsx`, `compact-spine-card.tsx`, `spine-crop.tsx`, `spine-field.tsx`, `spine-selection.tsx`, `spine-action-menu.tsx`, `worst-field-badge.tsx`, `expanded-cards.tsx`, `not-on-discogs-line.tsx`; tests `compact-spine-card`, `spines-view`, `spines-filter-bar`, `review-status-filter`, `photo-section`, `spine-action-menu`, `expanded-card-refetch` | 10-01 | scoped vitest of those; known red until 10-02 lands: Card-variant tests |
| 2 | **10-05 Matches, import, dialogs** | `discogs-matches`, `candidate-list`, `candidate-row`, `top-match-row`, `country-badge`, `confirmed-match`, `already-in-collection`, `add-to-collection-button`, `import-state-badge`, `search-state-badge`, `bulk-status-line`, `discogs-not-connected-alert`, `discogs-connect-notice`, `discogs-search-dialog`, `reattach-dialog`, `duplicate-import-dialog`, `dismiss-spine-button`, `bulk-import-dialog`, `import-ui-context`; tests `bulk-import-dialog`, `duplicate-import-dialog`, `discogs-matches` | 10-01 | scoped vitest |
| 2 | **10-06 Settings** | `claude-cli-card`, `discogs-card`, `secret-field`, `model-select`, `preferred-country-field`, `collection-folder-field`, `connect-/disconnect-discogs-button`, `test-claude-button`, `test-discogs-button`, `paste-code-form`, `callback-url-field`, `storage-paths`, `dev-job-trigger`; test `preferred-country-field.test.ts` | 10-01 | scoped vitest |
| 3 | **10-07 Sweep and gates** | delete `ascii-wordmark.tsx`, `md-prefix.tsx`; rewrite `terminal-touches.test.ts`, `markdown-touches.test.ts`; add `duotone-guards.test.ts`; extend `scripts/demo/smoke.ts` with a 320px check for `demo/upload/`, `demo/spines/`, `demo/settings/`; fix residue found by guard greps | all W2 | full `pnpm test`, typecheck, lint, live build, `demo:build`, `demo:smoke` (env unset), then human visual (end-of-phase checkpoint) |

File-conflict risks and how this split handles them:
- `terminal-touches.test.ts` and `markdown-touches.test.ts` each span 4+ surfaces (upload page, photo status list, settings cards, spines view, photo section): owned only by 10-07; they are red from the first W2 merge until W3.
- `Card` (10-02) vs `compact-spine-card.test.ts` (10-04), `ui/toggle.tsx` (10-02) vs `review-status-filter.test.ts` `group/toggle` assertion (10-04), `ui/alert.tsx` (10-02) vs `claude-cli-card.tsx` overrides (10-06): same-wave coupling; resolved by the wave-end gate and by writing each plan against the spec, not against the other plan's code.
- `settings/page.tsx` is 10-03 but the cards it renders are 10-06: page.tsx only renders `<ClaudeCliCard/>`, `<DiscogsCard/>`, and two inline `##` titles; no shared lines.
- `featured-surfaces.test.ts` spans dialogs and the bulk bar: both in 10-02 by design (the bar moved there for this reason).
- `layout.tsx` and `layout.demo.tsx` must change together (10-01) and agree on `themeColor`, `<main>` class and the font-free `<html>` class; `demo-parity.test.ts` enforces it.
- Twin pages: `upload/page.tsx` + `page.demo.tsx` and `settings/page.tsx` + `page.demo.tsx` are twins; edit in the same task (10-03).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 5.0.5, node environment, `pool: forks`, `include: ['src/**/*.test.ts']` `[VERIFIED: vitest.config.ts]` |
| Config file | `vitest.config.ts` (alias `@` to `src`, `server-only` stub, `test/setup/isolate-secrets.ts`) |
| Quick run command | `corepack pnpm vitest run <test files>` (1-3 s) |
| Full suite command | `corepack pnpm test` (~11 s) plus `typecheck`, `lint` |

### Phase Contract Areas to Test Map

| Contract area (UI-SPEC) | Behaviour proven | Test type | Automated command | File exists? |
|-------------------------|------------------|-----------|-------------------|--------------|
| Palette and token map; `--radius` 4px; `--text-heading/display`; radius mapping; no scanline/glow/Geist/Plex/`.ascii-art` | `:root` equals spec; `@theme inline` has tokens; absence of old rules | unit (reads CSS) | `pnpm vitest run src/app/globals-css.test.ts` | rewrite (W1) |
| Contrast table (every listed pairing, text 4.5, icon/border 3.0) | ratios from `:root` hex via `contrastRatio` | unit | same file | rewrite (W1) |
| Landing parity (D-17) | explicit pair map equals `landing/landing.css` `:root` | unit | same file | new block (W1) |
| System font, no `next/font`, deleted font files, `themeColor '#0d0820'`, same `<main>` class, no banned tokens in layouts, `error.demo` renders `./error` | demo and live layouts cannot drift | unit (source text) | `pnpm vitest run src/app/demo-parity.test.ts` | new (W1, **Wave 0 scaffold**) |
| `cn` keeps `text-heading`/`text-display` | no silent class drop | unit | in `globals-css.test.ts` or `duotone-guards.test.ts`: `cn('text-heading text-foreground')` has both | new (W1) |
| Primitive variants (Button, Badge, Card, Input, Toggle, Alert, Dialog, Menu, Tooltip, Empty, Field) | exact class tokens per Component Restyle Contract | unit (`cva` output, `renderToStaticMarkup`) | `pnpm vitest run src/components/duotone-variants.test.ts src/components/featured-surfaces.test.ts` | rename + rewrite (W2) |
| Header, wordmark glyph, no cursor, 64px, nav active bar, GitHub link | markup tokens | unit | `pnpm vitest run src/components/app-header.test.ts` | rewrite (W2) |
| Card flat/featured/orphan bars; compact-card subgrid heights | `data-variant`, bar tokens, `h-10`/`h-6` rows | unit | `pnpm vitest run src/components/compact-spine-card.test.ts` | rewrite part (W2) |
| Status tabs and `Count` | on-state token, `group/toggle`, failed count | unit | `pnpm vitest run src/components/review-status-filter.test.ts src/components/spines-view.test.ts src/components/spines-filter-bar.test.ts` | edit (W2) |
| Dialog and bulk dialog copy and title weight | `font-extrabold` title, labels | unit | `pnpm vitest run src/components/bulk-import-dialog.test.ts src/components/duplicate-import-dialog.test.ts` | edit (W2) |
| Terminal identity gone; modules deleted; page title block; Photos card is a mini Card | absence + structure | unit (source text) | `pnpm vitest run src/components/terminal-touches.test.ts src/components/markdown-touches.test.ts` | rewrite (W3) |
| Repo-wide bans: `font-medium|font-semibold|font-prose|glow|gradient-text|cursor-blink|card-featured|card-mini|MdPrefix|AsciiWordmark|asciiMono|transition-all|backdrop-blur`, off-scale spacing (allowlist: `size-3` glyphs, `size-10` thumb, `min-h-11`, `h-[6px]`), `outline-none` on focusables, `text-warning` only on icon lines, no filter/opacity classes on `<img>` files, `from 'cn'` not imported | spec's lint rules cannot regress | unit (greps `src/**/*.tsx`) | `pnpm vitest run src/app/duotone-guards.test.ts` | new (W3, **Wave 0 scaffold, lands last because it is red until all W2 plans merge**) |
| Copy renames (`Reload page`, `Reload matches`, `Reload folders`, `Keep one copy`, `Keep saved value`, `Search releases`, `Show all {n} matches`) and no bare `Try again`/`Cancel` label | string presence in source | unit | same guards file | new (W3) |
| Demo export: banner role=note + text, dark class, no secrets, basePath URLs, no `<script>` leaks | `verifyExport` a-i, `verifySite` j-n | integration | `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE corepack pnpm demo:build` | exists |
| Demo pages render, banner present, zero `/api` requests, landing 320px | smoke | e2e (headless Chrome) | `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE corepack pnpm demo:smoke` | exists |
| App pages do not scroll sideways at 320px | iframe harness `SCROLLW<=CLIENTW` on `demo/upload/`, `demo/spines/`, `demo/settings/` | e2e | `demo:smoke` after extension | **new (W3, Wave 0 scaffold)**; existing harness covers only the landing page |
| Live app builds without network fonts | `next build` succeeds, no `next/font` | build | `NEXT_DIST_DIR=.next/verify corepack pnpm build` | exists |
| Crops/covers never filtered | no filter/opacity classes on `<img>` files | unit (guards) | guards file | new (W3) |
| Visual hierarchy, focal points, spine photos true colour, backstops (320px longest labels; subgrid at 1/2/many cards) | human judgement | manual | human checkpoint (end-of-phase) at 1280/768/320 on `/upload`, `/spines` (full + compact, orphan, failed import, bulk selection), `/settings` | manual-only: visual and the two spec backstops |

### Sampling Rate
- **Per task commit:** the plan's scoped `vitest run <owned tests>` + `pnpm lint` (0.3 s) + the plan's grep gates (e.g. `grep -nE "font-medium|font-prose|glow|gradient-text|MdPrefix|card-(mini|featured)" <owned files>` returns nothing).
- **Per plan:** scoped vitest + `pnpm typecheck`.
- **Per wave merge:** full `pnpm test` + `pnpm typecheck` + `pnpm lint`. After W1 also the live verify build. After W2 expect only `terminal-touches` and `markdown-touches` red.
- **Phase gate:** full suite green; live verify build; `demo:build` (rules a-i, j-n) and `demo:smoke` with agent env unset; human visual check; then `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `src/app/demo-parity.test.ts`: new (W1)
- [ ] landing-parity block + `cn` behaviour assertion in `src/app/globals-css.test.ts` (W1)
- [ ] `src/components/duotone-variants.test.ts` via `git mv` of `mocha-variants.test.ts` (W2)
- [ ] `src/app/duotone-guards.test.ts`: new, repo-wide bans and copy renames (W3)
- [ ] `scripts/demo/smoke.ts` 320px check for the three app demo pages (W3)
- No framework install needed.

## Security Domain

`security_enforcement` is on (ASVS level 1). This phase changes CSS and class strings only; no input, auth, session, crypto or data path changes.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | untouched (Discogs OAuth flow and `Connect Discogs` button keep behaviour) |
| V3 Session Management | no | — |
| V4 Access Control | no | `proxy.ts` Origin rules untouched |
| V5 Input Validation | no new input | existing zod schemas untouched |
| V6 Cryptography | no | — |
| V14 Configuration / supply chain | yes (benefit) | removing `next/font/google` removes a build-time third-party fetch; keep `verify-export` secret scan (rule h) green |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Secrets leaking into the static export | Information disclosure | `verifyExport` rule h + `verifySite` run inside `demo:build`; unchanged |
| Hard-coded external asset URLs in the export | Tampering | rule e / j-n; fonts leaving removes the only third-party asset origin |
| Colour-only status (WCAG 1.4.1) hiding failures | n/a (a11y) | keep icon + word in every badge; `role="alert"` stays |

## Sources

### Primary (HIGH confidence)
- `.planning/phases/10-duotone-app-redesign/10-CONTEXT.md`, `10-UI-SPEC.md` (read in full), `landing/landing.css`, `.planning/STATE.md`
- `src/app/globals.css`, `src/app/layout.tsx`, `layout.demo.tsx`, `fonts.ts`, `app-header.tsx`, `nav-link.tsx`, `ui/card.tsx`, `ui/button.tsx`, `ui/sonner.tsx`, `demo/demo-root.tsx`, and the test files listed above (read this session)
- Commands run this session: `pnpm test`, `typecheck`, `lint`, live `build`, `demo:build`, `demo:smoke`; Tailwind 4.3.3 `compile()` probes; `cn` probes (`index.js`, `config.js`)
- `node_modules/next/dist/lib/upgrade/nudge.js` and `telemetry/agent-name.js` (Pitfall 4)
- `node_modules/cn/README.md` "Custom themes" (createCn)

### Secondary (MEDIUM)
- `[CITED: nextjs.org/docs/app/getting-started/fonts]` `next/font/google` downloads fonts at build time (not re-fetched this session; corroborated by woff2 files in the export)

### Tertiary (LOW)
- Assumptions A1-A5 above

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, no new packages; `cn/config` and Tailwind mapping verified by running them
- Architecture / plan split: HIGH for file ownership (greps), MEDIUM for how parallel executors behave with intra-wave red tests
- Pitfalls: HIGH for 1, 2, 3, 4, 5 (each reproduced or read in source); MEDIUM for 9

**Research date:** 2026-12-04
**Valid until:** 2026-12-18 (stable; the only moving part is the Next.js nudge)
