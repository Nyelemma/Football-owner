import type { GameState } from '../engine/types';
import { SAVE_VERSION } from '../engine/newgame';
import { realGrounds } from '../engine/clubs';

/** Each step upgrades a save by one version. Add new steps at the end; never edit an old one. */
const steps: Record<number, (s: any) => void> = {
  20: (s) => { s.settings = { report: true, autosave: true, autoRenew: false, autoFill: true, ...s.settings }; },
};
export function migrate(o: any): GameState {
  if (!o || typeof o !== 'object' || typeof o.version !== 'number') throw new Error('The save has no version number.');
  if (o.version > SAVE_VERSION) throw new Error('This career was saved by a newer version of the game. Refresh the page and try again.');
  while (o.version < SAVE_VERSION) { const f = steps[o.version]; if (!f) throw new Error(`Version ${o.version} saves cannot be opened.`); f(o); o.version++; } try { realGrounds(o); } catch { /* names only: never a reason not to open a career */ } return o as GameState;
}
export function validate(s: GameState): string | null {
  if (!s.clubs || !s.players || !Array.isArray(s.divs) || s.divs.length < 9) return 'the football world is missing'; if (s.phase === 'playing' && (!s.my || !s.clubs[s.me])) return 'your club is missing'; if (!Number.isFinite(s.s) || !Number.isFinite(s.w)) return 'the date is missing';
  if (s.phase === 'playing' && !Number.isFinite(s.clubs[s.me].bal)) return 'the bank balance is missing'; for (const d of s.divs) for (const r of d.rows) if (!s.clubs[r.id]) return `a club is missing from ${d.name}`; return null;
}
