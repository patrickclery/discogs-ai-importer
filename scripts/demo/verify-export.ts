// Checks a site artifact before it can be published (D-03, D-06, D-18,
// T-05-01..03, T-05-08, T-09-09..11). The artifact is the landing page at the
// root and the Next demo export under demo/. verifyExport checks the export
// (rules a-i, run on out/demo); verifySite checks the whole artifact (rules
// j-n: layout, landing assets, redirect stubs, root pages, shared scans).
// Every rule fails with a short message naming it and never prints a secret
// value. Rule i: the demo stays dark-only (Phase 7).
//   node scripts/demo/verify-export.ts [--out ./out] [--next ./.next] [--secrets ./secrets.json]
// --out is the artifact root: <out>/demo gets rules a-i and <out> gets j-n.
// The secrets file defaults to $SECRETS_FILE or ./secrets.json, like the app.
// build-demo.ts calls both after every build. Node built-ins only.
import fs from 'node:fs';
import path from 'node:path';
import {
  DEMO_BASE,
  LANDING_FILES,
  renderStub,
  SITE_BASE,
  stubRoutes,
} from './site.ts';

const REPO = path.resolve(import.meta.dirname, '..', '..');
const CROPS_MAX_BYTES = 1_650_000;
const FORBIDDEN_STRINGS = [
  'better-sqlite3',
  'drizzle-orm',
  'heic-decode',
  'child_process',
  'server-only',
  'node:fs',
  'node:child_process',
];
/**
 * A server action call in a client bundle, whatever the id or minifier
 * shape: `(0,x.createServerReference)("id",…)` or `createServerReference(…)`.
 * React's own definition (`createServerReference=function`) and re-export
 * getter (`createServerReference:function`) are not calls, so a clean demo
 * bundle never matches (WR-04).
 */
export const SERVER_ACTION_RE = /createServerReference\s*\)?\s*\(/;
const ASSET_ALLOW = [
  /^vision\.jpg$/,
  /^thumb\.webp$/,
  /^crops\/\d{2}\.webp$/,
  /^covers\/\d+\.svg$/,
];
const TEXT_EXT = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.txt',
  '.svg',
  '.map',
  '.xml',
  '.webmanifest',
]);
/** Same floor as the Discogs recorder's leak check (a short username). */
export const SECRET_MIN_LENGTH = 4;
/**
 * Env vars whose values must never ship: SECRET_ENV_NAMES in
 * src/server/secrets.ts plus the API key the Claude CLI wrapper strips.
 */
export const SECRET_ENV_VARS = [
  'DISCOGS_CONSUMER_KEY',
  'DISCOGS_CONSUMER_SECRET',
  'ANTHROPIC_API_KEY',
] as const;
/**
 * Well-known credential shapes (rule h). CI has no secrets file and no
 * DISCOGS_* values, so these keep the published build's scan meaningful.
 * Messages name the label only, never the match.
 */
export const SECRET_PATTERNS: ReadonlyArray<{ label: string; re: RegExp }> = [
  { label: 'Anthropic API key', re: /sk-ant-[A-Za-z0-9_-]{20,}/ },
  {
    label: 'GitHub token',
    re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})/,
  },
  { label: 'AWS access key id', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: 'private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { label: 'Slack token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
  {
    label: 'Discogs OAuth PLAINTEXT signature',
    re: /oauth_signature="?[A-Za-z0-9]{10,}(?:&|%26)[A-Za-z0-9]{10,}/,
  },
];

export type EnvMap = Record<string, string | undefined>;

/** The secrets file the app reads: $SECRETS_FILE or <cwd>/secrets.json. */
export function resolveSecretsPath(
  cwd: string,
  env: EnvMap = process.env,
): string {
  return path.resolve(cwd, env.SECRETS_FILE || 'secrets.json');
}

/** Routes of every src/app/**\/page.demo.tsx: '/' for the root, else 'a/b/'. */
export function demoPageRoutes(repoRoot: string): string[] {
  const appDir = path.join(repoRoot, 'src', 'app');
  const routes: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name === 'page.demo.tsx') {
        const segs = path
          .relative(appDir, dir)
          .split(path.sep)
          .filter((s) => s !== '' && !/^\(.*\)$/.test(s));
        routes.push(segs.length === 0 ? '/' : `${segs.join('/')}/`);
      }
    }
  };
  walk(appDir);
  return routes.sort();
}

/** True when the first <html> tag's class attribute has the `dark` token. */
function htmlHasDarkClass(html: string): boolean {
  const tag = html.match(/<html\b[^>]*>/i)?.[0];
  const cls = tag?.match(/\sclass="([^"]*)"/)?.[1] ?? '';
  return cls.split(/\s+/).includes('dark');
}

/**
 * True when a <meta name="color-scheme"> is dark-only (has `dark`, not
 * `light`), in any attribute order.
 */
function hasDarkColorSchemeMeta(html: string): boolean {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (!/\sname="color-scheme"/i.test(tag)) continue;
    const tokens = (tag.match(/\scontent="([^"]*)"/i)?.[1] ?? '').split(/\s+/);
    if (tokens.includes('dark') && !tokens.includes('light')) return true;
  }
  return false;
}

function listFiles(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else out.push(full);
    }
  };
  walk(dir);
  return out;
}

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function isEmptyObject(v: unknown): boolean {
  return (
    typeof v === 'object' &&
    v !== null &&
    !Array.isArray(v) &&
    Object.keys(v).length === 0
  );
}

/** Every string value in a JSON tree, with its key path (never logged). */
function stringValues(v: unknown, at: string, out: Array<[string, string]>) {
  if (typeof v === 'string') out.push([at, v]);
  else if (Array.isArray(v)) {
    v.forEach((x, i) => {
      stringValues(x, `${at}[${i}]`, out);
    });
  } else if (typeof v === 'object' && v !== null) {
    for (const [k, x] of Object.entries(v)) {
      stringValues(x, at ? `${at}.${k}` : k, out);
    }
  }
}

export type VerifyResult = {
  ok: boolean;
  failures: string[];
  files: number;
  /** Known secret values scanned for (0 in CI; the patterns still run). */
  secretValues?: number;
};

type Fail = (rule: string, msg: string) => void;
type SecretValue = { key: string; buf: Buffer };

/**
 * Secret values to scan for (rule h): the secrets file's string values and
 * the SECRET_ENV_VARS values. Keys are named in messages, values never.
 */
function collectSecretValues(
  secretsPath: string | null,
  env: EnvMap,
  fail: Fail,
): SecretValue[] {
  const secrets: Array<[string, string]> = [];
  if (secretsPath && fs.existsSync(secretsPath)) {
    try {
      const found: Array<[string, string]> = [];
      stringValues(readJson(secretsPath), '', found);
      for (const [k, v] of found) secrets.push([`key ${k}`, v]);
    } catch {
      fail('h', 'secrets file exists but is not readable JSON; cannot scan');
    }
  }
  for (const name of SECRET_ENV_VARS) {
    const v = env[name]?.trim();
    if (v) secrets.push([`env ${name}`, v]);
  }
  return secrets
    .filter(([, v]) => v.length >= SECRET_MIN_LENGTH)
    .map(([key, v]) => ({ key, buf: Buffer.from(v, 'utf8') }));
}

/**
 * Rules d, g and h for one file, shared by the demo export and the site's
 * root files so both follow one policy: no server code, no HEIC or family
 * photo, no secret value or secret-shaped string. `label` is the folder
 * name used in messages (out, out/demo).
 */
function scanFile(
  label: string,
  rel: string,
  buf: Buffer,
  ext: string,
  secretValues: SecretValue[],
  fail: Fail,
): void {
  const text = TEXT_EXT.has(ext) ? buf.toString('utf8') : null;

  // d. no server code in the bundle
  if (text !== null) {
    for (const s of FORBIDDEN_STRINGS) {
      if (text.includes(s)) fail('d', `${label}/${rel} contains '${s}'`);
    }
    if (SERVER_ACTION_RE.test(text)) {
      fail('d', `${label}/${rel} contains a server action reference`);
    }
  }

  // g. never the HEIC original or the owner's mother's photos (D-06)
  if (ext === '.heic' || ext === '.heif') {
    fail('g', `${label}/${rel} is a HEIC/HEIF file`);
  }
  if (text !== null && (text.includes('IMG_35') || text.includes('img-35'))) {
    fail('g', `${label}/${rel} mentions a family photo (IMG_35/img-35)`);
  }

  // h. no secret value anywhere (binary files included), and no
  // secret-shaped string in any text file
  for (const s of secretValues) {
    if (buf.includes(s.buf)) {
      fail('h', `secret value of ${s.key} found in ${label}/${rel}`);
    }
  }
  if (text !== null) {
    for (const p of SECRET_PATTERNS) {
      if (p.re.test(text)) {
        fail(
          'h',
          `${label}/${rel} contains a secret-shaped string (${p.label})`,
        );
      }
    }
  }
}

export function verifyExport(opts: {
  outDir: string;
  nextDir: string;
  secretsPath: string | null;
  repoRoot?: string;
  /** Source of SECRET_ENV_VARS values; defaults to process.env. */
  env?: EnvMap;
  /** Folder name used in messages; 'out' by default, 'out/demo' in a site. */
  label?: string;
}): VerifyResult {
  const failures: string[] = [];
  const fail: Fail = (rule, msg) => failures.push(`[${rule}] ${msg}`);
  const label = opts.label ?? 'out';
  const outDir = path.resolve(opts.outDir);
  if (!fs.existsSync(outDir) || !fs.statSync(outDir).isDirectory()) {
    fail('a', `export folder ${outDir} does not exist`);
    return { ok: false, failures, files: 0 };
  }
  const files = listFiles(outDir);
  const relOf = (f: string) =>
    path.relative(outDir, f).split(path.sep).join('/');

  // a. every demo page and the 404 page were exported
  for (const route of demoPageRoutes(opts.repoRoot ?? REPO)) {
    const page = route === '/' ? 'index.html' : `${route}index.html`;
    if (!fs.existsSync(path.join(outDir, page))) {
      fail('a', `missing page ${label}/${page}`);
    }
  }
  if (!fs.existsSync(path.join(outDir, '404.html'))) {
    fail('a', `missing ${label}/404.html`);
  }

  // b. no route handler output
  if (fs.existsSync(path.join(outDir, 'api'))) {
    fail('b', `${label}/api exists (route handlers leaked into the export)`);
  }

  // c. no server actions, no proxy/middleware (D-03)
  const serverDir = path.join(opts.nextDir, 'server');
  // A missing manifest fails like the middleware one: without it the
  // check would pass silently (WR-04).
  const srm = path.join(serverDir, 'server-reference-manifest.json');
  try {
    const m = readJson(srm) as Record<string, unknown>;
    if (!isEmptyObject(m.node) || !isEmptyObject(m.edge)) {
      fail(
        'c',
        'server-reference manifest not empty (server actions in the build)',
      );
    }
  } catch {
    fail('c', `server-reference manifest missing or unreadable at ${srm}`);
  }
  const mw = path.join(serverDir, 'middleware-manifest.json');
  try {
    const m = readJson(mw) as Record<string, unknown>;
    if (!isEmptyObject(m.middleware)) {
      fail('c', 'middleware manifest not empty (proxy in the build)');
    }
  } catch {
    fail('c', `middleware manifest missing or unreadable at ${mw}`);
  }

  // h (values): secrets-file and env secret values, key names only in messages
  const secretValues = collectSecretValues(
    opts.secretsPath,
    opts.env ?? process.env,
    fail,
  );

  let cropBytes = 0;
  for (const file of files) {
    const rel = relOf(file);
    const ext = path.extname(file).toLowerCase();
    const buf = fs.readFileSync(file);
    const text = TEXT_EXT.has(ext) ? buf.toString('utf8') : null;

    // d, g, h: server code, family photos, secrets
    scanFile(label, rel, buf, ext, secretValues, fail);

    // e. root-relative URLs carry the demo's basePath (RESEARCH Pitfall 7).
    // The export lives under demo/, so the prefix is DEMO_BASE; a page that
    // still carries the old /discogs-ai-importer/ prefix fails.
    if (ext === '.html' && text !== null) {
      for (const url of rootRelativeUrls(text)) {
        if (!url.startsWith(`${DEMO_BASE}/`)) {
          fail('e', `${label}/${rel} has a URL without the basePath: ${url}`);
        }
      }
    }

    // f. demo-assets allowlist and crop budget (D-18)
    if (rel.startsWith('demo-assets/')) {
      const a = rel.slice('demo-assets/'.length);
      if (!ASSET_ALLOW.some((re) => re.test(a))) {
        fail('f', `${label}/${rel} is not an allowed demo asset`);
      }
      if (a.startsWith('crops/')) cropBytes += buf.byteLength;
    }
  }
  // i. the demo stays dark-only (Phase 7): every layout-rendered page has
  // the dark class token on <html>. Missing pages are rule a's job.
  // The root index.html is the client-redirect shell, rendered without the
  // layout (no class), so it passes on either the class or the
  // <meta name="color-scheme" content="dark"> from layout.demo.tsx's
  // viewport export (WR-01). It is the demo's landing URL, so it is checked.
  const layoutPages = demoPageRoutes(opts.repoRoot ?? REPO)
    .filter((route) => route !== '/')
    .map((route) => `${route}index.html`);
  layoutPages.push('404.html');
  const darkPages = [
    ...layoutPages.map((page) => ({ page, metaOk: false })),
    { page: 'index.html', metaOk: true },
  ];
  for (const { page, metaOk } of darkPages) {
    const file = path.join(outDir, page);
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, 'utf8');
    if (!htmlHasDarkClass(html) && !(metaOk && hasDarkColorSchemeMeta(html))) {
      fail(
        'i',
        `export is not dark-only: <html> lacks the dark class (${label}/${page})`,
      );
    }
  }

  if (cropBytes >= CROPS_MAX_BYTES) {
    fail(
      'f',
      `spine crops total ${cropBytes} bytes (limit ${CROPS_MAX_BYTES - 1})`,
    );
  }

  return {
    ok: failures.length === 0,
    failures,
    files: files.length,
    secretValues: secretValues.length,
  };
}

/** True when the buffer is a PNG whose IHDR says width x height. */
function isPngOfSize(buf: Buffer, width: number, height: number): boolean {
  return (
    buf.length >= 24 &&
    buf.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
    buf.subarray(12, 16).toString('ascii') === 'IHDR' &&
    buf.readUInt32BE(16) === width &&
    buf.readUInt32BE(20) === height
  );
}

/**
 * Loose tripwire for a script element or an inline on* event handler. The
 * handler may follow whitespace, a slash (`<svg/onload=...>`) or a closing
 * quote. hasScript() adds the quote-aware attribute check on top of this.
 */
const SCRIPT_RE = /<script\b|<[a-z][^>]*[\s/"']on[a-z]+\s*=/i;

/** One tag: its lowercased name and attributes (name lowercased, first wins). */
interface HtmlTag {
  tag: string;
  attrs: Map<string, string>;
}

/**
 * Every tag in the page, with quote-aware attribute parsing: double quoted,
 * single quoted and unquoted values, and a `>` inside a quoted value does
 * not end the tag. Script element bodies and comments are dropped first so
 * inline JavaScript text is never read as markup (the script element itself
 * is still reported, with its own attributes).
 */
function htmlTags(html: string): HtmlTag[] {
  const markup = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<script\b[^>]*>)[\s\S]*?<\/script\s*>/gi, '$1');
  const out: HtmlTag[] = [];
  const tagRe = /<([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi;
  for (const [, tag, rest] of markup.matchAll(tagRe)) {
    const attrs = new Map<string, string>();
    const attrRe =
      /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+)))?/g;
    for (const m of rest.matchAll(attrRe)) {
      const name = m[1].toLowerCase();
      if (!attrs.has(name)) attrs.set(name, m[2] ?? m[3] ?? m[4] ?? '');
    }
    out.push({ tag: tag.toLowerCase(), attrs });
  }
  return out;
}

/** A URL value with whitespace/control chars removed and entities decoded. */
function normalizeUrl(value: string): string {
  const char = (code: number): string =>
    code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
  const decoded = value
    .replace(/&#x([0-9a-f]+);?/gi, (_, h: string) =>
      char(Number.parseInt(h, 16)),
    )
    .replace(/&#([0-9]+);?/g, (_, d: string) => char(Number.parseInt(d, 10)));
  return [...decoded]
    .filter((ch) => (ch.codePointAt(0) ?? 0) > 32)
    .join('')
    .toLowerCase();
}

const URL_ATTRS = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'poster',
  'data',
  'background',
  'xlink:href',
]);

/**
 * True when the page has a script element, an inline on* handler (any quoting
 * or separator) or a javascript:/vbscript: URL in a URL attribute.
 */
function hasScript(html: string): boolean {
  if (SCRIPT_RE.test(html)) return true;
  for (const { tag, attrs } of htmlTags(html)) {
    if (tag === 'script') return true;
    for (const [name, value] of attrs) {
      if (/^on[a-z]+$/.test(name)) return true;
      if (
        URL_ATTRS.has(name) &&
        /^(?:java|vb)script:/.test(normalizeUrl(value))
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Every root-relative URL (starting with `/`, which includes `//host`) the
 * page references: src, href, action and the like in any quoting style, each
 * srcset candidate, and the target of a <meta http-equiv="refresh">.
 */
function rootRelativeUrls(html: string): string[] {
  const urls: string[] = [];
  for (const { tag, attrs } of htmlTags(html)) {
    for (const [name, value] of attrs) {
      if (URL_ATTRS.has(name)) {
        urls.push(value.trim());
      } else if (name === 'srcset' || name === 'imagesrcset') {
        for (const candidate of value.split(',')) {
          urls.push(candidate.trim().split(/\s+/)[0] ?? '');
        }
      }
    }
    if (
      tag === 'meta' &&
      attrs.get('http-equiv')?.trim().toLowerCase() === 'refresh'
    ) {
      const m = /url\s*=\s*["']?([^"']*)/i.exec(attrs.get('content') ?? '');
      if (m) urls.push(m[1].trim());
    }
  }
  return urls.filter((u) => u.startsWith('/'));
}

/** CSS that would load something from outside the stylesheet. */
const CSS_EXTERNAL_RE = /@import|@font-face|url\(/i;

/**
 * Checks the whole site artifact (landing page at the root, demo export
 * under demo/). verifyExport on <out>/demo covers the export itself.
 *   j  layout: only demo/, the landing files, 404.html and the stubs at the root
 *   k  landing assets: present, og.png is 1200x675, no script, no external CSS
 *   l  stubs: each equals the generated redirect and its demo page exists
 *   m  root pages: URLs under the site base, dark-only
 *   n  the shared scans (rules d, g, h) on every file outside demo/
 */
export function verifySite(opts: {
  outDir: string;
  secretsPath: string | null;
  repoRoot?: string;
  env?: EnvMap;
}): VerifyResult {
  const failures: string[] = [];
  const fail: Fail = (rule, msg) => failures.push(`[${rule}] ${msg}`);
  const outDir = path.resolve(opts.outDir);
  if (!fs.existsSync(outDir) || !fs.statSync(outDir).isDirectory()) {
    fail('j', `site folder ${outDir} does not exist`);
    return { ok: false, failures, files: 0 };
  }
  const demoDir = path.join(outDir, 'demo');
  if (!fs.existsSync(demoDir) || !fs.statSync(demoDir).isDirectory()) {
    fail('j', 'out/demo is missing');
    return { ok: false, failures, files: 0 };
  }
  const stubs = stubRoutes(demoPageRoutes(opts.repoRoot ?? REPO));
  const stubPages = stubs.map((route) => `${route}index.html`);
  const rootFiles = listFiles(outDir)
    .map((f) => ({
      file: f,
      rel: path.relative(outDir, f).split(path.sep).join('/'),
    }))
    .filter(({ rel }) => rel !== 'demo' && !rel.startsWith('demo/'));
  const read = (rel: string): string | null => {
    const file = path.join(outDir, rel);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  };

  // j. the layout: nothing at the root but what the site puts there
  if (fs.existsSync(path.join(outDir, 'api'))) fail('j', 'out/api exists');
  const allowed = new Set<string>([...LANDING_FILES, '404.html', ...stubPages]);
  for (const { rel } of rootFiles) {
    if (!allowed.has(rel))
      fail('j', `out/${rel} is not part of the site layout`);
  }

  // k. landing assets
  for (const name of LANDING_FILES) {
    if (!fs.existsSync(path.join(outDir, name)))
      fail('k', `missing out/${name}`);
  }
  const og = path.join(outDir, 'og.png');
  if (fs.existsSync(og) && !isPngOfSize(fs.readFileSync(og), 1200, 675)) {
    fail('k', 'out/og.png is not a 1200x675 PNG');
  }
  for (const rel of ['index.html', ...stubPages]) {
    const html = read(rel);
    if (html !== null && hasScript(html)) {
      fail('k', `out/${rel} contains a script`);
    }
  }
  const css = read('landing.css');
  if (css !== null && CSS_EXTERNAL_RE.test(css)) {
    fail('k', 'out/landing.css loads an external resource');
  }

  // l. stubs: the generated redirect, pointing at a page that was exported
  for (const route of stubs) {
    const rel = `${route}index.html`;
    if (read(rel) !== renderStub(route)) {
      fail('l', `out/${rel} is not the generated redirect stub`);
    }
    if (!fs.existsSync(path.join(demoDir, rel))) {
      fail('l', `out/${rel} redirects to a demo page that was not exported`);
    }
  }

  // m. root pages: URLs under the site base, dark-only
  const rootPages: Array<{ rel: string; darkClassOk: boolean }> = [
    { rel: 'index.html', darkClassOk: false },
    { rel: '404.html', darkClassOk: true },
    ...stubPages.map((rel) => ({ rel, darkClassOk: false })),
  ];
  for (const { rel, darkClassOk } of rootPages) {
    const html = read(rel);
    if (html === null) continue;
    for (const url of rootRelativeUrls(html)) {
      if (!url.startsWith(`${SITE_BASE}/`)) {
        fail('m', `out/${rel} has a URL outside the site base: ${url}`);
      }
    }
    if (
      !hasDarkColorSchemeMeta(html) &&
      !(darkClassOk && htmlHasDarkClass(html))
    ) {
      fail('m', `out/${rel} is not dark-only`);
    }
  }

  // n. the shared scans (rules d, g, h) on everything outside demo/
  const secretValues = collectSecretValues(
    opts.secretsPath,
    opts.env ?? process.env,
    fail,
  );
  for (const { file, rel } of rootFiles) {
    scanFile(
      'out',
      rel,
      fs.readFileSync(file),
      path.extname(file).toLowerCase(),
      secretValues,
      fail,
    );
  }

  return {
    ok: failures.length === 0,
    failures,
    files: rootFiles.length,
    secretValues: secretValues.length,
  };
}

function scannedSuffix(r: VerifyResult): string {
  return r.secretValues === undefined
    ? ''
    : ` (${r.secretValues} known secret values, ${SECRET_PATTERNS.length} secret patterns)`;
}

/** Print the result; true when every rule passed. */
export function reportVerify(r: VerifyResult): boolean {
  for (const f of r.failures) console.error(`[verify-export] FAIL ${f}`);
  if (r.ok) {
    console.log(
      `[verify-export] PASS: ${r.files} files, rules a-i${scannedSuffix(r)}`,
    );
  }
  return r.ok;
}

/** Print the site result; true when every rule passed. */
export function reportSite(r: VerifyResult): boolean {
  for (const f of r.failures) console.error(`[verify-site] FAIL ${f}`);
  if (r.ok) {
    console.log(
      `[verify-site] PASS: ${r.files} files, rules j-n${scannedSuffix(r)}`,
    );
  }
  return r.ok;
}

function parseArgs(argv: string[]) {
  const opts = {
    outDir: path.resolve('out'),
    nextDir: path.resolve('.next'),
    secretsPath: resolveSecretsPath(process.cwd()) as string | null,
  };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i + 1];
    if (v === undefined) throw new Error(`${argv[i]} needs a value`);
    if (argv[i] === '--out') opts.outDir = path.resolve(v);
    else if (argv[i] === '--next') opts.nextDir = path.resolve(v);
    else if (argv[i] === '--secrets') opts.secretsPath = path.resolve(v);
    else throw new Error(`unknown argument ${argv[i]}`);
    i++;
  }
  return opts;
}

if (import.meta.main) {
  try {
    const o = parseArgs(process.argv.slice(2));
    // Report both so one run shows every failure.
    const exportOk = reportVerify(
      verifyExport({
        outDir: path.join(o.outDir, 'demo'),
        label: 'out/demo',
        nextDir: o.nextDir,
        secretsPath: o.secretsPath,
      }),
    );
    const siteOk = reportSite(
      verifySite({ outDir: o.outDir, secretsPath: o.secretsPath }),
    );
    if (!exportOk || !siteOk) process.exit(1);
  } catch (err) {
    console.error(`[verify-export] ${(err as Error).message}`);
    process.exit(1);
  }
}
