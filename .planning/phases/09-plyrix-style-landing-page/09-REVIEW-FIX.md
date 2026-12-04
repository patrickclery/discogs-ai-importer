---
phase: 09-plyrix-style-landing-page
fixed_at: 2026-12-03T00:00:00Z
review_path: .planning/phases/09-plyrix-style-landing-page/09-REVIEW.md
iteration: 1
findings_in_scope: 3
fixed: 3
skipped: 0
status: all_fixed
---

# Phase 9: Code Review Fix Report

**Fixed at:** 2026-12-03
**Source review:** .planning/phases/09-plyrix-style-landing-page/09-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 3
- Fixed: 3
- Skipped: 0

Verification ran in the main checkout (worktrees are disabled for this project): `corepack pnpm exec vitest run src/demo` (312 tests pass), `corepack pnpm lint` and `corepack pnpm typecheck` all pass. A `NEXT_PUBLIC_DEMO=1` build was not run locally (known local Next advisory quirk); the `Demo site` CI run is the authoritative build check.

## Fixed Issues

### WR-01: Workflow jobs have no `timeout-minutes`

**Files modified:** `.github/workflows/demo-pages.yml`
**Commit:** 796fcda
**Applied fix:** Added `timeout-minutes: 20` to the `build` job and `timeout-minutes: 10` to the `deploy` job. Permissions, action pins and steps are unchanged; `src/demo/workflow.test.ts` stays green.

### WR-02: Verifier's script check misses common inline-handler shapes (rule k)

**Files modified:** `scripts/demo/verify-export.ts`, `src/demo/site.test.ts`
**Commit:** 649bb53 (shared with WR-03, the two fixes share one helper and its tests)
**Applied fix:** The loose `SCRIPT_RE` now also accepts `/` and a closing quote before `on*=`. A new quote-aware tag and attribute parser (`htmlTags`) backs `hasScript`, which also rejects any `on*` attribute (so a `>` inside a quoted value no longer hides a handler) and `javascript:` / `vbscript:` URLs in URL attributes, after stripping whitespace and decoding numeric entities. Tests cover `<svg/onload=`, `<img src=x/onerror=`, quoted and newline-split handlers, `javascript:` in double, single and unquoted attributes, entity and tab obfuscation, and a no-false-positive case (prose, `data:,` icon).

### WR-03: URL check (rule m and rule e) only inspects double-quoted `src`/`href`

**Files modified:** `scripts/demo/verify-export.ts`, `src/demo/site.test.ts`, `src/demo/verify-export.test.ts`
**Commit:** 649bb53
**Applied fix:** Rules e and m now share `rootRelativeUrls`, which reads `href`, `src`, `action`, `formaction`, `poster`, `data`, `background` and `xlink:href` in double-quoted, single-quoted, unquoted and spaced forms, every `srcset` / `imagesrcset` candidate, and the `url=` target of `<meta http-equiv="refresh">`. HTML comments and inline script bodies are ignored so JavaScript text is not read as markup. Tests cover each shape for rule m and rule e, protocol-relative `//host`, that a meta refresh into `/discogs-ai-importer/demo/` stays allowed (as the generated stubs use), and that the real `landing/index.html` plus the generated stubs pass `verifySite`.

---

_Fixed: 2026-12-03_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
