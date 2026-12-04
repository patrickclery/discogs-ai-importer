import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  assembleSite,
  DEMO_BASE,
  LANDING_FILES,
  renderStub,
  SITE_BASE,
  SITE_ORIGIN,
  stubRoutes,
} from '../../scripts/demo/site.ts';

// The site artifact layout: landing page at the root, the Next export moved
// under demo/, a root 404.html and one redirect stub per old demo deep link.

let root: string;
let outDir: string;
let landingDir: string;

const EXPORT_FILES: Record<string, string> = {
  'index.html': '<html>demo home</html>',
  '404.html': '<html>demo 404</html>',
  '_next/app.js': 'console.log("app")',
  'upload/index.html': '<html>upload</html>',
  'spines/index.html': '<html>spines</html>',
  'settings/index.html': '<html>settings</html>',
  'demo-assets/thumb.webp': 'webp-bytes',
  'favicon.ico': 'ico-bytes',
};
const ROUTES = ['/', 'settings/', 'spines/', 'upload/'];

function write(file: string, text: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function listRoot(dir: string): string[] {
  return fs.readdirSync(dir).sort();
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'dai-site-'));
  outDir = path.join(root, 'out');
  landingDir = path.join(root, 'landing');
  for (const [rel, text] of Object.entries(EXPORT_FILES)) {
    write(path.join(outDir, rel), text);
  }
  for (const name of LANDING_FILES) {
    write(path.join(landingDir, name), `landing:${name}`);
  }
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('site constants', () => {
  it('keeps DEMO_BASE equal to the DEMO_BASE_PATH literal in next.config.ts', () => {
    const config = fs.readFileSync(
      path.join(import.meta.dirname, '..', '..', 'next.config.ts'),
      'utf8',
    );
    const literal = /const DEMO_BASE_PATH = '([^']+)';/.exec(config)?.[1];
    expect(DEMO_BASE).toBe(`${SITE_BASE}/demo`);
    expect(DEMO_BASE).toBe(literal);
  });
});

describe('assembleSite', () => {
  it('moves the export under demo/ and adds landing files, root 404 and stubs', () => {
    assembleSite(outDir, landingDir, ROUTES);

    expect(listRoot(outDir)).toEqual(
      ['demo', '404.html', ...LANDING_FILES, 'settings', 'spines', 'upload']
        .slice()
        .sort(),
    );
    // Every original entry moved (not copied) under demo/, bytes intact.
    for (const [rel, text] of Object.entries(EXPORT_FILES)) {
      expect(fs.readFileSync(path.join(outDir, 'demo', rel), 'utf8')).toBe(
        text,
      );
    }
    expect(fs.existsSync(path.join(outDir, '_next'))).toBe(false);
    expect(fs.existsSync(path.join(outDir, 'favicon.ico'))).toBe(false);
    // The root 404.html is the demo's, byte for byte.
    expect(fs.readFileSync(path.join(outDir, '404.html'))).toEqual(
      fs.readFileSync(path.join(outDir, 'demo', '404.html')),
    );
    for (const name of LANDING_FILES) {
      expect(fs.readFileSync(path.join(outDir, name))).toEqual(
        fs.readFileSync(path.join(landingDir, name)),
      );
    }
  });

  it('writes one stub per non-root route and none for the root', () => {
    assembleSite(outDir, landingDir, ROUTES);

    for (const route of ['settings/', 'spines/', 'upload/']) {
      expect(
        fs.readFileSync(path.join(outDir, route, 'index.html'), 'utf8'),
      ).toBe(renderStub(route));
    }
    // The root index.html is the landing page, not a stub.
    expect(fs.readFileSync(path.join(outDir, 'index.html'), 'utf8')).toBe(
      'landing:index.html',
    );
  });

  it('refuses a second run and leaves the tree unchanged', () => {
    assembleSite(outDir, landingDir, ROUTES);
    const snapshot = (dir: string): string[] =>
      fs
        .readdirSync(dir, { recursive: true, withFileTypes: true })
        .map((e) => path.join(e.parentPath, e.name))
        .sort();
    const before = snapshot(outDir);

    expect(() => assembleSite(outDir, landingDir, ROUTES)).toThrow(
      /refusing to assemble twice/,
    );
    expect(snapshot(outDir)).toEqual(before);
    expect(fs.existsSync(path.join(outDir, 'demo', 'demo'))).toBe(false);
  });

  it('names the landing file that is missing', () => {
    const missing = LANDING_FILES[LANDING_FILES.length - 1];
    fs.rmSync(path.join(landingDir, missing));

    expect(() => assembleSite(outDir, landingDir, ROUTES)).toThrow(
      new RegExp(`landing/${missing.replace('.', '\\.')} is missing`),
    );
    // Nothing moved before the failure.
    expect(fs.existsSync(path.join(outDir, 'demo'))).toBe(false);
  });

  it('fails when the export has no 404.html', () => {
    fs.rmSync(path.join(outDir, '404.html'));

    expect(() => assembleSite(outDir, landingDir, ROUTES)).toThrow(
      /no 404\.html/,
    );
  });
});

describe('stubRoutes', () => {
  it('drops the root route and keeps the rest in order', () => {
    expect(stubRoutes(['/', 'settings/', 'upload/'])).toEqual([
      'settings/',
      'upload/',
    ]);
  });

  it.each(['../x/', 'a b/', 'https://evil.example/', 'upload', 'UPLOAD/'])(
    'rejects the unsafe route %j',
    (route) => {
      expect(() => stubRoutes([route])).toThrow(/unsafe stub route/);
      expect(() => renderStub(route)).toThrow(/unsafe stub route/);
    },
  );
});

describe('renderStub', () => {
  const html = renderStub('upload/');
  const target = `${DEMO_BASE}/upload/`;

  it('redirects to the demo page and points search engines at it', () => {
    expect(target).toBe('/discogs-ai-importer/demo/upload/');
    expect(html).toContain(
      `<meta http-equiv="refresh" content="0; url=${target}">`,
    );
    expect(html).toContain(
      `<link rel="canonical" href="${SITE_ORIGIN}${target}">`,
    );
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).toContain('<meta name="color-scheme" content="dark">');
  });

  it('shows a visible fallback link, the path and the shared stylesheet', () => {
    expect(html).toContain('<title>The demo has moved</title>');
    expect(html).toContain(`href="${SITE_BASE}/landing.css"`);
    expect(html).toContain(
      `<a class="button button-primary" href="${target}">Open the demo</a>`,
    );
    expect(html).toContain(`<p class="stub-path">${target}</p>`);
  });

  it('has no script element and no inline event handler', () => {
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/\son[a-z]+\s*=/i);
    expect(html.endsWith('\n')).toBe(true);
  });
});
