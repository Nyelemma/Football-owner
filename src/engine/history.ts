import type { Archive, Player } from './types';
import { S, avg, clubName, me, money, my, mySquad, sum } from './ctx';
import { DIVS } from './data';
import { outcomeText, posOf, sortRows } from './competitions';
import { totalDebt, psrResult } from './finance';
import { news } from './news';
import { CUPS } from './competitions';
import { form } from './ambition';

/** Records are checked after every match week. */
export function checkRecords(): void {
  const m = my(), r = m.records; for (const x of S.myResults) if (x.s === S.s && x.w === S.w) { const d = x.gf - x.ga; const rp = S.reports.find((q) => q.id === x.rep); const t = `${x.gf}–${x.ga} ${x.home ? 'v' : 'at'} ${x.oppName}`; if (d > 0 && d > (r.bigWin?.val ?? 0)) r.bigWin = { val: d, txt: t, s: S.s }; if (d < 0 && -d > (r.worst?.val ?? 0)) r.worst = { val: -d, txt: t, s: S.s }; if (x.home && rp && rp.att > (r.att?.val ?? 0)) r.att = { val: rp.att, txt: `v ${x.oppName}, ${x.comp}`, s: S.s }; }
  const run = form(); if (run.unbeaten > (r.unbeaten?.val ?? 1)) r.unbeaten = { val: run.unbeaten, txt: 'Matches without defeat', s: S.s }; if (run.wins > (r.wins?.val ?? 1)) r.wins = { val: run.wins, txt: 'Wins in a row', s: S.s };
  if (me().bal > (r.cash?.val ?? 0)) r.cash = { val: Math.round(me().bal), txt: `Highest bank balance`, s: S.s };
}
export const honourScore = (p: { ap: number; g: number; as: number }, pos: string) => p.ap + p.g * (pos === 'ST' ? 1.2 : 1.7) + p.as * 0.9;
export const LEGEND_LINE = 260;
export function legendCheck(): void {
  const m = my(); const have = new Set(m.legends.map((l) => l.pid)); const trophies = m.trophies.length; const all: [number, { n: string; pos: string; ap: number; g: number; as: number; from: number; to: number }][] = [...Object.entries(m.exPlayers).map(([k, v]) => [+k, v] as any), ...mySquad().filter((p) => !p.loan).map((p) => [p.id, { n: p.name, pos: p.pos, ap: p.here.ap, g: p.here.g, as: p.here.as, from: p.here.since, to: S.s }] as any)];
  for (const [id, p] of all) { if (have.has(id)) continue; const won = m.trophies.filter((t) => t.s >= p.from && t.s <= p.to).length; const sc = honourScore(p, p.pos) + won * 18 + (S.players[id]?.grad === S.me ? 25 : 0); if (sc >= LEGEND_LINE) { const why = p.g >= 90 ? `${p.g} goals` : won >= 3 ? `${won} trophies` : p.ap >= 220 ? `${p.ap} appearances` : S.players[id]?.grad === S.me ? 'Academy graduate and mainstay' : `${p.ap} appearances and ${p.g} goals`; m.legends.push({ name: p.n, pos: p.pos, ap: p.ap, g: p.g, as: p.as, from: p.from, to: p.to, why, pid: id }); news({ cat: 'club', mine: true, big: true, title: `${p.n} named a ${me().name} legend`, body: `He joins the club’s hall of fame: ${p.ap} appearances, ${p.g} goals and ${p.as} assists.` }); } }
  for (const l of m.legends) { const p = S.players[l.pid]; if (p && p.club === S.me) Object.assign(l, { ap: p.here.ap, g: p.here.g, as: p.here.as, to: S.s }); } void trophies;
}
export function allTime(): { id: number; n: string; pos: string; ap: number; g: number; as: number; from: number; to: number; now: boolean }[] { const m = my(); const cur = mySquad().filter((p) => !p.youth && p.here.ap).map((p) => ({ id: p.id, n: p.name, pos: p.pos as string, ap: p.here.ap, g: p.here.g, as: p.here.as, from: p.here.since, to: S.s, now: true })); return [...cur, ...Object.entries(m.exPlayers).filter(([k]) => S.players[+k]?.club !== S.me).map(([k, v]) => ({ id: +k, ...v, now: false }))]; }
export function cupReached(): { name: string; reached: string }[] { return S.cups.filter((c) => CUPS[c.id]).map((c) => { const played = c.rounds.filter((r) => r?.ties.some((t) => t.h === S.me || t.a === S.me)); const l = played[played.length - 1]; return { name: c.name, reached: c.winner === S.me ? 'Winners' : l ? l.name : '' }; }).filter((x) => x.reached); }
export function archiveSeason(to: number | undefined): Archive {
  const m = my(), c = me(), d = S.divs[c.div], rows = sortRows(d.rows), pos = posOf(c); const names: Record<number, string> = {}; rows.forEach((r) => { names[r.id] = clubName(r.id); }); const sq = mySquad().filter((p) => !p.youth); const played = sq.filter((p) => p.st.ap >= 10); const top = [...sq].sort((a, b) => b.st.g - a.st.g)[0]; const best = [...played].sort((a, b) => b.st.rs / b.st.ap - a.st.rs / a.st.ap)[0]; m.fin.cur.debt = totalDebt(); m.fin.cur.psr = psrResult(m.fin.cur);
  const champs = [...S.divs.map((x) => ({ comp: x.name, winner: clubName(sortRows(x.rows)[0].id) })), ...S.winners.filter((w) => w.s === S.s && !S.divs.some((d) => d.name === w.comp)).map((w) => ({ comp: w.comp, winner: w.name }))];
  const a: Archive = { s: S.s, year: S.year0 + S.s - 1, club: c.name, div: c.div, divName: d.name, pos, outcome: outcomeText(c.div, pos, to), table: rows, names, squad: sq.filter((p) => p.st.ap).map((p) => snap(p)).sort((x, y) => y.ap - x.ap), transfers: m.transfers.filter((t) => t.s === S.s), fin: JSON.parse(JSON.stringify(m.fin.cur)), events: [...new Set(m.seasonEvents)].slice(0, 30), champs, att: Math.round(avg(m.attSeason)), manager: c.mgr.name, cups: cupReached(), scorer: top?.st.g ? `${top.name} (${top.st.g})` : undefined, poty: best?.name };
  m.archive.unshift(a); const pts = rows.find((r) => r.id === S.me)!.pts; if (pts > (m.records.points?.val ?? 0)) m.records.points = { val: pts, txt: `${d.name}`, s: S.s }; const tot = sum(Object.values(m.fin.cur.in).map((v) => v ?? 0)); void tot; const rev = a.fin; const turn = Object.entries(rev.in).filter(([k]) => !['invest', 'loanIn'].includes(k)).reduce((x, [, v]) => x + (v ?? 0), 0); if (turn > (m.records.turnover?.val ?? 0)) m.records.turnover = { val: Math.round(turn), txt: 'Record season income', s: S.s }; return a;
}
const snap = (p: Player) => ({ pid: p.id, n: p.name, pos: p.pos, age: p.age, ca: Math.round(p.ca), ap: p.st.ap, g: p.st.g, as: p.st.as, r: p.st.ap ? +(p.st.rs / p.st.ap).toFixed(2) : 0 }); export const divName = (i: number) => DIVS[i]?.name ?? ''; export const moneyTxt = money;
