---
phase: "10"
slug: "duotone-app-redesign"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-05"
---

# Phase 10 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. Visual restyle only (CSS and class strings); no new input, auth, session or data path.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Build → third-party font CDN | `next/font/google` fetched fonts at build time (removed this phase) | none after phase (font assets) |
| App → static demo export | `demo:build` publishes a static copy of the UI | must never carry secrets (verify-export rule h) |
| Smoke harness → local HTTP | `scripts/demo/smoke.ts` serves pages on 127.0.0.1 | constant route index only |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-10-01 | Tampering | build-time font download (src/app/fonts.ts) | low | mitigate | Delete fonts.ts and both next/font imports; Task 1 gates: no next/font string in the layouts, zero .woff2 in the export, demo-parity.test.ts guards it | closed |
| T-10-02 | Information disclosure | demo export (scripts/demo/verify-export.ts rule h) | medium | mitigate | Unchanged secret scan runs inside every `demo:build`; Task 1 requires "[verify-export] PASS" | closed |
| T-10-03 | Spoofing | destructive vs confirm buttons (button.tsx) | low | mitigate | Destructive keeps a distinct shape (pink outline, transparent fill) from the solid pink default; duotone-variants.test.ts asserts both variants, so a restyle cannot make a destructive action look like the neutral confirm | closed |
| T-10-04 | Repudiation | status shown by colour only (badge.tsx) | low | mitigate | Failure = solid fill, other states = outline; icons and words stay in every badge (WCAG 1.4.1); plans 05-10 keep the icon and word | closed |
| T-10-16 | Spoofing | destructive confirm dialogs (alert-dialog.tsx) | low | mitigate | Every destructive AlertDialog keeps its existing confirm wording, cancel label and action variant; only the surface classes change, asserted by featured-surfaces.test.ts | closed |
| T-10-17 | Denial of service | bulk bar focus inside the pink tile (bulk-import-bar.tsx) | low | mitigate | The ring and outline-removal utilities are removed so the global outline shows in ink (the tile remaps --ring); asserted by the SURFACE_FILES guard pattern and the plan 11 phase guard | closed |
| T-10-05 | Tampering | scripts/demo/smoke.ts harness `route` parameter | low | mitigate | Only a decimal index into the constant PHONE_ROUTES is accepted (else 404); the iframe src is built from the constant, never from request text, so no markup or URL can be injected; the server stays on 127.0.0.1 and refuses RESERVED_PORTS 3000/3001 | closed |
| T-10-06 | Repudiation | failure shown by colour only (status-indicator.tsx) | low | mitigate | The status failed suffix = pink + CircleX + text (WCAG 1.4.1) | closed |
| T-10-18 | Repudiation | failure shown by colour only (photo-status-badge.tsx) | low | mitigate | Failed photo badge = solid fill + CircleX + word, other states outline + icon + word (WCAG 1.4.1) | closed |
| T-10-19 | Tampering | spine and photo images (photo-status-row.tsx) | low | mitigate | No filter, blend or opacity class on any img (D-14); guarded here and repo-wide by plan 11's duotone-guards.test.ts | closed |
| T-10-07 | Repudiation | spine crop shown altered (spine-crop.tsx) | medium | mitigate | D-14: no filter/opacity/blend class on crops; Task 1 test 'a crop image is never filtered or dimmed' and plan 11's repo-wide guard; a dimmed crop would hide what the AI read and let a wrong match through review | closed |
| T-10-08 | Repudiation | review state conveyed by colour only (orphan bar, low-confidence field) | low | mitigate | The orphan card keeps ORPHAN_EXPLANATION text and its icon; a low-confidence field keeps its TriangleAlert and 'Check {field}' text | closed |
| T-10-20 | Repudiation | review state conveyed by colour only (status tabs, Fallback toggle) | low | mitigate | Tabs keep their labels and counts; the selected state is also exposed by aria-pressed / data-state; the failed count keeps its word in the tab label | closed |
| T-10-21 | Tampering | photo thumbnail in the section header (photo-section.tsx) | low | mitigate | The thumbnail img classes are not touched (D-14); plan 11's repo-wide guard bans filter, opacity and blend classes on images | closed |
| T-10-10 | Repudiation | failed import/search shown by colour only | low | mitigate | Solid failure badge + CircleX + 'Import failed' / 'Search failed' (WCAG 1.4.1) | closed |
| T-10-22 | Spoofing | inline Discogs links restyled (discogs-matches.tsx, confirmed-match.tsx, bulk-status-line.tsx) | low | mitigate | Only the class string changes; href, target="_blank" and rel="noopener noreferrer" stay as they are, so the restyle cannot redirect or open an unsafe window | closed |
| T-10-09 | Spoofing | confirm vs dismiss labels (duplicate-import-dialog.tsx) | low | mitigate | The dismiss now names what it keeps ('Keep one copy') and the confirm stays 'Add another copy', so the owner cannot misread which button adds a second Discogs copy; Task 1 test pins both | closed |
| T-10-23 | Spoofing | Dismiss spine trigger (dismiss-spine-button.tsx) | low | mitigate | The trigger stays pink text and fills pink on hover, distinct from neutral ghost buttons; the AlertDialog keeps 'Keep spine' / 'Dismiss spine' (destructive variant), so a dismissal is never one ambiguous click | closed |
| T-10-11 | Information disclosure | secret-field.tsx saved-value well | low | mitigate | Only classes change on the well; it still renders the existing masked value; no new element renders a secret, and verify-export rule h (run by plan 11's demo:build) still scans the export | closed |
| T-10-12 | Tampering | destructive settings actions (Disconnect Discogs, Clear value) | low | mitigate | Both become the destructive button shape and keep their AlertDialog confirmation with the existing named dismiss labels ('Stay connected', 'Keep value') | closed |
| T-10-13 | Information disclosure | final demo export | medium | mitigate | Task 3 runs demo:build, whose verify-export rules (including the secret scan) must print PASS before the phase closes | closed |
| T-10-14 | Tampering | regressions reintroducing altered images or colour-only status | low | mitigate | duotone-guards.test.ts runs in every `pnpm test`: image filter guard (D-14), icon-only violet and no pink-on-violet hover (D-06) | closed |
| T-10-15 | Tampering | smoke harness route list extension | low | mitigate | Routes are appended to the constant only; the index-only request parsing from plan 04 is unchanged and still refuses RESERVED_PORTS 3000/3001 | closed |
| T-10-SC | Tampering | npm/pip/cargo installs | low | accept | No package installed, removed or upgraded in any plan; Next upgrade nudge ignored | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*

Evidence (L1, grep-depth, 2026-12-05): `src/app/fonts.ts` and `src/app/fonts/` deleted, no `next/font` import outside the guard tests (T-10-01); final `demo:build` printed verify-export and verify-site PASS (T-10-02, T-10-13); `src/app/duotone-guards.test.ts` and `demo-parity.test.ts` present and green in the full suite (T-10-14, T-10-19, T-10-21); `RESERVED_PORTS = {3000, 3001}` still refused in `scripts/demo/smoke.ts` (T-10-05, T-10-15); no `href`/`target`/`rel` line changed in the restyled link components since the plan commit 43fd7ae (T-10-22); executor SUMMARY Threat Flags all report "None" with mitigations confirmed.

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-10-01 | T-10-SC | No dependency changes in this phase; supply-chain surface unchanged | Claude (owner-delegated, unattended run) | 2026-12-05 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-05 | 24 | 24 | 0 | gsd-secure-phase (orchestrator, L1 short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-05
