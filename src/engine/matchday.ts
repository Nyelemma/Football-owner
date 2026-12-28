import type { Club } from './types';
import type { Result } from './match';
import { S, chance, clamp, club, me, my, myTier, rf, sum, tierOf } from './ctx';
import { MODS, TIERS } from './data';
import { earn, styleLvl } from './finance';
import { news } from './news';

export interface Crowd { att: number; cap: number; atmos: number; boost: number; opp: Club; away?: boolean; mine: boolean; midweek: boolean }
interface CO { midweek?: boolean; cup?: boolean; derby?: boolean; neutral?: boolean; final?: boolean }

export const mod = (k: string) => my().stadium.mods[k] ?? 0;
/** What people in this division expect to pay. */
export const refPrice = () => TIERS[myTier()].price * (1 + clamp((my().stadium ? comfort() : 0) * 0.02, 0, 0.12));
export const comfort = () => { const st = Object.values(my().stadium.stands); return sum(st.map((s) => s.lvl)) / 4; };
export function priceEffect(price: number): number { const r = price / refPrice(); return clamp(1.42 - 0.42 * Math.pow(r, 1.75), 0.12, 1.3); }
/** People who would come to an ordinary league match if there were room. */
export function baseDemand(): number {
  const s = my().sup, c = me(); const f = c.form.slice(-5); const form = f.length ? (f.filter((x) => x === 'W').length * 3 + f.filter((x) => x === 'D').length) / (f.length * 3) : 0.45;
  return c.fans * 0.36 * (0.55 + s.happy * 0.0072) * (0.88 + s.loyal * 0.0024) * (0.88 + form * 0.27) * priceEffect(my().tickets.match) * (1 + mod('parking') * 0.02) * (1 + s.comm * 0.0008) * (styleLvl('community') >= 1 ? 1.05 : 1) * (styleLvl('community') >= 3 ? 1.03 : 1);
}
export function homeCrowd(h: Club, a: Club, o: CO): Crowd {
  if (o.neutral) { const cap = o.final ? 86_000 : 42_000; const att = Math.round(Math.min(cap, (h.fans + a.fans) * (o.final ? 0.75 : 0.5) + 2_000)); return { att, cap, atmos: 60, boost: 0, opp: a, mine: false, midweek: true }; }
  const mine = h.id === S.me; const oppPull = clamp(1 + (a.rep - h.rep) * 0.011, 0.82, 1.7) * (o.derby ? 1.3 : 1); const mid = o.midweek ? 0.9 + (mine ? mod('lights') * 0.012 : 0.03) : 1; const cupF = o.cup ? (a.rep > h.rep + 12 ? 1.35 : 0.68) : 1;
  let d: number; if (mine) { d = baseDemand() * oppPull * mid * cupF * rf(0.94, 1.06); if (!o.cup) d = Math.max(d, my().st.sold * 0.86); }
  else { const f = h.form.slice(-5).filter((x) => x === 'W').length; d = h.fans * 0.36 * (0.9 + f * 0.05) * oppPull * mid * cupF * rf(0.92, 1.08); }
  const away = Math.min(h.cap * 0.12, a.ab ? 1500 : a.fans * 0.05 * (o.derby ? 2 : 1)); const att = Math.round(clamp(d + away, 40, h.cap)); const fill = att / h.cap;
  const atmos = mine ? clamp(my().sup.atm * 0.6 + fill * 40 + (o.derby ? 10 : 0), 5, 100) : clamp(35 + fill * 35 + (o.derby ? 10 : 0), 5, 100);
  return { att, cap: h.cap, atmos, boost: mine ? mod('dressing') * 0.18 + mod('pitch') * 0.08 : 0.2, opp: a, mine, midweek: !!o.midweek };
}
/** Match revenue. `share` is the club's cut (cup gates are pooled). */
export function matchIncome(c: Crowd, share: number): number {
  const m = my(); const isLeague = share === 1; const reg = 1 - (m.programmes.includes('kidsfree') ? 0.04 : 0);
  if (c.away) { const t = Math.round(c.att * TIERS[Math.min(6, tierOf(c.opp) + 1)].price * 0.5 * share); earn('tickets', t); return t; }
  const st = isLeague ? Math.min(m.st.sold, c.att) : 0; const payers = c.att - st; const tick = payers * m.tickets.match * 0.82 * reg * share; // concessions
  const spendPer = TIERS[myTier()].price * 0.12 * (1 + mod('bars') * 0.16); const food = (c.att * spendPer * (0.95 + m.sup.happy * 0.001) + mod('parking') * Math.min(c.att * 0.12, 180 * mod('parking') ** 2) * 1.4) * share;
  const places = [0, 30, 110, 380, 1200, 3500][mod('hosp')]; const demandH = places ? clamp((m.sup.groups.casual / 60) * Math.pow(refHosp() / Math.max(10, m.tickets.hosp), 1.3) * (0.7 + c.opp.rep / 160) * (0.6 + me().rep / 110), 0, 1) : 0; const used = Math.round(Math.min(places * demandH, c.att * 0.09)); const hosp = used * m.tickets.hosp * 0.62 * (1 + (m.comm.hospitality ?? 0) * 0.08) * share;
  earn('tickets', tick); earn('matchday', food); earn('hospitality', hosp); return Math.round(tick + food + hosp);
}
export const refHosp = () => TIERS[myTier()].price * 3.6;
export function neutralIncome(att: number, final: boolean): number { const n = Math.round(att * TIERS[myTier()].price * (final ? 0.3 : 0.32)); earn('tickets', n); return n; }

type After = (h: number, a: number, r: Result, comp: string, round: string | undefined, inc: number, derby: boolean, league: boolean, won?: boolean, gap?: number) => void;
export const afterMyMatch: After = (h, a, r, comp, round, inc, derby, league, won, gap = 0) => {
  const m = my(); const home = h === S.me; const gf = home ? r.hg : r.ag, ga = home ? r.ag : r.hg; const opp = club(home ? a : h); const W = won ?? gf > ga, L = won === undefined ? gf < ga : !won; const rep = r.report!; rep.income = inc;
  S.reports.unshift(rep); if (S.reports.length > 64) S.reports.length = 64;
  S.myResults.push({ s: S.s, w: S.w, comp, opp: opp.id, oppName: opp.name, home, gf, ga, pens: r.pens ? (won ? 'won on penalties' : 'lost on penalties') : undefined, rep: rep.id }); if (S.myResults.length > 130) S.myResults.shift();
  if (home) { m.lastAtt = rep.att; if (league) m.attSeason.push(rep.att); if (rep.att >= rep.cap * 0.995 && league) S.owner.ach.sellout ??= `${S.s}`; }
  // reaction depends on what people expected
  const diff = clamp((opp.rep - me().rep) / 10, -2, 2.4); const under = m.identity === 'underdog' ? 1.25 : 1;
  let d = W ? 1.5 + diff * 0.6 * under : L ? -1.7 + diff * 0.55 * under : 0.1 + diff * 0.45; if (derby) d *= 1.9; if (gf - ga >= 4) d += 1; if (ga - gf >= 4) d -= 1.6; if (!league) d *= gap > 0 && W ? 1.6 : 0.6;
  m.sup.groups.core = clamp(m.sup.groups.core + d, 0, 100); m.sup.groups.casual = clamp(m.sup.groups.casual + d * 1.15, 0, 100); m.sup.groups.family = clamp(m.sup.groups.family + d * 0.55, 0, 100);
  if (league) m.streak = L ? 0 : m.streak + 1; if (m.streak >= 15) S.owner.ach.unbeaten ??= `${S.s}`; if (W) S.owner.ach.firstwin ??= `${S.s}`; if (gap >= 2 && W) S.owner.ach.giant ??= `${S.s}`;
  const squad = me().squad; for (const id of squad) { const p = S.players[id]; if (p) p.mor = clamp(p.mor + (W ? 1.2 : L ? -1.4 : 0) * (p.per === 'temperamental' ? 1.7 : 1), 5, 100); }
  for (const e of rep.ev) if (e.t === 'injury') void e;
  const s = home ? `${gf}–${ga}` : `${gf}–${ga}`; const sc = rep.ev.filter((e) => e.t === 'goal' && e.side === (home ? 0 : 1)).map((e) => e.p!.split(' ').slice(1).join(' ')); const names = [...new Set(sc)];
  if (derby || Math.abs(gf - ga) >= 4 || (!league && (gap > 0 || round === 'Final')) || chance(0.3)) {
    const t = derby ? (W ? `Derby joy: ${me().name} beat ${opp.name} ${s}` : L ? `Derby defeat to ${opp.name}` : `Honours even in the derby`) : gf - ga >= 4 ? `${me().name} run riot against ${opp.name}` : ga - gf >= 4 ? `Heavy defeat: ${opp.name} put ${ga} past ${me().name}` : gap > 0 && W ? `Giant-killers! ${me().name} stun ${opp.name}` : W ? `${me().name} see off ${opp.name}` : L ? `${opp.name} too good for ${me().name}` : `Points shared with ${opp.name}`;
    news({ cat: 'result', mine: true, title: t, body: `${comp}${round ? `, ${round.toLowerCase()}` : ''}. Final score ${s}${r.pens ? ' and penalties' : ''} ${home ? 'at home' : 'away'}.${names.length ? ` Scored by ${names.join(', ')}.` : ''} Attendance ${rep.att.toLocaleString('en-GB')}.`, clubs: [opp.id], big: gap >= 2 && W });
  }
};
void MODS;
