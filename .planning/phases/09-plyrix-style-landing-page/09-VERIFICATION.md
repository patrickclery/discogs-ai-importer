---
phase: 09-plyrix-style-landing-page
verified: 2026-12-03T22:05:00Z
status: human_needed
score: 7/8 must-haves verified
covered_files:
  - ".github/workflows/demo-pages.yml"
  - ".planning/phases/09-plyrix-style-landing-page/09-01-PLAN.md"
  - ".planning/phases/09-plyrix-style-landing-page/09-01-SUMMARY.md"
  - ".planning/phases/09-plyrix-style-landing-page/09-02-PLAN.md"
  - ".planning/phases/09-plyrix-style-landing-page/09-02-SUMMARY.md"
  - ".planning/phases/09-plyrix-style-landing-page/09-03-PLAN.md"
  - ".planning/phases/09-plyrix-style-landing-page/09-03-SUMMARY.md"
  - ".planning/phases/09-plyrix-style-landing-page/09-04-PLAN.md"
  - ".planning/phases/09-plyrix-style-landing-page/09-04-SUMMARY.md"
  - "README.md"
  - "landing/index.html"
  - "landing/landing.css"
  - "landing/og.png"
  - "landing/preview.svg"
  - "next.config.ts"
  - "scripts/demo/build-demo.ts"
  - "scripts/demo/site.ts"
  - "scripts/demo/smoke.ts"
  - "scripts/demo/verify-export.ts"
  - "scripts/landing/render-og.ts"
  - "src/demo/asset-urls.test.ts"
  - "src/demo/landing.test.ts"
  - "src/demo/next-config.test.ts"
  - "src/demo/ops/account.test.ts"
  - "src/demo/site.test.ts"
  - "src/demo/verify-export.test.ts"
  - "src/demo/workflow.test.ts"
covered_digest: "v4:sha256:dbd149c43a9b853f95d3755b6bf1e7e89b3c784bfdc7cdb392fc54926a81fc2b"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Open https://patrickclery.com/discogs-ai-importer/ beside https://patrickclery.com/plyrix/ at desktop width and at about 375px."
    expected: "Same structure and tone as the Plyrix page (centred hero with headline, lead, buttons and the graphic, short sections under plain headings, two compare cards, link cards, small footer). Dark slate with lime accents, no horizontal scroll on the phone."
    why_human: "'In the style of the Plyrix page' is a visual judgement. Structure, copy, tokens and layout rules were checked against the UI-SPEC by machine; whether the result reads as the same style cannot be."
  - test: "Look at the hero graphic on a phone-width screen (375px or 320px)."
    expected: "Decide whether the step titles and spine text in the graphic are legible enough, or whether a phone variant of preview.svg is wanted."
    why_human: "The UI review measured the graphic at about 0.3x on phones, so its text renders around 5 to 6px. It is a polish decision (the 'How it works' list carries the same content), not a contract breach."
---

# Phase 9: Plyrix-style landing page Verification Report

**Phase Goal:** `patrickclery.com/discogs-ai-importer/` opens on a real landing page in the style of the Plyrix page (`patrickclery.com/plyrix/`), built around the three-step graphic (take a photo of the CD spines, process it with AI, import into your Discogs library), and the interactive demo lives at its own URL on patrickclery.com that the landing page links to
**Verified:** 2026-12-03
**Status:** human_needed
**Re-verification:** No, initial verification

## Goal Achievement

Everything that a machine can check holds, against the code and the live site. The one thing left is the visual "in the style of Plyrix" judgement, which the goal states and which only a person can make.

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | The site root opens on a real landing page, not the demo | VERIFIED | Live `/discogs-ai-importer/` returns 200 `text/html`, h1 "Add a whole stack of CDs to Discogs with one photo.", h2s How it works / One photo, not one album at a time / What the demo is / Run it yourself / Get started. Byte-identical (`cmp`) to `landing/index.html`. No `<script>`, only 5 absolute URLs (repo, repo#readme, patrickclery.com, canonical, og.png). |
| 2 | The landing page is in the Plyrix style (structure, tone, palette) | UNCERTAIN (human) | Structure matches the Plyrix model: centred hero, short sections, compare cards, link cards, footer; `landing.css` has the UI-SPEC tokens and `prefers-reduced-motion`. Plyrix live has the same shape (h1 plus plain h2 sections). Whether it reads as the same style is a visual call. See Human Verification. |
| 3 | The page is built around the three-step graphic | VERIFIED | Hero `<img src="/discogs-ai-importer/preview.svg" width="960" height="540" fetchpriority="high">` with the graphic's own alt text. `landing/preview.svg` is byte-identical to `patrickclery.github.io/public/images/discogs-ai-importer-preview.svg`, contains its `prefers-reduced-motion` still. Live `/preview.svg` is 200 `image/svg+xml` and identical to the repo copy. The three steps (Take a photo / Let AI read it / Add to Discogs) are in the "How it works" `<ol>`. |
| 4 | The demo lives at its own URL on patrickclery.com | VERIFIED | `next.config.ts:44` `DEMO_BASE_PATH = '/discogs-ai-importer/demo'`. Live `/demo/`, `/demo/spines/`, `/demo/upload/`, `/demo/settings/` all 200 `text/html`; assets are under `/discogs-ai-importer/demo/_next/`; the demo's banner text ("simulated. Changes reset when you reload.") is present. |
| 5 | The landing page links to the demo | VERIFIED | `landing/index.html` has `href="/discogs-ai-importer/demo/"` three times (header "Demo", hero "Try the live demo", "Get started" card). Live smoke confirms landing, then demo pages load. |
| 6 | Old demo deep links keep working | VERIFIED | Live `/upload/`, `/spines/`, `/settings/` return 200 stubs (904, 904, 912 bytes): meta refresh to `/discogs-ai-importer/demo/<route>`, `noindex`, canonical to the new URL, visible "Open the demo" link and path text. Live smoke "stub upload/ OK" follows the redirect and lands on the demo. |
| 7 | The artifact is verified before publishing, and cannot silently false-pass (D2, D3, D4) | VERIFIED | `build-demo.ts:233-251` runs `assembleSite`, `verifyExport` on `out/demo` (rules a-i) and `verifySite` (rules j-n), and throws if either fails. CI run 47261897134 (50d76c1): `[verify-export] PASS: 399 files, rules a-i`, `[verify-site] PASS: 8 files, rules j-n`, `[smoke] landing at 320px OK (scrollWidth 305, clientWidth 305)`, all demo pages OK, stub OK, zero `/api`. Local `vitest run src/demo`: 20 files, 314 tests pass. |
| 8 | og.png social preview, README and deploy (D5, D7) | VERIFIED | Live `/og.png` is 200 `image/png`, 1200x675, byte-identical to `landing/og.png`; Open Graph and Twitter-card tags are in the head. README lines 7 and 9 link the landing page and `/demo/`. Workflow: build job `contents: read`, only the deploy job has `pages: write` and `id-token: write`, `timeout-minutes` 20 and 10, SHA pins unchanged (guarded by `workflow.test.ts`). Demo site runs for `50d76c1` and `a46f5ff` succeeded; run 47262538071 for HEAD `bee38a3` completed `success`. |

**Score:** 7/8 truths verified, 1 needs a human (truth 2). 0 present-but-behavior-unverified.

The coincidental-reliance check found nothing to flag: the 320px result comes from a measured browser run on the real artifact, and the redirect from a real browser load in smoke, not from a fixture.

### Decision IDs D1-D7 (from 09-RESEARCH.md; the repo has no REQUIREMENTS.md)

| ID | Decision | Status | Evidence |
|----|----------|--------|----------|
| D1 | Demo `basePath` / `NEXT_PUBLIC_BASE_PATH` = `/discogs-ai-importer/demo` | SATISFIED | `next.config.ts:44,48,52`; `next-config.test.ts`, `asset-urls.test.ts`, `ops/account.test.ts` assert the new base; no stray old-base `/discogs-ai-importer/(upload\|spines\|settings)` left in `src`. Live demo assets are under `/demo/_next/`. |
| D2 | Build assembles landing at root, export under `demo/`, stubs, root 404 | SATISFIED | `scripts/demo/site.ts` `assembleSite` (refuses a second run, validates before moving); called at `build-demo.ts:233`. Live layout matches (root, `/demo/`, stubs, `/404.html`). |
| D3 | `verify-export` accepts the new layout and fails the wrong ones | SATISFIED | `verifySite` rules j-n, strict demo base for rule e, whole-artifact CLI; `site.test.ts` and `verify-export.test.ts` pass; WR-02/WR-03 hardening is in HEAD. |
| D4 | `smoke.ts` loads landing, demo pages, one stub, 320px, no `/api` | SATISFIED | I ran `node scripts/demo/smoke.ts --url https://patrickclery.com/discogs-ai-importer/ --expect "spines/=cd-spines.heic" --expect "settings/=demo-user"`: landing OK, `/`, `settings/`, `spines/`, `upload/`, stub `upload/` OK, `PASS ... zero /api requests` (320px is skipped in `--url` mode by design; the CI run measured it, 305/305). |
| D5 | `landing/index.html`, `landing.css`, `preview.svg`, `og.png` exist and match the UI-SPEC | SATISFIED | All four present and served identically live; copy matches the UI-SPEC (UI review: copy 4/4). |
| D6 | Landing content test | SATISFIED | `src/demo/landing.test.ts` (headline, links, 3 steps and 4+4 rows, no script or third-party URL, og.png size) passes. |
| D7 | Workflow, README, deploy and live checks | SATISFIED | See truth 8. The `patrickclery.github.io` repo is untouched by this phase (last commit predates it). |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `scripts/demo/site.ts` | Constants, stub rendering, `assembleSite` | VERIFIED | Exists, substantive, imported by `build-demo.ts`, `verify-export.ts`, `smoke.ts`, tests. |
| `next.config.ts` | Demo basePath moved | VERIFIED | `const DEMO_BASE_PATH = '/discogs-ai-importer/demo';` |
| `landing/index.html`, `landing.css`, `preview.svg`, `og.png` | Complete landing page | VERIFIED | Served live and byte-identical to the repo. |
| `src/demo/site.test.ts`, `landing.test.ts`, `verify-export.test.ts` | Unit coverage | VERIFIED | Pass (314 tests in `src/demo`). |
| `scripts/demo/verify-export.ts` | `verifySite`, strict rule e, CLI | VERIFIED | Wired from `build-demo.ts:236,245`. |
| `scripts/demo/smoke.ts` | 320px check and `--url` mode | VERIFIED | CI log shows the 320px measurement; `--url` mode run by me. |
| `README.md`, `.github/workflows/demo-pages.yml` | New URLs, comments, timeouts | VERIFIED | As above. |
| `scripts/landing/render-og.ts` | One-off og.png renderer | VERIFIED | Present; its output `og.png` is 1200x675 PNG. Not run in CI by design. |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `build-demo.ts` | `site.ts` | `assembleSite(outDir, landing, demoPageRoutes(root))` at line 233 | WIRED |
| `build-demo.ts` | `verify-export.ts` | `verifyExport` on `out/demo`, `verifySite` on `out` (lines 236, 245) | WIRED |
| `smoke.ts` | `site.ts` | imports the site constants and `stubRoutes` | WIRED |
| Workflow | `build-demo.ts` / `smoke.ts` | `build-demo.ts --in-place`, `smoke.ts --out out` (guarded by `workflow.test.ts`) | WIRED |
| Landing page | demo | three `/discogs-ai-importer/demo/` links | WIRED |
| README | live site | lines 7 and 9 | WIRED |

### Data-Flow Trace (Level 4)

Not applicable: the landing page is static HTML with no dynamic data. The demo's data flow was out of scope for this phase (it only moved), and live smoke confirms its pages render with the sample photo and demo user and make zero `/api` requests.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Live site serves all surfaces | `curl` with `?cb=` on `/`, `/demo/`, `/demo/spines/`, `/demo/upload/`, `/demo/settings/`, `/upload/`, `/spines/`, `/settings/`, `/og.png`, `/preview.svg`, `/landing.css`, `/404.html` | all 200 with the right content types; a made-up path returns 404 | PASS |
| Live files equal repo files | `cmp` on index.html, landing.css, og.png, preview.svg | all identical | PASS |
| Live smoke | `node scripts/demo/smoke.ts --url https://patrickclery.com/discogs-ai-importer/ --expect ... --expect ...` | `PASS landing, 4 demo page(s), 1 redirect stub, zero /api requests` | PASS |
| Unit tests | `corepack pnpm exec vitest run src/demo` | 20 files, 314 passed | PASS |
| Lint, types | `corepack pnpm lint`, `corepack pnpm typecheck` | clean | PASS |
| Deploy | `gh run` for `50d76c1`, `a46f5ff`, `bee38a3` | all `success` | PASS |

### Probe Execution

No `probe-*.sh` scripts exist or are declared by the plans. The equivalent runnable checks are the verifier and smoke scripts above.

### Requirements Coverage

The repo has no `.planning/REQUIREMENTS.md`; the ROADMAP says "Requirements: TBD". The plans' decision IDs D1-D7 are accounted for in the table above. No ORPHANED requirements.

### Anti-Patterns Found

None. No `TBD`, `FIXME` or `XXX` in the phase's changed source, landing or script files. No stubs: the landing page is full content and every file is wired. Code review findings WR-01 to WR-03 were fixed (796fcda, 649bb53). Security audit (09-SECURITY.md): 20 of 20 threats closed.

### Human Verification Required

1. **Visual likeness to the Plyrix page.** Open `https://patrickclery.com/discogs-ai-importer/` beside `https://patrickclery.com/plyrix/` at desktop width and at about 375px. Expect the same structure and tone, dark slate with lime accents, and no horizontal scroll on the phone. Why human: "in the style of" is a judgement.
2. **Phone legibility of the hero graphic (optional polish).** The UI review (09-UI-REVIEW.md, 21/24) found the graphic's text renders at roughly 5 to 6px on phones, plus about 80px of empty band at the bottom of the SVG and a 28px-tall wordmark touch target. These are WARNINGs for the owner to decide on, not goal failures.

Not for a human: redirect behavior of the old links (verified by the live smoke run), the 320px overflow (measured in CI), and the live URLs (checked by curl).

### Gaps Summary

No gaps. Every machine-checkable part of the goal holds on the code and the live site. The status is `human_needed` only because the goal's "in the style of the Plyrix page" needs the owner's eye. The card link change on patrickclery.com is a deferred item in CONTEXT, not a gap.

---

_Verified: 2026-12-03_
_Verifier: Claude (gsd-verifier)_
