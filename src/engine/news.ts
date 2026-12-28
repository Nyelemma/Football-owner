import type { Choice, Decision, Message, News } from './types';
import { S, abs, money, my, uid } from './ctx';

export function news(n: Partial<News> & { cat: string; title: string; body: string }): void {
  S.news.unshift({ id: uid(), s: S.s, w: S.w, mine: false, ...n });
  if (S.news.length > 420) {
    // keep the club's own stories longer than the wider world's
    let drop = S.news.length - 380;
    for (let i = S.news.length - 1; i > 0 && drop > 0; i--) if (!S.news[i].mine && !S.news[i].big) { S.news.splice(i, 1); drop--; }
    if (S.news.length > 420) S.news.length = 420;
  }
  if (n.mine && n.big) my().seasonEvents.push(n.title);
}
export function mail(from: string, title: string, body: string, link?: string, pri?: 'high'): void {
  S.inbox.unshift({ id: uid(), abs: abs(), from, title, body, link, pri } as Message);
  if (S.inbox.length > 120) S.inbox.length = 120;
}
export function decide(d: { kind: string; title: string; body: string; from: string; choices: Choice[]; def: string; weeks?: number; pri?: Decision['pri']; data?: any; link?: string }): Decision | null {
  if (S.decisions.some((x) => x.kind === d.kind && JSON.stringify(x.data ?? null) === JSON.stringify(d.data ?? null))) return null;
  const x: Decision = { id: uid(), s: S.s, w: S.w, until: abs() + (d.weeks ?? 3), pri: d.pri ?? 'normal', ...d };
  S.decisions.unshift(x);
  return x;
}
export const blocking = () => S.decisions.filter((d) => d.until <= abs());
export const costNote = (n: number) => `Costs ${money(n)}`;
