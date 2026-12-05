---
phase: 10-duotone-app-redesign
plan: 11
subsystem: ui
tags: [guards, vitest, smoke, 320px, duotone, cleanup]

requires:
  - phase: 10-duotone-app-redesign
    provides: "Plans 01-10: every surface restyled, no source importing the wordmark or prefix modules"
provides:
  - "ascii-wordmark.tsx and md-prefix.tsx deleted (D-02)"
  - "terminal-touches and markdown-touches rewritten to the duotone contract (title block, plain card titles, plain photo heading)"
  - "src/app/duotone-guards.test.ts: 61 repo-wide guards over every non-test .tsx"
  - "demo:smoke checks landing, demo/upload, demo/spines and demo/settings at 320px"
affects: []

actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: b27df44985d24ae1f6ec84adaeb824ae21f953a4
plan_head_after: 99363c50255c5b15b059f52c85a2fe63d358c2c7
commits: 3

tech-stack:
  added: []
  patterns:
    - "Repo-wide source scan: fs.readdirSync(src, { recursive: true }) over non-test .tsx, with an at-least-80-files sanity check"
    - "Whole-token class bans via (?<![\\w-])...(?![\\w-]) so font-extrabold never trips the font-bold ban"

key-files:
  created:
    - src/app/duotone-guards.test.ts
  modified:
    - src/components/terminal-touches.test.ts
    - src/components/markdown-touches.test.ts
    - scripts/demo/smoke.ts
  deleted:
    - src/components/ascii-wordmark.tsx
    - src/components/md-prefix.tsx

key-decisions:
  - "min-w-11 allowed in components/status-indicator.tsx only: the 44px square status trigger prescribed by plan 04, the same declared touch-target exception as min-h-11"
  - "Pink-on-violet guard is line based: a line with a violet hover/focus fill may not carry a pink hover/focus text token, nor a base pink text with no variant text override"

patterns-established:
  - "Guard failures name file:token (or file:line: text), never a bare count"

requirements-completed: [D-02, D-03, D-05, D-06, D-14, D-16, D-21, D-24, D-25]

coverage:
  - id: D1
    description: "Wordmark and prefix components are gone and nothing imports them"
    verification:
      - kind: test
        ref: "src/components/terminal-touches.test.ts#terminal components (deleted, D-02)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Upload, settings and spines open with the duotone title block; settings card titles and the photo heading are plain"
    verification:
      - kind: test
        ref: "src/components/markdown-touches.test.ts and terminal-touches.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Old terminal look, off-scale spacing, violet text, pink on violet, round shapes, image filters, bare labels and shelf.webp cannot return"
    verification:
      - kind: test
        ref: "src/app/duotone-guards.test.ts (61 tests)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Landing, demo/upload, demo/spines and demo/settings do not scroll sideways at 320px"
    verification:
      - kind: command
        ref: "corepack pnpm demo:smoke"
        status: pass
    human_judgment: true
    rationale: "Longest uppercase labels (backstop B1) and grid alignment (B2) also need an eye; see Manual owner checks"

duration: 12min
completed: 2026-12-05
status: complete
---

# Phase 10 Plan 11: Final Sweep Summary

**Terminal-look modules deleted, the two touches tests rewritten to the duotone contract, a 61-test repo-wide guard added, and the 320px smoke now covers all four pages; every phase gate is green.**

## Performance

- **Duration:** about 12 min
- **Tasks:** 3
- **Files:** 1 created, 3 modified, 2 deleted

## Accomplishments
- `ascii-wordmark.tsx` and `md-prefix.tsx` removed with `git rm`; `grep -rlE "md-prefix|ascii-wordmark" src` over non-test files prints 0.
- `terminal-touches.test.ts`: existence checks for the two deleted modules, a recursive no-import scan, the mini Photos card (plain `Photos` h2, `text-heading font-extrabold`, empty copy kept, no `> `), and the bar, h1, 62ch intro order on both `/upload` pages.
- `markdown-touches.test.ts`: Claude CLI and Discogs mini cards with plain `text-heading font-extrabold` titles, Discogs explanations `text-xs`/`text-sm` muted without `font-prose`, settings page sources with the title block and plain `Data folder` / `Developer` titles, spines-view title block, PhotoSection h2 (`truncate text-sm font-extrabold`, no prefix), the no-corner-numeral assertions kept, and "page titles (Phase 10)": no `gradient-text` anywhere, exactly five files carry the h1 display contract, one h1 and no glow each.
- `duotone-guards.test.ts`: scan sanity (>= 80 files), 21 banned class/import guards, off-scale spacing, text-warning icon-only, no text-violet, no pink on violet hover, rounded-full allowlist, image filter and opacity guards over every `<img` file (8 found), D-21 label presence, ten bare-label bans, no `shelf.webp`.
- `smoke.ts`: `PHONE_ROUTES` is landing, `demo/upload/`, `demo/spines/`, `demo/settings/`; harness unchanged.

## Task Commits

1. **Task 1: delete components, rewrite touches tests** - `0421881`
2. **Task 2: repo-wide guard test** - `2850317`
3. **Task 3: 320px smoke over four pages** - `99363c5`

## Verification (phase gates, in order)

- `corepack pnpm test`: 136 files passed, 2809 tests passed, 2 skipped (pre-existing skips, not from this plan); cli.test.ts did not flake.
- `corepack pnpm typecheck`: clean.
- `corepack pnpm lint`: 712 files, no fixes.
- Live verify build (`NEXT_DIST_DIR=.next/verify corepack pnpm build`): green.
- `corepack pnpm demo:build`: `[verify-export] PASS: 386 files, rules a-i (0 known secret values, 6 secret patterns)` and `[verify-site] PASS: 9 files`.
- `corepack pnpm demo:smoke`:
  - `landing at 320px OK (scrollWidth 305, clientWidth 305)`
  - `demo/upload/ at 320px OK (scrollWidth 305, clientWidth 305)`
  - `demo/spines/ at 320px OK (scrollWidth 305, clientWidth 305)`
  - `demo/settings/ at 320px OK (scrollWidth 305, clientWidth 305)`
  - `PASS landing, 4 demo page(s), 1 redirect stub, 320px no-overflow, zero /api requests`
- `find <demo out> -name '*.woff2' | wc -l` prints 0.
- Guard discrimination: temporarily putting `font-medium gap-3 text-violet` in `src/components/ui/badge.tsx` turned three guards red, each naming `components/ui/badge.tsx` and the token (font-medium, gap-3, text-violet); reverted, badge.tsx is clean in git.
- Not verified here: spines and settings 320px overflow was not exercised on a populated live app, only on the demo export (what smoke measures). The first measurement of `demo/spines/` and `demo/settings/` passed without any component fix.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Spec exception] min-w-11 allowed for the status trigger in the spacing guard**
- **Found during:** Task 2
- **Issue:** The first guard run flagged `components/status-indicator.tsx: min-w-11`. Plan 04's action prescribes it (44px square touch target; 10-04 summary notes the criterion excluded `min-h-11` but not `min-w-11`). It is the same declared 44px touch-target exception as nav links.
- **Fix:** The guard allows `min-w-11` in that one file only (`ALLOWED_IN`), instead of editing the component or widening the global allowance. No other off-scale token is exempted.
- **Files modified:** src/app/duotone-guards.test.ts
- **Commit:** 2850317

**2. [Rule 3 - Tooling] Template-literal fragments built at runtime in the guard**
- **Issue:** Biome's `noTemplateCurlyInString` warns on the literal `${ICON}` and `${total}` needles.
- **Fix:** The two needles are built with `['$', '{ICON}'].join('')` style constants; assertions unchanged.
- **Commit:** 2850317

**Total deviations:** 2 (one narrow spec exception recorded in the guard, one lint-driven construction). **Impact:** none on behaviour.

No residue files outside the plan's `files_modified` needed a class edit: every guard passed against the tree as plans 01-10 left it (apart from the min-w-11 case above), and the 320px check passed on all four pages without a component change.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-10-13: `verify-export` and `verify-site` PASS on the final demo build. T-10-14: guards run in every `pnpm test`. T-10-15: only entries appended to `PHONE_ROUTES`; index-only request parsing and the reserved-port refusal are unchanged.

## Manual owner checks (10-VALIDATION.md Manual-Only)

These stay with the owner; nothing was started against :4017 or :3000.

1. Rebuild the Docker instance behind https://tower.tiger-alligator.ts.net:4017.
2. Look at `/upload`, `/spines` (compact and detailed, with an orphan, a failed import and a bulk selection) and `/settings` at 1280, 768 and 320px: hierarchy, focal points, true-colour crops.
3. Backstop B1: the longest uppercase labels ("Import {n} selected", "Retry all failed", "Disconnect Discogs") do not clip at 320px.
4. Backstop B2: spine-card grid rows stay aligned with 1, 2 and many cards.

## Next Phase Readiness

Phase 10 plans are all executed; ready for phase verification.

## Self-Check: PASSED

- src/app/duotone-guards.test.ts present; src/components/ascii-wordmark.tsx and src/components/md-prefix.tsx absent.
- Commits 0421881, 2850317, 99363c5 are ancestors of HEAD.
