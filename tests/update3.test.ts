import { expect, it } from 'vitest';
import { S, me, my, start, week, sum } from './helpers';
import { annualTurnover, parachuteFor, parachutes, parachuteWeekly, PROMOTION_BONUS } from '../src/engine/finance';
import { buyClub, clubValue, refreshTargets, saleProceeds, sellPart, tickEmpire } from '../src/engine/empire';
import { askScout, BRIEFS, chiefScout, findTargets, recs, transferLeft } from '../src/engine/scouting';
import { demands, firstTeam, wageRoom, loanable, clubPrice } from '../src/engine/transfers';
import { makeStaff } from '../src/engine/staff';
import { DIVS, TIERS } from '../src/engine/data';
import { integrity } from './integrity';
const to = (w: number) => { let g = 0; while (S.w !== w && g++ < 60) { me().bal = Math.max(me().bal, 1e6); my().crisis = 0; week(); } };
const rig = (pts: number) => { S.divs[me().div].rows.find((r) => r.id === S.me)!.pts = pts; };
it('promotion pays once, relegation pays for a while and stops on going back up', () => {
  start('investor', 3); const t0 = DIVS[me().div].tier; to(47); rig(300); week(); expect(my().fin.cur.in.promotion).toBe(PROMOTION_BONUS[t0 - 1]); expect(S.inbox.some((m) => m.title.startsWith('Promotion bonus'))).toBe(true); const T = annualTurnover(); me().bal += 0; expect(T).toBeLessThan(TIERS[t0].cash * 60);
  to(1); expect(DIVS[me().div].tier).toBe(t0 - 1); expect(my().fin.cur.in.promotion).toBeUndefined(); expect(my().fin.cur.in.parachute).toBeUndefined(); integrity();
  to(47); rig(-300); week(); const p = parachuteFor(t0 - 1); expect(p.length).toBeGreaterThan(1); expect(parachutes()).toEqual([]); expect(S.inbox.some((m) => m.title.startsWith('Parachute'))).toBe(true); to(0); expect(DIVS[me().div].tier).toBe(t0);
  for (let i = 0; i < p.length; i++) { to(3); expect(parachuteWeekly()).toBe(p[i]); expect(my().fin.cur.in.parachute).toBe(p[i] * 3); to(47); if (i) break; const r = S.divs[me().div].rows.map((x) => x.pts).sort((a, b) => b - a); rig(r[10]); to(0); }
  rig(300); week(); to(3); expect(DIVS[me().div].tier).toBe(t0 - 1); expect(parachuteWeekly()).toBe(0); expect(my().para).toEqual([]); integrity();
});
it('careers relegated before this update keep their payments', () => { start('investor', 3); my().know[-7] = S.s - 1; expect(DIVS[me().div].tier).toBeGreaterThan(0); expect(parachuteWeekly()).toBe(parachuteFor(0)[0]); expect(my().know[-7]).toBeUndefined(); expect(parachuteWeekly()).toBe(parachuteFor(0)[0]); });
it('part of a second club can be sold, and the rest stays', () => {
  for (const src of ['club', 'owner'] as const) {
    start('investor', 4); me().rep = 50; me().bal = S.owner.wealth = 9e9; S.empire.targets = []; refreshTargets(); const t = S.empire.targets[0]; expect(buyClub(t.id, 100, t.ask * 3, src).ok).toBe(true); const o = S.empire.clubs[0], paid = o.paid; const pot = () => (src === 'club' ? me().bal : S.owner.wealth); o.policy = 'growth';
    let b = pot(), v = saleProceeds(o, 30), whole = saleProceeds(o, 100); expect(sellPart(o.id, 30)).toBeNull(); expect(pot() - b).toBe(v); expect(o.stake).toBe(70); expect(o.policy).toBe('growth'); expect(o.paid).toBeCloseTo(paid * 0.7, -1); let got = v;
    expect(sellPart(o.id, 80)).toBeTruthy(); expect(sellPart(o.id, 0)).toBeTruthy(); expect(sellPart(o.id, NaN)).toBeTruthy(); expect(o.stake).toBe(70); b = pot(); expect(sellPart(o.id, 20)).toBeNull(); got += pot() - b; expect(o.stake).toBe(50); expect(o.policy).toBe('sustain'); tickEmpire(); expect(clubValue(o)).toBeGreaterThan(0);
    b = pot(); expect(sellPart(o.id, 50)).toBeNull(); got += pot() - b; expect(S.empire.clubs.length).toBe(0); expect(got).toBeLessThan(whole * 1.06); expect(sellPart(o.id, 5)).toBeTruthy();
  }
});
it('the chief scout recommends players who fit the brief and the budget', () => {
  for (const sc of ['investor', 'nonleague', 'grassroots']) { start(sc, 8); my().staff = my().staff.filter((x) => x.role !== 'scout'); expect(askScout({ want: 'now', pos: '' })).toBeTruthy(); my().staff.push(makeStaff('scout', 12)); expect(chiefScout()).toBeTruthy(); me().bal = Math.max(me().bal, TIERS[DIVS[me().div].tier].cash); my().budget.transfer = me().bal * 0.4;
    for (const want of Object.keys(BRIEFS) as (keyof typeof BRIEFS)[]) { const t0 = performance.now(); const l = findTargets(6, { want, pos: '' }); const ms = performance.now() - t0; console.log(sc, want, l.length, Math.round(ms) + 'ms', l.slice(0, 2).map((r) => `${S.players[r.pid].ca.toFixed(0)}/${S.players[r.pid].pa.toFixed(0)} ${r.why}`)); expect(ms).toBeLessThan(1500);
      for (const r of l) { const p = S.players[r.pid]; expect(p.club).not.toBe(S.me); if (want === 'loan') { expect(loanable(p)).toBe(true); continue; } if (p.club) expect(clubPrice(p)).toBeLessThanOrEqual(transferLeft()); expect(demands(p).wage).toBeLessThanOrEqual(Math.max(wageRoom(), ...firstTeam().map((x) => x.wage))); if (want === 'future') expect(p.age).toBeLessThanOrEqual(21); } }
    expect(findTargets(5, { want: 'value', pos: 'CB' }).every((r) => S.players[r.pid].pos === 'CB')).toBe(true); expect(askScout({ want: 'value', pos: '' })).toBeNull(); expect(askScout({ want: 'now', pos: '' })).toMatch(/again/); const n = recs().length; expect(n).toBeGreaterThan(0); S.players[recs()[0].pid].club = 0 === S.players[recs()[0].pid].club ? S.me : 0; expect(recs().length).toBeLessThan(n);
  }
});
it('the chief scout reports without being asked', () => { start('investor', 8); if (!chiefScout()) my().staff.push(makeStaff('scout', 12)); my().budget.transfer = me().bal; to(10); expect(S.inbox.some((m) => m.from === 'Chief scout' && m.link === 'transfers/scouting')).toBe(true); void sum; });
