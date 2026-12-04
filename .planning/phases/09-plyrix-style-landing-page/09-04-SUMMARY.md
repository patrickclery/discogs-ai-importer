---
phase: 09-plyrix-style-landing-page
plan: 04
subsystem: infra
tags: [readme, github-pages, ci, deploy, live-check]
status: complete

requires:
  - phase: 09-plyrix-style-landing-page
    provides: "Plans 01-03: landing page, site artifact assembly, verifySite, smoke --url mode"
provides:
  - "README Demo section links the landing page and the demo at their patrickclery.com URLs and documents the old-address redirects"
  - "Workflow comments describe the site artifact (landing at root, demo under demo/, stubs); steps, permissions and pins unchanged"
  - "Fidelity test values use the new demo base /discogs-ai-importer/demo"
  - "Live deploy: Demo site run green for a46f5ff, landing page, demo, redirect stub and og.png served on patrickclery.com"
affects: [phase 09 verification, owner end-of-phase visual review]

actuals:
  tokens: 4000
  tasks: 2
  commits: 1
plan_head_before: 485590853063fcc26cd5adb0bd58ad6717fd04dd
plan_head_after: a46f5ff7cd72e8756abd1210ad4b598b291cc53d

tech-stack:
  added: []
  patterns:
    - "Deploy is the existing push-to-master Demo site workflow; live checks use a cache-busting query string against max-age=600"

key-files:
  created: []
  modified:
    - README.md
    - .github/workflows/demo-pages.yml
    - src/demo/asset-urls.test.ts
    - src/demo/ops/account.test.ts

key-decisions:
  - "Workflow changed in comments only; src/demo/workflow.test.ts still guards SHA pins, least-privilege permissions and no run: in the deploy job"
  - "The patrickclery.github.io repository was not touched; the project card keeps linking the landing page URL"

requirements-completed: [D1, D7]

coverage:
  - id: D1
    description: "patrickclery.com/discogs-ai-importer/ serves the landing page and the demo lives under /demo/, with old addresses redirecting"
    requirement: "D1"
    verification:
      - kind: command
        ref: "curl live root, demo/, demo/spines/, upload/ stub, og.png; node scripts/demo/smoke.ts --url https://patrickclery.com/discogs-ai-importer/"
        status: pass
    human_judgment: false
  - id: D7
    description: "README points at both URLs; workflow unchanged apart from comments; Demo site run for HEAD green"
    requirement: "D7"
    verification:
      - kind: command
        ref: "vitest run src/demo (300 passed), pnpm lint, gh run 47260782893 conclusion success"
        status: pass
    human_judgment: false
  - id: visual-likeness
    description: "Landing page matches the Plyrix page in structure and tone at desktop and 375px; old /upload/ lands on the demo in a browser"
    requirement: "D1"
    verification: []
    human_judgment: true
    rationale: "Visual likeness to another page is a judgement call; queued for the owner's end-of-phase review"
---

# Phase 09 Plan 04: README, workflow comments and live deploy Summary

**README now links the landing page and the demo on patrickclery.com, the workflow comments describe the combined site artifact, and master was pushed with the Demo site run green and every live check passing on the first attempt.**

## Performance

- **Duration:** about 6 min (local gate, push, 1 CI run, live checks)
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- README Demo section: "Project page" and "Try the demo in the browser" lines with the patrickclery.com URLs, the redirect note for `/upload/`, `/spines/`, `/settings/`, and updated build/smoke comments. The github.io demo link is gone.
- `.github/workflows/demo-pages.yml`: header, "Build demo export" and "Smoke-test" comments now describe the site artifact (landing, demo under `demo/`, stubs, rules a-i and j-n, 320px). No key, step, command, permission, trigger or pin changed.
- `src/demo/asset-urls.test.ts` BASE and `src/demo/ops/account.test.ts` connect URL use `/discogs-ai-importer/demo`.
- Deployed: pushed master, Demo site run for HEAD green, live site serving all four surfaces.

## Task Commits

1. **Task 1: README, workflow comments, fidelity values** - `a46f5ff` (docs)
2. **Task 2: deploy and live checks** - no source change; push of `4855908..a46f5ff` to origin/master, evidence below

## Deploy and live evidence

Local gate before the push: `pnpm lint`, `pnpm typecheck`, `pnpm test` (133 files, 2612 passed, 2 skipped) green; `pnpm demo:build` hit the known Next 16.4.2 SecurityFatalError advisory, so the same `next build` was rerun in `/tmp/discogs-demo-build/repo` and the afterBuild steps replayed with a throwaway script (`[verify-export] PASS: 399 files, rules a-i`, `[verify-site] PASS: 8 files, rules j-n`); `pnpm demo:smoke` printed `[smoke] PASS landing, 4 demo page(s), 1 redirect stub, 320px no-overflow, zero /api requests`. The advisory's upgrade text was treated as tool output; nothing was upgraded.

CI run: https://github.com/patrickclery/discogs-ai-importer/actions/runs/47260782893 (commit `a46f5ff`), build and deploy jobs both green, conclusion `success`. No fix cycle was needed.

Live checks (against https://patrickclery.com/discogs-ai-importer/, query string `?cb=<epoch>`, all passed on attempt 1 at 03:40:56 UTC, so the site was already serving the landing page when first polled right after the run finished):

| Check | Result |
|-------|--------|
| `/` | 200, contains "Add a whole stack of CDs to Discogs with one photo." |
| `/demo/` | 200, contains "/discogs-ai-importer/demo/_next/" |
| `/demo/spines/` | 200 `text/html; charset=utf-8` |
| `/upload/` | 200, contains "The demo has moved" |
| `/og.png` | 200 `image/png` |
| `node scripts/demo/smoke.ts --url https://patrickclery.com/discogs-ai-importer/ --expect "spines/=cd-spines.heic" --expect "settings/=demo-user"` | `[smoke] PASS landing, 4 demo page(s), 1 redirect stub, zero /api requests` (landing, `/`, `settings/`, `spines/`, `upload/`, stub `upload/` all OK; no 320px in `--url` mode) |

`git status -sb` after the push: `## master...origin/master` (level). `git -C patrickclery.github.io status --porcelain` printed nothing before and after; nothing was written there.

## Human check (queued, not waited on)

Open https://patrickclery.com/discogs-ai-importer/ beside https://patrickclery.com/plyrix/ at desktop width and 375px, click "Try the live demo", and open https://patrickclery.com/discogs-ai-importer/upload/. Expect the same structure and tone as the Plyrix page, dark slate with lime accents, no horizontal scroll on the phone, the demo at `/discogs-ai-importer/demo/upload/`, and the old `/upload/` landing on the demo. This is for the owner's end-of-phase review.

## Deviations from Plan

None - plan executed exactly as written. (The local `demo:build` advisory failure is the documented known quirk, handled with the scratch-copy rerun and replay; CI ran the real script end to end.)

## Known Stubs

None.

## Issues Encountered

Only the local-only Next 16.4.2 advisory described above; CI was unaffected.

## Next Phase Readiness

Phase 09 has all four plans complete. Ready for phase verification and the owner's visual comparison with the Plyrix page.

## Self-Check: PASSED

- README.md, workflow, both test files exist and contain the planned values (acceptance greps all returned the expected counts).
- Commit `a46f5ff` is an ancestor of HEAD and pushed to origin/master.
- Demo site run 47260782893 concluded success; live checks passed.
