import type { Club, Division, GameState, Mine, Player } from './types';

/** The career currently loaded. The engine always works on this one object. */
export let S: GameState = null as unknown as GameState;
export const setState = (s: GameState) => { S = s; };

// ---- seeded randomness: the generator state is saved, so a career is reproducible ----
export function rnd(): number {
  S.r = (S.r + 0x6d2b79f5) | 0;
  let t = S.r;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
export const rf = (a: number, b: number) => a + rnd() * (b - a);
export const chance = (p: number) => rnd() < p;
export const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
export const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.22;
export function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function weighted<T>(items: readonly T[], w: (t: T) => number): T {
  let sum = 0; const ws = items.map((i) => { const v = Math.max(0, w(i)); sum += v; return v; });
  let r = rnd() * sum;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
/** stable pseudo-random number for display purposes: does not advance the game's generator */
export function hash(...n: number[]): number {
  let h = 2166136261;
  for (const x of n) { h ^= x; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return ((h >>> 0) % 100000) / 100000;
}

export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const avg = (a: number[]) => (a.length ? sum(a) / a.length : 0);
export const uid = () => ++S.uid;
/** 2 significant-ish rounding for prices */
export function nice(x: number): number {
  const a = Math.abs(x); if (a < 100) return Math.round(x);
  const m = Math.pow(10, Math.floor(Math.log10(a)) - 1);
  return Math.round(x / (m / 2)) * (m / 2);
}

export const club = (id: number): Club => S.clubs[id];
export const me = (): Club => S.clubs[S.me];
export const my = (): Mine => S.my;
export const player = (id: number): Player | undefined => S.players[id];
export const squadOf = (id: number): Player[] => { const c = S.clubs[id]; return c ? c.squad.map((i) => S.players[i]).filter(Boolean) : []; };
export const mySquad = () => squadOf(S.me);
export const divOf = (c: Club): Division => S.divs[c.div];
export const tierOf = (c: Club): number => (c.ab ? 0 : S.divs[c.div]?.tier ?? 6);
export const myTier = () => tierOf(me());
export const abs = (s = S.s, w = S.w) => s * 52 + w;
export const clubName = (id: number) => S.clubs[id]?.name ?? 'Free agent';

export function money(n: number, full = false): string {
  const s = n < 0 ? '−' : ''; const a = Math.abs(Math.round(n));
  if (full || a < 10_000) return `${s}£${a.toLocaleString('en-GB')}`;
  if (a < 1_000_000) return `${s}£${(a / 1000).toFixed(a < 100_000 ? 1 : 0).replace(/\.0$/, '')}k`;
  if (a < 1_000_000_000) return `${s}£${(a / 1e6).toFixed(a < 1e7 ? 2 : 1).replace(/\.?0+$/, '')}m`;
  return `${s}£${(a / 1e9).toFixed(2)}bn`;
}
export const ord = (n: number) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
export function dateOf(s: number, w: number): Date { return new Date(S.year0 + s - 1, 6, 1 + w * 7); }
export const fmtDate = (s: number, w: number) => dateOf(s, w).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
/** The real January window: 1 January to 31 January, or the Monday after when the 31st falls on a weekend (1 Feb 2027, 2 Feb 2026). */
export function january(s: number): { opens: Date; closes: Date } { const y = S.year0 + s, d = new Date(y, 0, 31).getDay(); return { opens: new Date(y, 0, 1), closes: new Date(y, 0, 31 + (d === 6 ? 2 : d === 0 ? 1 : 0)) }; }
export const dayText = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const seasonName = (s: number) => { const y = S.year0 + s - 1; return `${y}/${String((y + 1) % 100).padStart(2, '0')}`; };
export function phaseName(w: number): string {
  if (w < 5) return 'Pre-season'; if (w <= 44) return 'Season'; if (w <= 46) return 'Play-offs'; return 'Close season';
}
/** log-linear interpolation over [x, y] points */
export function curve(pts: [number, number][], x: number): number {
  if (x <= pts[0][0]) { const [a, b] = [pts[0], pts[1]]; const k = (Math.log(b[1]) - Math.log(a[1])) / (b[0] - a[0]); return Math.exp(Math.log(a[1]) + k * (x - a[0])); }
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0] || i === pts.length - 1) {
    const [a, b] = [pts[i - 1], pts[i]]; const t = (x - a[0]) / (b[0] - a[0]);
    return Math.exp(Math.log(a[1]) + (Math.log(b[1]) - Math.log(a[1])) * t);
  }
  return pts[0][1];
}
