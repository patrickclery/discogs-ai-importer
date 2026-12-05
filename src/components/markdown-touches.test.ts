import fs from 'node:fs';
import path from 'node:path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ClaudeCliStatus } from '@/lib/claude-types';
import type { DiscogsConnection } from '@/server/discogs/auth';
import { ClaudeCliCard } from './claude-cli-card';
import { DiscogsCard } from './discogs-card';

// Phase 10 duotone contract on /settings and /spines (D-02, D-03): mini
// cards with plain extra-bold titles, the page title block (6px bar, display
// h1, 62ch intro), plain muted explanations and a plain photo heading. The
// terminal ## / > prefixes and the gradient titles are gone.

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
vi.mock('@/app/settings/actions', () => ({
  savePreferredCountry: vi.fn(),
  saveFallbackCountry: vi.fn(),
}));

// Client children that need a router, a query client or the server.
vi.mock('./test-claude-button', () => ({ TestClaudeButton: () => null }));
vi.mock('./model-select', () => ({ ModelSelect: () => null }));
vi.mock('./callback-url-field', () => ({ CallbackUrlField: () => null }));
vi.mock('./collection-folder-field', () => ({
  CollectionFolderField: () => null,
}));
vi.mock('./connect-discogs-button', () => ({
  CONNECT_BUTTON_ID: 'connect-discogs',
  ConnectDiscogsButton: () => null,
}));
vi.mock('./discogs-connect-notice', () => ({
  DiscogsConnectNotice: () => null,
}));
vi.mock('./disconnect-discogs-button', () => ({
  DisconnectDiscogsButton: () => null,
}));
vi.mock('./paste-code-form', () => ({ PasteCodeForm: () => null }));
vi.mock('./secret-field', () => ({ DiscogsCredentials: () => null }));
vi.mock('./test-discogs-button', () => ({ TestDiscogsButton: () => null }));

const src = (...p: string[]) =>
  fs.readFileSync(path.join(import.meta.dirname, ...p), 'utf8');

/** The source from `start` up to (not including) `end`, or to the file end. */
function region(text: string, start: string, end?: string): string {
  const i = text.indexOf(start);
  expect(i, `missing ${start}`).toBeGreaterThan(-1);
  const j = end ? text.indexOf(end, i + start.length) : -1;
  return text.slice(i, j === -1 ? undefined : j);
}

const tokensOf = (tag: string): string[] =>
  (tag.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/).filter(Boolean);

const TITLE_BAR =
  '<span aria-hidden="true" className="block h-[6px] w-12 bg-primary" />';
const H1 = 'text-display font-extrabold tracking-[-0.035em] text-title';
const INTRO_P = '<p className="max-w-[62ch] text-sm text-foreground">';

/** The card's opening tag and its first child's opening tag. */
function cardHead(html: string): { card: string; first: string } {
  const m = html.match(/^<div[^>]*data-slot="card"[^>]*>(<[^>]*>)/);
  expect(m, 'card opening tag').not.toBeNull();
  const card = m?.[0].slice(0, m[0].length - (m?.[1]?.length ?? 0)) ?? '';
  return { card, first: m?.[1] ?? '' };
}

function expectMiniCard(html: string, title: string) {
  const { card } = cardHead(html);
  expect(card).toContain('data-variant="mini"');
  // G-07-side-2: Settings cards carry no corner number.
  expect(html).not.toContain('data-corner-numeral');
  const m = html.match(/<div data-slot="card-title"([^>]*)>([^<]*)<\/div>/);
  expect(m?.[2], 'plain card title').toBe(title);
  const t = tokensOf(m?.[0] ?? '');
  expect(t).toContain('text-heading');
  expect(t).toContain('font-extrabold');
}

const STATUS: ClaudeCliStatus = {
  installed: true,
  version: '2.1.0',
  auth: {
    state: 'subscription',
    authMethod: 'claude.ai',
    subscriptionType: 'max',
    reason: null,
  },
  apiKeyInEnv: false,
  apiBillingEnv: [],
  checkedAt: 0,
};

function discogsHtml(connected: boolean): string {
  const connection: DiscogsConnection = {
    connected,
    username: connected ? 'owner' : null,
    needsReconnect: false,
    pendingConnect: false,
    credentialsSaved: true,
  };
  return renderToStaticMarkup(
    h(DiscogsCard, {
      statuses: [],
      connection,
      callbackUrl: null,
      preferredCountry: 'Canada',
      fallbackCountry: 'US',
    }),
  );
}

/** The opening tag of the <p> holding `text`. */
function pTagFor(html: string, text: string): string {
  const i = html.indexOf(text);
  expect(i, `missing ${text}`).toBeGreaterThan(-1);
  const open = html.lastIndexOf('<p', i);
  return html.slice(open, html.indexOf('>', open) + 1);
}

describe('ClaudeCliCard', () => {
  it('is a mini card titled Claude CLI with no corner number', () => {
    expectMiniCard(
      renderToStaticMarkup(h(ClaudeCliCard, { status: STATUS, model: 'x' })),
      'Claude CLI',
    );
  });
});

describe('DiscogsCard', () => {
  it.each([true, false])(
    'is a mini card titled Discogs with no corner number (connected=%s)',
    (connected) => {
      expectMiniCard(discogsHtml(connected), 'Discogs');
    },
  );

  it('sets the connected explanation plain, xs and muted', () => {
    const tag = pTagFor(
      discogsHtml(true),
      'Matches appear on the Spines page as each CD is looked up.',
    );
    expect(tokensOf(tag).sort()).toEqual(
      ['text-muted-foreground', 'text-xs'].sort(),
    );
  });

  it('sets the disconnected explanation plain, sm and muted', () => {
    const tag = pTagFor(
      discogsHtml(false),
      'Connecting opens discogs.com so you can approve this app.',
    );
    expect(tokensOf(tag).sort()).toEqual(
      ['text-muted-foreground', 'text-sm'].sort(),
    );
  });
});

describe.each([
  ['settings/page.tsx', true],
  ['settings/page.demo.tsx', false],
])('%s source', (file, hasDeveloper) => {
  const text = src('..', 'app', ...file.split('/'));

  it('has the title block: bar, display h1, 62ch intro', () => {
    expect(text).toContain(`<h1 className="${H1}">`);
    expect(text.indexOf(TITLE_BAR)).toBeGreaterThan(-1);
    expect(text.indexOf(TITLE_BAR)).toBeLessThan(text.indexOf('<h1'));
    const intro = region(text, '<p className="max-w-', '</p>');
    expect(intro).toContain(INTRO_P);
    expect(intro).not.toMatch(/MdPrefix|&gt;|marker=/);
    expect(intro.replace(/\s+/g, ' ')).toContain(
      'Keys are saved to secrets.json on this computer, outside the data folder, and are never shown in full again after saving.',
    );
  });

  it('titles the Data folder card plainly', () => {
    expect(text).toMatch(
      /<Card variant="mini">\s*<CardHeader>\s*<CardTitle>Data folder<\/CardTitle>/,
    );
  });

  // G-07-side-2: the owner dropped the Settings card numbering.
  it('numbers none of its cards', () => {
    expect(text).not.toContain('CornerNumeral');
    expect(text).not.toMatch(/\bstep=\{/);
  });

  it(
    hasDeveloper
      ? 'titles the Developer card plainly'
      : 'has no Developer card',
    () => {
      if (hasDeveloper) {
        expect(text).toMatch(
          /<Card variant="mini">\s*<CardHeader>\s*<CardTitle>Developer<\/CardTitle>/,
        );
      } else {
        expect(text).not.toContain('Developer');
      }
    },
  );
});

describe.each(['claude-cli-card.tsx', 'discogs-card.tsx'])(
  '%s source',
  (file) => {
    it('has no corner number (G-07-side-2)', () => {
      expect(src(file)).not.toContain('CornerNumeral');
    });
  },
);

describe('spines-view.tsx source', () => {
  const text = region(
    src('spines-view.tsx'),
    '<span aria-hidden="true" className="block h-[6px]',
    '{data ? (',
  );

  it('has the display Spines h1 after the title bar', () => {
    expect(text).toContain(`<h1 className="${H1}">`);
    expect(text).toMatch(/<h1[^>]*>\s*Spines\s*<\/h1>/);
    expect(text.indexOf(TITLE_BAR)).toBeGreaterThan(-1);
    expect(text.indexOf(TITLE_BAR)).toBeLessThan(text.indexOf('<h1'));
  });

  it('opens the counts intro with the spine count, capped at 62ch', () => {
    const intro = region(text, '<p className="', '</p>');
    expect(intro).toContain(INTRO_P);
    expect(intro).not.toMatch(/MdPrefix|&gt;|marker=/);
    expect(intro).toMatch(/^<p className="[^"]*">\s*<Count n=\{spineCount\}/);
    expect(intro).toContain("{'. Changes save when you leave a field.'}");
  });
});

describe('PhotoSection source', () => {
  const text = region(
    src('photo-section.tsx'),
    'export function PhotoSection(',
    '\nexport ',
  );

  it('keeps the h2 id, classes and title, with no ## prefix', () => {
    const h2 = region(text, '<h2', '</h2>');
    expect(h2).toContain('id={headingId}');
    expect(h2).toContain('className="truncate text-sm font-extrabold"');
    expect(h2).toContain('title={photo.filename}');
    expect(h2).toMatch(/>\s*\{photo\.filename\}\s*$/);
    expect(h2).not.toContain('MdPrefix');
  });

  it('has no corner numeral and no isolate (Owner Decision 4)', () => {
    expect(text).not.toContain('CornerNumeral');
    expect(text).not.toMatch(/\bisolate\b/);
  });
});

describe('page titles (Phase 10)', () => {
  const root = path.join(import.meta.dirname, '..');
  const files = (fs.readdirSync(root, { recursive: true }) as string[])
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
    .map((f) => ({
      file: f.split(path.sep).join('/'),
      text: fs.readFileSync(path.join(root, f), 'utf8'),
    }));

  it('no non-test source uses gradient-text', () => {
    expect(files.filter(({ text }) => /\bgradient-text\b/.test(text))).toEqual(
      [],
    );
  });

  it('exactly the five page files carry the display h1 contract', () => {
    const hits = files
      .filter(({ text }) => text.includes(`<h1 className="${H1}">`))
      .map((f) => f.file)
      .sort();
    expect(hits).toEqual(
      [
        'app/settings/page.demo.tsx',
        'app/settings/page.tsx',
        'app/upload/page.demo.tsx',
        'app/upload/page.tsx',
        'components/spines-view.tsx',
      ].sort(),
    );
  });

  it.each(
    files
      .filter(({ text }) => text.includes(`<h1 className="${H1}">`))
      .map((f) => [f.file, f.text] as const),
  )('%s has one h1, with no glow', (_file, text) => {
    expect(text.match(/<h1\b/g) ?? []).toHaveLength(1);
    expect(text).not.toMatch(/\bglow\b/);
  });
});
