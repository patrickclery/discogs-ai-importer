import { createCn } from 'cn/config';

/**
 * Class merge with the Phase 10 type tokens registered as font sizes.
 * Without the extension tailwind-merge treats text-heading and text-display
 * as colours, so `text-heading text-foreground` loses the size. Every
 * component imports cn from `@/lib/utils`.
 */
export const cn = createCn({
  extend: { classGroups: { 'font-size': [{ text: ['heading', 'display'] }] } },
});
