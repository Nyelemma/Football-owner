import type { StandKey, Stadium } from './types';
import { S, clamp, me, money, my, myTier, nice, sum, uid } from './ctx';
import { END_FACTOR, MODS, RELOC_SIZES, STAND_LEVELS, STAND_NAMES } from './data';
import { canPay, spend, staffQ } from './finance';
import { mail, news } from './news';

export const isEnd = (k: StandKey) => k === 'home' || k === 'away';
export const standCap = (k: StandKey, l: number) => Math.round((STAND_LEVELS[l].cap * (isEnd(k) ? END_FACTOR : 1)) / 10) * 10;
export const standCost = (k: StandKey, l: number) => nice(STAND_LEVELS[l].cost * (isEnd(k) ? 0.72 : 1) * (k === 'main' ? 1.1 : 1));
export function newStadium(name: string, cap: number, built: number): Stadium {
  // choose the smallest set of stands that reaches the target, then scale them to match it exactly
  const keys: StandKey[] = ['main', 'opp', 'home', 'away']; const lv: Record<StandKey, number> = { main: 0, opp: 0, home: 0, away: 0 }; const tot = () => sum(keys.map((k) => standCap(k, lv[k]))); let i = 0;
  while (tot() < cap * 0.97 && i++ < 40) { const k = keys.reduce((a, b) => (lv[b] < lv[a] ? b : a)); if (lv[k] >= 6) break; lv[k]++; }
  const f = cap / tot(); const st = {} as Stadium['stands']; for (const k of keys) st[k] = { lvl: lv[k], cap: Math.max(80, Math.round((standCap(k, lv[k]) * f) / 10) * 10) };
  const big = cap > 12_000 ? 2 : cap > 3_500 ? 1 : 0; const mods: Record<string, number> = {}; for (const k in MODS) mods[k] = 0;
  Object.assign(mods, { lights: 1 + big, pitch: 1 + big, dressing: big, press: big, parking: big, shop: big ? 1 : 0, bars: 1 + (big ? 1 : 0), hosp: big ? 1 : 0, training: 1 + big, medical: big, academy: big ? 1 : 0 });
  return { name, built, stands: st, mods, projects: [], cond: cap > 12_000 ? 58 : 74 };
}
export function capacity(st = my().stadium): number {
  let c = 0; for (const k of Object.keys(st.stands) as StandKey[]) { const s = st.stands[k]; const work = st.projects.find((p) => p.key === `stand:${k}`); c += work ? Math.round(s.cap * 0.45) : s.cap; }
  return Math.round(c * (1 + (st.mods.corners ?? 0) * 0.08));
}
export const syncCap = () => { me().cap = capacity(); me().ground = my().stadium.naming ?? my().stadium.name; };
const disc = () => 1.06 - staffQ('operations', 0) * 0.006;
export interface Upgrade { key: string; name: string; to: number; title: string; cost: number; weeks: number; run: number; block?: string }
export function nextUpgrade(key: string): Upgrade | null {
  const st = my().stadium; let r: Upgrade;
  if (key.startsWith('stand:')) {
    const k = key.slice(6) as StandKey, l = st.stands[k].lvl + 1; if (l >= STAND_LEVELS.length) return null; const d = STAND_LEVELS[l]; r = { key, name: STAND_NAMES[k], to: l, title: d.name, cost: standCost(k, l), weeks: Math.round(d.weeks * (isEnd(k) ? 0.85 : 1)), run: d.run };
  } else { const d = MODS[key], l = (st.mods[key] ?? 0) + 1; if (l > d.max) return null; r = { key, name: d.name, to: l, title: `${d.name} level ${l}`, cost: d.cost[l - 1], weeks: d.weeks[l - 1], run: d.run[l - 1] };
    if (key === 'corners' && Object.values(st.stands).some((s) => s.lvl < 4)) r.block = 'All four stands must be large seated stands first.'; if (key === 'boxes' && st.stands.main.lvl < 4) r.block = 'The main stand must be a large seated stand first.'; }
  r.cost = nice(r.cost * disc()); r.weeks = Math.max(2, Math.round(r.weeks * (1.08 - staffQ('operations', 0) * 0.008)));
  if (st.projects.some((p) => p.key === key)) r.block = 'Work is already under way.'; else if (st.projects.some((p) => p.key === 'reloc')) r.block = 'The club is building a new stadium.'; else if (st.projects.length >= 3) r.block = 'Three projects at once is the limit.'; else if (key.startsWith('stand:') && st.projects.filter((p) => p.key.startsWith('stand:')).length >= 2) r.block = 'Only two stands can be rebuilt at a time.';
  return r;
}
export const standNewCap = (key: StandKey) => { const s = my().stadium.stands[key]; return Math.max(standCap(key, s.lvl + 1), Math.round(s.cap * 1.15)); };
export function build(key: string): string | null {
  const u = nextUpgrade(key); if (!u) return 'Already at the highest level.'; if (u.block) return u.block; const dep = Math.round(u.cost * 0.25); if (!canPay(dep)) return `You need a deposit of ${money(dep)} in the bank.`;
  spend('construction', dep); my().stadium.projects.push({ id: uid(), key, name: u.name === u.title ? u.name : `${u.name}: ${u.title}`, to: u.to, cost: u.cost, paid: dep, weeks: u.weeks, left: u.weeks }); syncCap();
  news({ cat: 'stadium', mine: true, title: `Work begins: ${u.name.toLowerCase()} at ${my().stadium.name}`, body: `The board has signed off ${money(u.cost)} for ${u.title.toLowerCase()}. Builders expect to finish in ${u.weeks} weeks.`, big: u.cost > 1_000_000 }); if (['training', 'academy', 'medical'].includes(key)) S.owner.style.youth = clamp(S.owner.style.youth + 2, 0, 100); return null;
}
export function relocCost(i: number): number { const r = RELOC_SIZES[i]; const old = my().stadium; const land = sum(Object.values(old.stands).map((s) => STAND_LEVELS[s.lvl].cost * 0.18)) + 150_000 + [40, 20, 6, 3, 1, 0.5, 0.2][myTier()] * 100_000; return nice(r.cap * r.per * disc() - land); }
export function relocate(i: number, name: string): string | null {
  const st = my().stadium, r = RELOC_SIZES[i]; if (st.projects.length) return 'Finish the current building work first.'; if (r.cap <= capacity() * 1.1) return 'The new ground should be clearly bigger than the current one.'; const c = relocCost(i), dep = Math.round(c * 0.2); if (!canPay(dep)) return `You need a deposit of ${money(dep)} in the bank.`; if (!name.trim()) return 'Give the new stadium a name.';
  spend('construction', dep); st.projects.push({ id: uid(), key: 'reloc', name: `New stadium: ${name.trim()}`, to: i, cost: c, paid: dep, weeks: r.weeks, left: r.weeks, reloc: { cap: r.cap, name: name.trim() } });
  my().sup.groups.core = clamp(my().sup.groups.core - 5, 0, 100); my().sup.groups.casual = clamp(my().sup.groups.casual + 5, 0, 100); news({ cat: 'stadium', mine: true, big: true, title: `${me().name} to leave ${st.name}`, body: `The club has approved a new ${r.cap.toLocaleString('en-GB')}-capacity stadium, to be called ${name.trim()}. It will take ${Math.round(r.weeks / 4.3)} months. Older supporters are sad to say goodbye.` }); return null;
}
export function cancelProject(id: number): string | null {
  const st = my().stadium, p = st.projects.find((x) => x.id === id); if (!p) return 'Project not found.'; const done = 1 - p.left / p.weeks; if (done > 0.7) return 'Too late to cancel: the work is nearly finished.'; const fee = Math.round(p.cost * 0.08); spend('construction', fee); st.projects = st.projects.filter((x) => x !== p); syncCap(); news({ cat: 'stadium', mine: true, title: `${me().name} scrap building project`, body: `${p.name} has been cancelled. ${money(p.paid + fee)} has been lost.` }); my().board.members.forEach((m) => { m.conf = clamp(m.conf - 4, 0, 100); }); return null;
}
export function tickStadium(): void {
  const st = my().stadium; const rate = me().bal < -overdraftGuard() ? 0.35 : 1; // builders slow down when bills are late
  for (const p of [...st.projects]) { const due = Math.min(p.cost - p.paid, (p.cost - p.paid) / Math.max(1, p.left)) * rate; spend('construction', due); p.paid += Math.round(due); p.left -= rate; if (p.left <= 0.01) { const rest = p.cost - p.paid; if (rest > 0) { spend('construction', rest); } finish(p.id); } }
  st.cond = clamp(st.cond - 0.16 + staffQ('operations', 1) * 0.005, 5, 100); syncCap();
}
const overdraftGuard = () => 5_000 + me().fans * 6;
function finish(id: number): void {
  const m = my(), st = m.stadium, p = st.projects.find((x) => x.id === id)!; st.projects = st.projects.filter((x) => x !== p);
  if (p.key === 'reloc') {
    const old = st.name; const mods = { ...st.mods }; const nw = newStadium(p.reloc!.name, p.reloc!.cap, S.year0 + S.s - 1); const lv = p.to; const min = (k: string, l: number) => { nw.mods[k] = Math.max(mods[k] ?? 0, Math.min(MODS[k].max, l)); }; for (const k in MODS) nw.mods[k] = mods[k] ?? 0; min('lights', 2 + (lv > 1 ? 2 : lv)); min('pitch', 2 + lv); min('dressing', 1 + lv); min('press', 1 + lv); min('parking', 1 + lv); min('shop', 1 + lv); min('bars', 1 + lv); min('hosp', 1 + lv); min('boxes', lv > 1 ? lv - 1 : 0); min('corners', lv > 1 ? Math.min(2, lv - 1) : 0); const f = p.reloc!.cap / (sum(Object.values(nw.stands).map((s) => s.cap)) * (1 + nw.mods.corners * 0.08)); for (const s of Object.values(nw.stands)) s.cap = Math.round((s.cap * f) / 10) * 10;
    nw.cond = 100; nw.moved = S.s; m.stadium = nw; const nd = m.sponsors.find((d) => d.slot === 'naming'); if (nd) nw.naming = undefined; m.sponsors = m.sponsors.filter((d) => d.slot !== 'naming'); syncCap(); me().fans = Math.round(me().fans * 1.12); me().rep = clamp(me().rep + 3, 0, 98); S.owner.ach.move ??= `${S.s}`; m.sup.groups.casual = clamp(m.sup.groups.casual + 12, 0, 100); m.sup.groups.family = clamp(m.sup.groups.family + 10, 0, 100);
    news({ cat: 'stadium', mine: true, big: true, title: `${nw.name} opens its gates`, body: `${me().name} have left ${old} for a new ${me().cap.toLocaleString('en-GB')}-capacity home.` });
  } else if (p.key.startsWith('stand:')) { const k = p.key.slice(6) as StandKey; const cap = standNewCap(k); st.stands[k] = { lvl: p.to, cap }; st.cond = Math.min(100, st.cond + 8); const d = STAND_LEVELS[p.to]; me().rep = clamp(me().rep + d.rep * 0.4, 0, 98); for (const g of ['core', 'family', 'casual'] as const) m.sup.groups[g] = clamp(m.sup.groups[g] + d.fan, 0, 100); syncCap(); news({ cat: 'stadium', mine: true, big: true, title: `New ${STAND_NAMES[k].toLowerCase()} opens at ${st.name}`, body: `The ${d.name.toLowerCase()} is complete. Capacity is now ${me().cap.toLocaleString('en-GB')}.` }); }
  else { st.mods[p.key] = p.to; syncCap(); if (['training', 'academy'].includes(p.key)) { me().fac = clamp(me().fac + (p.key === 'training' ? 2 : 0), 0, 20); me().yth = clamp(me().yth + (p.key === 'academy' ? 2 : 0), 0, 20); } for (const g of ['family', 'casual'] as const) m.sup.groups[g] = clamp(m.sup.groups[g] + 1.5, 0, 100); news({ cat: 'stadium', mine: true, title: `${MODS[p.key].name} upgraded`, body: `${me().name} have completed ${p.name.toLowerCase()}. ${MODS[p.key].effect(p.to)}.` }); }
  mail('Stadium operations', `${p.name} is finished`, `The work is complete and signed off. Final cost ${money(p.cost)}.`, 'stadium');
}
export const repairCost = () => nice((100 - my().stadium.cond) * (120 + sum(Object.values(my().stadium.stands).map((s) => STAND_LEVELS[s.lvl].cost * 0.0009))));
export function repair(): string | null { const c = repairCost(); if (!canPay(c)) return 'Not enough in the bank.'; spend('maintenance', c); my().stadium.cond = 100; return null; }
export function renameGround(n: string): string | null { if (!n.trim()) return 'Enter a name.'; if (my().stadium.naming) return 'A sponsor owns the name until the deal ends.'; my().stadium.name = n.trim().slice(0, 40); syncCap(); my().sup.groups.core = clamp(my().sup.groups.core - 3, 0, 100); return null; }
