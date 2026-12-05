---
phase: 10-duotone-app-redesign
reviewed: 2026-12-05T00:00:00Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - src/components/ui/badge.tsx
  - src/components/bulk-status-line.tsx
  - src/components/compact-spine-card.test.ts
  - src/components/duotone-variants.test.ts
findings:
  critical: 0
  warning: 0
  info: 2
  total: 2
  necessity: 0
status: issues_found
---

# Phase 10: Code Review Report (re-review, plan 10-12 / G-10-3)

**Reviewed:** 2026-12-05
**Depth:** standard
**Files Reviewed:** 4
**Status:** issues_found

## Summary

Scope was the diff d5ea4a9..HEAD for plan 10-12: the outline `Badge` variant and the compact `PILL` constant in `bulk-status-line.tsx` both gain `bg-muted`, with new tests.

The change is correct and small. It passed these checks:

- **Token:** `--color-muted` is defined in `src/app/globals.css` (line 44), and `--muted` is `#160a3c`.
- **Class merging:** `cn` (tailwind-merge) does not conflict with the existing `border-input` class. No call site passes a `bg-*` className to an outline Badge (the only className overrides are `shrink-0` and `max-w-full`).
- **Hover:** `[a&]:hover:bg-accent` is a variant-prefixed token, so it still overrides the fill when the badge is an anchor.
- **Tile-accent hazard:** the spec says never to put an outline badge inside `tile-accent`, because the text is inked but the fill is not. Neither `dropzone.tsx` nor `bulk-import-bar.tsx`, the only `tile-accent` and `tile-violet` users, renders a `Badge` or `BulkStatusLine`.
- **Contrast:** the muted-foreground pill text on `#160a3c` comes to about 7.9:1, up from about 7.1:1 on the card. The 1.10:1 fill-to-card ratio matches the spec.
- **Tests:** both test files pass (106 tests). `outlineBadges`, `pOfText` and `atRestFills` assert on whole class tokens, not substrings, and the negative case (the failed line stays an unfilled plain line) is covered.

No bugs or security issues were found. Two minor maintainability notes follow.

## Info

### IN-01: PILL duplicates the outline Badge class recipe by hand

**File:** `src/components/bulk-status-line.tsx:20-21`
**Issue:** `PILL` re-spells `rounded-sm border border-input bg-muted px-2 py-1 text-xs font-extrabold` rather than reusing `badgeVariants({ variant: 'outline' })`. Gap G-10-3 had to be fixed in two places for exactly this reason. The next change to the outline badge (fill, border or radius) can drift again. The tests catch only the `bg-muted` token, not the rest of the recipe. The `<p>` and `flex` layout do justify some local classes.
**Fix:** Compose from the variant so the fill and border have one source of truth:
```ts
import { badgeVariants } from '@/components/ui/badge';
const PILL = cn(
  badgeVariants({ variant: 'outline' }),
  'flex max-w-full justify-start whitespace-normal [&>svg]:mt-0',
);
```
Alternatively, add a test asserting that `PILL`'s fill and border tokens are a subset of the outline variant's tokens.

### IN-02: Redundant assertion and variable in the finding-pill test

**File:** `src/components/compact-spine-card.test.ts:970-971`
**Issue:** `const at = finding.indexOf('Looking for the'); expect(at).toBeGreaterThan(-1);` is dead. `pOfText` on the next line already throws `Looking for the not found` when the text is absent, so `at` serves no purpose.
**Fix:** Delete both lines and keep the `pOfText` assertion.

---

_Reviewed: 2026-12-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
