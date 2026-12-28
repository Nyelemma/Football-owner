/**
 * Save storage. Careers live in IndexedDB (a long career is about 3 MB of text, compressed to ~500 KB).
 * Rules: never lose a career silently. Overwrites keep rolling backups, deletes go to a recoverable bin,
 * every record has a checksum, and saves from the original game are read but never touched.
 */
import type { GameState } from '../engine/types';
import { migrate, validate } from './migrate';
import { looksLegacy } from '../engine/legacy';

export interface SaveMeta { id: string; name: string; club: string; owner: string; league: string; season: string; week: number; abs: number; updated: number; version: number; rev: number; size: number; crest?: string }
interface Rec extends SaveMeta { sum: number; gz: boolean; data: ArrayBuffer | string }
export interface Backup extends Rec { bid: string; slot: string; reason: 'rolling' | 'deleted' | 'other-tab' | 'before-restore' }
export type Meta = Omit<SaveMeta, 'id' | 'updated' | 'rev' | 'size' | 'version'>;
export class SaveError extends Error {}

const DB = 'chairman-saves', KEEP = 5; let dbp: Promise<IDBDatabase> | null = null; const revs: Record<string, number> = {};
function open(): Promise<IDBDatabase> {
  return (dbp ??= new Promise((res, rej) => { if (typeof indexedDB === 'undefined') return rej(new SaveError('This browser does not offer storage to websites.')); const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('saves')) d.createObjectStore('saves', { keyPath: 'id' }); if (!d.objectStoreNames.contains('backups')) d.createObjectStore('backups', { keyPath: 'bid' }); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; res(r.result); }; r.onerror = () => { dbp = null; rej(new SaveError('Your browser refused to open its storage. Private windows can block it.')); }; r.onblocked = () => rej(new SaveError('Another tab is blocking storage. Close other Chairman tabs and try again.')); }));
}
async function tx<T>(store: string | string[], mode: IDBTransactionMode, fn: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T> {
  const d = await open(); return new Promise((res, rej) => { const t = d.transaction(store, mode); const r = fn(t); t.oncomplete = () => res(r ? r.result : (undefined as T)); const bad = () => rej(new SaveError(t.error?.name === 'QuotaExceededError' ? 'Your browser has run out of storage. Export this career to a file, then delete old saves.' : `The save could not be written (${t.error?.message ?? 'unknown error'}).`)); t.onerror = bad; t.onabort = bad; });
}
export function checksum(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
async function pack(s: string): Promise<{ gz: boolean; data: ArrayBuffer | string }> { if (typeof CompressionStream === 'undefined') return { gz: false, data: s }; return { gz: true, data: await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer() }; }
async function unpack(r: { gz: boolean; data: ArrayBuffer | string }): Promise<string> { return r.gz ? new Response(new Blob([r.data as ArrayBuffer]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : (r.data as string); }
const strip = (r: Rec): SaveMeta => { const { data, sum, gz, ...m } = r; void data; void sum; void gz; return m; };
async function read(r: Rec): Promise<GameState> { let s: string; try { s = await unpack(r); } catch { throw new SaveError('This save is damaged and cannot be opened. Try one of its backups.'); } if (checksum(s) !== r.sum) throw new SaveError('This save failed its integrity check. Try one of its backups.'); return parse(s); }
function parse(s: string): GameState { let o: unknown; try { o = JSON.parse(s); } catch { throw new SaveError('The save data is not readable.'); } const st = migrate(o); const bad = validate(st); if (bad) throw new SaveError(`This save is incomplete (${bad}). Try one of its backups.`); return st; }

export async function listSaves(): Promise<SaveMeta[]> { return ((await tx<Rec[]>('saves', 'readonly', (t) => t.objectStore('saves').getAll())) ?? []).map(strip).sort((a, b) => b.updated - a.updated); }
export async function listBackups(slot?: string): Promise<(SaveMeta & Pick<Backup, 'bid' | 'slot' | 'reason'>)[]> { const all = await tx<Backup[]>('backups', 'readonly', (t) => t.objectStore('backups').getAll()); return all.filter((b) => !slot || b.slot === slot).map((b) => strip(b) as any).sort((a, b) => b.updated - a.updated); }
const get = (id: string) => tx<Rec | undefined>('saves', 'readonly', (t) => t.objectStore('saves').get(id));
async function backup(r: Rec, reason: Backup['reason']): Promise<void> {
  const b: Backup = { ...r, bid: `${r.id}:${r.rev}:${Date.now()}`, slot: r.id, reason }; await tx('backups', 'readwrite', (t) => { t.objectStore('backups').put(b); }); const old = (await listBackups(r.id)).filter((x) => x.reason === reason).slice(reason === 'rolling' ? KEEP : 3); if (old.length) await tx('backups', 'readwrite', (t) => { for (const x of old) t.objectStore('backups').delete(x.bid); });
}
export const newId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
/** Writes a career. The state is turned into text straight away, so play can continue while it is stored. */
export async function saveSlot(id: string, state: GameState, meta: Meta): Promise<{ meta: SaveMeta; conflict: boolean }> {
  const text = JSON.stringify(state); const p = await pack(text); const old = await get(id); let conflict = false;
  if (old) { if (revs[id] !== undefined && old.rev !== revs[id]) { conflict = true; await backup(old, 'other-tab'); } else if (Math.floor(old.abs / 8) !== Math.floor(meta.abs / 8)) await backup(old, 'rolling'); }
  const rec: Rec = { ...meta, id, updated: Date.now(), version: state.version, rev: (old?.rev ?? 0) + 1, size: typeof p.data === 'string' ? p.data.length : p.data.byteLength, sum: checksum(text), ...p }; await tx('saves', 'readwrite', (t) => { t.objectStore('saves').put(rec); }); revs[id] = rec.rev; try { localStorage.setItem('chairman-last', id); } catch { /* optional */ } return { meta: strip(rec), conflict };
}
export async function loadSlot(id: string): Promise<GameState> { const r = await get(id); if (!r) throw new SaveError('That save no longer exists.'); const s = await read(r); revs[id] = r.rev; return s; }
export async function deleteSlot(id: string): Promise<void> { const r = await get(id); if (r) await backup(r, 'deleted'); await tx('saves', 'readwrite', (t) => { t.objectStore('saves').delete(id); }); delete revs[id]; }
export async function renameSlot(id: string, name: string): Promise<void> { const r = await get(id); if (r) await tx('saves', 'readwrite', (t) => { t.objectStore('saves').put({ ...r, name }); }); }
/** Puts a backup back in its slot. Whatever was there is backed up first. */
export async function restoreBackup(bid: string): Promise<string> { const b = await tx<Backup | undefined>('backups', 'readonly', (t) => t.objectStore('backups').get(bid)); if (!b) throw new SaveError('That backup no longer exists.'); await read(b); const cur = await get(b.slot); if (cur) await backup(cur, 'before-restore'); const { bid: _b, slot, reason: _r, ...rec } = b; void _b; void _r; await tx('saves', 'readwrite', (t) => { t.objectStore('saves').put({ ...rec, id: slot, rev: (cur?.rev ?? rec.rev) + 1, updated: Date.now() }); }); delete revs[slot]; return slot; }
export async function purgeBackup(bid: string): Promise<void> { await tx('backups', 'readwrite', (t) => { t.objectStore('backups').delete(bid); }); }

// ---------- files ----------
const MAGIC = 'chairman-career';
export function toFile(state: GameState): string { const data = JSON.stringify(state); return JSON.stringify({ format: MAGIC, version: state.version, exported: new Date().toISOString(), sum: checksum(data), data }); }
export function fromFile(text: string): { kind: 'career'; state: GameState } | { kind: 'legacy'; raw: Record<string, any> } {
  let o: any; try { o = JSON.parse(text); } catch { throw new SaveError('That file is not a Chairman career.'); } if (looksLegacy(o)) return { kind: 'legacy', raw: o }; if (o?.format !== MAGIC || typeof o.data !== 'string') throw new SaveError('That file is not a Chairman career.'); if (checksum(o.data) !== o.sum) throw new SaveError('That file is damaged: its contents do not match its checksum.'); return { kind: 'career', state: parse(o.data) };
}
// ---------- original game ----------
const OLD = ['football-chairman-save-v5', 'football-chairman-save-v2', 'football-chairman-save-v1'];
export function findLegacy(): { key: string; raw: Record<string, any> } | null { for (const key of OLD) { try { const t = localStorage.getItem(key); if (!t) continue; const raw = JSON.parse(t); if (looksLegacy(raw)) return { key, raw }; } catch { /* unreadable: try the next one */ } } return null; }
export const lastSlot = () => { try { return localStorage.getItem('chairman-last'); } catch { return null; } };
export async function persist(): Promise<boolean> { try { return (await navigator.storage?.persist?.()) ?? false; } catch { return false; } }
