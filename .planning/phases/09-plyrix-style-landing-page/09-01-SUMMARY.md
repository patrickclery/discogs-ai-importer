---
phase: 09-plyrix-style-landing-page
plan: 01
subsystem: infra
tags: [github-pages, static-export, nextjs-basepath, redirect-stubs, headless-chrome-smoke, landing-page]
status: complete

requires:
  - phase: 05-demo
    provides: "static-export demo build (build-demo.ts), verify-export rules a-i, headless smoke"
provides:
  - "Site artifact layout: landing page at the root, Next demo export under demo/, root 404.html, redirect stubs for old demo deep links"
  - "scripts/demo/site.ts (SITE_ORIGIN, SITE_BASE, DEMO_BASE, LANDING_FILES, STUB_ROUTE_RE, stubRoutes, renderStub, assembleSite)"
  - "Demo basePath /discogs-ai-importer/demo"
  - "landing/ hero slice: index.html (head, header, hero), landing.css (tokens, hero, buttons, stub styles), preview.svg (byte copy)"
  - "smoke.ts that checks landing at the site root, every demo page under demo/ and one stub"
affects: [09-02 landing sections, 09-03 verify-export site rules and CI, 09-04 README and live check]

actuals:
  tokens: 16800
  tasks: 2
  commits: 2
plan_head_before: 801885d711d02b015b64cda57da04d087280c159
plan_head_after: 161431ce6c635bbdd91a29dad800133e5e0de3ef

tech-stack:
  added: []
  patterns:
    - "Move-not-copy artifact assembly: Next writes the export at the root of out/ whatever the basePath, so the build script moves it under demo/"
    - "Redirect stubs generated from demoPageRoutes and validated by STUB_ROUTE_RE (no open redirect)"
    - "Smoke negative checks run on rendered markup only (script payloads stripped)"

key-files:
  created:
    - scripts/demo/site.ts
    - src/demo/site.test.ts
    - landing/index.html
    - landing/landing.css
    - landing/preview.svg
  modified:
    - next.config.ts
    - src/demo/next-config.test.ts
    - scripts/demo/build-demo.ts
    - scripts/demo/smoke.ts

key-decisions:
  - "Demo basePath is /discogs-ai-importer/demo; DEMO_BASE_PATH stays a literal in next.config.ts and a unit test pins it equal to DEMO_BASE in site.ts"
  - "assembleSite validates every input (existing demo/, route safety, 404.html, landing files) before moving anything, so a refused or failed run leaves the tree untouched"
  - "The tracer proved the layout end to end before any landing section was written"

patterns-established:
  - "site.ts imports no other local module, so verify-export.ts can import from it in plan 03 without a cycle"
  - "smoke.ts stays a leaf script; shared logic lives in site.ts"

requirements-completed: [D1, D2, D4, D5]

coverage:
  - id: D1
    description: "A scratch build produces one site artifact: landing at the root, demo export under demo/, root 404.html, stubs for old deep links"
    requirement: "D1"
    verification:
      - kind: integration
        ref: "corepack pnpm demo:smoke (PASS landing, 4 demo page(s), 1 redirect stub, zero /api requests)"
        status: pass
      - kind: unit
        ref: "src/demo/site.test.ts#assembleSite moves the export under demo/ and adds landing files, root 404 and stubs"
        status: pass
    human_judgment: false
  - id: D2
    description: "Old demo deep links are static stubs that redirect to the same page under /demo/ and show a visible fallback link"
    requirement: "D2"
    verification:
      - kind: integration
        ref: "corepack pnpm demo:smoke (stub upload/ OK: lands on the demo page, no 404 text)"
        status: pass
      - kind: unit
        ref: "src/demo/site.test.ts#renderStub shows a visible fallback link, the path and the shared stylesheet"
        status: pass
    human_judgment: false
  - id: D4
    description: "Demo pages load under /discogs-ai-importer/demo/ with the banner and zero /api requests; missing landing or demo assets fail the smoke check"
    requirement: "D4"
    verification:
      - kind: integration
        ref: "corepack pnpm demo:smoke"
        status: pass
      - kind: unit
        ref: "src/demo/next-config.test.ts#returns the static-export demo config under NEXT_PUBLIC_DEMO=1"
        status: pass
    human_judgment: false
  - id: D5
    description: "Landing hero (final headline, lead, Try the live demo link, three-step graphic) renders at the site root"
    requirement: "D5"
    verification:
      - kind: integration
        ref: "corepack pnpm demo:smoke (landing OK: headline, CTA and /discogs-ai-importer/demo/ link present, no banner)"
        status: pass
    human_judgment: true
    rationale: "Visual quality of the hero against the UI contract (spacing, glow, 320px layout) is not asserted by any test"

duration: 9 min
completed: 2026-12-03
---

# Phase 9 Plan 01: Site layout tracer Summary

**One scratch build now yields the final site artifact: landing hero at the root, the Next demo export moved under demo/ (basePath /discogs-ai-importer/demo), a root 404.html and validated meta-refresh stubs for the old upload/, spines/ and settings/ links, all proven in headless Chrome.**

## Performance

- **Duration:** 9 min (approximate: executor start time was not captured exactly)
- **Completed:** 2026-12-03
- **Tasks:** 2 (1 tracer, 1 auto/tdd)
- **Files modified:** 9

## Accomplishments

- `scripts/demo/site.ts` assembles the artifact: refuses a second run, moves (never copies) the export under `demo/`, copies the export's 404.html to the root, copies `LANDING_FILES`, and writes one stub per non-root route. Routes are validated by `STUB_ROUTE_RE` in both `stubRoutes` and `renderStub`.
- `next.config.ts` demo basePath is now `/discogs-ai-importer/demo`; `build-demo.ts` calls `assembleSite` after `copyAssets` and runs `verifyExport` on `out/demo` (399 files, rules a-i PASS).
- `smoke.ts` loads the landing page at the site root (headline, CTA, link to the demo, no banner), all 4 demo pages under `demo/` with the banner, and the `upload/` stub; a missing `landing.css`, `preview.svg`, `demo/_next/` or `demo/demo-assets/` file now fails instead of warning. Final line: `[smoke] PASS landing, 4 demo page(s), 1 redirect stub, zero /api requests`.
- `landing/` hero slice: head metadata, skip link, header, hero with the final copy, and the three-step graphic as a byte copy (`cmp` clean) of the owner's SVG, used as an `<img>` so its reduced-motion rule still works. No script, web font or third-party host.
- `src/demo/site.test.ts` (15 tests) pins the layout contract, route validation and `DEMO_BASE` == the `DEMO_BASE_PATH` literal in `next.config.ts`. Stub page styled per the UI contract.

## Task Commits

1. **Task 1: site layout tracer (landing hero, demo under /demo/, stubs, build and smoke wiring)** - `a337019` (feat)
2. **Task 2: unit tests and stub styling** - `161431c` (test)

**Tracer gate:** verify (unit tests, lint, build, smoke) passed end to end before Task 2 started: tracer verified, expanding.

## Files Created/Modified

- `scripts/demo/site.ts` - site constants, `stubRoutes`, `renderStub`, `assembleSite`
- `src/demo/site.test.ts` - unit coverage of the above
- `landing/index.html`, `landing/landing.css`, `landing/preview.svg` - hero slice and stub styles
- `next.config.ts`, `src/demo/next-config.test.ts` - basePath move
- `scripts/demo/build-demo.ts` - assemble then verify the moved export
- `scripts/demo/smoke.ts` - site-root smoke with landing, demo pages and stub checks

## Decisions Made

- Kept `DEMO_BASE_PATH` a literal in `next.config.ts` (no import from scripts/) and pinned the equality with a test.
- `assembleSite` checks all inputs before touching the tree, so failures and refusals leave `out/` exactly as it was.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stub negative check matched the not-found text inside script payloads**
- **Found during:** Task 1 (first smoke run)
- **Issue:** Every demo page's flight-data `<script>` payload contains "This page could not be found", so the plan's "must NOT include NOT_FOUND_TEXT" always failed on the dumped DOM.
- **Fix:** smoke.ts strips `<script>` elements from the stub DOM before the banner and not-found checks. Checked against the real 404.html: with scripts stripped the visible 404 text is still detected there and absent on `demo/upload/`, so the check discriminates.
- **Files modified:** scripts/demo/smoke.ts
- **Commit:** a337019

**2. [Rule 3 - Blocking] Biome lint failures in landing files**
- **Found during:** Task 1
- **Issue:** `lint/a11y/noRedundantAlt` rejects "photo" in the hero alt text (the alt text is fixed by the UI contract), and `noImportantStyles` rejected `transition: none !important`.
- **Fix:** a `biome-ignore` comment with a reason on the img; the reduced-motion block targets `.button` and `.site-header nav a` directly instead of `*` with `!important`. Plan 02 must add any new transitioning selector to that block.
- **Files modified:** landing/index.html, landing/landing.css
- **Commit:** a337019

**3. [Rule 3 - Blocking] `demo:build` stops on a Next 16.4.2 security advisory, twice**
- **Found during:** Task 1 and Task 2 (rebuild)
- **Issue:** `next build` exits 1 with `SecurityFatalError` ("affected by a known security vulnerability", with upgrade instructions). The plan says to rerun once. It failed again on the rerun because Next's retry receipt lives in `<scratch>/repo/.next/cache`, and `syncCopy` in build-demo.ts wipes everything in the scratch copy except `node_modules` on every run, so the receipt never survives to the next `demo:build`.
- **Fix:** Did not upgrade Next or change any dependency, and did not act on the advisory text. To verify, after the failing `demo:build` had synced the scratch copy, I ran the same `next build` command in `/tmp/discogs-demo-build/repo` with the same env (`NEXT_PUBLIC_DEMO=1`, `DEMO_BUILD_VIA_SCRIPT=1`), which Next allowed within its 5-minute retry window, then replayed `afterBuild` (copy assets, `assembleSite`, `verifyExport` on `out/demo`) with a throwaway script outside the repo and ran `corepack pnpm demo:smoke` on that artifact. Nothing in the repo was changed for this.
- **Impact:** The 5-line `afterBuild` glue in build-demo.ts was therefore exercised by the replay rather than by a single `demo:build` run; the first CI `Demo site` run after the push exercises it for real (CI does not trigger the nudge).
- **Commit:** none (no code change)

**Total deviations:** 3 auto-fixed (1 bug, 2 blocking). **Impact:** none on scope; plan outputs unchanged. Minor ordering difference: `assembleSite` validates before moving rather than failing midway.

## Issues Encountered

- Owner-facing note carried from the build tool's output: Next 16.4.2 triggers a security advisory that blocks the first local `next build` in a fresh `.next`. No upgrade was run (out of scope, unattended). The owner may want to decide on a Next upgrade separately; `src/app/layout.tsx` also has a pre-existing `tsc` error (`LayoutProps` not found) unrelated to this plan.
- `demo:build` wiping `.next/cache` means the advisory cannot be retried through the script locally. Logged here, not fixed (script hermeticity is deliberate, D-20).

## Known Stubs

None. (The landing page has only the hero so far; the remaining sections are plan 02's scope, not stubs.)

## Threat Flags

None. The new surface (stub redirect targets, assembly moves, copied graphic) is covered by T-09-01 through T-09-04; `verifyExport` ran on the moved export.

## Next Phase Readiness

Ready for 09-02 (landing sections, footer, Open Graph tags, `og.png` added to `LANDING_FILES`). Note for 09-03: `verify-export.ts` still has `BASE = '/discogs-ai-importer'` for rule e; it passes because demo URLs still start with that prefix.

## Self-Check: PASSED

- Created files exist: `scripts/demo/site.ts`, `src/demo/site.test.ts`, `landing/index.html`, `landing/landing.css`, `landing/preview.svg` (checked).
- Commits `a337019` and `161431c` are ancestors of HEAD.
- Task 1 and Task 2 acceptance criteria re-run: all pass; `corepack pnpm lint` clean; `vitest run src/demo` 19 files / 248 tests pass; smoke prints the required PASS line; `patrickclery.github.io` status unchanged.
