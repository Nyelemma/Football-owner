import type { Manager, StaffMember } from './types';
import { S, chance, clamp, gauss, me, money, my, myTier, nice, pick, rf, ri, uid } from './ctx';
import { STAFF_ROLES, TIERS } from './data';
import { makeManager, mgrQ } from './clubs';
import { personName } from './players';
import { canPay, spend } from './finance';
import { mail, news } from './news';
import { posOf } from './competitions';
import { expectedPos } from './supporters';

export const staffWageFor = (role: string, q: number) => Math.max(40, nice(TIERS[myTier()].mgrWage * STAFF_ROLES[role].wage * (0.3 + (q / 10) * 0.7)));
export function makeStaff(role: string, level: number): StaffMember { const q = clamp(level + gauss() * 2.6, 1, 20); const nm = personName(myTier() + 1); const a = () => Math.round(clamp(q + gauss() * 2, 1, 20)); const at: [number, number, number] = [a(), a(), a()]; const qq = Math.round((at[0] * 0.5 + at[1] * 0.3 + at[2] * 0.2) * 10) / 10; return { id: uid(), role, name: nm.name, nat: nm.nat, age: ri(28, 62), q: qq, pot: Math.min(20, qq + rf(0, 4)), a: at, wage: staffWageFor(role, qq), exp: S.s + 1, mor: 70, since: S.s }; }
export const levelFor = () => clamp(3.5 + me().rep * 0.125 + S.owner.rep * 0.025, 3, 17);
export function refreshCandidates(): void { const m = my(); m.candsAt = S.s * 52 + S.w; m.cands = Object.keys(STAFF_ROLES).flatMap((r) => [makeStaff(r, levelFor() + 1.4), makeStaff(r, levelFor() - 0.6), makeStaff(r, levelFor() - 2.6)]); m.mgrCands = Array.from({ length: 6 }, (_, i) => { const x = makeManager(me().rep + 7 - i * 4 + S.owner.rep * 0.05, myTier()); x.exp = S.s + 2; return x; }); }
/** 0–1: how likely the person is to say yes to these terms */
export function staffAccept(w: number, ask: number, years: number): number { return clamp(0.5 + (w / ask - 1) * 3.2 + (years - 2) * 0.05, 0, 1); }
export function hireStaff(id: number, wage: number, years: number): { ok: boolean; msg: string } {
  const m = my(), c = m.cands.find((x) => x.id === id); if (!c) return { ok: false, msg: 'No longer available.' }; const fee = c.wage * 4; const old = m.staff.find((x) => x.role === c.role); const comp = old ? severance(old) : 0; if (!canPay(fee + comp)) return { ok: false, msg: `You need ${money(fee + comp)} for the signing-on fee${comp ? ' and compensation to the person leaving' : ''}.` };
  if (staffAccept(wage, c.wage, years) < 0.45) { if (chance(0.3)) { m.cands = m.cands.filter((x) => x !== c); return { ok: false, msg: `${c.name} has taken another job.` }; } return { ok: false, msg: `${c.name} wants closer to ${money(c.wage)} a week.` }; }
  if (old) { spend('staff', comp); m.staff = m.staff.filter((x) => x !== old); } spend('fees', fee); m.cands = m.cands.filter((x) => x !== c); m.staff.push({ ...c, wage: Math.round(wage), exp: S.s + years - 1, since: S.s, mor: 75 }); news({ cat: 'staff', mine: true, title: `${c.name} joins as ${STAFF_ROLES[c.role].name.toLowerCase()}`, body: `The ${c.age}-year-old has agreed a ${years}-year contract with ${me().name}.` }); return { ok: true, msg: `${c.name} has joined.` };
}
export const severance = (s: { wage: number; exp: number }) => Math.round(s.wage * Math.max(4, Math.min(52, (s.exp - S.s) * 26 + 8)));
export function sackStaff(id: number): string | null { const m = my(), s = m.staff.find((x) => x.id === id); if (!s) return 'Not found.'; const c = severance(s); if (!canPay(c)) return `Compensation of ${money(c)} is due and the club cannot afford it.`; spend('staff', c); m.staff = m.staff.filter((x) => x !== s); m.staff.forEach((x) => { x.mor = clamp(x.mor - 5, 0, 100); }); return null; }
export function renewStaff(id: number, wage: number, years: number): { ok: boolean; msg: string } { const s = my().staff.find((x) => x.id === id)!; const ask = Math.max(s.wage, staffWageFor(s.role, s.q)); if (staffAccept(wage, ask, years) < 0.42) { s.mor = clamp(s.mor - 4, 0, 100); return { ok: false, msg: `${s.name} expects about ${money(ask)} a week.` }; } s.wage = Math.round(wage); s.exp = S.s + years; s.mor = clamp(s.mor + 10, 0, 100); return { ok: true, msg: `${s.name} has signed until ${S.year0 + s.exp}.` }; }

// ---------- first-team manager ----------
export const mgrAsk = (x: Manager) => x.wage;
export function hireManager(name: string, wage: number, years: number): { ok: boolean; msg: string } {
  const m = my(), c = m.mgrCands.find((x) => x.name === name); if (!c) return { ok: false, msg: 'No longer available.' }; const fee = c.wage * 5; if (!canPay(fee)) return { ok: false, msg: `The signing-on fee is ${money(fee)}.` }; const pull = clamp((c.rep - me().rep - S.owner.rep * 0.1) * 0.012, -0.1, 0.4); if (staffAccept(wage, c.wage * (1 + pull), years) < 0.45) return { ok: false, msg: `${c.name} wants nearer ${money(c.wage * (1 + pull))} a week to come here.` };
  if (!m.noMgr) { const r = sackManager(true); if (r) return { ok: false, msg: r }; } spend('fees', fee); const nm: Manager = { ...c, wage: Math.round(wage), exp: S.s + years - 1, since: S.s, rel: 68, w: 0, d: 0, l: 0 }; me().mgr = nm; m.noMgr = false; m.mgrCands = m.mgrCands.filter((x) => x !== c); me().squad.forEach((id) => { const p = S.players[id]; if (p) p.mor = clamp(p.mor + 5, 0, 100); });
  m.board.members.forEach((b) => { b.conf = clamp(b.conf + (c.rep > me().rep ? 4 : 1), 0, 100); }); S.decisions = S.decisions.filter((d) => d.kind !== 'nomanager'); news({ cat: 'manager', mine: true, big: true, title: `${c.name} appointed ${me().name} manager`, body: `The ${c.age}-year-old, known for ${c.style === 'balanced' ? 'a balanced approach' : `${c.style} football`}, has signed until ${S.year0 + nm.exp}.` }); return { ok: true, msg: `${c.name} is your new manager.` };
}
export function mgrCompensation(): number { return severance(me().mgr); }
export function sackManager(replacing = false): string | null {
  const m = my(), g = me().mgr; if (m.noMgr) return null; const c = mgrCompensation(); if (!canPay(c) && me().bal > 0 && c > me().bal * 1.5) return `Compensation of ${money(c)} is more than the club can pay.`; spend('staff', c); logManager('Dismissed'); const pos = posOf(me()), exp = expectedPos(); const fair = pos > exp + 3; m.board.members.forEach((b) => { b.conf = clamp(b.conf + (fair ? 3 : -6), 0, 100); }); m.sup.groups.core = clamp(m.sup.groups.core + (fair ? 5 : -7), 0, 100);
  news({ cat: 'manager', mine: true, big: true, title: `${me().name} part company with ${g.name}`, body: `${g.name} leaves with a record of ${g.w} wins, ${g.d} draws and ${g.l} defeats. ${fair ? 'Few supporters were surprised.' : 'Many supporters think the decision was harsh.'}` }); if (!replacing) caretaker(); return null;
}
export function logManager(why: string): void { const g = me().mgr; if (my().noMgr) return; my().mgrHist.push({ name: g.name, from: g.since, to: S.s, w: g.w, d: g.d, l: g.l, why }); }
export function caretaker(): void { const a = my().staff.find((x) => x.role === 'assistant'); const q = a ? a.a[0] - 2 : 4; const c = makeManager(me().rep - 15, myTier()); me().mgr = { ...c, name: a?.name ?? c.name, tac: Math.max(2, Math.round(q)), mot: 7, dev: 6, dis: 7, wage: 0, exp: S.s, since: S.s, w: 0, d: 0, l: 0, rel: 60 }; my().noMgr = true; }
export function renewManager(wage: number, years: number): { ok: boolean; msg: string } { const g = me().mgr; const ask = Math.max(g.wage * 1.05, TIERS[myTier()].mgrWage * (0.45 + (mgrQ(g) / 10) * 0.55)) * (1.15 - g.rel * 0.0025); if (staffAccept(wage, ask, years) < 0.42) { g.rel = clamp(g.rel - 3, 0, 100); return { ok: false, msg: `${g.name} is looking for about ${money(ask)} a week.` }; } g.wage = Math.round(wage); g.exp = S.s + years; g.rel = clamp(g.rel + 8, 0, 100); return { ok: true, msg: `${g.name} has extended his stay.` }; }

export function monthlyStaff(): void {
  const m = my(); if (S.s * 52 + S.w - m.candsAt >= 8) refreshCandidates();
  for (const s of [...m.staff]) { if (s.q < s.pot && s.age < 55 && chance(0.25)) { const i = ri(0, 2); s.a[i] = Math.min(20, s.a[i] + 1); s.q = Math.round((s.a[0] * 0.5 + s.a[1] * 0.3 + s.a[2] * 0.2) * 10) / 10; } s.mor = clamp(s.mor + (s.wage < staffWageFor(s.role, s.q) * 0.75 ? -3 : 0.6), 0, 100);
    if ((s.mor < 25 && chance(0.25)) || (s.q > levelFor() + 3.5 && chance(0.02))) { const fee = s.mor < 25 ? 0 : s.wage * 20; m.staff = m.staff.filter((x) => x !== s); if (fee) { m.fin; } mail('Club secretary', `${s.name} has left`, s.mor < 25 ? `Your ${STAFF_ROLES[s.role].name.toLowerCase()} resigned, unhappy with his terms.` : `A bigger club made an offer your ${STAFF_ROLES[s.role].name.toLowerCase()} could not refuse.`, 'staff', 'high'); news({ cat: 'staff', mine: true, title: `${s.name} leaves ${me().name}`, body: `The club is looking for a new ${STAFF_ROLES[s.role].name.toLowerCase()}.` }); } }
}
export function expireStaff(): void { for (const s of [...my().staff]) if (s.exp < S.s) { if (chance(0.55 + (s.mor - 60) * 0.006)) { s.exp = S.s; s.wage = Math.round(Math.max(s.wage, staffWageFor(s.role, s.q) * 0.95)); mail('Club secretary', `${s.name} rolled over`, `Your ${STAFF_ROLES[s.role].name.toLowerCase()} has agreed a one-year extension at ${money(s.wage)} a week.`, 'staff'); } else { my().staff = my().staff.filter((x) => x !== s); mail('Club secretary', `${s.name} has left`, `His contract ended. You need a new ${STAFF_ROLES[s.role].name.toLowerCase()}.`, 'staff', 'high'); } } }
export const pickRole = () => pick(Object.keys(STAFF_ROLES));
