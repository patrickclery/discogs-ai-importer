import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  assembleSite,
  DEMO_BASE,
  LANDING_FILES,
  renderStub,
  SITE_BASE,
  SITE_ORIGIN,
  stubRoutes,
} from '../../scripts/demo/site.ts';
import {
  reportSite,
  verifyExport,
  verifySite,
} from '../../scripts/demo/verify-export.ts';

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

// verifySite (rules j-n) and its cooperation with verifyExport on out/demo,
// on a synthetic artifact assembled by assembleSite.

const DARK_HTML = (url: string) =>
  `<html lang="en" class="dark"><head><meta name="color-scheme" content="dark"></head><body><a href="${url}">x</a></body></html>`;
const LANDING_HTML = `<!doctype html><html lang="en"><head><meta name="color-scheme" content="dark"><link rel="stylesheet" href="${SITE_BASE}/landing.css"></head><body><a href="${DEMO_BASE}/">Open the demo</a><img src="${SITE_BASE}/preview.svg" alt="x"></body></html>`;

function pngHeader(width: number, height: number): Buffer {
  const b = Buffer.alloc(33);
  Buffer.from('89504e470d0a1a0a', 'hex').copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(width, 16);
  b.writeUInt32BE(height, 20);
  return b;
}

describe('verifySite', () => {
  let art: string;
  let site: string;
  let repoRoot: string;
  let nextDir: string;

  function put(file: string, content: string | Buffer) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }

  function site_(extra: Partial<Parameters<typeof verifySite>[0]> = {}) {
    return verifySite({
      outDir: site,
      secretsPath: null,
      repoRoot,
      env: {},
      ...extra,
    });
  }

  function demoExport(extra: Partial<Parameters<typeof verifyExport>[0]> = {}) {
    return verifyExport({
      outDir: path.join(site, 'demo'),
      label: 'out/demo',
      nextDir,
      secretsPath: null,
      repoRoot,
      env: {},
      ...extra,
    });
  }

  beforeEach(() => {
    art = fs.mkdtempSync(path.join(os.tmpdir(), 'dai-site-verify-'));
    site = path.join(art, 'out');
    repoRoot = path.join(art, 'repo');
    nextDir = path.join(art, '.next');
    const landing = path.join(art, 'landing');
    for (const route of ['', 'upload', 'spines', 'settings']) {
      put(path.join(repoRoot, 'src', 'app', route, 'page.demo.tsx'), 'x');
    }
    put(path.join(site, 'index.html'), DARK_HTML(`${DEMO_BASE}/upload/`));
    for (const route of ['upload', 'spines', 'settings']) {
      put(
        path.join(site, route, 'index.html'),
        DARK_HTML(`${DEMO_BASE}/${route}/`),
      );
    }
    put(path.join(site, '404.html'), DARK_HTML(`${DEMO_BASE}/`));
    put(path.join(site, '_next', 'app.js'), 'console.log("demo");');
    put(path.join(landing, 'index.html'), LANDING_HTML);
    put(path.join(landing, 'landing.css'), 'body{color:#fff}');
    put(path.join(landing, 'preview.svg'), '<svg xmlns="x"></svg>');
    put(path.join(landing, 'og.png'), pngHeader(1200, 675));
    put(path.join(landing, 'shelf.webp'), 'RIFF....WEBP');
    put(
      path.join(nextDir, 'server', 'server-reference-manifest.json'),
      JSON.stringify({ node: {}, edge: {} }),
    );
    put(
      path.join(nextDir, 'server', 'middleware-manifest.json'),
      JSON.stringify({ middleware: {} }),
    );
    assembleSite(site, landing, ['/', 'settings/', 'spines/', 'upload/']);
  });

  afterEach(() => {
    fs.rmSync(art, { recursive: true, force: true });
  });

  it('passes a correctly assembled artifact and both verifiers agree', () => {
    const r = site_();
    expect(r.failures).toEqual([]);
    expect(r.ok).toBe(true);
    expect(demoExport().failures).toEqual([]);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      expect(reportSite(r)).toBe(true);
      expect(log.mock.calls[0]?.[0]).toMatch(
        /^\[verify-site\] PASS: \d+ files, rules j-n/,
      );
    } finally {
      log.mockRestore();
    }
  });

  it('counts only the files outside demo/', () => {
    // index.html, landing.css, preview.svg, og.png, shelf.webp, 404.html + 3 stubs
    expect(site_().files).toBe(9);
  });

  describe('rule j (layout)', () => {
    it('fails a skipped relocation: stray _next/, favicon.ico, __next txt', () => {
      put(path.join(site, '_next', 'x.js'), 'x');
      put(path.join(site, 'favicon.ico'), 'ico');
      put(path.join(site, '__next._tree.txt'), 'x');
      const failures = site_().failures;
      expect(failures).toContain(
        '[j] out/_next/x.js is not part of the site layout',
      );
      expect(failures).toContain(
        '[j] out/favicon.ico is not part of the site layout',
      );
      expect(failures).toContain(
        '[j] out/__next._tree.txt is not part of the site layout',
      );
    });

    it('fails when out/demo is missing', () => {
      fs.rmSync(path.join(site, 'demo'), { recursive: true });
      expect(site_().failures).toContain('[j] out/demo is missing');
    });

    it('fails when route handler output exists', () => {
      put(path.join(site, 'api', 'x', 'index.html'), 'x');
      expect(site_().failures).toContain('[j] out/api exists');
    });
  });

  describe('rule k (landing assets)', () => {
    it('fails each missing landing file', () => {
      for (const name of LANDING_FILES) {
        const file = path.join(site, name);
        const saved = fs.readFileSync(file);
        fs.rmSync(file);
        expect(site_().failures, name).toContain(`[k] missing out/${name}`);
        fs.writeFileSync(file, saved);
      }
    });

    it('fails an og.png of the wrong size or format', () => {
      put(path.join(site, 'og.png'), pngHeader(1200, 630));
      expect(site_().failures).toContain(
        '[k] out/og.png is not a 1200x675 PNG',
      );
      put(path.join(site, 'og.png'), Buffer.from('not a png at all'));
      expect(site_().failures).toContain(
        '[k] out/og.png is not a 1200x675 PNG',
      );
    });

    it('fails a script element or inline handler in the landing page or a stub', () => {
      put(path.join(site, 'index.html'), `${LANDING_HTML}<SCRIPT>1</SCRIPT>`);
      expect(site_().failures).toContain(
        '[k] out/index.html contains a script',
      );
      put(path.join(site, 'index.html'), LANDING_HTML);
      const stub = path.join(site, 'upload', 'index.html');
      put(stub, `${renderStub('upload/')}<script>1</script>`);
      expect(site_().failures).toContain(
        '[k] out/upload/index.html contains a script',
      );
      put(stub, renderStub('upload/').replace('<body', '<body ONLOAD="x()"'));
      expect(site_().failures).toContain(
        '[k] out/upload/index.html contains a script',
      );
    });

    it('fails inline handlers with a slash separator or a quoted value', () => {
      const shapes = [
        '<svg/onload=alert(1)>',
        '<img src=x/onerror=alert(1)>',
        '<svg onload=alert(1)>',
        "<img src='x'onerror='alert(1)'>",
        '<a title="a>b" onclick="x()">x</a>',
        '<div\nonclick\n=\n"x()">x</div>',
      ];
      for (const shape of shapes) {
        put(path.join(site, 'index.html'), `${LANDING_HTML}${shape}`);
        expect(site_().failures, shape).toContain(
          '[k] out/index.html contains a script',
        );
      }
    });

    it('fails a javascript: URL in any quoting style or encoding', () => {
      const shapes = [
        '<a href="javascript:alert(1)">x</a>',
        "<a href='javascript:alert(1)'>x</a>",
        '<a href=javascript:alert(1)>x</a>',
        '<a href=" JavaScript:alert(1)">x</a>',
        '<a href="java&#115;cript:alert(1)">x</a>',
        '<a href="java\tscript:alert(1)">x</a>',
        '<iframe src="javascript:alert(1)"></iframe>',
        '<form action="javascript:alert(1)"></form>',
      ];
      for (const shape of shapes) {
        put(path.join(site, 'index.html'), `${LANDING_HTML}${shape}`);
        expect(site_().failures, shape).toContain(
          '[k] out/index.html contains a script',
        );
      }
    });

    it('does not mistake prose or a data: icon for a script', () => {
      put(
        path.join(site, 'index.html'),
        `${LANDING_HTML}<link rel="icon" href="data:,"><p title="turn on=yes">no javascript: here, on the web</p>`,
      );
      expect(site_().failures).toEqual([]);
    });

    it('fails a landing stylesheet that loads an external resource', () => {
      for (const css of [
        '@import "x.css";',
        '@font-face{font-family:x}',
        'a{background:url(x.png)}',
      ]) {
        put(path.join(site, 'landing.css'), css);
        expect(site_().failures, css).toContain(
          '[k] out/landing.css loads an external resource',
        );
      }
    });
  });

  describe('rule l (stubs)', () => {
    it('fails a stub that is not the generated one', () => {
      put(path.join(site, 'spines', 'index.html'), renderStub('upload/'));
      expect(site_().failures).toContain(
        '[l] out/spines/index.html is not the generated redirect stub',
      );
    });

    it('fails a stub whose demo page is missing, and rule a fails too', () => {
      fs.rmSync(path.join(site, 'demo', 'upload', 'index.html'));
      expect(site_().failures).toContain(
        '[l] out/upload/index.html redirects to a demo page that was not exported',
      );
      expect(demoExport().failures).toContain(
        '[a] missing page out/demo/upload/index.html',
      );
    });
  });

  describe('rule m (root pages)', () => {
    it('fails a root-relative URL outside the site base', () => {
      put(path.join(site, 'index.html'), DARK_HTML('/other/x'));
      expect(site_().failures).toContain(
        '[m] out/index.html has a URL outside the site base: /other/x',
      );
      put(path.join(site, 'index.html'), LANDING_HTML);
      put(
        path.join(site, 'settings', 'index.html'),
        renderStub('settings/').replace(
          `href="${SITE_BASE}/landing.css"`,
          'href="/landing.css"',
        ),
      );
      expect(site_().failures).toContain(
        '[m] out/settings/index.html has a URL outside the site base: /landing.css',
      );
    });

    it('fails single-quoted, unquoted and spaced src/href outside the site base', () => {
      const shapes: Array<[string, string]> = [
        ["<a href='/other/'>x</a>", '/other/'],
        ['<a href=/other/>x</a>', '/other/'],
        ['<a href = "/other/">x</a>', '/other/'],
        ["<img src='/other/x.png'>", '/other/x.png'],
        ['<a href=//evil.example/x>x</a>', '//evil.example/x'],
        ['<form action="/other/post"></form>', '/other/post'],
        ['<video poster=/other/p.png></video>', '/other/p.png'],
      ];
      for (const [shape, url] of shapes) {
        put(path.join(site, 'index.html'), `${LANDING_HTML}${shape}`);
        expect(site_().failures, shape).toContain(
          `[m] out/index.html has a URL outside the site base: ${url}`,
        );
      }
    });

    it('fails srcset candidates outside the site base', () => {
      for (const attr of ['srcset', 'SRCSET', 'imagesrcset']) {
        put(
          path.join(site, 'index.html'),
          `${LANDING_HTML}<img ${attr}="${SITE_BASE}/a.png 1x, /other/b.png 2x">`,
        );
        expect(site_().failures, attr).toContain(
          '[m] out/index.html has a URL outside the site base: /other/b.png',
        );
      }
      put(
        path.join(site, 'index.html'),
        `${LANDING_HTML}<img srcset="${SITE_BASE}/a.png 1x, ${SITE_BASE}/b.png 2x">`,
      );
      expect(site_().failures).toEqual([]);
    });

    it('fails a meta refresh target outside the site base', () => {
      for (const meta of [
        '<meta http-equiv="refresh" content="0; url=/other/">',
        "<meta http-equiv='refresh' content='0; URL=/other/'>",
        '<meta http-equiv=refresh content="0;url=\'/other/\'">',
        '<meta content="0; url=/other/" http-equiv="Refresh">',
      ]) {
        put(path.join(site, 'index.html'), `${LANDING_HTML}${meta}`);
        expect(site_().failures, meta).toContain(
          '[m] out/index.html has a URL outside the site base: /other/',
        );
      }
    });

    it('allows a meta refresh into the demo, as the generated stubs do', () => {
      put(
        path.join(site, 'index.html'),
        `${LANDING_HTML}<meta http-equiv="refresh" content="0; url=${DEMO_BASE}/upload/">`,
      );
      expect(site_().failures).toEqual([]);
      expect(renderStub('upload/')).toContain(
        `<meta http-equiv="refresh" content="0; url=${DEMO_BASE}/upload/">`,
      );
    });

    it('passes the real landing page, 404 and every generated stub', () => {
      const real = fs.readFileSync(
        path.join(import.meta.dirname, '..', '..', 'landing', 'index.html'),
        'utf8',
      );
      put(path.join(site, 'index.html'), real);
      expect(site_().failures).toEqual([]);
    });

    it('ignores URL-looking text inside HTML comments and inline script bodies', () => {
      put(
        path.join(site, '404.html'),
        DARK_HTML(`${DEMO_BASE}/`).replace(
          '</body>',
          "<!-- <a href=/other/> --><script>var a=' href=/other/ ';</script></body>",
        ),
      );
      expect(site_().failures).toEqual([]);
    });

    it('fails a landing page without the dark-only color-scheme meta', () => {
      put(
        path.join(site, 'index.html'),
        LANDING_HTML.replace('content="dark"', 'content="light dark"'),
      );
      expect(site_().failures).toContain('[m] out/index.html is not dark-only');
    });

    it('fails a 404.html with neither the dark class nor the meta', () => {
      put(path.join(site, '404.html'), '<html lang="en"><body></body></html>');
      expect(site_().failures).toContain('[m] out/404.html is not dark-only');
    });
  });

  describe('rule n (shared scans on the root files)', () => {
    it('fails a secret-shaped string without printing it', () => {
      const token = `sk-ant-${'Ab3_'.repeat(8)}`;
      put(path.join(site, 'index.html'), `${LANDING_HTML}<!-- ${token} -->`);
      const r = site_();
      expect(r.failures).toContain(
        '[h] out/index.html contains a secret-shaped string (Anthropic API key)',
      );
      expect(r.failures.join('\n')).not.toContain(token);
    });

    it('fails a known secret value without printing it', () => {
      const secret = 'zq9consumersecret';
      put(path.join(site, 'index.html'), `${LANDING_HTML}<!-- ${secret} -->`);
      const r = site_({ env: { DISCOGS_CONSUMER_SECRET: secret } });
      expect(r.failures).toContain(
        '[h] secret value of env DISCOGS_CONSUMER_SECRET found in out/index.html',
      );
      expect(r.failures.join('\n')).not.toContain(secret);
    });

    it('fails a family photo name (rule g) and server code (rule d)', () => {
      put(path.join(site, 'index.html'), `${LANDING_HTML}<!-- IMG_35 -->`);
      put(path.join(site, 'landing.css'), '/* child_process */');
      const failures = site_().failures;
      expect(failures).toContain(
        '[g] out/index.html mentions a family photo (IMG_35/img-35)',
      );
      expect(failures).toContain(
        "[d] out/landing.css contains 'child_process'",
      );
    });
  });

  it('prints one FAIL line per failure through reportSite', () => {
    put(path.join(site, 'favicon.ico'), 'ico');
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(reportSite(site_())).toBe(false);
      expect(err.mock.calls[0]?.[0]).toBe(
        '[verify-site] FAIL [j] out/favicon.ico is not part of the site layout',
      );
    } finally {
      err.mockRestore();
    }
  });
});
