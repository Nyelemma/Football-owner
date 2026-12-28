import { useMemo, useState } from 'react';
import { S, avg, money, seasonName, squadOf, tierOf } from '../../engine/ctx';
import { DIVS } from '../../engine/data';
import { clubsForSale, takeOver } from '../../engine/newgame';
import { posOf } from '../../engine/competitions';
import { rating } from '../../engine/clubs';
import { act, bump, go, leaveGame, queueSave } from '../store';
import { Badge } from '../art';
import { Confirm, Head, Table } from '../parts';
/** Shown after an owner sells up: the career continues with another club. */
export function Between() {
  const list = useMemo(clubsForSale, [S.s, S.w, S.me]); const [pick, set] = useState<(typeof list)[0] | null>(null); const last = S.owner.clubsRun.at(-1);
  return <main style={{ margin: 0 }}><div className="page"><Head title="Between clubs" action={<button className="btn" onClick={() => void leaveGame()}>Save and leave</button>}>{last ? `You owned ${last.name} from ${seasonName(last.from)} to ${seasonName(last.to)}. Best finish: ${last.best}. ` : ''}You have {money(S.owner.wealth)} to invest. Your reputation, achievements and history stay with you.</Head>
    <section className="card flush"><header><h2>Clubs you could buy today</h2></header><Table rows={list} id={(x) => x.c.id} cols={[{ k: 'c', h: 'Club', cell: (x) => <span className="clubcell"><Badge b={x.c.badge} size={26} /><b>{x.c.name}</b></span> }, { k: 'd', h: 'League', cell: (x) => `${DIVS[x.c.div].name}${posOf(x.c) ? `, ${posOf(x.c)}` : ''}` }, { k: 'r', h: 'Squad', n: true, hm: true, cell: (x) => `${Math.round(rating(x.c))} (avg age ${Math.round(avg(squadOf(x.c.id).map((p) => p.age)))})` }, { k: 'g', h: 'Ground', n: true, hm: true, cell: (x) => x.c.cap.toLocaleString('en-GB') }, { k: 'b', h: 'Bank / debt', n: true, hm: true, cell: (x) => `${money(x.c.bal)} / ${money(x.c.debt)}` }, { k: 'n', h: 'Situation', hm: true, cell: (x) => <span className="muted small">{x.note}</span> }, { k: 'p', h: 'Price', n: true, get: (x) => x.price, cell: (x) => <button className="btn sm pri" onClick={() => set(x)}>Buy for {money(x.price)}</button> }]} /></section></div>
    {pick && <Confirm title={`Buy ${pick.c.name}?`} yes={`Pay ${money(pick.price)}`} body={<p>You take on the club’s {money(pick.c.debt)} of debt and {squadOf(pick.c.id).length} players in the {DIVS[pick.c.div].name}, level {tierOf(pick.c) + 1} of the pyramid. You will have {money(S.owner.wealth - pick.price)} left.</p>} onYes={() => { if (act(() => takeOver(pick.c.id, pick.price), `Welcome to ${pick.c.name}.`)) { go(''); bump(); queueSave(50); } }} onClose={() => set(null)} />}</main>;
}
