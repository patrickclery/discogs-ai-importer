# Phase 8 deferred items

## verify-export rule h flags the Discogs username locally (found in 08-02)

- **What:** `node scripts/demo/build-demo.ts` fails rule h on this machine: "secret value of key discogsUsername found in out/**/index.html" (every page).
- **Cause:** the local `secrets.json` holds `discogsUsername`, which is also the GitHub handle in the header's repo link (`src/components/app-header.tsx` REPO_URL, commit 00e6343). It predates Phase 8 and is unrelated to the crops. CI has no secrets file, so the published demo-pages job is unaffected.
- **Workaround used in 08-02:** `SECRETS_FILE=<scratch copy of secrets.json without discogsUsername> node scripts/demo/build-demo.ts`. All four real secrets are still scanned, and the result is PASS.
- **Owner decision:** either exempt `discogsUsername` from the rule h value scan (it is public, not a secret), or keep the strict scan and accept the env override for local builds.
