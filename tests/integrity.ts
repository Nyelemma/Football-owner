import { expect } from 'vitest';
import { S, my } from './helpers';
import { DIVS } from '../src/engine/data';
import { totIn, totOut } from '../src/engine/finance';
const finite = (o: unknown, path = 'S', seen = new Set<unknown>()): string | null => { if (typeof o === 'number') return Number.isFinite(o) ? null : path; if (o && typeof o === 'object') { if (seen.has(o)) return null; seen.add(o); for (const [k, v] of Object.entries(o)) { const r = finite(v, `${path}.${k}`, seen); if (r) return r; } } return null; };
/** Rules that must hold at the end of any season, whatever happened in it. */
export function integrity(): void {
  for (const d of S.divs) { expect(d.rows.length, d.name).toBe(DIVS[d.id].size); expect(new Set(d.rows.map((r) => r.id)).size).toBe(d.rows.length); for (const r of d.rows) expect(S.clubs[r.id].div).toBe(d.id); }
  const seen = new Set<number>(); for (const c of Object.values(S.clubs)) for (const id of c.squad) { expect(S.players[id], `${c.name} lists a missing player`).toBeTruthy(); expect(seen.has(id), 'player in two squads').toBe(false); seen.add(id); expect(S.players[id].club).toBe(c.id); }
  for (const p of Object.values(S.players)) if (p.club) expect(S.clubs[p.club].squad.includes(p.id), `${p.name} not in squad`).toBe(true);
  for (const f of my().fin.seasons.filter((x) => (x as any).close !== undefined)) expect(Math.abs((f as any).open + totIn(f) - totOut(f) - (f as any).close)).toBeLessThan(2); expect(finite(S)).toBeNull();
}
