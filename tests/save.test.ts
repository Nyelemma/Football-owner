import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { S, me, my, start, season, week } from './helpers';
import { squadOf, setState, abs } from '../src/engine/ctx';
import { importLegacy, legacyInfo, looksLegacy } from '../src/engine/legacy';
import { deleteSlot, fromFile, listBackups, listSaves, loadSlot, newId, restoreBackup, saveSlot, toFile } from '../src/save/db';
import { advanceWeek } from '../src/engine/advance';
import { DIVS } from '../src/engine/data';

const meta = () => ({ name: 'Test', club: me().name, owner: S.owner.name, league: DIVS[me().div].name, season: '', week: S.w, abs: abs() });
describe('save slots', () => {
  it('round-trips a career exactly and continues identically', async () => { start('nonleague', 5); for (let i = 0; i < 12; i++) week(); const id = newId(); const text = JSON.stringify(S); await saveSlot(id, S, meta()); const back = await loadSlot(id); expect(JSON.stringify(back)).toBe(text); for (let i = 0; i < 6; i++) week(); const a = JSON.stringify([me().bal, S.r]); setState(back); for (let i = 0; i < 6; i++) week(); expect(JSON.stringify([me().bal, S.r])).toBe(a); });
  it('keeps rolling backups, and restoring one does not lose the current save', async () => { start('nonleague', 6); const id = newId(); await saveSlot(id, S, meta()); const w0 = S.w; for (let i = 0; i < 9; i++) week(); await saveSlot(id, S, meta()); const w1 = S.w; const b = await listBackups(id); expect(b.length).toBe(1); await restoreBackup(b[0].bid); expect((await loadSlot(id)).w).toBe(w0); const safe = (await listBackups(id)).find((x) => x.reason === 'before-restore')!; await restoreBackup(safe.bid); expect((await loadSlot(id)).w).toBe(w1); });
  it('recovers a deleted career', async () => { start('nonleague', 7); const id = newId(); await saveSlot(id, S, meta()); await deleteSlot(id); expect((await listSaves()).some((x) => x.id === id)).toBe(false); const b = (await listBackups(id))[0]; expect(b.reason).toBe('deleted'); await restoreBackup(b.bid); expect((await loadSlot(id)).me).toBe(S.me); });
  it('rejects damaged files and accepts good ones', () => { start('nonleague', 8); const f = toFile(S); expect(fromFile(f).kind).toBe('career'); expect(() => fromFile(f.replace('Testwick', 'Hacked'))).toThrow(/damaged/); expect(() => fromFile('nonsense')).toThrow(); expect(() => fromFile('{}')).toThrow(); });
});
describe.each(['legacy-new', 'legacy-mid', 'legacy-late'])('original save: %s', (f) => {
  const raw = JSON.parse(readFileSync(`tests/fixtures/${f}.json`, 'utf8'));
  it('carries the career across', () => {
    const text = JSON.stringify(raw); expect(looksLegacy(raw)).toBe(true); importLegacy(raw); expect(JSON.stringify(raw)).toBe(text); const i = legacyInfo(raw);
    expect(me().name).toBe(raw.clubName); expect(me().ground).toBe(raw.stadiumName); expect(me().bal).toBe(raw.cash); expect(me().debt).toBe(raw.debt); expect(me().cap).toBe(raw.stadiumCapacity); expect(S.s).toBe(raw.season); expect(S.year0 + S.s - 1).toBe(raw.seasonStartYear); expect(i.club).toBe(raw.clubName); expect(me().badge.img).toBe('anchor-disc');
    const names = squadOf(S.me).map((p) => p.name); for (const p of raw.squad) if (!p.onLoan) expect(names).toContain(p.name);
    if (raw.seasonPhase === 'competitive' && raw.leagueRoundIndex > 0) { const old = raw.table.find((r: any) => r.isPlayer); const now = S.divs[me().div].rows.find((r) => r.id === S.me)!; expect([now.p, now.pts, now.gf, now.ga]).toEqual([old.played, old.points, old.goalsFor, old.goalsAgainst]); expect(S.divs[me().div].rows.map((r) => S.clubs[r.id].name).sort()).toEqual(raw.table.map((r: any) => r.name).sort()); }
  });
  it('can be played to the end of the season and beyond', () => { importLegacy(raw); season(); if (S.phase === 'playing') { const a = my().archive[0]; expect(a.table.every((r) => r.p === (DIVS[a.div].size - 1) * 2)).toBe(true); season(); } expect(advanceWeek).toBeTruthy(); });
});
describe('broken original saves', () => { it('still import with sensible defaults', () => { importLegacy({ clubName: 'Bare FC', leagueIndex: 3 }); expect(me().name).toBe('Bare FC'); expect(me().div).toBe(3); for (let i = 0; i < 6; i++) week(); importLegacy({ clubName: 'Odd FC', leagueIndex: 99, cash: 'x', squad: [null, {}], table: [{}], ownedClubs: [{ name: 'Sister', league: 'EFL League Two' }, { name: 'Tokyo', league: 'Japan (J.League-style)', franchise: true }] }); expect(S.empire.clubs.length).toBe(2); for (let i = 0; i < 6; i++) week(); }); });
