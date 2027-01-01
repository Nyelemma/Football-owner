import type { BadgeSpec, Club, GameState, KitSpec, Mine, StyleKey } from './types';
import { ord, S, abs, chance, clamp, club, me, money, my, myTier, nice, rf, ri, setState, squadOf, tierOf, uid } from './ctx';
import { DIVS, MERCH, SCENARIOS, SLOTS, TIERS } from './data';
import { makeBoard } from './board';
import { addLoan, blankSeason, playerWages } from './finance';
import { fillSquad, makeManager, makeWorld, randomLook, shortName } from './clubs';
import { drawCups, startCups, startLeagues } from './competitions';
import { makeOffers } from './commercial';
import { newStadium, syncCap } from './stadium';
import { levelFor, makeStaff, refreshCandidates } from './staff';
import { makePlayer } from './players';
import { setObjectives } from './career';
import { clubValue, refreshTargets } from './empire';
import { mail, news } from './news';
import { clubLook, REAL, realClub, type RealClub } from './realclubs';
import { debtTerms, DROPPED, FALLEN, PHOENIX, REAL_FACTS } from './realfacts';

export const SAVE_VERSION = 21;
export interface NewClub { name: string; short: string; nick: string; ground: string; badge: BadgeSpec; home: KitSpec; away: KitSpec; region: 'N' | 'S' }
export interface NewCareer { owner: string; style: StyleKey; scenario: string; club: NewClub; seed?: number; year?: number; /** real clubs around yours (the default) or an invented country */ real?: boolean; /** name of a real club to take over instead of creating one */ take?: string }
/** Real clubs that fit each starting situation, strongest first. */
export function realChoices(scenario: string): { r: RealClub; div: number }[] {
  const all = REAL.flatMap((l, div) => [...l].sort((a, b) => b.big - a.big).map((r) => ({ r, div }))); const names = scenario === 'phoenix' ? PHOENIX : scenario === 'fallen' ? FALLEN : null; if (names) return all.filter((x) => names.includes(x.r.name));
  const d: Record<string, number[]> = { grassroots: [7, 8], nonleague: [5, 6], investor: [4], league: [0, 1, 2, 3] }; return all.filter((x) => (d[scenario] ?? []).includes(x.div));
}

export function blankState(seed: number, year: number): GameState {
  return { version: SAVE_VERSION, seed, r: seed | 0, uid: 1, s: 1, w: 0, year0: year, phase: 'playing', owner: { name: 'Chairman', rep: 10, wealth: 300_000, style: { community: 0, prudent: 0, investor: 0, youth: 0, empire: 0 }, ach: {}, legacy: 0, clubsRun: [], trophies: 0, promotions: 0, invested: 0 }, me: 0, my: null as unknown as Mine, clubs: {}, players: {}, divs: [], cups: [], empire: { clubs: [], targets: [] }, decisions: [], inbox: [], news: [], market: [], reports: [], myResults: [], winners: [], euro: { champions: [], shield: [] }, settings: { report: true, autosave: true, autoRenew: false, autoFill: true }, scenario: 'nonleague', started: new Date().toISOString() };
}
export function startWorld(seed: number, year: number, real = true): void { setState(blankState(seed, year)); makeWorld(real); const pl = S.divs[0].rows.map((r) => S.clubs[r.id]).sort((a, b) => b.rep - a.rep).map((c) => c.id); S.euro = { champions: pl.slice(0, 4), shield: pl.slice(4, 7) }; }

/** Turn any club in the pyramid into the one you run, building the detail that AI clubs do not carry. */
export function adoptClub(id: number, o: { cap?: number; cash?: number; debt?: number; happy?: number } = {}): void {
  const c = club(id), t = TIERS[tierOf(c)]; S.me = id; c.owner = 'you'; const real = S.real === 'yes' && c.big !== undefined ? REAL_FACTS[c.name] : undefined; delete c.big; if (o.cash !== undefined) c.bal = o.cash; const debt = o.debt ?? c.debt; const season = Math.round(t.price * 17);
  S.my = {
    tickets: { match: t.price, season, hosp: Math.round(t.price * 3.6) }, st: { sold: 0, price: season }, attSeason: [], lastAtt: 0, loans: [], fin: { weeks: [], seasons: [], cur: blankSeason(S.s, c.bal) }, stadium: newStadium(c.ground, o.cap ?? c.cap, Math.max(real?.built ?? 0, c.founded + ri(0, 14))),
    sponsors: [], offers: [], brandsUsed: [], merch: Object.keys(MERCH).map((k) => ({ id: k, price: MERCH[k].ref, quality: 1, sold: 0, sold52: 0, rev52: 0 })), comm: {}, commProj: [], staff: [], cands: [], mgrCands: [], candsAt: -99, youth: { recruit: tierOf(c) < 4 ? 2 : 1, scouting: tierOf(c) < 3 ? 2 : 0, science: tierOf(c) < 3 ? 1 : 0 },
    sup: { happy: o.happy ?? 60, loyal: 62, atm: 52, afford: 70, comm: 22, groups: { core: o.happy ?? 62, family: 60, casual: 56 } }, programmes: [], board: { members: makeBoard(), conf: 60, stake: 100, low: 0, meetings: [], plan: '', planS: -9 }, bids: [], short: [], know: {}, scoutQ: [], talks: {}, budget: { transfer: nice(c.bal * 0.25), wage: 0, spent: 0 }, identity: 'underdog', drift: 0, ffp: { embargo: 0, warn: 0, pts: 0 }, crisis: 0, tactic: { style: null, meddled: 0 },
    archive: [], legends: [], records: {}, trophies: c.honours.map((h) => ({ s: h.s, name: h.t, id: 'past' })), mgrHist: [], exPlayers: {}, seasonEvents: [], transfers: [], objectives: [], joined: S.s, streak: 0,
  };
  c.debt = 0; if (real) { const b = (my().stadium.built = real.built ?? my().stadium.built); my().stadium.cond = b >= 2010 ? 88 : b >= 1988 ? 76 : 62; } if (debt > 0) { const x = real ? debtTerms(debt, c.name) : { title: 'Inherited bank debt', rate: 0.065, years: 12 }; addLoan('bank', x.title, debt, x.rate, x.years); } syncCap(); my().budget.wage = nice(playerWages() * 1.12); c.mgr.exp = Math.max(c.mgr.exp, S.s + 1); c.mgr.rel = 62; c.mgr.since = S.s;
  const lv = levelFor() - 1.5; for (const r of tierOf(c) >= 6 ? ['coach', 'physio'] : tierOf(c) >= 4 ? ['assistant', 'coach', 'physio', 'scout'] : ['assistant', 'coach', 'physio', 'scout', 'commercial', 'finance', 'academy', 'operations']) { const s = makeStaff(r, lv); s.exp = S.s + ri(0, 2); my().staff.push(s); }
  for (const s of ['shirt', 'supplier', 'local1']) { makeOffers(s, 1); const of = my().offers.find((x) => x.slot === s); if (of) my().sponsors.push({ id: uid(), slot: s, brand: of.brand, sector: of.sector, annual: of.annual, exp: S.s + (s === 'supplier' ? 1 : 0), started: S.s, bonus: of.bonus, mood: 70 }); my().offers = []; } void SLOTS;
  for (const p of squadOf(id)) { p.here.since = Math.min(S.s, p.here.since); if (!p.youth) p.role = undefined; }
  const n = ri(6, 9); for (let i = 0; i < n; i++) { const pa = t.ability - 6 + rf(-5, 9); const age = ri(15, 18); const p = makePlayer({ ca: pa - rf(9, 18), pa, age, tier: tierOf(c), club: id, youth: true }); p.wage = 0; p.exp = S.s + 2; c.squad.push(p.id); }
  refreshCandidates(); setObjectives(); refreshTargets(); S.phase = 'playing';
}
export function newCareer(n: NewCareer): void {
  const seed = n.seed ?? Math.floor(Math.random() * 2 ** 31); const now = new Date(); startWorld(seed, n.year ?? (now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1), n.take ? true : n.real ?? true); const sc = SCENARIOS[n.scenario]; S.scenario = n.scenario; S.owner.name = n.owner.trim() || 'The Chairman'; S.owner.wealth = sc.wealth; S.owner.style[n.style] = 14; S.owner.rep = 8 + (n.scenario === 'fallen' ? 8 : 0);
  if (n.take) { takeReal(n.take, n, sc); return; }
  let div = sc.div; if (div >= 5) { const base = DIVS[div].tier === 5 ? 5 : 7; div = base + (n.club.region === 'S' ? 1 : 0); } const weakest = S.divs[div].rows.map((r) => S.clubs[r.id]).sort((a, b) => a.rep - b.rep)[2]; createClub(weakest, n.club, sc.ability, sc.fans, sc.rep);
  startLeagues(); S.me = weakest.id; adoptClub(weakest.id, { cap: sc.cap, cash: sc.cash, debt: sc.debt, happy: n.scenario === 'phoenix' ? 78 : n.scenario === 'fallen' ? 44 : 60 }); if (n.scenario === 'fallen') { my().stadium.cond = 46; my().stadium.built = 1923; me().founded = 1886; me().honours = []; } if (n.scenario === 'phoenix') { my().sup.loyal = 84; me().founded = S.year0 - 1; } if (n.scenario === 'investor') { my().stadium.mods.training = 2; my().budget.transfer = 400_000; } if (n.style === 'community') my().identity = 'community'; if (n.style === 'youth') my().identity = 'youth'; if (n.style === 'investor') my().identity = 'spender';
  startCups(); drawCups(5); welcome();
}
/** Start at a real club as it is: its own squad level, crowd, ground, division and debts. The situation you chose decides your own money. */
function takeReal(name: string, n: NewCareer, sc: (typeof SCENARIOS)[string]): void {
  const r = realClub(name), c = Object.values(S.clubs).find((x) => !x.ab && x.name === name); if (!r || !c) throw new Error(`${name} is not in this world.`); S.took = name; const { badge, home, away } = clubLook(r); Object.assign(c, { badge, home, away }); const tier = tierOf(c);
  if (n.scenario === 'league') { S.owner.wealth = [60e6, 20e6, 8e6, 5e6][tier]; S.owner.rep += (3 - tier) * 6; }
  startLeagues(); S.me = c.id; adoptClub(c.id, { cash: n.scenario === 'investor' ? c.bal + sc.cash : c.bal, happy: n.scenario === 'phoenix' ? 74 : n.scenario === 'fallen' ? 50 : 60 }); if (DROPPED[name]) my().para = [{ from: 0, s: S.s - DROPPED[name] }]; if (n.scenario === 'phoenix') my().sup.loyal = 84; if (n.scenario === 'investor') my().budget.transfer = 400_000;
  my().identity = ({ community: 'community', youth: 'youth', investor: 'spender' } as Record<string, typeof S.my.identity>)[n.style] ?? my().identity; startCups(); drawCups(5); welcome();
}
export function createClub(c: Club, n: NewClub, ability: number, fans: number, rep: number): void {
  const t = TIERS[tierOf(c)]; for (const id of c.squad) delete S.players[id]; c.squad = []; Object.assign(c, { name: n.name.trim(), short: (n.short || shortName(n.name)).toUpperCase().slice(0, 4), nick: n.nick, ground: n.ground, badge: n.badge, home: n.home, away: n.away, region: n.region, fans, rep, debt: 0, founded: S.year0 - ri(40, 130), honours: [], hist: [], form: [], big: undefined }); fillSquad(c, t.ability + ability - 0.5, tierOf(c), 20); c.mgr = makeManager(rep, tierOf(c));
}
/** The opening line on the overview in the first weeks: the chosen start at the first club, the real situation at any club bought later. */
export function introText(): string {
  if (!S.owner.clubsRun.length && !S.took) return S.legacyFrom ? 'Your career has come across from the original game. A few things are new:' : `${SCENARIOS[S.scenario]?.desc ?? ''} Before the season starts:`;
  const c = me(), d = DIVS[c.div], h = [...c.hist].reverse().find((x) => x.s === S.s - 1); return `You have taken over a club in the ${d.name}, level ${d.tier + 1} of the pyramid.${h ? ` They finished ${ord(h.pos)} in the ${DIVS[h.div].name} last season.` : ''} ${c.ground} holds ${c.cap.toLocaleString('en-GB')}.${c.debt > 0 ? ` The club owes ${money(c.debt)}.` : ''} Good places to start:`;
}
/** Ambitions tied to one club end without reward or penalty when you leave it. Trophies count wherever you win them. */
export function dropAmbition(): void { if (S.owner.amb && S.owner.amb.kind !== 'trophies') { delete S.owner.amb; if (S.told) delete S.told.ambition; } }
export function welcome(): void {
  const c = me(); news({ cat: 'ownership', mine: true, big: true, title: `${S.owner.name} takes charge of ${c.name}`, body: `The new owner met supporters at ${c.ground} and promised to “build something that lasts”.` });
  mail(c.mgr.name, 'Welcome to the club', `I pick the team and I decide how we play. You decide what I have to work with. We have ${squadOf(S.me).filter((p) => !p.youth).length} players and the window is open.`, 'squad'); mail('Finance director', 'Where we stand', `We have ${money(c.bal)} in the bank and pay ${money(playerWages())} a week in player wages. Season tickets go on sale this week, so check the prices first.${c.debt > 0 ? ` We also owe ${money(c.debt)} to lenders. Repayments and interest come out every week.` : ''}`, 'finance'); mail('Commercial', 'Empty advertising space', 'Several sponsorship spaces are unsold. Ask me to find offers in the commercial centre.', 'commercial');
}

// ---------- leaving one club and buying another ----------
export function processSale(): boolean { const x = (S as any)._sell as number | undefined; if (x === undefined) return false; delete (S as any)._sell; leaveClub(x, 'Sold'); return true; }
export function leaveClub(price: number, why: string): void {
  const c = me(), m = my(); const got = Math.round((price * m.board.stake) / 100); S.owner.wealth += got; for (const o of S.empire.clubs.filter((x) => x.src === 'club')) S.owner.wealth += Math.round((clubValue(o) * o.stake) / 100 * 0.8); S.empire.clubs = S.empire.clubs.filter((x) => x.src === 'owner'); const best = [...c.hist].filter((h) => h.s >= m.joined).sort((a, b) => a.div - b.div || a.pos - b.pos)[0]; S.owner.clubsRun.push({ name: c.name, from: m.joined, to: S.s, best: best ? `${ord(best.pos)} in ${DIVS[best.div].name}` : 'First season', exit: `${why} for ${money(got)}` }); c.owner = 'consortium'; c.bal = Math.max(c.bal, TIERS[tierOf(c)].cash * 0.4); c.debt = m.loans.reduce((a, l) => a + l.left, 0); for (const id of [...c.squad]) { const p = S.players[id]; if (p?.youth) { delete S.players[id]; c.squad = c.squad.filter((y) => y !== id); } else if (p) { p.role = undefined; p.bon = undefined; } } S.decisions = []; delete S.tale; dropAmbition(); S.phase = 'between'; news({ cat: 'ownership', mine: true, big: true, title: `${S.owner.name} leaves ${c.name}`, body: `The sale is worth ${money(got)} to the outgoing owner.` });
}
export function clubsForSale(): { c: Club; price: number; note: string }[] {
  const all = Object.values(S.clubs).filter((c) => !c.ab && c.id !== S.me && c.owner !== 'you' && !S.empire.clubs.some((o) => o.world === c.id)); const v = all.map((c) => ({ c, price: Math.round(clubValue({ country: 'England', lvl: 0, str: 0, fans: 0, yth: 0, debt: 0, world: c.id }) * (1 + ((c.id * 7919) % 30) / 100)) })); const ok = v.filter((x) => x.price <= S.owner.wealth && (x.c.id * 31 + S.s) % 3 === 0).sort((a, b) => b.price - a.price).slice(0, 9); const cheap = v.filter((x) => tierOf(x.c) === 6).sort((a, b) => a.price - b.price).slice(0, 3).map((x) => ({ c: x.c, price: Math.min(x.price, Math.max(1, Math.round(S.owner.wealth * 0.5))) })); const s = new Set<number>(); return [...ok, ...cheap].filter((x) => !s.has(x.c.id) && !!s.add(x.c.id)).map((x) => ({ ...x, price: nice(x.price), note: x.c.bal < 0 ? 'In debt and desperate for a buyer' : x.c.owner === 'fan' ? 'The supporters’ trust would welcome you' : 'The current owner is ready to leave' }));
}
export function takeOver(id: number, price: number): string | null { if (S.owner.wealth < price) return 'You cannot afford this club.'; S.owner.wealth -= price; const before = S.my; void before; adoptClub(id, {}); S.reports = []; S.myResults = []; welcome(); return null; }
export const createdAbs = abs; export const _unused = { chance, clamp, randomLook, myTier };
