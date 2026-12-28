// @ts-nocheck -- compares match-day condition of the owner's club with its division
import { S, me, my, start, week } from './helpers';
import { sensible } from './bot';
import { rating, strength, pickXI, chemistry, mgrQ } from '../src/engine/clubs';
import { avg, squadOf } from '../src/engine/ctx';
const [sc, sd] = process.argv.slice(2); start(sc, +sd);
for (let i = 0; i < 100; i++) { week(sensible); if (S.w % 9 === 5 && S.w > 5 && S.w < 46) { const f = (c) => { const xi = pickXI(c); const st = strength(c, xi); return { r: rating(c), fit: avg(xi.map((x) => x.p.fit)), mor: avg(xi.map((x) => x.p.mor)), frm: avg(xi.map((x) => x.p.frm)), ch: st.chem, mg: c.mgr.tac, n: squadOf(c.id).filter((p) => !p.youth && !p.injW).length, eff: st.ovr, att: st.att, def: st.def, suit: st.suit }; }; const all = S.divs[me().div].rows.map((r) => S.clubs[r.id]).filter((c) => c !== me()).map(f); const m = f(me()); console.log(S.s, S.w, 'pos', S.divs[me().div].rows.slice().sort((a, b) => b.pts - a.pts).findIndex((r) => r.id === S.me) + 1, Object.keys(m).map((k) => typeof m[k] === 'number' ? `${k} ${m[k].toFixed(1)}/${avg(all.map((x) => x[k])).toFixed(1)}` : `${k} ${m[k]} | ${all[0][k]}`).join('  ')); } }
