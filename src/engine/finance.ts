import type { FinSeason, FinWeek, InCat, Loan, OutCat } from './types';
import { S, abs, clamp, me, money, my, mySquad, myTier, sum, uid } from './ctx';
import { COMM, MODS, PROGRAMMES, STAND_LEVELS, TIERS } from './data';
import { news } from './news';

export const IN_NAMES: Record<InCat, string> = {
  tickets: 'Matchday tickets', season: 'Season tickets', hospitality: 'Hospitality & boxes', matchday: 'Bars, food & parking', sponsorship: 'Sponsorship',
  merch: 'Merchandise', commercial: 'Events, membership & other', tv: 'Broadcasting', prize: 'Prize money', promotion: 'Promotion bonus', parachute: 'Parachute payments', transfersIn: 'Player sales', invest: 'Owner investment',
  loanIn: 'Loans drawn', empireIn: 'Club network', otherIn: 'Other income',
};
export const OUT_NAMES: Record<OutCat, string> = {
  wages: 'Player wages', staff: 'Staff wages', bonuses: 'Player bonuses', transfersOut: 'Transfer fees', fees: 'Signing-on & agent fees', maintenance: 'Ground maintenance',
  construction: 'Building work', academy: 'Academy & scouting', interest: 'Loan interest', repay: 'Loan repayments', ops: 'Operating costs', community: 'Community work',
  merchCost: 'Merchandise costs', commercialOut: 'Commercial investment', empireOut: 'Club network', dividend: 'Dividends', otherOut: 'Fines & other',
};
/** Capital items: real cash, but not part of the operating result. */
export const CAPITAL_IN: InCat[] = ['invest', 'loanIn'];
export const CAPITAL_OUT: OutCat[] = ['repay', 'construction', 'dividend', 'empireOut'];
/** Spending the sustainability rules ignore because it builds the club. */
const FFP_EXEMPT: OutCat[] = ['construction', 'academy', 'community', 'repay', 'dividend', 'empireOut'];

export const blankSeason = (s: number, open: number): FinSeason => ({ s, in: {}, out: {}, open, close: open, debt: 0, psr: 0 });

export function curWeek(): FinWeek {
  const f = my().fin; let w = f.weeks[f.weeks.length - 1];
  if (!w || w.s !== S.s || w.w !== S.w) { w = { s: S.s, w: S.w, in: {}, out: {}, bal: me().bal }; f.weeks.push(w); if (f.weeks.length > 156) f.weeks.shift(); }
  return w;
}
/** Weeks that have been played in full. The current week is still open. */
export const doneWeeks = () => my().fin.weeks.filter((x) => x.s !== S.s || x.w !== S.w);
/** Every pound that enters the club goes through here, so the ledger always reconciles with the bank balance. */
export function earn(cat: InCat, n: number): void {
  n = Math.round(n); if (!n) return; if (n < 0) return;
  const w = curWeek(), c = my().fin.cur; w.in[cat] = (w.in[cat] ?? 0) + n; c.in[cat] = (c.in[cat] ?? 0) + n; me().bal += n; w.bal = c.close = me().bal;
}
export function spend(cat: OutCat, n: number): void {
  n = Math.round(n); if (!n || n < 0) return;
  const w = curWeek(), c = my().fin.cur; w.out[cat] = (w.out[cat] ?? 0) + n; c.out[cat] = (c.out[cat] ?? 0) + n; me().bal -= n; w.bal = c.close = me().bal;
}
export const canPay = (n: number) => me().bal >= n;

export const totIn = (f: { in: Partial<Record<InCat, number>> }, skipCapital = false) => sum(Object.entries(f.in).filter(([k]) => !skipCapital || !CAPITAL_IN.includes(k as InCat)).map(([, v]) => v ?? 0));
export const totOut = (f: { out: Partial<Record<OutCat, number>> }, skipCapital = false) => sum(Object.entries(f.out).filter(([k]) => !skipCapital || !CAPITAL_OUT.includes(k as OutCat)).map(([, v]) => v ?? 0));
export const profit = (f: Pick<FinSeason, 'in' | 'out'>) => totIn(f, true) - totOut(f, true);
export const psrResult = (f: Pick<FinSeason, 'in' | 'out'>) => totIn(f, true) - sum(Object.entries(f.out).filter(([k]) => !FFP_EXEMPT.includes(k as OutCat)).map(([, v]) => v ?? 0));

export const playerWages = () => sum(mySquad().map((p) => (p.loan ? p.wage * 0.6 : p.wage))) + sum(Object.values(S.players).filter((p) => p.loan?.from === S.me).map((p) => p.wage * 0.4));
export const staffWages = () => sum(my().staff.map((s) => s.wage)) + (my().noMgr ? 0 : me().mgr.wage);
export function staffQ(role: string, a?: number): number {
  const s = my().staff.find((x) => x.role === role); if (!s) return 4; // someone covers the job, badly
  return clamp((a === undefined ? s.q : s.a[a]) + (s.mor - 60) * 0.03, 1, 20);
}
export function maintenance(): number {
  const st = my().stadium; let r = 60;
  for (const s of Object.values(st.stands)) r += STAND_LEVELS[s.lvl].run * (s.cap / STAND_LEVELS[s.lvl].cap);
  for (const [k, l] of Object.entries(st.mods)) if (l > 0) r += MODS[k].run[l - 1];
  return r * (1.12 - staffQ('operations') * 0.012);
}
export const prudentLvl = () => styleLvl('prudent');
export function styleLvl(k: 'community' | 'prudent' | 'investor' | 'youth' | 'empire'): number { const v = S.owner.style[k]; return v >= 75 ? 3 : v >= 45 ? 2 : v >= 20 ? 1 : 0; }
export function opsCost(): number {
  const t = TIERS[myTier()];
  const size = clamp(me().cap / (t.gate * 1.4), 0.8, 1.5);
  return t.ops * (0.75 + size * 0.25) * (1.1 - staffQ('finance') * 0.01) * (prudentLvl() >= 2 ? 0.94 : 1);
}
export function commercialRun(): number { const a = TIERS[myTier()].sponsor / 52; return sum(Object.entries(my().comm).map(([k, l]) => (l ? COMM[k].run * l * (a + 400) * 1.2 : 0))); }
export const programmeCost = (id: string) => Math.round(PROGRAMMES[id].cost * (TIERS[myTier()].ops * 0.45 + 350));
export const academyCost = () => { const y = my().youth; const t = TIERS[myTier()].ops; return Math.round((y.recruit * 0.02 + y.scouting * 0.02 + y.science * 0.022) * (t * 0.55 + 500)); };

// ---------- going up and coming down ----------
/** One-off payment from the league for reaching a tier. */
export const PROMOTION_BONUS = [15_000_000, 2_000_000, 325_000, 150_000, 55_000, 30_000];
/** Share of the lost broadcasting money still paid after relegation from each tier, season by season. */
const PARACHUTE = [[0.42, 0.28, 0.14], [0.2, 0.1], [0.5, 0.25], [0.25, 0.12], [0.4, 0.2], [0.4, 0.2]];
/** Weekly payment in each season after relegation from this tier. */
export const parachuteFor = (from: number): number[] => (PARACHUTE[from] ?? []).map((k) => Math.round((TIERS[from].tv - TIERS[from + 1].tv) * k));
/** Payments running now. They stop for good if the club climbs back to the level it fell from. */
export function parachutes(): { from: number; weekly: number; last: number }[] {
  const m = my(); if (m.know[-7] !== undefined) { (m.para ??= []).push({ from: 0, s: m.know[-7] }); delete m.know[-7]; } if (!m.para) return []; m.para = m.para.filter((x) => S.s <= x.s || (myTier() > x.from && S.s - x.s <= parachuteFor(x.from).length));
  return m.para.filter((x) => S.s > x.s).map((x) => ({ from: x.from, weekly: parachuteFor(x.from)[S.s - x.s - 1], last: x.s + parachuteFor(x.from).length }));
}
export const parachuteWeekly = () => sum(parachutes().map((x) => x.weekly));
/** Income that says nothing about next year. */
const oneOff = (f: Pick<FinSeason, 'in'>) => (f.in.transfersIn ?? 0) + (f.in.promotion ?? 0);

// ---------- borrowing ----------
export const totalDebt = () => sum(my().loans.map((l) => l.left));
export function annualTurnover(): number {
  const f = my().fin; const last = f.seasons[f.seasons.length - 1];
  const t = TIERS[myTier()]; const est = (t.tv + parachuteWeekly()) * 52 + t.sponsor * 0.7 + t.gate * t.price * 23;
  const cur = f.cur, wk = Math.max(1, S.w + 1);
  const run = totIn(cur, true) - oneOff(cur);
  const now = wk > 20 ? (run / wk) * 52 : est;
  return last ? (totIn(last, true) - oneOff(last)) * 0.5 + now * 0.5 : (est + now) / 2;
}
export function loanOffers(): { kind: Loan['kind']; name: string; max: number; rate: number; years: number; note: string }[] {
  const T = annualTurnover(), D = totalDebt(), base = 0.075 - (staffQ('finance', 1) - 10) * 0.0012 - (prudentLvl() >= 1 ? 0.0075 : 0) + clamp(D / Math.max(1, T), 0, 2) * 0.02;
  const ok = my().board.conf > 25 && my().crisis < 3;
  return [
    { kind: 'bank', name: 'Bank loan', max: ok ? Math.max(0, T * 0.35 - D * 0.6) : 0, rate: base, years: 4, note: 'Lent against annual income.' },
    { kind: 'stadium', name: 'Stadium finance', max: ok ? Math.max(0, T * 1.6 + clubAssets() * 0.25 - D) : 0, rate: base - 0.018, years: 15, note: 'Long term and cheap, but only for building work.' },
    { kind: 'emergency', name: 'Short-term lender', max: Math.max(20_000, T * 0.12), rate: 0.19, years: 1, note: 'Fast money at a painful price. The board will not like it.' },
  ].map((x) => ({ ...x, max: Math.floor(x.max / 5000) * 5000 })) as any;
}
export function clubAssets(): number { const st = my().stadium; let v = 0; for (const s of Object.values(st.stands)) v += STAND_LEVELS[s.lvl].cost * 0.55; for (const [k, l] of Object.entries(st.mods)) for (let i = 0; i < l; i++) v += MODS[k].cost[i] * 0.45; return v; }
export function borrow(kind: Loan['kind'], amount: number): string | null {
  const o = loanOffers().find((x) => x.kind === kind); if (!o) return 'That loan is not available.';
  if (amount < 5000) return 'The smallest loan is £5,000.';
  if (amount > o.max) return `The most they will lend is ${money(o.max)}.`;
  addLoan(kind, o.name, amount, o.rate, o.years); earn('loanIn', amount);
  if (kind === 'emergency') { my().board.members.forEach((m) => { m.conf = clamp(m.conf - (m.agenda === 'finance' ? 8 : 3), 0, 100); }); }
  S.owner.style.prudent = clamp(S.owner.style.prudent - (kind === 'emergency' ? 4 : 1.5), 0, 100);
  news({ cat: 'finance', mine: true, title: `${me().name} borrow ${money(amount)}`, body: `The club has agreed ${o.name.toLowerCase()} of ${money(amount)} at ${(o.rate * 100).toFixed(1)}% over ${o.years} year${o.years > 1 ? 's' : ''}.` });
  return null;
}
export function addLoan(kind: Loan['kind'], name: string, amount: number, rate: number, years: number): void {
  my().loans.push({ id: uid(), kind, name, left: amount, orig: amount, rate, weekly: Math.ceil(amount / (years * 52)) }); syncDebt();
}
export function repay(id: number, amount: number): string | null {
  const l = my().loans.find((x) => x.id === id); if (!l) return 'Loan not found.';
  amount = Math.min(amount, l.left); if (!canPay(amount)) return 'Not enough in the bank.';
  spend('repay', amount); l.left -= amount; my().loans = my().loans.filter((x) => x.left > 1); syncDebt();
  S.owner.style.prudent = clamp(S.owner.style.prudent + 1.2, 0, 100); return null;
}
export const syncDebt = () => { me().debt = Math.round(totalDebt()); };
export function serviceDebt(): void {
  for (const l of my().loans) {
    spend('interest', (l.left * l.rate) / 52); const r = Math.min(l.left, l.weekly); if (r > 0) { spend('repay', r); l.left -= r; }
  }
  my().loans = my().loans.filter((l) => l.left > 1); syncDebt();
}

// ---------- owner's own money ----------
export function invest(amount: number): string | null {
  if (amount < 1000) return 'Enter at least £1,000.'; if (S.owner.wealth < amount) return `You have ${money(S.owner.wealth)} of your own money.`;
  S.owner.wealth -= amount; S.owner.invested += amount; earn('invest', amount); my().crisis = me().bal > 0 ? 0 : my().crisis;
  const k = clamp(amount / Math.max(20_000, annualTurnover() * 0.05), 0.3, 5);
  S.owner.style.investor = clamp(S.owner.style.investor + k, 0, 100); my().board.members.forEach((m) => { m.conf = clamp(m.conf + k * 0.8, 0, 100); });
  my().sup.happy = clamp(my().sup.happy + k * 0.5, 0, 100);
  return null;
}
export function maxDividend(): number { const last = my().fin.seasons.at(-1); return Math.max(0, Math.floor(Math.min(me().bal * 0.4, last ? Math.max(0, profit(last)) * 0.6 : 0) - (my().fin.cur.out.dividend ?? 0))); }
export function dividend(amount: number): string | null {
  if (amount < 1000 || amount > maxDividend()) return `The most you can take is ${money(maxDividend())}. Dividends come out of last season’s profit.`;
  spend('dividend', amount); S.owner.wealth += Math.round((amount * my().board.stake) / 100);
  my().sup.happy = clamp(my().sup.happy - clamp((amount / Math.max(1, annualTurnover())) * 90, 1, 12), 0, 100);
  news({ cat: 'finance', mine: true, title: `Owner takes ${money(amount)} dividend`, body: `${S.owner.name} has taken a dividend from ${me().name}. Supporters’ groups questioned the timing.` });
  return null;
}

// ---------- sustainability rules ----------
export function ffpStatus() {
  const t = TIERS[myTier()], f = my().fin; const past = f.seasons.slice(-2); const results = [...past.map((x) => x.psr), psrResult(f.cur)];
  const loss = -Math.min(0, sum(results)); const limit = t.ffpLoss * ((past.length + 1) / 3);
  const wages = (playerWages() * 52) / Math.max(1, annualTurnover());
  return { loss, limit, used: loss / limit, wages, wageLimit: t.wageRatio, breach: loss > limit, wageBreach: wages > t.wageRatio };
}
export function overdraft(): number { return Math.round(annualTurnover() * 0.06 + 8_000); }

/** The club's market value, used for takeovers, share sales and acquisitions. */
/** What a buyer pays per pound of income, by tier. Shared with clubValue so buying and selling use one scale. */
/** However much a club owes, its name, ground and league place are worth something to a buyer. */
export const DEBT_FLOOR = 0.12;
export const VALUE_MULT = [2.4, 1.7, 1.25, 1.1, 1, 0.95, 0.9];
export const worthOf = (ca: number, age: number) => sqVal(ca, age);
export function valuation(): number {
  const t = myTier(); const mult = VALUE_MULT[t]; const sq = sum(mySquad().filter((p) => !p.loan).map((p) => sqVal(p.ca, p.age)));
  const gross = annualTurnover() * mult + clubAssets() * 0.6 + sq * 0.5 + me().fans * 12 + me().bal * 0.8; return Math.max(15_000, Math.round(Math.max(gross * DEBT_FLOOR, gross - totalDebt())));
}
let sqVal: (ca: number, age: number) => number = () => 0;
export const bindSquadValue = (f: typeof sqVal) => { sqVal = f; };
export const runway = () => { const w = doneWeeks().slice(-6); if (w.length < 3) return null; const n = sum(w.map((x) => totIn(x, true) - (x.in.season ?? 0) - (x.in.transfersIn ?? 0) - totOut(x) + (x.out.transfersOut ?? 0) + (x.out.construction ?? 0))) / w.length; return n >= 0 ? Infinity : me().bal / -n; };
export const finAbs = abs;
