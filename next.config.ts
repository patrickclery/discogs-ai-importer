import type { NextConfig } from 'next';

// NEXT_DIST_DIR lets the verify scripts build and start into .next/<name>
// while a long-running `next start` keeps serving the default .next build.
// Only .next itself or a direct child of it is accepted.
const distDir = /^\.next(\/[A-Za-z0-9_-]+)?$/.test(
  process.env.NEXT_DIST_DIR ?? '',
)
  ? (process.env.NEXT_DIST_DIR as string)
  : '.next';

const cssRules = {
  '*.css': {
    loaders: ['@tailwindcss/turbopack'],
    as: '*.css',
  },
};

const nextConfig: NextConfig = {
  distDir,
  // Project instructions live in .claude/CLAUDE.md; stop `next dev` writing AGENTS.md.
  agentRules: false,
  experimental: {
    // src/proxy.ts makes Next buffer every request body, by default only the
    // first 10 MB, silently (RESEARCH Pitfall 1). Matches MAX_UPLOAD_BYTES.
    proxyClientMaxBodySize: '64mb',
  },
  turbopack: {
    rules: cssRules,
  },
};

// Phase 5 demo (D-02): NEXT_PUBLIC_DEMO=1 builds a static export of the same
// app for GitHub Pages. Only *.demo.tsx/*.demo.ts files are routes, so every
// route handler, server action, proxy and real page drops out of the build;
// every /api call is answered in the browser by src/demo/fetch-shim.ts.
// No distDir: with output 'export' a custom distDir only renames out/, the
// build itself always goes to .next (scripts/demo/build-demo.ts builds in a
// scratch copy for that reason, D-20). assetPrefix follows basePath.
// The demo lives under /demo/ of the site: the site artifact's root holds the
// landing page from landing/, and scripts/demo/build-demo.ts moves this export
// under demo/ (Next writes every file at the root of out/ whatever the
// basePath, so the move is the build script's job, not Next's).
const DEMO_BASE_PATH = '/discogs-ai-importer/demo';

const demoConfig: NextConfig = {
  output: 'export',
  basePath: DEMO_BASE_PATH,
  trailingSlash: true,
  pageExtensions: ['demo.tsx', 'demo.ts'],
  agentRules: false,
  env: { NEXT_PUBLIC_BASE_PATH: DEMO_BASE_PATH },
  turbopack: {
    rules: cssRules,
    resolveAlias: {
      // Image URLs (D-08): covers and crops become static basePath assets.
      '@/lib/asset-urls': './src/demo/asset-urls.ts',
      // Settings (D-03, D-12): the server actions become an in-memory
      // client module, so the export holds no server action.
      '@/app/settings/actions': './src/demo/settings-actions.ts',
    },
  },
};

// D-20 guard (WR-05): a demo config always builds into .next and writes out/,
// so it would wipe the owner's real build if run in the checkout (directly,
// via `pnpm build`, or through a stray NEXT_PUBLIC_DEMO=1 in a .env* file,
// which Next loads before this file). Only scripts/demo/build-demo.ts sets
// the marker, and it builds in a scratch copy (or in place only in CI).
const DEMO_BUILD_MARKER = 'DEMO_BUILD_VIA_SCRIPT';

function selectConfig(): NextConfig {
  if (process.env.NEXT_PUBLIC_DEMO !== '1') return nextConfig;
  if (process.env[DEMO_BUILD_MARKER] !== '1') {
    throw new Error(
      'NEXT_PUBLIC_DEMO=1 is set but this is not a scripts/demo/build-demo.ts ' +
        "build. A demo build here would overwrite this checkout's .next. " +
        'Run `pnpm demo:build` (scratch copy) instead, and remove ' +
        'NEXT_PUBLIC_DEMO from any .env* file.',
    );
  }
  return demoConfig;
}

export default selectConfig();
