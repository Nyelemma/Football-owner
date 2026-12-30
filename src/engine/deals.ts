import type { Player } from './types';
import { S, abs, avg, clamp, club, me, money, my, myTier } from './ctx';
import { SEASON_WEEKS, TIERS } from './data';
import { annualTurnover, earn, spend } from './finance';
import { mail } from './news';

// ---------- deals agreed in the one version that had instalments and buy-backs ----------
// Neither can be agreed any more. These finish what an existing career already signed up to.
export function tickDues(): void {
  const l = my().dues; if (!l?.length) return; const now = l.filter((x) => x.at <= abs()); if (!now.length) return; my().dues = l.filter((x) => x.at > abs());
  for (const x of now) { const c = S.clubs[x.club]; if (x.dir === 'out') { spend('transfersOut', x.amt); if (c) c.bal += x.amt; } else { earn('transfersIn', x.amt); if (c) c.bal -= x.amt; } }
  const t = (d: 'in' | 'out') => now.filter((x) => x.dir === d).reduce((a, x) => a + x.amt, 0); const names = (d: 'in' | 'out') => now.filter((x) => x.dir === d).map((x) => x.name).join(', ');
  if (t('out')) mail('Finance director', `Transfer instalments paid: ${money(t('out'))}`, `This summer’s payments were for ${names('out')}.`, 'transfers/done'); if (t('in')) mail('Finance director', `Transfer instalments received: ${money(t('in'))}`, `This summer’s payments were for ${names('in')}.`, 'transfers/done');
}
export const owed = (dir: 'in' | 'out') => (my().dues ?? []).filter((x) => x.dir === dir).reduce((a, x) => a + x.amt, 0);

export const buyBacks = (): Player[] => Object.values(S.players).filter((p) => p.bb && p.bb.club === S.me && p.bb.until >= S.s && p.club !== S.me && p.club > 0);
export const expireOptions = () => { for (const p of Object.values(S.players)) if (p.bb && (p.bb.until < S.s || !p.club)) delete p.bb; };

// ---------- what buyers will really pay ----------
/** Buyers offer less for a player far above our level, and less again once we are known to be selling. */
export function saleK(p: Player): number {
  const gap = p.ca - TIERS[myTier()].ability - 3; const level = clamp(1 - gap * 0.045, 0.5, 1); const sold = (my().fin.cur.in.transfersIn ?? 0) / Math.max(1, annualTurnover()); return +(level / (1 + Math.max(0, sold - 0.25) * 0.75)).toFixed(3);
}
export function saleNote(p: Player): string { const gap = p.ca - TIERS[myTier()].ability - 3; const sold = (my().fin.cur.in.transfersIn ?? 0) / Math.max(1, annualTurnover()); return sold > 0.4 ? 'Buyers know we have been selling, so offers are lower.' : gap > 3 ? 'Buyers know he has outgrown our level, so they offer less than he is worth.' : ''; }
void avg; void club; void me;
