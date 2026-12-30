import type { Ambition, Rival } from './types';
import { S, clamp, clubName, hash, me, money, my, myTier, nice, pick, rf, tierOf } from './ctx';
import { DIVS, TIERS } from './data';
import { profit, totalDebt, valuation } from './finance';
import { posOf } from './competitions';
import { personName } from './players';
import { allTime } from './history';
import { legacyScore } from './career';
import { netWorth } from './wealth';
import { decide, mail, news } from './news';

// ---------- five-year ambitions ----------
export const YEARS = 5;
const grads = () => Object.values(S.players).filter((p) => p.club === S.me && p.grad === S.me && p.here.ap >= 50).length;
const cleanRun = () => { let n = 0; for (const f of [...my().fin.seasons].reverse()) { if (profit(f) < 0) break; n++; } return n; };
const place = (t: number) => ['the Premier League', 'the Championship', 'League One', 'League Two', 'the National League', 'the sixth tier'][t] ?? `level ${t + 1}`;
export function ambitionOptions(): Omit<Ambition, 's' | 'end'>[] {
  const t = myTier(), l: Omit<Ambition, 's' | 'end'>[] = []; const add = (kind: string, title: string, target: number, from: number, pts: number) => l.push({ kind, title, target, from, pts });
  if (t > 0) { const to = Math.max(0, t - (t > 2 ? 2 : 1)); add('tier', `Reach ${place(to)}`, to, t, 70 + (5 - Math.min(5, to)) * 18); } else add('title', 'Win the Premier League', 1, my().trophies.filter((x) => x.id === 'league0').length, 180);
  add('trophies', `Win ${t > 1 ? 'two' : 'three'} trophies`, t > 1 ? 2 : 3, S.owner.trophies, t > 1 ? 70 : 120); const v = valuation(); add('value', `Make the club worth ${money(nice(v * 2.5))}`, nice(v * 2.5), v, 80); add('home', 'Have five academy graduates with 50 appearances', 5, grads(), 90);
  add('clean', 'Make a profit three seasons running', 3, 0, 60); if (me().cap < 60_000) { const c = Math.round((me().cap * 1.7) / 500) * 500 + 500; add('cap', `Grow the ground to ${c.toLocaleString('en-GB')} places`, c, me().cap, 80); }
  const first = l.shift()!; const done = new Set((S.owner.ambs ?? []).slice(-1).map((a) => a.kind)); const rest = l.filter((a) => !done.has(a.kind)).sort((a, b) => hash(S.s, a.kind.length, a.target) - hash(S.s, b.kind.length, b.target)); return [first, ...rest].slice(0, 4);
}
export function ambitionNow(a: Pick<Ambition, 'kind' | 'target' | 'from' | 's'>): { v: number; txt: string; ok: boolean } {
  switch (a.kind) {
    case 'tier': { const t = myTier(); return { v: clamp((a.from - t) / Math.max(1, a.from - a.target), 0, 1), txt: t <= a.target ? 'You are there' : `${t - a.target} promotion${t - a.target > 1 ? 's' : ''} away`, ok: t <= a.target }; }
    case 'title': { const n = my().trophies.filter((x) => x.id === 'league0').length - a.from; return { v: clamp(n, 0, 1), txt: n > 0 ? 'Champions' : 'Not yet', ok: n > 0 }; }
    case 'trophies': { const n = S.owner.trophies - a.from; return { v: clamp(n / a.target, 0, 1), txt: `${Math.max(0, n)} of ${a.target}`, ok: n >= a.target }; }
    case 'value': { const v = valuation(); return { v: clamp((v - a.from) / Math.max(1, a.target - a.from), 0, 1), txt: `${money(v)} today`, ok: v >= a.target }; }
    case 'home': { const n = grads(); return { v: clamp(n / a.target, 0, 1), txt: `${n} of ${a.target}`, ok: n >= a.target }; }
    case 'clean': { const n = Math.min(cleanRun(), S.s - a.s); return { v: clamp(n / a.target, 0, 1), txt: `${n} of ${a.target} seasons`, ok: n >= a.target }; }
    case 'cap': return { v: clamp((me().cap - a.from) / Math.max(1, a.target - a.from), 0, 1), txt: `${me().cap.toLocaleString('en-GB')} places today`, ok: me().cap >= a.target };
  } return { v: 0, txt: '', ok: false };
}
export function setAmbition(kind: string): string | null { if (S.owner.amb) return 'You already have an ambition.'; const o = ambitionOptions().find((x) => x.kind === kind); if (!o) return 'That is no longer on offer.'; S.owner.amb = { ...o, s: S.s, end: S.s + YEARS - 1 }; return null; }
export function askAmbition(): void { const told = (S.told ??= {}); if (S.owner.amb || S.s - (told.ambition ?? -9) < 3) return; told.ambition = S.s; const l = ambitionOptions().slice(0, 3); decide({ kind: 'ambition', data: { s: S.s }, title: 'What do you want to achieve in five years?', body: 'Pick something to aim for. Getting there raises your reputation and your place in the Hall of Fame. Falling short costs a little of both.', from: 'You', def: 'later', weeks: 6, link: 'career', choices: [...l.map((a) => ({ id: a.kind, label: a.title, note: `${a.pts} legacy points` })), { id: 'later', label: 'Take each season as it comes' }] }); }
export function tickAmbition(end = false): void {
  const a = S.owner.amb; if (!a) return; if (a.s < my().joined && a.kind !== 'trophies') { delete S.owner.amb; if (S.told) delete S.told.ambition; return; } const ok = ambitionNow(a).ok; if (!ok && !(end && S.s >= a.end)) return; delete S.owner.amb; (S.owner.ambs ??= []).push({ ...a, done: ok, at: S.s }); S.owner.rep = clamp(S.owner.rep + (ok ? 6 : -3), 0, 100);
  if (ok) { news({ cat: 'club', mine: true, big: true, title: `${S.owner.name} keeps a promise`, body: `The five-year ambition has been achieved: ${a.title[0].toLowerCase()}${a.title.slice(1)}.` }); mail('Career', `Ambition achieved: ${a.title}`, `You earn ${a.pts} legacy points. You can choose a new ambition on your career page.`, 'career', 'high'); } else mail('Career', `Ambition missed: ${a.title}`, 'Five years have gone. You can choose a new ambition on your career page.', 'career');
}
export const ambitionPoints = () => (S.owner.ambs ?? []).filter((a) => a.done).reduce((x, a) => x + a.pts, 0);

// ---------- rival owners ----------
const LINE = ['Made a fortune in haulage', 'Fourth generation of a brewing family', 'Sold a software company at thirty', 'Owns half the high street', 'Former player turned property investor', 'Runs a chain of gyms', 'Keeps a very close eye on the accounts', 'Never misses an away match'];
export function ensureRivals(): void {
  const l = (S.rivals ??= []).filter((r) => S.clubs[r.club] && r.club !== S.me && !S.clubs[r.club].ab && !S.empire.clubs.some((o) => o.world === r.club)); S.rivals = l; if (l.length >= 5) return;
  const used = new Set(l.map((r) => r.club)); const near = Object.values(S.clubs).filter((c) => !c.ab && c.id !== S.me && c.id !== me().rival && !used.has(c.id) && !S.empire.clubs.some((o) => o.world === c.id) && Math.abs(tierOf(c) - myTier()) <= 1).sort((a, b) => Math.abs(a.rep - me().rep - 4) - Math.abs(b.rep - me().rep - 4)).slice(0, 24); const mine = legacyScore();
  const add = (club: number) => { used.add(club); l.push({ name: personName(5).name, club, line: LINE[(l.length * 3 + club) % LINE.length], v: Math.round(60 + mine * rf(0.55, 1.45)), last: 0 }); }; if (S.clubs[me().rival] && !S.clubs[me().rival].ab && !used.has(me().rival)) add(me().rival); while (l.length < 5 && near.length) { const c = pick(near); near.splice(near.indexOf(c), 1); add(c.id); }
}
/** Once a season: what each rival owner achieved, using their club's real results. Call before promotion is applied. */
export function seasonRivals(mv: Record<number, number>): void {
  ensureRivals(); const before = rivalTable().findIndex((x) => x.me); for (const r of S.rivals!) { const c = S.clubs[r.club], d = DIVS[c.div], pos = posOf(c); const to = mv[c.id]; let n = 8 + (d.size - pos) * 0.7 + (7 - d.tier) * 3; if (pos === 1) n += 70; if (to !== undefined && DIVS[to].tier < d.tier) n += 45; if (to !== undefined && DIVS[to].tier > d.tier) n -= 25; r.last = Math.round(n); r.v += r.last; c.bal += TIERS[d.tier].cash * 0.35; if (c.big !== undefined) c.big = clamp(c.big + 0.8, 1, 97); }
  const t = rivalTable(), now = t.findIndex((x) => x.me); if (now < before) mail('Career', `You have moved above ${t[now + 1].name}`, `The owner of ${t[now + 1].club} is now behind you in the owners’ table.`, 'career/rivals'); else if (now > before) mail('Career', `${t[now - 1].name} has moved above you`, `${t[now - 1].club} had the better year. See the owners’ table on your career page.`, 'career/rivals');
}
export function rivalTable(): { name: string; club: string; id: number; line: string; v: number; last: number; me: boolean }[] { return [...(S.rivals ?? []).filter((r) => r.club !== S.me).map((r: Rival) => ({ name: r.name, club: clubName(r.club), id: r.club, line: r.line, v: Math.round(r.v), last: r.last, me: false })), { name: S.owner.name, club: me().name, id: S.me, line: 'You', v: legacyScore(), last: 0, me: true }].sort((a, b) => b.v - a.v); }

// ---------- records to chase ----------
export interface Chase { label: string; now: string; best: string; v: number }
export function chase(): Chase[] {
  const m = my(), r = m.records, out: Chase[] = []; const row = S.divs[me().div]?.rows.find((x) => x.id === S.me); const run = form(); const add = (label: string, now: string, best: string, v: number) => out.push({ label, now, best, v: clamp(v, 0, 1) });
  if (r.unbeaten) add('Longest unbeaten run', `${run.unbeaten} now`, `Record ${r.unbeaten.val}`, run.unbeaten / Math.max(1, r.unbeaten.val)); if (r.wins) add('Most wins in a row', `${run.wins} now`, `Record ${r.wins.val}`, run.wins / Math.max(1, r.wins.val)); if (r.points && row) add('Most points in a season', `${row.pts} so far`, `Record ${r.points.val}`, row.pts / r.points.val);
  const all = allTime(); const num = (n: number, u: string) => `${n} ${n === 1 ? u.slice(0, -1) : u}`; for (const [k, label, unit] of [['g', 'Club record goalscorer', 'goals'], ['ap', 'Most appearances', 'games']] as const) { const s = [...all].sort((a, b) => b[k] - a[k]); if (!s[0]?.[k]) continue; const c = s.find((x) => x.now && x !== s[0]); if (s[0].now || !c) add(label, `${s[0].n}, ${num(s[0][k], unit)}`, s[0].now ? 'Still adding to it' : 'Record', 1); else add(label, `${c.n}, ${c[k]}`, `${s[0].n}, ${num(s[0][k], unit)}`, c[k] / s[0][k]); }
  if (r.att) add('Biggest home crowd', `Ground holds ${me().cap.toLocaleString('en-GB')}`, `Record ${r.att.val.toLocaleString('en-GB')}`, Math.min(1, me().cap / r.att.val)); return out;
}
/** Current runs, from the newest result backwards. */
export function form(): { unbeaten: number; wins: number } { let unbeaten = 0, wins = 0, u = true, w = true; for (let i = S.myResults.length - 1; i >= 0 && (u || w); i--) { const x = S.myResults[i]; if (x.gf < x.ga) u = false; if (x.gf <= x.ga) w = false; if (u) unbeaten++; if (w) wins++; } return { unbeaten, wins }; }
void netWorth; void totalDebt;
