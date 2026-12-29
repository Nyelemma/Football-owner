import type { Player } from './types';
import { S, abs, avg, chance, clamp, club, clubName, gauss, me, money, my, mySquad, myTier, nice, ord, pick, rf, ri, squadOf, sum, tierOf } from './ctx';
import { AWARDS_WEEK, DIVS, PLAYOFF_F, PLAYOFF_SF, SEASON_WEEKS, TIERS } from './data';
import { academyCost, blankSeason, curWeek, earn, ffpStatus, maintenance, opsCost, parachuteFor, parachuteWeekly, playerWages, PROMOTION_BONUS, serviceDebt, spend, staffQ, staffWages } from './finance';
import { computeMoves, drawCups, playCups, playRound, posOf, runPlayoffs, slots, sortRows, startCups, startLeagues } from './competitions';
import { develop, blankStat, roundWage, wageFor } from './players';
import { makeManager, row, chemistry } from './clubs';
import { mod } from './matchday';
import { tickStadium } from './stadium';
import { endSeasonSponsors, expireSponsors, tickCommercial } from './commercial';
import { sellSeasonTickets, tickSupporters } from './supporters';
import { caretaker, expireStaff, logManager, monthlyStaff, tickCourse } from './staff';
import { devEnv, intake, monthlyYouth, runAcademy, youthDeadlines } from './academy';
import { aiMarket, aiSquads, bidsForMine, delegateFill, delegateRenewals, depart, endLoans, firstTeam, log, tickScouting, valueOfMine } from './transfers';
import { tickScout } from './scouting';
import { callMeeting, tickBoard } from './board';
import { crisisCheck, randomEvent, EVENTS } from './events';
import { archiveSeason, checkRecords, legendCheck } from './history';
import { checkAchievements, judgeObjectives, setObjectives } from './career';
import { devSynergy, networkProspect, refreshTargets, seasonEmpire, synergy, tickEmpire } from './empire';
import { blocking, decide, mail, news } from './news';
import { tickTales } from './tales';
import { expireOptions, tickDues } from './deals';
import { tickWealth } from './wealth';
import { askAmbition, ensureRivals, seasonRivals, tickAmbition } from './ambition';
void EVENTS;

const INJ = [['Knock', 1, 1], ['Hamstring strain', 2, 5], ['Ankle sprain', 2, 6], ['Groin strain', 2, 4], ['Calf strain', 2, 4], ['Knee ligament damage', 8, 20], ['Broken metatarsal', 7, 12], ['Shoulder injury', 3, 7], ['Cruciate ligament rupture', 26, 38]] as const;
export interface WeekReport { blocked?: string; s: number; w: number; results: string[]; net: number; bal: number; newSeason?: boolean }

export function advanceWeek(): WeekReport {
  if (S.phase !== 'playing') return { blocked: 'You do not own a club.', s: S.s, w: S.w, results: [], net: 0, bal: 0 };
  const b = blocking(); if (b.length) return { blocked: b[0].title, s: S.s, w: S.w, results: [], net: 0, bal: me().bal };
  const w = S.w, open = me().bal; curWeek(); const nRes = S.myResults.length;
  weeklyMoney(w);
  if (w < 5) preSeason(w);
  // matches: midweek first, then the weekend
  for (const d of S.divs) { const sl = slots(d.rounds.length)[w]; if (sl?.mid != null) playRound(d, sl.mid, true); }
  playCups(w);
  for (const d of S.divs) { const sl = slots(d.rounds.length)[w]; if (sl?.wk != null) playRound(d, sl.wk, false); }
  if (w === PLAYOFF_SF || w === PLAYOFF_F) runPlayoffs(w);
  matchBonuses(w); health(); moods();
  tickCommercial(); tickSupporters(); tickStadium(); tickScouting(); tickScout(w); tickBoard(); tickEmpire(); tickCourse();
  aiMarket(); bidsForMine();
  if (w % 4 === 3) monthly(w);
  if (w === AWARDS_WEEK) awards();
  if (w === 38) intake(); if (w === 44) { runAcademy(true); youthDeadlines(); }
  if (w === 24 || w === 36) contractWarnings();
  if (S.settings.autoRenew && (w === 34 || w === 42)) { const n = delegateRenewals(); if (n) mail('Director of football', `${n} contract${n > 1 ? 's' : ''} renewed`, 'We kept the players we need, inside the wage budget.', 'squad'); }
  if (S.settings.autoFill && (w === 3 || (w > 4 && w < 44 && (firstTeam().filter((p) => !p.injW).length < 16 || !firstTeam().some((p) => p.pos === 'GK' && !p.injW))))) { const n = delegateFill(w === 3 ? 21 : Math.min(27, firstTeam().length + 2)); if (n.length) mail(me().mgr.name, 'I had to bring players in', `We did not have enough bodies, so I signed ${n.join(', ')} on one-year deals.`, 'squad', 'high'); }
  callMeeting(w); crisisCheck(); randomEvent(); tickTales(); tickDues(); if (w === 1) { ensureRivals(); askAmbition(); } tickAmbition(); if ((w === 3 || w === 27) && chance(0.6)) networkProspect(); if (w % 6 === 0) refreshTargets();
  if (my().noMgr && w % 3 === 0) decide({ kind: 'nomanager', title: 'The club needs a manager', body: `${me().mgr.name} is in temporary charge. Results usually suffer the longer this goes on.`, from: 'Company secretary', def: 'wait', weeks: 5, pri: 'high', link: 'staff', choices: [{ id: 'go', label: 'See the candidates', tone: 'good' }, { id: 'wait', label: 'Keep the caretaker for now' }] });
  drawCups(w + 1); checkRecords(); checkAchievements(); tickWealth();
  const rep: WeekReport = { s: S.s, w, results: S.myResults.slice(nRes).map((r) => r.rep), net: me().bal - open, bal: me().bal };
  S.w++; if (S.w >= SEASON_WEEKS) { rollover(); rep.newSeason = true; } curWeek(); return rep;
}

function weeklyMoney(w: number): void {
  const t = TIERS[myTier()]; spend('wages', playerWages()); spend('staff', staffWages()); spend('ops', opsCost()); spend('maintenance', maintenance()); spend('academy', academyCost());
  earn('tv', t.tv * (1 + mod('lights') * 0.03)); earn('parachute', parachuteWeekly()); serviceDebt();
  const st = sellSeasonTickets(w); if (st) earn('season', st); void synergy;
}
function preSeason(w: number): void { const lv = w; for (const p of mySquad()) p.fit = clamp(p.fit + 6, 40, 100); if (w > 0) { const n = Math.min(me().cap, Math.round(me().fans * rf(0.08, 0.2))); earn('tickets', n * my().tickets.match * 0.4); } void lv; }
function matchBonuses(w: number): void {
  let n = 0; const mine = S.reports.filter((r) => r.s === S.s && r.w === w); for (const r of mine) { const side = r.h === S.me ? 0 : 1; for (const l of r.lu[side]) { const b = S.players[l.id]?.bon; if (b) n += b.app; } for (const e of r.ev) if (e.t === 'goal' && e.side === side && e.pid) n += S.players[e.pid]?.bon?.goal ?? 0; const won = side === 0 ? r.hg > r.ag : r.ag > r.hg; const opp = side === 0 ? r.a : r.h; if (opp === me().rival && my().know[-3] !== undefined) { if (won) spend('bonuses', my().know[-3]); delete my().know[-3]; } } if (n) spend('bonuses', n);
}
function health(): void {
  const played = new Set<number>(); for (const r of S.reports) if (r.s === S.s && r.w === S.w) for (const l of [...r.lu[0], ...r.lu[1]]) played.add(l.id); const med = mod('medical'), phys = staffQ('physio', 1), treat = staffQ('physio', 0);
  for (const p of Object.values(S.players)) {
    if (p.injW) { p.injW -= p.club === S.me ? 1 + med * 0.08 + (treat - 8) * 0.02 : 1; if (p.injW <= 0) { delete p.injW; delete p.injT; p.fit = Math.min(p.fit, 78); if (p.club === S.me && !p.youth && p.ca > 0) void 0; } continue; }
    const mine = p.club === S.me; const did = mine ? played.has(p.id) : p.fit < 92; const k = mine ? (1 - med * 0.07) * (1.18 - phys * 0.018) * (1 - mod('pitch') * 0.05) * (1 - my().youth.science * 0.02) : 0.85;
    const risk = (did ? 0.019 : 0.0035) * (0.55 + p.inj * 0.055) * (p.fit < 65 ? 1.7 : 1) * k; if (S.w < 46 && p.club && !p.youth && chance(risk)) { const i = INJ[Math.min(INJ.length - 1, Math.floor(Math.pow(rf(0, 1), 1.7) * INJ.length))]; p.injT = i[0]; p.injW = ri(i[1], i[2]); if (mine) { const top = firstTeam().filter((x) => x.ca > p.ca).length < 6; if (p.injW > 2 || top) news({ cat: 'injury', mine: true, title: `${p.name} out for ${p.injW} week${p.injW > 1 ? 's' : ''}`, body: `The ${p.pos} has a ${p.injT.toLowerCase()}.`, pid: p.id, big: top && p.injW > 10 }); } else if (p.ca > 81 && p.injW > 7) news({ cat: 'injury', title: `${clubName(p.club)} lose ${p.name}`, body: `${p.injT}. He will be out for about ${p.injW} weeks.`, clubs: [p.club], pid: p.id }); }
    p.fit = clamp(p.fit + (mine ? 11.5 + my().youth.science * 0.5 + phys * 0.12 : 12.5), 40, 100); if (p.sus && !played.has(p.id) && S.w >= 5) p.sus--; if (p.sus === 0) delete p.sus;
  }
}
function moods(): void {
  const sq = firstTeam(), lv = avg(sq.map((p) => p.ca)); const lead = sq.filter((p) => p.lead >= 16).length; const am = staffQ('assistant', 1); const inS = S.w > 7 && S.w < 45;
  for (const p of sq) { if (p.injW) continue; const played = p.bench === 0; if (inS) p.bench = (p.bench ?? 0) + 1; const wants = { star: 1.5, first: 3, rotation: 8, prospect: 20 }[p.role ?? (p.ca > lv + 3 ? 'star' : p.ca > lv - 1 ? 'first' : p.age < 21 ? 'prospect' : 'rotation')]; let tgt = 65 + (lead ? 3 : 0) + (am - 8) * 0.7 + (me().mgr.mot - 10) * 0.9 + mod('dressing') * 1.5; tgt += clamp((p.wage / wageFor(p.ca) - 0.95) * 22, -14, 8); if (inS && (p.bench ?? 0) > wants) tgt -= Math.min(24, ((p.bench ?? 0) - wants) * 2.2); else if (played) tgt += 5; if (p.per === 'ambitious' && p.ca > TIERS[myTier()].ability + 3) tgt -= 11; if (p.per === 'loyal') tgt += 6; if (p.req) tgt -= 12; if (my().crisis) tgt -= 8; p.mor = clamp(p.mor + (tgt - p.mor) * 0.07, 3, 100); }
  if (!my().noMgr) { const g = me().mgr; const pos = posOf(me()); g.rel = clamp(g.rel + (62 - g.rel) * 0.012 + (my().budget.transfer > 0 ? 0.04 : -0.05), 0, 100); void pos; if (g.rel < 16 && chance(0.16)) { logManager('Resigned'); news({ cat: 'manager', mine: true, big: true, title: `${g.name} resigns`, body: `The manager said his relationship with ${S.owner.name} had broken down.` }); mail('Company secretary', `${g.name} has resigned`, 'He cleared his desk this morning. The assistant is in temporary charge.', 'staff', 'high'); caretaker(); } }
}
function contractWarnings(): void { const x = firstTeam().filter((p) => !p.loan && p.exp === S.s); if (x.length) mail('Club secretary', `${x.length} contracts end this summer`, `${x.sort((a, b) => b.ca - a.ca).slice(0, 6).map((p) => p.name).join(', ')}${x.length > 6 ? ' and others' : ''} can leave for nothing in June. Renew the ones you want to keep.`, 'squad', 'high'); if (me().mgr.exp === S.s && !my().noMgr) mail('Club secretary', `${me().mgr.name}’s contract is running out`, 'Extend it before the summer or you will be looking for a new manager.', 'staff', 'high'); const st = my().staff.filter((s) => s.exp === S.s); if (st.length) mail('Club secretary', `${st.length} staff contracts end this summer`, st.map((s) => s.name).join(', '), 'staff'); }

function monthly(w: number): void {
  const e = devEnv(false) + devSynergy(); for (const p of Object.values(S.players)) { if (!p.club) { if (p.age > 29) develop(p, 0.4, 0); continue; } if (p.youth) continue; const pl = clamp(p.st.ap / Math.max(6, (w - 4) * 1.05), 0, 1); if (p.club === S.me) develop(p, e * (p.age <= 22 ? 1.08 : 1), pl); else develop(p, 0.62 + (S.clubs[p.club]?.fac ?? 8) * 0.032 + (p.loan?.from === S.me ? 0.12 : 0), pl); }
  monthlyYouth(); runAcademy(); monthlyStaff(); if (w >= 7 && w < 44) worldMonth(w);
}
/** Finances, sackings and takeovers at every other club. */
function worldMonth(w: number): void {
  for (const c of Object.values(S.clubs)) {
    if (c.ab || c.id === S.me) continue; const t = TIERS[tierOf(c)]; const goal = t.cash * clamp(1 + (c.rep - t.repBase) * 0.04, 0.3, 3) * { local: 0.8, fan: 0.9, businessman: 1, consortium: 1.2, billionaire: 2.6 }[c.owner as 'fan'] || t.cash; c.bal += (goal - c.bal) * 0.05 + t.cash * gauss() * 0.085;
    if (c.bal < -t.cash * 0.32 && chance(0.12)) { const r = S.divs[c.div].rows.find((x) => x.id === c.id)!; r.pts -= 12; r.ded += 12; c.bal = t.cash * 0.2; c.debt = Math.round(c.debt * 0.4); c.rep = clamp(c.rep - 3, 1, 98); squadOf(c.id).sort((a, b) => b.ca - a.ca).slice(0, 4).forEach((p) => { p.list = 'sale'; }); news({ cat: 'finance', title: `${c.name} enter administration`, body: `The ${S.divs[c.div].name} club has been docked 12 points and will listen to offers for its best players.`, clubs: [c.id], big: c.div < 4 || c.div === me().div }); }
    else if (c.bal < -t.cash * 0.2 && chance(0.1)) news({ cat: 'finance', title: `Wages paid late at ${c.name}`, body: 'Players were told the money would arrive “within days”. Rival clubs are watching.', clubs: [c.id] });
    const d = S.divs[c.div], done = d.done; if (done > 10 && w < 42) { const pos = posOf(c); const exp = [...d.rows].sort((a, b) => S.clubs[b.id].rep - S.clubs[a.id].rep).findIndex((r) => r.id === c.id) + 1; const bad = pos - exp; const p = bad > d.rows.length * 0.42 ? 0.2 : bad > d.rows.length * 0.28 ? 0.07 : c.form.slice(-5).every((x) => x === 'L') && c.form.length >= 5 ? 0.25 : 0.002; if (chance(p)) { const old = c.mgr; c.mgr = makeManager(c.rep, tierOf(c)); news({ cat: 'manager', title: `${c.name} sack ${old.name}`, body: `They are ${ord(pos)} in the ${d.name}. ${c.mgr.name} takes over.`, clubs: [c.id], big: d.tier < 2 || c.div === me().div }); } }
  }
  if (chance(0.42)) { const c = pick(Object.values(S.clubs).filter((x) => !x.ab && x.id !== S.me && !S.empire.clubs.some((o) => o.world === x.id))); const t = tierOf(c); const rich = chance(0.35 - t * 0.04); c.owner = rich ? 'billionaire' : pick(['consortium', 'businessman', 'fan']); c.bal += TIERS[t].cash * (rich ? rf(3, 8) : rf(0.5, 1.5)); c.debt = Math.round(c.debt * 0.3); c.rep = clamp(c.rep + (rich ? 3 : 0.5), 1, 98); if (rich && c.big !== undefined) c.big = clamp(c.big + rf(8, 18), 1, 95); if (rich) c.wageBudget *= 1.5; news({ cat: 'ownership', title: `${c.name} have new owners`, body: rich ? 'The buyers have promised heavy investment in the squad and the ground.' : c.owner === 'fan' ? 'Supporters have bought the club and will run it as a trust.' : 'The takeover was completed this morning after months of talks.', clubs: [c.id], big: rich }); }
}

function awards(): void {
  const mv = computeMoves(), m = my(), c = me();
  for (const d of S.divs) { const rows = sortRows(d.rows); const ch = club(rows[0].id); S.winners.push({ s: S.s, comp: d.name, club: ch.id, name: ch.name }); ch.honours.push({ s: S.s, t: `${d.name} champions` }); const downs = rows.filter((r) => mv[r.id] !== undefined && DIVS[mv[r.id]].tier > d.tier).map((r) => clubName(r.id)); const ups = rows.filter((r) => mv[r.id] !== undefined && DIVS[mv[r.id]].tier < d.tier).map((r) => clubName(r.id)); news({ cat: 'league', title: `${ch.name} are ${d.name} champions`, body: `${ups.length ? `Promoted: ${ups.join(', ')}. ` : ''}${downs.length ? `Relegated: ${downs.join(', ')}.` : ''}`, clubs: [ch.id], big: d.id === c.div || d.id === 0, mine: ch.id === S.me }); }
  for (const [id, to] of Object.entries(mv)) { const x = club(+id), a = tierOf(x), b = DIVS[to].tier; if (x.id === S.me || a === b) continue; x.bal += b < a ? PROMOTION_BONUS[b] : (parachuteFor(a)[0] ?? 0) * 52; }
  const pos = posOf(c), d = DIVS[c.div], to = mv[c.id]; const t = TIERS[d.tier]; earn('prize', t.prize * (d.size - pos + 1)); const up = to !== undefined && DIVS[to].tier < d.tier, down = to !== undefined && !up; const cup = m.trophies.some((x) => x.s === S.s && !x.id.startsWith('league'));
  if (pos === 1) { m.trophies.push({ s: S.s, name: `${d.name} title`, id: `league${d.tier}` }); S.owner.trophies++; S.owner.ach.title ??= `${S.s}`; } endSeasonSponsors(up, pos <= 6, cup);
  if (up) { const won = PROMOTION_BONUS[DIVS[to].tier]; earn('promotion', won); mail('League office', `Promotion bonus: ${money(won)}`, `The payment for reaching the ${DIVS[to].name} is in the club’s account. Broadcasting money rises to about ${money(TIERS[DIVS[to].tier].tv)} a week from next season.`, 'finance'); S.owner.promotions++; m.promoted = S.s; S.owner.rep = clamp(S.owner.rep + 7, 0, 100); for (const g of ['core', 'family', 'casual'] as const) m.sup.groups[g] = clamp(m.sup.groups[g] + 18, 0, 100); m.board.members.forEach((b) => { b.conf = clamp(b.conf + 14, 0, 100); }); c.fans = Math.round(c.fans * 1.12); news({ cat: 'league', mine: true, big: true, title: `${c.name} are promoted to the ${DIVS[to].name}`, body: `${c.mgr.name}’s side finished ${ord(pos)}. The celebrations went on well into the night.` }); decide({ kind: 'celebrate', data: { s: S.s }, title: 'Promotion! How will the club celebrate?', body: `${c.name} will play in the ${DIVS[to].name} next season. The league has paid a promotion bonus of ${money(won)}.`, from: 'Media manager', def: 'quiet', weeks: 3, choices: [{ id: 'parade', label: 'Open-top bus parade', note: 'A small cost, a lasting memory', tone: 'good' }, { id: 'bonus', label: 'Reward the players and staff', note: 'Bigger bonuses, loyal dressing room' }, { id: 'quiet', label: 'Keep the money in the bank' }] }); }
  if (down) { S.owner.rep = clamp(S.owner.rep - 5, 0, 100); const par = parachuteFor(d.tier); if (par.length) { (m.para ??= []).push({ from: d.tier, s: S.s }); mail('League office', 'Parachute payments agreed', `To soften the fall, the league will pay ${par.map((x) => `${money(x)} a week`).join(', then ')}, one rate for each of the next ${par.length} seasons. Payments stop if you win promotion back.`, 'finance', 'high'); } for (const g of ['core', 'family', 'casual'] as const) m.sup.groups[g] = clamp(m.sup.groups[g] - 14, 0, 100); m.board.members.forEach((b) => { b.conf = clamp(b.conf - 11, 0, 100); }); news({ cat: 'league', mine: true, big: true, title: `${c.name} relegated to the ${DIVS[to].name}`, body: `Income will fall next season.${par.length ? ` Parachute payments of ${money(par[0])} a week will cover part of it.` : ''} The wage bill needs attention.` }); } else if (m.know[-4]) { spend('bonuses', m.know[-4]); } delete m.know[-4];
  if (to === undefined && d.id === 7 && pos >= d.size - 1) mail('League office', 'Reprieved from relegation', 'There is no lower division in this pyramid, so the club keeps its place.', 'competitions');
  const ts = Object.values(S.players).filter((p) => p.club && S.clubs[p.club]?.div === 0).sort((a, b) => b.st.g - a.st.g)[0]; if (ts) news({ cat: 'league', title: `${ts.name} wins the Premier League golden boot`, body: `${ts.st.g} goals in ${ts.st.ap} matches for ${clubName(ts.club)}.`, clubs: [ts.club], pid: ts.id });
}

/** Careers from before clubs had a long-run size: everyone starts from today's reputation and the four biggest become giants. */
function stature(): void { const l = Object.values(S.clubs).filter((x) => !x.ab && x.id !== S.me); if (l.some((x) => x.big !== undefined)) return; for (const x of l) x.big = x.rep; [...l].sort((a, b) => b.rep - a.rep).slice(0, 4).forEach((x, i) => { x.big = clamp(x.rep + 12 - i * 2, 1, 95); }); }

export function rollover(): void {
  const m = my(), c = me(); stature(); S.w = SEASON_WEEKS - 1; const mv = computeMoves(); judgeObjectives(); archiveSeason(mv[c.id]); legendCheck(); seasonRivals(mv);
  const pl = sortRows(S.divs[0].rows).map((r) => r.id); const faW = S.cups.find((x) => x.id === 'fa')?.winner; const ch = pl.slice(0, 4); const sh = pl.filter((x) => !ch.includes(x)).slice(0, 3); if (faW && !ch.includes(faW) && !sh.includes(faW)) sh[2] = faW; S.euro = { champions: ch, shield: sh };
  for (const d of S.divs) sortRows(d.rows).forEach((r, i) => { const x = club(r.id); x.hist.push({ s: S.s, div: d.id, pos: i + 1 }); if (x.hist.length > 40) x.hist.shift(); const nt = TIERS[DIVS[mv[r.id] ?? d.id].tier]; let goal = nt.repBase + (d.rows.length / 2 - i) * 0.42; if (x.big !== undefined) { goal = goal * 0.45 + x.big * 0.55; x.big = +clamp(x.big + (x.rep - x.big) * 0.025, 1, 98).toFixed(2); } x.rep = +clamp(x.rep + (goal - x.rep) * (goal > x.rep ? 0.32 : 0.2), 1, 98).toFixed(1); if (r.id !== S.me) { x.fans = Math.round(clamp(x.fans + (nt.gate * 2.5 * Math.exp((x.rep - nt.repBase) * 0.045) - x.fans) * 0.2, 150, 400_000)); if (x.fans * 0.38 > x.cap) x.cap = Math.round((x.cap * 1.08) / 50) * 50; x.cap = Math.max(x.cap, Math.round(nt.minCap)); x.fac = clamp(x.fac + rf(-0.6, 0.8), 1, 20); } });
  // sustainability review
  const f = ffpStatus(); if (f.breach) { m.ffp.pts += clamp(Math.round(3 + (f.used - 1) * 10), 3, 12); m.ffp.embargo = abs() + 30; mail('League office', 'Financial rules: charge proven', `Losses of ${money(f.loss)} are over the ${money(f.limit)} limit. The club starts next season with a points deduction and cannot sign players until January.`, 'finance', 'high'); news({ cat: 'finance', mine: true, big: true, title: `${c.name} punished for overspending`, body: `The league has imposed a ${m.ffp.pts}-point deduction and a transfer embargo.` }); } else if (f.used > 0.7) mail('League office', 'Financial rules: warning', `Losses are at ${Math.round(f.used * 100)}% of the permitted limit.`, 'finance', 'high'); if (f.wageBreach && myTier() >= 2 && !f.breach) { m.ffp.warn++; if (m.ffp.warn >= 2) { m.ffp.embargo = abs() + 14; m.ffp.warn = 0; mail('League office', 'Squad cost rules: embargo', `Wages have been over ${Math.round(f.wageLimit * 100)}% of income for two seasons. No signings until the autumn.`, 'finance', 'high'); } else mail('League office', 'Squad cost rules: warning', `Wages are ${Math.round(f.wages * 100)}% of income. The limit is ${Math.round(f.wageLimit * 100)}%. A second breach brings an embargo.`, 'finance', 'high'); } else m.ffp.warn = 0;
  m.fin.seasons.push(m.fin.cur); tickAmbition(true); expireOptions(); const seasonsPlayed = m.archive.length; void seasonsPlayed;
  S.s++; S.w = 0; m.fin.cur = blankSeason(S.s, c.bal);
  endLoans();
  for (const p of Object.values(S.players)) { if (p.club === S.me && !p.youth && p.st.ap) { (p.hist ??= []).push({ s: S.s - 1, club: c.name, ap: p.st.ap, g: p.st.g, as: p.st.as, r: +(p.st.rs / p.st.ap).toFixed(2) }); if (p.hist.length > 16) p.hist.shift(); } p.age++; p.st = blankStat(); p.fit = 100; p.frm = 6.6; delete p.sus; p.bench = 0; if (p.club && p.club !== S.me) { p.mor = clamp(p.mor + (66 - p.mor) * 0.5, 0, 100); p.req = undefined; } }
  for (const p of [...firstTeam()]) { if (p.age >= 35 && p.exp < S.s && chance(0.4 + (p.age - 35) * 0.15)) { news({ cat: 'club', mine: true, big: p.here.ap > 100, title: `${p.name} retires`, body: `He finishes with ${p.here.ap} appearances and ${p.here.g} goals for ${c.name}.` }); depart(p); c.squad = c.squad.filter((x) => x !== p.id); delete S.players[p.id]; } else if (p.exp < S.s && !p.loan) leave(p); }
  legendCheck(); expireStaff(); expireSponsors(); if (!m.noMgr && c.mgr.exp < S.s) { if (c.mgr.rel > 55 && chance(0.6)) { c.mgr.exp = S.s; mail('Club secretary', `${c.mgr.name} stays for one more year`, 'His contract ran out and he agreed a one-year extension on the same money.', 'staff'); } else { logManager('Contract ended'); news({ cat: 'manager', mine: true, big: true, title: `${c.mgr.name} leaves at the end of his contract`, body: 'No new deal was agreed.' }); caretaker(); } }
  aiSquads();
  for (const [id, to] of Object.entries(mv)) { const x = club(+id); x.div = to; if (to === 5 || to === 7) x.region = 'N'; if (to === 6 || to === 8) x.region = 'S'; } for (const d of S.divs) d.rows = Object.values(S.clubs).filter((x) => !x.ab && x.div === d.id).map((x) => row(x.id));
  startLeagues(); m.attSeason = []; m.seasonEvents = []; m.st.sold = 0; m.streak = 0; m.transfers = m.transfers.filter((t) => t.s >= S.s - 2); startCups(); drawCups(5);
  if (m.ffp.pts) { const r = S.divs[c.div].rows.find((x) => x.id === c.id)!; r.pts -= m.ffp.pts; r.ded += m.ffp.pts; m.ffp.pts = 0; }
  for (const x of Object.values(S.clubs)) if (!x.ab) { x.form = []; if (x.id !== S.me) { if (x.mgr.age > 66 || (x.mgr.exp < S.s && chance(0.25))) x.mgr = makeManager(x.rep, tierOf(x)); else x.mgr.exp = Math.max(x.mgr.exp, S.s); } x.mgr.age++; } m.staff.forEach((s) => { s.age++; });
  const t = TIERS[myTier()]; if (c.cap < t.minCap) { const fee = nice(t.ops * 12); mail('League office', 'Ground does not meet league standards', `${DIVS[c.div].name} grounds need ${t.minCap.toLocaleString('en-GB')} places. Yours holds ${c.cap.toLocaleString('en-GB')}. The league has charged ${money(fee)} for temporary measures. Expand to avoid paying again.`, 'stadium', 'high'); spend('otherOut', fee); }
  if (m.promoted === S.s - 1) news({ cat: 'club', mine: true, title: `Life in the ${DIVS[c.div].name}`, body: `${c.name} meet new opponents, new prices and new expectations. Average attendance in this division is about ${t.gate.toLocaleString('en-GB')}.` });
  setObjectives(); seasonEmpire(); S.market = S.market.filter((x) => x.s >= S.s - 2); if (S.winners.length > 600) S.winners.splice(0, S.winners.length - 600);
}
function leave(p: Player): void { const v = valueOfMine(p); depart(p); const c = me(); c.squad = c.squad.filter((x) => x !== p.id); p.club = 0; p.here = { ap: 0, g: 0, as: 0, since: S.s, fee: 0 }; p.wage = roundWage(p.wage); log(p, S.me, 0, 0); if (v > TIERS[myTier()].cash * 0.05 || p.ca > TIERS[myTier()].ability + 2) news({ cat: 'contract', mine: true, title: `${p.name} leaves on a free transfer`, body: 'His contract ended without a new agreement.', pid: p.id }); }
/** Everything needed when the player clicks “advance to the next match / decision”. */
export function advanceMany(max: number, stop: (r: WeekReport) => boolean): WeekReport[] { const out: WeekReport[] = []; for (let i = 0; i < max; i++) { const n = S.decisions.length; const r = advanceWeek(); if (r.blocked) { if (!out.length) out.push(r); break; } out.push(r); if (stop(r) || S.decisions.length > n || my().bids.length || blocking().length) break; } return out; }
export const dbg = { chemistry, sum };
