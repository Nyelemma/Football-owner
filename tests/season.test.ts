import { expect, it } from 'vitest';
import { S, me, my, start, week, sum } from './helpers';
import { nextDiv, posOf } from '../src/engine/competitions';
import { marketValue, makeOffers, negotiate } from '../src/engine/commercial';
import { DIVS, REVIEW_WEEK } from '../src/engine/data';
import { clubTotals } from '../src/engine/players';
const to = (w: number) => { let g = 0; while (S.w < w && g++ < 60) week(); };
const table = (pts: number) => { for (const r of S.divs[me().div].rows) if (r.id === S.me) r.pts = pts; };
it('the board and sponsors wait until every match has been played', () => {
  for (const [seed, pts, want] of [[3, 200, 1], [4, -200, -1], [7, 200, 1], [9, 200, 1], [11, -200, -1]] as const) {
    start('investor', seed); makeOffers('shirt'); const o = my().offers.find((x) => x.slot === 'shirt')!; negotiate(o.id, o.annual, o.years); const d = my().sponsors.find((x) => x.slot === 'shirt')!; d.exp = S.s; d.need = { kind: 'pos', val: 6 };
    to(43); const div = me().div; expect(nextDiv(me())).toBe(div); const before = marketValue('shirt'); expect(my().offers.some((x) => x.renewal)).toBe(false); expect(my().board.meetings.some((x) => x.title.startsWith('End'))).toBe(false);
    table(pts); to(REVIEW_WEEK); d.mood = 70; table(pts); expect(my().board.meetings.some((x) => x.title.startsWith('End'))).toBe(false);
    expect(S.divs.every((x) => x.done === x.rounds.length)).toBe(true); expect(S.cups.every((c) => c.rounds.every((r) => !r || r.ties.every((t) => t.w !== undefined)))).toBe(true);
    if (!my().sponsors.includes(d)) my().sponsors.push(d); week(); expect(my().board.meetings.filter((x) => x.title.startsWith('End')).length).toBe(1);
    const up = DIVS[div].tier - DIVS[nextDiv(me())].tier; expect(Math.sign(up)).toBe(want); const r = my().offers.find((x) => x.renewal && x.slot === 'shirt')!; expect(r).toBeTruthy(); expect(Math.sign(marketValue('shirt') - before)).toBe(want); expect(r.need!.val).toBeGreaterThan(6); expect(S.decisions.find((x) => x.kind === 'meeting')!.body).toMatch(want > 0 ? /promoted/ : /relegated/);
    expect(S.inbox.some((m) => m.title.endsWith('want to renew') && m.body.startsWith(want > 0 ? 'Promotion' : 'Relegation'))).toBe(true); expect(posOf(me())).toBeGreaterThan(0);
  }
});
it('all-time figures add up, also in careers that did not keep them', () => {
  start('investor', 6); to(51); const mine = () => me().squad.map((i) => S.players[i]).filter((p) => !p.youth && p.here.ap && p.here.since === 1 && p.here.ap === p.st.ap);
  expect(mine().length).toBeGreaterThan(8); for (const p of mine()) { const t = clubTotals(p); expect([t.cs, t.yc, t.rc]).toEqual([p.st.cs, p.st.yc, p.st.rc]); expect(t.rs / t.ap).toBeCloseTo(p.st.rs / p.st.ap, 5); }
  const ids = mine().map((p) => p.id), one = new Map(ids.map((i) => [i, { ...S.players[i].st }])); week(); to(20);
  const p = ids.map((i) => S.players[i]).find((x) => x?.club === S.me && x.st.ap && x.here.rs !== undefined)!; const a = one.get(p.id)!; const t = clubTotals(p); expect(t.ap).toBe(a.ap + p.st.ap); expect(t.g).toBe(a.g + p.st.g); expect(t.cs).toBe(a.cs + p.st.cs); expect(t.yc).toBe(a.yc + p.st.yc);
  const avg = t.rs / t.ap; for (const k of ['cs', 'yc', 'rc', 'rs'] as const) delete p.here[k]; const old = clubTotals(p); expect(old.ap).toBe(t.ap); expect(old.rs / old.ap).toBeCloseTo(avg, 1); expect(old.from).toBe(S.s); week(); expect(p.here.rs === undefined || Number.isFinite(p.here.rs)).toBe(true); void sum;
});
