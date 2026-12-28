import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Archive, ArrowLeftRight, Building2, CalendarDays, ChevronDown, CircleDollarSign, Gavel, Globe2, Handshake, HeartHandshake, House, Inbox, Landmark, Menu, Newspaper, Settings, Shirt, Sprout, Table2, UserRound, Users } from 'lucide-react';
import { S, fmtDate, me, money, my, ord, phaseName, seasonName } from '../engine/ctx';
import { DIVS } from '../engine/data';
import { posOf } from '../engine/competitions';
import { blocking } from '../engine/news';
import { Badge, luma } from './art';
import { href, play, ui } from './store';
import { WeekModal } from './WeekModal';

const NAV: [string, [string, string, typeof House][]][] = [
  ['', [['', 'Overview', House], ['inbox', 'Inbox', Inbox], ['news', 'News', Newspaper], ['competitions', 'Fixtures & tables', Table2]]],
  ['Football', [['squad', 'Squad', Shirt], ['transfers', 'Transfers', ArrowLeftRight], ['academy', 'Academy', Sprout], ['staff', 'Staff', Users]]],
  ['Business', [['finance', 'Finances', CircleDollarSign], ['commercial', 'Commercial', Handshake], ['stadium', 'Stadium', Building2], ['supporters', 'Supporters', HeartHandshake]]],
  ['Ownership', [['boardroom', 'Boardroom', Gavel], ['empire', 'Club network', Globe2], ['history', 'History', Archive], ['career', 'Your career', UserRound]]],
];
export function Shell({ page, children }: { page: string; children: ReactNode }) {
  const [open, set] = useState(false), [menu, setMenu] = useState(false); const mref = useRef<HTMLDivElement>(null); const c = me(); const unread = S.inbox.filter((m) => !m.read).length + S.decisions.length; const block = blocking(); const bids = my().bids.length; const pos = posOf(c);
  useEffect(() => { set(false); }, [page]); useEffect(() => { document.documentElement.style.setProperty('--club', luma(c.home.c1) < 0.12 ? '#e2e8f0' : c.home.c1); document.documentElement.style.setProperty('--club2', c.home.c2); document.title = `${c.name} | Chairman`; }, [c.home.c1, c.home.c2, c.name]);
  useEffect(() => { if (!menu) return; const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !mref.current?.contains(e.target as Node)) setMenu(false); }; addEventListener('pointerdown', f); addEventListener('keydown', f); return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', f); }; }, [menu]);
  const n = (k: string) => k === 'inbox' ? unread : k === 'transfers' ? bids : k === 'boardroom' ? my().board.meetings.filter((m) => !m.done).length : 0; const go = (m: 'week' | 'month' | 'decision') => { setMenu(false); void play(m); };
  return <div className="shell"><a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>{ui.busy && <div className="busy" />}
    <aside className={`side ${open ? 'open' : ''}`}><a className="club link" href={href('')}><Badge b={c.badge} size={44} founded={c.founded} /><span className="grow"><strong>{c.name}</strong><span className="small muted">{DIVS[c.div].name}</span></span></a>
      <nav aria-label="Main">{NAV.map(([g, items]) => <div key={g}>{g && <p>{g}</p>}{items.map(([k, l, I]) => <a key={k} className="nav" href={href(k)} aria-current={page === k ? 'page' : undefined}><I />{l}{n(k) > 0 && <span className={`count ${k === 'inbox' && block.length ? 'hot' : ''}`}>{n(k)}</span>}</a>)}</div>)}<p>Game</p><a className="nav" href={href('settings')} aria-current={page === 'settings' ? 'page' : undefined}><Settings />Settings & saves</a></nav></aside>
    {open && <button className="sr" onClick={() => set(false)}>Close menu</button>}
    <header className="topbar"><div className="fact"><span>{phaseName(S.w)}</span><b>{fmtDate(S.s, S.w)}</b></div><div className="fact opt"><span>Season</span><b>{seasonName(S.s)}, week {S.w + 1}</b></div><div className="fact"><span>Bank balance</span><b className={c.bal < 0 ? 'badc' : ''}>{money(c.bal)}</b></div><div className="fact hide-s"><span>League</span><b>{pos && S.divs[c.div].done ? ord(pos) : '–'}</b></div><div className="fact opt"><span>Board</span><b className={my().board.conf < 35 ? 'badc' : ''}>{Math.round(my().board.conf)}%</b></div><div className="fact opt"><span>Supporters</span><b className={my().sup.happy < 35 ? 'badc' : ''}>{Math.round(my().sup.happy)}%</b></div><div className="fact opt small muted" aria-live="off">{ui.saveErr ? <span className="badc">Not saved</span> : ui.saving ? 'Saving…' : ui.savedAt ? 'Saved' : ''}</div>
      <div className="go menu" ref={mref}>{block.length ? <a className="btn pri" href={href('inbox')} style={{ borderRadius: 7 }}><Inbox size={17} />Decide first</a> : <><button className="btn pri" disabled={ui.busy} onClick={() => go('week')}><CalendarDays size={17} />{ui.busy ? 'Playing…' : 'Next week'}</button><button className="btn pri" disabled={ui.busy} aria-label="More ways to advance" aria-expanded={menu} onClick={() => setMenu(!menu)}><ChevronDown size={18} /></button></>}{menu && <div className="pop"><button onClick={() => go('week')}>One week<small>Play the next round of matches</small></button><button onClick={() => go('month')}>Four weeks<small>Stops if something needs you</small></button><button onClick={() => go('decision')}>Until something needs me<small>Runs to the next decision, bid or new season</small></button></div>}</div></header>
    <main id="main" tabIndex={-1} style={{ outline: 'none' }}>{children}</main>
    <nav className="tabbar" aria-label="Quick">{([['', 'Home', House], ['inbox', 'Inbox', Inbox], ['squad', 'Squad', Shirt], ['finance', 'Money', Landmark]] as const).map(([k, l, I]) => <a key={k} href={href(k)} aria-current={page === k ? 'page' : undefined}><I />{l}{k === 'inbox' && unread > 0 && <span className={`count ${block.length ? 'hot' : ''}`}>{unread}</span>}</a>)}<button onClick={() => set(!open)} aria-expanded={open}><Menu />Menu</button></nav>
    {open && <div onClick={() => set(false)} style={{ position: 'fixed', inset: 0, zIndex: 29 }} />}{ui.week && <WeekModal w={ui.week} />}</div>;
}
