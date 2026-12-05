# Roadmap: Discogs AI Importer

## Milestones

- ✅ **v1 MVP** — Phases 1-4 (shipped 2026-10-23)
- ✅ **v1.1 Demo & Polish** — Phases 5-7 (shipped 2026-10-28)
- ✅ **v1.2 Straight Spines** — Phase 8 (shipped 2026-11-01)
- 🚧 **v1.3 Landing Page** — Phase 9 (in progress)

## Phases

<details>
<summary>✅ v1 MVP (Phases 1-4) — SHIPPED 2026-10-23</summary>

- [x] Phase 1: Foundation (6/6 plans) — completed 2026-10-19
- [x] Phase 2: Shelf Scan (14/14 plans) — completed 2026-10-20
- [x] Phase 3: Discogs Match (15/15 plans) — completed 2026-10-22
- [x] Phase 4: Import & Review Queue (15/15 plans) — completed 2026-10-23

Full details: [milestones/v1-ROADMAP.md](milestones/v1-ROADMAP.md)

</details>

<details>
<summary>✅ v1.1 Demo & Polish (Phases 5-7) — SHIPPED 2026-10-28</summary>

- [x] Phase 5: Stubbed Demo Site (9/9 plans) — completed 2026-10-23
- [x] Phase 6: Bulk Canada auto-import with compact review cards (19/19 plans) — completed 2026-10-28
- [x] Phase 7: Match the patrickclery.com/awesomer look (8/8 plans) — completed 2026-10-28

Full details: [milestones/v1.1-ROADMAP.md](milestones/v1.1-ROADMAP.md)

</details>

<details>
<summary>✅ v1.2 Straight Spines (Phase 8) — SHIPPED 2026-11-01</summary>

- [x] Phase 8: Straighten tilted spine crops (2/2 plans) — completed 2026-11-01

Full details: [milestones/v1.2-ROADMAP.md](milestones/v1.2-ROADMAP.md)

</details>

### 🚧 v1.3 Landing Page (in progress)

- [ ] Phase 9: Plyrix-style landing page with the demo moved to its own URL

### Phase 9: Plyrix-style landing page with the demo moved to its own URL

**Goal:** `patrickclery.com/discogs-ai-importer/` opens on a real landing page in the style of the Plyrix page (`patrickclery.com/plyrix/`), built around the three-step graphic (take a photo of the CD spines, process it with AI, import into your Discogs library), and the interactive demo lives at its own URL on patrickclery.com that the landing page links to
**Requirements**: TBD
**Depends on:** Phase 8
**Source:** Requested 2026-12-03, after the three-step graphic went onto the patrickclery.com project card
**Starting points:**
- The graphic: `public/images/discogs-ai-importer-preview.svg` in the `patrickclery.github.io` repo (animated SVG, 960x540, with a reduced-motion still)
- The card copy already on patrickclery.com: headline "Add a whole stack of CDs to Discogs with one photo." and its lead
- The Plyrix page is the model for layout and tone
- The demo is currently served at the project's GitHub Pages root and rebuilt on every push to `master`
**Open questions for planning:**
- The demo's new URL (for example `/discogs-ai-importer/demo/`) and whether the old demo deep links should redirect
- Whether the landing page is a route in this app's static export or a separate static page deployed beside it
- Updating the patrickclery.com card's "Live Demo" link and the README demo link to the new URL
**Plans:** 4/4 plans executed

Plans:
**Wave 1**
- [x] 09-01-PLAN.md — Tracer: demo basePath to /discogs-ai-importer/demo, site assembly (landing hero at the root, export under demo/, redirect stubs), smoke over the whole site; unit tests and stub styling

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 09-02-PLAN.md — Complete Plyrix-style landing page (sections, compare cards, note, link cards, footer), content test, og.png social image

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 09-03-PLAN.md — Safety gates: verifySite rules j-n, strict demo basePath for rule e, whole-artifact CLI, 320px no-overflow smoke check

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 09-04-PLAN.md — README and workflow comments, then push to master, watch the Demo site run, verify the live URLs

## Backlog

_None._

### Phase 10: Duotone app redesign

**Goal:** Fully redesign the app (upload, spines/review, settings and all shared UI) so it matches the duotone motif of the landing page (`landing/landing.css`), giving the app and project page one visual identity.
**Requirements**: TBD
**Depends on:** Phase 9
**Plans:** 12/12 plans executed (1 gap closure)

Plans:
**Wave 1**
- [x] 10-01-PLAN.md — Tracer: duotone tokens, cn, font-free layouts, demo banner, Empty + error page; parity tests

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 10-02-PLAN.md — Input and control primitives (button px-4 sm:px-6 per D-25, badge, input, select, checkbox, radio, toggle, field); duotone-variants test
- [x] 10-03-PLAN.md — Overlay and surface primitives (card, alert, dialog, menu, tooltip, toast, skeleton) + pink bulk bar; duotone-surfaces test
- [x] 10-04-PLAN.md — Shell: header (disc glyph, D-24 wrap below 640px), page title blocks, skeletons; 320px smoke harness

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 10-05-PLAN.md — /upload surfaces: dropzone tiles, queue rows, failure badge
- [x] 10-06-PLAN.md — /spines cards, crops, fields and card internals
- [x] 10-07-PLAN.md — /spines filter bar and tabs, page title, photo-section offset (D-25)
- [x] 10-08-PLAN.md — Matches, import state and notices; candidate-list D-21 labels
- [x] 10-09-PLAN.md — Dialogs: Keep one copy, Search releases, unclipped focus
- [x] 10-10-PLAN.md — /settings cards, fields and machine-value wells; D-21 labels

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 10-11-PLAN.md — Delete terminal components, rewrite touches tests, repo-wide guards, 320px smoke on all pages, phase gates

**Gap closure (UAT)** *(wave 1)*
- [x] 10-12-PLAN.md — G-10-3: sunken bg-muted fill on outline badges and the compact note pill; tests pin it; UI-SPEC Badge contract names it
