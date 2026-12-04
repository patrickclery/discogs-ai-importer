# Phase 9: Plyrix-style landing page with the demo moved to its own URL - Context

**Gathered:** 2026-12-03
**Status:** Ready for planning

<domain>
## Phase Boundary

`https://patrickclery.com/discogs-ai-importer/` stops opening straight into the demo app and opens on a landing page modelled on `https://patrickclery.com/plyrix/`. The interactive demo moves to `https://patrickclery.com/discogs-ai-importer/demo/`, and the landing page links to it. Both are built and deployed together by the existing GitHub Pages workflow on every push to `master`. The real (local) app is not changed.

The owner started this phase with `/gsd-autonomous --only 9` and the note "I'm going to sleep so just do your best to build and deploy the site". Every question that smart discuss would have asked was therefore delegated: the answers below are recorded as Claude's Discretion, not as owner choices, and the owner may reverse any of them.

</domain>

<decisions>
## Implementation Decisions

### URLs and redirects
- The demo's new URL is `/discogs-ai-importer/demo/`, with its pages at `/discogs-ai-importer/demo/upload/`, `/demo/spines/` and `/demo/settings/` — **Reversibility:** costly — a public URL; the README, the landing page and the redirect stubs all point at it (delegated to Claude)
- The old demo deep links (`/discogs-ai-importer/upload/`, `/spines/`, `/settings/`) each become a small static redirect page (meta refresh plus a visible link, `noindex`, canonical to the new URL) pointing at the same page under `/demo/` — **Reversibility:** costly — the old URLs are already public and linked from the README history (delegated to Claude)
- The demo moves by changing the demo build's `basePath` to `/discogs-ai-importer/demo`. No demo route file moves and no in-app link changes — **Reversibility:** costly — `basePath` is baked into every asset URL, `NEXT_PUBLIC_BASE_PATH`, the fetch shim, the smoke test and the export verifier (delegated to Claude)

### Where the landing page lives
- The landing page is a separate hand-written static page in this repo (a `landing/` folder: one `index.html`, its CSS, the graphic), not a route of the Next.js app. The demo build script assembles the Pages artifact: landing page at the artifact root, the Next export under `demo/`, the redirect stubs beside the landing page. One workflow, one artifact, one deploy (delegated to Claude)
- No new dependency and no second framework. Plyrix's page is Astro Starlight; that is not added here. The look is reproduced in plain HTML and CSS (delegated to Claude)
- The three-step graphic is copied into this repo from `patrickclery.github.io/public/images/discogs-ai-importer-preview.svg` and inlined or referenced by the landing page, keeping its reduced-motion still. The landing page must not hotlink the copy on patrickclery.com (delegated to Claude)

### Landing page content and tone
- Layout follows the Plyrix page: a centred hero (headline, lead, action buttons, then the graphic as the hero picture with a soft glow behind it), then short sections under plain headings, then two link cards, then a small footer (delegated to Claude)
- Headline: "Add a whole stack of CDs to Discogs with one photo." Lead: "Why type in albums one at a time? Take a photo of the spines, let AI read every one, and import them all into your Discogs library." Both are the card copy already on patrickclery.com (delegated to Claude)
- Hero actions: primary "Try the live demo" to `/discogs-ai-importer/demo/`, secondary "Source on GitHub" to `https://github.com/patrickclery/discogs-ai-importer` (delegated to Claude)
- Sections, in order: "How it works" (the three steps: take a photo of the CD spines, let AI read every spine, import into your Discogs library); a two-column comparison in the Plyrix `Compare` style (typing albums in one at a time, red crosses, beside one photo with this app, green ticks); "What the demo is" as a caution-style note (Claude and Discogs are simulated in the browser, one sample photo, changes reset on reload, nothing is sent anywhere); "Run it yourself" (a local app, your own Claude subscription through the Claude Code CLI, your own Discogs account, all state in one folder); "Get started" with two link cards (demo, GitHub) (delegated to Claude)
- Every factual claim on the page must be true of the app as built: CDs only, one AI call per photo, the owner confirms each match before it is added, runs locally. No invented numbers, testimonials or features (delegated to Claude)
- Palette and type follow the graphic and the Plyrix page, not the app's Catppuccin theme: dark slate background (`#0F172A` family), near-white text, lime `#a3ff3c` highlight and glow, system font stack. Dark only, like the app and the graphic. Motion respects `prefers-reduced-motion` (delegated to Claude)
- The page is responsive down to a phone width, has a real `<title>`, description, canonical URL and Open Graph tags, and loads no third-party script, font or tracker (delegated to Claude)

### Links elsewhere
- The README "Demo" section links the landing page and the demo at their `patrickclery.com` URLs (delegated to Claude)
- The demo app's header gains no new link in this phase beyond what is needed; a small "About" or home link back to the landing page from the demo banner or header is allowed if it is a one-line change (delegated to Claude)
- The patrickclery.com project card keeps linking `https://patrickclery.com/discogs-ai-importer/`, which is now the landing page, the same way the Plyrix card links the Plyrix landing page. No change is pushed to the `patrickclery.github.io` repo in this phase; pointing the card straight at `/demo/` is a one-line change the owner can make (delegated to Claude)

### Deploy
- Deployment is the existing `Demo site` workflow: push to `master`, wait for the run, then check the live URLs (landing page, demo, one redirect stub). A failed run is fixed and re-pushed, not left (delegated to Claude)

### Decided autonomously
- [Build] Q: "How does the build place the Next export under demo/?" → Selected: "build-demo.ts moves or copies the Next export into out/demo and then copies landing/ and the redirect stubs into out/" — a script-internal step, changed in one file
- [Build] Q: "How are the redirect stubs produced?" → Selected: "generated by the build script from the list of demo page routes, not hand-written per route" — regenerated on every build
- [Checks] Q: "How is the new layout checked?" → Selected: "extend verify-export.ts (allowlist the landing files and stubs, demo files under demo/) and smoke.ts (serve out at /discogs-ai-importer/, load the landing page, the demo pages under demo/ and one stub) with Vitest coverage beside the existing src/demo tests" — test-only code
- [Checks] Q: "How is the landing page's content tested?" → Selected: "a Vitest test reads landing/index.html and asserts the headline, the demo link, the GitHub link, the graphic and the absence of external script or font URLs" — test-only code
- [Naming] Q: "What is the base path constant called and where does it live?" → Selected: "keep DEMO_BASE_PATH in next.config.ts with the new value and add a site root constant where the scripts need both" — internal naming

### Claude's Discretion
All of the decisions above were delegated by the owner ("just do your best"). Exact copy for the section bodies, spacing, the footer text and the stub page wording are also at Claude's discretion, within the tone of the Plyrix page: plain, short, no hype.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `scripts/demo/build-demo.ts` — builds the static export in a scratch copy (or in place in CI) and records `LATEST_OUT`; the place to assemble the new artifact layout
- `scripts/demo/verify-export.ts` — file allowlist, secret and server-code scans, `demoPageRoutes`; `BASE = '/discogs-ai-importer'`
- `scripts/demo/smoke.ts` — serves `out` at `/discogs-ai-importer/` and loads every demo page in headless Chrome; fails on any request that leaves the base path
- `.github/workflows/demo-pages.yml` — tests, build, smoke, upload `./out`, deploy to Pages
- The graphic: `~/github.com/patrickclery/patrickclery.github.io/public/images/discogs-ai-importer-preview.svg` (animated, 960x540, reduced-motion still, `#0F172A` background, lime `#a3ff3c`)
- The model page's source: `~/github.com/patrickclery/plyrix/site/src/components/Hero.astro`, `Compare.astro`, `Footer.astro`, `src/styles/custom.css`, `src/content/docs/index.mdx`

### Established Patterns
- Demo routes are `*.demo.tsx` files beside the real routes; `next.config.ts` picks the demo config only when `scripts/demo/build-demo.ts` sets its marker
- `DEMO_BASE_PATH` in `next.config.ts` feeds `basePath` and `NEXT_PUBLIC_BASE_PATH`; tests in `src/demo/next-config.test.ts`, `src/demo/asset-urls.test.ts` and `src/demo/ops/account.test.ts` assert the old value
- Never run a `NEXT_PUBLIC_DEMO=1` build in the checkout; `pnpm demo:build` uses a scratch copy
- Local servers never use port 3000 or 3001 for smoke checks

### Integration Points
- `next.config.ts` (`DEMO_BASE_PATH`), `scripts/demo/*`, `.github/workflows/demo-pages.yml` (smoke `--expect` routes), `README.md` Demo section
- GitHub Pages serves the repo's artifact at `patrickclery.com/discogs-ai-importer/`

</code_context>

<specifics>
## Specific Ideas

- "In the style of the Plyrix page (`patrickclery.com/plyrix/`)" and "built around the three-step graphic" are the owner's words from the roadmap entry.
- The owner's instruction for this run: build it and deploy it, unattended.

</specifics>

<deferred>
## Deferred Ideas

- Pointing the patrickclery.com card's "Live Demo" badge straight at `/demo/`, or giving the card two links — a change in the `patrickclery.github.io` repo, left for the owner
- A docs section on the site (Plyrix has one generated from its README)
- A light theme for the landing page

</deferred>
