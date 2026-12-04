---
phase: 09-plyrix-style-landing-page
plan: 03
subsystem: infra
tags: [verify-export, site-artifact, github-pages, headless-chrome-smoke, vitest, security-scan]
status: complete

requires:
  - phase: 09-plyrix-style-landing-page
    provides: "Plans 01-02: site.ts layout constants, assembleSite, renderStub, the full landing page and og.png"
provides:
  - "verifySite (rules j-n) and reportSite: layout, landing assets, redirect stubs, root pages and the shared scans on every file outside demo/"
  - "Rule e now requires /discogs-ai-importer/demo/ (DEMO_BASE); verifyExport takes a label option so messages say out/demo"
  - "Shared collectSecretValues and scanFile (rules d, g, h) used by the demo export and the site root"
  - "Whole-artifact CLI: node scripts/demo/verify-export.ts --out <artifact> checks <out>/demo (a-i) and <out> (j-n)"
  - "afterBuild verifies both before LATEST_OUT or the Pages upload"
  - "smoke.ts 320px no-overflow check through an in-memory iframe harness"
affects: [09-04 README and live check, CI Demo site workflow]

actuals:
  tokens: 14000
  tasks: 2
  commits: 3
plan_head_before: 4da29307e4e90975152866e329b0e48b845bf8ef
plan_head_after: 6549e06d9b1f210643c0f25644ee15d3a429529c

tech-stack:
  added: []
  patterns:
    - "One per-file scan policy (scanFile) shared by the export and the site root, messages carry a folder label"
    - "Smoke-only harness page answered from server memory before request logging, never written to the artifact"

key-files:
  created: []
  modified:
    - scripts/demo/verify-export.ts
    - scripts/demo/build-demo.ts
    - scripts/demo/smoke.ts
    - src/demo/site.test.ts
    - src/demo/verify-export.test.ts

key-decisions:
  - "verifySite returns early when out/demo is missing, like rule a does for a missing export"
  - "The 404.html at the site root may pass rule m on the dark class or the dark color-scheme meta; index.html and stubs need the meta"
  - "A missing og.png only reports the missing file, not also a bad PNG"

requirements-completed: [D3, D4]

coverage:
  - id: D3
    description: "A skipped relocation, old demo prefix, stubs standing in for missing demo pages, or a bad landing asset fails verification before publish"
    requirement: "D3"
    verification:
      - kind: unit
        ref: "src/demo/site.test.ts (verifySite rules j, k, l, m, n) and src/demo/verify-export.test.ts (rule e, label)"
        status: pass
      - kind: integration
        ref: "scratch artifact: [verify-export] PASS 399 files rules a-i, [verify-site] PASS 8 files rules j-n, via build afterBuild replay and the CLI"
        status: pass
    human_judgment: false
  - id: D4
    description: "No horizontal scroll at 320px, proved in a real browser in every local smoke run"
    requirement: "D4"
    verification:
      - kind: integration
        ref: "corepack pnpm demo:smoke (landing at 320px OK, scrollWidth 305, clientWidth 305; PASS ... 320px no-overflow)"
        status: pass
    human_judgment: false

duration: 5 min
completed: 2026-12-03
---

# Phase 9 Plan 03: Site verification and 320px smoke Summary

**verify-export now checks the whole GitHub Pages artifact in one run: rules a-i on the demo export under demo/ (with the strict /demo/ prefix for rule e) and new rules j-n on the landing page, stubs and root files, sharing one secret, server-code and family-photo scan; smoke.ts proves no horizontal scroll at 320px through an in-memory iframe harness.**

## Performance

- **Duration:** 5 min (approximate wall clock)
- **Completed:** 2026-12-03
- **Tasks:** 2 (Task 1 TDD: RED then GREEN; Task 2 auto)
- **Files modified:** 5

## Accomplishments

- `scripts/demo/verify-export.ts`: `verifySite` with rules j (only demo/, the landing files, 404.html and the stubs at the root; no out/api), k (landing files present, og.png a 1200x675 PNG by signature and IHDR, no script element or on* handler in index.html and stubs, no @import / @font-face / url( in landing.css), l (each stub equals `renderStub(route)` and its demo page exists), m (root pages use only `/discogs-ai-importer/` URLs and are dark-only) and n (the shared scan on every root file). `reportSite` prints `[verify-site] FAIL ...` or `PASS: N files, rules j-n`.
- Rule e's prefix is now `DEMO_BASE`, so a demo page still carrying the old prefix fails. `verifyExport` takes `label` (default `out`, so every old message is byte-identical; `out/demo` in a site).
- `collectSecretValues` and `scanFile` factor the secret collection and the per-file rules d, g, h out of the export loop. Messages name the key or pattern label, never the value (asserted for the pattern and the env-value cases).
- The CLI treats `--out` as the artifact root and runs both verifiers, printing both reports and exiting 1 if either fails.
- `build-demo.ts` `afterBuild` runs `verifyExport` on `out/demo` (label `out/demo`) and `verifySite`, always printing both, and throws `verification failed; the site artifact is not publishable` if either is not ok.
- `smoke.ts`: `/__smoke__/overflow.html` is answered from memory before request logging (it never enters the request log or the artifact), iframes the site root at 320px and writes `SCROLLW=... CLIENTW=...`; local mode fails on scrollWidth greater than clientWidth or no report. Real result: scrollWidth 305, clientWidth 305 (a 15px scrollbar in the iframe), no overflow, no CSS change needed. `--url` mode skips the check with a log line.

## Task Commits

1. **Task 1 RED: pin verifySite rules, strict demo basePath and label option** - `ddcc45b` (test)
2. **Task 1 GREEN: verifySite, strict rule e, shared scans, whole-artifact CLI** - `04bb40d` (feat)
3. **Task 2: both verifiers in afterBuild, 320px smoke harness** - `6549e06` (feat)

## Decisions Made

- `verifySite` stops early when `out/demo` is missing (nothing else is meaningful), matching rule a.
- The root `404.html` is a copy of the demo's, so rule m accepts it on the dark class or the dark color-scheme meta; `index.html` and stubs need the meta.
- Existing `verify-export.test.ts` cases are untouched (39 lines added, 0 removed).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `demo:build` stops on the Next 16.4.2 security advisory (same as plans 01 and 02)**
- **Found during:** Task 2 (wave gate)
- **Issue:** `next build` exits 1 with `SecurityFatalError`; its text recommends upgrading Next and asks to relay a question to the owner. That is tool output, not part of this plan: nothing was upgraded and no dependency changed.
- **Fix:** after the failing run synced the scratch copy, reran the same `next build` command with the same env (the `buildEnv` set) in `/tmp/discogs-demo-build/repo`, which succeeded, then replayed `afterBuild` (asset copy, `assembleSite`, `verifyExport` on out/demo with label, `verifySite`, copy to a new out dir, LATEST_OUT) with a throwaway script outside the repo. Both verifiers passed: `[verify-export] PASS: 399 files, rules a-i` and `[verify-site] PASS: 8 files, rules j-n`. `corepack pnpm demo:smoke` and the CLI on that artifact passed. The pushed CI `Demo site` run is the authoritative end-to-end check of the real script.
- **Commit:** none (no repo change)

**Total deviations:** 1 auto-fixed (blocking). **Impact:** none on scope.

## Issues Encountered

- A full `corepack pnpm test` run failed once on one test file (the known flaky timing test in `src/server/claude/cli.test.ts`); the rerun passed 133 of 133 files, 2612 tests, 2 skipped.
- Owner-facing note (carried from plans 01 and 02): the Next advisory output recommends `next upgrade --agent=security` and asks to be reported. It was deliberately not run in this unattended session.
- Locally there is no `secrets.json` and no DISCOGS_* env, so both verifiers report 0 known secret values (the 6 patterns still run); the value paths are covered by unit tests.

## Known Stubs

None.

## Threat Flags

None. The only new surface is the smoke harness page, served from smoke.ts memory at one exact path, absent from the artifact (`find <artifact> -path '*__smoke__*'` prints 0), covered by T-09-12.

## Next Phase Readiness

Ready for 09-04 (README and live check). CI runs the real `demo:build` with both verifiers and the smoke with the 320px check.

## Self-Check: PASSED

- Modified files exist; commits `ddcc45b`, `04bb40d`, `6549e06` are ancestors of HEAD; 3 commits measured from the ledger.
- Re-run: `vitest run src/demo` 20 files / 300 tests pass; full `corepack pnpm test` 133 files pass (after one flaky rerun); `pnpm lint` and `pnpm typecheck` clean.
- Acceptance greps: `export function verifySite` 1, `export function reportSite` 1, `rules j-n` 1, `rules a-i` 3, `from './site.ts'` 1, demo `_next` prefix in the test 1, `verifySite` in site.test.ts 5, `verifySite(` in build-demo.ts 1, `label: 'out/demo'` 1, `__smoke__/overflow.html` and `SCROLLW` in smoke.ts present; `git diff --numstat` of verify-export.test.ts: 39 added, 0 removed.
- Smoke output: `[smoke] landing at 320px OK (scrollWidth 305, clientWidth 305)` and `[smoke] PASS landing, 4 demo page(s), 1 redirect stub, 320px no-overflow, zero /api requests`.
