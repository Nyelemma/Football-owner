import type { Player, Recommendation, ScoutBrief } from './types';
import { S, abs, club, clubName, clamp, me, money, my, myTier, squadOf, tierOf } from './ctx';
import { FORMATIONS, inWindow, POS_NAME } from './data';
import { staffQ } from './finance';
import { valueOf } from './players';
import { clubPrice, demands, firstTeam, interest, knowledge, loanable, loanFee, scouted, wageRoom } from './transfers';
import { mail } from './news';

export const BRIEFS: Record<ScoutBrief['want'], { name: string; desc: string }> = {
  now: { name: 'Improve the first team', desc: 'Players better than the ones you have, ready to play now.' },
  future: { name: 'Young talent', desc: 'Aged 21 or under, with room to grow past your first team.' },
  value: { name: 'Bargains', desc: 'Free agents and transfer-listed players worth having at the price.' },
  loan: { name: 'Loans', desc: 'Players you could borrow until the end of the season.' },
};
export const chiefScout = () => my().staff.find((x) => x.role === 'scout');
export const brief = (): ScoutBrief => my().brief ?? { want: 'now', pos: '' };
const mid = (r: [number, number]) => (r[0] + r[1]) / 2;
/** Weeks before the scouts can start another search. */
export const searchWait = () => Math.max(0, (my().recsAt ?? -99) + 2 - abs());
export const transferLeft = () => Math.max(0, Math.min(my().budget.transfer - my().budget.spent, me().bal));

/** The player who would lose his place, for each position in the manager's formation. */
function holders(): Record<string, Player | null> {
  const f = FORMATIONS[me().mgr.form] ?? FORMATIONS['4-4-2'], out: Record<string, Player | null> = {}; const sq = firstTeam().filter((p) => p.loan?.from !== S.me);
  for (const pos of new Set(f)) { const n = f.filter((x) => x === pos).length; out[pos] = sq.filter((p) => p.pos === pos).sort((a, b) => b.ca - a.ca)[n - 1] ?? null; } return out;
}
export const upFront = (p: Player, want = brief().want) => (want === 'loan' ? loanFee(p) : (p.club ? clubPrice(p) : 0) + demands(p).sign);

/** What the chief scout would put in front of the owner today. He works from what he believes, so a better scout is right more often. */
export function findTargets(n: number, b = brief()): Recommendation[] {
  const H = holders(), low = Math.min(...firstTeam().map((p) => p.ca), 99), money0 = transferLeft(), room = wageRoom(), out: { p: Player; v: number; why: string }[] = [];
  const judge = (p: Player): { v: number; why: string } | null => {
    const h = H[p.pos], line = h?.ca ?? low - 2, k = scouted(p), ca = mid(k.ca), pa = mid(k.pa), gain = ca - line; const than = h ? h.name : ''; const better = than ? `Better than ${than}` : `You have nobody else at ${POS_NAME[p.pos].toLowerCase()}`;
    if (b.want === 'now') return gain < 1 ? null : { v: gain + (pa - ca) * 0.15 - (p.age > 30 ? 2 : 0), why: `${better}, and ready to play now.` };
    if (b.want === 'future') return pa - line < 2 ? null : { v: (pa - line) + (ca - line) * 0.25, why: than ? `Not there yet, but could overtake ${than}.` : 'Could grow into a place we need to fill.' };
    if (b.want === 'value') { if (p.club && p.list !== 'sale') return null; return gain < -1.5 ? null : { v: gain + (p.club ? clamp(1 - clubPrice(p) / Math.max(1, valueOf(p)), 0, 0.5) * 6 : 2), why: `${p.club ? `${clubName(p.club)} want to sell` : 'No fee to pay'}. ${gain >= 1 ? `${better}.` : 'He would add depth.'}` }; }
    return gain < 0.5 ? null : { v: gain, why: `${better}, with no long contract.` };
  };
  for (const p of Object.values(S.players)) {
    if (p.club === S.me || p.youth || p.loan || !(p.pos in H) || (b.pos && p.pos !== b.pos) || (my().talks[p.id] ?? 0) > abs()) continue; if (b.want === 'future' ? p.age > 21 : p.age > 34) continue; if (b.want === 'loan' ? !loanable(p) || myTier() - tierOf(club(p.club)) > 3 : p.club && squadOf(p.club).length <= 17) continue;
    const j = judge(p); if (j) out.push({ p, ...j });
  }
  out.sort((x, y) => y.v - x.v); const got: Recommendation[] = [], per: Record<string, number> = {}; const cap = b.pos ? n : 2, seen = clamp(62 + staffQ('scout') * 1.8, 0, 96); let looked = 0;
  for (const { p } of out) {
    if (got.length >= n || looked > 120) break; if ((per[p.pos] ?? 0) >= cap || (b.want !== 'loan' && !interest(p).ok)) continue; const h = H[p.pos]; looked++;
    if (b.want === 'loan') { if (loanFee(p) > me().bal || p.wage * 0.6 > Math.max(room, h?.wage ?? 0)) continue; }
    else { const d = demands(p); if (d.wage > Math.max(room, h?.wage ?? 0) || (p.club && clubPrice(p) > money0) || upFront(p, b.want) + d.agent > me().bal) continue; }
    // the closer look: he only recommends the player if the case still stands
    const was = my().know[p.id]; my().know[p.id] = Math.max(knowledge(p), seen); const j = judge(p); if (!j) { if (was === undefined) delete my().know[p.id]; else my().know[p.id] = was; continue; }
    per[p.pos] = (per[p.pos] ?? 0) + 1; got.push({ pid: p.id, club: p.club, why: j.why, want: b.want });
  } return got;
}
export const recCount = () => 3 + Math.floor(staffQ('scout', 2) / 6);
/** Recommendations that still make sense: he has not moved, and would still come. */
export const recs = (): Recommendation[] => (my().recs ?? []).filter((r) => { const p = S.players[r.pid]; return p && p.club === r.club && p.club !== S.me && !p.loan && (r.want === 'loan' ? loanable(p) : interest(p).ok); });
export function askScout(b: ScoutBrief): string | null {
  if (!chiefScout()) return 'You have no chief scout.'; const w = searchWait(); if (w) return `The scouts are still travelling. Ask again in ${w} week${w > 1 ? 's' : ''}.`; my().brief = b; my().recs = findTargets(recCount(), b); my().recsAt = abs(); return null;
}
/** Runs every week. He reports before each window opens and once a month while it is open. */
export function tickScout(w: number): void {
  const c = chiefScout(); if (!c) { my().recs = undefined; return; } if (![0, 4, 8, 25, 29, 47].includes(w)) return; const had = new Set(recs().map((r) => r.pid)); const l = findTargets(recCount()); my().recs = l; const fresh = l.filter((r) => !had.has(r.pid)); if (!fresh.length) return;
  const line = (r: Recommendation) => { const p = S.players[r.pid]; return `${p.name} (${p.pos}, ${p.age}, ${p.club ? `${clubName(p.club)}, ${r.want === 'loan' ? 'loan' : `about ${money(clubPrice(p))}`}` : 'free agent'})`; };
  mail('Chief scout', `${c.name} recommends ${fresh.length === 1 ? S.players[fresh[0].pid].name : `${fresh.length} players`}`, `${fresh.map(line).join('; ')}. ${inWindow(w + 1) ? 'All of them fit the budget and are open to a move.' : 'The window is not open yet, but it is worth planning for.'}`, 'transfers/scouting', w === 25 || w === 47 ? 'high' : undefined);
}
