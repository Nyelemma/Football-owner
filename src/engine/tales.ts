import type { Choice, Player } from './types';
import { S, abs, chance, clamp, clubName, me, money, my, myTier, nice, pick, rf } from './ctx';
import { TIERS } from './data';
import { earn, spend } from './finance';
import { firstTeam, sell } from './transfers';
import { youths } from './academy';
import { valueOf } from './players';
import { all, C, conf, g, morale, rel, small, style } from './events';
import { decide, mail, news } from './news';

/**
 * Storylines that run over several weeks. Each has steps, every step is a decision, and what you choose sets
 * which step follows and when. Only one runs at a time, and a story is not told again for five seasons.
 */
interface Scene { title: string; body: string; from: string; choices: Choice[]; def: string; link?: string; pri?: 'high' }
interface After { t: string; next?: number; wait?: number; d?: Record<string, any> }
interface Story { ok: () => boolean; d?: () => any; steps: ((d: any) => Scene | null | undefined)[]; pick: ((d: any, c: string) => After)[] }
const P = (d: any): Player | undefined => { const p = S.players[d.pid]; return p && p.club === S.me ? p : undefined; };
const mor = (p: Player | undefined, n: number) => { if (p) p.mor = clamp(p.mor + n, 0, 100); };
const fans = (k: number) => { me().fans = Math.round(me().fans * k); };
const owner = (n: number) => { S.owner.rep = clamp(S.owner.rep + n, 0, 100); };
const best = () => firstTeam().filter((p) => !p.loan).sort((a, b) => b.ca - a.ca);

export const TALES: Record<string, Story> = {
  kid: {
    ok: () => youths().some((p) => p.pa > TIERS[myTier()].ability + 2), d: () => ({ pid: [...youths()].sort((a, b) => b.pa - a.pa)[0].id }),
    steps: [
      (d) => { const p = P(d); return p && { title: `Everyone is talking about ${p.name}`, body: `A clip of the ${p.age}-year-old beating five players in a youth match has been watched two million times. Reporters are at the training ground gates.`, from: 'Head of academy', def: 'quiet', link: `player/${p.id}`, choices: [C('quiet', 'Keep him out of sight', 'Better for his football'), C('show', 'Put him in front of the cameras', 'New supporters, more pressure')] }; },
      (d) => { const p = P(d); return p && { title: `An agent has reached ${p.name}’s family`, body: `He has promised them a new house and a move to a bigger club. ${d.show ? 'The attention did not help.' : 'They have come to you first, which is a good sign.'}`, from: 'Head of academy', def: 'talk', link: `player/${p.id}`, choices: [C('help', 'Help the family settle nearby', money(small(1.5)), 'good', small(1.5)), C('talk', 'Talk it through with his parents'), C('ban', 'Ban the agent from the ground')] }; },
      (d) => { const p = P(d); if (!p) return null; const x = nice(Math.max(valueOf(p) * 1.7, TIERS[myTier()].cash * 0.05)); d.x = x; d.c = pick(S.divs[Math.max(0, me().div > 5 ? 2 : me().div - 1)].rows.map((r) => r.id).filter((i) => i !== S.me)); return { title: `Decision day for ${p.name}`, body: `${clubName(d.c)} have offered ${money(x)}, far more than he is worth today. ${d.good ? 'His family want him to stay.' : 'His family are tempted.'}`, from: 'Director of football', def: 'keep', link: `player/${p.id}`, choices: [C('keep', 'Build the club around him', d.good ? 'He will stay' : 'He might be unsettled', 'good'), C('sell', 'Take the money', `+${money(x)} and 20% of any future sale`)] }; },
    ],
    pick: [
      (d, c) => { if (c === 'show') { fans(1.03); d.show = true; mor(P(d), 6); } else { const p = P(d); if (p) p.ca = Math.min(p.pa, p.ca + 1); } return { t: c === 'show' ? 'He handled the cameras well. The shop sold out of scarves.' : 'The gates stayed shut and he got on with his football.', next: 1, wait: 3 }; },
      (d, c) => { if (c === 'help') spend('academy', small(1.5)); d.good = c === 'help' || (c === 'talk' && chance(0.6)); mor(P(d), d.good ? 12 : -8); return { t: c === 'help' ? 'They have found a home ten minutes from the ground.' : c === 'talk' ? (d.good ? 'They trust you.' : 'They listened, politely.') : 'He now waits across the road.', next: 2, wait: 4 }; },
      (d, c) => { const p = P(d); if (!p) return { t: 'He has already gone.' }; if (c === 'sell') { sell(p, S.clubs[d.c], d.x, 20); g({ core: -3 }); return { t: 'He left with tears in his eyes and your number in his phone.' }; } p.pa = Math.min(96, p.pa + (d.good ? 2 : 0)); mor(p, d.good ? 20 : -6); style('youth', 4); news({ cat: 'club', mine: true, big: true, title: `${p.name} chooses ${me().name}`, body: `The teenager turned down ${clubName(d.c)}. “This is where I want to do it,” he said.`, pid: p.id }); return { t: d.good ? 'He never wanted to leave.' : 'He is staying, for now.' }; },
    ],
  },
  mole: {
    ok: () => !my().noMgr, d: () => ({ who: pick(['a member of the kit staff', 'a fringe player', 'someone in the ticket office', 'a coach who was passed over']) }),
    steps: [
      () => ({ title: 'Someone is leaking team news', body: `For the third week running, the line-up was online before ${me().mgr.name} told the players.`, from: me().mgr.name, def: 'ignore', choices: [C('trap', 'Set a trap with a false line-up', 'Clever, if it works'), C('ask', 'Ask everyone to come clean'), C('ignore', 'Ignore it', 'It may carry on')] }),
      (d) => ({ title: 'We know who it is', body: `The leak came from ${d.who}. He was paid by a gossip site and says he needed the money.`, from: 'Club secretary', def: 'warn', choices: [C('sack', 'Dismiss him', 'A clear message'), C('warn', 'Final warning, and help with his debts', 'A kinder message', 'good')] }),
      () => ({ title: 'Now the board papers are out', body: 'This time it was your budget. The finance director is furious.', from: 'Company secretary', def: 'lock', choices: [C('lock', 'Tighten up who sees what', money(small(0.6))), C('open', 'Publish the accounts yourself', 'Nothing left to leak', 'good')] }),
    ],
    pick: [
      (_, c) => { if (c === 'ignore') { morale(-2); rel(-4); return { t: 'The manager shook his head.', next: 2, wait: 3 }; } const ok = c === 'trap' || chance(0.4); return { t: c === 'trap' ? 'Eleven false names were handed out. One of them appeared online within the hour.' : ok ? 'Someone knocked on your door that evening.' : 'Silence.', next: ok ? 1 : 2, wait: 2 }; },
      (_, c) => { if (c === 'sack') { conf(3); morale(-1); rel(4); return { t: 'He was gone by lunchtime. The leaks have stopped.' }; } morale(4); style('community', 2); rel(2); return { t: 'Word got round about how you dealt with it.' }; },
      (_, c) => { if (c === 'lock') { spend('ops', small(0.6)); conf(1); return { t: 'New passwords, new locks, fewer people in the room.' }; } g({ core: 5 }); my().sup.loyal = clamp(my().sup.loyal + 2, 0, 100); conf(-2, 'finance'); return { t: 'Supporters called it the most honest thing a chairman has done here.' }; },
    ],
  },
  land: {
    ok: () => me().bal > small(8),
    steps: [
      () => ({ title: 'The council is selling the land next door', body: `The old depot beside ${me().ground} is for sale. A developer is interested, but the council would rather it went to the club.`, from: 'Stadium operations', def: 'pass', link: 'stadium', choices: [C('buy', 'Buy it', money(small(6)), 'good', small(6)), C('pass', 'Let the developer have it')] }),
      () => ({ title: 'The neighbours object', body: 'Residents of the next street fear traffic and noise. A petition has 900 names.', from: 'Community manager', def: 'push', choices: [C('meet', 'Offer them parking and a garden', money(small(1)), 'good', small(1)), C('push', 'Press on regardless', 'Slower, and unpopular')] }),
      (d) => ({ title: 'What should we do with the land?', body: d.meet ? 'Planning permission came through without a single objection.' : 'Permission came through in the end, after a bad-tempered meeting.', from: 'Stadium operations', def: 'zone', link: 'stadium', choices: [C('zone', 'A square for supporters', 'Bigger, happier crowds', 'good'), C('shop', 'Sell it to a supermarket', `+${money(small(d.meet ? 15 : 11))}`)] }),
    ],
    pick: [
      (_, c) => { if (c === 'pass') return { t: 'Flats, probably.' }; spend('otherOut', small(6)); return { t: 'The keys to a very rusty gate are on your desk.', next: 1, wait: 4 }; },
      (d, c) => { if (c === 'meet') { spend('community', small(1)); my().sup.comm = clamp(my().sup.comm + 8, 0, 100); d.meet = true; return { t: 'The petition was withdrawn.', next: 2, wait: 4 }; } g({ family: -3 }); return { t: 'It went to a public inquiry.', next: 2, wait: 8 }; },
      (_, c) => { if (c === 'shop') { earn('otherIn', small(_.meet ? 15 : 11)); conf(5, 'finance'); g({ core: -3 }); return { t: 'A very good price for a rusty gate.' }; } fans(1.05); all(6); my().sup.atm = clamp(my().sup.atm + 8, 0, 100); news({ cat: 'stadium', mine: true, big: true, title: `New square opens beside ${me().ground}`, body: 'Bands, food stalls and a big screen on match days.' }); return { t: 'It was full two hours before kick-off.' }; },
    ],
  },
  feud: {
    ok: () => !!S.clubs[me().rival], d: () => ({ o: S.rivals?.find((r) => r.club === me().rival)?.name ?? `The ${clubName(me().rival)} chairman`, c: me().rival }),
    steps: [
      (d) => ({ title: `${d.o} has been talking about you`, body: `On local radio, the owner of ${clubName(d.c)} called ${me().name} “a hobby, not a football club”.`, from: 'Press officer', def: 'calm', choices: [C('bite', 'Hit back', 'Supporters will love it'), C('calm', 'Say nothing'), C('lunch', 'Invite them to lunch', 'Unexpected', 'good')] }),
      (d) => ({ title: d.lunch ? `Lunch with ${d.o}` : 'The row goes on', body: d.lunch ? 'It went well. They suggest a joint football scheme for children from both towns.' : `${d.o} has offered a public bet: whoever finishes lower this season pays ${money(small(2))} to the other’s chosen charity.`, from: 'Press officer', def: 'no', choices: d.lunch ? [C('yes', 'Set it up together', money(small(1)), 'good', small(1)), C('no', 'Some rivalries are better left alone')] : [C('bet', 'Take the bet', 'Settled in May'), C('no', 'Decline')] }),
      (d) => { const b = S.clubs[d.c]; const x = me().hist.at(-1), y = b?.hist.at(-1); if (!x || !y) return null; const won = x.div < y.div || (x.div === y.div && x.pos < y.pos); d.won = won; return { title: won ? 'You have won the bet' : 'You have lost the bet', body: won ? `${me().name} finished above ${b.name}. ${d.o} has sent a cheque and a very short note.` : `${b.name} finished above ${me().name}. ${d.o} is waiting by the phone.`, from: 'Press officer', def: 'ok', choices: won ? [C('ok', 'Give it to the children’s hospital', undefined, 'good'), C('gloat', 'Frame the cheque')] : [C('ok', 'Pay up with a smile', money(small(2))), C('gloat', 'Dispute the result')] }; },
    ],
    pick: [
      (d, c) => { d.lunch = c === 'lunch'; if (c === 'bite') { g({ core: 6 }); owner(-1); my().sup.atm = clamp(my().sup.atm + 6, 0, 100); } if (c === 'calm') owner(0.5); return { t: c === 'bite' ? 'Your reply is already on a T-shirt.' : c === 'calm' ? 'You let it pass.' : 'There was a long pause, then a yes.', next: 1, wait: 3 }; },
      (d, c) => { if (c === 'yes') { spend('community', small(1)); my().sup.comm = clamp(my().sup.comm + 10, 0, 100); g({ family: 6 }); owner(1.5); return { t: 'Four hundred children turned up on the first day.' }; } if (c === 'no') return { t: d.lunch ? 'You parted on good terms.' : 'You declined. They made sure everyone knew.' }; return { t: 'It is on. The papers are keeping a table.', next: 2, wait: 52 - S.w + 2 }; },
      (d, c) => { if (d.won) { if (c === 'ok') { g({ core: 6, family: 5 }); owner(2); return { t: 'The ward has been named after the club.' }; } g({ core: 9 }); return { t: 'It hangs in the corridor by the away dressing room.' }; } if (c === 'ok') { spend('community', small(2)); owner(1); return { t: 'You paid the same day. People noticed.' }; } owner(-3); g({ core: -5 }); return { t: 'Nobody was impressed.' }; },
    ],
  },
  hero: {
    ok: () => true, d: () => { const e = Object.values(my().exPlayers).filter((x) => x.ap > 90 && x.to < S.s).sort((a, b) => b.ap - a.ap)[0]; return { n: e?.n ?? 'The captain of the old cup side', ap: e?.ap ?? 0 }; },
    steps: [
      (d) => ({ title: 'An old hero has fallen on hard times', body: `${d.n}${d.ap ? `, who played ${d.ap} times for us,` : ''} has lost his business and his home. Supporters are collecting money for him.`, from: 'Supporters’ liaison', def: 'card', choices: [C('job', 'Give him a job at the club', 'Match-day host', 'good'), C('match', 'Hold a benefit match', money(small(0.6)), undefined, small(0.6)), C('card', 'Send a kind letter')] }),
      (d) => ({ title: `${d.n} has an idea`, body: 'He has been staying late to help the young players with their finishing, and wonders if he could do it properly.', from: 'Head of academy', def: 'no', link: 'academy', choices: [C('coach', 'Put him through his badges', money(small(0.8)), 'good', small(0.8)), C('statue', 'Give him a statue instead', money(small(2.5)), undefined, small(2.5)), C('no', 'Leave things as they are')] }),
    ],
    pick: [
      (_, c) => { if (c === 'job') { g({ core: 5 }); return { t: 'He wept, then asked when he could start.', next: 1, wait: 6 }; } if (c === 'match') { spend('community', small(0.6)); g({ core: 6, family: 4 }); return { t: 'Six thousand came. He has a home again.', next: 1, wait: 8 }; } g({ core: -3 }); return { t: 'Supporters had hoped for more.' }; },
      (_, c) => { if (c === 'coach') { spend('academy', small(0.8)); style('youth', 4); youths().forEach((p) => { p.ca = Math.min(p.pa, p.ca + 1); }); return { t: 'The academy strikers have not stopped scoring.' }; } if (c === 'statue') { spend('community', small(2.5)); g({ core: 10, family: 3 }); my().sup.loyal = clamp(my().sup.loyal + 4, 0, 100); news({ cat: 'club', mine: true, big: true, title: 'Statue unveiled outside the ground', body: `Hundreds came to see it. “The nose is wrong,” said ${_.n}, smiling.` }); return { t: 'People already meet beside it.' }; } return { t: 'He carried on helping anyway.' }; },
    ],
  },
  comeback: {
    ok: () => firstTeam().some((p) => (p.injW ?? 0) > 12 && !p.loan), d: () => ({ pid: firstTeam().filter((p) => (p.injW ?? 0) > 12 && !p.loan).sort((a, b) => b.ca - a.ca)[0].id }),
    steps: [
      (d) => { const p = P(d); return p && { title: `${p.name} fears the worst`, body: `The scan was bad. A surgeon abroad has a new method, but it is not cheap.`, from: 'Head physio', def: 'usual', link: `player/${p.id}`, choices: [C('surgeon', 'Send him to the surgeon', money(small(3)), 'good', small(3)), C('usual', 'Trust our own doctors')] }; },
      (d) => { const p = P(d); return p && { title: `${p.name} is running again`, body: `He wants to be back early. The physio would rather wait.`, from: 'Head physio', def: 'wait', link: `player/${p.id}`, choices: [C('rush', 'Let him try', 'Back sooner, but it could go again', 'bad'), C('wait', 'Make him wait', undefined, 'good')] }; },
      (d) => { const p = P(d); return p && { title: `${p.name} would like a word`, body: 'He says he will never forget how the club stood by him, and would like to visit others going through the same thing.', from: p.name, def: 'yes', link: `player/${p.id}`, choices: [C('yes', 'Back his idea', undefined, 'good'), C('focus', 'Ask him to think about his football first')] }; },
    ],
    pick: [
      (d, c) => { const p = P(d); if (c === 'surgeon') { spend('staff', small(3)); d.top = true; if (p?.injW) p.injW = Math.ceil(p.injW * 0.6); mor(p, 15); } return { t: c === 'surgeon' ? 'The operation went well.' : 'It will be a long road.', next: 1, wait: 5 }; },
      (d, c) => { const p = P(d); if (!p) return { t: 'He has moved on.' }; if (c === 'rush') { if (chance(d.top ? 0.2 : 0.45)) { p.injW = 14; p.injT = 'Knee ligament damage'; p.pa = Math.max(p.ca - 1, p.pa - 2); mor(p, -20); return { t: 'He broke down after nine minutes. It is worse than before.' }; } p.injW = Math.min(p.injW ?? 1, 1); return { t: 'He came through his first match.', next: 2, wait: 4 }; } mor(p, -2); if (p.injW) p.injW = Math.max(1, p.injW - 2); return { t: 'He grumbled, then thanked the physio.', next: 2, wait: 7 }; },
      (d, c) => { const p = P(d); mor(p, c === 'yes' ? 18 : 4); if (p && c === 'yes') { p.per = 'loyal'; my().sup.comm = clamp(my().sup.comm + 6, 0, 100); g({ family: 4 }); } return { t: c === 'yes' ? 'He has already filled his diary. He says he wants to finish his career here.' : 'Fair enough, he said.' }; },
    ],
  },
  factory: {
    ok: () => true,
    steps: [
      () => ({ title: 'The town’s biggest employer is closing', body: 'Eight hundred jobs will go. Many of them belong to season-ticket holders.', from: 'Community manager', def: 'words', choices: [C('free', 'Free tickets for the families', `Costs about ${money(small(1.2))}`, 'good', small(1.2)), C('fair', 'Hold a jobs fair at the ground', money(small(0.3)), undefined, small(0.3)), C('words', 'Put out a statement')] }),
      () => ({ title: 'A buyer has come forward for the factory', body: 'They need a local name behind them to win over the bank.', from: 'Company secretary', def: 'speak', choices: [C('back', 'Put club money in', money(small(5)), undefined, small(5)), C('speak', 'Lend your name to the campaign'), C('out', 'Stay out of it')] }),
      (d) => ({ title: d.back ? 'The factory is open again' : 'Good news from the factory', body: d.back ? `The stake you took is worth ${money(small(9))} today.` : 'Half the jobs have been saved. The new owners want to thank the club.', from: 'Company secretary', def: d.back ? 'cash' : 'sign', choices: d.back ? [C('cash', 'Sell the stake', `+${money(small(9))}`), C('gift', 'Give it to the workers', 'They will never forget it', 'good')] : [C('sign', 'Accept a sign on the stand', `+${money(small(2))}`), C('no', 'No thanks needed', undefined, 'good')] }),
    ],
    pick: [
      (_, c) => { if (c === 'free') { spend('community', small(1.2)); g({ core: 8, family: 8 }); my().sup.comm = clamp(my().sup.comm + 10, 0, 100); style('community', 5); } else if (c === 'fair') { spend('community', small(0.3)); g({ core: 4, family: 4 }); style('community', 3); } else { g({ core: -3 }); fans(0.985); return { t: 'It read like a statement.' }; } return { t: c === 'free' ? 'There was applause for the empty-handed as they came in.' : 'Two hundred people found work.', next: 1, wait: 5 }; },
      (d, c) => { if (c === 'back') { spend('otherOut', small(5)); d.back = true; return { t: 'The bank said yes the next morning.', next: chance(0.75) ? 2 : undefined, wait: 9 }; } if (c === 'speak') { owner(1); return { t: 'You spoke to a full town hall.', next: chance(0.6) ? 2 : undefined, wait: 8 }; } return { t: 'You wished them well.' }; },
      (d, c) => { if (c === 'cash') { earn('otherIn', small(9)); conf(5, 'finance'); return { t: 'A good deed and a good deal.' }; } if (c === 'sign') { earn('commercial', small(2)); return { t: 'It went up on the main stand.' }; } fans(d.back ? 1.08 : 1.02); all(d.back ? 10 : 4); owner(3); return { t: 'The night shift hung a banner across the gates. It has your name on it.' }; },
    ],
  },
  betting: {
    ok: () => best().length > 6, d: () => ({ pid: pick(best().slice(0, 8)).id, bad: chance(0.45) }),
    steps: [
      (d) => { const p = P(d); return p && { pri: 'high', title: `${p.name} is being investigated`, body: 'The league has found bets on football placed from an account in his name. He says it was his cousin.', from: 'Company secretary', def: 'back', link: `player/${p.id}`, choices: [C('back', 'Stand by him'), C('drop', 'Leave him out until it is settled'), C('help', 'Pay for a lawyer', money(small(1.5)), undefined, small(1.5))] }; },
      (d) => { const p = P(d); return p && (d.bad ? { title: `${p.name} is found guilty`, body: `He is banned for ${d.help ? 4 : 8} matches. He has admitted he has a problem.`, from: 'Company secretary', def: 'fine', link: `player/${p.id}`, choices: [C('care', 'Pay for his treatment', money(small(0.8)), 'good', small(0.8)), C('fine', 'Fine him', `+${money(p.wage * 2)}`)] } : { title: `${p.name} is cleared`, body: d.drop ? 'It was his cousin. He is hurt that you did not believe him.' : 'It was his cousin. He is grateful for your support.', from: 'Company secretary', def: 'ok', link: `player/${p.id}`, choices: [C('ok', d.drop ? 'Apologise' : 'Shake his hand', undefined, 'good')] }); },
    ],
    pick: [
      (d, c) => { const p = P(d); d.drop = c === 'drop'; d.help = c === 'help'; if (c === 'help') spend('fees', small(1.5)); if (c === 'drop' && p) { p.sus = (p.sus ?? 0) + 2; mor(p, -14); } if (c === 'back') mor(p, 6); return { t: 'The hearing is in a few weeks.', next: 1, wait: 4 }; },
      (d, c) => { const p = P(d); if (!p) return { t: 'He has moved on.' }; if (!d.bad) { mor(p, d.drop ? 8 : 16); return { t: 'The matter is closed.' }; } p.sus = (p.sus ?? 0) + (d.help ? 4 : 8); if (c === 'care') { spend('staff', small(0.8)); mor(p, 14); style('community', 2); return { t: 'He thanked you in front of the whole squad.' }; } earn('otherIn', p.wage * 2); mor(p, -15); return { t: 'He paid, and said nothing.' }; },
    ],
  },
  song: {
    ok: () => !my().noMgr,
    steps: [
      () => ({ title: `Supporters have written a song about ${me().mgr.name}`, body: 'It is very catchy and slightly rude. A local band has recorded it.', from: 'Media manager', def: 'smile', choices: [C('record', 'Release it for charity', money(small(0.2)), 'good', small(0.2)), C('sell', 'Sell it in the club shop'), C('smile', 'Enjoy it and leave it alone')] }),
      (d) => ({ title: 'The song is in the charts', body: `${d.sell ? 'Sales are strong, though some call it cashing in.' : 'It has raised more than anyone expected.'} A television show wants the manager to sing it live.`, from: 'Media manager', def: 'no', choices: [C('yes', 'Talk him into it', 'He may never forgive you'), C('no', 'Spare him', undefined, 'good')] }),
    ],
    pick: [
      (d, c) => { if (c === 'smile') { g({ core: 2 }); return { t: 'They sang it for the whole second half.' }; } d.sell = c === 'sell'; if (d.sell) earn('commercial', small(1)); else { spend('community', small(0.2)); my().sup.comm = clamp(my().sup.comm + 6, 0, 100); } return { t: 'It is on every phone in town.', next: 1, wait: 3 }; },
      (_, c) => { if (c === 'no') { rel(6); return { t: 'He bought you a drink.' }; } fans(1.05); earn('commercial', small(1)); if (chance(0.5)) { rel(8); return { t: 'He was astonishingly good.' }; } rel(-9); return { t: 'He was not good. It has been viewed eleven million times.' }; },
    ],
  },
  staffrow: {
    ok: () => my().staff.length > 2,
    steps: [
      () => ({ pri: 'high', title: 'A former employee makes a complaint', body: 'She says match-day staff have been underpaid for years. The papers have her story for Sunday.', from: 'Company secretary', def: 'deny', choices: [C('review', 'Open the books to an outside review', 'It could cost you', 'good'), C('settle', 'Settle quietly', money(small(2)), undefined, small(2)), C('deny', 'Deny it', undefined, 'bad')] }),
      (d) => ({ title: d.deny ? 'The tribunal finds against the club' : 'The review is finished', body: d.deny ? 'The panel called the club’s records “a shambles”.' : 'She was right, mostly by accident: an old pay system had never been updated.', from: 'Company secretary', def: 'min', choices: [C('full', d.deny ? 'Pay it all and apologise' : 'Pay everyone back, with interest', money(small(d.deny ? 5 : 3)), 'good', small(d.deny ? 5 : 3)), C('min', 'Pay the legal minimum', money(small(d.deny ? 3 : 1.5)))] }),
    ],
    pick: [
      (d, c) => { d.deny = c === 'deny'; if (c === 'settle') { spend('otherOut', small(2)); my().staff.forEach((s) => { s.mor = clamp(s.mor - 4, 0, 100); }); return { t: 'She signed. The others wonder what she knew.' }; } if (d.deny) owner(-1); return { t: d.deny ? 'The story ran anyway.' : 'Staff were surprised, and pleased.', next: 1, wait: d.deny ? 7 : 5 }; },
      (d, c) => { spend('otherOut', small(c === 'full' ? (d.deny ? 5 : 3) : d.deny ? 3 : 1.5)); my().staff.forEach((s) => { s.mor = clamp(s.mor + (c === 'full' ? 14 : -10), 0, 100); }); if (c === 'full') { g({ core: 5, family: 5 }); owner(2); style('community', 3); return { t: 'The tea lady hugged you.' }; } g({ core: -5 }); owner(-2); return { t: 'It was legal. Nobody clapped.' }; },
    ],
  },
};
const show = () => { const t = S.tale!; const x = TALES[t.k]?.steps[t.step]?.(t.d); if (!x) { delete S.tale; return; } decide({ kind: 'tale', data: { k: t.k, step: t.step }, ...x }); };
export function tickTales(): void {
  if (S.tale && (S.told?.[S.tale.k] ?? S.s) < my().joined) { delete S.tale; S.decisions = S.decisions.filter((d) => d.kind !== 'tale'); }
  if (S.tale) { if (S.decisions.some((d) => d.kind === 'tale')) return; if (abs() >= S.tale.at) show(); return; }
  if (S.w < 5 || S.w > 44 || S.decisions.length >= 4 || !chance(0.055)) return; const told = (S.told ??= {}); const l = Object.entries(TALES).filter(([k, s]) => (told[k] ?? -9) <= S.s - 5 && s.ok()); if (!l.length) return; const [k, s] = pick(l); told[k] = S.s; S.tale = { k, step: 0, at: abs(), d: s.d?.() ?? {} }; show();
}
export function talePick(k: string, step: number, choice: string): string {
  const t = S.tale; if (!t || t.k !== k || t.step !== step) return 'That story is over.'; const r = TALES[k].pick[step](t.d, choice); if (r.next === undefined) delete S.tale; else { t.step = r.next; t.at = abs() + (r.wait ?? 3); } return r.t;
}
void rf; void mail;
