import { S, me, my, sum } from '../src/engine/ctx';
import { newCareer } from '../src/engine/newgame';
import { advanceWeek, WeekReport } from '../src/engine/advance';
import { resolve } from '../src/engine/events';
import { processSale } from '../src/engine/newgame';
import type { NewClub } from '../src/engine/newgame';
import type { StyleKey } from '../src/engine/types';

export const testClub: NewClub = { name: 'Testwick Town', short: 'TES', nick: 'The Testers', ground: 'Test Park', region: 'N', badge: { shape: 'shield', pattern: 'plain', emblem: 'ball', c1: '#c8102e', c2: '#ffffff', c3: '#ffffff' }, home: { pattern: 'plain', c1: '#c8102e', c2: '#ffffff', c3: '#ffffff' }, away: { pattern: 'plain', c1: '#ffffff', c2: '#c8102e', c3: '#c8102e' } };
export const start = (scenario = 'nonleague', seed = 42, style: StyleKey = 'community') => newCareer({ owner: 'Pat Tester', style, scenario, club: testClub, seed, year: 2026 });
export type Bot = () => void;
/** Advance one week, answering anything outstanding with its default choice first. */
export function week(bot?: Bot, choose: (d: (typeof S.decisions)[0]) => string = (d) => d.def): WeekReport {
  for (const d of [...S.decisions]) if (d.until <= S.s * 52 + S.w) { const r = resolve(d.id, choose(d)); if (r.startsWith('ERR')) resolve(d.id, d.def); processSale(); }
  bot?.(); for (const d of [...S.decisions]) if (d.until <= S.s * 52 + S.w) resolve(d.id, d.def); return advanceWeek();
}
export function season(bot?: Bot): void { const s = S.s; let g = 0; while (S.s === s && S.phase === 'playing' && g++ < 60) { const r = week(bot); if (r.blocked) throw new Error('blocked: ' + r.blocked); } }
export { S, me, my, sum };
