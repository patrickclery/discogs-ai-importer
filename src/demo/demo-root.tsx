'use client';

// Must stay a rendered client component: importing the shim from the server
// layout never reaches the browser bundle (RESEARCH Pitfall 3).
import './fetch-shim';
import type { ReactNode } from 'react';

export const DEMO_BANNER_TEXT =
  'Demo — Claude and Discogs are simulated. Changes reset when you reload.';

/** Installs the fetch shim and shows the demo banner on every page (D-05). */
export function DemoRoot({ children }: { children: ReactNode }) {
  return (
    <>
      <div
        role="note"
        className="bg-violet px-6 py-2 text-center text-xs font-extrabold text-title"
      >
        {DEMO_BANNER_TEXT}
      </div>
      {children}
    </>
  );
}
