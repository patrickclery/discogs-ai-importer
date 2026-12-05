---
phase: 10-duotone-app-redesign
plan: 01
subsystem: ui
tags: [tailwind-v4, design-tokens, duotone, tailwind-merge, nextjs, demo-export]

requires:
  - phase: 09-demo-landing
    provides: landing/landing.css palette, demo build and smoke gates
provides:
  - One duotone :root token map in globals.css identical to the landing palette
  - heading/display type tokens, ink/violet/title colours, 4px radius scale
  - cn built with createCn so text-heading and text-display survive colour classes
  - Font-free live and demo layouts sharing one shell
  - .tile-accent, .tile-violet, .disc-glyph classes; global focus, motion and forced-colors rules
  - Violet demo banner, restyled Empty primitive, Reload page error button
  - Tests pinning tokens, contrast, landing parity, cn, rules and layout parity
affects: [10-02, 10-03, 10-04, 10-05, 10-06, 10-07, 10-08, 10-09, 10-10, 10-11]

actuals:
  tokens: 9200
  tasks: 2
  commits: 2
plan_head_before: 43fd7aeb8730cc990c955fc164298c7accd0ab41
plan_head_after: 2d24a2dc29cc1b5dffeed853988367887d4f3140
commits: 2

tech-stack:
  added: []
  patterns:
    - "Semantic tokens re-pointed to landing hex; scoped tile classes remap tokens for child controls"
    - "cn imported from @/lib/utils (createCn with heading/display font-size group)"
    - "Landing parity asserted through an explicit app-to-landing PAIRS map, never by token name"

key-files:
  created:
    - src/app/demo-parity.test.ts
  modified:
    - src/app/globals.css
    - src/lib/utils.ts
    - src/app/layout.tsx
    - src/app/layout.demo.tsx
    - src/demo/demo-root.tsx
    - src/components/ui/empty.tsx
    - src/app/error.tsx
    - src/app/globals-css.test.ts
    - src/components/mocha-variants.test.ts
  deleted:
    - src/app/fonts.ts
    - src/app/fonts/ascii_mono.woff2
    - src/app/fonts/OFL.txt

key-decisions:
  - "Kept the two reduced-motion !important declarations with biome-ignore comments: the motion opt-out must beat any utility, and lint stays clean"
  - ".tile-accent fills with the literal #ff5c8a, not var(--primary), because the same rule remaps --primary to ink"
  - "Landing parity uses an explicit 14-pair map (shadcn --accent is violet, landing --accent is pink)"

patterns-established:
  - "Tracer slice first: tokens, cn, layouts, one primitive, one surface, proven by live build + demo export + smoke before tests lock it"

requirements-completed: [D-01, D-02, D-03, D-04, D-07, D-13, D-15, D-17, D-18, D-19, D-21, D-22]

coverage:
  - id: D1
    description: "App palette equals landing palette through one :root token map"
    requirement: "D-01, D-17"
    verification:
      - kind: unit
        ref: "src/app/globals-css.test.ts#landing parity (D-17)"
        status: pass
    human_judgment: false
  - id: D2
    description: "No webfont in the build or the demo export; live and demo layouts identical"
    requirement: "D-02, D-03"
    verification:
      - kind: unit
        ref: "src/app/demo-parity.test.ts"
        status: pass
      - kind: other
        ref: "pnpm demo:build (verify-export PASS) + zero .woff2 in export"
        status: pass
    human_judgment: false
  - id: D3
    description: "text-heading survives colour classes through cn"
    requirement: "D-22"
    verification:
      - kind: unit
        ref: "src/app/globals-css.test.ts#cn keeps the type tokens (Pitfall 1)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Duotone look of the demo banner, Empty primitive and error page as a person sees it"
    verification: []
    human_judgment: true
    rationale: "Visual taste (spacing, tile feel) is not asserted by any test; class strings are pinned, rendering is not screenshot-checked"

duration: 25min
completed: 2026-12-05
status: complete
---

# Phase 10 Plan 01: Duotone foundation tracer Summary

**Landing's Dark Duotone palette is now the app's single :root token map, with system fonts, a cn that keeps the new type tokens, font-free identical live/demo layouts, and the Empty primitive, error page and demo banner restyled, all proven by the live build, the demo export, the smoke run and a rewritten test layer.**

## Performance

- **Duration:** ~25 min
- **Completed:** 2026-12-05
- **Tasks:** 2
- **Files modified:** 13 (3 deleted, 1 created)

## Accomplishments

- `globals.css` rewritten: 39 duotone tokens with the landing hex verbatim, `--radius: 0.25rem`, `--text-heading`/`--text-display` (+ line heights), `--color-ink/violet/title`, system `--font-sans`/`--font-mono`, radius sm-xl on `var(--radius)` and 2xl-4xl at 8px. Scanline, card gradients, gradient text, glow, cursor and ASCII rules are gone.
- Base rules: global 3px `:focus-visible` ring outline (offset 3px), body 14px/1.5, selection tint, reduced-motion (spinner exempt) and forced-colors (Highlight) blocks. Component classes `.tile-accent`, `.tile-violet`, `.disc-glyph`.
- `cn` is `createCn` with `heading` and `display` registered as font sizes; `Empty` is the first primitive on it.
- `next/font` and the three font files removed; both layouts use `dark h-full antialiased`, `themeColor #0d0820` and `mx-auto max-w-[1120px] px-6 pt-8 pb-16`.
- Demo banner is a violet strip; Empty uses the icon-well pattern; the error page says "Reload the page" and offers a "Reload page" button.
- Tests: `globals-css.test.ts` rewritten (55 tests), new `demo-parity.test.ts`, two `EmptyDescription` blocks in `mocha-variants.test.ts` moved to the new contract.

## Task Commits

1. **Task 1 (tracer): tokens, cn, layouts, banner, Empty, error page** - `952ede9` (feat)
2. **Task 2 (tdd): lock the foundation with tests** - `2d24a2d` (test)

## Verification

- Tracer gate: `typecheck`, `lint`, `NEXT_DIST_DIR=.next/verify build` green; compiled CSS holds `.text-heading{font-size:1.25rem` (1 match) and `.bg-violet{background-color:#6e4bff` (1 match). `demo:build` printed `[verify-export] PASS: 387 files, rules a-i` and `[verify-site] PASS ... rules j-n`; `demo:smoke` printed `[smoke] PASS landing, 4 demo page(s), 1 redirect stub, 320px no-overflow, zero /api requests`; zero `.woff2` files in the artifact. Tracer verified end-to-end, expansion allowed.
- `corepack pnpm test`: 134 files, 2649 passed, 2 skipped. `typecheck` and `lint` green.
- Discrimination proof: temporarily changing `--primary: #ff5c8a` to `#ff5c8b` in globals.css turned `:root holds exactly the 39 UI-SPEC tokens` and `app --primary equals landing --accent` red (2 failed of 55). The change was reverted from a backup before the test commit; `git diff src/app/globals.css` was clean afterwards.
- All Task 1 and Task 2 acceptance criteria re-run and passing.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] TS target rejected the regex `s` flag in demo-parity.test.ts**
- **Found during:** Task 2 typecheck
- **Issue:** `tsc` error TS1501 on `/.../s` (target below es2018 flag support)
- **Fix:** Dropped the flag; `[^>]*?` already spans newlines
- **Files modified:** src/app/demo-parity.test.ts
- **Commit:** 2d24a2d (fixed before the commit)

**2. [Rule 2 - Lint hygiene] Biome `noImportantStyles` warnings on the reduced-motion block**
- **Found during:** Task 1 biome run
- **Fix:** `!important` kept (the opt-out must win over utilities); added `biome-ignore` comments with the reason so `lint` reports clean
- **Files modified:** src/app/globals.css
- **Commit:** 952ede9

**Total deviations:** 2 auto-fixed. **Impact:** none on scope or behavior.

## Issues Encountered

- One run of `src/server/claude/cli.test.ts` ("times out a sleeping child ... kills its whole process group") failed once under full-suite load, then passed on the immediate re-run and in the earlier run. Process-group timing flake, unrelated to this plan (no file touched); not fixed per the scope boundary.
- The Next 16.4.2 upgrade nudge from RESEARCH Pitfall 4 did not appear once the agent env vars were unset; Next was not upgraded and no dependency changed.

## Known Stubs

None.

## Threat Flags

None. No new network, auth or file-access surface; T-10-01 mitigated (font fetch removed, guarded by `demo-parity.test.ts` and zero `.woff2` in the export), T-10-02 mitigated (verify-export secret scan passed).

## Next Phase Readiness

Token layer is final. Ready for 10-02 onward; per-primitive plans should drop their own ring utilities (the global `:focus-visible` rule now applies) and import `cn` from `@/lib/utils`. `mocha-variants.test.ts` still has other blocks for plan 02 to rename and rewrite. The ASCII wordmark renders unstyled until plan 04/11 remove it.

## Self-Check: PASSED

All created/modified files exist, fonts removed, commits `952ede9` and `2d24a2d` are ancestors of HEAD.
