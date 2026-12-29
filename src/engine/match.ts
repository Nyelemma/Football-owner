import type { Club, LineupRow, MatchEvent, MatchReport, Player, Pos, XgPair } from './matchtypes';
import { S, chance, clamp, club, hash, pick, rf, ri, rnd, uid, weighted } from './ctx';
import { POS } from './data';
import { clubTotals, personName } from './players';
import { XI, pickXI, strength } from './clubs';

export interface Result { hg: number; ag: number; pens?: [number, number]; report?: MatchReport }
export interface MatchOpts { comp: string; round?: string; neutral?: boolean; ko?: boolean; att: number; cap: number; atmos?: number; full?: boolean; league?: boolean; homeBoost?: number; derby?: boolean }

function poisson(l: number): number { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; }
const SCORE_W: Record<Pos, number> = { GK: 0.003, CB: 0.45, RB: 0.35, LB: 0.35, DM: 0.6, CM: 1.1, AM: 2.1, RW: 2.3, LW: 2.3, ST: 4.2 };
const AST_W: Record<Pos, number> = { GK: 0.05, CB: 0.35, RB: 1.3, LB: 1.3, DM: 0.9, CM: 1.7, AM: 2.8, RW: 2.6, LW: 2.6, ST: 1.4 };

interface Side { c: Club; xi: XI[]; att: number; def: number; ghost?: { n: string; pos: Pos }[] }
function side(c: Club, big: boolean): Side {
  if (c.ab) return { c, xi: [], att: c.ab + 1, def: c.ab + 1, ghost: ['GK', 'RB', 'CB', 'CB', 'LB', 'DM', 'CM', 'AM', 'RW', 'LW', 'ST'].map((pos) => ({ n: personName(0, pick(['ESP', 'ITA', 'GER', 'FRA', 'POR', 'NED', 'BRA', 'ARG', 'DEN'])).name, pos: pos as Pos })) };
  const xi = pickXI(c, big); const s = strength(c, xi); return { c, xi, att: s.att, def: s.def };
}
const tally = (p: Player, k: 'cs' | 'yc' | 'rc' | 'rs', n = 1) => { if (p.here.rs !== undefined) p.here[k] = (p.here[k] ?? 0) + n; };
const K = 0.052;
/** Plays one match. Expected goals come from attack against defence, then goals are drawn from a Poisson distribution. */
export function play(hId: number, aId: number, o: MatchOpts): Result {
  const h = club(hId), a = club(aId); const big = !!o.ko || !!o.derby; const H = side(h, big), A = side(a, big);
  for (const X of [H, A]) if (X.c.id === S.me) for (const x of X.xi) if (x.p.here.rs === undefined) Object.assign(x.p.here, clubTotals(x.p));
  const adv = o.neutral ? 0 : 1.7 + ((o.atmos ?? 50) - 50) * 0.028 + (o.homeBoost ?? 0);
  const luck = () => rf(-1.6, 1.6);
  const xh = clamp(1.3 * Math.exp(K * (H.att - A.def + adv + luck())), 0.18, 5.2), xa = clamp(1.3 * Math.exp(K * (A.att - H.def - adv * 0.75 + luck())), 0.15, 5.2);
  let red: 0 | 1 | null = null, redMin = 0; const ev: MatchEvent[] = [];
  const cards = (S1: Side, i: 0 | 1) => { for (const x of S1.xi) { const pr = 0.115 * (x.p.per === 'temperamental' ? 1.7 : 1) * (1.25 - S1.c.mgr.dis * 0.025) * (['DM', 'CB'].includes(x.slot) ? 1.3 : x.slot === 'GK' ? 0.2 : 1) * (o.derby ? 1.3 : 1); if (chance(pr)) { x.p.st.yc++; tally(x.p, 'yc'); ev.push({ m: ri(12, 90), t: 'yellow', side: i, p: x.p.name, pid: x.p.id }); if (o.league && x.p.st.yc % 5 === 0) x.p.sus = (x.p.sus ?? 0) + 1; } else if (red === null && chance(0.0028)) { red = i; redMin = ri(20, 85); x.p.st.rc++; tally(x.p, 'rc'); x.p.sus = (x.p.sus ?? 0) + (chance(0.3) ? 3 : 1); ev.push({ m: redMin, t: 'red', side: i, p: x.p.name, pid: x.p.id }); } } };
  cards(H, 0); cards(A, 1);
  const rem = red === null ? 0 : (90 - redMin) / 90; let fh = red === 0 ? 1 - 0.42 * rem : red === 1 ? 1 + 0.35 * rem : 1; let fa = red === 1 ? 1 - 0.42 * rem : red === 0 ? 1 + 0.35 * rem : 1;
  let hg = Math.min(9, poisson(xh * fh)), ag = Math.min(9, poisson(xa * fa)); let pens: [number, number] | undefined;
  let et = false; if (o.ko && hg === ag) { et = true; hg += poisson(xh * 0.28); ag += poisson(xa * 0.28); if (hg === ag) { const w = chance(0.5 + clamp((H.att - A.att) * 0.01, -0.12, 0.12)); const l = ri(2, 4); pens = w ? [l + 1, l] : [l, l + 1]; } }
  const goals = (n: number, X: Side, i: 0 | 1) => { for (let g = 0; g < n; g++) { const m = et && g === n - 1 && chance(0.4) ? ri(91, 119) : clamp(Math.round(3 + Math.pow(rnd(), 0.88) * 90), 1, 90);
    if (X.xi.length) { const sc = weighted(X.xi, (x) => SCORE_W[x.slot] * Math.exp((x.p.at.sho - 60) * 0.022)); const as = chance(0.74) ? weighted(X.xi.filter((x) => x !== sc), (x) => AST_W[x.slot] * Math.exp((x.p.at.pas - 60) * 0.02)) : null; sc.p.st.g++; sc.p.here.g++; sc.p.car.g++; if (as) { as.p.st.as++; as.p.here.as++; as.p.car.as++; } ev.push({ m, t: 'goal', side: i, p: sc.p.name, pid: sc.p.id, as: as?.p.name }); }
    else { const s = weighted(X.ghost!, (x) => SCORE_W[x.pos]); ev.push({ m, t: 'goal', side: i, p: s.n, as: chance(0.7) ? pick(X.ghost!.filter((q) => q !== s)).n : undefined }); } } };
  goals(hg, H, 0); goals(ag, A, 1);
  ev.sort((x, y) => x.m - y.m);
  const rateSide = (X: Side, gf: number, ga: number): LineupRow[] => {
    const rows: LineupRow[] = []; const press = X.c.mgr.style === 'pressing' ? 1.25 : 1;
    for (const x of X.xi) {
      const p = x.p; const mine = ev.filter((e) => e.t === 'goal' && e.pid === p.id).length, as = ev.filter((e) => e.t === 'goal' && e.as === p.name).length;
      let r = 6.45 + (gf - ga) * 0.17 + mine * 0.85 + as * 0.5 + (ga === 0 && ['GK', 'CB', 'RB', 'LB', 'DM'].includes(x.slot) ? 0.5 : 0) + rf(-1, 1) * (1.15 - p.con * 0.035) - ev.filter((e) => e.t === 'red' && e.pid === p.id).length * 1.6; r = +clamp(r, 3.5, 10).toFixed(1);
      p.st.ap++; p.here.ap++; p.car.ap++; p.st.rs += r; tally(p, 'rs', r); p.bench = 0; if (ga === 0 && (x.slot === 'GK' || x.slot === 'CB' || x.slot === 'RB' || x.slot === 'LB')) { p.st.cs++; tally(p, 'cs'); }
      p.frm = +(p.frm * 0.72 + r * 0.28).toFixed(2); p.fit = Math.max(40, p.fit - ri(9, 15) * press * (p.age > 31 ? 1.2 : 1)); rows.push({ id: p.id, n: p.name, pos: x.slot, r });
    } if (!X.xi.length) X.ghost!.forEach((g) => rows.push({ id: 0, n: g.n, pos: g.pos, r: +clamp(6.4 + (gf - ga) * 0.2 + rf(-0.8, 0.8) + ev.filter((e) => e.t === 'goal' && e.p === g.n).length * 0.8, 4, 10).toFixed(1) }));
    const o2 = POS; return rows.sort((p, q) => o2.indexOf(p.pos) - o2.indexOf(q.pos));
  };
  const lh = rateSide(H, hg, ag), la = rateSide(A, ag, hg);
  const out: Result = { hg, ag, pens };
  if (o.full) {
    const sh = Math.max(hg + 1, Math.round(xh * 7.5 + rf(-2, 3))), sa = Math.max(ag + 1, Math.round(xa * 7.5 + rf(-2, 3))); const ps = clamp(50 + (H.att + H.def - A.att - A.def) * 0.7 + (h.mgr.style === 'possession' ? 6 : h.mgr.style === 'counter' ? -5 : 0) - (a.mgr.style === 'possession' ? 6 : a.mgr.style === 'counter' ? -5 : 0) + rf(-4, 4), 25, 75);
    const best = [...lh.map((x) => ({ ...x, s: 0 })), ...la.map((x) => ({ ...x, s: 1 }))].sort((p, q) => q.r - p.r)[0];
    out.report = { id: `m${uid()}`, s: S.s, w: S.w, comp: o.comp, round: o.round, h: hId, a: aId, hn: h.name, an: a.name, hg, ag, pens, att: o.att, cap: o.cap, ev, lu: [lh, la], motm: best?.n, stats: { shots: [sh, sa], sot: [Math.min(sh, hg + Math.round((sh - hg) * 0.3)), Math.min(sa, ag + Math.round((sa - ag) * 0.3))], poss: [Math.round(ps), 100 - Math.round(ps)], xg: [+(xh * fh).toFixed(2), +(xa * fa).toFixed(2)] as XgPair } };
  }
  return out;
}
/** Win / draw / loss chances shown before a match. */
export function odds(h: Club, a: Club, neutral = false): [number, number, number] {
  const s = (c: Club) => { if (c.ab) return { att: c.ab + 1, def: c.ab + 1 }; return strength(c, pickXI(c)); }; const H = s(h), A = s(a), adv = neutral ? 0 : 1.7;
  const x = clamp(1.3 * Math.exp(K * (H.att - A.def + adv)), 0.18, 5.2), y = clamp(1.3 * Math.exp(K * (A.att - H.def - adv * 0.75)), 0.15, 5.2);
  const P = (l: number, k: number) => { let f = Math.exp(-l); for (let i = 1; i <= k; i++) f *= l / i; return f; }; let w = 0, d = 0, l = 0; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const p = P(x, i) * P(y, j); if (i > j) w += p; else if (i === j) d += p; else l += p; } const t = w + d + l; return [w / t, d / t, l / t];
}
export const seedShow = (p: Player) => hash(p.id);
