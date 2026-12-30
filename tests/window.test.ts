import { expect, it } from 'vitest';
import { S, my, start, week } from './helpers';
import { dateOf, january } from '../src/engine/ctx';
import { inWindow, SEASON_WEEKS } from '../src/engine/data';

it('opens and shuts the January window on the real dates in every season', () => {
  start('investor', 3); const iso = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  S.year0 = 2025; expect(iso(january(1).closes)).toBe('2026-2-2'); S.year0 = 2026; expect(iso(january(1).opens)).toBe('2027-1-1'); expect(iso(january(1).closes)).toBe('2027-2-1');
  for (let s = 1; s <= 60; s++) { const { opens, closes } = january(s); expect([0, 6]).not.toContain(closes.getDay()); for (let w = 10; w < 47; w++) { const d = dateOf(s, w); expect(inWindow(w), iso(d)).toBe(d >= opens && d <= closes); } }
});
it('never shows a new bid once the window has shut', () => {
  let seen = 0; for (const seed of [4, 5]) { start('investor', seed); for (let i = 0; i < SEASON_WEEKS - 1 && S.phase === 'playing'; i++) { const had = new Set(my().bids.map((b) => b.id)); week(); const fresh = my().bids.filter((b) => !had.has(b.id)); seen += fresh.length; if (!inWindow(S.w)) expect(fresh, `week ${S.w}`).toHaveLength(0); } } expect(seen).toBeGreaterThan(0);
}, 60_000);
