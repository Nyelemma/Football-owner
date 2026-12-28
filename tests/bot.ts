import { S, me, my, avg, myTier, squadOf } from '../src/engine/ctx';
import { TIERS, SLOTS, inWindow } from '../src/engine/data';
import { firstTeam, bid, clubPrice, completeSigning, demands, interest, knowledge, wageRoom, answerBid, delegateRenewals, termScore } from '../src/engine/transfers';
import { valueOf } from '../src/engine/players';
import { seekSponsors, negotiate, commInvest, commNext } from '../src/engine/commercial';
import { build, nextUpgrade, repair, repairCost } from '../src/engine/stadium';
import { hireStaff, hireManager, renewManager, staffAccept } from '../src/engine/staff';
import { setTicket } from '../src/engine/supporters';
import { refPrice } from '../src/engine/matchday';
import { youths, promote } from '../src/engine/academy';
import { pickXI, mgrQ } from '../src/engine/clubs';
import { voteMotion } from '../src/engine/board';
import { STAFF_ROLES } from '../src/engine/data';

/** A sensible, unspectacular owner: used to check that every level of the game can be survived and climbed. */
export function sensible(): void {
  const t = TIERS[myTier()]; S.settings.autoRenew = true;
  for (const mt of my().board.meetings) if (!mt.done) for (const m of mt.motions) voteMotion(mt, m, m.id === 'budget' ? 'balanced' : m.id === 'plan' ? 'promote' : m.id === 'works' ? 'defer' : m.id === 'manager' ? 'back' : m.id === 'tickets' ? 'freeze' : m.id === 'finance' ? 'steady' : 'yes');
  if (S.w === 0) { setTicket('match', Math.round(refPrice())); setTicket('season', Math.round(refPrice() * 17)); }
  for (const s of Object.keys(SLOTS)) if (!my().sponsors.some((d) => d.slot === s) && s !== 'naming') { seekSponsors(s); }
  for (const s of Object.keys(SLOTS)) { const o = my().offers.filter((x) => x.slot === s && (S.w > 47 || !x.renewal || true)).sort((a, b) => b.annual - a.annual)[0]; if (o && (!my().sponsors.some((d) => d.slot === s) || o.renewal)) negotiate(o.id, o.annual, o.years); }
  for (const b of [...my().bids]) { const p = S.players[b.pid]; if (!p) continue; const v = valueOf(p); const key = firstTeam().filter((x) => x.ca > p.ca).length < 6; answerBid(b.id, b.fee > v * (key ? 1.3 : 0.9) && firstTeam().length > 19 ? 'accept' : 'reject'); }
  if (my().noMgr) { const c = my().mgrCands.filter((x) => x.wage < t.mgrWage * 1.5).sort((a, b) => mgrQ(b) - mgrQ(a))[0]; if (c) hireManager(c.name, c.wage * 1.2, 2); }
  if (S.w === 37 && !my().noMgr && me().mgr.exp === S.s) renewManager(me().mgr.wage * 1.15, 2);
  if (S.w % 8 === 1) for (const r of Object.keys(STAFF_ROLES)) if (!my().staff.some((x) => x.role === r) && me().bal > t.cash * 0.4) { const c = my().cands.filter((x) => x.role === r).sort((a, b) => b.q - a.q)[1]; if (c && staffAccept(c.wage, c.wage, 2) >= 0.45) hireStaff(c.id, c.wage, 2); }
  if (inWindow(S.w) && S.w < 40) for (let k = 0; k < 2; k++) buy();
  for (const p of youths()) if (p.ca > t.ability - 5 && firstTeam().length < 26) promote(p.id);
  const spare = me().bal - t.cash * 0.55; if (S.w % 6 === 5 && spare > 0) { if (my().stadium.cond < 60 && repairCost() < spare) repair(); const full = my().attSeason.length > 4 && avg(my().attSeason.slice(-6)) > me().cap * 0.86; const order = [...(full ? ['stand:home', 'stand:opp', 'stand:away', 'stand:main'] : []), 'training', 'bars', 'shop', 'academy', 'hosp', 'medical', 'press', 'lights', 'dressing']; for (const key of order) { const u = nextUpgrade(key); if (u && !u.block && u.cost < spare * 1.1) { build(key); break; } } for (const k of ['partnerships', 'retail', 'digital', 'branding', 'hospitality', 'international']) { const n = commNext(k); if (n && !n.block && n.cost < spare * 0.25) { commInvest(k); break; } } }
}
function buy(): void {
  if (firstTeam().length >= 26) return; const xi = pickXI(me()); const weak = [...xi].sort((a, b) => a.p.ca - b.p.ca)[0]; const lv = avg(xi.map((x) => x.p.ca)); const room = wageRoom(); const cash = Math.max(0, me().bal * 0.4);
  let best = null as null | (typeof weak)['p'], bs = 0.6; for (const p of Object.values(S.players)) { if (p.club === S.me || p.youth || p.loan || p.pos !== weak.slot || p.age > 31 || p.ca < weak.p.ca + 1 || knowledge(p) < 25) continue; const i = interest(p); if (!i.ok) continue; const d = demands(p); if (d.wage > room + 5) continue; const f = p.club ? clubPrice(p) : 0; if (f + d.sign + d.agent > cash || (p.club && squadOf(p.club).length <= 17)) continue; const s = p.ca - weak.p.ca - f / Math.max(1, cash) * 2 + (p.pa - p.ca) * 0.15; if (s > bs) { bs = s; best = p; } }
  if (best) { const f = best.club ? clubPrice(best) : 0; const r = best.club ? bid(best, f, 0) : { ok: true }; const d = demands(best); if (r.ok && termScore(best, d) >= 0.99) completeSigning(best, f, 0, d); } void lv; void delegateRenewals;
}
