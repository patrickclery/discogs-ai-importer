---
phase: quick-261128-om1
plan: 01
subsystem: claude-cli
tags: [auth, billing-guard, docker, oauth-token]
requires: []
provides:
  - "oauth_token on apiProvider firstParty classified as subscription auth"
  - "non-firstParty apiProvider classified as other for every authMethod"
affects: [upload, settings, rescan, scan_photo, testClaude]
key-files:
  modified:
    - src/server/claude/cli.ts
    - src/server/claude/cli.test.ts
    - test/fixtures/fake-claude.mjs
decisions:
  - "oauth_token counts as subscription only with apiProvider exactly firstParty"
  - "Any present non-firstParty apiProvider is other, claude.ai included; claude.ai with no apiProvider stays subscription"
  - "claude-cli-card.tsx and claude-types.ts left unchanged"
status: complete
completed: 2026-11-28
actuals:
  tokens: 6000
  tasks: 2
  commits: 2
plan_head_before: de78262e486cb098dbdff3aee79b51906d8ec667
plan_head_after: 4dd18459b6c91be8d390bc13caa31d4ca932df9f
---

# Quick 261128-om1: oauth_token login treated as subscription

A `claude setup-token` login (authMethod oauth_token, apiProvider firstParty, no subscriptionType) now yields auth.state 'subscription', so isClaudeReady passes in the Docker container and the Upload page, rescan route, scan_photo handler and Test Claude are unblocked.

## What changed

- `src/server/claude/cli.ts`: `AuthStatusSchema` parses `apiProvider` (classification only, not returned). `readAuth` now returns 'other' for any present non-firstParty provider, 'subscription' for claude.ai, and 'subscription' for oauth_token only when apiProvider is exactly 'firstParty'. API-key logins and a missing provider on oauth_token stay 'other'.
- `test/fixtures/fake-claude.mjs`: new `oauth-token` mode (no subscriptionType key) and `FAKE_CLAUDE_API_PROVIDER` override (`omit` removes the key). Default output of existing modes is unchanged.
- `src/server/claude/cli.test.ts`: tracer test plus tests for bedrock/vertex, omitted provider, claude.ai cross-guard, API-billing env strip on the oauth_token path (no CANARY leak), isClaudeReady, and testClaude (one -p call on firstParty, zero on bedrock).

## Commits

- 9578998 feat: oauth_token on firstParty as subscription (tracer)
- 4dd1845 fix: non-firstParty provider guard and billing-guard tests

## Verification

- Scoped cli run: 33 passed, 0 failed (16 skipped). Tracer was red before the cli.ts edit; the vertex half of test C was red before the provider guard.
- Other fake-CLI consumers (rescan route, scan-photo, reconcile, vision run): 54/54.
- biome check clean; `pnpm typecheck` clean.
- Live container: /settings shows the Subscription badge once, no "API billing" warning; /upload has no "The Claude CLI isn" alert. The visual human-check was not performed.

## Decision: Settings card copy

`src/components/claude-cli-card.tsx` and `src/lib/claude-types.ts` are unchanged. An oauth_token/firstParty login now renders the Subscription badge with an empty detail slot (the CLI prints no subscriptionType for a token login), which is accurate. The warning copy is reached only by real non-subscription logins.

## Deviations from Plan

None - plan executed as written. The 3 pre-existing runProcess failures in the container were excluded by the scoped gate as planned.

## Known Stubs

None.

## Self-Check: PASSED

Files modified exist, commits 9578998 and 4dd1845 are in HEAD history.
