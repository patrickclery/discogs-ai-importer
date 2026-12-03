<!-- GSD:project-start source:PROJECT.md -->

## Project

**Discogs AI Importer**

A local, portable web app that turns photos of CD shelves into Discogs collection entries. The user drags and drops photos of disc spines; Claude's vision API reads every spine in a photo in a single call; each detected spine is cropped, stored locally (SQLite), matched against the Discogs database, reviewed/corrected by the user, and added to their Discogs collection. Built for a single user (the owner) cataloguing their own physical media.

**Core Value:** Photograph a shelf once and get every disc on it reliably into Discogs — with the spine image always visible next to what the AI read, so mistakes are easy to see and fix.

### Constraints

- **Port**: The app runs on **3001** (`pnpm dev`/`serve` pass `-p 3001`). Port 3000 is taken by Grafana on this machine; never start or point UAT at 3000.
- **Tech stack**: Next.js (App Router, TypeScript) — user's choice for the UI
- **Storage**: SQLite (preferred for portability); Postgres acceptable but not default
- **Cost**: Exactly one Claude vision call per uploaded photo; no per-spine AI calls; cache by image hash
- **Rate limits**: Discogs 60 req/min authenticated — must queue
- **Portability**: Whole app state (DB + images) lives in the project/data folder and can be copied elsewhere
- **Secrets**: API keys stored locally (.env or local settings), never committed

<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->

## Technology Stack

Full stack research, versions, alternatives and sources: `.planning/research/STACK.md`. Read it before changing dependencies or the Claude/Discogs call shape. Gotchas that the code alone won't teach:

- Pin `typescript@~6.0.3`; TS 7 breaks `next build`. Stay on Drizzle 0.45, not the 1.0 rc.
- Claude: use `messages.parse` + `output_config.format`. Forced `tool_choice`, `thinking: disabled` and `budget_tokens` return 400 on Opus 5.5 / Sonnet 5.5. No Haiku or older model IDs.
- Normalize images with sharp (EXIF rotate, <=2576 px long edge) and send and crop from that exact buffer. Boxes are integer pixels in that image's space; clamp them in code.
- Check `stop_reason` before trusting `parsed_output`.
- Discogs: PLAINTEXT OAuth 1.0a with an in-house client, a descriptive User-Agent, callback `http://127.0.0.1:3001/api/discogs/callback`, add to folder 1 (folder 0 is read-only), and every call goes through the rate-limit queue.
- Uploads go through a route handler, never a Server Action (1 MB limit), and are served from `data/`, never `public/`.
- No Redis, BullMQ or external job services: they break "copy the folder and it works".

<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-fast` for a trivial task inline, with no subagents and no PLAN.md
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
