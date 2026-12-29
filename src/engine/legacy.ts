import type { GameState, OwnedClub, Player, Pos, Row, StyleKey } from './types';
import { S, avg, clamp, club, me, money, my, nice, setState, squadOf, uid } from './ctx';
import { CRESTS, DIVS, LEGACY_KITS, TIERS } from './data';
import { fillSquad, rating, shortName } from './clubs';
import { drawCups, playCups, playRound, slots, startCups, startLeagues } from './competitions';
import { makePlayer, roundWage, setCa, wageFor } from './players';
import { adoptClub, startWorld } from './newgame';
import { blankSeason } from './finance';
import { makeStaff } from './staff';
import { clubValue } from './empire';
import { mail, news } from './news';

/**
 * Careers from the original game (save versions 1–14) are converted into a new world.
 * Every read is defensive: old saves were migrated many times and fields can be missing.
 * The original text in localStorage is never changed or removed.
 */
type Raw = Record<string, any>;
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = '') => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 40) : d);
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const POSMAP: Record<string, Pos> = { GK: 'GK', DF: 'CB', MF: 'CM', FW: 'ST', RB: 'RB', LB: 'LB', RWB: 'RB', LWB: 'LB', CB: 'CB', CDM: 'DM', DM: 'DM', CM: 'CM', CAM: 'AM', AM: 'AM', RM: 'RW', LM: 'LW', RW: 'RW', LW: 'LW', CF: 'ST', ST: 'ST' };
const PER: Record<string, Player['per']> = { leader: 'leader', loyal: 'loyal', big_game: 'bigGame', mercenary: 'mercenary', ambitious: 'ambitious', professional: 'professional', temperamental: 'temperamental' };
const BADGE: Record<string, string> = { classic: 'crowned-lion', shield: 'crowned-shield', roundel: 'roundel-star', stripes: 'royal-stripes-badge', monogram: 'monogram-rose', wings: 'eagle-wings' };
const hex = (v: unknown, d: string) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);

export interface LegacyInfo { club: string; league: string; season: number; cash: number }
export function legacyInfo(raw: Raw): LegacyInfo { return { club: str(raw.clubName, 'Your club'), league: DIVS[divOf(raw)].name, season: Math.max(1, Math.round(num(raw.season, 1))), cash: Math.round(num(raw.cash)) }; }
export const looksLegacy = (raw: unknown): raw is Raw => !!raw && typeof raw === 'object' && 'clubName' in raw && 'leagueIndex' in raw && !('divs' in raw);
const divOf = (raw: Raw) => clamp(Math.round(num(raw.leagueIndex, 5)), 0, 6);
const top = (sq: any[]) => { const o = arr(sq).map((p) => num(p?.ovr, 50)).sort((a, b) => b - a).slice(0, 14); return o.length ? avg(o) : 0; };

function convert(p: Raw, base: number, mid: number, tier: number, clubId: number, season: number): Player {
  const pos = POSMAP[String(p.pos)] ?? 'CM'; const ca = clamp(base + (num(p.ovr, mid) - mid) * 0.55, base - 11, base + 11); const age = clamp(Math.round(num(p.age, 25)), 16, 40);
  const n = makePlayer({ pos, age, ca, tier, club: clubId }); setCa(n, ca); n.name = str(p.name, n.name); n.per = PER[p.personality] ?? n.per; n.mor = clamp(num(p.morale, 65), 20, 95); n.wage = roundWage(wageFor(n.ca)); n.exp = Math.max(season, Math.round(num(p.contractEndSeason, season + 1)));
  const ap = num(p.lApps) + num(p.cApps) + num(p.fApps), g = num(p.lGoals) + num(p.cGoals) + num(p.fGoals), as = num(p.lAssists) + num(p.cAssists) + num(p.fAssists); if (ap) { n.st.ap = ap; n.st.g = g; n.st.as = as; n.st.rs = num(p.lRatingSum, ap * 6.6) + num(p.cRatingSum); n.here = { ...n.here, ap, g, as, since: Math.max(1, season - 1) }; } return n;
}

export function importLegacy(raw: Raw, seed = Math.floor(num(raw.seed, 1))): GameState {
  if (!looksLegacy(raw)) throw new Error('This is not a career from the original game.');
  const season = clamp(Math.round(num(raw.season, 1)), 1, 200), di = divOf(raw), tier = DIVS[di].tier, startYear = Math.round(num(raw.seasonStartYear, 2024 + season));
  startWorld(seed || 1, startYear - (season - 1), false); S.s = season; for (const p of Object.values(S.players)) { p.exp += season - 1; p.here.since += season - 1; } for (const c of Object.values(S.clubs)) if (c.mgr) c.mgr.exp += season - 1;
  const d = S.divs[di]; const t = TIERS[tier]; const table = arr(raw.table); const others = table.filter((x) => !x?.isPlayer); const meRow = table.find((x) => x?.isPlayer);
  const pool = d.rows.map((r) => S.clubs[r.id]); const mine = pool[0]; const ids: Record<string, number> = {}; if (meRow) ids[meRow.id] = mine.id;
  const squads = others.filter((o) => arr(o.squad).length >= 11); const mid = squads.length ? avg(squads.map((o) => top(o.squad))) : top(raw.squad) || 55; const base = t.ability + 0.8;
  // ---- the division you were playing in
  others.slice(0, pool.length - 1).forEach((o, i) => {
    const c = pool[i + 1]; ids[o.id] = c.id; const clash = Object.values(S.clubs).find((x) => x !== c && x.name === o.name); if (clash) clash.name = c.name; c.name = str(o.name, c.name); c.short = shortName(c.name); c.nick = c.nick || '';
    if (arr(o.squad).length >= 11) { for (const id of c.squad) delete S.players[id]; c.squad = arr(o.squad).slice(0, 25).map((p) => convert(p, base, mid, tier, c.id, season).id); const gap = 20 - c.squad.length; if (gap > 0) fillSquad(c, t.ability - 3, tier, gap); c.rep = clamp(t.repBase + (rating(c) - base) * 1.5, 1, 98); }
  });
  // ---- your club
  for (const id of mine.squad) delete S.players[id]; mine.squad = []; const twin = Object.values(S.clubs).find((x) => x !== mine && x.name === raw.clubName); if (twin) twin.name = mine.name;
  mine.name = str(raw.clubName, 'My Club'); mine.short = shortName(mine.name); mine.ground = str(raw.stadiumName, `${mine.name} Ground`); const c1 = hex(raw.clubColorPrimary, '#0d3b66'), c2 = hex(raw.clubColorSecondary, '#ffffff'); const crest = BADGE[raw.clubBadgeId] ?? raw.clubBadgeId;
  mine.badge = { ...(CRESTS.includes(crest) ? { img: crest } : {}), shape: 'shield', pattern: 'plain', emblem: 'ball', c1, c2, c3: c2 }; mine.home = LEGACY_KITS[raw.clubKitId] ?? { pattern: 'plain', c1, c2, c3: c2 }; mine.away = { pattern: 'plain', c1: mine.home.c2, c2: mine.home.c1, c3: mine.home.c1 };
  mine.squad = arr(raw.squad).filter((p) => p && !p.onLoan).map((p) => convert(p, base, mid, tier, mine.id, season).id); if (mine.squad.length < 18) fillSquad(mine, t.ability - 1, tier, 20 - mine.squad.length);
  mine.rep = clamp(t.repBase + (num(raw.reputation, 35) - 35) * 0.16, 1, 98); mine.fans = Math.round(clamp(num(raw.fanBase, t.gate * 2.5), t.gate * 0.8, t.gate * 9)); mine.hist = []; mine.honours = [];
  // ---- the season so far: your division's real results, the other divisions played up to the same week
  startLeagues(); const rounds = arr(raw.leagueRounds); const map = (x: any): [number, number] | null => (ids[x?.home] && ids[x?.away] ? [ids[x.home], ids[x.away]] : null);
  const conv = rounds.map((r) => arr(r).map(map).filter(Boolean) as [number, number][]); const okRounds = conv.length === d.rounds.length && conv.every((r) => r.length === pool.length / 2); const idx = clamp(Math.round(num(raw.leagueRoundIndex)), 0, conv.length);
  const live = okRounds && raw.seasonPhase === 'competitive' && idx > 0 && idx < conv.length; S.me = 0; startCups(); drawCups(5);
  if (okRounds && (live || idx === 0)) d.rounds = conv;
  if (live) {
    d.rows = table.filter((x) => ids[x.id]).map((x): Row => ({ id: ids[x.id], p: num(x.played), w: num(x.won), d: num(x.drawn), l: num(x.lost), gf: num(x.goalsFor), ga: num(x.goalsAgainst), pts: num(x.points), ded: 0 })); d.done = idx;
    const sl = slots(d.rounds.length); let week = sl.findIndex((x) => x.wk === idx || x.mid === idx); if (week < 5) week = 5;
    for (let w = 5; w < week; w++) { S.w = w; for (const o of S.divs) { if (o === d) continue; const q = slots(o.rounds.length)[w]; if (q?.mid != null) playRound(o, q.mid, true); } playCups(w); for (const o of S.divs) { if (o === d) continue; const q = slots(o.rounds.length)[w]; if (q?.wk != null) playRound(o, q.wk, false); } drawCups(w + 1); }
    S.w = week;
  }
  S.news = []; S.inbox = []; S.reports = []; S.myResults = []; S.market = []; S.decisions = [];
  // ---- the business
  S.scenario = 'legacy'; S.legacyFrom = num(raw.version, 1); S.owner.name = 'The Chairman'; S.owner.wealth = 400_000; S.owner.rep = clamp(8 + (season - 1) * 3 + (6 - tier) * 5, 5, 85); const cash = Math.round(num(raw.cash));
  adoptClub(mine.id, { cap: Math.round(clamp(num(raw.stadiumCapacity, t.minCap), 200, 95_000)), cash, debt: Math.max(0, Math.round(num(raw.debt))), happy: clamp(num(raw.board?.fans, 60) * 0.6 + 26, 25, 90) }); const m = my(); m.fin.cur = blankSeason(S.s, cash); m.budget.transfer = nice(Math.max(0, cash) * 0.4);
  const conf = clamp(num(raw.board?.investors, 60) * 0.6 + 22, 25, 92); m.board.conf = conf; m.board.members.forEach((b) => { b.conf = conf; }); m.tickets.match = clamp(Math.round(num(raw.ticketPrice, t.price)), 1, t.price * 3); m.tickets.season = m.st.price = Math.round(m.tickets.match * 17); if (live) m.st.sold = Math.round(Math.min(me().cap * 0.4, me().fans * 0.12)); if (num(raw.atmosphere)) m.sup.atm = clamp(num(raw.atmosphere) * 0.5 + 28, 10, 95);
  const style: Record<string, StyleKey> = { youth: 'youth', spender: 'investor', underdog: 'prudent' }; if (style[raw.clubIdentity]) { S.owner.style[style[raw.clubIdentity]] = 22; m.identity = raw.clubIdentity; }
  const staff = (raw.staff ?? {}) as Raw; const roles: Record<string, string> = { head_scout: 'scout', commercial: 'commercial', dof: 'assistant' }; for (const [o, r] of Object.entries(roles)) { const x = staff[o]; if (!x?.hired) continue; const n = makeStaff(r, 4 + num(x.quality, 1) * 2.4 + (6 - tier)); n.name = str(x.name, n.name); n.exp = S.s + 1; m.staff = m.staff.filter((y) => y.role !== r); m.staff.push(n); }
  if (staff.manager?.hired && staff.manager.name) { const g = me().mgr; g.name = str(staff.manager.name, g.name); const q = clamp(5 + num(staff.manager.quality, 1) * 1.6 + (6 - tier) * 0.8, 3, 19); g.tac = Math.max(g.tac, Math.round(q)); g.mot = Math.max(g.mot, Math.round(q)); }
  importOwned(raw, m.joined);
  arr(raw.history).slice(0, 25).reverse().forEach((h) => { if (h?.text) news({ cat: 'club', mine: true, title: str(String(h.text).slice(0, 40), 'From the archive') + (String(h.text).length > 40 ? '…' : ''), body: `From your original career, week ${num(h.week)}: ${String(h.text).slice(0, 300)}` }); });
  news({ cat: 'ownership', mine: true, big: true, title: `A new era at ${mine.name}`, body: 'Your career has been carried over from the original game. The club, squad, league table, money and stadium came with it.' });
  mail('Club secretary', 'Your original career has been carried over', `${mine.name} arrive with ${money(cash)} in the bank, ${money(me().debt)} of debt, a ${me().cap.toLocaleString('en-GB')}-capacity ground and ${squadOf(mine.id).filter((p) => !p.youth).length} players. Player ratings use a new scale, so numbers look different, but the order is the same. Your original save is still stored in this browser and has not been changed.`, undefined, 'high');
  return S;
}
function importOwned(raw: Raw, since: number): void {
  for (const o of arr(raw.ownedClubs).slice(0, 8)) {
    const fr = !!o.franchise || !/League|Championship/i.test(String(o.league ?? '')) ; const base = { id: uid(), stake: 100, target: 0, bal: 0, debt: 0, policy: 'sustain' as const, pos: 0, size: 20, lastPos: '', since, mgrQ: 10, src: 'club' as const, partner: { scouting: false, development: false, commercial: false }, hist: [`${S.s}: carried over from your original career`], titles: 0 }; let n: OwnedClub;
    if (fr) { const country = /united states|mls/i.test(o.league) ? 'United States' : /japan/i.test(o.league) ? 'Japan' : 'Spain'; n = { ...base, name: str(o.name, 'Overseas club'), country: country in COUNTRY ? country : Object.keys(COUNTRY)[0], league: '', lvl: 0, lvls: 2, str: 66, fans: 18_000, yth: 9, value: 0, paid: 0 }; const k = COUNTRY[n.country]; n.lvl = /segunda|j2/i.test(`${o.league}`) ? Math.min(1, k.leagues.length - 1) : 0; n.lvls = k.leagues.length; n.league = k.leagues[n.lvl]; n.pos = 8; }
    else { const c = Object.values(S.clubs).filter((x) => !x.ab && x.div >= 5 && x.id !== S.me && !S.empire.clubs.some((y) => y.world === x.id)).sort((a, b) => b.rep - a.rep)[0]; c.name = str(o.name, c.name); c.short = shortName(c.name); n = { ...base, world: c.id, name: c.name, country: 'England', league: DIVS[c.div].name, lvl: DIVS[c.div].tier, lvls: 7, str: rating(c), fans: c.fans, yth: c.yth, value: 0, paid: 0 }; }
    n.target = n.str; n.value = clubValue(n); n.paid = n.value; S.empire.clubs.push(n);
  }
}
import { COUNTRIES as COUNTRY } from './data';
export { setState, club as _club };
