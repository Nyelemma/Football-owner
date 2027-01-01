import { expect, it } from 'vitest';
import { S, me, my, season, testClub, week } from './helpers';
import { sensible } from './bot';
import { integrity } from './integrity';
import { introText, newCareer, realChoices } from '../src/engine/newgame';
import { REAL } from '../src/engine/realclubs';
import { REAL_FACTS } from '../src/engine/realfacts';
import { DIVS, SCENARIOS } from '../src/engine/data';
import { realGrounds } from '../src/engine/clubs';
import { parachutes, valuation } from '../src/engine/finance';
export const take = (name: string, scenario: string, seed = 7) => newCareer({ owner: 'Pat', style: 'community', scenario, club: testClub, seed, year: 2026, take: name });

it('has a ground, nickname and money line for every real club', () => {
  const all = REAL.flat(); expect(Object.keys(REAL_FACTS).sort()).toEqual(all.map((r) => r.name).sort());
  for (const r of all) { const x = REAL_FACTS[r.name]; expect(x.ground.length, r.name).toBeGreaterThan(3); expect(x.nick, r.name).toBeTruthy(); expect(r.gate, r.name).toBeLessThanOrEqual(r.cap); for (const n of [x.lenders, x.owners, x.cash ?? 0, x.built ?? 2000]) expect(Number.isFinite(n), r.name).toBe(true); }
  const offered = new Set(Object.keys(SCENARIOS).flatMap((k) => realChoices(k).map((c) => c.r.name))); expect(offered.size).toBe(all.length);
});
it('starts at Morecambe as they are', () => {
  take('Morecambe', 'nonleague'); const c = me(); expect(c.name).toBe('Morecambe'); expect(DIVS[c.div].name).toBe('National League North'); expect(c.ground).toBe('Halo Aerospace Stadium'); expect(Math.abs(c.cap - 6476)).toBeLessThan(40); expect(c.nick).toBe('The Shrimps'); expect(my().stadium.built).toBe(2010); expect(c.debt).toBe(1_400_000); expect(c.bal).toBeGreaterThanOrEqual(83_000);
  expect(introText()).toMatch(/Halo Aerospace Stadium holds 6,4\d\d\. The club owes £1\.4m/); expect(Object.values(S.clubs).filter((x) => x.name === 'Morecambe')).toHaveLength(1); for (let i = 0; i < 3; i++) { week(sensible); } integrity();
});
it('still pays clubs that recently left the Premier League', () => { take('Leicester', 'fallen'); expect(parachutes()).toHaveLength(1); expect(parachutes()[0].weekly).toBeGreaterThan(0); take('Reading', 'fallen'); expect(parachutes()).toHaveLength(0); });
it('can start at every real club on offer', () => {
  const seen = new Set<string>(); for (const k of Object.keys(SCENARIOS)) for (const { r, div } of realChoices(k)) { if (seen.has(r.name)) continue; seen.add(r.name); take(r.name, k); const x = REAL_FACTS[r.name]; expect(me().name).toBe(r.name); expect(me().div).toBe(div); expect(me().ground).toBe(x.ground); expect(me().debt).toBe(x.lenders); expect(Math.abs(me().cap - r.cap) / r.cap, r.name).toBeLessThan(r.name === 'Bournemouth' ? 0.3 : 0.03); expect(valuation()).toBeGreaterThan(15_000); expect(introText()).not.toMatch(/undefined|NaN/); }
  expect(seen.size).toBe(REAL.flat().length);
}, 240_000);
it('gives older careers real grounds but leaves a ground you named alone', () => {
  take('Morecambe', 'nonleague'); const o = Object.values(S.clubs).find((c) => c.name === 'Chester')!; o.ground = 'Mill Park'; const bal = o.bal; my().stadium.name = me().ground = 'Station Road'; realGrounds(S); expect(o.ground).toBe('Deva Stadium'); expect(o.bal).toBe(bal); expect(my().stadium.name).toBe('Station Road');
  S.owner.clubsRun.push({ name: 'Old', from: 1, to: 1, best: '', exit: '' }); my().stadium.name = me().ground = 'My Palace'; realGrounds(S); expect(me().ground).toBe('My Palace'); my().stadium.name = me().ground = 'Station Road'; realGrounds(S); expect(me().ground).toBe('Halo Aerospace Stadium'); expect(my().stadium.name).toBe('Halo Aerospace Stadium'); me().was = 'Ulverthorpe Rovers'; my().stadium.name = me().ground = 'Ulverthorpe Stadium'; realGrounds(S); expect(me().ground).toBe('Halo Aerospace Stadium');
});
it.each([['Morecambe', 'nonleague'], ['Leicester', 'fallen'], ['Tottenham', 'league']])('plays two seasons at %s', (n, k) => { take(n, k); season(sensible); season(sensible); integrity(); expect(S.s).toBe(3); }, 90_000);
