---
phase: 10-duotone-app-redesign
plan: 02
subsystem: ui
tags: [tailwind-v4, cva, duotone, shadcn, controls, tests]

requires:
  - phase: 10-duotone-app-redesign
    provides: "10-01 tokens, cn from @/lib/utils (createCn), global :focus-visible ring"
provides:
  - "Landing-style buttonVariants (uppercase 800, 2px border, 24/32/40/48, px-4 sm:px-6)"
  - "4px sentence-case badges; destructive is the solid pink failure badge"
  - "40px muted wells for Input, Textarea, Select trigger; violet hard-shadow Select content"
  - "16px Checkbox and Radio filling pink; uppercase chip Toggle and ToggleGroup, pink when selected"
  - "Field and Label at 12/14px extra-bold with gap-2"
  - "duotone-variants.test.ts (git mv of mocha-variants.test.ts) with a CONTROL_FILES source guard over all eleven primitives"
affects: [10-03, 10-05, 10-06, 10-07, 10-08, 10-09, 10-10, 10-11]

actuals:
  tokens: 21000
  tasks: 2
  commits: 2
plan_head_before: a8489fc5f1906a98a740b8739ffeec4743eb44ab
plan_head_after: 3ddc26fbcd9590cfcf843d472a2af8d46b258102
commits: 2

tech-stack:
  added: []
  patterns:
    - "Primitives carry no focus ring or outline-none; the global :focus-visible rule does the job"
    - "Source guard test (CONTROL_FILES) bans cn package import, outline-none, focus rings, font-prose, font-medium, dark:"

key-files:
  created:
    - src/components/duotone-variants.test.ts
  modified:
    - src/components/ui/button.tsx
    - src/components/ui/badge.tsx
    - src/components/ui/input.tsx
    - src/components/ui/textarea.tsx
    - src/components/ui/checkbox.tsx
    - src/components/ui/radio-group.tsx
    - src/components/ui/select.tsx
    - src/components/ui/toggle.tsx
    - src/components/ui/toggle-group.tsx
    - src/components/ui/label.tsx
    - src/components/ui/field.tsx
  deleted:
    - src/components/mocha-variants.test.ts

key-decisions:
  - "Link button compound variant is 'h-auto px-0 sm:px-0': plain px-0 does not beat the size's sm:px-6, so a link button would have regained 24px padding from 640px up"
  - "Toggle variants default and outline stay as keys with empty strings so callers compile; every toggle now carries the 2px border"
  - "ToggleGroup joined-segment rules no longer depend on data-[variant=outline]"
  - "Select item keeps outline-hidden: items show focus through the violet fill, as the UI-SPEC prescribes"

patterns-established:
  - "Test the portal-rendered Select and the unchecked Radio dot against source tokens, since static markup does not render them"

requirements-completed: [D-05, D-08, D-09, D-13, D-20, D-25]

coverage:
  - id: D1
    description: "Buttons read as landing buttons at app heights; default/lg padding is px-4 below 640px and px-6 from 640px"
    requirement: "D-08, D-25"
    verification:
      - kind: unit
        ref: "src/components/duotone-variants.test.ts#buttonVariants (Phase 10, D-08/D-25)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Failure badge is solid pink, every other status an outline badge; destructive button stays a distinct outline shape (T-10-03, T-10-04)"
    requirement: "D-05, D-09"
    verification:
      - kind: unit
        ref: "src/components/duotone-variants.test.ts#badgeVariants (Phase 10, D-05/D-09)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Inputs, textareas, selects, checkbox, radio, toggles match the contract; group/toggle hook intact for status tabs"
    requirement: "D-13, D-20"
    verification:
      - kind: unit
        ref: "src/components/duotone-variants.test.ts + review-status-filter.test.ts + spines-filter-bar.test.ts + preferred-country-field.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "No primitive hides or replaces the global 3px focus outline"
    requirement: "D-08"
    verification:
      - kind: unit
        ref: "src/components/duotone-variants.test.ts#control primitives source guard"
        status: pass
    human_judgment: false
  - id: D5
    description: "How the controls look rendered (spacing, chip feel, well contrast, keyboard focus visibility on the live page)"
    verification: []
    human_judgment: true
    rationale: "Class strings are pinned; nothing screenshot-checks the rendering"

duration: 20min
completed: 2026-12-05
status: complete
---

# Phase 10 Plan 02: Duotone controls Summary

**Eleven input and control primitives now follow the UI-SPEC contract: landing buttons at 24/32/40/48 with `px-4 sm:px-6`, 4px badges with a solid pink failure state, 40px muted form wells, pink-filled checkbox, radio and selected toggles, and no per-primitive focus rings, all pinned by `duotone-variants.test.ts`.**

## Accomplishments

- Button: base `rounded-md border-2 font-extrabold uppercase tracking-[0.06em] transition-colors duration-200`; variants default, destructive (pink outline, fills on hover), outline, secondary (white outline), ghost (violet highlight), link (white text, pink underline); sizes xs/sm/default/lg/icon family; link compound variant.
- Badge: `rounded-sm px-2 py-1 text-xs font-extrabold`; destructive and default are solid pink with ink text; outline uses `border-input`.
- Input, Textarea and Select trigger: `bg-muted border-2 border-input px-4 text-sm`, `h-10` (select `h-8` small), pink border on focus; no shadow, no 16px mobile text, no dark tokens.
- Select content: `border-input bg-popover shadow-[4px_4px_0_var(--violet)]`, items `min-h-10` with a pink check, uppercase label.
- Checkbox and Radio: 16px, `border-2 border-input bg-muted`, checked and indeterminate fill pink; glyph `size-3`; radio group `gap-2`.
- Toggle and ToggleGroup: uppercase chips, `data-[state=on]` fills pink with ink text, `group/toggle` kept.
- Field and Label: `font-extrabold`, description `text-xs` without `font-prose` and with pink-underlined links, `gap-2` throughout, off-scale spacing removed.
- `mocha-variants.test.ts` moved with `git mv` to `duotone-variants.test.ts` (57 tests). The five plan-03-owned cases (Alert C-5, DropdownMenuItem C-6, CardDescription and AlertDescription prose, titles stay mono) were removed from it; plan 03 re-creates them in `duotone-surfaces.test.ts`.

## Task Commits

1. **Task 1: Button, Badge, test rename** - `9f63478` (feat)
2. **Task 2: Form controls and the full source guard** - `3ddc26f` (feat)

## Verification

- `vitest run` on duotone-variants, review-status-filter, spines-filter-bar, preferred-country-field: 4 files, 111 passed.
- `corepack pnpm test` (full): 134 files, 2683 passed, 2 skipped, 0 failed. At the time of the run plans 03 and 04 had not changed the checkout, so terminal-touches and markdown-touches were still green.
- `corepack pnpm typecheck` clean; scoped `biome check` on the 12 files clean.
- Acceptance greps over the eleven primitives: font-medium/semibold/bold 0, text-xl/lg/base 0, outline-none and focus ring tokens 0, transition-all/shadow-xs/font-sans/font-prose/backdrop-blur 0, `dark:` 0, `from 'cn'` 0, off-scale spacing 0 (size-3 and min-h-11 excepted); `shadow-[4px_4px_0_var(--violet)]` present in select.tsx; `group/toggle` present in toggle.tsx.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Link button kept 24px padding from 640px up**
- **Found during:** Task 1 (test "a link button drops the size height and padding")
- **Issue:** The compound variant `h-auto px-0` removed `px-4` but tailwind-merge does not treat `px-0` as overriding `sm:px-6`, so a link button would have had `sm:px-6` padding at 640px and up.
- **Fix:** Compound class is `h-auto px-0 sm:px-0`; the test asserts `h-10`, `px-4` and `sm:px-6` are all dropped.
- **Files modified:** src/components/ui/button.tsx, src/components/duotone-variants.test.ts
- **Commit:** 9f63478

**2. [Rule 3 - Blocking] Radio dot is not in static markup**
- **Found during:** Task 2 test run
- **Issue:** Radix renders the radio indicator only when checked, so the `renderToStaticMarkup` assertion on `fill-primary` failed.
- **Fix:** The dot's `size-2` and `fill-primary` are asserted from source; the item box tokens are still asserted from markup.
- **Commit:** 3ddc26f

**Minor choices inside the plan's contract:** `file:h-7` became `file:h-6` and `file:font-medium` became `file:font-extrabold text-xs` (the acceptance greps ban `h-7` and `font-medium`); FieldGroup `gap-7` became `gap-6`; FieldSeparator `h-5` became `h-6`; the commit step did not need `src/components/mocha-variants.test.ts` as a separate path because `git mv` had already staged the delete.

**Total deviations:** 2 auto-fixed. **Impact:** none on scope.

## Issues Encountered

None beyond the above. `src/server/claude/cli.test.ts` did not flake in the full run.

## Known Stubs

None.

## Threat Flags

None. T-10-03 mitigated (destructive and default asserted as distinct shapes); T-10-04 mitigated (failure is a solid fill, other states outline); T-10-SC accepted (no package changes).

## Next Phase Readiness

Controls are final. Plan 07 should move the status tab Count colour to `text-primary-foreground` on the selected state and add `flex-wrap` to CardLayoutToggle. Plans 05 to 10 only need to adjust their own class strings. The "Next 16.4.2" nudge was not triggered; no dependency changed.

## Self-Check: PASSED

All twelve files exist (mocha-variants.test.ts removed), commits `9f63478` and `3ddc26f` are ancestors of HEAD.
