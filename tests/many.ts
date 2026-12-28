// @ts-nocheck -- balance across seeds: npx tsx tests/many.ts <scenario> <seasons> <seed...>
import { S, me, my, start, season } from './helpers';
import { sensible } from './bot';
import { rating } from '../src/engine/clubs';
import { avg, sum } from '../src/engine/ctx';
const [sc, n, ...seeds] = process.argv.slice(2);
for (const sd of seeds) { start(sc, +sd); const o = [];
  for (let i = 0; i < +n; i++) { season(process.env.PASSIVE ? undefined : sensible); if (S.phase !== 'playing') { o.push('LEFT'); break; } const a = my().archive[0], f = a.fin; const d = S.divs[me().div].rows.map((r) => rating(S.clubs[r.id]));
    o.push(`${a.divName.replace(/EFL |League|Northern|Southern/g, '').trim() || 'PL'}#${a.pos}${/romoted/.test(a.outcome) ? '^' : /elegated/.test(a.outcome) ? 'v' : ''} ${Math.round(me().bal / 1000)}k w${Math.round((f.out.wages ?? 0) / Math.max(1, sum(Object.values(f.in))) * 100)}% o${rating(me()).toFixed(0)}/${avg(d).toFixed(0)} oi${Math.round((f.in.otherIn ?? 0) / 1000)}k`); }
  console.log(sc, sd, '\n   ' + o.join('\n   ')); }
