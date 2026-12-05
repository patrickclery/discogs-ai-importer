---
status: diagnosed
trigger: "pills-lack-background-contrast: Status pills/chips (e.g. Imported, Fallback: US, No Canadian pressing) are visually distinct from the card surface"
created: 2026-12-05T17:00:00Z
updated: 2026-12-05T17:40:00Z
---

## Current Focus

hypothesis: CONFIRMED. The outline Badge variant (and the hand-rolled compact-card note PILL that copies it) has a border and no background, as the 10-UI-SPEC Badge contract specifies, so every status pill takes the card's #1f1250 fill.
bug_class: Bohrbug (deterministic styling; design-spec gap, not runtime)
test: done (static code + git history + computed contrast)
expecting: n/a
next_action: return ROOT CAUSE FOUND to orchestrator (goal find_root_cause_only)

## Symptoms

expected: Spine-card status pills/chips stand out from the dark violet card surface.
actual: Pills ('Imported' status pill top-right, '⚠ Fallback: US', '⚠ No Canadian pressing' chips under release title) are outline-only: thin border, transparent background, same fill as the dark violet card.
errors: None reported
reproduction: 10-UAT.md test 3; visible on any /spines card with a status or fallback chip.
started: Discovered during UAT of phase 10 (duotone app redesign)

## Eliminated

- hypothesis: A card or theme override strips a fill that the badge otherwise has
  evidence: badge.tsx outline variant has never carried a bg (stock shadcn 'border-border text-foreground' before 9f63478, 'border-input text-foreground' after); Card adds only bg-card
  timestamp: 2026-12-05T17:20:00Z
- hypothesis: The pills are rendered by one component, so a single change fixes all three
  evidence: 'No Canadian pressing' is not a Badge; it is bulk-status-line.tsx PILL, a hand-rolled class string ('rounded-sm border border-input px-2 py-1 ...'), so a Badge-variant fix alone misses it
  timestamp: 2026-12-05T17:25:00Z

## Evidence

- timestamp: 2026-12-05T17:00:00Z
  checked: .planning/debug/knowledge-base.md
  found: does not exist; no KB match
  implication: no known pattern; proceed normally

- timestamp: 2026-12-05T17:05:00Z
  checked: src/components/ui/badge.tsx badgeVariants
  found: base 'rounded-sm border px-2 py-1 text-xs font-extrabold'; outline = 'border-input text-foreground [a&]:hover:bg-accent ...' with NO bg class; secondary = 'border-transparent bg-secondary'; default/destructive = 'bg-primary'
  implication: outline badges are transparent and show the parent surface

- timestamp: 2026-12-05T17:08:00Z
  checked: screenshot pill sources
  found: 'Imported' = compact-spine-card.tsx:174 Badge outline; 'Fallback: US' = country-badge.tsx:24 Badge outline (text from bulk-copy.ts countryBadgeText); 'No Canadian pressing' = bulk-status-line.tsx:17-18 PILL const (clamp=true in compact-spine-card.tsx:247), fallback short text from bulk-copy.ts fallbackLine
  implication: two implementations (Badge outline + PILL) need the same treatment

- timestamp: 2026-12-05T17:12:00Z
  checked: 10-UI-SPEC.md line 327 (Component Restyle Contract, Badge), lines 248-251 (status semantics), 398 (CompactSpineCard), D-09 (line 612)
  found: "outline: border-input text-foreground (the status-badge default used by 90% of badges)"; Imported/neutral/needs-review states all specified as "Outline badge"; no fill specified anywhere for outline badges
  implication: implementation matches the spec; the gap is in the spec itself

- timestamp: 2026-12-05T17:15:00Z
  checked: src/app/globals.css :root tokens
  found: --card #1f1250 (card surface), --muted #160a3c (wells), --background #0d0820, --secondary #2e2160 (= --border), --input #8f7aa8, --warning #6e4bff (violet), --success #ff5c8a
  implication: candidate fills exist already; no new token needed (globals-css.test.ts pins :root at exactly 39 tokens, so adding one would break it)

- timestamp: 2026-12-05T17:20:00Z
  checked: git history of badge.tsx (9f63478, 15326f7) and bulk-status-line.tsx PILL (2f8a23a)
  found: outline was 'border-border' (#2e2160, 1.19:1 on card, nearly invisible) before phase 10; 10-02 changed it to 'border-input' (#8f7aa8, 4.38:1). PILL went from rounded-full border-border to rounded-sm border-input in 10-08. Neither ever had a background.
  implication: phase 10 made the border visible, which made the empty fill noticeable; not a regression of a removed fill

- timestamp: 2026-12-05T17:25:00Z
  checked: computed WCAG contrast (scratch script) for candidate pill fills on card #1f1250
  found: fill vs card / text #e9dcf0 / muted #b3a3c7 / pink icon #ff5c8a / violet icon #6e4bff / border #8f7aa8 -
    bg-muted #160a3c: 1.10 / 13.97 / 7.86 / 6.26 / 3.60 / 4.83
    bg-background #0d0820: 1.18 / 14.88 / 8.37 / 6.67 / 3.83 / 5.14
    bg-secondary #2e2160: 1.19 / 10.62 / 5.98 / 4.76 / 2.74 / 3.67
    violet/15 #2b1b6a: 1.16 / 10.87 / 6.12 / 4.87 / 2.80 / 3.76
    foreground/10 #332660: 1.26 / 10.06 / 5.66 / 4.51 / 2.59 / 3.48
    white/10 #352a62: 1.32 / 9.62 / 5.41 / 4.31 / 2.48 / 3.33
  implication: any LIGHTER fill drops the violet TriangleAlert (text-warning) icon below the UI-SPEC 3.0 non-text rule (spec relies on 3.26 on card). Only DARKER, sunken fills (bg-muted or bg-background) keep every icon/text pairing passing and improve them

- timestamp: 2026-12-05T17:30:00Z
  checked: all Badge render sites and their parent surfaces
  found: outline badges on card: compact-spine-card.tsx 174 (Imported), 239 (No longer detected); spine-card.tsx 92 (No longer detected); country-badge.tsx 24; import-state-badge.tsx 46,54,63,73,80,87; search-state-badge.tsx 20,27,35,46,60; worst-field-badge.tsx 24; density-badge.tsx 32; photo-status-badge.tsx 23 (outline unless failed); discogs-card.tsx 44,52,58; claude-cli-card.tsx 60,91,103,111; secret-field.tsx 63,70; candidate-row.tsx 97. Secondary (already filled #2e2160): compact-spine-card 245, spine-card 89, spine-field 329, photo-status-row 165, candidate-row 103,106, claude-cli-card 70,82, secret-field 69. Destructive (solid pink): import-state-badge 15, search-state-badge 53, photo-status-badge failed. Hand-rolled: bulk-status-line.tsx PILL (fallback/skipped/finding in compact cards). Off-card parents: photo-section.tsx:350-352 PhotoStatusBadge/DensityBadge in the sticky header (bg-background); confirmed-match.tsx:366-367 CandidateRowContent inside a bg-muted well (catalog-number badge). No badge sits inside .tile-accent/.tile-violet.
  implication: fixing the outline variant once covers ~30 sites; PILL needs the same class; a bg-muted fill is invisible inside the confirmed-match bg-muted well (border still marks it), a bg-background fill is invisible in the sticky photo header

- timestamp: 2026-12-05T17:35:00Z
  checked: tests pinning badge/pill classes
  found: duotone-variants.test.ts:226 asserts outline contains border-input + text-foreground and not bg-primary (a bg-muted add passes); globals-css.test.ts:129 pins :root to exactly 39 tokens; duotone-guards.test.ts bans no bg-muted/bg-background on badges; no test pins PILL classes
  implication: fix can be done with existing tokens without breaking tests; tests should be extended to pin the new fill

## Resolution

root_cause: Design-contract gap. 10-UI-SPEC's Badge contract (line 327) defines the outline variant, used for ~90% of status badges, as 'border-input text-foreground' with no background, and badge.tsx implements exactly that. The compact-card note pill in bulk-status-line.tsx (PILL) copies the same border-only recipe by hand. Every status pill therefore takes the card's own #1f1250 fill; only the #8f7aa8 1px border separates it. Phase 10 swapped the near-invisible #2e2160 border for #8f7aa8, which drew attention to the empty fill. Separately, the spec's violet warning icon (3.26:1 on card) leaves no room for a lighter tint: any lighter fill drops it below 3:1.
fix: (not applied; find_root_cause_only)
verification: (n/a)
files_changed: []
