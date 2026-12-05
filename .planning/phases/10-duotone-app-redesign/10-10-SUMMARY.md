---
phase: 10-duotone-app-redesign
plan: 10
subsystem: ui
tags: [settings, cards, copy, tailwind, wrapping]

requires:
  - phase: 10-duotone-app-redesign
    provides: "Button destructive/ghost variants (plan 02), flat Card and default Alert (plan 03), settings page chrome (plan 04)"
provides:
  - "Claude CLI and Discogs cards with gap-6, plain extra-bold titles and a 6px violet left bar when setup is incomplete"
  - "No violet text on /settings: API billing outline badge with violet icon, default Alert for the env-key notice"
  - "Disconnect Discogs and Clear value as destructive buttons"
  - "Copy renames 'Reload folders' (inline retry) and 'Keep saved value' (replace-form dismiss)"
  - "Callback URL, storage paths and masked saved value in bordered mono text-sm wells that break anywhere"
  - "Wrapping button rows and field headers; developer-settings link breaks anywhere"
affects: [10-11]

actuals:
  tokens: 4000
  tasks: 2
  commits: 2
plan_head_before: 1bcfaa2da40eb6ef7217fc0ad0fdd2796145810e
plan_head_after: a124f41bfb69560dac57be08da020eef6b5d2d4d
commits: 2

tech-stack:
  added: []
  patterns:
    - "Incomplete setup card: cn('gap-6', incomplete && 'rounded-l-none border-l-[6px] border-violet') on the mini Card"
    - "Prose link: rounded-sm text-title underline decoration-primary decoration-2 underline-offset-4 hover:decoration-[3px]"
    - "Machine-value well: rounded-md border-2 border-input bg-muted px-4 py-2 font-mono text-sm break-all"

key-files:
  created: []
  modified:
    - src/components/claude-cli-card.tsx
    - src/components/discogs-card.tsx
    - src/components/disconnect-discogs-button.tsx
    - src/components/test-claude-button.tsx
    - src/components/test-discogs-button.tsx
    - src/components/secret-field.tsx
    - src/components/collection-folder-field.tsx
    - src/components/preferred-country-field.tsx
    - src/components/callback-url-field.tsx
    - src/components/storage-paths.tsx

key-decisions:
  - "Discogs card is incomplete when !connection?.connected || connection.needsReconnect, the same states ConnectionBadge distinguishes"
  - "CardContent inner gap raised to gap-6 on both setup cards to match the 24px inner-gap spec"
  - "The discogs.com/settings/applications link in the Disconnect dialog also got the prose link style (was pink text), keeping settings free of pink-on-dark link text"
  - "Callback copy button moved to size icon-sm per the plan's 'stays an icon-sm ghost' (was size icon)"

patterns-established:
  - "Class-only restyle: strings, aria attributes and data hooks untouched apart from the two D-21 renames"

requirements-completed: [D-02, D-05, D-06, D-08, D-10, D-20, D-21, D-23, D-25]

coverage:
  - id: D1
    description: "Incomplete Claude CLI / Discogs card carries the 6px violet left bar; no violet text on /settings"
    verification:
      - kind: other
        ref: "grep gates: border-l-[6px] border-violet x2, WARNING_BADGE|border-warning x0, MdPrefix|font-prose|text-base x0"
        status: pass
    human_judgment: true
    rationale: "Visual focal-point and contrast judgement; plan 11 measures /demo/settings at 320px"
  - id: D2
    description: "Disconnect Discogs and Clear value use the destructive button; Keep saved value and Reload folders renames in place"
    verification:
      - kind: other
        ref: "grep gates in 10-10-PLAN.md task 2 acceptance_criteria (all pass)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Machine strings sit in mono wells and cannot widen a card; rows wrap at 320px"
    verification:
      - kind: other
        ref: "well-class grep (3 matches); overflow-wrap:anywhere on developer link"
        status: pass
    human_judgment: true
    rationale: "320px overflow is measured by plan 11's demo smoke, not here"

duration: 12min
completed: 2026-12-05
status: complete
---

# Phase 10 Plan 10: Settings Surfaces Restyle Summary

**/settings cards restyled: violet left bar marks the incomplete Claude CLI or Discogs card, no violet text, destructive Disconnect and Clear, bordered mono wells, wrapping rows, and the Reload folders / Keep saved value renames.**

## Performance

- **Duration:** about 12 min
- **Tasks:** 2
- **Files modified:** 10 of 14 listed (connect-discogs-button, dev-job-trigger, model-select, paste-code-form needed no change after class review)

## Accomplishments
- Claude CLI card: WARNING_BADGE removed, 'API billing' is an outline badge with a violet TriangleAlert icon, env-key Alert is the default Alert, violet bar when `!isClaudeReady(status)`.
- Discogs card: violet bar when not connected or reconnect needed, prose links, developer-settings link uses `[overflow-wrap:anywhere]`, no font-prose.
- Disconnect Discogs and Clear value are `variant="destructive"`; no hover:text-destructive remains.
- secret-field, collection-folder-field, preferred-country-field rows wrap; refresh is an outline icon button; cn imported from `@/lib/utils`.

## Task Commits

1. **Task 1: cards and buttons** - `f322c12` (feat)
2. **Task 2: fields and wells** - `a124f41` (feat)

## Verification

- Task 1 and Task 2 acceptance criteria: all pass (counts 0/2/0/1/0/2 and 1/0/1/0/0/3/0/0/0/0/0).
- `vitest run src/components/preferred-country-field.test.ts src/lib`: 505 passed.
- `pnpm typecheck` and `biome check` over all 14 files: clean.
- Full `pnpm test` not run here; terminal-touches and markdown-touches are known red until plan 11.

## Deviations from Plan

None - plan executed exactly as written (the Disconnect dialog link restyle and CardContent gap-6 are within the plan's class-review intent; see key-decisions).

## Issues Encountered

None.

## Known Stubs

None.

## Next Phase Readiness

Ready for plan 11 (demo smoke at 320px, rewriting markdown-touches).

## Self-Check: PASSED

- All 10 modified files present; commits f322c12 and a124f41 are ancestors of HEAD.
