import type { MatchReport } from './types';
import { S, club, hash } from './ctx';
import { DIVS } from './data';

/**
 * Everything needed to replay a finished match minute by minute. The result is settled before the replay starts,
 * so watching, speeding up or skipping never changes it. Kept in memory only: it is not part of the save.
 */
interface Line { id: number; pts: number; gd: number; gf: number }
interface LiveRound { div: number; left: number; pre: Line[]; res: [number, number, number, number][] }
const ROUND = new Map<string, LiveRound>();
export function keepRound(id: string, r: LiveRound): void { ROUND.set(id, r); while (ROUND.size > 12) ROUND.delete(ROUND.keys().next().value!); }
export const roundOf = (r: MatchReport) => ROUND.get(r.id);

const minutes = (h: number, a: number, side: number, n: number) => Array.from({ length: n }, (_, k) => 2 + Math.floor(hash(h, a, side, k, S.s, 77) * 88));
export interface Flash { m: number; h: number; a: number; hg: number; ag: number }
/** Goals in the other matches of the round, in the order they go in. */
export function elsewhere(r: MatchReport): Flash[] {
  const out: Flash[] = []; for (const [h, a, hg, ag] of ROUND.get(r.id)?.res ?? []) { if (h === r.h && a === r.a) continue; const g = [...minutes(h, a, 0, hg).map((m) => ({ m, s: 0 })), ...minutes(h, a, 1, ag).map((m) => ({ m, s: 1 }))].sort((x, y) => x.m - y.m); let x = 0, y = 0; for (const e of g) { if (e.s) y++; else x++; out.push({ m: e.m, h, a, hg: x, ag: y }); } } return out.sort((x, y) => x.m - y.m);
}
/** The table as it stands at a given minute. */
export function tableAt(r: MatchReport, m: number, all = elsewhere(r)): (Line & { pos: number; move: number })[] {
  const L = ROUND.get(r.id); if (!L) return []; const order = (a: Line, b: Line) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.id - b.id; const before = [...L.pre].sort(order).map((x) => x.id); const t = new Map(L.pre.map((x) => [x.id, { ...x }]));
  for (const [h, a] of L.res) { let hg = 0, ag = 0; if (h === r.h && a === r.a) { for (const e of r.ev) if (e.t === 'goal' && e.m <= m) { if (e.side) ag++; else hg++; } } else for (const f of all) if (f.h === h && f.a === a && f.m <= m) { hg = f.hg; ag = f.ag; } const H = t.get(h)!, A = t.get(a)!; H.pts += hg > ag ? 3 : hg === ag ? 1 : 0; A.pts += ag > hg ? 3 : hg === ag ? 1 : 0; H.gd += hg - ag; A.gd += ag - hg; H.gf += hg; A.gf += ag; }
  return [...t.values()].sort(order).map((x, i) => ({ ...x, pos: i + 1, move: L.pre.some((y) => y.gf || y.pts > 0) ? before.indexOf(x.id) - i : 0 }));
}
/** Why a match is worth watching, or an empty string for an ordinary one. */
export function occasion(r: MatchReport): string {
  const opp = club(r.h === S.me ? r.a : r.h); if (/play-off/i.test(r.comp)) return `${r.comp}, ${(r.round ?? '').toLowerCase()}`; if (r.round && /(^|semi-)final/i.test(r.round)) return `${r.comp} ${r.round.toLowerCase()}`;
  const L = ROUND.get(r.id); const D = L && DIVS[L.div];
  if (L && D && L.left <= 2) {
    const rows = [...L.pre].sort((a, b) => b.pts - a.pts || b.gd - a.gd); const at = rows.findIndex((x) => x.id === S.me), mine = rows[at].pts, reach = 3 * (L.left + 1); const live = (line: number) => line > 0 && line < rows.length && (at < line ? mine - rows[line].pts <= reach : rows[line - 1].pts - mine <= reach); const up = D.tier === 0 ? 4 : D.up;
    if (live(1)) return at === 0 ? 'The title is in your hands' : 'The title race'; if (live(up)) return D.tier === 0 ? 'A European place on the line' : 'Promotion on the line'; if (D.po && live(D.up + D.po)) return 'A play-off place on the line'; if (D.down && live(rows.length - D.down)) return 'The fight against relegation';
  }
  if (opp && (opp.rival === S.me || club(S.me).rival === opp.id)) return 'Derby day'; if (/FA Cup/.test(r.comp) && opp && !opp.ab && opp.div === 0 && club(S.me).div > 1) return 'A Premier League side in the cup'; return '';
}
/** Penalty kicks that add up to the shoot-out score. */
export function kicks(r: MatchReport): [boolean[], boolean[]] {
  const p = r.pens ?? [0, 0]; const side = (n: number, lose: boolean, s: number) => { const a = Array.from({ length: 5 }, () => false); const order = [0, 1, 2, 3, 4].filter((i) => !(lose && i === 4)).map((i) => ({ i, v: hash(r.h, r.a, s, i, r.w) })).sort((x, y) => x.v - y.v); order.slice(0, n).forEach((x) => { a[x.i] = true; }); return a; };
  return [side(p[0], p[0] < p[1], 1), side(p[1], p[1] < p[0], 2)];
}
const T = {
  goal: ['{p} scores for {c}!', 'Goal! {p} finds the corner.', '{p} puts it away for {c}.', 'It’s in! {p} with the finish.', '{c} score, and it’s {p}.', '{p} makes no mistake.'],
  ast: [' {a} with the pass.', ' Set up by {a}.', ' Lovely work from {a}.', ''],
  save: ['{p} forces a good save.', '{p} is denied by the keeper.', 'The keeper gets down well to stop {p}.', '{p} hits it hard, but it is held.'],
  miss: ['{p} drags one wide.', '{p} heads over the bar.', 'So close! {p} clips the post.', '{p} blazes over from the edge of the box.'],
};
export interface Moment { m: number; t: string; side: 0 | 1 | -1; text: string; goal?: boolean }
/** Goals, cards and near misses in order. Everything comes from the match report. */
export function story(r: MatchReport): Moment[] {
  const out: Moment[] = []; const name = (s: number) => (s ? r.an : r.hn); const h = (...n: number[]) => hash(r.h, r.a, r.s, r.w, ...n); const say = (l: string[], k: number, p: string, c: string) => l[Math.floor(h(k, 5) * l.length)].replace('{p}', p).replace('{c}', c);
  r.ev.forEach((e, i) => { const c = name(e.side), p = e.p ?? 'An unnamed player'; if (e.t === 'goal') out.push({ m: e.m, t: 'goal', side: e.side, goal: true, text: say(T.goal, i, p, c) + (e.as ? T.ast[Math.floor(h(i, 9) * T.ast.length)].replace('{a}', e.as) : '') }); else if (e.t === 'red') out.push({ m: e.m, t: 'red', side: e.side, text: `Red card! ${p} is sent off and ${c} are down to ten.` }); else if (e.t === 'yellow') out.push({ m: e.m, t: 'yellow', side: e.side, text: `${p} is booked.` }); else out.push({ m: e.m, t: 'info', side: e.side, text: `${p} ${e.txt ?? ''}`.trim() }); });
  for (const s of [0, 1] as const) { const fw = r.lu[s].filter((x) => ['ST', 'RW', 'LW', 'AM', 'CM'].includes(x.pos)); if (!fw.length) continue; const saves = Math.min(4, r.stats.sot[s] - (s ? r.ag : r.hg)), wide = Math.min(3, r.stats.shots[s] - r.stats.sot[s]); for (let k = 0; k < saves + wide; k++) { const p = fw[Math.floor(h(s, k, 21) * fw.length)].n; out.push({ m: 3 + Math.floor(h(s, k, 31) * 86), t: k < saves ? 'save' : 'miss', side: s, text: say(k < saves ? T.save : T.miss, s * 50 + k, p, name(s)) }); } }
  return out.sort((a, b) => a.m - b.m || Number(!!a.goal) - Number(!!b.goal));
}
