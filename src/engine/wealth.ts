import { S, clamp, gauss, money, rnd } from './ctx';
import { mail } from './news';

/** Where an owner can keep personal money. Rates are per week. */
export const FUNDS: Record<string, { name: string; desc: string; risk: string; mu: number; sd: number; fee: number }> = {
  savings: { name: 'Savings account', desc: 'About 2% a year. It never falls.', risk: 'No risk', mu: 0.0004, sd: 0, fee: 0 },
  property: { name: 'Rental property', desc: 'Usually 3 to 5% a year. Selling costs 3%.', risk: 'Low risk', mu: 0.0008, sd: 0.004, fee: 0.03 },
  shares: { name: 'Share portfolio', desc: 'Good years and bad years. Better than property in the long run.', risk: 'Medium risk', mu: 0.0013, sd: 0.018, fee: 0.005 },
  startups: { name: 'Start-up companies', desc: 'Most go nowhere. Now and then one makes a fortune.', risk: 'High risk', mu: -0.001, sd: 0.03, fee: 0.05 },
};
/** Things money can buy. They bring standing and a little legacy, but no return. */
export const THINGS: { id: string; name: string; desc: string; cost: number; rep: number; pts: number }[] = [
  { id: 'car', name: 'Classic car', desc: 'Parked where everyone can see it.', cost: 80_000, rep: 0.5, pts: 5 },
  { id: 'horse', name: 'Racehorse', desc: 'It came fourth once.', cost: 350_000, rep: 1, pts: 10 },
  { id: 'house', name: 'Country house', desc: 'Somewhere to entertain directors.', cost: 1_800_000, rep: 2, pts: 25 },
  { id: 'found', name: 'Charitable foundation', desc: 'Your name on libraries, pitches and scholarships.', cost: 5_000_000, rep: 5, pts: 80 },
  { id: 'yacht', name: 'Yacht', desc: 'Useful for summer transfer talks.', cost: 14_000_000, rep: 2, pts: 40 },
  { id: 'gallery', name: 'Public art gallery', desc: 'A gift to the city, with your name above the door.', cost: 40_000_000, rep: 7, pts: 160 },
];
export const held = (k: string) => S.owner.funds?.[k]?.v ?? 0;
export const netWorth = () => S.owner.wealth + Object.values(S.owner.funds ?? {}).reduce((a, x) => a + x.v, 0);
export const thingPoints = () => THINGS.filter((t) => S.owner.things?.includes(t.id)).reduce((a, t) => a + t.pts, 0);
export function tickWealth(): void {
  const o = S.owner; if (!o.funds) { o.funds = {}; if (o.wealth > 100_000) mail('Your accountant', 'Your money could be working harder', `You have ${money(o.wealth)} sitting in a current account, where it earns nothing. You can put it into savings, property, shares or new companies.`, 'career/money'); }
  for (const [k, x] of Object.entries(o.funds)) { const f = FUNDS[k]; if (!f || x.v <= 0) continue; let r = f.mu + f.sd * gauss(); if (k === 'startups') { const l = rnd(); if (l < 0.004) { r = 1.4 + rnd() * 1.6; mail('Your accountant', 'One of your companies has been bought', `Your start-up holdings are worth ${money(x.v * (1 + r))}, up from ${money(x.v)}.`, 'career/money'); } else if (l < 0.011) { r = -0.3; mail('Your accountant', 'One of your companies has failed', `Your start-up holdings fell to ${money(x.v * 0.7)}.`, 'career/money'); } } x.v = Math.max(0, Math.round(x.v * (1 + clamp(r, -0.6, 4)))); }
}
export function putIn(k: string, n: number): string | null { const o = S.owner; n = Math.round(n); if (!FUNDS[k] || !(n > 0)) return 'Choose an amount first.'; if (n > o.wealth) return `You have ${money(o.wealth)} to hand.`; o.wealth -= n; const x = ((o.funds ??= {})[k] ??= { v: 0, paid: 0 }); x.v += n; x.paid += n; return null; }
export function takeOut(k: string, n: number): string | null { const x = S.owner.funds?.[k]; if (!x || !(n > 0)) return 'Choose an amount first.'; n = Math.min(Math.round(n), x.v); x.paid = Math.round(x.paid * (1 - n / Math.max(1, x.v))); x.v -= n; S.owner.wealth += Math.round(n * (1 - FUNDS[k].fee)); if (x.v <= 0) delete S.owner.funds![k]; return null; }
export function buyThing(id: string): string | null { const t = THINGS.find((x) => x.id === id), o = S.owner; if (!t) return 'Not for sale.'; if (o.things?.includes(id)) return 'You already own it.'; if (o.wealth < t.cost) return `It costs ${money(t.cost)} and you have ${money(o.wealth)} to hand.`; o.wealth -= t.cost; (o.things ??= []).push(id); o.rep = clamp(o.rep + t.rep, 0, 100); if (id === 'found') o.style.community = clamp(o.style.community + 8, 0, 100); return null; }
