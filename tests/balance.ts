// @ts-nocheck -- command-line balance report: npx tsx tests/scratch.ts <scenario> <seasons> <seed>
import { S, me, my, start, season } from './helpers';
import { TIERS, DIVS } from '../src/engine/data';
import { rating, wagesOf } from '../src/engine/clubs';
import { avg, sum, money } from '../src/engine/ctx';
import { sensible } from './bot';
import { totIn, totOut, profit } from '../src/engine/finance';
const sc = process.argv[2] ?? 'nonleague', n = +(process.argv[3] ?? 6);
let t = Date.now(); start(sc, +(process.argv[4] ?? 7)); console.log('gen', Date.now() - t, 'ms players', Object.keys(S.players).length, 'json', JSON.stringify(S).length);
const world = () => DIVS.slice(0, 8).filter((d) => d.id !== 6).map((d) => { const c = S.divs[d.id].rows.map((r) => S.clubs[r.id]); return `${d.short}:${avg(c.map(rating)).toFixed(1)}/${Math.round(avg(c.map(wagesOf)) / 1000 * 10) / 10}k/sq${avg(c.map((x) => x.squad.length)).toFixed(0)}/r${avg(c.map((x) => x.rep)).toFixed(0)}/f${Math.round(avg(c.map((x) => x.fans)))}`; }).join(' ');
console.log(world());
for (let i = 0; i < n; i++) {
  t = Date.now(); const start = me().bal; const g = (S.divs[1].rows, 0); void g; season(process.argv[5] === 'passive' ? undefined : sensible); const a = my().archive[0]; if (!a || S.phase !== 'playing') { console.log('left club', S.phase); break; }
  const f = a.fin; console.log(`S${a.s} ${a.divName} ${a.pos} ${a.outcome} att ${a.att} cap ${me().cap} fans ${me().fans} rep ${me().rep} happy ${my().sup.happy} board ${my().board.conf} bal ${money(start)}→${money(me().bal)} debt ${money(me().debt)} P&L ${money(profit(f))} ms ${Date.now() - t} pts ${a.table[0].pts}-${a.table.at(-1)!.pts} gpg ${(sum(a.table.map((r) => r.gf)) / sum(a.table.map((r) => r.p)) * 2).toFixed(2)} sq ${me().squad.length} own ${rating(me()).toFixed(1)}`);
  console.log('  IN ', Object.entries(f.in).map(([k, v]) => `${k} ${money(v!)}`).join(', ')); console.log('  OUT', Object.entries(f.out).map(([k, v]) => `${k} ${money(v!)}`).join(', ')); void totIn; void totOut;
  if (i % 3 === 2) console.log(world());
}
console.log(world(), 'json', JSON.stringify(S).length, 'players', Object.keys(S.players).length); void TIERS;
