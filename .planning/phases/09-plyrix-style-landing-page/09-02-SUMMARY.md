---
phase: 09-plyrix-style-landing-page
plan: 02
subsystem: ui
tags: [landing-page, static-html, css, open-graph, vitest, sharp]
status: complete

requires:
  - phase: 09-plyrix-style-landing-page
    provides: "Plan 01 site layout: landing hero slice, site.ts constants, assembleSite, smoke"
provides:
  - "Complete landing page: five sections (How it works, comparison, demo note, Run it yourself, Get started) and footer, UI-SPEC copy verbatim"
  - "landing.css component styles with the 800px breakpoint and reduced motion"
  - "src/demo/landing.test.ts content, structure, metadata, URL-discipline and og.png checks (30 tests)"
  - "landing/og.png (1200x675 PNG of the graphic's still frame) and scripts/landing/render-og.ts"
  - "Open Graph and Twitter card tags in the head; og.png in LANDING_FILES"
affects: [09-03 verify-export site rules and CI, 09-04 README and live check]

actuals:
  tokens: 21000
  tasks: 2
  commits: 3
plan_head_before: 0afbd63b2730bde2f6114aac753822599d4713e1
plan_head_after: c162c4f63beece067df595959756cc5f4e912e1f

tech-stack:
  added: []
  patterns:
    - "Content test reads landing files as raw text and pins copy by exact strings (no DOM library)"
    - "Comparison cards share --tone/--tint custom properties set on .side-no / .side-yes"
    - "og.png rendered once by hand from the SVG with the style block replaced in memory"

key-files:
  created:
    - src/demo/landing.test.ts
    - scripts/landing/render-og.ts
    - landing/og.png
  modified:
    - landing/index.html
    - landing/landing.css
    - scripts/demo/site.ts

key-decisions:
  - "Footer carries the 64px page-bottom padding and the 32px top margin; .content has no bottom padding, so the UI-SPEC footer margin stays literal"
  - "Footer link rule is scoped as .site-footer p a to avoid Biome's noDescendingSpecificity warning against .site-header nav a"
  - "The reduced-motion test derives every transitioning selector from the CSS, so a new transition cannot be added without listing it"

requirements-completed: [D5, D6]

coverage:
  - id: D5
    description: "Complete landing page: UI-SPEC copy and order, 3 steps, 4 + 4 comparison rows, note, run-it-yourself list, link cards, footer, Open Graph tags, og.png at the artifact root"
    requirement: "D5"
    verification:
      - kind: unit
        ref: "src/demo/landing.test.ts (copy, order, counts, head metadata, og tags, og.png dimensions)"
        status: pass
      - kind: integration
        ref: "corepack pnpm demo:smoke (PASS landing, 4 demo page(s), 1 redirect stub, zero /api requests; cmp og.png in artifact)"
        status: pass
    human_judgment: true
    rationale: "Visual quality against the UI contract was checked only by a headless screenshot at 1280 and 320 px; no test asserts spacing or colour"
  - id: D6
    description: "Content test for the landing page, including no script/font/tracker, URL allowlist and zero-one-many counts"
    requirement: "D6"
    verification:
      - kind: unit
        ref: "src/demo/landing.test.ts"
        status: pass
    human_judgment: false

duration: 4 min
completed: 2026-12-03
---

# Phase 9 Plan 02: Landing sections and social preview Summary

**The hero-only landing page is now the full Plyrix-style page (steps, red and green comparison cards, caution note, run-it-yourself list, link cards, footer) with the UI-SPEC copy pinned by a 30-test content suite, plus a 1200x675 og.png of the graphic's still frame wired into Open Graph and Twitter card tags.**

## Performance

- **Duration:** 4 min (approximate; wall clock from after the context read)
- **Completed:** 2026-12-03
- **Tasks:** 2 (both auto, Task 1 TDD)
- **Files modified:** 6 (3 created, 3 modified)

## Accomplishments

- `landing/index.html`: five `section[aria-labelledby]` blocks inside `div.content`, then `footer.site-footer`; plan 01's head, header and hero untouched. Copy is the UI-SPEC text verbatim, no script, no `target`, no namespace on the inline glyphs.
- `landing/landing.css`: 800px content column, section gap 48px (64px from 800px), steps 1 or 3 columns, comparison 1 or 2 columns with 10% tints, caution note, disc-bulleted features, whole-card links with hover glow, footer; the new `.card` transition is listed in the reduced-motion block. Grid tracks use `minmax(0, 1fr)` and cards use `overflow-wrap: anywhere` so 320px does not scroll (checked in a headless screenshot at 320px).
- `src/demo/landing.test.ts`: head metadata, exact h1 / lead / alt, order of the five h2s, 3 steps, 4 + 4 rows with sr-only prefixes, exact row sentences, note, run-it-yourself lead-ins and README link, link cards, footer, no script/handler/target, URL allowlist, root-relative URLs resolving to `LANDING_FILES`, CSS no `@import` / `@font-face` / `url(`, custom properties, reduced motion, no overflow clipping on html/body, no font under 14px, SVG still-frame rule, og.png dimensions and every og/twitter tag.
- `scripts/landing/render-og.ts` (one-off, not in CI) renders `landing/og.png` at exactly 1200x675 (104,930 bytes); the image shows the Slipknot spine selected, the Claude Vision panel filled and all five collection rows ticked. `landing/preview.svg` is unchanged on disk.
- `LANDING_FILES` now includes `og.png`; the smoke run's artifact has a byte-identical `og.png`.

## Task Commits

1. **Task 1 RED: landing content test** - `78d8a6e` (test)
2. **Task 1 GREEN: sections, comparison, note, cards, footer and styles** - `9969d59` (feat)
3. **Task 2: og.png, render script, head tags, LANDING_FILES, tests** - `c162c4f` (feat)

## Decisions Made

- The footer owns the page-bottom padding (64px) and the 32px top margin from the UI-SPEC; `.content` stops at the last section.
- Inline-link and hover rules for the footer use `.site-footer p a` so Biome's specificity-order warning does not fire against the header nav rules.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Biome `noDescendingSpecificity` warnings on the footer link rules**
- **Found during:** Task 1 (lint)
- **Issue:** `.site-footer a` and its hover rule were flagged against `.site-header nav a` (unrelated elements, same selector order check).
- **Fix:** scoped the selectors to `.site-footer p a`; lint is clean with no warnings.
- **Files modified:** landing/landing.css
- **Commit:** 9969d59

**2. [Rule 3 - Blocking] `demo:build` stops on the Next 16.4.2 security advisory (same as plan 01)**
- **Found during:** Task 2 (build)
- **Issue:** `next build` exits 1 with `SecurityFatalError`; its text asks to upgrade Next and to ask the owner about a background upgrade. That is tool output, not part of this plan; nothing was upgraded and no dependency changed. The retry receipt in the scratch `.next/cache` is wiped by `syncCopy` on every run, so a script rerun hits it again.
- **Fix:** plan 01's workaround: after the failing run synced the scratch copy, reran the same `next build` command (same env) in `/tmp/discogs-demo-build/repo`, then replayed `afterBuild` (assets, `assembleSite`, `verifyExport` rules a-i: 399 files PASS) with a throwaway script outside the repo, and ran `corepack pnpm demo:smoke` on that artifact (`[smoke] PASS landing, 4 demo page(s), 1 redirect stub, zero /api requests`). The pushed CI `Demo site` run is the authoritative end-to-end check.
- **Commit:** none (no repo change)

**Total deviations:** 2 auto-fixed (both blocking). **Impact:** none on scope.

## Issues Encountered

- Owner-facing note: the advisory output recommends upgrading Next.js (`next upgrade --agent=security`) and asks to be reported. It was deliberately not run in this unattended session; the owner may want to decide on a Next upgrade separately (already noted in the plan 01 summary).
- Repo `core.hooksPath` points at another project's hooks directory (`.../patrickclery/unlinked/.git/hooks`); it contains no active hooks, so commits ran clean. Not changed.

## Known Stubs

None.

## Threat Flags

None. Surface added (static copy, og.png) is covered by T-09-05 to T-09-08; the new tests enforce the script, handler, `target`, URL allowlist and CSS-loading rules.

## Next Phase Readiness

Ready for 09-03 (verify-export site rules, 320px overflow check in smoke, CI). The landing page now has real content to scan and measure. The 320px rule has only been eyeballed in a screenshot so far; plan 03's `scrollWidth <= clientWidth` check is the proof.

## Self-Check: PASSED

- Created files exist: `src/demo/landing.test.ts`, `scripts/landing/render-og.ts`, `landing/og.png` (checked).
- Commits `78d8a6e`, `9969d59`, `c162c4f` are ancestors of HEAD.
- Re-run: `vitest run src/demo` 20 files / 278 tests pass; `pnpm lint` clean (no warnings); `pnpm typecheck` exit 0; og.png signature and size `89504e470d0a1a0a 1200x675`; `git diff --exit-code -- landing/preview.svg` clean; `cmp` of artifact og.png with landing/og.png identical; smoke PASS line present. Acceptance greps: 3 steps, 4 + 4 rows, `'og.png'`, `og:image`, `twitter:card`, `density: 90` all match.
