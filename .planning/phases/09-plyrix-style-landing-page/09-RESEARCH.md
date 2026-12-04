# Phase 9: Plyrix-style landing page with the demo moved to its own URL - Research

**Researched:** 2026-12-03
**Domain:** static-site assembly for GitHub Pages (Next `output: 'export'` + hand-written landing + redirect stubs), build/verify/smoke tooling in `scripts/demo/`
**Confidence:** HIGH (almost every claim below was reproduced this session in a scratch copy of the repo, not read from docs)

## Summary

This is a build-pipeline and test-tooling phase, not a library phase. No new dependency is needed. Everything the planner must know was reproduced in a scratch copy outside the checkout (`/tmp/claude-1000/s/534457623326/scratchpad/repo`): I changed `DEMO_BASE_PATH` to `/discogs-ai-importer/demo`, ran `CI=true node scripts/demo/build-demo.ts --in-place`, and inspected `out/`. Result: Next still writes every file at the **root** of `out/` (`index.html`, `upload/`, `_next/`, `404.html`, `demo-assets/`, ...), but every URL inside the HTML carries the full `/discogs-ai-importer/demo/` prefix. So the export only works once everything in `out/` is **moved** into `out/demo/`. The recommended place to do that is `afterBuild()` in `scripts/demo/build-demo.ts`, because both the scratch path (copied to `out-<pid>-<ts>` and recorded in `LATEST_OUT`) and the CI `--in-place` path (`./out`, uploaded to Pages) flow through it.

With a two-segment basePath the demo itself works unchanged: the existing smoke run, with `BASE` swapped to `/discogs-ai-importer/demo`, passed all 4 pages with zero `/api` requests. Only one existing test fails on the value change (`src/demo/next-config.test.ts`). The real work is in `verify-export.ts` and `smoke.ts`, whose layout assumptions are wrong for the new artifact in two *silent* ways: rule a would pass on the redirect stubs even if the demo export were missing, and rule e's prefix check is too lax to catch a demo file that kept the old `/discogs-ai-importer/` prefix.

GitHub Pages serves the artifact root's `404.html` (status 404) for any missing path under `/discogs-ai-importer/`, so the artifact must keep a root `404.html`. sharp's SVG renderer honours the `.still`/`.anim` classes but does **not** evaluate the `prefers-reduced-motion` media query, so `og.png` must be rendered from the SVG with its `<style>` block rewritten (recipe below, tested, gives exactly 1200x675).

**Primary recommendation:** Add one small shared module `scripts/demo/site.ts` (site/demo base constants, `assembleSite()`, `renderStub()`), call `assembleSite()` from `afterBuild()` before verification, run the existing `verifyExport` on `out/demo` (rules a-i stay valid with `BASE` = the demo base) and add a new `verifySite` on the whole artifact, and make `smoke.ts` serve the site root and load landing, demo pages (under `demo/`), one stub, and a 320px iframe-harness overflow check.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
(verbatim from `09-CONTEXT.md` `## Implementation Decisions`; every item was delegated to Claude by the owner and is reversible by them, but is locked for planning)

**URLs and redirects**
- The demo's new URL is `/discogs-ai-importer/demo/`, with its pages at `/discogs-ai-importer/demo/upload/`, `/demo/spines/` and `/demo/settings/` — **Reversibility:** costly — a public URL; the README, the landing page and the redirect stubs all point at it (delegated to Claude)
- The old demo deep links (`/discogs-ai-importer/upload/`, `/spines/`, `/settings/`) each become a small static redirect page (meta refresh plus a visible link, `noindex`, canonical to the new URL) pointing at the same page under `/demo/` — **Reversibility:** costly — the old URLs are already public and linked from the README history (delegated to Claude)
- The demo moves by changing the demo build's `basePath` to `/discogs-ai-importer/demo`. No demo route file moves and no in-app link changes — **Reversibility:** costly — `basePath` is baked into every asset URL, `NEXT_PUBLIC_BASE_PATH`, the fetch shim, the smoke test and the export verifier (delegated to Claude)

**Where the landing page lives**
- The landing page is a separate hand-written static page in this repo (a `landing/` folder: one `index.html`, its CSS, the graphic), not a route of the Next.js app. The demo build script assembles the Pages artifact: landing page at the artifact root, the Next export under `demo/`, the redirect stubs beside the landing page. One workflow, one artifact, one deploy (delegated to Claude)
- No new dependency and no second framework. Plyrix's page is Astro Starlight; that is not added here. The look is reproduced in plain HTML and CSS (delegated to Claude)
- The three-step graphic is copied into this repo from `patrickclery.github.io/public/images/discogs-ai-importer-preview.svg` and inlined or referenced by the landing page, keeping its reduced-motion still. The landing page must not hotlink the copy on patrickclery.com (delegated to Claude)

**Landing page content and tone**
- Layout follows the Plyrix page: a centred hero (headline, lead, action buttons, then the graphic as the hero picture with a soft glow behind it), then short sections under plain headings, then two link cards, then a small footer (delegated to Claude)
- Headline: "Add a whole stack of CDs to Discogs with one photo." Lead: "Why type in albums one at a time? Take a photo of the spines, let AI read every one, and import them all into your Discogs library." Both are the card copy already on patrickclery.com (delegated to Claude)
- Hero actions: primary "Try the live demo" to `/discogs-ai-importer/demo/`, secondary "Source on GitHub" to `https://github.com/patrickclery/discogs-ai-importer` (delegated to Claude)
- Sections, in order: "How it works" (the three steps: take a photo of the CD spines, let AI read every spine, import into your Discogs library); a two-column comparison in the Plyrix `Compare` style (typing albums in one at a time, red crosses, beside one photo with this app, green ticks); "What the demo is" as a caution-style note (Claude and Discogs are simulated in the browser, one sample photo, changes reset on reload, nothing is sent anywhere); "Run it yourself" (a local app, your own Claude subscription through the Claude Code CLI, your own Discogs account, all state in one folder); "Get started" with two link cards (demo, GitHub) (delegated to Claude)
- Every factual claim on the page must be true of the app as built: CDs only, one AI call per photo, the owner confirms each match before it is added, runs locally. No invented numbers, testimonials or features (delegated to Claude)
- Palette and type follow the graphic and the Plyrix page, not the app's Catppuccin theme: dark slate background (`#0F172A` family), near-white text, lime `#a3ff3c` highlight and glow, system font stack. Dark only, like the app and the graphic. Motion respects `prefers-reduced-motion` (delegated to Claude)
- The page is responsive down to a phone width, has a real `<title>`, description, canonical URL and Open Graph tags, and loads no third-party script, font or tracker (delegated to Claude)

**Links elsewhere**
- The README "Demo" section links the landing page and the demo at their `patrickclery.com` URLs (delegated to Claude)
- The demo app's header gains no new link in this phase beyond what is needed; a small "About" or home link back to the landing page from the demo banner or header is allowed if it is a one-line change (delegated to Claude)
- The patrickclery.com project card keeps linking `https://patrickclery.com/discogs-ai-importer/`, which is now the landing page, the same way the Plyrix card links the Plyrix landing page. No change is pushed to the `patrickclery.github.io` repo in this phase; pointing the card straight at `/demo/` is a one-line change the owner can make (delegated to Claude)

**Deploy**
- Deployment is the existing `Demo site` workflow: push to `master`, wait for the run, then check the live URLs (landing page, demo, one redirect stub). A failed run is fixed and re-pushed, not left (delegated to Claude)

**Decided autonomously**
- [Build] "How does the build place the Next export under demo/?" → "build-demo.ts moves or copies the Next export into out/demo and then copies landing/ and the redirect stubs into out/" — a script-internal step, changed in one file
- [Build] "How are the redirect stubs produced?" → "generated by the build script from the list of demo page routes, not hand-written per route" — regenerated on every build
- [Checks] "How is the new layout checked?" → "extend verify-export.ts (allowlist the landing files and stubs, demo files under demo/) and smoke.ts (serve out at /discogs-ai-importer/, load the landing page, the demo pages under demo/ and one stub) with Vitest coverage beside the existing src/demo tests" — test-only code
- [Checks] "How is the landing page's content tested?" → "a Vitest test reads landing/index.html and asserts the headline, the demo link, the GitHub link, the graphic and the absence of external script or font URLs" — test-only code
- [Naming] "What is the base path constant called and where does it live?" → "keep DEMO_BASE_PATH in next.config.ts with the new value and add a site root constant where the scripts need both" — internal naming

### Claude's Discretion
All of the decisions above were delegated by the owner ("just do your best"). Exact copy for the section bodies, spacing, the footer text and the stub page wording are also at Claude's discretion, within the tone of the Plyrix page: plain, short, no hype.

### Deferred Ideas (OUT OF SCOPE)
- Pointing the patrickclery.com card's "Live Demo" badge straight at `/demo/`, or giving the card two links — a change in the `patrickclery.github.io` repo, left for the owner
- A docs section on the site (Plyrix has one generated from its README)
- A light theme for the landing page
</user_constraints>

<phase_requirements>
## Phase Requirements

No requirement IDs exist for this phase (roadmap says TBD, there is no REQUIREMENTS.md). This research uses deliverable IDs, which the Validation Architecture maps to tests.

| ID | Description | Research Support |
|----|-------------|------------------|
| D1 | `next.config.ts` demo `basePath` / `NEXT_PUBLIC_BASE_PATH` = `/discogs-ai-importer/demo` | "Base-path inventory", Pitfall 1 |
| D2 | `build-demo.ts` assembles the artifact: landing at root, Next export under `demo/`, stubs, root `404.html` | "Artifact assembly", Pattern 1 |
| D3 | `verify-export` accepts the new layout and fails the wrong ones | "verify-export policy", Pitfalls 2-4 |
| D4 | `smoke.ts` loads landing, demo pages under `demo/`, one stub, 320px overflow check | "smoke.ts driving", Pattern 3 |
| D5 | `landing/index.html`, `landing.css`, `preview.svg`, `og.png` exist and match the UI-SPEC | UI-SPEC, "og.png recipe" |
| D6 | Content test for the landing page | "Test setup" |
| D7 | Workflow, README updated; deploy and live checks pass | "GitHub Pages", "Deploy checks" |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Landing page content and styling | CDN / Static (hand-written HTML + CSS) | — | No JS, no framework (CONTEXT). Served as files by Pages. |
| Interactive demo | Browser / Client (Next static export + fetch shim) | CDN / Static | Unchanged; only its URL prefix moves. All `/api/*` calls are answered in-browser. |
| Old-URL redirects | CDN / Static (meta-refresh stub pages) | — | GitHub Pages has no server-side redirect rules; a meta refresh plus a visible link is the only mechanism. |
| Artifact layout (landing, `demo/`, stubs, `404.html`) | Build script (`scripts/demo/build-demo.ts`) | CI workflow | One place builds the whole artifact so scratch builds and CI builds cannot differ. |
| Safety gates (allowlist, secret scan, dark-only) | Build script (`verify-export.ts`) | Vitest | Runs inside `afterBuild()`, so an unpublishable artifact never reaches `LATEST_OUT` or `./out` upload. |
| Rendered-page proof (landing, stub, demo, 320px) | Headless Chrome via `smoke.ts` | CI workflow | Only a real browser proves redirects, asset loading and no horizontal scroll. |
| Hosting, `404.html`, trailing-slash redirects | GitHub Pages (external) | — | Behaviour observed with `curl` against the live site (see below). |

## Standard Stack

No new packages. Everything below is already in `package.json` / the lockfile.

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | 16.4.2 | Demo static export (`output: 'export'`) | Already the demo build; behaviour with a two-segment `basePath` verified in a scratch build [VERIFIED: scratch build output] |
| sharp | 0.35.5 | One-off render of `og.png` from the SVG still frame | Already a runtime dependency (`package.json`); rendering recipe tested below [VERIFIED: scratch run] |
| vitest | 5.0.5 | Unit + content tests | Existing runner; `pnpm test` and CI step `pnpm exec vitest run src/demo` [VERIFIED: package.json, workflow] |
| @biomejs/biome | 2.5.15 | Lint/format for TS and CSS | `pnpm lint` = `biome check`; it formats CSS (see Pitfall 7) [VERIFIED: scratch run] |
| Node built-ins | node 24 | `fs`, `path`, `http`, `child_process` for scripts | `scripts/demo/*` are "Node built-ins only" by convention; `node file.ts` runs type-stripped TS (erasable syntax only, `.ts` import extensions) [VERIFIED: build-demo.ts header, imports] |

### Supporting
| Tool | Version | Purpose | When to Use |
|------|---------|---------|-------------|
| google-chrome-stable | 158.0.8127.88 | Headless smoke (`--dump-dom`) | `smoke.ts` finds it via `CHROME_BIN` or PATH [VERIFIED: `--version`, smoke.ts:143-158] |
| gh CLI | authenticated | Watch the deploy run, query Pages config | Deploy verification [VERIFIED: `gh run list` worked] |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Moving files in `afterBuild()` | A second `next build` or Next config `distDir` trick | `distDir` with `output: 'export'` only renames `out/` and the build still goes to `.next` (comment at `next.config.ts:36-38`); it cannot nest the export. Moving files is simpler and proven. |
| Puppeteer/Playwright for the 320px check | An iframe harness page + `--dump-dom` | No new dependency; tested working (below). |
| Inline SVG for the hero | `<img src="preview.svg">` | UI-SPEC chooses `<img>` so the SVG's own reduced-motion rule keeps working without JS. |

**Installation:** none. The checkout's `node_modules/` is an **empty directory** in this environment (and `pnpm` is not on PATH): the executor must run `corepack pnpm install --frozen-lockfile` first (verified: pnpm 12.14.0 downloads via corepack and installs in seconds) [VERIFIED: `ls -la node_modules` shows 0 entries; scratch install succeeded].

## Package Legitimacy Audit

No external packages are installed or added by this phase. `sharp@0.35.5` is already a locked runtime dependency of the project and worked in the scratch install; it is not new. **Packages removed due to [SLOP] verdict:** none. **Packages flagged [SUS]:** none. No `checkpoint:human-verify` install gate is needed.

## Architecture Patterns

### System Architecture Diagram

```
 git push master
      |
      v
 .github/workflows/demo-pages.yml (build job)
      |  pnpm install --frozen-lockfile
      |  pnpm exec vitest run src/demo      <- includes landing + site + verify tests
      v
 node scripts/demo/build-demo.ts --in-place          (local: scratch copy, same code path)
      |
      |-- next build (NEXT_PUBLIC_DEMO=1, basePath /discogs-ai-importer/demo)
      |        writes ./out/{index.html, upload/, spines/, settings/, _next/, 404.html, ...} at the out/ root
      |
      |-- afterBuild(root, outDir)
      |     1. copyAssets: demo/assets -> out/demo-assets          (still at root here)
      |     2. assembleSite(out):
      |          mkdir out/demo; move every entry of out/ into out/demo/
      |          cp out/demo/404.html -> out/404.html              (Pages serves root 404.html)
      |          cp landing/*          -> out/   (index.html, landing.css, preview.svg, og.png)
      |          for each demoPageRoute != '/': write out/<route>index.html (redirect stub)
      |     3. verify: verifyExport(out/demo)  rules a-i  (BASE = demo base)
      |                verifySite(out)         layout allowlist, landing + stubs, scans
      |     (scratch only) cp out -> <scratch>/out-<pid>-<ts>; write LATEST_OUT
      v
 node scripts/demo/smoke.ts --out out --expect ...
      |  local static server at /discogs-ai-importer/  (site root)
      |  headless Chrome --dump-dom:  landing, demo pages (demo/<route>), one stub (follows meta refresh)
      |  iframe harness @320px: scrollWidth <= clientWidth
      v
 upload-pages-artifact ./out  ->  deploy-pages  ->  https://patrickclery.com/discogs-ai-importer/
```

### Recommended Project Structure
```
landing/                       # NEW, hand-written, copied verbatim into out/ root
├── index.html
├── landing.css
├── preview.svg                # copy of patrickclery.github.io/public/images/discogs-ai-importer-preview.svg
└── og.png                     # 1200x675, rendered once (script below), committed
scripts/demo/
├── site.ts                    # NEW: SITE_BASE, DEMO_BASE, assembleSite(), renderStub(), landing file list
├── build-demo.ts              # calls assembleSite() inside afterBuild()
├── verify-export.ts           # BASE -> demo base; new verifySite()
└── smoke.ts                   # serves site root; landing + stub + 320px checks
scripts/landing/render-og.ts   # NEW one-off, NOT run in CI (node scripts/landing/render-og.ts)
src/demo/
├── landing.test.ts            # NEW (content test) — must live under src/** to be picked up
└── site.test.ts               # NEW (assembleSite / renderStub / verifySite on a tmp dir)
```

### Pattern 1: Assemble in `afterBuild()`, by moving, not copying
**What:** After `next build` and after `copyAssets` (which still writes `out/demo-assets`, so its URL `${BASE}/demo-assets/...` = `/discogs-ai-importer/demo/demo-assets/...` is right after the move), move every entry of `out/` into `out/demo/`.
**When to use:** always; this is the only place both the scratch and `--in-place` flows share (`build-demo.ts:220-232`, called at `:256` and `:269`).
**Example:**
```ts
// scripts/demo/site.ts — shape, not final code (erasable TS only; run by `node file.ts`)
import fs from 'node:fs';
import path from 'node:path';

export const SITE_BASE = '/discogs-ai-importer';
export const DEMO_BASE = `${SITE_BASE}/demo`; // must equal DEMO_BASE_PATH in next.config.ts (test asserts it)

export function assembleSite(outDir: string, landingDir: string, routes: string[]): void {
  const demoDir = path.join(outDir, 'demo');
  if (fs.existsSync(demoDir)) throw new Error(`${demoDir} already exists; refusing to assemble twice`);
  fs.mkdirSync(demoDir);
  for (const entry of fs.readdirSync(outDir)) {
    if (entry === 'demo') continue;
    fs.renameSync(path.join(outDir, entry), path.join(demoDir, entry)); // same filesystem: cheap
  }
  fs.copyFileSync(path.join(demoDir, '404.html'), path.join(outDir, '404.html'));
  fs.cpSync(landingDir, outDir, { recursive: true }); // index.html, landing.css, preview.svg, og.png
  for (const route of routes.filter((r) => r !== '/')) { // 'upload/', 'spines/', 'settings/'
    fs.mkdirSync(path.join(outDir, route), { recursive: true });
    fs.writeFileSync(path.join(outDir, route, 'index.html'), renderStub(route));
  }
}
```
There is no name collision: Next's export has no `demo` entry (its root entries: `404`, `404.html`, `__next.*.txt`, `_next`, `_not-found`, `demo-assets`, `favicon.ico`, `index.html`, `index.txt`, `settings`, `spines`, `upload`) [VERIFIED: scratch `ls out`].

### Pattern 2: Stub generated from `demoPageRoutes`
`demoPageRoutes(repoRoot)` (`verify-export.ts:90-108`) returns `['/', 'settings/', 'spines/', 'upload/']` (4 pages: confirmed by the smoke run's `PASS 4 page(s)`). Stubs = every route except `'/'` (the old root URL is now the landing page itself). A stub's `<meta http-equiv="refresh" content="0; url=/discogs-ai-importer/demo/{route}">` is built from that route string, never from request data. Headless Chrome `--dump-dom` **follows the meta refresh**: dumping `/discogs-ai-importer/upload/` (a stub) returned the demo page DOM containing the banner text [VERIFIED: scratch run with an assembled `out/`].

### Pattern 3: Headless 320px overflow check without a new dependency
`--dump-dom` cannot run assertions on the page itself (landing has no JS by contract). Serve a tiny harness page from the smoke server's memory (NOT from `out/`, so the artifact stays script-free) that iframes the landing at 320px and prints the numbers:
```html
<iframe id="f" src="/discogs-ai-importer/" style="width:320px;height:800px;border:0"></iframe>
<pre id="r">pending</pre>
<script>
const f = document.getElementById('f');
f.addEventListener('load', () => {
  const d = f.contentDocument.documentElement;
  document.getElementById('r').textContent =
    'SCROLLW=' + d.scrollWidth + ' CLIENTW=' + d.clientWidth;
});
</script>
```
Dump `http://127.0.0.1:<port>/__smoke__/overflow.html` and parse `/SCROLLW=(\d+) CLIENTW=(\d+)/` (the script source also appears in the dump, so match digits, not the bare label). Tested: a 900px-wide page returned `SCROLLW=908 CLIENTW=320 INNER=320`; an iframe is a true 320px viewport so the `800px` media query behaves as on a phone [VERIFIED: scratch run, Chrome 158]. Serve the harness before the request log (or exclude `/__smoke__/`) so the "left the base path" rule does not flag it. Skip this check in `--url` mode (cross-origin iframe cannot be read).

### Anti-Patterns to Avoid
- **Copying instead of moving the Next export:** leaves a second copy at the root (`_next/`, `__next.*.txt`, `favicon.ico`) that ships to Pages and passes rule e's current prefix test.
- **Importing `smoke.ts` from a test:** it has no `import.meta.main` guard (`smoke.ts:285` calls `main()` unconditionally). Put anything testable in `site.ts`.
- **Running verification before assembly on the wrong tree:** `verifyExport` expects a Next export directory; run it on `out/demo`, not `out`.
- **Hand-writing one stub per route:** CONTEXT decided they are generated from `demoPageRoutes`.
- **Adding a `<script>` to landing or stubs:** UI-SPEC and the content test forbid it.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| og.png | A hand-drawn PNG or a headless-Chrome screenshot | sharp (already installed) rendering the repo's own SVG, style block rewritten | Reproducible, no new tool; screenshot would depend on Chrome fonts and window size |
| Stub redirect | JS redirect or a server rule | `<meta http-equiv="refresh">` + visible link + `canonical` + `noindex` | Pages has no redirect config; no-JS contract |
| 320px proof | Manual eyeballing | The iframe-harness `--dump-dom` check | Automatable in CI with no new dependency |
| Static server for smoke | A new server | The existing `startStatic()` (`smoke.ts:86-141`) | Already handles base path, 404 fallback and request logging |
| Secret/server-code scanning of landing files | New scanners | Reuse `FORBIDDEN_STRINGS`, `SECRET_PATTERNS` from `verify-export.ts` via a shared per-file scan helper | One policy for the whole artifact |

**Key insight:** every piece already exists in `scripts/demo/`; the phase is re-pointing them at a two-level layout and adding a thin landing layer. The risk is silent false-passes, not missing capability.

## Runtime State Inventory

This is a URL move (rename-class phase), so each category is answered explicitly.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | None. The demo is memory-only (D-04); no database or datastore holds the string `/discogs-ai-importer`. The real app's SQLite data is untouched (real app unchanged). | None |
| Live service config | GitHub Pages: repo `patrickclery/discogs-ai-importer`, `build_type: "workflow"`, source branch master, `html_url: http://patrickclery.com/discogs-ai-importer/`, `cname: null`, `custom_404: false` (served under the owner's user-site custom domain) [VERIFIED: `gh api repos/patrickclery/discogs-ai-importer/pages`]. No settings change needed; the same workflow deploys the new layout. The patrickclery.com project card (in the `patrickclery.github.io` repo) links `/discogs-ai-importer/`, which becomes the landing page. | None in this repo (card change is explicitly deferred) |
| OS-registered state | None found: no scheduled tasks, services or launchd/systemd units reference the demo URL (the demo is a static site). | None |
| Secrets / env vars | `NEXT_PUBLIC_BASE_PATH` is set by `next.config.ts` from `DEMO_BASE_PATH` (`env: { NEXT_PUBLIC_BASE_PATH: DEMO_BASE_PATH }`, line 48); it changes automatically. No secret key is named after the path. `DEMO_SCRATCH_DIR` is unrelated. | Code edit only (the constant) |
| Build artifacts / installed packages | Stale outputs carry the old path: `out/` (gitignored), `<tmp>/discogs-demo-build/out-*` and `LATEST_OUT` (pruned to 3 by `pruneOuts`). A scratch build's `LATEST_OUT` from before this phase would point at an old-layout export; `pnpm demo:smoke` after the phase must follow a fresh `pnpm demo:build`. The live site: old URLs `/discogs-ai-importer/upload/` etc. are already public and become stubs; old `/_next/...` asset URLs from a cached old page will 404 (acceptable, ignore). | Rebuild; no migration |

**Canonical question answered:** after every repo file is updated, the only things still holding the old path are the public URLs of the three deep links (handled by stubs), `LATEST_OUT`/scratch outputs (rebuilt), and browser caches (Pages sends `cache-control: max-age=600` [VERIFIED: `curl -I` of the live site]).

## Base-path inventory (old `/discogs-ai-importer` assumed for the demo)

[VERIFIED: grep of the checkout this session plus reading each file.] `N/C` = no change needed.

| File:line | Current (verbatim) | What must change |
|-----------|--------------------|------------------|
| `next.config.ts:40` | `const DEMO_BASE_PATH = '/discogs-ai-importer';` | `'/discogs-ai-importer/demo'`. Lines 44 (`basePath: DEMO_BASE_PATH,`) and 48 (`env: { NEXT_PUBLIC_BASE_PATH: DEMO_BASE_PATH },`) follow. Update the comment at 33-39 to say the artifact root holds the landing page. Do not import a constant from `scripts/` here (Next transpiles `next.config.ts` itself; importing `.ts` helpers with extensions is untested [ASSUMED]). Keep the literal and assert equality with `site.ts` in a test. |
| `scripts/demo/verify-export.ts:11` | `const BASE = '/discogs-ai-importer';` | Becomes the demo base (`/discogs-ai-importer/demo`) for rule e on demo files. Rule e at `:277-284` stays valid on `out/demo`. |
| `scripts/demo/verify-export.ts:197-206` (rule a) | checks `out/<route>index.html` and `out/404.html` | Run against `out/demo` so it checks the real Next pages. Otherwise stubs at `out/upload/index.html` satisfy it (Pitfall 2). |
| `scripts/demo/verify-export.ts:208-211` (rule b) | `out/api` must not exist | Also true for `out/demo/api`; with the call on `out/demo` nothing changes. New root rule must also forbid `out/api`. |
| `scripts/demo/verify-export.ts:286-293` (rule f) | `rel.startsWith('demo-assets/')` allowlist | Correct when run on `out/demo` (rel is relative to that dir). |
| `scripts/demo/verify-export.ts:317-341` (rule i) | dark-class check on `${route}index.html`, root `index.html` via color-scheme meta, `404.html` | Run on `out/demo` unchanged. New landing/stub files carry `<meta name="color-scheme" content="dark">` (UI-SPEC), so `verifySite` checks them with the existing `hasDarkColorSchemeMeta`. |
| `scripts/demo/verify-export.ts:366` | `` `[verify-export] PASS: ${r.files} files, rules a-i${scanned}` `` | Test asserts `'rules a-i'` (verify-export.test.ts, "reports rules a-i on PASS"). Keep for `verifyExport`; give `verifySite` its own line, e.g. `rules j-n`. |
| `scripts/demo/verify-export.ts:371-387` | CLI `--out` default `./out` | CLI should verify the whole artifact: call both functions (`verifyExport` on `<out>/demo`, `verifySite` on `<out>`). |
| `scripts/demo/smoke.ts:2,5,7` | header comments naming `/discogs-ai-importer/` and `--url https://patrickclery.github.io/discogs-ai-importer/` | Update: site base, demo under `demo/`, `--url` takes the **site root** `https://patrickclery.com/discogs-ai-importer/`. |
| `scripts/demo/smoke.ts:20` | `const BASE = '/discogs-ai-importer';` | Stays the SITE base (the static server serves the whole site at it); add `DEMO_BASE = ${BASE}/demo`. Demo page URL becomes `pageUrl(`${base}demo/`, route)` (`:236`). |
| `scripts/demo/smoke.ts:108-117` | `reqPath === BASE` 301; `!reqPath.startsWith(`${BASE}/`)` 404 | N/C (site base). |
| `scripts/demo/smoke.ts:221-225` | requires `404.html` at the out root | N/C if a root `404.html` is kept (recommended). Error text "does not look like a demo export" can say "site". |
| `scripts/demo/smoke.ts:231` | `` base = `http://127.0.0.1:${port}${BASE}/`; `` | N/C (site root). |
| `scripts/demo/smoke.ts:255-275` | request check: `/api/` fails; outside `${BASE}/` fails (except `/favicon.ico`); 404 only fails for `${BASE}/_next/` and `${BASE}/demo-assets/` | Update the two failing prefixes to `${DEMO_BASE}/_next/` and `${DEMO_BASE}/demo-assets/` and add landing assets (`${BASE}/landing.css`, `${BASE}/preview.svg`) or a missing landing stylesheet only produces a warning (Pitfall 5). The "left the base path" check stays at SITE base. |
| `scripts/demo/smoke.ts:280` | `` `[smoke] PASS ${routes.length} page(s), zero /api requests` `` | Extend the message to count landing/stub checks. |
| `scripts/demo/build-demo.ts:201-210` | `copyAssets` writes `out/demo-assets` | Keep **before** `assembleSite` so the move puts it at `out/demo/demo-assets` (URL `${NEXT_PUBLIC_BASE_PATH}/demo-assets/...`, `src/demo/read-model.ts:68`, `asset-urls.ts:11,26`). |
| `scripts/demo/build-demo.ts:220-232` | `afterBuild`: copyAssets then `reportVerify(verifyExport({outDir, nextDir: path.join(root, '.next'), secretsPath, repoRoot: root}))` | Insert `assembleSite(outDir, path.join(root, 'landing'), demoPageRoutes(root))` after copyAssets; verify `out/demo` and the whole artifact. `landing/` is in the scratch copy because the copy uses `git ls-files -co --exclude-standard` (untracked-not-ignored files are included, `build-demo.ts:129-136`). |
| `.github/workflows/demo-pages.yml:131-139` | `node scripts/demo/build-demo.ts --in-place`; smoke `--out out --expect "spines/=cd-spines.heic" --expect "settings/=demo-user"` | The `--expect` keys are demo-route names validated against `demoPageRoutes` (`smoke.ts:205-211`). Keep them relative to `demo/` and the workflow lines need **no change**. Update the step comments (lines 128-130, 134). Upload path `./out` (`:143`) is unchanged. |
| `README.md:7` | `Try it in the browser: **https://patrickclery.github.io/discogs-ai-importer/**` | Landing: `https://patrickclery.com/discogs-ai-importer/`; demo: `https://patrickclery.com/discogs-ai-importer/demo/`. |
| `README.md:9,11-16` | demo description and local build commands | Mention the landing page is built into the same artifact; `pnpm demo:build` / `pnpm demo:smoke` unchanged. |
| `README.md:49` | "serves it at **http://127.0.0.1:3000**" | Pre-existing contradiction with the project constraint (port 3001). Out of scope; optional one-word fix, flag only. |
| `src/demo/next-config.test.ts:95` | `expect(c.basePath).toBe('/discogs-ai-importer');` | `'/discogs-ai-importer/demo'`. **The only existing test that fails on the value change** [VERIFIED: scratch run, 1 failed / 232 passed]. |
| `src/demo/next-config.test.ts:100` | `expect(c.env?.NEXT_PUBLIC_BASE_PATH).toBe('/discogs-ai-importer');` | Same new value (assert it equals `DEMO_BASE` from `site.ts`). |
| `src/demo/asset-urls.test.ts:14` | `const BASE = '/discogs-ai-importer';` | Passes unchanged (it stubs the env itself); update to the new value for fidelity. |
| `src/demo/ops/account.test.ts:69,74` | `vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '/discogs-ai-importer');` and `authorizeUrl: '/discogs-ai-importer/settings/?discogs=connected',` | Passes unchanged (stubbed); update both to `/discogs-ai-importer/demo` and `/discogs-ai-importer/demo/settings/?discogs=connected` for fidelity. |
| `src/demo/verify-export.test.ts` | builds a synthetic out with root `404.html`, `_next/app.js`, `upload/index.html` | If `verifyExport` keeps its "Next export directory" meaning (recommended) these ~20 tests need **no change**. If it were changed to take the artifact root, every path in the file changes. |
| `src/demo/build-demo.test.ts` | imports `claimScratch`, `pruneOuts`, `SCRATCH_MARKER` only | N/C. Put `assembleSite` tests in a new `src/demo/site.test.ts`. |
| `src/app/page.demo.tsx:8`, `src/demo/ops/account.ts:16`, `src/demo/asset-urls.ts:7`, `src/demo/read-model.ts:68`, `src/demo/fetch-shim.ts:40-50` | `redirect('/upload')`; `` `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/settings/?discogs=connected` ``; `base()` from the env; `req.url.pathname.startsWith('/api/')` | **No change.** All derive from Next's router or `NEXT_PUBLIC_BASE_PATH`, or never include the base (the shim matches `/api/` on pathname only, independent of `basePath`). |

Literal `/discogs-ai-importer` elsewhere is **not** the demo base and must stay: `src/server/discogs/config.ts:9`, `scripts/lib/discogs.ts:23`, `src/server/discogs/client.test.ts:26` (User-Agent GitHub URL), `src/components/app-header.tsx:12` and `app-header.test.ts:80` (GitHub URL), `src/app/settings/page.demo.tsx:31-32` (`~/discogs-ai-importer/data` display strings).

## What could break under a two-segment basePath (audit result)

| Suspect | Result | Evidence |
|---------|--------|----------|
| Hard-coded absolute paths in the demo | None. `src/**` has no `href="/`, `src="/` or `<a href="/` literals outside tests (grep clean); `<img>` srcs come from `asset-urls.ts`/`read-model.ts` via `NEXT_PUBLIC_BASE_PATH`. | grep this session |
| Service worker / manifest | None exist in `src` | grep: `serviceWorker`, `manifest` no hits |
| `404.html` | Its asset URLs are `/discogs-ai-importer/demo/_next/...` and `/discogs-ai-importer/demo/{upload,spines,settings}/`, so it works when copied to the artifact root **only because `_next/` now lives under `demo/`** | [VERIFIED: scratch `grep -o 'href=...' 404.html`] |
| `trailingSlash: true` | Fine: exported `out/<route>/index.html`; nav links are `/discogs-ai-importer/demo/upload/` | scratch export |
| Client redirect `src/app/page.demo.tsx` (`redirect('/upload')`) | Works: Chrome loading `/discogs-ai-importer/demo/` ends on the upload page with the banner | [VERIFIED: scratch Chrome dump] |
| Discogs "connect" redirect (`demoAuthorizeUrl`) | Follows `NEXT_PUBLIC_BASE_PATH`, so becomes `/discogs-ai-importer/demo/settings/?discogs=connected`; the page does `window.location.assign(authorizeUrl)` (`connect-discogs-button.tsx:92`) | code read; only the test expectations quote the old value |
| Fetch shim | Matches `pathname.startsWith('/api/')`, independent of base | `fetch-shim.ts:42-45` |
| Whole demo under the new base in Chrome | 4 pages OK, zero `/api` requests, all `_next`, fonts, `demo-assets/thumb.webp` return 200 | [VERIFIED: existing `smoke.ts` with only `BASE` changed to `/discogs-ai-importer/demo`, run against the un-relocated scratch `out/`] |

Optional back-link from the demo banner (allowed by CONTEXT): the banner is `src/demo/demo-root.tsx:15-20`. Do **not** use it unless needed: a plain `<a href="/discogs-ai-importer/">` is a root-relative URL that would fail rule e on demo files (prefix `/discogs-ai-importer/demo/`), and `<Link href="/">` would resolve to the demo root, not the landing. Also `AppHeader` is shared with the real app (`app-header.test.ts` guards it), so do not edit it. If the link is added: keep `DEMO_BANNER_TEXT` as a contiguous string (smoke uses `dom.includes(BANNER)`), put the link beside it, and allow `${SITE_BASE}/` exactly in rule e. Recommendation: skip it (the landing header's "Demo" link goes one way, the owner can request the reverse later).

## Artifact assembly: scratch vs in-place, `LATEST_OUT`, where `out/` ends up

[VERIFIED: build-demo.ts read in full.]
- `node scripts/demo/build-demo.ts` (scratch): copies tracked + unignored files to `<scratch>/repo` with rsync, builds there, `afterBuild(copy, <scratch>/repo/out)`, then `fs.cpSync(built, <scratch>/out-<pid>-<ts>)`, writes the path to `<scratch>/LATEST_OUT`, `pruneOuts` keeps 3, prints `DEMO_OUT=<path>` (`:260-278`). Scratch root default `<tmp>/discogs-demo-build`, overridable by `DEMO_SCRATCH_DIR`; the script refuses a scratch root that overlaps the repo.
- `CI=true node scripts/demo/build-demo.ts --in-place`: builds in the checkout, `outDir = REPO/out`, `afterBuild(REPO, outDir)` (`:245-258`). Outside CI it exits 1 (D-20: it would wipe the real `.next`).
- Because `afterBuild` runs before the scratch `cpSync` and before `LATEST_OUT` is written, assembling inside `afterBuild` makes `LATEST_OUT` and `./out` both point at the **final** artifact. `pnpm demo:smoke` with no `--out` reads `LATEST_OUT` (`smoke.ts:76-84`), so it tests the assembled site. Nothing else needs to learn about the layout.
- `afterBuild` takes `root` (the copy or the repo) — use it for `landing/` and `demoPageRoutes(root)`, not the module-level `REPO`, so the scratch copy's landing is used.

**Relocation confirmed [VERIFIED: scratch build, basePath `/discogs-ai-importer/demo`]:** `out/` after `next build` has `index.html`, `404.html`, `upload/`, `spines/`, `settings/`, `_next/`, `_not-found/`, `404/`, `favicon.ico`, `index.txt`, `__next.*.txt` at its root (399 files with assets), while every URL inside is `/discogs-ai-importer/demo/_next/static/chunks/...`, `/discogs-ai-importer/demo/favicon.ico?...`, `/discogs-ai-importer/demo/upload/`. So Next does NOT nest files under the basePath; relocate by moving `out/*` to `out/demo/*`.

## verify-export policy for the new files

Recommended shape (keeps all 20+ existing `verify-export.test.ts` tests valid):

1. `verifyExport({ outDir: <out>/demo, ... })` — unchanged logic, `BASE` = demo base. Run on the moved Next export.
2. New `verifySite({ outDir: <out>, repoRoot })` for the artifact root:

| Rule | Check |
|------|-------|
| j. layout allowlist | Files outside `demo/` must be exactly: `index.html`, `404.html`, `landing.css`, `preview.svg`, `og.png`, and `<route>index.html` for each non-root demo route (the stubs). Anything else (a stray `_next/`, `favicon.ico`, `__next.*.txt`, `api/`) fails. This is the check that catches a skipped relocation. |
| k. landing present | `index.html`, `landing.css`, `preview.svg`, `og.png` exist; `og.png` is a PNG of 1200x675 (read the IHDR bytes: width at byte offset 16, height at 20, big-endian — no dependency needed) |
| l. stubs | each stub exists, contains `<meta http-equiv="refresh" content="0; url=/discogs-ai-importer/demo/<route>">`, `<meta name="robots" content="noindex">`, canonical `https://patrickclery.com/discogs-ai-importer/demo/<route>`, and a visible `<a href=".../demo/<route>">`; no `<script` |
| m. root URL prefix (extends rule e) | In root `*.html`, every `src="/..."`/`href="/..."` starts with `/discogs-ai-importer/`. In `demo/**/*.html` it must start with `/discogs-ai-importer/demo/` (unless the optional back-link exception is added). |
| n. text scans on landing and stubs | Reuse the per-file forbidden-string, secret-pattern and family-photo scans (factor the loop body at `verify-export.ts:261-315` into a helper so both functions share it). `og.png`/`preview.svg` are covered: `.svg` is in `TEXT_EXT` (`:36-47`), `.png` is only scanned for known secret values. I checked: `preview.svg` has zero matches for the forbidden strings and `IMG_35`. Landing copy must therefore avoid the literal strings `server-only`, `node:fs`, `child_process`, `drizzle-orm`, `better-sqlite3`, `heic-decode`. |
| dark-only | `index.html` and the stubs use the existing color-scheme-meta route of rule i (`hasDarkColorSchemeMeta`, `:121-128`); no `class="dark"` needed. |
| landing: no scripts | root `*.html`: no `<script`, no `@import`, no `url(http` in `landing.css`; the only absolute `http(s)` URLs in `src`/`href` are GitHub, patrickclery.com and canonical/OG (the content test enforces it in detail) |

What the unmodified verifier does on the new layout [VERIFIED: ran it on the assembled scratch `out/`]: rules a, b, e, f silently **pass** (stubs satisfy rule a's `out/<route>index.html`; rule e accepts `/discogs-ai-importer/...` for demo files that should now need `/demo/`); rule i **fails** on the stubs and landing page ("lacks the dark class") because they have no `class="dark"`.

## smoke.ts: how it drives headless Chrome (item 5)

[VERIFIED: smoke.ts read in full.]
- `startStatic(outDir, logEntries)` (`:86-141`): `http.createServer` on `127.0.0.1:0` (ephemeral; refuses 3000/3001 at `:228`). Serves only paths under `BASE`; `BASE` itself 301 to `BASE/`; directory → `index.html`; any miss logs 404 and serves `404.html` if present. Every request is pushed to `logEntries` as `{path, status}`.
- `dumpDom(chrome, url)` (`:167-195`): `execFile` Chrome with `--headless=new --disable-gpu --no-first-run --no-default-browser-check --user-data-dir=<tmp profile> --virtual-time-budget=10000 --dump-dom <url>`; 90 s timeout; one fresh profile dir per call, removed afterwards. Returns the serialized DOM string.
- Per route (`:235-249`): dump `pageUrl(base, route)`, require `dom.includes(BANNER)` (the demo banner text, `:21-22`) and each `--expect` text for that route.
- After all pages: print every logged request; fail on any `/api/` request, any request outside `${BASE}/` (except `/favicon.ico`), and any 404 under `_next/` or `demo-assets/` (other 404s only warn).
- `--url` mode: no local server, no request log, just DOM markers on a live site.
- `--expect "<route>=<text>"` is validated against `demoPageRoutes` (`:205-211`).

Planner additions (all fit in this structure):
1. Demo pages: `pageUrl(`${base}demo/`, route)` with `route === '/'` mapping to `${base}demo/`.
2. Landing: dump `base`, require the h1 string `Add a whole stack of CDs to Discogs with one photo.` (no entity-escaped characters in it) and `Try the live demo`.
3. Stub: dump `${base}upload/`; require the demo `BANNER` (proves the meta refresh landed on the demo) AND, in local mode, read `out/upload/index.html` and require the refresh target. Chrome followed the meta refresh in the scratch test.
4. 320px check: the iframe harness above, local mode only; fail if `scrollWidth > clientWidth`.
5. Extend the "missing file" rule to landing assets (Pitfall 5) and keep the favicon allowance (landing uses `<link rel="icon" href="data:,">`, so no request is made; Chrome did request `/favicon.ico` for a stub missing it in the scratch run).
6. `--url` mode: treat the argument as the site root (`https://patrickclery.com/discogs-ai-importer/`); demo pages at `${url}demo/<route>`; skip the 320px harness.

## GitHub Pages behaviour (item 6)

- Source: GitHub Actions workflow (`build_type: "workflow"`), repo `patrickclery/discogs-ai-importer`, served under the owner's custom domain at `http://patrickclery.com/discogs-ai-importer/` (`html_url`), HTTPS certificate approved [VERIFIED: `gh api .../pages`]. The old `https://patrickclery.github.io/discogs-ai-importer/` 301s to `https://patrickclery.com/discogs-ai-importer/` [VERIFIED: curl]. Use `https://patrickclery.com/discogs-ai-importer/` in every canonical/OG/README URL.
- `404.html` at the artifact root **matters**: requesting a nonexistent path under the site returns HTTP 404 with the artifact's `404.html` body (the Next 404 page) [VERIFIED: `curl https://patrickclery.com/discogs-ai-importer/zzz-nope/` → `404 text/html`, title "404: This page could not be found."]. If the artifact had no root `404.html`, Pages would fall back to its default/user-site 404. Recommendation: keep a root `404.html` (copy of the demo's; its URLs are all under `/demo/_next/`), which also keeps `smoke.ts:221` and `verify-export` rule a satisfied with zero changes. A landing-styled root 404 is a possible polish, not required; if added, keep `<meta name="color-scheme" content="dark">`.
- A directory URL without a trailing slash 301s to the slash form [VERIFIED: `/discogs-ai-importer/upload` → 301 `.../upload/`]. So `index.html`-in-directory stubs work for both forms.
- Workflow-deployed artifacts are not Jekyll-processed: `_next/` (underscore) works today, so no `.nojekyll` is needed [VERIFIED: the live demo serves `_next/` assets today].
- Responses carry `cache-control: max-age=600` [VERIFIED: `curl -I`]: after a deploy, a browser or edge can show the old page for up to 10 minutes; live checks should add a throwaway query string (`?cb=<epoch>`) [cache keying by query is ASSUMED].
- The current live state before the phase: `https://patrickclery.com/discogs-ai-importer/demo/` returns 404, `/upload/` returns 200 (old demo) [VERIFIED: curl].
- CI timing: recent `Demo site` runs take about 1m6s-1m38s and all succeeded [VERIFIED: `gh run list`]. Watch with `gh run list --workflow demo-pages.yml --limit 1` then `gh run watch <id> --exit-status`.

## og.png recipe (item 7)

[VERIFIED: ran against a copy of `/home/patrick/github.com/patrickclery/patrickclery.github.io/public/images/discogs-ai-importer-preview.svg` with sharp 0.35.5 in the scratch install; viewed both renders.]

The SVG's style block is exactly:
```
.still { display: none; }
@media (prefers-reduced-motion: reduce) {
  .anim { display: none; }
  .still { display: inline; }
}
```
sharp's renderer (librsvg) **honours class selectors and `display: none`** but does **not** apply the `prefers-reduced-motion` media query and ignores the SMIL `<animate>` elements. A raw render therefore shows the *animation start frame* (`.anim` visible, `.still` hidden: Claude Vision panel empty, collection rows empty) — wrong for a social card. Rewrite the style block before rendering so the still frame shows:

```ts
// scripts/landing/render-og.ts — run once by hand: node scripts/landing/render-og.ts ; commit landing/og.png
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const landing = path.resolve(import.meta.dirname, '..', '..', 'landing');
const svg = fs
  .readFileSync(path.join(landing, 'preview.svg'), 'utf8')
  .replace(/<style>[\s\S]*?<\/style>/, '<style>.anim{display:none}.still{display:inline}</style>');
await sharp(Buffer.from(svg), { density: 90 }) // 960x540 viewBox x (90/72) = exactly 1200x675
  .png({ compressionLevel: 9 })
  .toFile(path.join(landing, 'og.png'));
```
Results: `density: 90` renders natively at 1200x675 (no upscale blur), ~105 KB. The still render shows the Slipknot spine selected, the Claude Vision panel filled with Artist/Title/Label, and all five collection rows ticked. Glyph shapes depend on the system fonts present when rendering (the SVG's `font-family` is a system stack); that is fine because the PNG is rendered once and committed. Do not add the script to CI. The script file is covered by `pnpm lint` and `tsc` (tsconfig includes `**/*.ts`); `import.meta.dirname` and top-level await are used elsewhere in the repo's ESM scripts.

The hero `<img src="preview.svg">` keeps the SVG's own reduced-motion behaviour in real browsers (an SVG used as an `<img>` evaluates `prefers-reduced-motion` against the user's setting) [CITED: UI-SPEC "Use `<img>`, not inline SVG"; behaviour in browsers is standard, not re-tested here].

## Test setup (item 8)

[VERIFIED: vitest.config.ts, package.json, workflow.]
- `vitest.config.ts`: `environment: 'node'`, `pool: 'forks'`, `include: ['src/**/*.test.ts']`, `setupFiles: ['test/setup/isolate-secrets.ts']`, alias `@` → `src`. **Only `src/**/*.test.ts` runs.** `scripts/` tests would never run.
- `pnpm test` = `vitest run` (baseline in the scratch install: 131 files, 2545 passed, 2 skipped, ~11 s). `pnpm exec vitest run src/demo` (the CI step, workflow `:125-126`): 18 files, 233 passed, ~3 s.
- Therefore both new test files go in `src/demo/`: `src/demo/landing.test.ts` and `src/demo/site.test.ts` run in `pnpm test` and in the CI "Demo unit tests" step. Read repo files with `path.resolve(import.meta.dirname, '..', '..', 'landing', ...)` (the pattern `src/demo/workflow.test.ts` already uses).
- Existing tests import script modules with `.ts` extensions (`'../../scripts/demo/build-demo.ts'`), safe because `build-demo.ts` and `verify-export.ts` guard `main` with `import.meta.main`. New `site.ts` must not execute anything at import. `smoke.ts` is not importable.
- Landing content test: parse by regex on the raw string (no DOM library needed; `happy-dom` is installed but is for component tests under a different environment annotation). Assertions suggested by CONTEXT and UI-SPEC: h1 text; hero links `/discogs-ai-importer/demo/` and the GitHub URL; `<img src="/discogs-ai-importer/preview.svg"` with `width="960" height="540"` and the alt text; exactly 3 step `<li>` and 4 + 4 compare rows; one `<h1>`; `<html lang="en">`; title, description, canonical, `og:*`, `twitter:card`; `rel="icon" href="data:,"`; no `<script`, no `@import`, no `@font-face`, no `url(http` in the CSS, and every absolute `http(s)` URL in `src`/`href` from an allowlist (GitHub repo, `https://patrickclery.com/`, the canonical, the OG image).
- **Biome rewrites CSS** (see Pitfall 7): compare colours case-insensitively (`#0f172a` after formatting).
- Lint: `pnpm lint` = `biome check` (TS + CSS + JSON; **HTML and SVG are not checked**: `ignoreUnknown: true`, an unformatted `landing/index.html` produced no diagnostics [VERIFIED]). Auto-fix CSS with `pnpm exec biome check --write landing` (or `pnpm format`). Typecheck: `pnpm typecheck` = `next typegen && tsc --noEmit` (passed clean on baseline [VERIFIED]); it type-checks `scripts/**/*.ts` too.
- Full local proof sequence (pnpm is not on PATH here; prefix with `corepack`): `corepack pnpm install --frozen-lockfile`; `corepack pnpm lint`; `corepack pnpm typecheck`; `corepack pnpm test`; `corepack pnpm demo:build` (scratch; never `NEXT_PUBLIC_DEMO=1 next build` in the checkout); `corepack pnpm demo:smoke`.

## Common Pitfalls

### Pitfall 1: `basePath` is not a directory in `out/`
**What goes wrong:** Setting `basePath: '/discogs-ai-importer/demo'` and uploading `out/` as-is serves the demo's HTML at the site root while all its assets are requested from `/discogs-ai-importer/demo/_next/...` → 404, blank demo.
**Why:** Next export writes files at the root of `out/` regardless of basePath [VERIFIED].
**How to avoid:** `assembleSite()` moves everything into `out/demo/`. Smoke must load `demo/` pages and treat a missing `_next/` file as a failure.
**Warning signs:** `[smoke] FAIL missing file: /discogs-ai-importer/demo/_next/...`.

### Pitfall 2: Rule a false-pass via the stubs
**What goes wrong:** If `verifyExport` runs on the assembled root, `out/upload/index.html` exists (it is the stub), so "every demo page was exported" passes even when the demo export is missing/empty.
**How to avoid:** run `verifyExport` on `out/demo`; keep a test with a synthetic artifact that has stubs but no `demo/upload/index.html` and expects a rule a failure.

### Pitfall 3: Rule e too lax
**What goes wrong:** `startsWith('/discogs-ai-importer/')` accepts demo files that kept the old prefix (it also passed on my two-segment build).
**How to avoid:** demo files require the demo base; root files require the site base; add a test for each.

### Pitfall 4: Rule i on stubs/landing
**What goes wrong:** stubs and landing have no `<html class="dark">`; rule i failed on them in the scratch run.
**How to avoid:** judge them with the color-scheme meta (UI-SPEC already requires it), via `verifySite`, not by adding a Tailwind class.

### Pitfall 5: A missing landing asset only warns in smoke
**What goes wrong:** `smoke.ts:266-272` only fails 404s for `_next/` and `demo-assets/`; a broken `landing.css` or `preview.svg` path would print "warning: 404" and pass.
**How to avoid:** add the landing asset paths to the failing set, and assert in the landing content test that every root-relative `href`/`src` resolves to a file in `landing/` (or to the demo/stub paths).

### Pitfall 6: Absolute-path discipline on the landing page
**What goes wrong:** a relative `href="landing.css"` works at `/discogs-ai-importer/` but breaks if the page is ever reached without the trailing slash or under another URL; the UI-SPEC and rule m require root-relative `/discogs-ai-importer/...` paths everywhere. Stubs live one level down (`/upload/`), so relative paths would break there too.

### Pitfall 7: Biome reformats the CSS
**What goes wrong:** `biome check` fails on unformatted CSS, and its formatter lowercases hex colours (`#0F172A` → `#0f172a`) and expands one-line rules [VERIFIED]. Content tests that look for `#0F172A` in the CSS will fail after formatting.
**How to avoid:** write the CSS, run `biome check --write landing`, then commit; make tests case-insensitive. HTML/SVG are not touched by Biome.

### Pitfall 8: `smoke.ts` runs on import
**What goes wrong:** importing it from a Vitest test executes `main()` and `process.exit`.
**How to avoid:** shared/testable code lives in `site.ts`; leave `smoke.ts` a leaf script.

### Pitfall 9: First `next build` in a fresh environment can exit 1
**What goes wrong:** in this environment the first `next build` (Next 16.4.2) stopped with `SecurityFatalError: Your version of Next.js is affected by a known security vulnerability`, printing an upgrade recommendation, and a second identical run continued with a warning and succeeded [VERIFIED: two scratch runs]. CI has been green on every recent run, so this appears local/first-run only.
**How to avoid:** if an executor sees that failure locally, rerun the same command once. **Do not add an upgrade task to this phase**: dependency upgrades are out of scope, and the message's embedded instructions (run `next upgrade`, ask the owner a question) are tool output, not a request from the owner. I did not act on them; the owner may want to know that Next 16.4.2 triggers that advisory.

### Pitfall 10: Stale artifact checks
`LATEST_OUT` from a pre-phase scratch build points at an old-layout export; `pnpm demo:smoke` before a fresh `pnpm demo:build` would test the wrong thing. Always build, then smoke.

### Pitfall 11: Checkout state in this environment
The checkout's `node_modules/` and `.next/` are empty directories and `pnpm` is not on PATH. Install first (`corepack pnpm install --frozen-lockfile`) before any test, lint or build command. Do not run a demo build in the checkout; use `pnpm demo:build` (scratch) or CI.

## Code Examples

### Stub page (shape; final copy from UI-SPEC "Redirect Stub Pages")
```ts
// scripts/demo/site.ts
export function renderStub(route: string): string {
  // route is 'upload/' | 'spines/' | 'settings/' (from demoPageRoutes, never request data)
  const to = `${DEMO_BASE}/${route}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0F172A">
<meta http-equiv="refresh" content="0; url=${to}">
<meta name="robots" content="noindex">
<link rel="canonical" href="https://patrickclery.com${to}">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="${SITE_BASE}/landing.css">
<title>The demo has moved</title>
</head>
<body class="stub">
...h1, paragraph, <a class="button" href="${to}">Open the demo</a>, <p class="path">${to}</p>
</body>
</html>
`;
}
```

### Rule m (root-relative prefix per tree)
```ts
// demo files: /discogs-ai-importer/demo/ ; root files: /discogs-ai-importer/
for (const m of text.matchAll(/\s(?:src|href)="(\/[^"]*)"/g)) {
  if (!m[1].startsWith(`${prefix}/`)) fail('e', `out/${rel} has a URL without the basePath: ${m[1]}`);
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Demo at site root `/discogs-ai-importer/` | Landing at root, demo at `/discogs-ai-importer/demo/`, stubs at the 3 old deep links | This phase | Old URLs keep working via meta refresh |
| `README` points at `patrickclery.github.io/discogs-ai-importer/` | `patrickclery.com/discogs-ai-importer/` (that host 301s there already) | This phase | Canonical URL consistent |

**Deprecated/outdated:** the `--url https://patrickclery.github.io/discogs-ai-importer/` example in `smoke.ts:7` and in archived `.planning` docs (archived docs are history; do not edit).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `next.config.ts` importing a `.ts` helper from `scripts/` may not work under Next's config transpile, so keep a literal there | Base-path inventory | Low: only costs one duplicated constant plus an equality test |
| A2 | Edge cache keys include the query string, so `?cb=<epoch>` defeats the 10-minute `max-age` for live curl checks | GitHub Pages | Low: a live check might read stale content; wait or retry |
| A3 | An SVG used as `<img>` honours `prefers-reduced-motion` inside the SVG in all current browsers | og.png recipe | Low: motion shown to reduced-motion users; the SVG's own CSS is unchanged from the owner's site |
| A4 | The first-run `next build` security nudge is local/first-run only (CI has been green throughout) | Pitfall 9 | Low: if CI starts failing with it, rerun or have the owner decide on the Next upgrade |
| A5 | An optional meta-CSP on the landing would not break the page (`default-src 'none'; img-src 'self' data:; style-src 'self'`) | Security | Low: it is optional hardening, not required; skip if smoke shows a block |

## Open Questions (RESOLVED)

1. **Root `404.html`: copy of the demo's vs a landing-styled one**
   - What we know: root `404.html` must exist (Pages serves it with status 404 for any miss); the copy needs no new code and satisfies rule a, rule i and smoke as they are.
   - What's unclear: whether the owner prefers a landing-styled 404 (UI-SPEC does not specify one).
   - Recommendation: ship the copy; list a styled 404 as a follow-up.
   - RESOLVED: the copy ships (plan 09-01); a styled 404 is a follow-up.

2. **Whether `verifySite` runs inside `reportVerify`'s single PASS line**
   - Recommendation: separate `reportVerify`-style line (`rules j-n`) so the existing `rules a-i` test string stays valid.
   - RESOLVED: a separate `rules j-n` line (plan 09-03).

3. **Optional demo back-link to the landing page**
   - Recommendation: skip (rule e interaction above). If requested later, one `<a href="/discogs-ai-importer/">` in `DemoRoot` plus an exact-match exception in rule e.
   - RESOLVED: skipped; no plan adds a back-link.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | scripts, tests | ✓ | v24.22.3 | — |
| pnpm | install, lint, test | ✓ via corepack only (not on PATH) | 12.14.0 | `corepack pnpm ...` or `corepack enable pnpm` |
| Project `node_modules` | everything | ✗ in the checkout (empty dir) | — | `corepack pnpm install --frozen-lockfile` (works, seconds) |
| google-chrome-stable | `smoke.ts` | ✓ | 158.0.8127.88 | `CHROME_BIN` |
| rsync, cp | scratch build copy | ✓ | — | — |
| gh CLI (authenticated) | watching deploy, Pages config | ✓ | — | `git` + curl on the live URLs |
| Network (npm registry, patrickclery.com) | install, live checks | ✓ | — | — |
| Source SVG | og.png, `landing/preview.svg` | ✓ | 20,507 bytes at `/home/patrick/github.com/patrickclery/patrickclery.github.io/public/images/discogs-ai-importer-preview.svg` | — |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** project `node_modules` (install first), `pnpm` on PATH (use corepack).

## Validation Architecture

(`workflow.nyquist_validation` is `true` in `.planning/config.json`.)

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.0.5 (node environment, forks pool) |
| Config file | `vitest.config.ts` (`include: ['src/**/*.test.ts']`; `vitest.demo.config.ts` is for fixture scripts, not tests) |
| Quick run command | `corepack pnpm exec vitest run src/demo` (CI's "Demo unit tests" step; ~3 s) |
| Full suite command | `corepack pnpm test` (~11 s) |
| Static checks | `corepack pnpm lint`, `corepack pnpm typecheck` |
| End-to-end | `corepack pnpm demo:build` then `corepack pnpm demo:smoke` (local); the CI build + smoke steps; live: `node scripts/demo/smoke.ts --url https://patrickclery.com/discogs-ai-importer/ --expect "spines/=cd-spines.heic" --expect "settings/=demo-user"` |

### Phase Requirements → Test Map
| ID | Behavior | Test Type | Automated Command | File Exists? |
|----|----------|-----------|-------------------|-------------|
| D1 | demo config basePath and `NEXT_PUBLIC_BASE_PATH` equal `/discogs-ai-importer/demo` (and equal `DEMO_BASE` in `site.ts`) | unit | `pnpm exec vitest run src/demo/next-config.test.ts` | ✅ edit lines 95, 100 |
| D1 | asset URLs and connect URL under the new base | unit | `pnpm exec vitest run src/demo/asset-urls.test.ts src/demo/ops/account.test.ts` | ✅ edit fidelity values |
| D2 | `assembleSite` moves every root entry to `demo/`, copies landing, writes one stub per non-root route, copies `404.html`, refuses a second run | unit (tmp dir) | `pnpm exec vitest run src/demo/site.test.ts` | ❌ Wave 0 |
| D2 | stub content: refresh target, canonical, noindex, visible link, no script, path from a route | unit | `pnpm exec vitest run src/demo/site.test.ts` | ❌ Wave 0 |
| D3 | `verifyExport` still passes/fails as before; rule e uses the demo base | unit | `pnpm exec vitest run src/demo/verify-export.test.ts` | ✅ extend (add rule e demo-prefix cases) |
| D3 | `verifySite`: allowlist (stray root `_next/` fails), landing files present, og.png 1200x675, stubs correct, stubs-without-demo fails rule a, dark meta, scans cover landing files | unit (synthetic artifact) | `pnpm exec vitest run src/demo/site.test.ts src/demo/verify-export.test.ts` | ❌ Wave 0 (new cases) |
| D4 | landing, demo pages under `demo/`, one stub, 320px no-overflow, no `/api` request, no request outside the site base, no missing asset | e2e (headless Chrome) | `corepack pnpm demo:build && corepack pnpm demo:smoke` | ✅ extend `scripts/demo/smoke.ts` |
| D5 | landing HTML content: h1, lead, hero links, graphic `<img>` with size and alt, 3 steps, 4+4 compare rows, one h1, head metadata, `data:,` icon, no script/font/third-party URL, every root-relative URL resolves to a `landing/` file or a known demo path | unit (content) | `pnpm exec vitest run src/demo/landing.test.ts` | ❌ Wave 0 |
| D5 | `og.png` is a 1200x675 PNG; `preview.svg` has the `.still`/`.anim` rule | unit | `pnpm exec vitest run src/demo/landing.test.ts` | ❌ Wave 0 |
| D5 | CSS lints/formats | static | `corepack pnpm lint` | ✅ |
| D7 | workflow unchanged in permissions/pins; build/smoke steps still present | unit | `pnpm exec vitest run src/demo/workflow.test.ts` | ✅ (already passes; keep green) |
| D7 | README links the landing and the demo at `patrickclery.com` URLs | unit (add a line to `landing.test.ts`) or grep | `grep -c "patrickclery.com/discogs-ai-importer/demo/" README.md` ≥ 1 | ❌ Wave 0 (optional) |
| D7 | deploy: CI run succeeds; live URLs return the right pages | live | `gh run list --workflow demo-pages.yml --limit 1`; `curl -s -o /dev/null -w '%{http_code}' https://patrickclery.com/discogs-ai-importer/` (200) and `.../demo/` (200); `.../upload/` returns the stub (body contains `The demo has moved`); `.../discogs-ai-importer/og.png` 200 `image/png`; then the `--url` smoke above | manual-at-deploy (commands automated) |

### Sampling Rate
- **Per task commit:** `corepack pnpm exec vitest run src/demo` and `corepack pnpm lint`
- **Per wave merge:** `corepack pnpm test`, `corepack pnpm typecheck`, and `corepack pnpm demo:build && corepack pnpm demo:smoke`
- **Phase gate:** full suite green, a green `Demo site` run on master, then the live curl checks and the `--url` smoke before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `src/demo/site.test.ts` — covers D2, D3 (assembleSite, renderStub, verifySite on a tmp synthetic artifact)
- [ ] `src/demo/landing.test.ts` — covers D5 (content, head metadata, no external script/font, resolvable URLs, og.png dimensions)
- [ ] `scripts/demo/site.ts` — shared module the above import
- [ ] Framework install: `corepack pnpm install --frozen-lockfile` (checkout `node_modules` is empty)

## Security Domain

`security_enforcement` is enabled (absent/true), ASVS level 1, block on high.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | static public page; no auth |
| V3 Session Management | no | no cookies, no storage |
| V4 Access Control | no | public static files |
| V5 Input Validation | limited | no user input on the page. Stubs interpolate only constants derived from `demoPageRoutes` (directory names), never request data. |
| V6 Cryptography | no | none |
| V14 Configuration | yes | no third-party script, font, tracker or `@import` (content test + verify rule); only `https://` outbound links; a meta-CSP is optional hardening (A5) |

### Known Threat Patterns for static HTML on GitHub Pages

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Secret or server code shipped in the artifact | Information disclosure | existing `verify-export` rules d, g, h now also cover landing and stub files via the shared scan (rule n); secret values are never printed |
| Open redirect via the stub | Spoofing | the meta-refresh target is a build-time constant (`${DEMO_BASE}/${route}`), same site; no query/hash handling, no JS |
| Third-party tracking or font fetch (privacy) | Information disclosure | content test forbids `<script`, `@font-face`, external `url()`/`@import`; smoke fails any request outside the site base |
| Tab-nabbing from outbound links | Spoofing | outbound links open in the same tab (UI-SPEC: no `target="_blank"`), so no `window.opener` exposure |
| Family photos in the artifact (owner's rule D-06) | Information disclosure | rule g unchanged; `landing/` holds only the SVG/PNG derived from the owner's graphic |
| Misleading claims on the page | n/a (trust) | UI-SPEC copy contract: claims limited to what the app does; content test pins the exact strings |

## Sources

### Primary (HIGH confidence)
- Scratch reproduction (this session): `next build` with `DEMO_BASE_PATH='/discogs-ai-importer/demo'` via `build-demo.ts --in-place`; inspection of `out/` layout and URLs; `smoke.ts` run against it; `verify-export.ts` run on the assembled layout; sharp renders of the SVG; headless Chrome 158 dumps of landing, stub, demo root and the 320px iframe harness; `vitest run`, `lint`, `typecheck` baselines.
- Repository files read in full this session: `scripts/demo/build-demo.ts`, `verify-export.ts`, `smoke.ts`, `next.config.ts`, `.github/workflows/demo-pages.yml`, `vitest.config.ts`, `vitest.demo.config.ts`, `package.json`, `biome.json`, `tsconfig.json`, `.gitignore`, `README.md` (1-60), `src/app/page.demo.tsx`, `src/app/layout.demo.tsx`, `src/components/app-header.tsx`, `src/demo/{fetch-shim,asset-urls,demo-root}.ts(x)`, `src/demo/ops/account.ts`, `src/demo/{next-config,build-demo,verify-export,workflow}.test.ts`, relevant parts of `asset-urls.test.ts`, `ops/account.test.ts`, `read-model.ts`; `09-CONTEXT.md`, `09-UI-SPEC.md`.
- GitHub: `gh api repos/patrickclery/discogs-ai-importer/pages`, `gh run list`; `curl` against the live site (status, headers, 404 behaviour, redirects).

### Secondary (MEDIUM confidence)
- None used.

### Tertiary (LOW confidence)
- Assumptions A1-A5 above.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new packages; all tools exercised this session.
- Architecture (assembly, verify, smoke): HIGH — each step reproduced end to end in a scratch copy.
- Pitfalls: HIGH — each pitfall was observed (rule a/e/i behaviour, sharp media query, biome CSS formatting, first-build nudge) rather than inferred.
- GitHub Pages behaviour: HIGH for what `curl`/`gh` showed; MEDIUM for edge-cache keying (A2).

**Research date:** 2026-12-03
**Valid until:** 2027-01-02 (30 days; the tooling is stable, Next/Pages behaviour could drift with a version bump)
