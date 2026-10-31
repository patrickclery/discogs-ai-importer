---
phase: "08"
slug: "straighten-tilted-spine-crops"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-10-31"
---

# Phase 08 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Claude answer → crop geometry | `bbox` and `text_orientation` from model output | Untrusted numbers; enum validated by zod (schema.ts:25) |
| Uploaded photo pixels → estimator | User image drives the CPU-bound tilt search | Raw pixels, downscaled and capped |
| Local repo → published demo | Committed crops of the owner's photo | Downscaled, metadata-free WebP |
| Developer shell → spike config | Spike config also holds the live-call harness | Developer commands |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-08-01 | DoS | straightCut / cropStraight | medium | mitigate | normalizeBox before cutSpine at every caller (scan-photo.ts:177); null on out-of-source region (crop.ts:206,211) and cut overflow (crop.ts:295-302,316-323); 100 MP cap (normalize.ts:56,118,123); tests crop.test.ts:426-466 | closed |
| T-08-02 | Tampering | trustedTilt / straightCut | low | mitigate | Finite checks tilt.ts:188, crop.ts:219-220; NaN/Infinity rows tilt.test.ts:52-53 | closed |
| T-08-03 | DoS | estimateTilt CPU cost | low | accept | Bounded search (see AR-08-01) | closed |
| T-08-04 | Info Disclosure | demo/assets/crops | low | mitigate | Downscale build-assets.demo.ts:119-123; no-metadata and no-HEIC tests fixtures.test.ts:67-71,136-152; verifyExport build-demo.ts:223 | closed |
| T-08-05 | DoS (quota) | vitest.spike.config.ts | low | mitigate | Header warning tilt-report.spike.ts:1-5; explicit file path in plan commands; no Claude calls in tilt report | closed |
| T-08-SC | Tampering | package installs | high | accept | No package.json / lockfile changes in phase (see AR-08-02) | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-08-01 | T-08-03 | Background job; at most 75 angle evaluations per spine; null under 50 points; default opts only. Since WR-01 the downscale keeps a 64 px short side and caps the long edge at 2048 px, so worst-case area per estimate stays at most 512² px | plan-time threat model (rationale updated at audit) | 2026-10-31 |
| AR-08-02 | T-08-SC | No packages installed; package.json and pnpm-lock.yaml unchanged since phase start | plan-time threat model | 2026-10-31 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-10-31 | 6 | 6 | 0 | gsd-security-auditor L1 (grep + 310/310 tests in src/demo, tilt, crop) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-10-31
