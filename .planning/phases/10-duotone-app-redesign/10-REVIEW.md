---
phase: 10-duotone-app-redesign
reviewed: 2026-12-05T00:00:00Z
depth: standard
files_reviewed: 99
files_reviewed_list:
  - scripts/demo/smoke.ts
  - src/app/globals.css
  - src/app/layout.tsx
  - src/app/layout.demo.tsx
  - src/app/error.tsx
  - src/app/settings/loading.tsx
  - src/app/settings/page.tsx
  - src/app/settings/page.demo.tsx
  - src/app/spines/loading.tsx
  - src/app/upload/loading.tsx
  - src/app/upload/page.tsx
  - src/app/upload/page.demo.tsx
  - src/app/demo-parity.test.ts
  - src/app/duotone-guards.test.ts
  - src/app/globals-css.test.ts
  - src/components/ (all changed *.tsx and *.test.ts under src/components, including src/components/ui/*.tsx)
  - src/demo/demo-root.tsx
  - src/lib/utils.ts
findings:
  critical: 0
  warning: 2
  info: 4
  total: 6
  necessity: 0
status: issues_found
---

# Phase 10: Code Review Report

**Reviewed:** 2026-12-05
**Depth:** standard
**Files Reviewed:** 99 (every non-deleted file in `git diff 43fd7ae HEAD -- src scripts`)
**Status:** issues_found

## Summary

I read the diff for all changed source files, re-ran `tsc --noEmit` (clean), `biome check src scripts` (clean) and `vitest run src/components src/app` (47 files, 685 tests, all pass). I also ran `cn` directly against the new class combinations.

- `createCn` with the `heading` and `display` font-size extension works. `cn('text-heading text-foreground')` keeps both classes, and `text-title`/`text-ink` are treated as colours and do not clobber `text-sm`/`text-xs`.
- The Card `featured` and orphan overrides merge as intended (`border-primary` is replaced by `border-violet`).
- The Button `link` compound variant merges correctly (`h-auto px-0` replaces `h-8 px-4`).
- No leftover references to the removed fonts, `card-featured`, `card-mini`, `gradient-text`, `glow`, `font-prose` or `from 'cn'` remain outside tests.
- The `smoke.ts` harness is not injectable. The `route` query parameter is matched against `/^\d+$/` and used only as an index into a constant array, and unknown indexes return 404.
- Removing the per-element `focus-visible:ring` classes is covered by the global `:focus-visible` rule in `@layer base`, with a forced-colors fallback, so I found no focus-visibility regression on buttons, links or inputs.

I found no blockers. The two warnings are visual defects introduced by the restyle. The info items are robustness and clarity points.

## Warnings

### WR-01: Dropzone icon becomes invisible in the drag-accept state

**File:** `src/components/dropzone.tsx:42,50-52` (with `src/app/globals.css` `.tile-accent`)
**Issue:** When a valid file is dragged over, the root gets `tile-accent`. That class sets `--muted-foreground: #0d0820` (ink). The icon sits in a `bg-muted` well (`--muted` stays `#160a3c`, near-black) and is coloured `text-muted-foreground`. The result is ink on near-black, a contrast of about 1.1:1, so the `ImageUp` icon disappears exactly while the user is dropping. The icon is `aria-hidden`, so this is not an a11y-tree loss, but it is a visible regression of the one illustration in the accept state. The reject state (`tile-violet`) is fine because it maps muted-foreground to white.
**Fix:** Make the well follow the tile instead of the page palette. For example:
```tsx
<div className="flex size-12 items-center justify-center rounded-md bg-muted group-[.tile-accent]:bg-transparent">
```
Alternatively, give `.tile-accent` an override such as `--muted: #ff86a8` so descendants using `bg-muted` stay readable against the ink text.

### WR-02: Joined toggle groups render a thinner left edge on the first item

**File:** `src/components/ui/toggle-group.tsx:70-71` (with `src/components/ui/toggle.tsx` base `border-2`)
**Issue:** The restyle gave every toggle `border-2`. The joined-group rule still ends in `data-[spacing=0]:first:border-l`, and in Tailwind `border-l` means a 1px left border. In a `spacing=0` group (`CardLayoutToggle`, which relies on the default `spacing=0`) the first item therefore has a 1px left edge against 2px on its other sides. That was correct when the border was 1px, and the 2px change broke it. The non-first items also drop their left border, so a pressed `data-[state=on]:border-primary` item has no pink edge on its left, because the left neighbour's right border is still `border-input`.
**Fix:**
```tsx
'data-[spacing=0]:rounded-none data-[spacing=0]:border-l-0 data-[spacing=0]:first:rounded-l-md data-[spacing=0]:first:border-l-2 data-[spacing=0]:last:rounded-r-md',
```
For the pressed item, add `data-[spacing=0]:data-[state=on]:border-l-2` and `data-[spacing=0]:data-[state=on]:-ml-0.5` (or use `z-10` plus a negative margin), so the pink border is drawn complete.

## Info

### IN-01: `Badge variant="destructive"` is now byte-identical to `variant="default"`

**File:** `src/components/ui/badge.tsx` (variants `default` and `destructive`)
**Issue:** Both variants resolve to `border-transparent bg-primary text-primary-foreground`. The call sites (`import-state-badge`, `search-state-badge`, `photo-status-badge`) therefore stay distinguishable only by the `CircleX` icon and their label text. That is acceptable for accessibility, since status is not colour-only. But the variant carries no meaning of its own, and a future change to one cannot be told apart from the other. Button has a guard test (T-10-03), and Badge has no equivalent.
**Fix:** Either add a visual distinction (for example `border-2 border-ink` or a different glyph treatment) or add a comment that the identity is deliberate (`destructive` and `primary` share #ff5c8a in this palette) and a test that pins it.

### IN-02: Invalid and focused fields share the same border colour

**File:** `src/components/ui/input.tsx`, `textarea.tsx`, `select.tsx`
**Issue:** The invalid style is `aria-invalid:border-destructive` and the focus style is `focus-visible:border-primary`. In this palette both are `#ff5c8a`, and the old `aria-invalid:ring-destructive/20` ring is gone. An unfocused invalid field is distinguishable from a valid one, but a focused invalid field looks the same as any focused field. The error state then depends entirely on the `FieldError` text (and `data-invalid` colouring the label) being present.
**Fix:** Keep the border change, and make sure every `aria-invalid` field also has visible error text. Optionally add `aria-invalid:focus-visible:border-destructive` plus a distinguishing treatment such as a 3px bottom bar or an icon.

### IN-03: `WIDEST` diagnostic in the 320px harness reports the outermost ancestor and mangles SVG class names

**File:** `scripts/demo/smoke.ts` (`harnessHtml`, widest loop)
**Issue:** The comment calls it "the widest overflowing element". The loop `break`s at the first element in DOM order whose `getBoundingClientRect().right > clientWidth`. Ancestors precede descendants, so it names the outermost overflowing wrapper (typically a `div`/`main`) instead of the culprit. For SVG elements `className` is an `SVGAnimatedString`, so `String(...)` yields `[object SVGAnimatedString]` and the label becomes `svg.[object`. This is only a failure-message aid and does not affect pass/fail. It could still send a debugging session the wrong way.
**Fix:** Track the maximum right edge instead of breaking on the first hit, and read `el.getAttribute('class')`:
```js
var best = null, bestRight = d.clientWidth;
for (...) { var r = all[i].getBoundingClientRect().right; if (r > bestRight) { bestRight = r; best = all[i]; } }
widest = best ? best.tagName.toLowerCase() + '.' + ((best.getAttribute('class') || '').split(' ')[0]) : '';
```

### IN-04: Dropdown menu items lost `outline-hidden`, so keyboard focus now draws the global 3px/3px-offset outline inside an overflow-clipped menu

**File:** `src/components/ui/dropdown-menu.tsx` (item, checkbox item, radio item and sub-trigger class strings); `src/app/globals.css` `:focus-visible`
**Issue:** Radix focuses menu items programmatically, so they match `:focus-visible` after keyboard use. The global rule draws `outline: 3px solid; outline-offset: 3px` (6px beyond the box). The menu content is `overflow-y-auto overflow-x-hidden` with only `p-1` (4px), so the outline is clipped by about 2px on the sides and on the first and last item. `select.tsx`'s item still carries `outline-hidden`, so the two menus are now inconsistent. I did not render this. It follows from the CSS and the clipping container.
**Fix:** Either restore `outline-hidden` on the menu items (the `focus:bg-accent` highlight already signals focus, and forced-colors keeps the outline through `outline-hidden`), or scope the global rule with `[role^='menuitem']:focus-visible { outline-offset: -3px }`.

---

_Reviewed: 2026-12-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
