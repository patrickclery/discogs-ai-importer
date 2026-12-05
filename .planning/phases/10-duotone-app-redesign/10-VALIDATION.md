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

Filled in by the planner and executor per plan. Contract-area map:

| Contract area | Test Type | Automated Command | File Exists | Status |
|---------------|-----------|-------------------|-------------|--------|
| Tokens, contrast, landing parity, `cn` keeps text-heading | unit | `corepack pnpm vitest run src/app/globals-css.test.ts` | rewrite W1 | ⬜ pending |
| Layout/demo parity, no next/font, themeColor | unit | `corepack pnpm vitest run src/app/demo-parity.test.ts` | ❌ W0 (W1) | ⬜ pending |
| Primitive variants | unit | `corepack pnpm vitest run src/components/duotone-variants.test.ts src/components/featured-surfaces.test.ts` | rename W2 | ⬜ pending |
| Header | unit | `corepack pnpm vitest run src/components/app-header.test.ts` | rewrite W2 | ⬜ pending |
| Spines cards, filters, tabs | unit | `corepack pnpm vitest run src/components/compact-spine-card.test.ts src/components/review-status-filter.test.ts src/components/spines-view.test.ts src/components/spines-filter-bar.test.ts` | edit W2 | ⬜ pending |
| Dialogs | unit | `corepack pnpm vitest run src/components/bulk-import-dialog.test.ts src/components/duplicate-import-dialog.test.ts` | edit W2 | ⬜ pending |
| Terminal identity removed | unit | `corepack pnpm vitest run src/components/terminal-touches.test.ts src/components/markdown-touches.test.ts` | rewrite W3 | ⬜ pending |
| Repo-wide bans + copy renames + no img filters | unit | `corepack pnpm vitest run src/app/duotone-guards.test.ts` | ❌ W0 (W3) | ⬜ pending |
| Demo export rules | integration | `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE corepack pnpm demo:build` | ✅ | ⬜ pending |
| Demo smoke incl. app pages at 320px | e2e | `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE corepack pnpm demo:smoke` | extend W3 | ⬜ pending |
| Live build without network fonts | build | `NEXT_DIST_DIR=.next/verify corepack pnpm build` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/app/demo-parity.test.ts` — new (W1)
- [ ] landing-parity block + `cn` assertion in `src/app/globals-css.test.ts` (W1)
- [ ] `src/components/duotone-variants.test.ts` via `git mv` of `mocha-variants.test.ts` (W2)
- [ ] `src/app/duotone-guards.test.ts` — new (W3)
- [ ] `scripts/demo/smoke.ts` 320px check for the three app demo pages (W3)

No framework install needed.

---

## Manual-Only Verifications

| Behavior | Why Manual | Test Instructions |
|----------|------------|-------------------|
| Visual hierarchy, focal points, spine photos true colour | Human judgement | Open `/upload`, `/spines` (full + compact, orphan, failed import, bulk selection), `/settings` at 1280, 768 and 320px |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 20s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
