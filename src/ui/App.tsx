import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { bump, ui, useGame, useRoute } from './store';
import { Shell } from './Shell';
import { Start } from './Start';
import { Between } from './pages/Between';
import { Dashboard } from './pages/Dashboard';
const P = (f: () => Promise<any>, n: string) => lazy(() => f().then((m) => ({ default: m[n] })));
const football = () => import('./pages/Football'), market = () => import('./pages/Transfers'), biz = () => import('./pages/Business'), own = () => import('./pages/Ownership'), world = () => import('./pages/World');
const PAGES: Record<string, React.ComponentType<{ sub: string }>> = {
  inbox: P(world, 'Inbox'), news: P(world, 'NewsPage'), competitions: P(world, 'Competitions'), club: P(world, 'ClubPage'),
  squad: P(football, 'Squad'), player: P(football, 'PlayerPage'), academy: P(football, 'Academy'), staff: P(football, 'Staff'), transfers: P(market, 'Transfers'),
  finance: P(biz, 'Finance'), commercial: P(biz, 'Commercial'), supporters: P(biz, 'Supporters'), stadium: P(() => import('./pages/StadiumPage'), 'StadiumPage'),
  boardroom: P(own, 'Boardroom'), empire: P(own, 'Empire'), history: P(own, 'History'), career: P(own, 'Career'), settings: P(() => import('./pages/Settings'), 'Settings'),
};
class Guard extends Component<{ children: ReactNode; k: string }, { err: Error | null }> {
  state = { err: null as Error | null }; static getDerivedStateFromError(err: Error) { return { err }; } componentDidCatch(e: Error) { console.error(e); } componentDidUpdate(p: { k: string }) { if (p.k !== this.props.k && this.state.err) this.setState({ err: null }); }
  render() { return this.state.err ? <div className="card crit stack" role="alert"><h2>This screen could not be shown</h2><p className="soft">Your career is safe. Try another page, or reload to open your last save.</p><p className="small muted">{this.state.err.message}</p><div className="row"><button className="btn" onClick={() => location.reload()}>Reload the game</button></div></div> : this.props.children; }
}
export function App() {
  const S = useGame(); const [page = '', ...rest] = useRoute(); useEffect(() => { if (ui.screen === 'boot') { ui.screen = 'start'; bump(); } }, []);
  if (ui.screen !== 'game' || !S) return <><Start /><Toasts /></>; if (S.phase === 'between') return <><Between /><Toasts /></>;
  const Page = PAGES[page]; return <><Shell page={page}><Guard k={page + rest.join()}><Suspense fallback={<div className="empty" role="status">Loading…</div>}><div className="page" key={page + (page === 'player' || page === 'club' ? rest[0] : '')}>{Page ? <Page sub={rest.join('/')} /> : <Dashboard />}</div></Suspense></Guard></Shell><Toasts /></>;
}
const Toasts = () => <div className="toasts" role="status" aria-live="polite">{ui.toasts.map((t) => <div key={t.id} className={`toast ${t.bad ? 'bad' : ''}`}>{t.text}</div>)}</div>;
