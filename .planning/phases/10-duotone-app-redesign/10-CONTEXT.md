# Phase 10: Duotone app redesign - Context

**Gathered:** 2026-12-04
**Status:** Ready for planning

<domain>
## Phase Boundary

Restyle the whole Next.js app (`/upload`, `/spines`, `/settings`, the shared header, every dialog, menu, toast, badge, card and state) and its static demo build so it matches the dark Duotone identity of the landing page (`landing/landing.css`). Look and interaction feel only: no data, route, API, job or behaviour changes. The landing page itself is out of scope.

The approved design contract is `10-UI-SPEC.md` in this directory. It is the source of truth for tokens, type, components, copy renames, tests and housekeeping. Its "Decisions Made in This Spec" (D-01 to D-23) are locked.

</domain>

<decisions>
## Implementation Decisions

### Design contract
- Implement `10-UI-SPEC.md` as written: re-point shadcn semantic tokens in `src/app/globals.css` at the landing palette, restyle the 23 shadcn primitives and the listed shared components, and drop the terminal identity (scanlines, glow, gradient text, ASCII wordmark, blinking cursor, `##` and `>` prefixes, Geist Mono, Plex, `asciiMono`).
- System font stack only, no webfont and no `next/font`, so the build needs no network fetch.
- Spine crops, cover art and photo thumbnails are never filtered, duotoned or dimmed.
- Dark only stays.

### Scope and safety
- Every string, `aria-*`, `data-*` hook and DOM order stays as it is, except the removals and label renames that UI-SPEC names (D-21).
- Demo files (`layout.demo.tsx`, the demo banner in `src/demo/demo-root.tsx`) change in the same task as their live counterparts.
- Existing style tests that pin the Catppuccin look are rewritten to pin the duotone contract, never deleted or skipped. The phase is done only when `pnpm typecheck`, `pnpm test`, the demo build and `verify-export` pass.

### Decided autonomously
- [Plan shape] Q: "How to split the work?" → Selected: "Foundation first (tokens, fonts, globals.css, primitives, shell), then surface plans (upload, spines, settings, dialogs and badges), then test rewrites alongside each change" — plans are internal and can be re-cut at no cost.
- [Verification] Q: "Where to check visually?" → Selected: "The Docker instance on :4017 after rebuild, or a local build on 3001; never port 3000" — affects only how the check is run.

### Claude's Discretion
- The owner was asleep and said "just make it happen": any question the UI-SPEC leaves open goes to Claude's judgement, staying faithful to `landing/landing.css` and the UI-SPEC's rationale.
- Research open questions, resolved by Claude: (1) do not upgrade Next in this phase; run `demo:build` / `demo:smoke` with `env -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE` to avoid the agent-only upgrade nudge; (2) follow the spec (selected toggles pink) and reword the Fallback-toggle test; (3) the filtered empty state keeps its current copy; (4) the checker's extra reserved pink uses stay reserved, 6px bars written as `h-[6px]`.
- Apply the research corrections to UI-SPEC snippets: literal pink in `.tile-accent`, an explicit app-to-landing token pair map for the parity test, drop `outline-none` where it beats the global focus ring, keep `Disc3` as the cover placeholder outside the header.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- shadcn (`new-york`, radix, Tailwind v4, `cssVariables: true`) with 23 primitives in `src/components/ui/`, styled through `cva` variants and semantic tokens.
- `landing/landing.css` holds the palette, spacing, 4px radii, button and note patterns to copy.

### Established Patterns
- Components use semantic tokens (`bg-background`, `text-primary`), so most of the restyle comes from `globals.css`, with smaller edits per primitive.
- Tests read source files and assert class tokens (`globals-css.test.ts`, `mocha-variants.test.ts`, `terminal-touches.test.ts`, `markdown-touches.test.ts`, `featured-surfaces.test.ts`, `app-header.test.ts`, and others).
- The demo is a static export (`NEXT_PUBLIC_DEMO=1`) with `*.demo.tsx` overrides.

### Integration Points
- `src/app/layout.tsx` and `layout.demo.tsx` (fonts, viewport `themeColor`, `<main>` classes).
- `src/app/fonts.ts` and `src/app/fonts/` are deleted, along with `ascii-wordmark.tsx` and `md-prefix.tsx` and their imports.

</code_context>

<specifics>
## Specific Ideas

The app should read as the same product as the landing page: near-black violet ground, pink primary, violet secondary, solid duotone tiles at the moments of emphasis (dropzone drag states, sticky bulk bar, active status tab, demo banner), uppercase 800-weight buttons, and a 6px left-bar note pattern.

</specifics>

<deferred>
## Deferred Ideas

None. The discussion stayed within the phase scope.

</deferred>
