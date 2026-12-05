'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

/**
 * Header nav link. Active by path prefix; the 4px pink bar is positioned
 * against the parent <li>, which spans the full header height.
 */
export function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <>
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'inline-flex min-h-11 items-center px-1 text-xs font-extrabold uppercase tracking-[0.06em] transition-colors duration-200 sm:px-2 sm:text-sm',
          active ? 'text-title' : 'text-foreground hover:text-primary',
        )}
      >
        {label}
      </Link>
      {active ? (
        <span
          aria-hidden="true"
          className="absolute inset-x-1 bottom-0 h-1 bg-primary sm:inset-x-2"
        />
      ) : null}
    </>
  );
}
