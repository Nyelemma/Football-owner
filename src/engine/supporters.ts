import { S, avg, clamp, me, my, mySquad, myTier } from './ctx';
import { PROGRAMMES, TIERS } from './data';
import { programmeCost, spend, styleLvl } from './finance';
import { baseDemand, comfort, mod, priceEffect, refPrice } from './matchday';
import { posOf } from './competitions';

export function affordability(): number { const r = my().tickets.match / refPrice(); const s = my().st.price / (refPrice() * 17); return clamp(100 - (r - 0.55) * 62 - (s - 0.7) * 18, 0, 100); }
export function expectedPos(): number { const d = S.divs[me().div]; const reps = d.rows.map((r) => S.clubs[r.id]).sort((a, b) => b.rep - a.rep); return reps.findIndex((c) => c.id === S.me) + 1; }
/** What each supporter group is reacting to, shown on the supporters page. */
export function moodFactors(): { label: string; v: number; who: string }[] {
  const m = my(); const aff = affordability(); const pos = posOf(me()); const exp = expectedPos(); const played = S.divs[me().div]?.done ?? 0; const u21 = mySquad().filter((p) => p.age <= 21 && p.st.ap > 5).length; const idF = m.identity === 'community' ? 2 : 1;
  const f = [
    { label: 'Ticket prices', v: (aff - 55) * 0.22 * (aff < 45 ? idF : 1), who: 'Families, core support' },
    { label: 'League position against expectations', v: played > 6 ? clamp((exp - pos) * 1.4, -16, 16) : 0, who: 'Everyone' },
    { label: 'Ground condition', v: (m.stadium.cond - 62) * 0.12, who: 'Families' },
    { label: 'Facilities', v: (comfort() - (6 - myTier()) * 0.62 - 0.9) * 3 + mod('bars') * 0.8, who: 'Casual supporters' },
    { label: 'Community work', v: (m.sup.comm - 30) * 0.12 * idF, who: 'Families' },
    { label: 'Manager', v: m.noMgr ? -7 : (me().mgr.rep - me().rep) * 0.14, who: 'Core support' },
  ];
  if (m.identity === 'youth') f.push({ label: 'Young players in the team', v: (u21 - 2) * 2.2, who: 'Core support' }); if (m.identity === 'spender') { const net = (m.fin.cur.out.transfersOut ?? 0) - (m.fin.cur.in.transfersIn ?? 0); f.push({ label: 'Transfer ambition', v: clamp((net / Math.max(1, TIERS[myTier()].cash)) * 14 - (me().bal > TIERS[myTier()].cash * 2 ? 5 : 1), -8, 9), who: 'Core support' }); }
  if (m.stadium.naming) f.push({ label: 'Stadium naming deal', v: -3, who: 'Core support' }); if (m.crisis > 0) f.push({ label: 'Money worries', v: -m.crisis * 1.5, who: 'Everyone' }); const gamble = m.sponsors.some((s) => s.slot === 'shirt' && (s.sector === 'Betting' || s.sector === 'Crypto')); if (gamble) f.push({ label: 'Shirt sponsor', v: -3, who: 'Families' }); return f;
}
export function tickSupporters(): void {
  const m = my(), s = m.sup, c = me(); s.afford = Math.round(affordability()); const F = moodFactors(); const val = (l: string) => F.find((f) => f.label === l)?.v ?? 0; const base = 60; const all = val('League position against expectations') + val('Money worries');
  const tgt = { core: base + all + val('Ticket prices') * 0.8 + val('Manager') + val('Young players in the team') + val('Transfer ambition') + val('Stadium naming deal'), family: base + all * 0.5 + val('Ticket prices') * 1.2 + val('Ground condition') + val('Community work') + val('Shirt sponsor'), casual: base + all * 1.15 + val('Facilities') + val('Ground condition') * 0.5 };
  const rec = styleLvl('community') >= 2 ? 0.09 : 0.06; for (const g of ['core', 'family', 'casual'] as const) { let p = 0; for (const id of m.programmes) p += g === 'family' ? PROGRAMMES[id].fam : g === 'core' ? PROGRAMMES[id].happy : 0; s.groups[g] = clamp(s.groups[g] + (tgt[g] + p * 1.6 - s.groups[g]) * (tgt[g] > s.groups[g] ? rec : 0.06), 2, 99); }
  s.happy = +(s.groups.core * 0.5 + s.groups.family * 0.28 + s.groups.casual * 0.22).toFixed(1); let ct = 8; for (const id of m.programmes) { spend('community', programmeCost(id)); ct += PROGRAMMES[id].comm * 4.2; } s.comm = clamp(s.comm + (Math.min(100, ct * (styleLvl('community') >= 3 ? 1.1 : 1)) - s.comm) * 0.05, 0, 100); S.owner.style.community = clamp(S.owner.style.community + m.programmes.length * 0.035 + (s.afford > 70 ? 0.06 : s.afford < 35 ? -0.12 : 0), 0, 100);
  s.loyal = clamp(s.loyal + (s.happy - 52) * 0.012 + s.comm * 0.002 - (s.happy < 30 ? 0.3 : 0), 10, 99); s.atm = clamp(s.atm + (s.groups.core * 0.72 + (m.programmes.includes('safestand') ? 14 : 0) + mod('corners') * 5 + 10 - s.atm) * 0.12, 5, 100);
  const t = TIERS[myTier()]; const tgtF = t.gate * 2.5 * Math.exp((c.rep - t.repBase) * 0.045) * clamp(Math.pow(s.happy / 58, 0.8), 0.45, 1.5); const g = tgtF > c.fans ? 0.0085 * (1 + (m.comm.branding ?? 0) * 0.08 + (m.programmes.includes('schools') ? 0.1 : 0) + (m.programmes.includes('kidsfree') ? 0.12 : 0)) : 0.0028; c.fans = Math.max(150, Math.round(c.fans + (tgtF - c.fans) * g)); if (s.happy >= 90) S.owner.ach.fans90 ??= `${S.s}`;
}
export function setTicket(kind: 'match' | 'season' | 'hosp', v: number): void { const m = my(); const t = refPrice(); if (kind === 'match') { const old = m.tickets.match; m.tickets.match = Math.round(clamp(v, 1, t * 4)); if (m.tickets.match > old * 1.12) { m.sup.groups.core = clamp(m.sup.groups.core - 3, 0, 100); m.sup.groups.family = clamp(m.sup.groups.family - 4, 0, 100); } } else if (kind === 'season') { m.tickets.season = m.st.price = Math.round(clamp(v, 10, t * 80)); } else m.tickets.hosp = Math.round(clamp(v, 5, t * 20)); }
/** Season-ticket demand at a given price: supporters compare it with paying every week. */
export function seasonDemand(price = my().tickets.season): number { const games = S.divs[me().div] ? Math.round((S.divs[me().div].rows.length - 1)) : 23; const per = price / games; const deal = clamp(1.5 - per / Math.max(1, my().tickets.match), 0, 1); const s = my().sup; return Math.round(Math.min(me().cap * 0.82, (baseDemand() / Math.max(0.2, priceEffect(my().tickets.match))) * priceEffect(per * 1.12) * clamp(0.18 + deal * 0.62 + (s.loyal - 50) * 0.003, 0.05, 0.85))); }
export function sellSeasonTickets(w: number): number { // sold through July in four instalments
  const share = [0.45, 0.25, 0.18, 0.12][w - 1]; if (!share) return 0; if (w === 1) my().st.sold = 0; const n = Math.round(seasonDemand() * share); my().st.sold += n; return n * my().tickets.season * 0.83; }
export function toggleProgramme(id: string): void { const m = my(); m.programmes = m.programmes.includes(id) ? m.programmes.filter((x) => x !== id) : [...m.programmes, id]; }
export const gateAvg = () => Math.round(avg(my().attSeason));
