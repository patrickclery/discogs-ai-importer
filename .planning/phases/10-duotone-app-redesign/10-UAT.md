---
status: resolved
phase: 10-duotone-app-redesign
source: [10-VERIFICATION.md]
started: 2026-12-05T06:38:55Z
updated: 2026-12-05T19:39:32Z
---

## Current Test

[testing complete]

## Tests

### 1. Open /upload, /spines (full and compact, with an orphan, a failed import and a bulk selection) and /settings at 1280, 768 and 320px, and check the visual hierarchy and focal points (D-23)
expected: /upload: the dropzone is the anchor and its Choose photos button is the only pink-filled control. /spines: the crop wells (true-colour photos) draw the eye first, and the pink bulk bar takes over once spines are selected. /settings: the first incomplete card (violet bar, TriangleAlert, one pink button) is the anchor.
result: pass

### 2. On /spines compare spine crops, release covers and photo thumbnails against the source photos
expected: All three show true colour: not tinted, dimmed, duotoned or filtered. A crop is readable beside what the AI read.
result: pass

### 3. UI-SPEC backstop B1: at 320px check that 'Import {n} selected' in the bulk bar, 'Retry all failed' in the filter bar and 'Disconnect Discogs' in the Discogs card are fully visible
expected: Each longest uppercase label renders without clipping and the page does not scroll sideways.
result: issue
reported: "The one thing that I do notice is it seems like the pills are not that distinct. Like they have a border around them but it would be better if they had some kind of a slightly contrasting background." (screenshot: spine card chips 'Imported', 'Fallback: US', 'No Canadian pressing' — outline only on #1a0f3d-ish card)
severity: cosmetic

### 4. UI-SPEC backstop B2: on /spines in compact layout with 1, 2 and many cards at 1280, 768 and 320px, check row alignment
expected: The 16px grid gap holds and the compact-card subgrid rows (select, crop, label, ...) line up across neighbouring cards.
result: pass

### 5. WR-02 joined-toggle edge: on /spines toggle each item of the Compact/Detailed layout toggle and the Fallback toggle (spacing=0 groups) on and off
expected: The pressed item shows a full 2px pink left edge, the first item's left edge is a full 2px, and no neighbour shifts when the state changes.
result: pass

### 6. WR-01 dropzone drag-accept: drag a valid photo over the dropzone
expected: The whole dropzone turns solid pink, the icon is visible as ink on pink, the heading reads 'Release to upload', and a drag of a non-photo turns it violet with white text and a white-outline Choose photos button.
result: pass

### 7. Header at 320px and at 640px and above (D-24)
expected: Below 640px the header wraps like the landing header and scrolls away, with the glyph, all three nav labels, the status dot and the GitHub mark visible. From 640px it is one sticky 64px row with the 4px pink bar under the active link. The photo-section sticky header then sticks to the top edge below 640px and under the header from 640px (D-25).
result: pass

### 8. Keyboard focus in the dropdown and select menus (review IN-04)
expected: Tab and arrow through a dropdown menu (for example the spine action menu) and check that the 3px focus outline is not visibly clipped at the menu edge. This is advisory: the violet highlight also marks focus.
result: pass

### 9. G-10-3 owner re-check. Open https://tower.tiger-alligator.ts.net:4017/spines (Docker instance, hot-reloaded; no local dev server). On a compact card with the Imported badge, and one with Fallback: US and No Canadian pressing, look at each pill.
expected: Each pill shows a darker sunken fill (#160a3c) inside its border and reads as a chip against the #1f1250 card; the violet warning triangle is still clearly visible; failed badges are still solid pink; a photo section's sticky header badge is still outlined by its border; the pink selected-items bar shows no badge.
result: pass

## Summary

total: 9
passed: 8
issues: 1
pending: 0
skipped: 0
blocked: 0

## Gaps

- gap_id: G-10-3
  truth: "Status pills/chips (e.g. Imported, Fallback: US, No Canadian pressing) are visually distinct from the card surface"
  status: resolved
  resolved_by: "10-12 (bg-muted fill); owner re-check passed (test 9)"
  reason: "User reported: The one thing that I do notice is it seems like the pills are not that distinct. Like they have a border around them but it would be better if they had some kind of a slightly contrasting background."
  severity: cosmetic
  test: 3
  root_cause: "Spec-level gap: UI-SPEC line 327 defines the Badge outline variant as border-input text-foreground with no fill; badge.tsx implements exactly that, and bulk-status-line.tsx's hand-rolled PILL class copies the border-only style. Pills render the card's own #1f1250 surface with only a 1px #8f7aa8 border. Lighter tints (secondary, violet/15, foreground/10) drop the violet warning icon (#6e4bff) below 3:1; only a sunken fill (bg-muted 1.10:1 or bg-background 1.18:1 vs card) keeps all contrasts passing."
  artifacts:
    - path: "src/components/ui/badge.tsx"
      issue: "outline variant has no bg-* fill"
    - path: "src/components/bulk-status-line.tsx"
      issue: "PILL constant (lines 17-18) duplicates border-only badge styling"
    - path: ".planning/phases/10-duotone-app-redesign/10-UI-SPEC.md"
      issue: "Badge contract (line 327) and status-semantics table (248-251) specify no fill; line 240 Edited badge border mismatch with badge.tsx"
    - path: "src/components/duotone-variants.test.ts"
      issue: "does not pin an outline-variant fill"
  missing:
    - "Add one sunken fill (bg-muted or bg-background) to the Badge outline variant"
    - "Apply the same fill to bulk-status-line.tsx PILL"
    - "Update UI-SPEC Badge contract to name the fill"
    - "Extend duotone-variants.test.ts to pin the fill; do not add a new :root token (globals-css.test.ts pins 39)"
    - "Avoid lighter/violet tints (break 3:1 warning-icon contrast); note bg-background fill vanishes on sticky photo header and bg-muted fill vanishes in confirmed-match well (border still outlines)"
  debug_session: ".planning/debug/pills-lack-background-contrast.md"
