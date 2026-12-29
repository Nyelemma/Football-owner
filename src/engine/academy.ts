import type { Player } from './types';
import { S, chance, clamp, gauss, me, money, my, myTier, nice, rf, ri, squadOf } from './ctx';
import { TIERS } from './data';
import { develop, makePlayer, roundWage, wageFor } from './players';
import { canPay, spend, staffQ, styleLvl } from './finance';
import { mod } from './matchday';
import { removeFrom } from './clubs';
import { decide, mail, news } from './news';

export const youths = () => squadOf(S.me).filter((p) => p.youth);
export function academyScore(): number { const y = my().youth; return mod('academy') * 1.5 + y.recruit * 0.85 + y.scouting * 0.6 + staffQ('academy', 1) * 0.26 + (my().programmes.includes('schools') ? 0.7 : 0) + S.owner.style.youth * 0.012; }
export function devEnv(youth: boolean): number { const y = my().youth; const base = youth ? 0.5 + mod('academy') * 0.09 + staffQ('academy', 0) * 0.027 : 0.5 + mod('training') * 0.09 + staffQ('coach', 0) * 0.026; return (base + (my().noMgr ? 0 : (me().mgr.dev - 8) * 0.014) + y.science * 0.04) * (youth && styleLvl('youth') >= 2 ? 1.15 : 1); }
export function intake(): Player[] {
  const q = academyScore(), t = TIERS[myTier()]; const n = clamp(Math.round(4 + q * 0.18 + rf(-1, 1.5)), 3, 9); const golden = chance(0.03 + q * 0.004); const room = Math.max(0, 26 - youths().length); const list: Player[] = [];
  for (let i = 0; i < Math.min(n, room); i++) { const pa = clamp(t.ability - 7.5 + q * 0.62 + gauss() * 5 + (golden ? 6 : 0) + (chance(0.05) ? 7 : 0) + (styleLvl('youth') >= 1 ? 2 : 0) + mod('academy') * 0.4, 34, 95); const age = ri(15, 17); const p = makePlayer({ ca: pa - rf(13, 22) + (age - 15) * 1.6, pa, age, tier: myTier(), club: S.me, youth: true }); p.wage = 0; p.exp = S.s + 2; p.here.since = S.s; me().squad.push(p.id); list.push(p); }
  const best = [...list].sort((a, b) => b.pa - a.pa)[0]; news({ cat: 'academy', mine: true, title: golden ? `Golden generation at ${me().name}` : `${list.length} youngsters join ${me().name} academy`, body: best ? `${best.name}, ${best.age}, is the pick of the group according to the coaches.` : 'The academy is full, so nobody new could join.', big: golden }); mail('Head of academy', `This year’s intake: ${list.length} players`, best ? `I would keep an eye on ${best.name}. ${golden ? 'I have not seen a group this good in years.' : 'There is work to do with the others.'}` : 'We had no room for new players. Release or promote someone before next March.', 'academy'); return list;
}
export const promoteWage = (p: Player) => Math.max(roundWage(wageFor(p.ca) * 0.85), roundWage(wageFor(TIERS[myTier()].ability - 11)));
export function promote(id: number, years = 3): string | null { const p = S.players[id]; if (!p?.youth) return 'Not an academy player.'; if (squadOf(S.me).filter((x) => !x.youth).length >= 32) return 'The first-team squad is full (32).'; p.youth = false; delete p.youth; p.wage = promoteWage(p); p.exp = S.s + years; p.role = 'prospect'; p.mor = 85; S.owner.style.youth = clamp(S.owner.style.youth + 2.2, 0, 100); my().exPlayers; news({ cat: 'academy', mine: true, title: `${p.name} signs first professional deal`, body: `The ${p.age}-year-old academy graduate has joined the ${me().name} first team.`, pid: p.id }); p.grad = S.me; return null; }
export function releaseYouth(id: number): void { const p = S.players[id]; if (!p) return; removeFrom(me(), id); p.club = 0; p.exp = S.s - 1; delete p.youth; if (p.ca < 40) delete S.players[id]; }
export function monthlyYouth(): void { const e = devEnv(true); for (const p of youths()) { develop(p, e, 0.75); p.fit = 100; } }
export function youthDeadlines(): void { const old = youths().filter((p) => p.age >= 19); if (old.length > 2) { decide({ kind: 'youthall', data: { s: S.s }, title: `${old.length} players are too old for the academy`, body: `${listOf(old.map((p) => p.name))} have turned 19. Each needs a professional contract or has to leave.`, from: 'Head of academy', def: 'best', weeks: 6, link: 'academy', choices: [{ id: 'best', label: 'Sign the best, release the rest', note: 'The head of academy chooses', tone: 'good' }, { id: 'each', label: 'Let me decide one by one' }, { id: 'none', label: 'Release them all' }] }); return; } old.forEach(askYouth); }
export const askYouth = (p: Player): void => { decide({ kind: 'youth19', data: { pid: p.id }, title: `${p.name} is too old for the academy`, body: `He turns ${p.age} this year. Give him a professional contract at ${money(promoteWage(p))} a week or let him go.`, from: 'Head of academy', def: 'release', weeks: 4, link: 'academy', choices: [{ id: 'promote', label: 'Give him a contract', note: `Three years, ${money(promoteWage(p))} a week`, tone: 'good' }, { id: 'release', label: 'Release him' }] }); };
export function keepBest(): { up: string[]; out: string[] } { const up: string[] = [], out: string[] = []; for (const p of youths().filter((x) => x.age >= 19).sort((x, y) => y.pa - x.pa)) if (p.pa >= TIERS[myTier()].ability + 1 && up.length < 3 && !promote(p.id)) up.push(p.name); else { out.push(p.name); releaseYouth(p.id); } return { up, out }; }
const YK = { recruit: { name: 'Youth recruitment', base: 9_000, desc: 'More trials and better local contacts. Raises the quality of each intake.' }, scouting: { name: 'Scouting network', base: 11_000, desc: 'Scouts across more regions. Better intakes and more accurate reports.' }, science: { name: 'Sports science', base: 14_000, desc: 'Conditioning and analysis. Faster development and fewer muscle injuries.' } };
export const YOUTH_INVEST = YK; export type YKey = keyof typeof YK;
export const youthNext = (k: YKey) => { const l = my().youth[k] + 1; return l > 6 ? null : { to: l, cost: nice(YK[k].base * Math.pow(4.2, l - 1)) }; };
export function youthInvest(k: YKey): string | null { const n = youthNext(k); if (!n) return 'Already at the highest level.'; if (!canPay(n.cost)) return `You need ${money(n.cost)}.`; spend('academy', n.cost); my().youth[k] = n.to; S.owner.style.youth = clamp(S.owner.style.youth + 3, 0, 100); me().yth = clamp(me().yth + 0.7, 0, 20); return null; }

// ---------- handing the academy to its staff ----------
const firstTeamSize = () => squadOf(S.me).filter((p) => !p.youth).length;
export const academyLead = () => my().staff.find((x) => x.role === 'academy');
/** How the staff see a player: a better head of academy makes fewer mistakes. */
const judged = (p: Player) => p.pa + gauss() * clamp(5 - staffQ('academy', 0) * 0.3, 0.5, 5);
/**
 * The staff sign those who are ready or too good to lose, and let go of those who will not make it.
 * They only sign players the wage budget covers, and leave a talented player they cannot sign for the owner to decide.
 */
export function delegateYouth(deadline = false): { up: string[]; out: string[] } {
  const lv = TIERS[myTier()].ability, up: string[] = [], out: string[] = []; let room = my().budget.wage - squadOf(S.me).reduce((n, p) => n + (p.youth ? 0 : p.wage), 0);
  for (const p of [...youths()].sort((x, y) => y.ca - x.ca)) {
    const pot = judged(p), last = p.age >= 19 && deadline; const good = pot >= lv + 1; const ready = p.age >= 17 && p.ca >= lv - 5 && pot >= lv - 1;
    if (ready || (last && good)) { const w = promoteWage(p); if (w <= room && firstTeamSize() < 28 && !promote(p.id)) { room -= w; up.push(p.name); } continue; }
    if (last ? !good : p.age >= 18 && pot < lv - 9) { out.push(p.name); releaseYouth(p.id); }
  }
  return { up, out };
}
/** Improves the cheapest area when it takes only a small part of the club's cash. */
export function delegateYouthSpend(): string | null {
  if (my().crisis || me().bal <= 0) return null; const k = (Object.keys(YK) as YKey[]).filter((x) => youthNext(x)).sort((x, y) => youthNext(x)!.cost - youthNext(y)!.cost)[0]; if (!k) return null; const c = youthNext(k)!.cost; if (c > me().bal * 0.08) return null; return youthInvest(k) ? null : `${YK[k].name} for ${money(c)}`;
}
export const listOf = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0] ?? '');
export function runAcademy(deadline = false): string {
  const r = S.settings.autoYouth ? delegateYouth(deadline) : { up: [], out: [] }; const sp = S.settings.autoYouthSpend && !deadline ? delegateYouthSpend() : null;
  const t = [r.up.length && `Signed for the first team: ${listOf(r.up)}.`, r.out.length && `Released: ${listOf(r.out)}.`, sp && `Invested in ${sp[0].toLowerCase()}${sp.slice(1)}.`].filter(Boolean).join(' '); if (t) mail(academyLead()?.name ?? 'Academy coaches', 'Academy update', t, 'academy'); return t;
}
