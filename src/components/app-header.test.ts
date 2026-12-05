import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// Phase 10 duotone shell (D-15, D-24): a solid bar with a 1px bottom edge,
// the landing disc glyph, wrapping and not sticky below 640px.

vi.mock('@/components/nav-link', () => ({ NavLink: () => null }));
vi.mock('@/components/status-indicator', () => ({
  StatusIndicator: () => null,
}));

const { AppHeader } = await import('@/components/app-header');

const split = (s: string) => s.split(/\s+/).filter(Boolean);

function headerTokens(): string[] {
  const html = renderToStaticMarkup(h(AppHeader));
  return split(html.match(/<header[^>]*class="([^"]*)"/)?.[1] ?? '');
}

describe('AppHeader (Phase 10, D-15/D-24)', () => {
  it('is a solid bordered bar, sticky 64px only from sm', () => {
    const t = headerTokens();
    for (const c of [
      'top-0',
      'z-40',
      'border-b',
      'border-border',
      'bg-background',
      'min-h-16',
      'sm:sticky',
      'sm:h-16',
    ]) {
      expect(t).toContain(c);
    }
    for (const c of [
      'backdrop-blur-sm',
      'bg-background/95',
      'supports-[backdrop-filter]:bg-background/80',
      'h-14',
      'sticky',
    ]) {
      expect(t).not.toContain(c);
    }
  });

  it('wraps below sm and is one nowrap row from sm', () => {
    const html = renderToStaticMarkup(h(AppHeader));
    const inner = split(
      html.match(/<header[^>]*><div class="([^"]*)"/)?.[1] ?? '',
    );
    for (const c of [
      'mx-auto',
      'flex',
      'max-w-[1120px]',
      'flex-wrap',
      'items-center',
      'gap-x-4',
      'px-6',
      'py-2',
      'sm:h-full',
      'sm:flex-nowrap',
      'sm:py-0',
    ]) {
      expect(inner).toContain(c);
    }
  });
});

describe('AppHeader logo (Phase 10)', () => {
  const html = renderToStaticMarkup(h(AppHeader));
  const logo = html.match(/<a[^>]*>[\s\S]*?<\/a>/)?.[0] ?? '';
  const tokens = (re: RegExp) => split(logo.match(re)?.[1] ?? '');

  it('keeps the link target and accessible name, in the title colour', () => {
    expect(logo).toContain('href="/upload"');
    expect(logo).toContain('aria-label="Discogs AI Importer"');
    const t = tokens(/^<a[^>]*class="([^"]*)"/);
    for (const c of [
      'min-h-11',
      'gap-2',
      'text-sm',
      'font-extrabold',
      'tracking-[-0.01em]',
      'text-title',
    ]) {
      expect(t).toContain(c);
    }
    expect(t).not.toContain('outline-none');
    expect(t).not.toContain('focus-visible:ring-[3px]');
  });

  it('leads with the aria-hidden disc glyph', () => {
    const first = logo.match(/^<a[^>]*>(<span[^>]*>)/)?.[1] ?? '';
    expect(first).toContain('aria-hidden="true"');
    const t = split(first.match(/class="([^"]*)"/)?.[1] ?? '');
    for (const c of ['disc-glyph', 'size-6', 'shrink-0', 'rounded-full']) {
      expect(t).toContain(c);
    }
  });

  it('shows the text from lg with no cursor, glow or Disc3 icon', () => {
    const t = tokens(/<span class="([^"]*)">Discogs AI Importer/);
    expect(t.sort()).toEqual(['hidden', 'lg:inline'].sort());
    expect(logo).not.toContain('cursor-blink');
    expect(logo).not.toContain('glow-intense');
    expect(logo).not.toContain('lucide-disc3');
    expect(logo).not.toContain('<svg');
  });
});

describe('AppHeader GitHub link (Phase 10)', () => {
  const html = renderToStaticMarkup(h(AppHeader));
  const link =
    html.match(/<a[^>]*aria-label="View source on GitHub"[^>]*>/)?.[0] ?? '';
  const t = split(link.match(/class="([^"]*)"/)?.[1] ?? '');

  it('links to the repo in a new tab', () => {
    expect(link).toContain(
      'href="https://github.com/patrickclery/discogs-ai-importer"',
    );
    expect(link).toContain('target="_blank"');
    expect(link).toContain('rel="noopener noreferrer"');
    expect(link).toContain('title="View source on GitHub"');
  });

  it('is foreground, pink on hover, 40px, with the global focus ring', () => {
    for (const c of [
      'size-10',
      'text-foreground',
      'hover:text-primary',
      'transition-colors',
      'duration-200',
    ]) {
      expect(t).toContain(c);
    }
    expect(t).not.toContain('text-muted-foreground');
    expect(t).not.toContain('outline-none');
    expect(t).not.toContain('focus-visible:ring-[3px]');
  });

  it('draws the mark at size-6', () => {
    const svg =
      html.match(
        /aria-label="View source on GitHub"[\s\S]*?<svg([^>]*)>/,
      )?.[1] ?? '';
    expect(svg).toMatch(/class="[^"]*\bsize-6\b/);
  });
});

describe('NavLink (Phase 10)', () => {
  const src = readFileSync('src/components/nav-link.tsx', 'utf8');

  it('is uppercase extra-bold with the 12px-to-14px step', () => {
    for (const c of [
      'inline-flex',
      'min-h-11',
      'items-center',
      'px-1',
      'sm:px-2',
      'text-xs',
      'sm:text-sm',
      'font-extrabold',
      'uppercase',
      'tracking-[0.06em]',
      'transition-colors',
      'duration-200',
    ]) {
      expect(src).toContain(c);
    }
  });

  it('is white when active and foreground turning pink when not', () => {
    expect(src).toContain('text-title');
    expect(src).toContain('text-foreground hover:text-primary');
  });

  it('draws a square 4px active bar', () => {
    for (const c of [
      'absolute',
      'inset-x-1',
      'sm:inset-x-2',
      'bottom-0',
      'h-1',
      'bg-primary',
    ]) {
      expect(src).toContain(c);
    }
    expect(src).not.toContain('rounded-full');
  });

  it('leaves focus to the global outline and imports cn from utils', () => {
    expect(src).not.toContain('outline-none');
    expect(src).not.toContain('focus-visible:ring');
    expect(src).toContain("from '@/lib/utils'");
  });
});
