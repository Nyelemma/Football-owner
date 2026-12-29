import type { AttrKey, Personality, Player, Pos } from './types';
import { S, chance, clamp, curve, gauss, pick, rf, ri, rnd, uid, weighted } from './ctx';
import { NATIONS, POS, POS_GROUP, POS_WEIGHT } from './data';
import { bindSquadValue } from './finance';

const WAGE: [number, number][] = [[44, 60], [49, 165], [53, 360], [57, 620], [62, 1_250], [67, 2_900], [73, 12_000], [80, 68_000], [86, 160_000], [93, 380_000]];
const VALUE: [number, number][] = [[44, 300], [49, 2_000], [53, 9_000], [57, 28_000], [62, 120_000], [67, 480_000], [73, 4_200_000], [80, 24_000_000], [86, 68_000_000], [93, 150_000_000]];
/** Weekly wage for an ability level. Part-time football pays less than the raw curve suggests. */
export const wageFor = (ca: number) => curve(WAGE, ca) * (ca < 50 ? 0.7 : ca < 62 ? 0.7 + (ca - 50) * 0.025 : 1);
export const roundWage = (w: number) => (w < 500 ? Math.round(w / 5) * 5 : w < 5000 ? Math.round(w / 25) * 25 : Math.round(w / 500) * 500);
export function valueRaw(ca: number, age: number, pa = ca): number {
  const eff = ca + (age < 24 ? (pa - ca) * (24 - age) * 0.055 : 0);
  const a = age <= 20 ? 1.05 : age <= 25 ? 1.2 : age <= 28 ? 1.05 : age <= 30 ? 0.75 : age <= 32 ? 0.42 : age <= 34 ? 0.18 : 0.06;
  return curve(VALUE, eff) * a;
}
bindSquadValue((ca, age) => valueRaw(ca, age));
export function valueOf(p: Player): number {
  const yrs = p.exp - S.s + (1 - S.w / 52); const c = yrs <= 0.5 ? 0.35 : yrs <= 1 ? 0.6 : yrs <= 2 ? 0.88 : 1.08;
  const v = valueRaw(p.ca, p.age, p.pa) * c * (1 + clamp((p.frm - 6.6) * 0.08, -0.12, 0.2)) * (p.injW && p.injW > 12 ? 0.8 : 1);
  const m = Math.pow(10, Math.max(2, Math.floor(Math.log10(Math.max(100, v))) - 1)); return Math.round(v / m) * m;
}

export function personName(tier: number, natBias?: string): { name: string; nat: string } {
  const foreign = [0.62, 0.45, 0.24, 0.16, 0.1, 0.06, 0.04][tier] ?? 0.1;
  const n = natBias ? NATIONS.find((x) => x.code === natBias)! : chance(1 - foreign) ? NATIONS[0] : chance(tier > 2 ? 0.6 : 0.2) ? NATIONS[ri(1, 4)] : NATIONS[ri(5, NATIONS.length - 1)];
  return { name: `${pick(n.first)} ${pick(n.last)}`, nat: n.code };
}

export function rate(pos: Pos, at: Record<AttrKey, number>): number {
  let a = 0, b = 0; for (const [k, w] of Object.entries(POS_WEIGHT[pos])) { a += at[k as AttrKey] * w!; b += w!; } return a / b;
}
export function makeAttrs(pos: Pos, ca: number): Record<AttrKey, number> {
  const w = POS_WEIGHT[pos]; const at = {} as Record<AttrKey, number>;
  for (const k of ['pac', 'sho', 'pas', 'dri', 'def', 'phy', 'gk'] as AttrKey[]) {
    const x = w[k] ?? 0; const base = k === 'gk' && pos !== 'GK' ? 12 : pos === 'GK' && k !== 'gk' ? ca - 22 : x >= 3 ? ca : x > 0 ? ca - 3 : ca - 14;
    at[k] = clamp(base + gauss() * 6, 5, 99);
  }
  const d = ca - rate(pos, at); for (const k in at) if (w[k]) at[k as AttrKey] = clamp(at[k as AttrKey] + d, 5, 99);
  for (const k in at) at[k as AttrKey] = Math.round(at[k as AttrKey]);
  return at;
}
export const blankStat = () => ({ ap: 0, g: 0, as: 0, cs: 0, yc: 0, rc: 0, rs: 0 });
const PERS: [Personality, number][] = [['balanced', 30], ['professional', 14], ['ambitious', 14], ['loyal', 13], ['leader', 8], ['mercenary', 8], ['temperamental', 7], ['bigGame', 6]];

export function makePlayer(o: { ca: number; age?: number; pos?: Pos; club?: number; tier: number; pa?: number; youth?: boolean; nat?: string }): Player {
  const pos = o.pos ?? weighted(POS, (p) => ({ GK: 2, CB: 3, CM: 3, ST: 3 } as any)[p] ?? 2);
  const age = o.age ?? Math.round(clamp(18 + Math.abs(gauss()) * 3 + rnd() * 11, 17, 37));
  const ca = clamp(o.ca, 25, 96);
  const room = age >= 28 ? 0 : (28 - age) * rf(0.15, 1.35) * (chance(0.08) ? 1.7 : 1);
  const pa = clamp(o.pa ?? ca + room, ca, 97);
  const nm = personName(o.tier, o.nat);
  const p: Player = {
    id: uid(), name: nm.name, nat: nm.nat, age, pos, ca: +ca.toFixed(2), pa: +pa.toFixed(1), at: makeAttrs(pos, ca),
    per: weighted(PERS, (x) => x[1])[0], con: ri(6, 18), lead: ri(4, 17), inj: ri(2, 15),
    fit: ri(88, 100), mor: ri(58, 80), frm: 6.6, wage: roundWage(wageFor(ca) * rf(0.82, 1.15)), exp: S.s + ri(0, 3), club: o.club ?? 0,
    st: blankStat(), car: { ap: 0, g: 0, as: 0 }, here: { ap: 0, g: 0, as: 0, since: S.s, fee: 0 },
  };
  if (p.per === 'leader') p.lead = ri(15, 20);
  if (o.youth) p.youth = true;
  else if (age > 19) { const yrs = age - 18; p.car.ap = Math.round(yrs * rf(14, 32)); const g = { GK: 0, DEF: 0.04, MID: 0.1, FWD: 0.27 }[POS_GROUP[pos]]; p.car.g = Math.round(p.car.ap * g * rf(0.5, 1.4)); p.car.as = Math.round(p.car.ap * (pos === 'GK' ? 0 : 0.08) * rf(0.5, 1.5)); }
  S.players[p.id] = p;
  return p;
}
export function setCa(p: Player, ca: number): void {
  const old = Math.floor(p.ca), v = clamp(ca, 20, 98); p.ca = +v.toFixed(3); if (p.ca > p.pa) p.pa = p.ca;
  const d = Math.floor(p.ca) - old; if (d) { const w = POS_WEIGHT[p.pos]; for (const k in p.at) if (w[k]) p.at[k as AttrKey] = clamp(p.at[k as AttrKey] + d, 5, 99); }
}

const FIT: Record<string, number> = { 'RB-LB': 3, 'RB-CB': 6, 'LB-CB': 6, 'DM-CM': 2, 'CM-AM': 3, 'DM-CB': 5, 'AM-RW': 4, 'AM-LW': 4, 'RW-LW': 1, 'AM-ST': 5, 'RW-ST': 5, 'LW-ST': 5, 'RB-RW': 6, 'LB-LW': 6, 'DM-AM': 6, 'RB-DM': 8, 'LB-DM': 8 };
export function posPenalty(a: Pos, b: Pos): number { if (a === b) return 0; if (a === 'GK' || b === 'GK') return 45; return FIT[`${a}-${b}`] ?? FIT[`${b}-${a}`] ?? 13; }

/** Monthly development or decline. `env` is 0.5 (poor) to 1.8 (elite) coaching and facilities. */
export function develop(p: Player, env: number, played: number): void {
  const peak = p.pos === 'GK' ? 32 : 29;
  if (p.age < peak - 2 && p.ca < p.pa) {
    const ageF = p.age <= 18 ? 1.25 : p.age <= 21 ? 1.1 : p.age <= 23 ? 0.8 : 0.5; const perF = p.per === 'professional' ? 1.25 : p.per === 'temperamental' ? 0.85 : 1;
    const g = (p.pa - p.ca) * 0.026 * ageF * perF * env * (0.45 + played * 0.75) * rf(0.5, 1.5);
    setCa(p, Math.min(p.pa, p.ca + g));
  } else if (p.age > peak) {
    const over = p.age - peak; const d = (0.05 + over * 0.05) * (p.per === 'professional' ? 0.7 : 1) * rf(0.4, 1.5) * (1.25 - env * 0.2); setCa(p, p.ca - d); p.pa = Math.max(p.ca, p.pa - d);
  }
}
export const avgRating = (p: Player) => (p.st.ap ? p.st.rs / p.st.ap : 0);

/** Everything a player has done for his current club. Older careers did not keep all of it, so the rest is worked out from past seasons. */
export function clubTotals(p: Player) {
  const h = p.here; if (h.rs !== undefined) return { ap: h.ap, g: h.g, as: h.as, cs: h.cs ?? 0, yc: h.yc ?? 0, rc: h.rc ?? 0, rs: h.rs, from: h.from }; const z = { ap: h.ap, g: h.g, as: h.as, cs: 0, yc: 0, rc: 0, rs: 0, from: undefined as number | undefined }; if (!h.ap) return z;
  const past = (p.hist ?? []).filter((x) => x.s >= h.since), n = past.reduce((a, x) => a + x.ap, 0), k = p.st.ap ? Math.max(0, Math.min(1, (h.ap - n) / p.st.ap)) : 0; const seen = n + p.st.ap * k;
  return { ...z, cs: Math.round(p.st.cs * k), yc: Math.round(p.st.yc * k), rc: Math.round(p.st.rc * k), rs: seen ? ((past.reduce((a, x) => a + x.r * x.ap, 0) + p.st.rs * k) / seen) * h.ap : 0, from: n > 0 || seen < h.ap ? S.s : undefined };
}
