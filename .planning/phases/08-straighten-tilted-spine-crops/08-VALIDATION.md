---
phase: "8"
slug: "straighten-tilted-spine-crops"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-10-29"
---

# Phase 8 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.0.5 |
| **Config file** | `vitest.config.ts` (unit), `vitest.demo.config.ts` (demo scripts) |
| **Quick run command** | `npx vitest run src/server/images/` |
| **Full suite command** | `npx vitest run && npx tsc --noEmit && npx biome check src` |
| **Estimated runtime** | ~90 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/server/images/`
- **After every plan wave:** Run `npx vitest run && npx tsc --noEmit && npx biome check src`
- **Before `/gsd-verify-work`:** Full suite must be green, demo rebuilt with `verifyExport` passing
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

Filled in by the planner/executor from the PLAN.md tasks. Behaviour → test map lives in 08-RESEARCH.md `## Validation Architecture`.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/server/images/tilt.test.ts` — estimator accuracy, negatives, axis-aligned regression
- [ ] `test/fixtures/vision/synthetic-shelf.mjs` — optional per-spine `tilt`; default 0 keeps existing output byte-identical

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Tilted spine text reads level with no neighbour corners | Phase 8 goal | Visual judgement on a real photo | Open the rebuilt demo (or a fresh scan on port 3001) and look at the tilted spines' crops |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
