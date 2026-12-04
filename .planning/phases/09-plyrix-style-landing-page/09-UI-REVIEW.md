# Phase 9 — UI Review

**Audited:** 2026-12-03
**Baseline:** 09-UI-SPEC.md (approved design contract)
**Screenshots:** captured from the live URL with the cached Playwright chrome-headless-shell at 1280, 375 and 320px (full page). Files are in /tmp/claude-1000/s/534457623326/scratchpad/ui-review/ and none are in the repo. I looked at the 1280 and 320 captures and did not open the 375 one. Playwright is not installed in node_modules, so `scrollWidth` was not measured and the "no horizontal scroll at 320" check rests on the 320px capture, which shows no overflow.
**Interaction captures:** off. Hover and focus findings are code-derived only.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 4/4 | The page copy matches the contract string for string. |
| 2. Visuals | 3/4 | The hero graphic's text is unreadable on phones, and the graphic has an empty band at its bottom. |
| 3. Color | 4/4 | The accent is used only where the contract allows, and the 60/30/10 split holds. |
| 4. Typography | 4/4 | There are exactly four sizes and two weights, and nothing is below 14px in CSS. |
| 5. Spacing | 3/4 | Spacing follows the scale, but the wordmark has no 44px target and a few values are literals. |
| 6. Experience Design | 3/4 | Focus, transition and reduced-motion rules are right but unverified live, and there is no `forced-colors` or active-state handling. |

**Overall: 21/24**

---

## Top 3 Priority Fixes

1. **The hero graphic is illegible on phones (WARNING).** At 375 and 320px the SVG scales to about 0.3x, so its step titles and spine text render at roughly 5 to 6px. This is the page's focal element and it conveys the whole flow. Fix: add a phone variant of `landing/preview.svg` (stacked or cropped), or swap it in with `<picture>` and a media query. The three-step "How it works" list already carries the content, so this is polish.
2. **The graphic has dead space at the bottom (WARNING).** `landing/preview.svg` leaves about 80px of empty slate under the three panels. The 12px frame makes the gap read as unfinished. Fix: tighten the SVG viewBox and height, and update `width="960" height="540"` at `landing/index.html:42` to match.
3. **The wordmark is a small touch target and some values are literals (WARNING).** `.wordmark` (`landing/landing.css:83`) is only about 28px tall, while the nav links get `min-height: 44px` (line 97). Fix: add `display: inline-flex; align-items: center; min-height: 44px` to `.wordmark`. Also replace the literals `#0f172a` (lines 64, 174, 351), `#bfff6b` (178), `#3a2f14` (361) and `#fcd34d` (367) with tokens such as `--on-accent`, `--accent-hover`, `--caution-bg` and `--caution-title`.

Minor, not in the top 3:
- `a:focus-visible` (line 67) covers links only, which is fine today. Add `:focus-visible` on `button` or `summary` if any is added.
- No `:active` or `forced-colors` rules, which the spec allows.
- `.step-title` is a `<p>` rather than a heading. This matches the spec's "h3 only in comparison cards".

---

## Detailed Findings

### Pillar 1: Copywriting (4/4)
Everything in `landing/index.html` matches the contract:
- h1 (line 35), lead (36), both CTAs (38-39) and the step titles and text (49-51).
- The compare rows (60-72) are paired in order.
- The demo note (80-81), the four feature bullets (88-91), the closing sentence (93) and the card copy (98-99).
- Both footer lines (105-106), the title, meta description and og tags (8-19).

No generic labels ("Submit", "OK") appear. Empty and error states are not applicable to a static page. The stub copy was read only as specified, not rendered.

### Pillar 2: Visuals (3/4)
- At 1280px the hierarchy is clear: a large balanced h1, then the lime pill CTA, then the framed graphic. The framed graphic with its glow looks intentional.
- At 320px the h1 wraps to four lines at 32px and the buttons stack at full pill width. The page stays readable with no clipping.
- Compare cards pair row for row at desktop. The "Yes: " and "No: " text is visually hidden and the cross and tick glyphs carry the meaning.
- The graphic has the empty bottom band (fix 2) and illegible text on phones (fix 1).
- At 320px the nav wraps under the wordmark and sits left-aligned. The spec allows this.
- The 1280 capture shows a faint seam where the header sits above the hero glow. The hero gradient starts below the header, not behind it. This is minor.

### Pillar 3: Color (4/4)
- Accent use is restricted to the allowed list:
  - primary button fill (`landing/landing.css:172`)
  - focus outline (68)
  - step numerals (278)
  - link underlines (240)
  - glow and hover alphas (118-121, 187-188, 195-197, 412-413)
  - skip-link background (63)
- No heading, body, resting border or compare card uses the accent.
- Surfaces `#0F172A` (60%) and `#1E293B` (link cards) match the spec, and the red, green and caution semantics match.
- The only drift is hard-coded hexes that the spec lists as literals but that should be tokens (fix 3).

### Pillar 4: Typography (4/4)
CSS declares 14px (header links, card descriptions, footer, stub path), 18px (body, h3, buttons), 28px (h2 and the stub h1) and the fluid h1 `clamp(32px, calc(8px + 5vw), 56px)` at line 134. Weights are 400 and 700 only. `font-synthesis: none`, `text-wrap` and `overflow-wrap: anywhere` on cards are present. The lead is Body-sized, as the spec says. Text inside the SVG is not part of this CSS (see Visuals).

### Pillar 5: Spacing (3/4)
- Section gap is 48px, and 64px from 800px up (lines 202, 209). Side padding is 24px. Steps use a 32px gap, compare and cards use 24px, and the footer top margin is 32px. All match the scale.
- Buttons use 12px vertical padding, the one declared exception.
- Only breakpoint is 800px, as specified.
- Gaps:
  - `.wordmark` has no minimum target height (fix 3).
  - Literal 12px radii and the 60px shadow are fine, but `padding: 12px` (line 160) is the only non-token spacing.
  - The graphic's empty band adds about 80px of unintended space.

### Pillar 6: Experience Design (3/4)
- There is no JavaScript on the page, no web fonts and no third-party requests.
- `transition` is limited to `border-color`, `box-shadow`, `background-color` and `color`. All are disabled under `prefers-reduced-motion` (lines 443-449).
- The skip link is hidden until `:focus`. The outline is 3px with a 3px offset (68-69). Whole-card links give a single tab stop.
- The `<img>` has width and height, so there is no layout shift, and its alt text is the SVG title text.
- Not verified live: hover and focus rendering, the stub page and the `scrollWidth <= clientWidth` assertion. The page behaved correctly at 320px visually.
- No `:active` state beyond hover (spec-allowed), and no `forced-colors` rules (spec-allowed).
- The footer link hover is defined at line 245.

### Differences from UI-SPEC
- None in copy or structure.
- The graphic is not legible at phone widths. The spec's overflow backstop is satisfied, but legibility is not addressed.
- The header does not use the "44px min target via padding" rule for the wordmark.
- The hex literals above are not tokens, although the spec names a token set.

Registry audit: not applicable (shadcn not used).

---

## Files Audited
- landing/index.html
- landing/landing.css
- landing/preview.svg (viewed via the render only)
- 09-UI-SPEC.md
- Live captures: https://patrickclery.com/discogs-ai-importer/ at 1280, 375 and 320px. 375 was captured but not inspected.
- The Plyrix sources, the SUMMARY files, `scripts/demo/site.ts` and the stub pages were not read.
