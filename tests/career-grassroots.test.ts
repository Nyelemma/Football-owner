import { describe, expect, it } from 'vitest';
import { S, start, season, me, my, sum, week } from './helpers';
import { sensible } from './bot';
import { DIVS } from '../src/engine/data';
import { squadOf } from '../src/engine/ctx';
import { totIn, totOut } from '../src/engine/finance';
import { integrity } from './integrity';
void squadOf; void week;
describe.each([['grassroots', 22]] as const)('five seasons: %s', (sc, seed) => {
  it('keeps the world, the ledger and the leagues consistent', () => {
    start(sc, seed); for (let i = 0; i < 5 && S.phase === 'playing'; i++) {
      const open = my().fin.cur.open, s = S.s; season(sensible); if (S.phase !== 'playing') break; const f = my().fin.seasons.at(-1)!; expect(Math.abs(open + totIn(f) - totOut(f) - my().fin.cur.open)).toBeLessThan(5); expect(S.s).toBe(s + 1); integrity();
      const a = my().archive[0]; expect(a.table.every((r) => r.p === (DIVS[a.div].size - 1) * 2)).toBe(true); expect(sum(a.table.map((r) => r.gf))).toBe(sum(a.table.map((r) => r.ga)));
      const w = S.winners.filter((x) => x.s === s).map((x) => x.comp); for (const d of DIVS) expect(w).toContain(d.name); expect(w.length).toBeGreaterThanOrEqual(DIVS.length + 4);
    }
  });
});
