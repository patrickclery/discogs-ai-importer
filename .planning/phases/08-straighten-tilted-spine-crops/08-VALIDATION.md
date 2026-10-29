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
| 08-01-01 | 01 | 1 | BACKLOG-999.1: tilted spine scanned end to end gives level, neighbour-free crops | T-08-01, T-08-02 | Out-of-image regions and non-finite angles never reach sharp; fallback is today's cut | e2e integration (tracer) | `npx vitest run src/server/jobs/handlers/scan-photo.test.ts src/server/images/` | ✅ extend (scan-photo.test.ts new describe; tiltedShelf in synthetic-shelf.mjs) | ⬜ pending |
| 08-01-02 | 01 | 1 | BACKLOG-999.1: no clear angle, under 1 degree or over 25 degrees means today's cut | T-08-02 | trustedTilt rejects NaN, Infinity, low drop and high rival | unit | `npx vitest run src/server/images/tilt.test.ts` | ❌ W0 (created in this task) | ⬜ pending |
| 08-01-03 | 01 | 1 | BACKLOG-999.1: edge fit, no fill, orientations, byte-identical fallback, real-photo band model | T-08-01 | straightCut returns null rather than clamping when even the unpadded cut leaves the image | unit + integration | `npx vitest run src/server/images/` | ✅ extend (crop.test.ts) | ⬜ pending |
| 08-02-01 | 02 | 2 | BACKLOG-999.1: demo re-cut and rebuilt under the crop-bytes limit | T-08-04 | verifyExport and src/demo fixture checks (no metadata, budget) | dev script + export check | `npx vitest run --config vitest.demo.config.ts scripts/demo/build-assets.demo.ts && npx vitest run src/demo && node scripts/demo/build-demo.ts` | ✅ | ⬜ pending |
| 08-02-02 | 02 | 2 | BACKLOG-999.1: thresholds hold on all saved real reads; UAT montages | T-08-05 | Spike config always run with the file path (no live calls) | dev script | `npx vitest run --config vitest.spike.config.ts scripts/spike/tilt-report.spike.ts` | ❌ created in this task | ⬜ pending |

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
