import type { SponsorOffer } from './types';
import { S, avg, chance, clamp, curve, me, money, my, myTier, nice, pick, rf, ri, shuffle, uid } from './ctx';
import { COMM, DIVS, MERCH, REVIEW_WEEK, SECTORS, SLOTS, TIERS } from './data';
import { canPay, commercialRun, earn, spend, staffQ, styleLvl } from './finance';
import { mod } from './matchday';
import { nextDiv, posOf } from './competitions';
import { mail, news } from './news';

const cl = (k: string) => my().comm[k] ?? 0;
/** followers beyond the town: matters only for clubs with a national or international name */
export const reach = () => { const r = me().rep; return r < 38 ? 1 : Math.exp((r - 38) / 15.5); };
/** Sponsors pay for the division the club is about to play in, so promotion counts from the end of the season. */
const saleTier = () => DIVS[nextDiv(me())]?.tier ?? myTier();
/** +1 when promoted, -1 when relegated, once the season is decided. */
const moved = () => Math.sign(myTier() - saleTier());
export function exposure(tier = saleTier()): { label: string; v: number }[] {
  const t = TIERS[tier], c = me(); const m = my(); const att = m.attSeason.length ? avg(m.attSeason.slice(-8)) : Math.min(c.cap, c.fans * 0.36); const pos = posOf(c) || 12;
  return [
    { label: 'Club reputation', v: clamp(1 + (c.rep - t.repBase) * 0.028, 0.55, 1.9) }, { label: 'Attendances', v: clamp(Math.pow(att / t.gate, 0.4), 0.6, 1.6) }, { label: 'League position', v: clamp(1.13 - (pos - 1) * 0.012, 0.84, 1.13) },
    { label: 'Media centre & reach', v: 1 + mod('press') * 0.04 + cl('international') * 0.06 }, { label: 'Commercial team', v: 0.86 + staffQ('commercial', 0) * 0.018 + cl('partnerships') * 0.05 }, { label: 'Supporter mood', v: clamp(0.8 + m.sup.happy * 0.0034, 0.8, 1.14) },
    ...(S.empire.clubs.some((o) => o.partner.commercial) ? [{ label: 'Club network', v: 1 + S.empire.clubs.filter((o) => o.partner.commercial).length * (styleLvl('empire') >= 3 ? 0.0375 : 0.03) }] : []),
    { label: 'Ground', v: clamp(Math.pow(c.cap / (t.gate * 1.4), 0.12), 0.85, 1.2) }, { label: 'Owner standing', v: 1 + S.owner.rep * 0.0012 + (styleLvl('investor') >= 2 ? 0.06 : 0) },
  ];
}
const valueIn = (slot: string, tier: number) => TIERS[tier].sponsor * SLOTS[slot].weight * exposure(tier).reduce((a, x) => a * x.v, 1);
/** Going up always raises what a space is worth and going down always lowers it, even when the club is small for the new division. */
export const marketValue = (slot: string) => { const v = valueIn(slot, saleTier()), mv = moved(); return mv > 0 ? Math.max(v, valueIn(slot, myTier()) * 1.2) : mv < 0 ? Math.min(v, valueIn(slot, myTier()) * 0.85) : v; };
export function slotBlock(slot: string): string | null { const s = SLOTS[slot]; if (saleTier() > s.minTier) return s.desc; if (me().rep < s.minRep) return `Needs club reputation of ${s.minRep}.`; return null; }
export function makeOffers(slot: string, n = 3): void {
  const m = my(); m.offers = m.offers.filter((o) => o.slot !== slot || o.renewal); const base = marketValue(slot); const secs = shuffle(slot === 'supplier' ? ['Sportswear', 'Sportswear', 'Sportswear'] : slot === 'local2' ? ['Community', 'Food', 'Construction', 'Motoring'] : slot.startsWith('local') ? ['Construction', 'Food', 'Motoring', 'Community'] : slot.startsWith('intl') ? ['Travel', 'Technology', 'Banking', 'Crypto', 'Energy'] : Object.keys(SECTORS).filter((k) => k !== 'Sportswear')).slice(0, n); const used = new Set(m.sponsors.map((d) => d.brand)); const mv = moved(); const pos = mv > 0 ? 12 : mv < 0 ? 4 : posOf(me()) || 12;
  for (const sec of secs) { const sc = SECTORS[sec]; const opts = sc.brands.filter((b) => !used.has(b)); if (!opts.length) continue; const brand = pick(opts); used.add(brand); const annual = nice(base * sc.pay * rf(0.78, 1.08)); const tough = chance(0.5);
    const need = !tough ? undefined : chance(0.6) ? { kind: 'pos' as const, val: clamp(pos + ri(2, 7), 6, 18) } : { kind: 'att' as const, val: Math.round((my().lastAtt || me().fans * 0.36) * rf(0.65, 0.85)) }; const f = tough ? 1.12 : 1;
    m.offers.push({ id: uid(), slot, brand, sector: sec, annual: nice(annual * f), max: Math.round(annual * f * rf(1.06, 1.3) * (1 + staffQ('commercial', 2) * 0.004)), years: ri(1, slot === 'naming' ? 6 : 4), patience: ri(2, 4), until: S.s * 52 + S.w + 8, bonus: chance(0.6) ? { kind: pick(['promotion', 'top6', 'cup']), amount: nice(annual * rf(0.15, 0.45)) } : { kind: 'none', amount: 0 }, need, mood: 65, intl: slot.startsWith('intl') }); }
}
export function seekSponsors(slot: string): string | null {
  const b = slotBlock(slot); if (b) return b; if (my().sponsors.some((d) => d.slot === slot)) return 'That space is already sold.'; if (my().offers.some((o) => o.slot === slot)) return 'You already have offers to consider.'; const key = `seek:${slot}`; const last = my().know[hashKey(key)] ?? -99; const now = S.s * 52 + S.w; if (now - last < 4) return `Your team needs ${4 - (now - last)} more week${4 - (now - last) > 1 ? 's' : ''} to find new interest.`; my().know[hashKey(key)] = now; makeOffers(slot); return null;
}
const hashKey = (k: string) => -Array.from(k).reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 1e9;
export function negotiate(id: number, annual: number, years: number): { done?: boolean; msg: string; gone?: boolean } {
  const m = my(), o = m.offers.find((x) => x.id === id); if (!o) return { msg: 'The offer has lapsed.', gone: true }; const adj = o.max * (1 + (years - o.years) * -0.025);
  if (annual <= o.annual && years === o.years) return sign(o, annual, years);
  if (annual <= adj * rf(0.94, 1)) return sign(o, annual, years); o.patience--; if (o.patience <= 0 || annual > adj * 1.5) { m.offers = m.offers.filter((x) => x !== o); return { msg: `${o.brand} have walked away from the table.`, gone: true }; }
  const c = nice(Math.max(o.annual, Math.min(adj * 0.97, (o.annual + annual) / 2))); o.annual = c; o.years = years; return { msg: `${o.brand} will go to ${money(c)} a year for ${years} year${years > 1 ? 's' : ''}. ${o.patience === 1 ? 'They sound close to walking away.' : 'They are still talking.'}` };
}
function sign(o: SponsorOffer, annual: number, years: number): { done: boolean; msg: string } {
  const m = my(); if (m.sponsors.some((d) => d.slot === o.slot)) m.sponsors = m.sponsors.filter((d) => d.slot !== o.slot); m.sponsors.push({ id: uid(), slot: o.slot, brand: o.brand, sector: o.sector, annual, exp: S.s + years - (S.w > 40 ? 0 : 1), started: S.s, bonus: o.bonus, need: o.need, mood: 70, intl: o.intl }); m.offers = m.offers.filter((x) => x.slot !== o.slot);
  const sc = SECTORS[o.sector]; const f = o.slot === 'shirt' || o.slot === 'naming' ? 1 : 0.3; m.sup.groups.family = clamp(m.sup.groups.family + sc.mood * f, 0, 100); m.sup.groups.core = clamp(m.sup.groups.core + sc.mood * f * 0.6 - (o.slot === 'naming' ? 6 : 0), 0, 100); if (o.slot === 'naming') { m.stadium.naming = `${o.brand} ${m.stadium.moved || me().cap > 9000 ? 'Stadium' : 'Park'}`; me().ground = m.stadium.naming; }
  earn('sponsorship', annual * 0.08); news({ cat: 'commercial', mine: true, title: `${o.brand} sign as ${SLOTS[o.slot].name.toLowerCase()} partner`, body: `The ${years}-year agreement is worth ${money(annual)} a season.${sc.mood < 0 ? ` Some supporters are unhappy about a ${o.sector.toLowerCase()} sponsor.` : ''}`, big: o.slot === 'shirt' || o.slot === 'naming' }); if (m.sponsors.length >= 5) S.owner.ach.spons ??= `${S.s}`; return { done: true, msg: `Signed. ${o.brand} will pay ${money(annual)} a year.` };
}
export function dropSponsor(id: number): string | null { const m = my(), d = m.sponsors.find((x) => x.id === id); if (!d) return null; const fee = Math.round(d.annual * 0.35); if (!canPay(fee)) return `Breaking the contract costs ${money(fee)}.`; spend('otherOut', fee); endDeal(d.id); return null; }
function endDeal(id: number): void { const m = my(), d = m.sponsors.find((x) => x.id === id); m.sponsors = m.sponsors.filter((x) => x.id !== id); if (d?.slot === 'naming') { m.stadium.naming = undefined; me().ground = m.stadium.name; } }
export const sponsorWeekly = () => my().sponsors.reduce((a, d) => a + (d.annual * 0.92) / 52, 0);
export function tickCommercial(): void {
  const m = my(), now = S.s * 52 + S.w; earn('sponsorship', sponsorWeekly()); m.offers = m.offers.filter((o) => o.until > now);
  const pos = posOf(me()); const inSeason = S.w > 10 && S.w < 45;
  for (const d of [...m.sponsors]) { if (d.need && inSeason) { const ok = d.need.kind === 'pos' ? pos <= d.need.val : (avg(m.attSeason.slice(-4)) || d.need.val) >= d.need.val; d.mood = clamp(d.mood + (ok ? 0.8 : -2.2), 0, 100); if (d.mood < 30 && d.mood > 27.5) mail('Commercial', `${d.brand} are unhappy`, `They expected ${d.need.kind === 'pos' ? `a top-${d.need.val} position` : `crowds of ${d.need.val.toLocaleString('en-GB')}`}. If nothing changes they will end the deal.`, 'commercial', 'high'); if (d.mood <= 2) { endDeal(d.id); news({ cat: 'commercial', mine: true, title: `${d.brand} end ${me().name} deal`, body: `The sponsor used a performance clause to leave. The ${SLOTS[d.slot].name.toLowerCase()} space is open again.` }); } }
    if (d.exp === S.s && S.w === REVIEW_WEEK) { m.offers = m.offers.filter((o) => !(o.renewal && o.slot === d.slot)); const mv = moved(), div = DIVS[nextDiv(me())].name; const v = marketValue(d.slot) * SECTORS[d.sector].pay; if (d.mood > 40) { const a = nice(v * rf(0.9, 1.08)); m.offers.push({ id: uid(), slot: d.slot, brand: d.brand, sector: d.sector, annual: a, max: Math.round(a * rf(1.05, 1.25)), years: ri(1, 3), patience: 3, until: now + 12, bonus: d.bonus, need: mv && d.need?.kind === 'pos' ? { kind: 'pos', val: mv > 0 ? ri(14, 18) : ri(8, 12) } : d.need, mood: 72, renewal: true, intl: d.intl }); mail('Commercial', `${d.brand} want to renew`, `${mv > 0 ? `Promotion to the ${div} has made the club more attractive. ` : mv < 0 ? `Relegation to the ${div} has lowered what they will pay. ` : ''}Their deal ends this summer. They have opened with ${money(a)} a year; the current deal pays ${money(d.annual)}.`, 'commercial'); } else mail('Commercial', `${d.brand} will not renew`, 'Their deal ends this season and they are not interested in extending it.', 'commercial'); } }
  tickMerch(); // stadium events, membership
  const places = [0, 30, 110, 380, 1200, 3500][mod('hosp')]; if (cl('hospitality') && places) earn('commercial', places * cl('hospitality') * TIERS[myTier()].price * 0.13 * rf(0.6, 1.4) * (0.7 + staffQ('commercial') * 0.03)); if (cl('digital')) earn('commercial', me().fans * reach() * cl('digital') * 0.03 * 0.95); if (mod('bars') >= 1) earn('commercial', mod('bars') * mod('bars') * 55 * (1 + me().fans / 9000)); if (mod('boxes')) earn('hospitality', (([0, 12, 36, 90][mod('boxes')] * TIERS[myTier()].price * 520) / 52) * clamp(me().rep / 75, 0.35, 1.15));
  spend('commercialOut', commercialRun());
  for (const p of [...m.commProj]) { p.left--; if (p.left <= 0) { m.comm[p.key] = p.to; m.commProj = m.commProj.filter((x) => x !== p); news({ cat: 'commercial', mine: true, title: `${COMM[p.key].name}: level ${p.to} live`, body: `${COMM[p.key].effect(p.to)}.` }); } }
}
export function endSeasonSponsors(promoted: boolean, top6: boolean, cup: boolean): void { for (const d of [...my().sponsors]) { const b = d.bonus; if ((b.kind === 'promotion' && promoted) || (b.kind === 'top6' && top6) || (b.kind === 'cup' && cup)) { earn('sponsorship', b.amount); mail('Commercial', `${d.brand} bonus paid`, `${money(b.amount)} has arrived for meeting the ${b.kind === 'top6' ? 'top-six' : b.kind} target.`, 'commercial'); } } }
export function expireSponsors(): void { for (const d of [...my().sponsors]) if (d.exp < S.s) { endDeal(d.id); mail('Commercial', `${d.brand} deal has ended`, my().offers.some((o) => o.renewal && o.slot === d.slot) ? 'Their offer to renew is still open, but not for long.' : `The ${SLOTS[d.slot].name.toLowerCase()} space is free to sell.`, 'commercial', 'high'); } }

// ---------- merchandise ----------
export function merchDemand(id: string, price: number, quality: number, homeGame: boolean): number {
  const d = MERCH[id], m = my(), c = me(); const win = c.form.slice(-5).filter((x) => x === 'W').length; const el = Math.pow((d.ref * (0.85 + quality * 0.15)) / Math.max(1, price), 1.9); const supplier = m.sponsors.some((x) => x.slot === 'supplier') ? 1.2 : 1;
  const season = id === 'shirts' ? (S.w < 8 ? 2.4 : S.w > 20 && S.w < 26 ? 1.5 : 0.75) : id === 'scarves' || id === 'hats' ? (S.w > 14 && S.w < 36 ? 1.4 : 0.6) : 1; if (id === 'matchday' && !homeGame) return 0; const base = id === 'matchday' ? (m.lastAtt || c.fans * 0.36) * 2.2 : c.fans * reach() * 0.5;
  return base * d.rate * el * season * (0.55 + m.sup.happy * 0.0075) * (0.88 + win * 0.05) * (1 + mod('shop') * 0.18) * (1 + cl('retail') * 0.14) * (id === 'shirts' ? supplier * (1 + cl('international') * 0.08) : 1) * (0.9 + staffQ('commercial', 1) * 0.01);
}
export const unitCost = (id: string, q: number) => MERCH[id].cost * (0.7 + q * 0.3);
function tickMerch(): void { const home = S.myResults.some((r) => r.s === S.s && r.w === S.w && r.home); for (const l of my().merch) { const u = Math.round(merchDemand(l.id, l.price, l.quality, home) * rf(0.85, 1.15)); l.sold = u; l.sold52 = Math.round(l.sold52 * (51 / 52) + u); l.rev52 = Math.round(l.rev52 * (51 / 52) + u * l.price * 0.83); earn('merch', u * l.price * 0.83); spend('merchCost', u * unitCost(l.id, l.quality)); } }

// ---------- long-term commercial investment ----------
const LV = [9_000, 60_000, 420_000, 2_800_000, 14_000_000];
export function commNext(key: string) { const l = cl(key) + 1; if (l > 5) return null; const d = COMM[key]; const p = my().commProj.find((x) => x.key === key); const block = p ? `Ready in ${p.left} weeks.` : me().rep < d.minRep[l - 1] ? `Needs club reputation of ${d.minRep[l - 1]}.` : null; const t = TIERS[myTier()].sponsor / 52; return { to: l, cost: nice(LV[l - 1] * (d.base / 0.05)), weeks: 5 + l * 4, run: Math.round(d.run * (t + 400) * 1.2), block }; }
export function commInvest(key: string): string | null { const n = commNext(key); if (!n) return 'Already at the highest level.'; if (n.block) return n.block; if (!canPay(n.cost)) return `You need ${money(n.cost)}.`; spend('commercialOut', n.cost); my().commProj.push({ key, to: n.to, left: n.weeks, weeks: n.weeks }); return null; }
export const valueCurve = curve;
