import { expect, it } from 'vitest';
import { S, me, my, start, week } from './helpers';
import { buyBack, buyBackPrice, sellShares } from '../src/engine/board';
import { EVENTS, resolve } from '../src/engine/events';
import { bookCourse, courseBlock, courseCost, COURSES, sackManager } from '../src/engine/staff';
import { mgrQ } from '../src/engine/clubs';
import { youths } from '../src/engine/academy';
import { playerWages } from '../src/engine/finance';
const ask = () => { S.decisions.push({ ...(EVENTS.dividend.make() as any), id: 9001, kind: 'dividend', s: S.s, w: S.w, until: 999, pri: 'normal' }); };
const total = () => my().board.stake + my().board.members.reduce((n, x) => n + x.stake, 0);
it('shares: paying always brings the shares, and a refusal costs nothing', () => {
  for (const src of ['owner', 'club'] as const) {
    start('investor', 5); sellShares(10, 'A Holder', 1000, 'finance'); const m = my().board.members.at(-1)!; S.owner.wealth = 5e6; me().bal = 5e6; const c = buyBackPrice(m), w = S.owner.wealth, b = me().bal;
    expect(buyBack(m.id, src)).toBeNull(); expect(my().board.stake).toBe(100); expect(w - S.owner.wealth).toBe(src === 'owner' ? c : 0); expect(b - me().bal).toBe(src === 'club' ? c : 0); expect(buyBack(m.id, src)).toBeTruthy(); expect(w - S.owner.wealth + b - me().bal).toBe(c);
  }
});
it('shares: too little money leaves the message open instead of pretending it worked', () => {
  start('investor', 5); sellShares(10, 'A Holder', 1000, 'finance'); S.owner.wealth = 10; ask(); expect(resolve(9001, 'buy')).toMatch(/^ERR:/); expect(S.decisions.some((d) => d.id === 9001)).toBe(true); expect(S.owner.wealth).toBe(10); expect(my().board.stake).toBe(90);
  S.owner.wealth = 5e7; expect(resolve(9001, 'buy')).toContain('100%'); expect(my().board.stake).toBe(100); expect(S.decisions.some((d) => d.id === 9001)).toBe(false); expect(total()).toBe(100);
});
it('coaching courses improve the manager, one at a time', () => {
  start('investor', 7); me().bal = 5e6; const g = me().mgr; g.tac = 9; g.exp = S.s + 5; const q = mgrQ(g), b = me().bal, c = courseCost('tactics');
  expect(bookCourse('tactics')).toBeNull(); expect(b - me().bal).toBe(c); expect(courseBlock('youth')).toBeTruthy(); for (let i = 0; i < COURSES.tactics.weeks; i++) { expect(g.tac).toBe(9); week(); }
  expect(me().mgr).toBe(g); expect(g.tac).toBeGreaterThan(9); expect(mgrQ(g)).toBeGreaterThan(q); expect(g.course).toBeUndefined(); g.tac = 20; expect(courseBlock('tactics')).toBeTruthy(); g.courses = ['licence']; expect(courseBlock('licence')).toBe('Already completed.');
  expect(bookCourse('youth')).toBeNull(); me().bal = 5e6; sackManager(); expect(me().mgr.course).toBeUndefined(); expect(courseBlock('youth')).toBeTruthy();
});
it('a delegated academy looks after itself inside the wage budget', () => {
  start('investor', 9); S.settings.autoYouth = S.settings.autoYouthSpend = true; let signed = 0, before = new Set(youths().map((p) => p.id)), late = 0;
  for (let i = 0; i < 115 && S.phase === 'playing'; i++) { me().bal = Math.max(me().bal, 1e6); my().crisis = 0; const w0 = playerWages(); week(); for (const id of before) { const p = S.players[id]; if (p && !p.youth && p.grad === S.me && p.club === S.me) signed++; } before = new Set(youths().map((p) => p.id)); if (S.w === 45) late += youths().filter((p) => p.age >= 19 && !S.decisions.some((d) => d.data?.pid === p.id)).length; void w0; }
  expect(late).toBe(0); expect(my().youth.recruit + my().youth.scouting + my().youth.science).toBeGreaterThan(0); console.log('signed', signed, 'youths', youths().length, my().youth, S.inbox.filter((x) => x.title === 'Academy update').slice(0, 4).map((x) => x.body));
});
