// Site layout of the GitHub Pages artifact: the landing page at the root, the
// Next demo export under demo/, and a redirect stub for each old demo deep
// link (upload/, spines/, settings/ used to be the demo's own pages).
// Node built-ins only. Run by node with type stripping, so erasable
// TypeScript only. Nothing executes at import: build-demo.ts, smoke.ts and
// the unit tests import it. No import from any other local module, so
// verify-export.ts can import from here without a cycle.
import fs from 'node:fs';
import path from 'node:path';

/** Origin the artifact is deployed under (canonical URLs only). */
export const SITE_ORIGIN = 'https://patrickclery.com';
/** Path the whole site lives under. */
export const SITE_BASE = '/discogs-ai-importer';
/**
 * Path the demo lives under. Must equal DEMO_BASE_PATH in next.config.ts;
 * src/demo/site.test.ts asserts it.
 */
export const DEMO_BASE = `${SITE_BASE}/demo`;

/**
 * The exact files copied from landing/ to the artifact root. og.png is the
 * social preview, rendered by hand from preview.svg (scripts/landing/render-og.ts).
 */
export const LANDING_FILES: readonly string[] = [
  'index.html',
  'landing.css',
  'preview.svg',
  'og.png',
  'shelf.webp',
];

/** A stub route: lowercase path segments, each followed by a slash. */
export const STUB_ROUTE_RE = /^[a-z0-9-]+(?:\/[a-z0-9-]+)*\/$/;

function checkStubRoute(route: string): void {
  if (!STUB_ROUTE_RE.test(route)) {
    throw new Error(`unsafe stub route: ${route}`);
  }
}

/**
 * The routes that get a redirect stub: every route except '/', in input
 * order. Routes come from demoPageRoutes, never from request data; the
 * validation keeps a traversal like '../x/' or an absolute URL from ever
 * reaching a redirect target.
 */
export function stubRoutes(routes: string[]): string[] {
  const out: string[] = [];
  for (const route of routes) {
    if (route === '/') continue;
    checkStubRoute(route);
    out.push(route);
  }
  return out;
}

/** The whole HTML document of the redirect stub for an old demo route. */
export function renderStub(route: string): string {
  checkStubRoute(route);
  const target = `${DEMO_BASE}/${route}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0F172A">
<meta http-equiv="refresh" content="0; url=${target}">
<meta name="robots" content="noindex">
<link rel="canonical" href="${SITE_ORIGIN}${target}">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="${SITE_BASE}/landing.css">
<title>The demo has moved</title>
</head>
<body class="stub">
<main class="stub-main">
<h1>The demo has moved</h1>
<p>The demo now lives at the address below. If you are not taken there, open it yourself.</p>
<a class="button button-primary" href="${target}">Open the demo</a>
<p class="stub-path">${target}</p>
</main>
</body>
</html>
`;
}

/**
 * Turn a fresh Next export in outDir into the site artifact, in place:
 * the export moves under outDir/demo, its 404.html is copied to the root
 * (GitHub Pages serves the root 404.html for every miss), the LANDING_FILES
 * are copied in from landingDir, and a redirect stub is written for each
 * non-root route. Refuses to run twice on the same outDir.
 */
export function assembleSite(
  outDir: string,
  landingDir: string,
  routes: string[],
): void {
  const demoDir = path.join(outDir, 'demo');
  if (fs.existsSync(demoDir)) {
    throw new Error(`${demoDir} already exists; refusing to assemble twice`);
  }
  // Validate everything that can fail before moving anything.
  const stubs = stubRoutes(routes);
  if (!fs.existsSync(path.join(outDir, '404.html'))) {
    throw new Error('the Next export has no 404.html');
  }
  for (const name of LANDING_FILES) {
    if (!fs.existsSync(path.join(landingDir, name))) {
      throw new Error(`landing/${name} is missing`);
    }
  }

  // MOVE, never copy: a copy would leave a second _next/ at the root.
  const entries = fs.readdirSync(outDir);
  fs.mkdirSync(demoDir);
  for (const entry of entries) {
    fs.renameSync(path.join(outDir, entry), path.join(demoDir, entry));
  }
  fs.copyFileSync(
    path.join(demoDir, '404.html'),
    path.join(outDir, '404.html'),
  );
  for (const name of LANDING_FILES) {
    fs.copyFileSync(path.join(landingDir, name), path.join(outDir, name));
  }
  for (const route of stubs) {
    const dir = path.join(outDir, route);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), renderStub(route));
  }
}
