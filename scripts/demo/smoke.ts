// Headless smoke check of the site artifact (D-03, D-05, D-15).
// Serves <out> at /discogs-ai-importer/ on an ephemeral 127.0.0.1 port (never
// 3000 or 3001), then in headless Chrome with --dump-dom loads the landing
// page at the root, every demo page under demo/ and one redirect stub. It
// fails when a page lacks its marker or the demo banner, when a landing or
// demo file is missing, or when any request reached /api/ or left
// /discogs-ai-importer/. Local mode also loads the landing page in a 320px
// iframe harness (served from memory, never written to <out>), and the demo
// upload page likewise, and fails when a page scrolls sideways (scrollWidth
// above clientWidth).
//   node scripts/demo/smoke.ts [--out <dir>] [--expect "spines/=No spines yet"]...
//   node scripts/demo/smoke.ts --url https://patrickclery.com/discogs-ai-importer/
// --out defaults to the artifact recorded by build-demo (<scratch>/LATEST_OUT).
// --url takes the SITE ROOT of a live deploy: it skips the local server and
// only checks DOM markers there.
// CHROME_BIN overrides the browser. Node built-ins only.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { DEMO_BASE, SITE_BASE, stubRoutes } from './site.ts';
import { demoPageRoutes } from './verify-export.ts';

const REPO = path.resolve(import.meta.dirname, '..', '..');
const BASE = SITE_BASE;
const BANNER =
  'Demo — Claude and Discogs are simulated. Changes reset when you reload.';
const LANDING_H1 = 'Add a whole stack of CDs to Discogs with one photo.';
const LANDING_CTA = 'Try the live demo';
const NOT_FOUND_TEXT = 'This page could not be found';
/** The old deep link whose redirect stub is followed in the browser. */
const STUB_ROUTE = 'upload/';
const RESERVED_PORTS = new Set([3000, 3001]);
/** Phone width the landing page must fit without a horizontal scroll. */
const PHONE_WIDTH = 320;
/**
 * Pages that must fit PHONE_WIDTH without a horizontal scroll, relative to the
 * site root. Index 0 is the landing page, then the three demo app pages
 * (upload, spines, settings). The harness takes an index into this list, never a path.
 */
const PHONE_ROUTES = [
  '',
  'demo/upload/',
  'demo/spines/',
  'demo/settings/',
] as const;
/**
 * Smoke-only page, answered from memory at this exact path: it iframes one
 * PHONE_ROUTES page at PHONE_WIDTH and writes the iframe document's
 * scrollWidth and clientWidth (and the widest overflowing element, as a
 * debug aid) into the DOM, which --dump-dom can read. It is never written
 * to <out> (the artifact stays script-free) and never enters the request
 * log (it sits outside the site base).
 */
const HARNESS_PATH = '/__smoke__/overflow.html';
function harnessHtml(route: string): string {
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>overflow harness</title></head>
<body style="margin:0">
<iframe id="f" src="${BASE}/${route}" style="width:${PHONE_WIDTH}px;height:800px;border:0"></iframe>
<pre id="r">pending</pre>
<script>
document.getElementById('f').addEventListener('load', function () {
  // The demo pages render after hydration: wait (virtual time) before measuring.
  setTimeout(function () {
    var doc = document.getElementById('f').contentDocument;
    var d = doc.documentElement;
    var widest = '';
    var all = doc.body.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      if (all[i].getBoundingClientRect().right > d.clientWidth) {
        widest = all[i].tagName.toLowerCase() + '.' + String(all[i].className).split(' ')[0];
        break;
      }
    }
    document.getElementById('r').textContent =
      'SCROLLW=' + d.scrollWidth + ' CLIENTW=' + d.clientWidth + ' WIDEST=' + widest;
  }, 2000);
});
</script>
</body></html>
`;
}

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

type LogEntry = { path: string; status: number };

function scratchRoot(): string {
  return path.resolve(
    process.env.DEMO_SCRATCH_DIR ||
      path.join(os.tmpdir(), 'discogs-demo-build'),
  );
}

function parseArgs(argv: string[]): {
  out: string | null;
  url: string | null;
  expects: Array<{ route: string; text: string }>;
} {
  let out: string | null = null;
  let url: string | null = null;
  const expects: Array<{ route: string; text: string }> = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${a} needs a value`);
      return v;
    };
    if (a === '--out') out = path.resolve(next());
    else if (a === '--url') url = next();
    else if (a === '--expect') {
      const v = next();
      const eq = v.indexOf('=');
      if (eq <= 0) throw new Error(`--expect wants "<route>=<text>", got ${v}`);
      expects.push({ route: v.slice(0, eq), text: v.slice(eq + 1) });
    } else throw new Error(`unknown argument ${a}`);
  }
  return { out, url, expects };
}

function defaultOut(): string {
  const latest = path.join(scratchRoot(), 'LATEST_OUT');
  if (!fs.existsSync(latest)) {
    throw new Error(
      `no --out given and ${latest} is missing; run scripts/demo/build-demo.ts first`,
    );
  }
  return fs.readFileSync(latest, 'utf8').trim();
}

function startStatic(
  outDir: string,
  logEntries: LogEntry[],
): Promise<http.Server> {
  const notFound = path.join(outDir, '404.html');
  const server = http.createServer((req, res) => {
    const reqPath = new URL(req.url ?? '/', 'http://x').pathname;
    if (reqPath === HARNESS_PATH) {
      // Only a decimal index into PHONE_ROUTES selects the page; the iframe
      // src is built from the constant, never from request text.
      const raw = new URL(req.url ?? '/', 'http://x').searchParams.get('route');
      const index = raw !== null && /^\d+$/.test(raw) ? Number(raw) : -1;
      const route = PHONE_ROUTES[index];
      if (route === undefined) {
        res.writeHead(404, { 'content-type': 'text/plain' });
        res.end('not found');
        return;
      }
      res.writeHead(200, {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
      });
      res.end(harnessHtml(route));
      return;
    }
    const send = (status: number, file: string | null) => {
      logEntries.push({ path: reqPath, status });
      if (!file) {
        res.writeHead(status, { 'content-type': 'text/plain' });
        res.end('not found');
        return;
      }
      res.writeHead(status, {
        'content-type':
          CONTENT_TYPES[path.extname(file).toLowerCase()] ??
          'application/octet-stream',
        'cache-control': 'no-store',
      });
      fs.createReadStream(file).pipe(res);
    };
    if (reqPath === BASE) {
      logEntries.push({ path: reqPath, status: 301 });
      res.writeHead(301, { location: `${BASE}/` });
      res.end();
      return;
    }
    if (!reqPath.startsWith(`${BASE}/`)) {
      send(404, null);
      return;
    }
    let rel: string;
    try {
      rel = decodeURIComponent(reqPath.slice(BASE.length + 1));
    } catch {
      send(400, null);
      return;
    }
    const target = path.resolve(outDir, rel);
    if (target !== outDir && !target.startsWith(`${outDir}${path.sep}`)) {
      send(404, null);
      return;
    }
    let file = target;
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      file = path.join(file, 'index.html');
    }
    if (fs.existsSync(file) && fs.statSync(file).isFile()) send(200, file);
    else send(404, fs.existsSync(notFound) ? notFound : null);
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function findChrome(): string {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  const dirs = (process.env.PATH ?? '').split(path.delimiter);
  for (const name of ['google-chrome-stable', 'google-chrome', 'chromium']) {
    for (const d of dirs) {
      const p = path.join(d, name);
      try {
        fs.accessSync(p, fs.constants.X_OK);
        return p;
      } catch {}
    }
  }
  throw new Error(
    'no Chrome found (set CHROME_BIN or install google-chrome-stable/chromium)',
  );
}

const profiles = new Set<string>();

function cleanupProfiles(): void {
  for (const dir of profiles) fs.rmSync(dir, { recursive: true, force: true });
  profiles.clear();
}

function dumpDom(chrome: string, url: string): Promise<string> {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-smoke-chrome-'));
  profiles.add(profile);
  return new Promise((resolve, reject) => {
    execFile(
      chrome,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        `--user-data-dir=${profile}`,
        '--virtual-time-budget=10000',
        '--dump-dom',
        url,
      ],
      { timeout: 90_000, maxBuffer: 64 * 1024 * 1024 },
      (err, stdout, stderr) => {
        fs.rmSync(profile, { recursive: true, force: true });
        profiles.delete(profile);
        if (err)
          reject(
            new Error(`chrome failed on ${url}: ${err.message}\n${stderr}`),
          );
        else resolve(stdout);
      },
    );
  });
}

function pageUrl(base: string, route: string): string {
  const b = base.endsWith('/') ? base : `${base}/`;
  return route === '/' ? b : `${b}${route}`;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const routes = demoPageRoutes(REPO);
  for (const e of args.expects) {
    if (!routes.includes(e.route)) {
      throw new Error(
        `--expect route ${e.route} is not a demo page (${routes.join(', ')})`,
      );
    }
  }
  if (!stubRoutes(routes).includes(STUB_ROUTE)) {
    throw new Error(`${STUB_ROUTE} is not a redirect stub route of this site`);
  }
  const chrome = findChrome();
  const failures: string[] = [];
  const logEntries: LogEntry[] = [];
  let server: http.Server | null = null;
  let base: string;
  let localOut: string | null = null;
  let localPort: number | null = null;
  if (args.url) {
    base = args.url;
  } else {
    const outDir = args.out ?? defaultOut();
    if (!fs.existsSync(path.join(outDir, '404.html'))) {
      throw new Error(
        `${outDir} does not look like a site artifact (no 404.html)`,
      );
    }
    localOut = outDir;
    server = await startStatic(outDir, logEntries);
    const { port } = server.address() as AddressInfo;
    if (RESERVED_PORTS.has(port)) {
      throw new Error(`refusing reserved port ${port}`);
    }
    localPort = port;
    base = `http://127.0.0.1:${port}${BASE}/`;
    console.log(`[smoke] serving ${outDir} at ${base}`);
  }
  const siteRoot = `${base.replace(/\/+$/, '')}/`;
  try {
    // Check 1: the landing page at the site root (no demo banner there).
    const landing = await dumpDom(chrome, siteRoot);
    const landingMissing: string[] = [];
    if (!landing.includes(LANDING_H1)) landingMissing.push(`"${LANDING_H1}"`);
    if (!landing.includes(LANDING_CTA)) landingMissing.push(`"${LANDING_CTA}"`);
    if (!landing.includes(`href="${DEMO_BASE}/"`))
      landingMissing.push(`a link to ${DEMO_BASE}/`);
    if (landingMissing.length > 0) {
      failures.push(`landing: DOM lacks ${landingMissing.join(', ')}`);
    } else if (landing.includes(BANNER)) {
      failures.push('landing: DOM shows the demo banner');
    } else {
      console.log('[smoke] landing OK');
    }

    // Check 1b: no horizontal scroll at 320px. A cross-origin iframe cannot
    // be read, so this runs against the local server only.
    if (localPort !== null) {
      for (let i = 0; i < PHONE_ROUTES.length; i++) {
        const label = i === 0 ? 'landing' : PHONE_ROUTES[i];
        const dom = await dumpDom(
          chrome,
          `http://127.0.0.1:${localPort}${HARNESS_PATH}?route=${i}`,
        );
        // Digits only: the harness script source also appears in the dump.
        const m = /SCROLLW=(\d+) CLIENTW=(\d+) WIDEST=([^<\s]*)/.exec(dom);
        if (!m) {
          failures.push(
            `${label}: the ${PHONE_WIDTH}px overflow check did not report`,
          );
        } else if (Number(m[1]) > Number(m[2])) {
          failures.push(
            `${label} overflows at ${PHONE_WIDTH}px (scrollWidth ${m[1]} > clientWidth ${m[2]}; widest ${m[3] || 'unknown'})`,
          );
        } else {
          console.log(
            `[smoke] ${label} at ${PHONE_WIDTH}px OK (scrollWidth ${m[1]}, clientWidth ${m[2]})`,
          );
        }
      }
    } else {
      console.log(`[smoke] skipping the ${PHONE_WIDTH}px check (--url mode)`);
    }

    // Check 2: every demo page, under demo/.
    for (const route of routes) {
      const url = pageUrl(`${siteRoot}demo/`, route);
      const dom = await dumpDom(chrome, url);
      const missing: string[] = [];
      if (!dom.includes(BANNER)) missing.push('the demo banner');
      for (const e of args.expects) {
        if (e.route === route && !dom.includes(e.text))
          missing.push(`"${e.text}"`);
      }
      if (missing.length > 0) {
        failures.push(`${route}: DOM lacks ${missing.join(', ')}`);
      } else {
        console.log(`[smoke] ${route} OK`);
      }
    }

    // Check 3: an old deep link redirects to a real demo page. The demo's
    // 404 page also renders the banner, so the negative check is what proves
    // the meta refresh landed on a real page.
    const stubDom = await dumpDom(chrome, `${siteRoot}${STUB_ROUTE}`);
    // The not-found text also sits inside every page's script payload, so
    // only the rendered markup counts.
    const stub = stubDom.replace(/<script[\s\S]*?<\/script>/g, '');
    if (!stub.includes(BANNER) || stub.includes(NOT_FOUND_TEXT)) {
      failures.push(`stub ${STUB_ROUTE}: did not land on the demo page`);
    } else if (localOut) {
      const stubFile = path.join(localOut, STUB_ROUTE, 'index.html');
      const html = fs.existsSync(stubFile)
        ? fs.readFileSync(stubFile, 'utf8')
        : '';
      if (!html.includes(`url=${DEMO_BASE}/${STUB_ROUTE}`)) {
        failures.push(`stub ${STUB_ROUTE}: no refresh to ${DEMO_BASE}/`);
      } else {
        console.log(`[smoke] stub ${STUB_ROUTE} OK`);
      }
    } else {
      console.log(`[smoke] stub ${STUB_ROUTE} OK`);
    }
  } finally {
    server?.close();
    cleanupProfiles();
  }

  const mustExist = (p: string): boolean =>
    p.startsWith(`${DEMO_BASE}/_next/`) ||
    p.startsWith(`${DEMO_BASE}/demo-assets/`) ||
    p === `${BASE}/landing.css` ||
    p === `${BASE}/preview.svg`;
  for (const e of logEntries) console.log(`[smoke] ${e.status} ${e.path}`);
  for (const e of logEntries) {
    if (e.path.startsWith('/api/')) {
      failures.push(`request reached the static host: ${e.path}`);
    } else if (
      !e.path.startsWith(`${BASE}/`) &&
      e.path !== BASE &&
      e.path !== '/favicon.ico'
    ) {
      failures.push(`request outside ${BASE}/: ${e.path}`);
    } else if (e.status === 404) {
      if (mustExist(e.path)) {
        failures.push(`missing file: ${e.path}`);
      } else {
        console.warn(`[smoke] warning: 404 ${e.path}`);
      }
    }
  }
  if (failures.length > 0) {
    for (const f of failures) console.error(`[smoke] FAIL ${f}`);
    throw new Error(`${failures.length} smoke check(s) failed`);
  }
  const phone = localPort !== null ? `, ${PHONE_WIDTH}px no-overflow` : '';
  console.log(
    `[smoke] PASS landing, ${routes.length} demo page(s), 1 redirect stub${phone}, zero /api requests`,
  );
}

process.on('exit', cleanupProfiles);

main().catch((err) => {
  console.error(`[smoke] ${(err as Error).message}`);
  cleanupProfiles();
  process.exit(1);
});
