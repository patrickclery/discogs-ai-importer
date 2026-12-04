---
phase: 09-plyrix-style-landing-page
reviewed: 2026-12-03T00:00:00Z
depth: standard
files_reviewed: 16
files_reviewed_list:
  - .github/workflows/demo-pages.yml
  - README.md
  - landing/index.html
  - landing/landing.css
  - next.config.ts
  - scripts/demo/build-demo.ts
  - scripts/demo/site.ts
  - scripts/demo/smoke.ts
  - scripts/demo/verify-export.ts
  - scripts/landing/render-og.ts
  - src/demo/asset-urls.test.ts
  - src/demo/landing.test.ts
  - src/demo/next-config.test.ts
  - src/demo/ops/account.test.ts
  - src/demo/site.test.ts
  - src/demo/verify-export.test.ts
findings:
  critical: 0
  warning: 3
  info: 4
  total: 7
  necessity: 0
status: issues_found
---

# Phase 9: Code Review Report

**Reviewed:** 2026-12-03
**Depth:** standard
**Files Reviewed:** 16
**Status:** issues_found

## Summary

Reviewed the diff from 801885d to HEAD for the landing page, the site assembly module, the whole-site verifier, the smoke harness, the workflow, and the supporting tests. The site assembly, the stub generation (route allowlist regex, so no traversal or injection into the redirect target), the verifier rules j-n and the smoke server (traversal-guarded, loopback only, ephemeral port) are sound. I ran `src/demo/site.test.ts`, `landing.test.ts` and `verify-export.test.ts` locally: 91 tests pass. No security vulnerabilities or data-loss bugs were found. The findings below are robustness gaps in the verification tooling and the workflow; none breaks the deployed site today.

necessity-review.md was not assessed (no unreachable-guard findings surfaced).

## Warnings

### WR-01: Workflow jobs have no `timeout-minutes`

**File:** `.github/workflows/demo-pages.yml:19-76`
**Issue:** Neither the `build` nor the `deploy` job sets `timeout-minutes`. The build job runs `next build` and headless Chrome (smoke uses a 90 s per-page timeout and now loads 6+ pages plus the 320px harness). A hung Chrome or install step holds the single `pages` concurrency group (`cancel-in-progress: false`) for the 6 h default, blocking every later deploy.
**Fix:**
```yaml
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 20
  ...
  deploy:
    runs-on: ubuntu-latest
    timeout-minutes: 10
```

### WR-02: Verifier's script check misses common inline-handler shapes (rule k)

**File:** `scripts/demo/verify-export.ts:427`
**Issue:** `SCRIPT_RE = /<script\b|<[a-z][^>]*\son[a-z]+\s*=/i` requires whitespace before the `on...` attribute. `<svg/onload=...>` and `<img src=x/onerror=...>` (slash-separated attributes, valid HTML) do not match, and an attribute value containing `>` ends `[^>]*` early. Rule k's stated guarantee ("the artifact is script-free") is therefore weaker than documented. The landing page is hand-written and trusted, so this is a tripwire gap rather than an exploit, but the same tripwire is the only guard for the stubs and `index.html`.
**Fix:** Allow `/` as a separator and also reject `javascript:` URLs:
```ts
const SCRIPT_RE = /<script\b|<[a-z][^>]*[\s/"']on[a-z]+\s*=|javascript:/i;
```

### WR-03: URL check (rule m and rule e) only inspects double-quoted `src`/`href`

**File:** `scripts/demo/verify-export.ts:358, 519`
**Issue:** `/\s(?:src|href)="(\/[^"]*)"/g` ignores single-quoted and unquoted attributes, `srcset`, `action`, and `<meta http-equiv=refresh content="...url=...">` targets. A root page with `href='/other/'` or `href=/other/` passes the "under the site base" rule. Rule l covers stubs by byte-equality, but `index.html` has no such protection.
**Fix:** Match all quoting styles, for example `/\s(?:src|href|action|poster)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi`, and test each captured value that starts with `/`. Add a unit test for the single-quoted case.

## Info

### IN-01: `render-og.ts` can silently render the wrong frame

**File:** `scripts/landing/render-og.ts:16-20`
**Issue:** The `.replace(/<style>[\s\S]*?<\/style>/, ...)` is a no-op if the `<style>` tag ever gains an attribute or is moved. sharp then renders the animation start frame (the empty one) and the script still prints success and overwrites `landing/og.png`. Nothing checks that the committed `og.png` matches the current `preview.svg`, and the text uses system fonts, so the PNG depends on the fonts installed on the machine that ran it.
**Fix:** Throw if the replacement did not change the string (`if (svg === original) throw new Error('preview.svg has no <style> block to replace')`), and note the font dependency in the header comment.

### IN-02: `assembleSite` does not guard stub routes that collide with reserved names

**File:** `scripts/demo/site.ts:35-44, 120-124`
**Issue:** `checkStubRoute` accepts any lowercase segment path. A future `src/app/demo/page.demo.tsx` would yield the route `demo/`, and the stub loop would overwrite the moved demo's own `demo/index.html` with a redirect to itself; likewise a route named like a landing file stem. Rule l would not catch it (it compares the stub to `renderStub`, and `demo/demo/index.html` would exist). Hypothetical today (routes are upload, spines, settings).
**Fix:** In `stubRoutes`, reject routes whose first segment is `demo` or `_next`, and reject a stub whose target file already exists in `outDir`.

### IN-03: Redirect stubs drop the query string and hash

**File:** `scripts/demo/site.ts:61, 69`
**Issue:** The meta refresh target is a fixed path, so an old bookmark like `/discogs-ai-importer/settings/?discogs=connected` loses its query. Demo-only state, so harmless, but the README says the old addresses "redirect to the same pages".
**Fix:** Acceptable as is; optionally mention in the README that query strings are not carried over.

### IN-04: Workflow has no post-deploy check although `smoke.ts --url` exists

**File:** `.github/workflows/demo-pages.yml:74-96`, `scripts/demo/smoke.ts:11-14`
**Issue:** `smoke.ts` supports `--url` for a live deploy, but the `deploy` job never runs it, so a bad deploy (for example a custom-domain or base-path mismatch) is only caught by hand.
**Fix:** Add a final step to `deploy` running `node scripts/demo/smoke.ts --url "https://patrickclery.com/discogs-ai-importer/" --expect "spines/=cd-spines.heic"` (needs `actions/checkout` and Node in that job), or document why it is manual.

---

_Reviewed: 2026-12-03_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
