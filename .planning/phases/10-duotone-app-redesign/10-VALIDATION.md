---
phase: "10"
slug: "duotone-app-redesign"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-04"
---

# Phase 10 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Source: `10-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.0.5 (node env, `pool: forks`) |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `corepack pnpm vitest run <owned test files>` |
| **Full suite command** | `corepack pnpm test && corepack pnpm typecheck && corepack pnpm lint` |
| **Estimated runtime** | ~15 seconds (full suite); demo gates ~15 s more |

---

## Sampling Rate

- **After every task commit:** scoped `corepack pnpm vitest run <owned tests>` + `corepack pnpm lint`
- **After every plan wave:** full suite command; after W1 also `NEXT_DIST_DIR=.next/verify corepack pnpm build`
- **Before `/gsd-verify-work`:** full suite green, live verify build, `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE corepack pnpm demo:build` and `... demo:smoke`
- **Max feedback latency:** 20 seconds

---

## Per-Task Verification Map

Filled in by the planner (11 plans, 4 waves: W1 = 10-01; W2 = 10-02, 10-03, 10-04; W3 = 10-05, 10-06, 10-07, 10-08, 10-09, 10-10; W4 = 10-11). Contract-area map:

| Contract area | Plan / task | Test Type | Automated Command | File Exists | Status |
|---------------|-------------|-----------|-------------------|-------------|--------|
| Tokens, build, demo export (tracer) | 10-01 T1 | build + e2e | `corepack pnpm typecheck && corepack pnpm lint && env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE NEXT_DIST_DIR=.next/verify corepack pnpm build && env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE corepack pnpm demo:build && env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE corepack pnpm demo:smoke` | ✅ | ⬜ pending |
| Tokens, contrast, landing parity, `cn` keeps text-heading | 10-01 T2 | unit | `corepack pnpm exec vitest run src/app/globals-css.test.ts` | rewrite | ⬜ pending |
| Layout/demo parity, no next/font, themeColor | 10-01 T2 | unit | `corepack pnpm exec vitest run src/app/demo-parity.test.ts` | ❌ new (10-01) | ⬜ pending |
| Control primitives (Button `px-4 sm:px-6` per D-25, Badge, Input, Select, Checkbox, Radio, Toggle, Field) and their source guard | 10-02 T1-T2 | unit | `corepack pnpm exec vitest run src/components/duotone-variants.test.ts` | rename (10-02, exists from the end of T1) | ⬜ pending |
| Surface primitives (Card, Alert, Dialog, Menu, Tooltip, Sonner, Skeleton) and the bulk bar | 10-03 T1-T2 | unit | `corepack pnpm exec vitest run src/components/duotone-surfaces.test.ts src/components/featured-surfaces.test.ts src/components/compact-spine-card.test.ts` | ❌ new duotone-surfaces (10-03) | ⬜ pending |
| Header (D-24), nav link; 320px smoke for landing + /demo/upload/ | 10-04 T1 | unit + e2e | `corepack pnpm exec vitest run src/components/app-header.test.ts` and `... demo:smoke` | rewrite / extend (10-04) | ⬜ pending |
| Page title blocks, loading skeletons | 10-04 T2 | build + grep gates | `corepack pnpm typecheck` and the plan's grep gates | ✅ | ⬜ pending |
| Upload surfaces | 10-05 T1-T2 | unit + e2e | `corepack pnpm exec vitest run src/components/rescan-button.test.ts` and `... demo:smoke` | ✅ | ⬜ pending |
| Spine cards, crops, fields | 10-06 T1-T2 | unit | `corepack pnpm exec vitest run src/components/compact-spine-card.test.ts src/components/spine-action-menu.test.ts` | edit | ⬜ pending |
| Spines filter bar, tabs, page, photo-section offset (D-25) | 10-07 T1-T2 | unit | `corepack pnpm exec vitest run src/components/review-status-filter.test.ts src/components/spines-filter-bar.test.ts src/components/spines-view.test.ts` | edit | ⬜ pending |
| Matches, import, notices, candidate-list D-21 labels | 10-08 T1-T2 | unit | `corepack pnpm exec vitest run src/components/discogs-matches.test.ts src/components/compact-spine-card.test.ts src/lib` | ✅ | ⬜ pending |
| Dialogs, Keep one copy, Search releases | 10-09 T1-T2 | unit | `corepack pnpm exec vitest run src/components/bulk-import-dialog.test.ts src/components/duplicate-import-dialog.test.ts` | edit | ⬜ pending |
| Settings cards, fields, wells | 10-10 T1-T2 | build + grep gates | `corepack pnpm typecheck` and the plan's grep gates | ✅ | ⬜ pending |
| Terminal identity removed | 10-11 T1 | unit | `corepack pnpm exec vitest run src/components/terminal-touches.test.ts src/components/markdown-touches.test.ts` | rewrite (10-11) | ⬜ pending |
| Repo-wide bans + copy renames + no img filters + no shelf.webp | 10-11 T2 | unit | `corepack pnpm exec vitest run src/app/duotone-guards.test.ts` | ❌ new (10-11) | ⬜ pending |
| Demo export rules | 10-11 T3 | integration | `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE corepack pnpm demo:build` | ✅ | ⬜ pending |
| Demo smoke incl. all app pages at 320px | 10-11 T3 | e2e | `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE corepack pnpm demo:smoke` | extend (10-11) | ⬜ pending |
| Live build without network fonts | 10-01 T1, 10-11 T3 | build | `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE NEXT_DIST_DIR=.next/verify corepack pnpm build` | ✅ | ⬜ pending |

Known red between waves: after W2 and W3 only `src/components/terminal-touches.test.ts` and `src/components/markdown-touches.test.ts` (rewritten by 10-11). After W1 and W4 the full suite is green.

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/app/demo-parity.test.ts` — new (10-01)
- [ ] landing-parity block + `cn` assertion in `src/app/globals-css.test.ts` (10-01)
- [ ] `src/components/duotone-variants.test.ts` via `git mv` of `mocha-variants.test.ts` (10-02 T1)
- [ ] `src/components/duotone-surfaces.test.ts` — new (10-03)
- [ ] `scripts/demo/smoke.ts` 320px harness over a fixed route list: landing + `/demo/upload/` (10-04), then `/demo/spines/` and `/demo/settings/` (10-11)
- [ ] `src/app/duotone-guards.test.ts` — new (10-11)

No framework install needed.

---

## Manual-Only Verifications

| Behavior | Why Manual | Test Instructions |
|----------|------------|-------------------|
| Visual hierarchy, focal points, spine photos true colour | Human judgement | Rebuild the Docker instance on :4017 (never port 3000), then open `/upload`, `/spines` (full + compact, orphan, failed import, bulk selection), `/settings` at 1280, 768 and 320px |
| Backstop B1: longest uppercase labels at 320px | Clipping is visual; smoke only proves no page-level scroll | At 320px check `Import {n} selected` in the bulk bar, `Retry all failed` in the filter bar and `Disconnect Discogs` in the Discogs card are fully visible |
| Backstop B2: grid gap and compact subgrid at 1, 2, many cards | Alignment is visual | On `/spines` compact layout with 1, 2 and many cards at 1280, 768 and 320px, rows line up across neighbouring cards |
| Header below 640px | UI-SPEC D-24 owner-delegate amendment (measured: spec nav 259-279px wide vs 257px available) | At 320px the header wraps like the landing header and scrolls away; from 640px it is the sticky 64px row |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 20s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
