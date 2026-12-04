import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SECRET_ENV_NAMES } from '@/server/secrets';
import { buildEnv } from '../../scripts/demo/build-demo.ts';
import {
  reportVerify,
  resolveSecretsPath,
  SECRET_ENV_VARS,
  SERVER_ACTION_RE,
  verifyExport,
} from '../../scripts/demo/verify-export.ts';

// verify-export rules on a tiny synthetic export (WR-03): the secret scan
// covers the secrets file, env values and secret-shaped patterns, and never
// prints a value.

let root: string;
let outDir: string;
let nextDir: string;
let repoRoot: string;

function write(file: string, text: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function run(extra: Partial<Parameters<typeof verifyExport>[0]> = {}) {
  return verifyExport({
    outDir,
    nextDir,
    secretsPath: null,
    repoRoot,
    env: {},
    ...extra,
  });
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'dai-verify-export-'));
  outDir = path.join(root, 'out');
  nextDir = path.join(root, '.next');
  repoRoot = path.join(root, 'repo');
  fs.mkdirSync(path.join(repoRoot, 'src', 'app'), { recursive: true });
  write(
    path.join(outDir, '404.html'),
    '<html lang="en" class="dark h-full"></html>',
  );
  write(path.join(outDir, '_next', 'app.js'), 'console.log("demo");');
  write(
    path.join(nextDir, 'server', 'middleware-manifest.json'),
    JSON.stringify({ middleware: {} }),
  );
  write(
    path.join(nextDir, 'server', 'server-reference-manifest.json'),
    JSON.stringify({ node: {}, edge: {} }),
  );
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('verifyExport rule h (secrets)', () => {
  it('passes a clean export and reports how many values it scanned', () => {
    const r = run();
    expect(r.failures).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.secretValues).toBe(0);
  });

  it('fails on a secret-shaped string without printing it (CI path)', () => {
    const token = `sk-ant-${'Ab3_'.repeat(8)}`;
    write(path.join(outDir, '_next', 'leak.js'), `const k="${token}";`);
    const r = run();
    expect(r.ok).toBe(false);
    expect(r.failures).toEqual([
      '[h] out/_next/leak.js contains a secret-shaped string (Anthropic API key)',
    ]);
    expect(r.failures.join('\n')).not.toContain(token);
  });

  it('fails on a DISCOGS_* env value found in the export', () => {
    const secret = 'zq9consumersecret';
    write(path.join(outDir, '_next', 'leak.js'), `x="${secret}"`);
    const r = run({ env: { DISCOGS_CONSUMER_SECRET: secret } });
    expect(r.ok).toBe(false);
    expect(r.failures).toEqual([
      '[h] secret value of env DISCOGS_CONSUMER_SECRET found in out/_next/leak.js',
    ]);
    expect(r.failures.join('\n')).not.toContain(secret);
  });

  it('scans secrets-file values down to 4 characters', () => {
    const secrets = path.join(root, 'elsewhere', 'my-secrets.json');
    write(secrets, JSON.stringify({ discogsAuth: { username: 'qzxw' } }));
    write(path.join(outDir, '_next', 'leak.js'), 'u="qzxw"');
    const r = run({ secretsPath: secrets });
    expect(r.failures).toEqual([
      '[h] secret value of key discogsAuth.username found in out/_next/leak.js',
    ]);
  });
});

describe('secret sources', () => {
  it('lists every app secret env var', () => {
    for (const name of Object.values(SECRET_ENV_NAMES)) {
      expect(SECRET_ENV_VARS).toContain(name);
    }
  });

  it('resolves the secrets file like the app (SECRETS_FILE first)', () => {
    expect(resolveSecretsPath('/repo', {})).toBe('/repo/secrets.json');
    expect(resolveSecretsPath('/repo', { SECRETS_FILE: 'conf/s.json' })).toBe(
      '/repo/conf/s.json',
    );
    expect(resolveSecretsPath('/repo', { SECRETS_FILE: '/etc/s.json' })).toBe(
      '/etc/s.json',
    );
  });

  it('keeps app secrets out of the demo next build env', () => {
    const env = buildEnv({
      PATH: '/bin',
      DISCOGS_CONSUMER_KEY: 'k',
      DISCOGS_CONSUMER_SECRET: 's',
      ANTHROPIC_API_KEY: 'a',
      SECRETS_FILE: '/x.json',
      NEXT_DIST_DIR: '.next/verify',
    });
    expect(env).toMatchObject({
      PATH: '/bin',
      NEXT_PUBLIC_DEMO: '1',
      NEXT_TELEMETRY_DISABLED: '1',
      DEMO_BUILD_VIA_SCRIPT: '1',
    });
    for (const k of [
      'DISCOGS_CONSUMER_KEY',
      'DISCOGS_CONSUMER_SECRET',
      'ANTHROPIC_API_KEY',
      'SECRETS_FILE',
      'NEXT_DIST_DIR',
    ]) {
      expect(env).not.toHaveProperty(k);
    }
  });
});

describe('verifyExport rules c and d (server code, WR-04)', () => {
  it('fails when the server-reference manifest is missing', () => {
    fs.rmSync(path.join(nextDir, 'server', 'server-reference-manifest.json'));
    const r = run();
    expect(r.ok).toBe(false);
    expect(r.failures).toEqual([
      expect.stringMatching(
        /^\[c\] server-reference manifest missing or unreadable at /,
      ),
    ]);
  });

  it('fails when the server-reference manifest lists an action', () => {
    write(
      path.join(nextDir, 'server', 'server-reference-manifest.json'),
      JSON.stringify({ node: { abc: {} }, edge: {} }),
    );
    expect(run().failures).toEqual([
      '[c] server-reference manifest not empty (server actions in the build)',
    ]);
  });

  it('flags server action calls in any minifier shape', () => {
    for (const code of [
      '(0,i.createServerReference)("405aa61632f785417f94a0fff395184c014029b196",i.callServer)',
      "(0, u.createServerReference)( 'abc', u.callServer)",
      'createServerReference(id,callServer,void 0,findSourceMapURL,"save")',
      '(0,x.createServerReference) (actionId)',
    ]) {
      expect(SERVER_ACTION_RE.test(code), code).toBe(true);
    }
  });

  it("ignores React's own definition and re-export of createServerReference", () => {
    for (const code of [
      'n.createServerReference=function(e,t){function n(){}}',
      'createServerReference:function(){return l.createServerReference},findSourceMapURL',
    ]) {
      expect(SERVER_ACTION_RE.test(code), code).toBe(false);
    }
  });

  it('fails a bundle with a server action call or server-only imports', () => {
    write(
      path.join(outDir, '_next', 'action.js'),
      '(0,i.createServerReference)("405aa61632f785417f94a0fff395184c014029b196",i.callServer)',
    );
    write(path.join(outDir, '_next', 'server.js'), 'require("node:fs")');
    write(path.join(outDir, '_next', 'only.js'), 'import "server-only"');
    expect(run().failures.sort()).toEqual(
      [
        "[d] out/_next/only.js contains 'server-only'",
        "[d] out/_next/server.js contains 'node:fs'",
        '[d] out/_next/action.js contains a server action reference',
      ].sort(),
    );
  });
});

describe('verifyExport rule i (dark only, Phase 7)', () => {
  const DARK =
    '<html lang="en" class="dark h-full antialiased"><body></body></html>';

  function addRoute(route: string, html: string | null) {
    write(path.join(repoRoot, 'src', 'app', route, 'page.demo.tsx'), 'x');
    if (html !== null) write(path.join(outDir, route, 'index.html'), html);
  }

  it('passes when every layout-rendered page carries the dark class', () => {
    addRoute('upload', DARK);
    const r = run();
    expect(r.failures).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it('fails a page whose html class lacks dark, naming the page', () => {
    write(
      path.join(outDir, '404.html'),
      '<html lang="en" class="h-full"></html>',
    );
    const r = run();
    expect(r.failures).toEqual([
      '[i] export is not dark-only: <html> lacks the dark class (out/404.html)',
    ]);
  });

  it('matches the dark token, not a substring', () => {
    addRoute('upload', '<html lang="en" class="darkmode h-full"></html>');
    expect(run().failures).toEqual([
      '[i] export is not dark-only: <html> lacks the dark class (out/upload/index.html)',
    ]);
  });

  it('fails an html tag with no class attribute', () => {
    addRoute('settings', '<html lang="en"><body></body></html>');
    expect(run().failures).toEqual([
      '[i] export is not dark-only: <html> lacks the dark class (out/settings/index.html)',
    ]);
  });

  describe('root redirect shell (WR-01)', () => {
    const ROOT_FAIL =
      '[i] export is not dark-only: <html> lacks the dark class (out/index.html)';

    function writeRoot(html: string) {
      write(path.join(repoRoot, 'src', 'app', 'page.demo.tsx'), 'x');
      write(path.join(outDir, 'index.html'), html);
    }

    it('passes a classless shell with the dark color-scheme meta', () => {
      writeRoot(
        '<html id="__next_error__"><head><meta name="color-scheme" content="dark"/></head></html>',
      );
      expect(run().failures).toEqual([]);
    });

    it('accepts the meta in any attribute order', () => {
      writeRoot(
        '<html id="__next_error__"><head><meta content="dark" name="color-scheme"></head></html>',
      );
      expect(run().failures).toEqual([]);
    });

    it('passes a root page that carries the dark class', () => {
      writeRoot(DARK);
      expect(run().failures).toEqual([]);
    });

    it('fails a shell with neither the dark class nor the meta', () => {
      writeRoot(
        '<html id="__next_error__"><head><meta name="viewport" content="width=device-width"/></head></html>',
      );
      expect(run().failures).toEqual([ROOT_FAIL]);
    });

    it('fails a meta that also allows light', () => {
      writeRoot(
        '<html id="__next_error__"><head><meta name="color-scheme" content="light dark"/></head></html>',
      );
      expect(run().failures).toEqual([ROOT_FAIL]);
    });

    it('does not let the meta excuse a layout page without the class', () => {
      addRoute(
        'upload',
        '<html lang="en"><head><meta name="color-scheme" content="dark"/></head></html>',
      );
      expect(run().failures).toEqual([
        '[i] export is not dark-only: <html> lacks the dark class (out/upload/index.html)',
      ]);
    });
  });

  it('reports rules a-i on PASS', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      expect(reportVerify(run())).toBe(true);
      expect(log.mock.calls[0]?.[0]).toContain('rules a-i');
    } finally {
      log.mockRestore();
    }
  });

  it('leaves a missing page to rule a', () => {
    addRoute('spines', null);
    expect(run().failures).toEqual(['[a] missing page out/spines/index.html']);
  });
});

describe('verifyExport rule e (the demo base) and the label option', () => {
  const page = (url: string) =>
    `<html lang="en" class="dark"><head><script src="${url}"></script></head></html>`;

  function addUpload(html: string) {
    write(path.join(repoRoot, 'src', 'app', 'upload', 'page.demo.tsx'), 'x');
    write(path.join(outDir, 'upload', 'index.html'), html);
  }

  it('fails a page that still carries the old prefix without /demo/', () => {
    addUpload(page('/discogs-ai-importer/_next/a.js'));
    expect(run().failures).toEqual([
      '[e] out/upload/index.html has a URL without the basePath: /discogs-ai-importer/_next/a.js',
    ]);
  });

  it('passes a page whose URLs carry /discogs-ai-importer/demo/', () => {
    addUpload(page('/discogs-ai-importer/demo/_next/a.js'));
    expect(run().failures).toEqual([]);
  });

  it('fails single-quoted, unquoted and spaced src/href without /demo/', () => {
    for (const tag of [
      "<a href='/discogs-ai-importer/x/'>x</a>",
      '<a href=/discogs-ai-importer/x/>x</a>',
      '<img src = "/discogs-ai-importer/x.png">',
    ]) {
      addUpload(`<html lang="en" class="dark"><body>${tag}</body></html>`);
      const failures = run().failures;
      expect(failures, tag).toHaveLength(1);
      expect(failures[0], tag).toContain(
        'has a URL without the basePath: /discogs-ai-importer/x',
      );
    }
  });

  it('fails srcset candidates and a meta refresh target without /demo/', () => {
    addUpload(
      '<html lang="en" class="dark"><body><img srcset="/discogs-ai-importer/demo/a.png 1x, /discogs-ai-importer/b.png 2x"></body></html>',
    );
    expect(run().failures).toEqual([
      '[e] out/upload/index.html has a URL without the basePath: /discogs-ai-importer/b.png',
    ]);
    addUpload(
      '<html lang="en" class="dark"><head><meta http-equiv="refresh" content="0; url=/discogs-ai-importer/upload/"></head></html>',
    );
    expect(run().failures).toEqual([
      '[e] out/upload/index.html has a URL without the basePath: /discogs-ai-importer/upload/',
    ]);
    addUpload(
      '<html lang="en" class="dark"><head><meta http-equiv="refresh" content="0; url=/discogs-ai-importer/demo/upload/"></head></html>',
    );
    expect(run().failures).toEqual([]);
  });

  it('does not read URL-looking text inside inline script bodies', () => {
    addUpload(
      '<html lang="en" class="dark"><body><script>self.x=" href=/other/ src=\'/y\'";</script></body></html>',
    );
    expect(run().failures).toEqual([]);
  });

  it('prefixes every message with the label, not out/', () => {
    write(path.join(repoRoot, 'src', 'app', 'upload', 'page.demo.tsx'), 'x');
    fs.rmSync(path.join(outDir, '404.html'));
    fs.mkdirSync(path.join(outDir, 'api'));
    const failures = run({ label: 'out/demo' }).failures;
    expect(failures).toContain('[a] missing page out/demo/upload/index.html');
    expect(failures).toContain('[a] missing out/demo/404.html');
    expect(failures).toContain(
      '[b] out/demo/api exists (route handlers leaked into the export)',
    );
  });

  it('keeps the default label out', () => {
    write(path.join(repoRoot, 'src', 'app', 'upload', 'page.demo.tsx'), 'x');
    expect(run().failures).toEqual(['[a] missing page out/upload/index.html']);
  });
});
