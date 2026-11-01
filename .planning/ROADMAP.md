# Roadmap: Discogs AI Importer

## Milestones

- ✅ **v1 MVP** — Phases 1-4 (shipped 2026-10-23)
- ✅ **v1.1 Demo & Polish** — Phases 5-7 (shipped 2026-10-28)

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

### Next milestone (not yet named)

- [x] Phase 8: Straighten tilted spine crops (completed 2026-11-01)

### Phase 8: Straighten tilted spine crops

**Goal:** A tilted spine's crop is rotated so its text runs perfectly horizontal and neighbouring spines no longer bleed into it
**Depends on:** Phase 7
**Source:** Promoted from backlog 999.1 (Phase 02 UAT Test 4, deferred 2026-10-20)
**Problem:** Crops of tilted spines are axis-aligned boxes, so they sit at a slant and neighbouring spines bleed in; `crop.ts` only rotates in 90-degree steps
**Plans:** 2/2 plans complete

Plans:
**Wave 1**
- [x] 08-01-PLAN.md — Tracer: local tilt estimate plus band-model straightened cut through cutSpine in the scan job; confidence rule; edge fit and real-photo guard

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 08-02-PLAN.md — Re-cut and rebuild the demo with cutSpine; developer tilt report with before/after montages over all saved real reads

## Backlog

_None._
