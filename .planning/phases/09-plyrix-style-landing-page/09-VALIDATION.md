---
phase: "09"
slug: "plyrix-style-landing-page"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-03"
---

# Phase 09 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Source: `09-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.0.5 (node environment) |
| **Config file** | `vitest.config.ts` (`include: ['src/**/*.test.ts']`) |
| **Quick run command** | `corepack pnpm exec vitest run src/demo` |
| **Full suite command** | `corepack pnpm test` |
| **Static checks** | `corepack pnpm lint`, `corepack pnpm typecheck` |
| **End-to-end** | `corepack pnpm demo:build && corepack pnpm demo:smoke` |
| **Estimated runtime** | ~3 s quick, ~11 s full, a few minutes end-to-end |

---

## Sampling Rate

- **After every task commit:** Run `corepack pnpm exec vitest run src/demo` and `corepack pnpm lint`
- **After every plan wave:** Run `corepack pnpm test`, `corepack pnpm typecheck`, and `corepack pnpm demo:build && corepack pnpm demo:smoke`
- **Before `/gsd-verify-work`:** Full suite green, a green `Demo site` run on master, then the live URL checks
- **Max feedback latency:** 15 seconds for unit checks

---

## Per-Task Verification Map

The phase has no requirement IDs; D1–D7 are the deliverable IDs from `09-RESEARCH.md` (D5 landing files, D6 landing content test, D7 workflow + README + deploy). Task IDs filled in by the planner: `09-PP-Tn` = plan PP, task n.

| Deliverable | Task(s) | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|---------|----------|-----------|-------------------|-------------|--------|
| D1 | 09-01-T1, 09-04-T1 | Demo config `basePath` and `NEXT_PUBLIC_BASE_PATH` are `/discogs-ai-importer/demo` | unit | `corepack pnpm exec vitest run src/demo/next-config.test.ts src/demo/asset-urls.test.ts src/demo/ops/account.test.ts` | ✅ | ✅ green |
| D2 | 09-01-T1, 09-01-T2 | Site assembly: export moved under `demo/`, landing copied, one stub per non-root route, root `404.html` | unit | `corepack pnpm exec vitest run src/demo/site.test.ts` | ✅ | ✅ green |
| D3 | 09-03-T1, 09-03-T2 | `verifyExport` on the demo and `verifySite` on the whole artifact | unit | `corepack pnpm exec vitest run src/demo/site.test.ts src/demo/verify-export.test.ts` | ✅ | ✅ green |
| D4 | 09-01-T1, 09-03-T2 | Landing, demo pages under `demo/`, one stub, 320px no-overflow, no `/api` request, nothing outside the site base | e2e | `corepack pnpm demo:build && corepack pnpm demo:smoke` | ✅ extend | ✅ green (unit gate in workflow.test.ts; e2e run in CI, manual locally) |
| D5, D6 | 09-01-T1, 09-02-T1, 09-02-T2 | Landing content, head metadata, no script or external font, `og.png` 1200x675, graphic present | unit | `corepack pnpm exec vitest run src/demo/landing.test.ts` | ✅ | ✅ green |
| D7 (README) | 09-04-T1 | README links the landing page and the demo at `patrickclery.com` | unit/grep | `grep -c "patrickclery.com/discogs-ai-importer/demo/" README.md` | ✅ | ✅ green |
| D7 (deploy) | 09-04-T1, 09-04-T2 | Workflow still valid; deploy succeeds; live URLs serve the right pages | unit + live | `corepack pnpm exec vitest run src/demo/workflow.test.ts`; `gh run list --workflow demo-pages.yml --branch master --commit "$(git rev-parse HEAD)" --limit 1 --json conclusion`; `curl` checks; `node scripts/demo/smoke.ts --url https://patrickclery.com/discogs-ai-importer/ ...` | ✅ | ✅ green (workflow unit); live URL checks manual-only |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `corepack pnpm install --frozen-lockfile` — the checkout's `node_modules` is empty
- [x] `scripts/demo/site.ts` — shared module for assembly, stubs and site verification
- [x] `src/demo/site.test.ts` — covers D2, D3
- [x] `src/demo/landing.test.ts` — covers D5

---

## Manual-Only Verifications

| Behavior | Why Manual | Test Instructions |
|----------|------------|-------------------|
| The page looks like the Plyrix page and reads well | Visual judgement | Open `https://patrickclery.com/discogs-ai-importer/` beside `https://patrickclery.com/plyrix/` at desktop and phone widths |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-03

---

## Validation Audit 2026-12-03

| Metric | Before | After |
|--------|--------|-------|
| Covered | 5 | 7 |
| Partial | 2 (D4, D7 README) | 0 |
| Missing | 0 | 0 |

Rows: 7. Gaps filled: D7 README (new test in `src/demo/workflow.test.ts`), D4 CI gate (workflow builds then smokes `out`). Manual-only: visual comparison, live URL checks, `demo:build` + `demo:smoke` locally (demo:build blocked by a known Next advisory; runs in CI). Escalations: none.
