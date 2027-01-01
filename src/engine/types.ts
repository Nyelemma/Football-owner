/** All persistent game data. Everything reachable from GameState must be plain JSON. */

export type Pos = 'GK' | 'RB' | 'CB' | 'LB' | 'DM' | 'CM' | 'AM' | 'RW' | 'LW' | 'ST';
export type AttrKey = 'pac' | 'sho' | 'pas' | 'dri' | 'def' | 'phy' | 'gk';
export type Personality =
  | 'professional' | 'ambitious' | 'loyal' | 'leader' | 'mercenary' | 'temperamental' | 'bigGame' | 'balanced';

export interface SeasonStat { ap: number; g: number; as: number; cs: number; yc: number; rc: number; rs: number }

export interface Player {
  bb?: { club: number; fee: number; until: number }; // a former club's option to buy him back
  id: number;
  name: string;
  nat: string;
  age: number;
  pos: Pos;
  ca: number;
  pa: number;
  at: Record<AttrKey, number>;
  per: Personality;
  /** consistency, leadership, injury proneness: 1–20 */
  con: number; lead: number; inj: number;
  fit: number; mor: number; frm: number;
  wage: number;
  exp: number; // last season of contract
  club: number; // 0 = free agent
  youth?: boolean;
  injW?: number; injT?: string;
  sus?: number;
  st: SeasonStat;
  car: { ap: number; g: number; as: number };
  /** totals for the current club */
  here: { ap: number; g: number; as: number; since: number; fee: number; cs?: number; yc?: number; rc?: number; rs?: number; /** first season with clean sheets and cards, if earlier ones were not kept */ from?: number };
  list?: 'sale' | 'loan';
  ask?: number;
  req?: boolean; // transfer request handed in
  loan?: { from: number; until: number };
  bon?: { goal: number; app: number };
  sellOn?: { club: number; pct: number };
  role?: 'star' | 'first' | 'rotation' | 'prospect';
  hist?: { s: number; club: string; ap: number; g: number; as: number; r: number }[];
  bench?: number; // consecutive weeks without football
  grad?: number; // club whose academy produced him
}

export type TacticStyle = 'balanced' | 'possession' | 'pressing' | 'counter' | 'direct' | 'defensive';

export interface Manager {
  name: string; age: number; nat: string;
  tac: number; mot: number; dev: number; dis: number; // 1–20
  rep: number;
  style: TacticStyle;
  form: string;
  wage: number; exp: number; since: number;
  rel: number; // relationship with chairman
  w: number; d: number; l: number;
  /** The course the manager is on, and the ones already finished. */
  course?: { k: string; left: number; weeks: number }; courses?: string[];
}

export interface BadgeSpec {
  img?: string; shape: string; pattern: string; emblem: string;
  c1: string; c2: string; c3: string; year?: boolean; stars?: number;
}
export interface KitSpec { pattern: string; c1: string; c2: string; c3: string }

export interface Club {
  id: number; name: string; short: string; nick: string;
  div: number; region: 'N' | 'S';
  rep: number; fans: number; cap: number; ground: string; founded: number;
  badge: BadgeSpec; home: KitSpec; away: KitSpec;
  bal: number; debt: number;
  fac: number; yth: number; // training & youth quality, 0–20
  mgr: Manager;
  squad: number[];
  form: string[]; // most recent last
  owner: 'local' | 'fan' | 'businessman' | 'consortium' | 'billionaire' | 'you';
  wageBudget: number;
  rival: number;
  honours: { s: number; t: string }[];
  hist: { s: number; div: number; pos: number }[];
  ab?: number; // foreign club: abstract strength, no squad
  /** Long-run size, 0 to 98. Giants fall back on it, small clubs are held by it. Older careers get it at their next season. */
  big?: number;
  was?: string; // name before the career switched to real clubs
  country?: string;
}

export interface Row {
  id: number; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number; ded: number;
}

export interface Division { id: number; name: string; short: string; tier: number; rows: Row[]; rounds: [number, number][][]; done: number }

export interface CupTie { h: number; a: number; hg?: number; ag?: number; pens?: [number, number]; w?: number }
export interface CupRound { name: string; week: number; ties: CupTie[]; byes: number[] }
export interface Cup { id: string; name: string; rounds: CupRound[]; alive: number[]; winner?: number; runnerUp?: number }

export interface MatchEvent { m: number; t: 'goal' | 'yellow' | 'red' | 'injury' | 'info'; side: 0 | 1; p?: string; pid?: number; as?: string; txt?: string }
export interface MatchReport {
  id: string; s: number; w: number; comp: string; round?: string;
  h: number; a: number; hn: string; an: string; hg: number; ag: number; pens?: [number, number];
  att: number; cap: number; ev: MatchEvent[];
  lu: [LineupRow[], LineupRow[]];
  stats: { shots: [number, number]; sot: [number, number]; poss: [number, number]; xg: [number, number] };
  income?: number; motm?: string;
}
export interface LineupRow { id: number; n: string; pos: Pos; r: number }

export type InCat =
  | 'tickets' | 'season' | 'hospitality' | 'matchday' | 'sponsorship' | 'merch' | 'commercial' | 'tv' | 'prize' | 'promotion' | 'parachute'
  | 'transfersIn' | 'invest' | 'loanIn' | 'empireIn' | 'otherIn';
export type OutCat =
  | 'wages' | 'staff' | 'bonuses' | 'transfersOut' | 'fees' | 'maintenance' | 'construction' | 'academy' | 'interest'
  | 'repay' | 'ops' | 'community' | 'merchCost' | 'commercialOut' | 'empireOut' | 'dividend' | 'otherOut';
export interface FinWeek { s: number; w: number; in: Partial<Record<InCat, number>>; out: Partial<Record<OutCat, number>>; bal: number }
export interface FinSeason { s: number; in: Partial<Record<InCat, number>>; out: Partial<Record<OutCat, number>>; open: number; close: number; debt: number; psr: number }

export interface Loan { id: number; kind: 'bank' | 'stadium' | 'owner' | 'emergency' | 'overdraft'; name: string; left: number; orig: number; rate: number; weekly: number }

export interface Stand { lvl: number; cap: number }
export type StandKey = 'main' | 'opp' | 'home' | 'away';
export interface Project {
  id: number; key: string; name: string; to: number; cost: number; paid: number; weeks: number; left: number;
  reloc?: { cap: number; name: string };
}
export interface Stadium {
  name: string; built: number; stands: Record<StandKey, Stand>; mods: Record<string, number>;
  projects: Project[]; cond: number; moved?: number; naming?: string;
}

export interface SponsorDeal {
  id: number; slot: string; brand: string; sector: string; annual: number; exp: number; started: number;
  bonus: { kind: 'promotion' | 'top6' | 'cup' | 'none'; amount: number };
  need?: { kind: 'pos' | 'att' | 'tier'; val: number };
  mood: number; intl?: boolean;
}
export interface SponsorOffer extends Omit<SponsorDeal, 'started' | 'exp'> { years: number; patience: number; max: number; until: number; renewal?: boolean }

export interface MerchLine { id: string; price: number; quality: number; sold: number; sold52: number; rev52: number }

export interface StaffMember {
  id: number; role: string; name: string; age: number; nat: string; q: number; pot: number;
  a: [number, number, number]; wage: number; exp: number; mor: number; since: number;
}

export interface BoardMember { id: number; name: string; role: string; agenda: 'finance' | 'ambition' | 'fans' | 'growth'; conf: number; stake: number; since: number }
export interface Motion { id: string; title: string; body: string; opts: { id: string; label: string; note: string; votes: number[] }[]; chosen?: string }
export interface Meeting { id: number; s: number; w: number; title: string; motions: Motion[]; done: boolean; minutes: string[] }

export interface Choice { id: string; label: string; note?: string; cost?: number; tone?: 'good' | 'bad' }
export interface Decision {
  id: number; kind: string; pri: 'critical' | 'high' | 'normal'; title: string; body: string; from: string;
  s: number; w: number; until: number; // absolute week
  choices: Choice[]; def: string; data?: any; link?: string;
}
export interface Message { id: number; abs: number; from: string; title: string; body: string; read?: boolean; link?: string; pri?: 'high' }

export interface News {
  id: number; s: number; w: number; cat: string; title: string; body: string; mine: boolean;
  clubs?: number[]; pid?: number; big?: boolean; rumour?: boolean;
}

export interface TransferLog { s: number; w: number; pid: number; name: string; pos: Pos; age: number; from: number; to: number; fee: number; loan?: boolean }

/** One yearly payment of a transfer fee that was split over several summers. */
export interface Due { dir: 'in' | 'out'; pid: number; name: string; club: number; amt: number; at: number }
export interface Ambition { kind: string; title: string; target: number; from: number; pts: number; s: number; end: number; done?: boolean; at?: number }
export interface Rival { name: string; club: number; line: string; v: number; last: number }
export interface Bid { id: number; pid: number; club: number; fee: number; sellOn: number; /** share of the fee paid over the next two summers */ later?: number; max: number; until: number; loan?: boolean; status: 'open' }

export interface Legend { name: string; pos: string; ap: number; g: number; as: number; from: number; to: number; why: string; pid: number }
export interface SquadSnap { pid: number; n: string; pos: Pos; age: number; ca: number; ap: number; g: number; as: number; r: number }
export interface Archive {
  s: number; year: number; club: string; div: number; divName: string; pos: number; outcome: string;
  table: Row[]; names: Record<number, string>; squad: SquadSnap[]; transfers: TransferLog[]; fin: FinSeason;
  events: string[]; champs: { comp: string; winner: string }[]; att: number; manager: string; cups: { name: string; reached: string }[];
  scorer?: string; poty?: string;
}
export interface Rec { val: number; txt: string; s: number }

export interface OwnedClub {
  id: number; name: string; country: string; league: string; lvl: number; lvls: number;
  world?: number; // id of a club in the simulated pyramid
  stake: number; value: number; paid: number; str: number; target: number; bal: number; debt: number; fans: number; yth: number;
  policy: 'sustain' | 'growth' | 'develop' | 'extract'; pos: number; size: number; lastPos: string; since: number;
  mgrQ: number; src: 'club' | 'owner'; partner: { scouting: boolean; development: boolean; commercial: boolean }; hist: string[]; titles: number;
}
export interface EmpireTarget {
  id: number; name: string; country: string; league: string; lvl: number; lvls: number; world?: number; value: number; str: number;
  debt: number; fans: number; yth: number; state: string; ask: number; patience: number; until: number;
}

export type StyleKey = 'community' | 'prudent' | 'investor' | 'youth' | 'empire';
export interface Objective { id: string; title: string; kind: string; target: number; s: number; reward: number; done?: boolean; failed?: boolean; who: string }

export interface ScoutBrief { want: 'now' | 'future' | 'value' | 'loan'; pos: Pos | '' }
export interface Recommendation { pid: number; club: number; why: string; want: ScoutBrief['want'] }
export interface Mine {
  tickets: { match: number; season: number; hosp: number };
  st: { sold: number; price: number }; // season tickets
  attSeason: number[];
  lastAtt: number;
  loans: Loan[];
  fin: { weeks: FinWeek[]; seasons: FinSeason[]; cur: FinSeason };
  stadium: Stadium;
  sponsors: SponsorDeal[]; offers: SponsorOffer[]; brandsUsed: string[];
  merch: MerchLine[]; comm: Record<string, number>; commProj: { key: string; to: number; left: number; weeks: number }[];
  staff: StaffMember[]; cands: StaffMember[]; mgrCands: Manager[]; candsAt: number; noMgr?: boolean;
  youth: { recruit: number; scouting: number; science: number };
  sup: { happy: number; loyal: number; atm: number; afford: number; comm: number; groups: { core: number; family: number; casual: number } };
  programmes: string[];
  board: { members: BoardMember[]; conf: number; stake: number; low: number; /** weeks left in a recovery plan end at this date */ trial?: number; strikes?: number; stood?: number; meetings: Meeting[]; plan: string; planS: number };
  bids: Bid[]; short: number[]; know: Record<number, number>; scoutQ: { pid: number; left: number }[]; talks: Record<number, number>;
  budget: { transfer: number; wage: number; spent: number };
  identity: string;
  drift: number;
  ffp: { embargo: number; warn: number; pts: number };
  crisis: number; // weeks beyond overdraft
  tactic: { style: TacticStyle | null; meddled: number };
  archive: Archive[]; legends: Legend[]; records: Record<string, Rec>; trophies: { s: number; name: string; id: string }[];
  mgrHist: { name: string; from: number; to: number; w: number; d: number; l: number; why: string }[];
  exPlayers: Record<number, { n: string; pos: string; ap: number; g: number; as: number; from: number; to: number }>;
  seasonEvents: string[]; transfers: TransferLog[];
  objectives: Objective[];
  brief?: ScoutBrief; recs?: Recommendation[]; recsAt?: number; // chief scout
  para?: { from: number; s: number }[]; // relegations still being paid for
  promoted?: number; joined: number; streak: number;
  dues?: Due[]; // transfer instalments still to come or to pay
}

export interface GameState {
  /** the real club you chose at the start, if you did */ took?: string;
  tale?: { k: string; step: number; at: number; d: any }; told?: Record<string, number>; rivals?: Rival[];
  version: number; seed: number; r: number; uid: number;
  s: number; w: number; year0: number; // calendar year in which season 1 started
  phase: 'playing' | 'between';
  owner: {
    name: string; rep: number; wealth: number; style: Record<StyleKey, number>; ach: Record<string, string>; legacy: number;
    clubsRun: { name: string; from: number; to: number; best: string; exit: string }[]; trophies: number; promotions: number; invested: number;
    amb?: Ambition; ambs?: Ambition[]; funds?: Record<string, { v: number; paid: number }>; things?: string[];
  };
  me: number;
  my: Mine;
  clubs: Record<number, Club>;
  players: Record<number, Player>;
  divs: Division[];
  cups: Cup[];
  empire: { clubs: OwnedClub[]; targets: EmpireTarget[] };
  decisions: Decision[]; inbox: Message[]; news: News[];
  market: TransferLog[];
  reports: MatchReport[]; myResults: MyResult[];
  winners: { s: number; comp: string; club: number; name: string }[];
  euro: { champions: number[]; shield: number[] };
  settings: { report: boolean; autosave: boolean; autoRenew: boolean; autoFill: boolean; autoYouth?: boolean; autoYouthSpend?: boolean; /** which matches are shown live: the big ones unless changed */ live?: 'all' | 'off' };
  scenario: string; started: string;
  /** Real club names: 'yes', 'no' (asked and declined) or undefined in careers that were never asked. */
  real?: 'yes' | 'no';
  legacyFrom?: number;
}
export interface MyResult { s: number; w: number; comp: string; opp: number; oppName: string; home: boolean; gf: number; ga: number; pens?: string; rep: string }
