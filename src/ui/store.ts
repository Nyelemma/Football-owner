import { useSyncExternalStore } from 'react';
import { S, abs, me, my, seasonName, setState } from '../engine/ctx';
import { DIVS } from '../engine/data';
import type { GameState, MatchReport } from '../engine/types';
import { advanceWeek, type WeekReport } from '../engine/advance';
import { resolve } from '../engine/events';
import { processSale } from '../engine/newgame';
import { blocking } from '../engine/news';
import { occasion } from '../engine/live';
import { newId, persist, saveSlot, type Meta } from '../save/db';

/** The engine changes one big object in place; the screen redraws when this counter moves. */
let v = 0; const subs = new Set<() => void>();
export interface Toast { id: number; text: string; bad?: boolean }
export interface WeekView { weeks: number; reports: MatchReport[]; net: number; bal: number; reps: WeekReport[]; from: number }
export const ui: { screen: 'boot' | 'start' | 'game'; slot: string; slotName: string; saving: boolean; savedAt: number; saveErr: string; busy: boolean; toasts: Toast[]; week: WeekView | null; /** matches still to be shown live, by report id */ live: string[] } = { screen: 'boot', slot: '', slotName: '', saving: false, savedAt: 0, saveErr: '', busy: false, toasts: [], week: null, live: [] };
export const bump = () => { v++; subs.forEach((f) => f()); };
export function useGame() { useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => v); return S; }
let tid = 0; export function toast(text: string, bad = false): void { const t = { id: ++tid, text, bad }; ui.toasts = [...ui.toasts.slice(-2), t]; bump(); setTimeout(() => { ui.toasts = ui.toasts.filter((x) => x !== t); bump(); }, bad ? 6500 : 4200); }

type R = string | null | void | undefined | boolean | { ok?: boolean; done?: boolean; msg: string };
/** Run an owner action. Engine functions return a message when they refuse. */
export function act(fn: () => R, okMsg?: string): boolean {
  const r = fn(); let ok = true, msg = okMsg; if (typeof r === 'string' && r) { ok = false; msg = r; } else if (r === false) ok = false; else if (r && typeof r === 'object') { ok = !!(r.ok ?? r.done); msg = r.msg; } if (msg) toast(msg, !ok); else bump(); queueSave(); return ok;
}

// ---------- saving ----------
let timer: ReturnType<typeof setTimeout> | undefined, running: Promise<void> | null = null, again = false;
export const metaNow = (): Meta => ({ name: ui.slotName || me()?.name || 'Career', club: S.phase === 'playing' ? me().name : 'Between clubs', owner: S.owner.name, league: S.phase === 'playing' ? DIVS[me().div].name : '', season: seasonName(S.s), week: S.w, abs: abs(), crest: S.phase === 'playing' ? JSON.stringify(me().badge) : undefined });
export function queueSave(ms = 1800): void { if (ui.screen !== 'game' || !S?.settings.autosave) return; clearTimeout(timer); timer = setTimeout(() => void saveNow(), ms); }
export async function saveNow(manual = false): Promise<void> {
  if (!ui.slot || ui.screen !== 'game') return; clearTimeout(timer); if (running) { again = true; await running; if (!manual) return; } ui.saving = true; bump();
  running = (async () => { try { do { again = false; const r = await saveSlot(ui.slot, S, metaNow()); ui.savedAt = Date.now(); ui.saveErr = ''; if (r.conflict) toast('This career was also open in another tab. That version was kept as a backup in Settings.', true); } while (again); if (manual) toast('Career saved.'); } catch (e) { ui.saveErr = (e as Error).message; toast(ui.saveErr, true); } })(); await running; running = null; ui.saving = false; bump();
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && S?.settings.autosave) void saveNow(); });

export function enter(state: GameState, slot = newId(), name = ''): void { rebase(); setState(state); ui.slot = slot; ui.slotName = name || (state.phase === 'playing' ? state.clubs[state.me].name : state.owner.name); ui.screen = 'game'; ui.week = null; ui.live = []; go(''); bump(); void persist(); void saveNow(); }
export async function leaveGame(): Promise<void> { await saveNow(); ui.screen = 'start'; ui.week = null; go(''); bump(); }

// ---------- time ----------
export type Mode = 'week' | 'month' | 'decision';
export async function play(mode: Mode): Promise<void> {
  if (ui.busy || S.phase !== 'playing') return; const b = blocking(); if (b.length) { toast(`Answer this first: ${b[0].title}`, true); go('inbox'); return; }
  ui.busy = true; bump(); await new Promise((r) => setTimeout(r, 20)); const max = mode === 'week' ? 1 : mode === 'month' ? 4 : 26; const reps: WeekReport[] = []; const from = abs(); const big = (r: WeekReport) => S.settings.live !== 'off' && S.reports.some((x) => r.results.includes(x.id) && occasion(x));
  try { for (let i = 0; i < max; i++) { const known = new Set(S.decisions.map((d) => d.id)), bids = my().bids.length; const r = advanceWeek(); if (r.blocked) break; reps.push(r); const news = S.decisions.some((d) => !known.has(d.id)); if (mode !== 'week' && (news || my().bids.length > bids || blocking().length || r.newSeason || big(r))) break; if (i < max - 1) { bump(); await new Promise((q) => setTimeout(q, 0)); } } }
  catch (e) { console.error(e); toast('Something went wrong while simulating. Your last save is safe: reload the page to return to it.', true); ui.busy = false; bump(); return; }
  ui.busy = false; if (reps.length && S.settings.report) { const ids = new Set(reps.flatMap((r) => r.results)); ui.week = { weeks: reps.length, reps, reports: S.reports.filter((r) => ids.has(r.id)), net: reps.reduce((a, r) => a + r.net, 0), bal: me().bal, from }; const last = reps[reps.length - 1].results; ui.live = S.settings.live === 'off' ? [] : S.reports.filter((r) => last.includes(r.id) && (occasion(r) || (S.settings.live === 'all' && mode === 'week'))).map((r) => r.id).reverse(); } if (reps.some((r) => r.newSeason)) toast(`Season ${seasonName(S.s)} begins.`); bump(); queueSave(250);
}
export function choose(id: number, choice: string): void {
  const r = resolve(id, choice); if (r.startsWith('ERR:')) return toast(r.slice(4), true); if (processSale()) { go(''); bump(); queueSave(100); return; } if (r.startsWith('GO:')) go(r.slice(3)); else if (r) toast(r); bump(); queueSave();
}

// ---------- address ----------
export const go = (p: string) => { if (location.hash !== `#/${p}`) location.hash = `/${p}`; else window.scrollTo({ top: 0 }); };
/** The game keeps its own list of screens visited: browsers drop history entries in long sessions, and Back must never leave the game. */
let trail: { h: string; y: number }[] = [], at = 0, returning = false; const web = typeof window !== 'undefined';
const screenOf = (h: string) => { const [a, b] = h.replace(/^#\/?/, '').split('/'); return a === 'player' || a === 'club' ? `${a}/${b}` : a; };
if (web) {
  history.scrollRestoration = 'manual'; trail = [{ h: location.hash, y: 0 }]; history.replaceState({ at }, '');
  addEventListener('hashchange', () => {
    const h = location.hash, was = trail[at], known = returning ? at - 1 : (history.state?.at as number | undefined); returning = false; if (was) was.y = window.scrollY; const same = !!was && screenOf(was.h) === screenOf(h);
    if (known === undefined) { at++; trail.length = at; trail[at] = { h, y: 0 }; if (!same) window.scrollTo(0, 0); }
    else { at = known; if (trail[at]?.h !== h) trail[at] = { h, y: 0 }; const y = trail[at].y; if (!same) for (const ms of [0, 120]) setTimeout(() => { if (location.hash === h) window.scrollTo(0, y); }, ms); }
    history.replaceState({ at }, '');
  });
}
/** A career has just been opened: there is nothing in the game to go back to yet. */
const rebase = () => { if (!web) return; trail = []; at = location.hash === '#/' ? 0 : -1; if (at === 0) { trail = [{ h: '#/', y: 0 }]; history.replaceState({ at }, ''); } };
export const back = () => { const p = trail[at - 1]; if (!p) return go(''); returning = true; location.replace(p.h || '#/'); };
export const href = (p: string) => `#/${p}`;
export function useRoute(): string[] { const h = useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, () => location.hash); return h.replace(/^#\/?/, '').split('/'); }
