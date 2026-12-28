import { expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { artUrl } from '../src/ui/files';
it('pictures are addressed from the page, not the stylesheet', () => {
  for (const n of ['hero-pitch', 'stadium']) { expect(existsSync(`public/art/${n}.webp`)).toBe(true); expect(artUrl(n, 'https://x.test/Football-owner/?r=1#/squad')).toBe(`url("https://x.test/Football-owner/art/${n}.webp")`); }
});
