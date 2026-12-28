import type { GameState } from '../engine/types';
import { toFile } from '../save/db';
export function download(s: GameState, name: string): void { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([toFile(s)], { type: 'application/json' })); a.download = `${name.replace(/[^\w-]+/g, '-').toLowerCase() || 'career'}-season-${s.s}.chairman.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

/** A full address: a relative one inside a CSS variable is read from the stylesheet's folder, which differs once built. */
export const artUrl = (name: string, base = document.baseURI) => `url("${new URL(`art/${name}.webp`, base.split(/[?#]/)[0]).href}")`;
