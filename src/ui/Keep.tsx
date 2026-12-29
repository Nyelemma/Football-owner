import { useState } from 'react';
import { S, abs, me } from '../engine/ctx';
import { useRealNames } from '../engine/clubs';
import { mail } from '../engine/news';
import { newId, saveSlot, toFile } from '../save/db';
import { download } from './files';
import { Card } from './parts';
import { act, bump, metaNow, toast, ui } from './store';

/** Keeping a career safe on a phone, and moving it between devices. */
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }; const put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* optional */ } };
export const isApple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
export const isApp = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const mark = () => { put(`chairman-copy-${ui.slot}`, String(abs())); bump(); };
export const copiedAt = () => { const v = get(`chairman-copy-${ui.slot}`); return v === null ? null : +v; };
export const fileOf = () => new File([toFile(S)], `${(ui.slotName || 'career').replace(/[^\w-]+/g, '-').toLowerCase()}-season-${S.s}.chairman.json`, { type: 'application/json' });
const canShare = () => { try { return !!navigator.canShare?.({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] }); } catch { return false; } };
export function saveCopy(): void { download(S, ui.slotName); mark(); toast('Your career file is downloading.'); }
export async function shareCopy(): Promise<void> {
  if (!canShare()) return saveCopy(); try { await navigator.share({ files: [fileOf()], title: `${me()?.name ?? 'Career'} career file` }); mark(); toast('Career file shared. Open it in Chairman on the other device.'); } catch (e) { if ((e as Error).name !== 'AbortError') saveCopy(); }
}
export const CopyButtons = ({ pri }: { pri?: boolean }) => <>{canShare() && <button className={`btn ${pri ? 'pri' : ''}`} onClick={() => void shareCopy()}>Send to another device</button>}<button className={`btn ${pri && !canShare() ? 'pri' : ''}`} onClick={saveCopy}>Download a copy</button></>;

/** Asked for once a season at most, and only when there is progress that exists nowhere else. */
export function BackupCard() {
  const last = copiedAt(), quiet = +(get(`chairman-later-${ui.slot}`) ?? -999); const since = last === null ? (S.s - 1) * 52 + S.w - (S.legacyFrom ? 0 : 0) : abs() - last; if (since < 40 || abs() - quiet < 40 || !ui.slot) return null; const risky = isApple() && !isApp();
  return <Card title="Keep a copy of this career"><p className="soft" style={{ maxWidth: '75ch' }}>{last === null ? 'This career is only stored in this browser.' : 'It has been most of a season since your last copy.'} {risky ? 'Safari can clear a website’s data if you use Safari for a week without opening the game. A copy in Files protects you. Adding the game to your home screen helps too: see Settings.' : 'A copy protects you if the browser’s data is cleared.'}</p><div className="row wrap" style={{ marginTop: 13 }}><CopyButtons pri /><button className="btn ghost" onClick={() => { put(`chairman-later-${ui.slot}`, String(abs())); bump(); }}>Not now</button></div></Card>;
}
export function AppCard() {
  const ios = isApple(), app = isApp(); return <Card className="c12" title={app ? 'You are playing the installed app' : 'Put Chairman on your home screen'}>{app ? <p className="soft">It opens full screen and works without a connection. Its careers are kept apart from the ones in your browser.</p> : <><p className="soft" style={{ maxWidth: '75ch' }}>It then opens full screen, works without a connection, and is not affected by Safari’s seven-day clear-out of websites. {ios ? 'On an iPhone or iPad the app keeps its own careers, so move yours across once:' : 'In Chrome or Edge, use the install button in the address bar or “Install app” in the menu. Your careers come with it.'}</p>{ios && <ol className="steps"><li>Tap <b>Send to another device</b> below, then <b>Save to Files</b>.</li><li>In Safari tap the <b>Share</b> button, then <b>Add to Home Screen</b>.</li><li>Open Chairman from your home screen and tap <b>Open a career file</b>. Choose the file you saved.</li><li>Carry on in the app from then on. The copy in Safari stays where it was, but the two do not update each other.</li></ol>}</>}
    <h3 style={{ margin: '18px 0 6px' }}>Move between phone and computer</h3><p className="soft" style={{ maxWidth: '75ch' }}>Send the career file to the other device, by AirDrop, email or a cloud folder. There, choose “Open a career file” on the first screen. Move it back the same way when you switch again.</p><div className="row wrap" style={{ marginTop: 13 }}><CopyButtons /></div></Card>;
}

/** Real club names in a career that began before the game had them. A copy of the career is kept first. */
export async function goReal(): Promise<void> {
  try { await saveSlot(newId(), S, { ...metaNow(), name: `${ui.slotName} (before real names)` }); } catch (e) { toast(`Nothing was changed, because a safety copy could not be made. ${(e as Error).message}`, true); return; }
  act(() => { const n = useRealNames(); mail('League office', 'Clubs now use their real names', `${n} clubs have taken real names and colours, division by division: the strongest club in each took the biggest name. ${me().name} and any clubs you own keep theirs. Results, squads, tables and money are unchanged. A copy of your career from just before the change is in your list of careers.`, 'competitions', 'high'); return { ok: true, msg: `${n} clubs now have real names.` }; });
}
const RealText = () => <p className="soft" style={{ maxWidth: '75ch' }}>Turn the clubs around you into Chelsea, Liverpool, Man United and the rest, in their real colours and with their real derbies. Division by division, the strongest club takes the biggest name. {me().name} and clubs you own keep their names, and no results, money or players change. A copy of the career as it is now is kept.</p>;
export function RealCard() { const [busy, set] = useState(false); if (S.real) return null; return <Card title="Play against real clubs?"><RealText /><div className="row wrap" style={{ marginTop: 13 }}><button className="btn pri" disabled={busy} onClick={() => { set(true); void goReal().finally(() => set(false)); }}>{busy ? 'Changing names…' : 'Use real club names'}</button><button className="btn" onClick={() => act(() => { S.real = 'no'; }, 'Your league stays as it is. You can change your mind in Settings.')}>Keep the clubs I have</button></div></Card>; }
export function RealSetting() { const [busy, set] = useState(false); return <Card className="c12" title="Real club names">{S.real === 'yes' ? <p className="soft">This career uses real club names and colours. Badges are the game’s own designs and every player is invented.</p> : <><RealText /><button className="btn" style={{ marginTop: 13 }} disabled={busy} onClick={() => { set(true); void goReal().finally(() => set(false)); }}>Use real club names</button></>}</Card>; }
