import type { BadgeSpec, Club, GameState, KitSpec, Manager, Player, Pos, TacticStyle } from './types';
import { S, avg, chance, clamp, club, gauss, nice, pick, rf, ri, rnd, shuffle, sum, squadOf, uid, weighted } from './ctx';
import { BADGE_EMBLEMS, BADGE_PATTERNS, BADGE_SHAPES, COLOURS, DIVS, EURO_CLUBS, FORMATIONS, GROUND_SUFFIX, KIT_PATTERNS, NICKS, STYLES, SUFFIXES, TIERS, TOWNS_N, TOWNS_S } from './data';
import { REAL, REAL_DERBIES, REAL_EURO, realClub, realLook, type RealClub } from './realclubs';
import { REAL_FACTS } from './realfacts';
import { makePlayer, personName, posPenalty, wageFor } from './players';

const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
export function randomLook(): { badge: BadgeSpec; home: KitSpec; away: KitSpec } {
  const c1 = pick(COLOURS.slice(0, 13)); let c2 = pick(COLOURS); let g = 0; while (Math.abs(lum(c1) - lum(c2)) < 0.3 && g++ < 20) c2 = pick(COLOURS);
  const a1 = pick(COLOURS.filter((c) => c !== c1 && Math.abs(lum(c) - lum(c1)) > 0.25));
  return {
    badge: { shape: pick(BADGE_SHAPES), pattern: pick(BADGE_PATTERNS), emblem: pick(BADGE_EMBLEMS.slice(0, -1)), c1, c2, c3: lum(c1) > 0.5 ? '#111111' : '#ffffff' },
    home: { pattern: weighted(KIT_PATTERNS, (k) => (k === 'plain' ? 6 : k === 'stripes' ? 3 : 1)), c1, c2, c3: c2 },
    away: { pattern: pick(['plain', 'plain', 'sash', 'band', 'pinstripes']), c1: a1, c2: c1, c3: c1 },
  };
}
export function shortName(n: string): string { const w = n.replace(/[^A-Za-zÀ-ÿ ]/g, '').split(' '); return (w[0].slice(0, 3)).toUpperCase(); }

export function makeManager(rep: number, tier: number): Manager {
  const nm = personName(Math.max(tier, 0)); const q = clamp(4 + rep * 0.155, 3, 18);
  const a = () => Math.round(clamp(q + gauss() * 2.6, 1, 20)); const t = TIERS[clamp(tier, 0, 6)];
  const m: Manager = { name: nm.name, nat: nm.nat, age: ri(36, 62), tac: a(), mot: a(), dev: a(), dis: a(), rep: Math.round(clamp(rep + gauss() * 6, 1, 96)), style: pick(Object.keys(STYLES)) as TacticStyle, form: pick(Object.keys(FORMATIONS)), wage: 0, exp: S.s + ri(1, 3), since: S.s, rel: 60, w: 0, d: 0, l: 0 };
  m.wage = Math.round(nice(t.mgrWage * (0.45 + (mgrQ(m) / 10) * 0.55))); return m;
}
export const mgrQ = (m: Manager) => m.tac * 0.4 + m.mot * 0.27 + m.dev * 0.18 + m.dis * 0.15;

export const TEMPLATE: Pos[] = ['GK', 'GK', 'RB', 'RB', 'CB', 'CB', 'CB', 'CB', 'LB', 'LB', 'DM', 'DM', 'CM', 'CM', 'CM', 'AM', 'AM', 'RW', 'RW', 'LW', 'LW', 'ST', 'ST', 'ST'];
export function fillSquad(c: Club, ability: number, tier: number, n = 22): void {
  const t = shuffle([...TEMPLATE]).sort((a, b) => (a === 'GK' ? -1 : b === 'GK' ? 1 : 0)).slice(0, n);
  for (const need of ['ST', 'CB', 'RB', 'LB', 'CM'] as Pos[]) if (!t.includes(need)) t[t.length - 1] = need;
  t.forEach((pos, i) => { const p = makePlayer({ pos, tier, club: c.id, ca: ability + (i < 13 ? 1.6 : -2.6) + gauss() * 2.7 }); c.squad.push(p.id); });
}

export function makeClub(o: { name: string; div: number; region: 'N' | 'S'; tier: number; ability?: number; real?: RealClub }): Club {
  const t = TIERS[o.tier], real = o.real; const q = real ? clamp((real.big - t.repBase) / 5, -2, 4) : clamp(gauss() * 0.9, -2, 2); // how strong the club is for its level
  const rep = clamp(t.repBase + q * 5, 2, 97); const gate = real ? real.gate : t.gate * Math.exp(q * 0.28) * rf(0.8, 1.25); const look = randomLook();
  const c: Club = {
    id: uid(), name: o.name, short: shortName(o.name), nick: `The ${pick(NICKS)}`, div: o.div, region: o.region, rep: +rep.toFixed(1), fans: Math.round(gate * 2.5), cap: Math.max(t.minCap, Math.round((gate * rf(1.05, 1.7)) / 50) * 50),
    ground: `${o.name.split(' ')[0]} ${pick(GROUND_SUFFIX)}`.replace(/^(\S+) (Street|Lane|Road|Park)$/, (m) => (chance(0.5) ? `${pick(['Station', 'Mill', 'Victoria', 'Church', 'Priory', 'Canal', 'Foundry', 'Abbey', 'Tannery', 'Harbour'])} ${m.split(' ')[1]}` : m)), founded: ri(1874, 1931), ...look,
    bal: Math.round(t.cash * rf(0.3, 1.4)), debt: chance(0.4) ? Math.round(t.cash * rf(0.3, 2.5)) : 0, fac: Math.round(clamp(rep * 0.19 + gauss() * 2, 1, 19)), yth: Math.round(clamp(rep * 0.18 + gauss() * 3, 1, 19)),
    mgr: makeManager(rep, o.tier), squad: [], form: [], owner: weighted(['local', 'fan', 'businessman', 'consortium', 'billionaire'] as const, (x) => ({ local: 5 - (6 - o.tier) * 0.6, fan: 1.2, businessman: 4, consortium: 6 - o.tier, billionaire: o.tier === 0 ? 4 : o.tier === 1 ? 1 : 0.05 }[x])), wageBudget: 0, rival: 0, honours: [], hist: [],
  };
  if (real) { const { nick, ...l } = realLook(real.kit, c.id); Object.assign(c, l, { short: real.short, nick, cap: Math.max(real.cap, t.minCap), founded: real.founded, big: real.big }); if (real.rich) c.owner = 'billionaire'; else if (c.owner === 'billionaire') c.owner = 'consortium'; const x = REAL_FACTS[real.name]; c.ground = x.ground; c.nick = x.nick; c.debt = x.lenders; if (x.cash !== undefined) c.bal = Math.max(x.cash, Math.round(t.cash * 0.3)); }
  S.clubs[c.id] = c; fillSquad(c, (o.ability ?? t.ability) + (real ? q * 1.4 - 0.7 : q * 1.7), o.tier, o.tier > 4 ? 20 : 22);
  c.wageBudget = Math.round(sum(squadOf(c.id).map((p) => p.wage)) * 1.08); return c;
}
const MADE_UP = new RegExp(`^(Station|Mill|Victoria|Church|Priory|Canal|Foundry|Abbey|Tannery|Harbour|Bridge|Castle) (${GROUND_SUFFIX.join('|')})$`);
/**
 * Careers that began before real grounds were added: gives the other clubs their real ground, and yours too if you bought a real club and it still has an invented name.
 * Money, squads and results are not touched, and neither is a ground you named, moved or sold the name of.
 */
export function realGrounds(s: GameState): void {
  if (s.real !== 'yes') return; for (const c of Object.values(s.clubs)) {
    const x = c.ab ? undefined : REAL_FACTS[c.name]; if (!x || c.ground === x.ground) continue;
    if (c.id !== s.me) { const r = realClub(c.name)!; c.ground = x.ground; c.nick = x.nick; if (!s.empire.clubs.some((o) => o.world === c.id)) c.cap = Math.max(c.cap, r.cap); continue; }
    const st = s.my?.stadium; if (s.phase === 'playing' && s.owner.clubsRun.length && st && !st.naming && !st.moved && (MADE_UP.test(st.name) || (!!c.was && GROUND_SUFFIX.some((g) => st.name === `${c.was!.split(' ')[0]} ${g}`)))) { st.name = c.ground = x.ground; c.nick = x.nick; }
  }
}
function makeRealWorld(): void {
  for (const d of DIVS) for (const r of shuffle([...REAL[d.id]])) { const c = makeClub({ name: r.name, div: d.id, region: r.region, tier: d.tier, real: r }); S.divs[d.id].rows.push(row(c.id)); }
  realRivals();
}
/** Real local derbies. A club keeps the first rival it is given; the rest are paired with a neighbour. */
function realRivals(): void {
  const by = new Map(Object.values(S.clubs).filter((c) => !c.ab && c.id !== S.me).map((c) => [c.name, c])); for (const [x, y] of REAL_DERBIES) { const a = by.get(x), b = by.get(y); if (!a || !b) continue; if (!a.rival) a.rival = b.id; if (!b.rival) b.rival = a.id; }
}
export function makeWorld(real = true): void {
  S.real = real ? 'yes' : undefined;
  const used = new Set<string>(); const town = { N: shuffle([...TOWNS_N]), S: shuffle([...TOWNS_S]) }; const byRegion: Record<string, number[]> = { N: [], S: [] };
  S.divs = DIVS.map((d) => ({ id: d.id, name: d.name, short: d.short, tier: d.tier, rows: [], rounds: [], done: 0 }));
  if (real) makeRealWorld(); else for (const d of DIVS) for (let i = 0; i < d.size; i++) {
    const region: 'N' | 'S' = d.id === 5 || d.id === 7 ? 'N' : d.id === 6 || d.id === 8 ? 'S' : chance(0.5) ? 'N' : 'S';
    // a few towns have two clubs: those are the natural derbies
    const again = byRegion[region].length > 4 && chance(0.12) ? S.clubs[pick(byRegion[region])].name.split(' ')[0] : null; let name = '';
    do { name = `${again && !name ? again : town[region].pop()} ${pick(SUFFIXES)}`; } while (used.has(name));
    used.add(name); const c = makeClub({ name, div: d.id, region, tier: d.tier }); byRegion[region].push(c.id); S.divs[d.id].rows.push(row(c.id));
  }
  for (const e of real ? REAL_EURO : EURO_CLUBS.map((name) => ({ name, country: 'Europe', ab: 0, kit: '' }))) {
    const n = e.name; const look = randomLook(); const ab = e.ab || rf(70, 87); const c: Club = { id: uid(), name: n, short: shortName(n), nick: '', div: -1, region: 'N', rep: ab, fans: 60_000, cap: ri(24, 70) * 1000, ground: 'away', founded: 1900, ...look, bal: 0, debt: 0, fac: 15, yth: 15, mgr: makeManager(80, 0), squad: [], form: [], owner: 'consortium', wageBudget: 0, rival: 0, honours: [], hist: [], ab, country: e.country }; if (e.ab) { const { nick: _n, ...l } = realLook(e.kit, c.id); void _n; Object.assign(c, l, { big: e.ab }); } S.clubs[c.id] = c;
  }
  setRivals();
  // free agents
  for (let t = 0; t < 7; t++) for (let i = 0; i < 16; i++) { const p = makePlayer({ ca: TIERS[t].ability - 2 + gauss() * 3, tier: t, age: ri(20, 35) }); p.exp = S.s - 1; }
}
export function setRivals(): void {
  const by: Record<string, Club[]> = {}; const all = Object.values(S.clubs).filter((c) => !c.ab);
  for (const c of all) (by[c.name.split(' ')[0]] ??= []).push(c);
  if (S.real !== 'yes') for (const g of Object.values(by)) if (g.length > 1) { g[0].rival = g[1].id; g[1].rival = g[0].id; }
  const pool = shuffle(all.filter((c) => !c.rival)); while (pool.length > 1) { const a = pool.pop()!; let i = pool.findIndex((b) => b.region === a.region && b.div === a.div); if (i < 0) i = pool.findIndex((b) => b.region === a.region); if (i < 0) i = 0; const b = pool.splice(i, 1)[0]; a.rival = b.id; b.rival = a.id; }
}
export const row = (id: number) => ({ id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, ded: 0 });

/** Clubs that can take a real name: everyone in the pyramid except yours and any you own. */
const nameable = (d: number) => S.divs[d].rows.map((r) => S.clubs[r.id]).filter((c) => c.id !== S.me && !S.empire.clubs.some((o) => o.world === c.id)).sort((a, b) => b.rep - a.rep);
/**
 * Gives the clubs in an existing career real names and colours. Division by division, the strongest club takes the biggest name.
 * Results, tables, squads, money and history stay exactly as they were.
 */
export function useRealNames(): number {
  let n = 0; const taken = new Set(Object.values(S.clubs).filter((c) => !c.ab && !nameableId(c.id)).map((c) => c.name));
  for (const d of DIVS) { const l = [...REAL[d.id]].filter((r) => !taken.has(r.name)).sort((a, b) => b.big - a.big); nameable(d.id).forEach((c, i) => { const r = l[i]; if (!r) return; dress(c, r); n++; }); }
  const abroad = Object.values(S.clubs).filter((c) => c.ab).sort((a, b) => b.ab! - a.ab!), eu = [...REAL_EURO].sort((a, b) => b.ab - a.ab);
  abroad.forEach((c, i) => { const e = eu[i]; if (!e) return; const { nick: _n, ...l } = realLook(e.kit, c.id); void _n; Object.assign(c, l, { was: c.was ?? c.name, name: e.name, short: shortName(e.name), country: e.country, big: e.ab }); n++; });
  const mine = S.clubs[S.me]; for (const c of Object.values(S.clubs)) if (!c.ab && c.id !== S.me && c.id !== mine?.rival) c.rival = 0; const keep = mine && S.clubs[mine.rival]; if (keep) keep.rival = mine.id; S.real = 'yes'; realRivals(); setRivals(); return n;
}
const nameableId = (id: number) => id !== S.me && !S.empire.clubs.some((o) => o.world === id);
function dress(c: Club, r: RealClub): void { const { nick, ...l } = realLook(r.kit, c.id); Object.assign(c, l, { was: c.was ?? c.name, name: r.name, short: r.short, nick, founded: r.founded, big: r.big, ground: REAL_FACTS[r.name].ground }); c.nick = REAL_FACTS[r.name].nick; c.cap = Math.max(c.cap, r.cap); if (r.rich) c.owner = 'billionaire'; for (const w of S.winners) if (w.club === c.id) w.name = r.name; }

// ---------- team selection and strength ----------
export const available = (p: Player) => !p.injW && !p.sus && !(p.loan && p.loan.until < S.s) && !p.youth;
export interface XI { p: Player; slot: Pos; eff: number }
export function pickXI(c: Club, big = false): XI[] {
  const f = FORMATIONS[c.mgr.form] ?? FORMATIONS['4-4-2']; let pool = squadOf(c.id).filter(available);
  if (pool.length < 11) pool = squadOf(c.id).filter((p) => !p.youth || pool.length < 11);
  const val = (p: Player, s: Pos) => p.ca - posPenalty(p.pos, s) - Math.max(0, 88 - p.fit) * 0.22 + (p.frm - 6.6) * 0.9 + (p.mor - 60) * 0.02 + (big && p.per === 'bigGame' ? 1.5 : 0);
  const out: XI[] = []; const used = new Set<number>(); const order = f.map((s, i) => ({ s, i })).sort((a, b) => (a.s === 'GK' ? -1 : 0) - (b.s === 'GK' ? -1 : 0));
  for (const { s } of order) { let best: Player | null = null, bv = -1e9; for (const p of pool) if (!used.has(p.id)) { const v = val(p, s); if (v > bv) { bv = v; best = p; } } if (best) { used.add(best.id); out.push({ p: best, slot: s, eff: bv }); } }
  while (out.length < 11) { // emergency youngsters so that a match can always be played
    const tier = c.div >= 0 ? S.divs[c.div].tier : 0; const p = makePlayer({ ca: TIERS[tier].ability - 12, age: 17, tier, club: c.id, pos: f[out.length], pa: TIERS[tier].ability - 4 }); p.exp = S.s; c.squad.push(p.id); out.push({ p, slot: f[out.length], eff: p.ca });
  }
  return out;
}
const ATK: Record<Pos, number> = { GK: 0, RB: 0.3, LB: 0.3, CB: 0.1, DM: 0.35, CM: 0.6, AM: 0.95, RW: 0.95, LW: 0.95, ST: 1.15 };
const DEF: Record<Pos, number> = { GK: 1.35, RB: 0.8, LB: 0.8, CB: 1.1, DM: 0.8, CM: 0.5, AM: 0.2, RW: 0.2, LW: 0.2, ST: 0.1 };
export function chemistry(ps: Player[]): number { return clamp(avg(ps.map((p) => Math.min(40, p.here.ap) * 1.1 + Math.min(4, S.s - p.here.since) * 6)) + 30 + (avg(ps.map((p) => p.mor)) - 60) * 0.4, 5, 100); }
export function suitability(c: Club, ps: Player[], style = c.mgr.style): number { const k = STYLES[style].keys; const out = ps.filter((p) => p.pos !== 'GK'); if (!out.length) return 50; return clamp(50 + (avg(out.map((p) => avg(k.map((x) => p.at[x as 'pac'])) - avg([p.at.pac, p.at.sho, p.at.pas, p.at.dri, p.at.def, p.at.phy]))) * 6), 10, 95); }
export function strength(c: Club, xi: XI[]): { att: number; def: number; ovr: number; chem: number; suit: number } {
  let a = 0, an = 0, d = 0, dn = 0; for (const x of xi) { a += x.eff * ATK[x.slot]; an += ATK[x.slot]; d += x.eff * DEF[x.slot]; dn += DEF[x.slot]; }
  const ps = xi.map((x) => x.p); const chem = chemistry(ps), suit = suitability(c, ps), st = STYLES[c.mgr.style];
  const lead = Math.min(1, ps.filter((p) => p.lead >= 16).length * 0.35);
  const b = (c.mgr.tac - 10) * 0.16 + (c.mgr.mot - 10) * 0.08 + (chem - 50) * 0.022 + (suit - 50) * 0.02 + lead;
  return { att: a / an + b + st.atk, def: d / dn + b + st.def, ovr: avg(xi.map((x) => x.eff)), chem, suit };
}
/** Quick rating used for expectations, odds and valuations. */
export function rating(c: Club): number { if (c.ab) return c.ab; const s = squadOf(c.id).filter((p) => !p.youth).map((p) => p.ca).sort((a, b) => b - a).slice(0, 14); return s.length ? avg(s) : 40; }
export const wagesOf = (c: Club) => sum(squadOf(c.id).map((p) => p.wage));
export function removeFrom(c: Club | undefined, pid: number): void { if (c) c.squad = c.squad.filter((x) => x !== pid); }
export function moveTo(p: Player, to: number): void { removeFrom(club(p.club), p.id); p.club = to; if (to) club(to).squad.push(p.id); }
export const expectedWage = wageFor;
export const rand01 = rnd;
