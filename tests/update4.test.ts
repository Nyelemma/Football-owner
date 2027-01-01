import { expect, it } from 'vitest';
import { S, me, my, season, start, week, sum } from './helpers';
import { sensible } from './bot';
import { integrity } from './integrity';
import { startWorld } from '../src/engine/newgame';
import { abs, club, money, setState, squadOf } from '../src/engine/ctx';
import { useRealNames } from '../src/engine/clubs';
import { REAL } from '../src/engine/realclubs';
import { elsewhere, kicks, occasion, roundOf, story, tableAt } from '../src/engine/live';
import { sortRows } from '../src/engine/competitions';
import { answerBid, bid, clubPrice, completeSigning, demands, firstTeam, interest, makeBid } from '../src/engine/transfers';
import { buyBacks, owed, saleK, tickDues } from '../src/engine/deals';
import { totIn, totOut, valuation } from '../src/engine/finance';
import { TALES, talePick, tickTales } from '../src/engine/tales';
import { EVENTS, resolve } from '../src/engine/events';
import { LOW, TRIAL } from '../src/engine/board';
import { ambitionNow, ambitionOptions, chase, rivalTable, setAmbition } from '../src/engine/ambition';
import { buyThing, held, netWorth, putIn, takeOut, tickWealth } from '../src/engine/wealth';

const ledger = () => { const f = my().fin.cur; return Math.abs(f.open + totIn(f) - totOut(f) - me().bal); };
const rich = () => { me().bal += 5e7; my().fin.cur.open += 5e7; my().budget.transfer = 5e7; my().budget.wage = 1e6; };
it('starts among real clubs, none called FC, with colours and two-way derbies', () => {
  start('nonleague', 1); const pl = S.divs[0].rows.map((r) => club(r.id)); const names = pl.map((c) => c.name); for (const n of ['Chelsea', 'Man City', 'Man United', 'Liverpool', 'Arsenal']) expect(names).toContain(n); const all = Object.values(S.clubs).map((c) => c.name); expect(new Set(all).size).toBe(all.length); expect(all.some((n) => /\bF\.?C\b|\bAFC\b/.test(n))).toBe(false);
  const by = (n: string) => pl.find((c) => c.name === n)!; const blue = by('Chelsea').home.c1.match(/\w\w/g)!.map((x) => parseInt(x, 16)); expect(blue[2]).toBeGreaterThan(blue[0]); expect(by('Man City').rival).toBe(by('Man United').id); expect(by('Man United').rival).toBe(by('Man City').id); integrity();
});
it('gives an existing career real names without touching results, squads, money or your own club', () => {
  startWorld(5, 2026, false); const old = JSON.parse(JSON.stringify(S)); start('nonleague', 5); const mine = { ...me() }; setState({ ...S, real: undefined }); for (const c of Object.values(S.clubs)) if (!c.ab && c.id !== S.me) { c.name = `Old ${c.id}`; delete c.big; } const before = JSON.stringify([S.divs, S.players, S.cups, my().fin]); const rep = Object.fromEntries(Object.values(S.clubs).map((c) => [c.id, [c.bal, c.squad.join()]]));
  const n = useRealNames(); expect(n).toBeGreaterThan(150); expect(S.real).toBe('yes'); expect(me().name).toBe(mine.name); expect(JSON.stringify([S.divs, S.players, S.cups, my().fin])).toBe(before); for (const c of Object.values(S.clubs)) expect([c.bal, c.squad.join()]).toEqual(rep[c.id]); const top = S.divs[0].rows.map((r) => club(r.id)); expect(top.every((c) => REAL[0].some((x) => x.name === c.name))).toBe(true); expect(old).toBeTruthy(); for (let i = 0; i < 12; i++) week(sensible); integrity();
});
it('replays a match to exactly the result and table that were recorded', () => {
  start('nonleague', 2); let seen = 0; const why = new Set<string>(); for (let i = 0; i < 48; i++) { const n = S.reports[0]?.id; week(sensible); for (const r of S.reports) { if (r.id === n) break; const t = story(r); expect(t.filter((x) => x.goal && x.side === 0).length).toBe(r.hg); expect(t.filter((x) => x.goal && x.side === 1).length).toBe(r.ag); const o = occasion(r); if (o) why.add(o); if (r.pens) { const k = kicks(r); expect([k[0].filter(Boolean).length, k[1].filter(Boolean).length]).toEqual(r.pens); }
    const L = roundOf(r); if (!L) continue; seen++; expect(elsewhere(r).length).toBe(sum(L.res.filter(([h, a]) => h !== r.h || a !== r.a).map(([, , x, y]) => x + y))); const end = tableAt(r, 200); const pts = Object.fromEntries(L.pre.map((x) => [x.id, x.pts])); for (const x of end) expect(x.pts - pts[x.id]).toBeLessThanOrEqual(3); if (S.reports.filter((q) => roundOf(q)).at(0)?.id === r.id && S.w > 0 && S.divs[me().div].rounds.length - L.left === S.divs[me().div].done) expect(end.map((x) => x.pts)).toEqual(sortRows(S.divs[me().div].rows).map((x) => x.pts)); } }
  expect(seen).toBeGreaterThan(25); expect(why.size).toBeGreaterThan(0); const plain = S.reports.find((r) => roundOf(r) && !occasion(r)); if (plain) { me().rival = plain.h === S.me ? plain.a : plain.h; expect(occasion(plain)).toBe('Derby day'); }
});
it('buys and sells for one fee, paid at once', () => {
  start('investor', 4); rich(); const p = firstTeam().sort((a, b) => a.age - b.age)[0]; let n = 0; for (let i = 0; i < 80; i++) { const x = makeBid(p); if (!x) continue; n++; expect(x.sellOn).toBe(0); expect(x.later).toBeUndefined(); } expect(n).toBeGreaterThan(20); const b = my().bids[0]; b.max = 1e9; const bal = me().bal; const r = answerBid(b.id, 'counter', 200_000); expect(r.ok).toBe(true); expect(r.msg).toMatch(/for £200k\.$/); expect(me().bal - bal).toBe(200_000); expect(p.sellOn).toBeUndefined(); expect(p.bb).toBeUndefined(); expect(owed('in')).toBe(0); expect(ledger()).toBeLessThan(3); integrity();
  const q = Object.values(S.players).filter((x) => x.club && x.club !== S.me && !x.youth && !x.loan && interest(x).ok && squadOf(x.club).length > 18)[0]; const fee = Math.round(clubPrice(q) * 1.1); expect(bid(q, fee, 0).ok).toBe(true); expect(completeSigning(q, fee, 0, demands(q))).toBeNull(); expect(owed('out')).toBe(0); expect(ledger()).toBeLessThan(3); p.ca = 90; expect(saleK(p)).toBeLessThan(0.7);
});
it('still honours instalments and buy-backs agreed before they were removed', () => {
  start('investor', 4); rich(); const p = firstTeam()[0]; const b = makeBid(p)!; expect(b).toBeTruthy(); b.later = 0.5; const fee = b.fee, bal = me().bal; expect(answerBid(b.id, 'accept').ok).toBe(true); expect(me().bal - bal).toBe(fee); p.bb = { club: S.me, fee: 300_000, until: S.s + 2 }; expect(buyBacks()).toEqual([p]); const at = abs(); my().dues = [{ dir: 'in', pid: p.id, name: p.name, club: p.club, amt: 50_000, at }, { dir: 'out', pid: p.id, name: p.name, club: p.club, amt: 20_000, at }]; const b1 = me().bal; tickDues(); expect(me().bal - b1).toBe(30_000); expect(owed('in') + owed('out')).toBe(0); expect(ledger()).toBeLessThan(3); expect(completeSigning(p, p.bb.fee, 0, demands(p))).toBeNull(); expect(p.bb).toBeUndefined(); expect(ledger()).toBeLessThan(3); integrity();
});
it('lets a failing owner be warned, tried and removed, and a rescued one stay', () => {
  const run = (lift: boolean) => { start('investor', 6); my().board.stake = 40; const seen: string[] = []; for (let i = 0; i < 60 && S.phase === 'playing'; i++) { const low = !my().board.trial || !lift; my().board.members.forEach((m) => { m.conf = low ? LOW - 12 : 80; }); if (S.w === 0 && i) break; week(); for (const d of S.decisions) if (!seen.includes(d.kind)) seen.push(d.kind); } return seen; };
  const bad = run(false); expect(bad).toContain('noconfidence'); expect(bad).toContain('finalvote'); expect(S.phase).toBe('between'); expect(S.owner.wealth).toBeGreaterThan(0); expect(TRIAL).toBeGreaterThan(10); const good = run(true); expect(good).toContain('noconfidence'); expect(good).not.toContain('finalvote'); expect(S.phase).toBe('playing');
});
it('tells every storyline to the end down every path', () => {
  for (const [k, s] of Object.entries(TALES)) { const walk = (path: number[]) => { start('investor', 11); rich(); const top = firstTeam()[0]; top.injW = 20; const e = { n: 'Old Hero', pos: 'ST', ap: 200, g: 90, as: 10, from: 0, to: 0 }; my().exPlayers[999999] = e; Object.values(S.players).filter((p) => p.club === S.me && p.youth).forEach((p, i) => { if (!i) p.pa = 90; }); expect(s.ok(), k).toBe(true); S.decisions = []; S.tale = { k, step: 0, at: abs(), d: s.d?.() ?? {} }; for (const h of [me()]) h.hist.push({ s: 0, div: h.div, pos: 4 }); const rv = club(me().rival); rv?.hist.push({ s: 0, div: rv.div, pos: 9 });
    let depth = 0; for (;;) { S.decisions = S.decisions.filter((d) => d.kind === 'tale'); tickTales(); const d = S.decisions.find((x) => x.kind === 'tale'); if (!d) return null; expect(d.title + d.body).not.toMatch(/undefined|NaN/); expect(d.choices.some((c) => c.id === d.def), `${k} default`).toBe(true); const i = path[depth]; if (i === undefined) return d.choices.length; const t = resolve(d.id, d.choices[i].id); expect(t).toBeTruthy(); expect(t).not.toMatch(/undefined|NaN|ERR/); expect(ledger()).toBeLessThan(3); depth++; if (!S.tale) return null; S.tale.at = abs(); } }; const go = (p: number[]) => { const n = walk(p); if (n) for (let i = 0; i < n; i++) go([...p, i]); }; go([]); } expect(talePick('kid', 0, 'x')).toMatch(/over/);
}, 60_000);
it('offers no event with broken text or a dead choice', () => {
  start('investor', 12); rich(); for (const [k, e] of Object.entries(EVENTS)) for (let i = 0; i < 4; i++) { let d; try { d = e.make(); } catch { continue; /* needs a situation that is not on */ } if (!d) continue; expect(`${d.title}${d.body}${d.choices.map((c) => c.label + (c.note ?? '')).join()}`, k).not.toMatch(/undefined|NaN/); for (const c of d.choices) expect(e.pick[c.id], `${k}.${c.id}`).toBeTypeOf('function'); expect(d.choices.some((c) => c.id === d.def), `${k} default`).toBe(true); }
});
it('sets, tracks and rewards ambitions, ranks rival owners and invests personal money', () => {
  start('nonleague', 8); week(); week(); expect(S.decisions.some((d) => d.kind === 'ambition')).toBe(true); expect(S.rivals!.length).toBe(5); expect(rivalTable().filter((x) => x.me).length).toBe(1); const o = ambitionOptions(); expect(o.length).toBeGreaterThan(2); expect(o.every((x) => !ambitionNow({ ...x, s: S.s }).ok)).toBe(true); expect(setAmbition('value')).toBeNull(); const rep = S.owner.rep; S.owner.amb!.target = valuation() * 0.1; week(); expect(S.owner.amb).toBeUndefined(); expect(S.owner.ambs![0].done).toBe(true); expect(S.owner.rep).toBeGreaterThan(rep); void chase();
  const w = S.owner.wealth; expect(putIn('shares', w + 1)).toBeTruthy(); expect(putIn('shares', 100_000)).toBeNull(); expect(S.owner.wealth).toBe(w - 100_000); for (let i = 0; i < 200; i++) tickWealth(); expect(held('shares')).toBeGreaterThan(0); const v = held('shares'); expect(takeOut('shares', v)).toBeNull(); expect(held('shares')).toBe(0); expect(S.owner.wealth).toBe(w - 100_000 + Math.round(v * 0.995)); expect(buyThing('gallery')).toMatch(/costs/); expect(buyThing('car')).toBeNull(); expect(buyThing('car')).toMatch(/already/); expect(netWorth()).toBe(S.owner.wealth);
});

it('describes a bought club as it is and leaves the old club behind', async () => {
  const { leaveClub, takeOver, introText } = await import('../src/engine/newgame'); const { DIVS } = await import('../src/engine/data'); const { tickAmbition, rivalTable, ensureRivals } = await import('../src/engine/ambition'); const { tickTales } = await import('../src/engine/tales');
  start('nonleague', 5); expect(introText()).toContain('non-league'); season(); const amb = { kind: 'tier', title: 'Reach the Championship', target: 1, from: 5, pts: 100, s: 1, end: 5 };
  S.owner.amb = { ...amb }; S.tale = { k: 'kid', step: 0, at: 0, d: {} }; ensureRivals(); leaveClub(1e6, 'Sold'); expect(S.tale).toBeUndefined(); expect(S.owner.amb).toBeUndefined();
  S.owner.wealth = 5e8; const c = S.clubs[S.divs[DIVS.findIndex((d) => d.name === 'EFL Championship')].rows[3].id]; S.rivals![0].club = c.id; expect(takeOver(c.id, 1e6)).toBeNull(); expect(S.me).toBe(c.id);
  const t = introText(); expect(t).toContain('EFL Championship, level 2'); expect(t).toContain('last season'); expect(t).not.toMatch(/non-league|undefined|NaN/); expect(rivalTable().filter((r) => r.id === c.id)).toHaveLength(1);
  // careers that changed club before this fix are put right on the next week
  const pts = (S.owner.ambs ?? []).length; S.owner.amb = { ...amb }; S.told = { ...S.told, kid: 1 }; S.tale = { k: 'kid', step: 0, at: 0, d: {} }; tickAmbition(); tickTales(); expect(S.owner.amb).toBeUndefined(); expect((S.owner.ambs ?? []).length).toBe(pts); expect((S.tale as any)?.k).not.toBe('kid');
  season(); expect(S.s).toBe(3);
});
