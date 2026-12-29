import { keepRound } from './live';
import type { Club, Cup, CupRound, CupTie, Division, Row } from './types';
import { S, abs, chance, clamp, club, me, money, my, ord, rf, shuffle, tierOf } from './ctx';
import { DIVS, FIRST_LEAGUE_WEEK, PLAYOFF_F, PLAYOFF_SF, TIERS } from './data';
import { row } from './clubs';
import { play, Result } from './match';
import { news } from './news';
import { earn } from './finance';
import { homeCrowd, afterMyMatch, matchIncome, neutralIncome } from './matchday';

// ---------- league fixtures ----------
/** Double round robin with alternating venues. */
export function makeRounds(ids: number[]): [number, number][][] {
  const n = ids.length, m = n - 1; const first: [number, number][][] = [];
  for (let r = 0; r < m; r++) {
    const g: [number, number][] = [];
    for (let i = 0; i < n / 2; i++) { const a = (r + i) % m, b = i === 0 ? m : (m - i + r) % m; const home = i === 0 ? r % 2 === 0 : i % 2 === 0; g.push(home ? [ids[a], ids[b]] : [ids[b], ids[a]]); }
    first.push(g);
  }
  return [...first, ...first.map((g) => g.map(([a, b]) => [b, a] as [number, number]))];
}
/** which round of the league is played in the midweek and weekend slot of each season week */
const MID46 = [7, 10, 13, 18, 22, 28], MID42 = [7, 10], SKIP38 = [13, 34];
const slotCache: Record<number, { mid: number | null; wk: number | null }[]> = {};
export function slots(rounds: number): { mid: number | null; wk: number | null }[] {
  if (slotCache[rounds]) return slotCache[rounds]; const mids = rounds === 46 ? MID46 : rounds === 42 ? MID42 : []; const skip = rounds === 38 ? SKIP38 : [];
  const out: { mid: number | null; wk: number | null }[] = Array.from({ length: 52 }, () => ({ mid: null, wk: null })); let r = 0;
  for (let c = 0; c < 40; c++) { const w = c + FIRST_LEAGUE_WEEK; if (mids.includes(c) && r < rounds) out[w].mid = r++; if (!skip.includes(c) && r < rounds) out[w].wk = r++; }
  return (slotCache[rounds] = out);
}
export const sortRows = (rows: Row[]) => [...rows].sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf || S.clubs[a.id].name.localeCompare(S.clubs[b.id].name));
export const posOf = (c: Club): number => { const d = S.divs[c.div]; return d ? sortRows(d.rows).findIndex((r) => r.id === c.id) + 1 : 0; };
export const rowOf = (c: Club): Row | undefined => S.divs[c.div]?.rows.find((r) => r.id === c.id);
export function startLeagues(): void {
  for (const d of S.divs) { const ids = shuffle(d.rows.map((r) => r.id)); d.rows = ids.map(row); d.rounds = makeRounds(ids); d.done = 0; }
}
function applyResult(d: Division, h: number, a: number, hg: number, ag: number): void {
  const H = d.rows.find((r) => r.id === h)!, A = d.rows.find((r) => r.id === a)!; H.p++; A.p++; H.gf += hg; H.ga += ag; A.gf += ag; A.ga += hg;
  if (hg > ag) { H.w++; A.l++; H.pts += 3; } else if (hg < ag) { A.w++; H.l++; A.pts += 3; } else { H.d++; A.d++; H.pts++; A.pts++; } pushForm(club(h), hg - ag); pushForm(club(a), ag - hg);
  for (const [c, x] of [[club(h), hg - ag], [club(a), ag - hg]] as [Club, number][]) if (x > 0) c.mgr.w++; else if (x < 0) c.mgr.l++; else c.mgr.d++;
}
const pushForm = (c: Club, d: number) => { c.form.push(d > 0 ? 'W' : d < 0 ? 'L' : 'D'); if (c.form.length > 6) c.form.shift(); };
export function playRound(d: Division, idx: number, midweek: boolean): void {
  if (idx < d.done || idx >= d.rounds.length) return;
  const ours = d.id === S.clubs[S.me]?.div, pre = ours ? d.rows.map((r) => ({ id: r.id, pts: r.pts, gd: r.gf - r.ga, gf: r.gf })) : []; const res: [number, number, number, number][] = []; let rid = '';
  for (const [h, a] of d.rounds[idx]) {
    const mine = h === S.me || a === S.me; const H = club(h), A = club(a); const derby = H.rival === a || A.rival === h;
    const crowd = homeCrowd(H, A, { midweek, derby }); const r = play(h, a, { comp: d.name, att: crowd.att, cap: H.cap, atmos: crowd.atmos, full: mine, league: true, derby, homeBoost: crowd.boost });
    applyResult(d, h, a, r.hg, r.ag); if (ours) res.push([h, a, r.hg, r.ag]); if (mine) { rid = r.report?.id ?? ''; const inc = h === S.me ? matchIncome(crowd, 1) : 0; afterMyMatch(h, a, r, d.name, undefined, inc, derby, true); }
  }
  d.done = idx + 1; if (rid) keepRound(rid, { div: d.id, left: d.rounds.length - idx - 1, pre, res });
}

// ---------- cups ----------
interface RoundDef { name: string; c: number; enter: number[]; out: number; prize: number; neutral?: boolean }
export const CUPS: Record<string, { name: string; short: string; rounds: RoundDef[]; win: number; rep: number }> = {
  fa: { name: 'FA Cup', short: 'FAC', win: 2_000_000, rep: 9, rounds: [
    { name: 'Preliminary round', c: 1, enter: [6], out: 32, prize: 1_500 }, { name: 'Third qualifying round', c: 3, enter: [5], out: 40, prize: 3_500 }, { name: 'Fourth qualifying round', c: 6, enter: [4], out: 32, prize: 7_000 },
    { name: 'First round', c: 11, enter: [2, 3], out: 40, prize: 42_000 }, { name: 'Second round', c: 15, enter: [], out: 20, prize: 72_000 }, { name: 'Third round', c: 20, enter: [0, 1], out: 32, prize: 115_000 },
    { name: 'Fourth round', c: 23, enter: [], out: 16, prize: 180_000 }, { name: 'Fifth round', c: 27, enter: [], out: 8, prize: 260_000 }, { name: 'Quarter-final', c: 31, enter: [], out: 4, prize: 500_000 },
    { name: 'Semi-final', c: 35, enter: [], out: 2, prize: 1_000_000, neutral: true }, { name: 'Final', c: 39, enter: [], out: 1, prize: 0, neutral: true }] },
  lc: { name: 'League Cup', short: 'LC', win: 400_000, rep: 6, rounds: [
    { name: 'First round', c: 2, enter: [1, 2, 3], out: 36, prize: 10_000 }, { name: 'Second round', c: 5, enter: [0], out: 32, prize: 16_000 }, { name: 'Third round', c: 8, enter: [], out: 16, prize: 28_000 },
    { name: 'Fourth round', c: 12, enter: [], out: 8, prize: 50_000 }, { name: 'Quarter-final', c: 17, enter: [], out: 4, prize: 90_000 }, { name: 'Semi-final', c: 25, enter: [], out: 2, prize: 160_000 }, { name: 'Final', c: 29, enter: [], out: 1, prize: 0, neutral: true }] },
  et: { name: 'EFL Trophy', short: 'ET', win: 120_000, rep: 2, rounds: [
    { name: 'First round', c: 4, enter: [2, 3], out: 32, prize: 10_000 }, { name: 'Second round', c: 9, enter: [], out: 16, prize: 14_000 }, { name: 'Third round', c: 14, enter: [], out: 8, prize: 20_000 },
    { name: 'Quarter-final', c: 19, enter: [], out: 4, prize: 30_000 }, { name: 'Semi-final', c: 26, enter: [], out: 2, prize: 50_000 }, { name: 'Final', c: 33, enter: [], out: 1, prize: 0, neutral: true }] },
  ft: { name: 'FA Trophy', short: 'FT', win: 60_000, rep: 3, rounds: [
    { name: 'First round', c: 5, enter: [4, 5, 6], out: 64, prize: 2_000 }, { name: 'Second round', c: 9, enter: [], out: 32, prize: 3_000 }, { name: 'Third round', c: 14, enter: [], out: 16, prize: 4_500 },
    { name: 'Fourth round', c: 19, enter: [], out: 8, prize: 7_000 }, { name: 'Quarter-final', c: 25, enter: [], out: 4, prize: 12_000 }, { name: 'Semi-final', c: 30, enter: [], out: 2, prize: 20_000 }, { name: 'Final', c: 36, enter: [], out: 1, prize: 0, neutral: true }] },
  cc: { name: 'European Champions Cup', short: 'ECC', win: 18_000_000, rep: 10, rounds: [
    { name: 'Round of 32', c: 3, enter: [], out: 16, prize: 9_000_000 }, { name: 'Round of 16', c: 10, enter: [], out: 8, prize: 10_000_000 }, { name: 'Quarter-final', c: 19, enter: [], out: 4, prize: 12_000_000 }, { name: 'Semi-final', c: 28, enter: [], out: 2, prize: 14_000_000 }, { name: 'Final', c: 37, enter: [], out: 1, prize: 0, neutral: true }] },
  es: { name: 'European Shield', short: 'ESH', win: 7_000_000, rep: 6, rounds: [
    { name: 'Round of 32', c: 3, enter: [], out: 16, prize: 2_500_000 }, { name: 'Round of 16', c: 10, enter: [], out: 8, prize: 3_000_000 }, { name: 'Quarter-final', c: 19, enter: [], out: 4, prize: 3_600_000 }, { name: 'Semi-final', c: 28, enter: [], out: 2, prize: 4_500_000 }, { name: 'Final', c: 37, enter: [], out: 1, prize: 0, neutral: true }] },
};
const EURO_ENTRY: Record<string, number> = { cc: 16_000_000, es: 4_500_000 };
export function startCups(): void {
  const euros = shuffle(Object.values(S.clubs).filter((c) => c.ab)); euros.forEach((c) => { c.ab = clamp(c.ab! + rf(-1.8, 1.8) + ((c.big ?? c.ab!) - c.ab!) * 0.18, 68, 92); }); const strong = [...euros].sort((a, b) => b.ab! - a.ab!);
  const cc = [...S.euro.champions, ...strong.slice(0, 32 - S.euro.champions.length).map((c) => c.id)], rest = strong.slice(32 - S.euro.champions.length); const need = 32 - S.euro.shield.length;
  const es = [...S.euro.shield, ...rest.slice(0, need).map((c) => c.id)];
  // not enough spare European sides for a second full draw: weaker sides from the first list fill the gaps
  for (const c of [...strong].reverse()) { if (es.length >= 32) break; if (!es.includes(c.id)) es.push(c.id); }
  S.cups = Object.entries(CUPS).map(([id, d]) => ({ id, name: d.name, rounds: [], alive: id === 'cc' ? cc : id === 'es' ? es : [] }));
  for (const [id, list] of [['cc', S.euro.champions], ['es', S.euro.shield]] as const) if (list.includes(S.me)) earn('prize', EURO_ENTRY[id]);
}
export const cupRoundIndexAt = (id: string, w: number) => CUPS[id].rounds.findIndex((r) => r.c + FIRST_LEAGUE_WEEK === w);
/** Draw the round one week before it is played, so the fixture is visible in advance. */
export function drawCups(w: number): void {
  for (const cup of S.cups) { const def = CUPS[cup.id]; if (!def) continue; const i = cupRoundIndexAt(cup.id, w); if (i < 0 || cup.rounds[i]) continue; const rd = def.rounds[i];
    const pool = [...cup.alive]; for (const d of S.divs) if (rd.enter.includes(d.tier)) for (const r of d.rows) pool.push(r.id); cup.alive = pool; shuffle(pool);
    const ties = Math.max(1, pool.length - rd.out); const byePool = [...pool].sort((a, b) => S.clubs[b].rep - S.clubs[a].rep + (a - b) * 1e-9).slice(0, pool.length - ties * 2); const inIt = pool.filter((x) => !byePool.includes(x)); const t: CupTie[] = [];
    for (let k = 0; k < ties; k++) t.push({ h: inIt[k * 2], a: inIt[k * 2 + 1] }); cup.rounds[i] = { name: rd.name, week: w, ties: t, byes: byePool };
    const mine = t.find((x) => x.h === S.me || x.a === S.me); if (mine) { const o = club(mine.h === S.me ? mine.a : mine.h); const gap = tierOf(me()) - tierOf(o); news({ cat: 'cup', mine: true, title: `${def.name} draw: ${mine.h === S.me ? `${o.name} at home` : `away to ${o.name}`}`, body: gap >= 2 && !o.ab ? `${me().name} have drawn ${o.name}, ${gap} levels above them. It is the kind of tie that pays for a season.` : `${rd.name} of the ${def.name}. The tie will be played next week.`, clubs: [o.id] }); }
  }
}
export function playCups(w: number): void {
  for (const cup of S.cups) { const def = CUPS[cup.id]; if (!def) continue; const i = cupRoundIndexAt(cup.id, w); if (i < 0) continue; if (!cup.rounds[i]) drawCups(w); const R = cup.rounds[i], rd = def.rounds[i]; const last = i === def.rounds.length - 1;
    for (const t of R.ties) if (t.w === undefined) playTie(cup, R, t, rd.prize, !!rd.neutral, last, def.rep);
    cup.alive = [...R.byes, ...R.ties.map((t) => t.w!)]; if (last) finishCup(cup, R.ties[0], def.win, def.rep);
  }
}
function playTie(cup: Cup, R: CupRound, t: CupTie, prize: number, neutral: boolean, last: boolean, rep: number): void {
  const H = club(t.h), A = club(t.a); const mine = t.h === S.me || t.a === S.me; const derby = H.rival === t.a || A.rival === t.h; const crowd = homeCrowd(H, A, { midweek: true, cup: true, derby, neutral, final: last });
  const r: Result = play(t.h, t.a, { comp: cup.name, round: R.name, neutral, ko: true, att: crowd.att, cap: crowd.cap, atmos: crowd.atmos, full: mine, derby, homeBoost: neutral ? 0 : crowd.boost });
  t.hg = r.hg; t.ag = r.ag; t.pens = r.pens; const hw = r.hg > r.ag || (r.hg === r.ag && r.pens![0] > r.pens![1]); t.w = hw ? t.h : t.a; const l = hw ? A : H, W = club(t.w); if (!W.ab) W.bal += t.w === S.me ? 0 : prize;
  const gap = W.ab || l.ab ? 0 : tierOf(W) - tierOf(l);
  if (mine) {
    let inc = 0; if (neutral) inc = neutralIncome(crowd.att, last); else if (t.h === S.me) inc = matchIncome(crowd, 0.62); else inc = matchIncome({ ...crowd, away: true }, 0.3);
    if (t.w === S.me && prize) { earn('prize', prize); } const o = t.h === S.me ? A : H; if (!o.ab && cup.id === 'fa' && tierOf(me()) - tierOf(o) >= 2 && chance(0.55)) { const tv = [0, 220_000, 180_000, 110_000, 80_000, 45_000, 30_000][tierOf(me())]; earn('tv', tv); news({ cat: 'cup', mine: true, title: `TV cameras chose ${me().name}`, body: `Broadcasters picked the tie with ${o.name}. The fee is worth ${money(tv)} to the club.` }); }
    afterMyMatch(t.h, t.a, r, cup.name, R.name, inc, derby, false, t.w === S.me, gap);
    if (t.w !== S.me) my().seasonEvents.push(`Out of the ${cup.name} in the ${R.name.toLowerCase()}`);
  } else if (gap >= 2 && !last) news({ cat: 'cup', title: `Shock: ${W.name} knock out ${l.name}`, body: `${W.name}, ${gap} levels lower, won ${hw ? `${r.hg}–${r.ag}` : `${r.ag}–${r.hg}`}${r.pens ? ' on penalties' : ''} in the ${cup.name} ${R.name.toLowerCase()}.`, clubs: [W.id, l.id], big: tierOf(l) < 2 });
  W.rep = clamp(W.rep + (gap > 0 ? gap * 0.25 : 0), 1, 98); void rep;
}
function finishCup(cup: Cup, t: CupTie, win: number, rep: number): void {
  const W = club(t.w!), L = club(t.w === t.h ? t.a : t.h); cup.winner = W.id; cup.runnerUp = L.id; S.winners.push({ s: S.s, comp: cup.name, club: W.id, name: W.name }); W.rep = clamp(W.rep + rep * 0.5, 1, 98); if (!W.ab) { W.honours.push({ s: S.s, t: cup.name }); if (W.id !== S.me) W.bal += win; }
  if (W.id === S.me) { earn('prize', win); my().trophies.push({ s: S.s, name: cup.name, id: cup.id }); S.owner.trophies++; my().sup.happy = clamp(my().sup.happy + rep * 2, 0, 100); W.fans = Math.round(W.fans * (1 + rep * 0.008)); }
  news({ cat: 'cup', title: `${W.name} win the ${cup.name}`, body: `${W.name} beat ${L.name} ${t.w === t.h ? `${t.hg}–${t.ag}` : `${t.ag}–${t.hg}`}${t.pens ? ' on penalties' : ''} in the final.`, clubs: [W.id, L.id], mine: W.id === S.me || L.id === S.me, big: true });
}

// ---------- play-offs ----------
export const poId = (d: number) => `po${d}`;
export function runPlayoffs(w: number): void {
  if (w === PLAYOFF_SF) for (const d of DIVS) { if (!d.po) continue; const r = sortRows(S.divs[d.id].rows).slice(d.up, d.up + 4).map((x) => x.id); const cup: Cup = { id: poId(d.id), name: `${d.short} play-offs`, alive: r, rounds: [{ name: 'Semi-final', week: w, byes: [], ties: [{ h: r[0], a: r[3] }, { h: r[1], a: r[2] }] }] }; S.cups.push(cup); for (const t of cup.rounds[0].ties) playTie(cup, cup.rounds[0], t, 0, false, false, 0); cup.alive = cup.rounds[0].ties.map((t) => t.w!); cup.rounds[1] = { name: 'Final', week: PLAYOFF_F, byes: [], ties: [{ h: cup.alive[0], a: cup.alive[1] }] }; }
  if (w === PLAYOFF_F) for (const d of DIVS) { const cup = S.cups.find((c) => c.id === poId(d.id)); if (!cup) continue; const t = cup.rounds[1].ties[0]; playTie(cup, cup.rounds[1], t, 0, true, true, 0); cup.winner = t.w; cup.runnerUp = t.w === t.h ? t.a : t.h; const W = club(t.w!); news({ cat: 'league', title: `${W.name} promoted through the play-offs`, body: `${W.name} beat ${club(cup.runnerUp!).name} in the ${S.divs[d.id].name} play-off final.`, clubs: [W.id], mine: W.id === S.me || cup.runnerUp === S.me, big: d.id < 5 || W.id === S.me }); }
}

/** Where every club will play next season. Depends only on final tables and play-off winners. */
export function computeMoves(): Record<number, number> {
  const mv: Record<number, number> = {}; const order = S.divs.map((d) => sortRows(d.rows).map((r) => r.id)); const ups: Record<number, number[]> = {}, downs: Record<number, number[]> = {};
  for (const d of DIVS) { ups[d.id] = order[d.id].slice(0, d.up); if (d.po) { const w = S.cups.find((c) => c.id === poId(d.id))?.winner ?? order[d.id][d.up]; ups[d.id].push(w); } downs[d.id] = d.down ? order[d.id].slice(-d.down) : []; }
  for (const d of [1, 2, 3, 4]) for (const c of ups[d]) mv[c] = d - 1; for (const d of [5, 6]) for (const c of ups[d]) mv[c] = 4; for (const c of ups[7]) mv[c] = 5; for (const c of ups[8]) mv[c] = 6;
  for (const d of [0, 1, 2, 3]) for (const c of downs[d]) mv[c] = d + 1; const nl = [...downs[4]].sort((a, b) => (S.clubs[a].region === 'N' ? 0 : 1) - (S.clubs[b].region === 'N' ? 0 : 1) || a - b); nl.forEach((c, i) => { mv[c] = i < 2 ? 5 : 6; });
  for (const c of downs[5]) mv[c] = 7; for (const c of downs[6]) mv[c] = 8; return mv;
}
/** The division a club will play in next: known once the last play-off final is over. */
export const nextDiv = (c: Club): number => (S.w > PLAYOFF_F ? computeMoves()[c.id] ?? c.div : c.div);
export function outcomeText(divId: number, pos: number, to?: number): string {
  const d = DIVS[divId]; const up = to !== undefined && DIVS[to].tier < d.tier, down = to !== undefined && DIVS[to].tier > d.tier; if (up) return pos === 1 ? 'Champions, promoted' : pos <= d.up ? 'Promoted' : 'Promoted through the play-offs'; if (down) return 'Relegated'; if (pos === 1) return 'Champions'; if (d.po && pos > d.up && pos <= d.up + 4) return 'Lost in the play-offs'; return `Finished ${ord(pos)}`;
}
export function nextFixtures(clubId: number, n: number): { w: number; comp: string; round?: string; opp: number; home: boolean; mid: boolean; neutral?: boolean }[] {
  const out: ReturnType<typeof nextFixtures> = []; const c = club(clubId); const d = S.divs[c.div]; if (!d?.rounds.length) return out; const sl = slots(d.rounds.length);
  for (let w = S.w; w <= 46 && out.length < n; w++) {
    for (const cup of S.cups) for (const R of cup.rounds) if (R && R.week === w) { const t = R.ties.find((x) => x.w === undefined && (x.h === clubId || x.a === clubId)); if (t) out.push({ w, comp: cup.name, round: R.name, opp: t.h === clubId ? t.a : t.h, home: t.h === clubId, mid: true, neutral: /final$/i.test(R.name) && !/quarter|semi/i.test(R.name) }); }
    for (const [k, mid] of [['mid', true], ['wk', false]] as const) { const i = sl[w]?.[k]; if (i == null || i < d.done) continue; const f = d.rounds[i].find((x) => x[0] === clubId || x[1] === clubId)!; out.push({ w, comp: d.name, opp: f[0] === clubId ? f[1] : f[0], home: f[0] === clubId, mid }); }
  } return out.slice(0, n);
}
export const seasonTv = (tier: number) => TIERS[tier].tv; export const absNow = abs;
