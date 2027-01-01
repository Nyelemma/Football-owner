import type { Pos, StyleKey, TacticStyle } from './types';

export interface Tier {
  tier: number; label: string; ability: number; gate: number; price: number; tv: number; sponsor: number;
  mgrWage: number; ops: number; prize: number; minCap: number; cash: number; ffpLoss: number; wageRatio: number; repBase: number;
}
/** Economy by level of the pyramid. £. tv and ops are weekly; sponsor is the annual total across all deals. */
export const TIERS: Tier[] = [
  { tier: 0, label: 'Premier League', ability: 80, gate: 36_000, price: 46, tv: 2_250_000, sponsor: 34_000_000, mgrWage: 85_000, ops: 560_000, prize: 2_600_000, minCap: 15_000, cash: 60_000_000, ffpLoss: 105_000_000, wageRatio: 0.85, repBase: 76 },
  { tier: 1, label: 'Championship', ability: 73, gate: 20_000, price: 32, tv: 215_000, sponsor: 5_400_000, mgrWage: 15_000, ops: 95_000, prize: 160_000, minCap: 10_000, cash: 8_000_000, ffpLoss: 39_000_000, wageRatio: 0.95, repBase: 60 },
  { tier: 2, label: 'League One', ability: 67, gate: 9_500, price: 24, tv: 36_000, sponsor: 1_050_000, mgrWage: 3_000, ops: 26_000, prize: 24_000, minCap: 5_000, cash: 1_300_000, ffpLoss: 13_000_000, wageRatio: 0.7, repBase: 46 },
  { tier: 3, label: 'League Two', ability: 62, gate: 5_200, price: 20, tv: 24_000, sponsor: 520_000, mgrWage: 1_600, ops: 15_000, prize: 12_000, minCap: 4_000, cash: 600_000, ffpLoss: 6_000_000, wageRatio: 0.65, repBase: 36 },
  { tier: 4, label: 'National League', ability: 57, gate: 2_500, price: 18, tv: 3_600, sponsor: 290_000, mgrWage: 950, ops: 6_600, prize: 5_000, minCap: 3_000, cash: 220_000, ffpLoss: 2_500_000, wageRatio: 0.75, repBase: 26 },
  { tier: 5, label: 'National League North / South', ability: 53, gate: 1_000, price: 14, tv: 1_200, sponsor: 125_000, mgrWage: 480, ops: 1_950, prize: 2_000, minCap: 1_500, cash: 120_000, ffpLoss: 1_200_000, wageRatio: 0.85, repBase: 17 },
  { tier: 6, label: 'Regional Premier', ability: 49, gate: 460, price: 11, tv: 450, sponsor: 62_000, mgrWage: 200, ops: 620, prize: 1_000, minCap: 400, cash: 45_000, ffpLoss: 600_000, wageRatio: 1, repBase: 9 },
];

export const DIVS = [
  { id: 0, name: 'Premier League', short: 'PL', tier: 0, size: 20, up: 0, po: 0, down: 3 },
  { id: 1, name: 'EFL Championship', short: 'CH', tier: 1, size: 24, up: 2, po: 4, down: 3 },
  { id: 2, name: 'EFL League One', short: 'L1', tier: 2, size: 24, up: 2, po: 4, down: 4 },
  { id: 3, name: 'EFL League Two', short: 'L2', tier: 3, size: 24, up: 3, po: 4, down: 2 },
  { id: 4, name: 'National League', short: 'NL', tier: 4, size: 24, up: 1, po: 4, down: 4 },
  { id: 5, name: 'National League North', short: 'NLN', tier: 5, size: 24, up: 1, po: 4, down: 2 },
  { id: 6, name: 'National League South', short: 'NLS', tier: 5, size: 24, up: 1, po: 4, down: 2 },
  { id: 7, name: 'Northern Premier League', short: 'NPL', tier: 6, size: 22, up: 1, po: 4, down: 0 },
  { id: 8, name: 'Southern Premier League', short: 'SPL', tier: 6, size: 22, up: 1, po: 4, down: 0 },
];

export const FIRST_LEAGUE_WEEK = 5;
export const LAST_LEAGUE_WEEK = 44;
export const PLAYOFF_SF = 45;
export const PLAYOFF_F = 46;
export const AWARDS_WEEK = 47;
/** Sponsors renew and the board reviews the season once promotion and relegation are settled. */
export const REVIEW_WEEK = 48;
export const SEASON_WEEKS = 52;
/** weeks (inclusive) in which registered transfers and loans can be completed. Week 26 is dated 30 December and week 31 is 3 February, so January is 27 to 30. */
export const JANUARY: [number, number] = [27, 30];
export const WINDOWS: [number, number][] = [[0, 9], JANUARY, [47, 51]];
export const inWindow = (w: number) => WINDOWS.some(([a, b]) => w >= a && w <= b);
/** Bids and requests made while a week is played are answered the week after, so the window has to be open then. */
export const openNext = (w: number) => inWindow((w + 1) % SEASON_WEEKS);
export const lastWeek = (w: number) => WINDOWS.find(([a, b]) => w >= a && w <= b)?.[1] ?? -1;

export const POS: Pos[] = ['GK', 'RB', 'CB', 'LB', 'DM', 'CM', 'AM', 'RW', 'LW', 'ST'];
export const POS_NAME: Record<Pos, string> = {
  GK: 'Goalkeeper', RB: 'Right back', CB: 'Centre back', LB: 'Left back', DM: 'Defensive midfielder', CM: 'Central midfielder',
  AM: 'Attacking midfielder', RW: 'Right winger', LW: 'Left winger', ST: 'Striker',
};
export const POS_GROUP: Record<Pos, 'GK' | 'DEF' | 'MID' | 'FWD'> = {
  GK: 'GK', RB: 'DEF', CB: 'DEF', LB: 'DEF', DM: 'MID', CM: 'MID', AM: 'MID', RW: 'FWD', LW: 'FWD', ST: 'FWD',
};
/** attribute weights that make up a rating in each position */
export const POS_WEIGHT: Record<Pos, Partial<Record<string, number>>> = {
  GK: { gk: 8, phy: 1, pas: 1 },
  RB: { def: 3, pac: 3, phy: 2, pas: 2 }, LB: { def: 3, pac: 3, phy: 2, pas: 2 },
  CB: { def: 5, phy: 3, pac: 1, pas: 1 },
  DM: { def: 3, pas: 3, phy: 3, dri: 1 }, CM: { pas: 4, dri: 2, phy: 2, def: 1, sho: 1 },
  AM: { pas: 3, dri: 4, sho: 2, pac: 1 },
  RW: { pac: 4, dri: 4, sho: 1, pas: 1 }, LW: { pac: 4, dri: 4, sho: 1, pas: 1 },
  ST: { sho: 5, pac: 2, phy: 2, dri: 1 },
};
export const ATTR_NAME: Record<string, string> = { pac: 'Pace', sho: 'Finishing', pas: 'Passing', dri: 'Dribbling', def: 'Defending', phy: 'Physical', gk: 'Goalkeeping' };

export const FORMATIONS: Record<string, Pos[]> = {
  '4-4-2': ['GK', 'RB', 'CB', 'CB', 'LB', 'RW', 'CM', 'CM', 'LW', 'ST', 'ST'],
  '4-3-3': ['GK', 'RB', 'CB', 'CB', 'LB', 'DM', 'CM', 'CM', 'RW', 'ST', 'LW'],
  '4-2-3-1': ['GK', 'RB', 'CB', 'CB', 'LB', 'DM', 'CM', 'RW', 'AM', 'LW', 'ST'],
  '3-5-2': ['GK', 'CB', 'CB', 'CB', 'RB', 'DM', 'CM', 'LB', 'AM', 'ST', 'ST'],
  '5-3-2': ['GK', 'RB', 'CB', 'CB', 'CB', 'LB', 'DM', 'CM', 'CM', 'ST', 'ST'],
};
export const STYLES: Record<TacticStyle, { name: string; keys: string[]; atk: number; def: number; desc: string }> = {
  balanced: { name: 'Balanced', keys: ['pas', 'phy'], atk: 0, def: 0, desc: 'No strong bias. Suits most squads.' },
  possession: { name: 'Possession', keys: ['pas', 'dri'], atk: 0.6, def: 0.4, desc: 'Keep the ball. Needs passing and dribbling.' },
  pressing: { name: 'High press', keys: ['phy', 'pac'], atk: 1.2, def: -0.4, desc: 'Win it high. Tires players faster.' },
  counter: { name: 'Counter-attack', keys: ['pac', 'def'], atk: 0.2, def: 0.7, desc: 'Sit in, then break with pace.' },
  direct: { name: 'Direct', keys: ['phy', 'sho'], atk: 0.7, def: 0, desc: 'Early balls and physical forwards.' },
  defensive: { name: 'Defensive', keys: ['def', 'phy'], atk: -1.2, def: 1.7, desc: 'Hard to beat, hard to watch.' },
};

export const PERSONALITY: Record<string, { name: string; desc: string }> = {
  professional: { name: 'Professional', desc: 'Develops faster and declines later.' },
  ambitious: { name: 'Ambitious', desc: 'Wants to play at the highest level. Will push to leave.' },
  loyal: { name: 'Loyal', desc: 'Accepts lower wages to stay and rarely asks to leave.' },
  leader: { name: 'Leader', desc: 'Lifts the whole dressing room when he plays.' },
  mercenary: { name: 'Money-driven', desc: 'Demands more at every negotiation.' },
  temperamental: { name: 'Temperamental', desc: 'Morale swings quickly. More cards.' },
  bigGame: { name: 'Big-game player', desc: 'Raises his level in cups and against strong sides.' },
  balanced: { name: 'Balanced', desc: 'No extremes.' },
};

const N = (code: string, name: string, first: string, last: string) => ({ code, name, first: first.split(','), last: last.split(',') });
export const NATIONS = [
  N('ENG', 'England', 'James,Oliver,Harry,George,Jack,Noah,Leo,Arthur,Ethan,Henry,Oscar,William,Thomas,Freddie,Finley,Jacob,Lucas,Theo,Reuben,Daniel,Samuel,Joseph,Ben,Alex,Max,Charlie,Isaac,Adam,Ryan,Kieran,Connor,Callum,Marcus,Jordan,Tyrone,Reece,Kyle,Josh,Luke,Matty,Nathan,Lewis,Jamal,Ashley,Dominic,Elliot,Bradley,Curtis,Ellis,Jude', 'Hughes,Clarke,Walsh,Mitchell,Bennett,Griffiths,Powell,Reid,Campbell,Patel,Khan,Ahmed,Barnes,Holt,Whitaker,Shaw,Pearce,Dawson,Fletcher,Lawson,Hartley,Booth,Garner,Osborne,Thornton,Radcliffe,Mercer,Ward,Barlow,Sutton,Chadwick,Haines,Stokes,Tranter,Wilde,Yates,Bright,Coleman,Draper,Ellison,Fenwick,Gould,Hobbs,Ingram,Jessop,Kirkham,Loxton,Marsden,Naylor,Overton,Pickering,Quinlan,Rowntree,Sharples,Tunnicliffe,Underhill,Vickers,Wainwright,Adeyemi,Okafor,Boateng,Campbell-Shaw,Francis,Bailey'),
  N('SCO', 'Scotland', 'Callum,Ewan,Fraser,Lewis,Rory,Struan,Craig,Angus,Blair,Scott', 'McAllister,Fraser,Drummond,McLeish,Buchan,Kerr,Sinclair,Mackie,Lennox,Dunbar,McRae,Cairns'),
  N('WAL', 'Wales', 'Rhys,Dylan,Owain,Gethin,Ioan,Huw,Carwyn,Tomos', 'Price,Vaughan,Bevan,Prosser,Llewellyn,Meredith,Parry,Probert,Rees'),
  N('IRL', 'Ireland', 'Sean,Patrick,Declan,Cian,Conor,Eoin,Darragh,Liam,Oisin', 'Murphy,Kelly,Doyle,Byrne,Brennan,Nolan,Kavanagh,Duffy,Farrell,Keane,Sheehan'),
  N('NIR', 'Northern Ireland', 'Jamie,Corry,Paddy,Shayne,Gareth,Stuart', 'McCann,Magennis,Donnelly,Boyce,Hanna,Toner,Gorman'),
  N('FRA', 'France', 'Lucas,Hugo,Théo,Moussa,Kylian,Adrien,Ibrahima,Baptiste,Yanis', 'Diarra,Moreau,Lefèvre,Camara,Girard,Fofana,Roussel,Konaté,Blanchard,Traoré'),
  N('ESP', 'Spain', 'Pablo,Álvaro,Diego,Sergio,Iker,Marcos,Adrián,Rubén', 'García,López,Navarro,Iglesias,Romero,Vidal,Serrano,Molina,Castro'),
  N('POR', 'Portugal', 'João,Diogo,Tiago,Rúben,Gonçalo,Nuno,Rafael', 'Silva,Costa,Fernandes,Pereira,Teixeira,Moutinho,Carvalho,Neves'),
  N('GER', 'Germany', 'Lukas,Jonas,Niklas,Felix,Leon,Maximilian,Tim', 'Schmidt,Weber,Brandt,Keller,Vogel,Hartmann,Krüger,Lange'),
  N('NED', 'Netherlands', 'Daan,Sem,Bram,Jurriën,Stijn,Quinten', 'de Boer,van Dijk,Visser,Bakker,Timmer,Koopman,Verhoeven'),
  N('DEN', 'Denmark', 'Mads,Rasmus,Mikkel,Anders,Jonas', 'Jensen,Nielsen,Larsen,Kjær,Lund,Holm,Bech'),
  N('BRA', 'Brazil', 'Gabriel,Matheus,Bruno,Vinícius,Lucas,Éder', 'Santos,Oliveira,Souza,Almeida,Ribeiro,Barbosa,Nascimento'),
  N('ARG', 'Argentina', 'Mateo,Thiago,Lautaro,Nicolás,Facundo', 'Fernández,Acosta,Benítez,Medina,Sosa,Paredes'),
  N('NGA', 'Nigeria', 'Chidi,Emeka,Victor,Samuel,Tobi,Kelechi', 'Okonkwo,Eze,Adebayo,Balogun,Iheanacho,Nwosu'),
  N('GHA', 'Ghana', 'Kwame,Kofi,Daniel,Jordan,Abdul', 'Mensah,Owusu,Asante,Amoah,Boakye,Ayew'),
  N('SEN', 'Senegal', 'Ismaïla,Cheikh,Pape,Moussa', 'Diallo,Sarr,Gueye,Ndiaye,Faye'),
  N('POL', 'Poland', 'Jakub,Kacper,Piotr,Mateusz', 'Nowak,Kowalski,Wójcik,Zieliński,Lis'),
  N('ITA', 'Italy', 'Lorenzo,Matteo,Davide,Federico', 'Rossi,Ricci,Marino,Conti,Ferrara,Galli'),
  N('JPN', 'Japan', 'Kaoru,Takumi,Ren,Haruto,Yuto', 'Tanaka,Nakamura,Ito,Sato,Kubo'),
  N('USA', 'United States', 'Tyler,Brenden,Christian,Weston,Cole', 'Adams,Johnson,Reyna,Miller,Turner'),
];

const NA = 'Hather,Skel,Ormer,Hawks,Wether,Aske,Grim,Elling,Stain,Carl,Ulver,Thirl,Brank,Cald,Ravens,Thorn,Hessel,Murk,Lang,Swarth'.split(',');
const NB = 'thorpe,dale,shaw,wick,royd,ley,field,gate,firth,holme,mere,rigg'.split(',');
const SA = 'Marl,Bram,Chil,Farn,Lynd,Stour,Ember,Quen,Hurst,Pens,Wyl,Ash,Hazel,Brook,Thame,Alder,Wen,Orch,Cran,Fair'.split(',');
const SB = 'bourne,combe,stead,den,well,minster,mouth,worth,leigh,ham,bridge,hurst'.split(',');
const BLOCK = new Set(['Ashworth', 'Cranleigh', 'Hazelden', 'Langley', 'Ashden', 'Branksome', 'Fairham', 'Hursthurst', 'Hurstleigh', 'Carlgate', 'Brookham', 'Ashley', 'Wellwell', 'Alderley', 'Bramham', 'Cranwell', 'Chilham', 'Ashwell', 'Stourbridge', 'Marlham', 'Thornley', 'Wetherwick', 'Stourmouth', 'Ellingham', 'Cranham', 'Ashcombe', 'Brookstead', 'Caldfield', 'Ellingley', 'Langdale', 'Langfield']);
export const TOWNS_N = NA.flatMap((a) => NB.map((b) => a + b)).filter((x) => !BLOCK.has(x));
export const TOWNS_S = SA.flatMap((a) => SB.map((b) => a + b)).filter((x) => !BLOCK.has(x));
export const SUFFIXES = 'United,Town,City,Rovers,Athletic,Wanderers,Albion,County,Rangers,Borough,Vale,Harriers,Victoria,Forest'.split(',');
export const GROUND_SUFFIX = 'Park,Road,Lane,Street,Meadow,Field,Stadium,Green,Hill,Way'.split(',');
export const NICKS = 'Magpies,Lions,Foxes,Hammers,Mariners,Millers,Saddlers,Shakers,Quarrymen,Robins,Falcons,Owls,Stags,Tigers,Rams,Potters,Weavers,Tanners,Colliers,Anglers,Swans,Bees,Cobblers,Brewers,Railwaymen,Shipbuilders,Bulls,Hornets,Kestrels,Badgers'.split(',');

export const COLOURS = ['#c8102e', '#0b3d91', '#0a7a3b', '#f2c230', '#111111', '#ffffff', '#6ec1e4', '#7b1e3a', '#f26a1b', '#5b2a86', '#0f8b8d', '#1c2f5a', '#a7a9ac', '#e85d9e', '#5a3921', '#a3e635'];
export const KIT_PATTERNS = ['plain', 'stripes', 'pinstripes', 'hoops', 'halves', 'quarters', 'sash', 'sleeves', 'chevron', 'band', 'yoke', 'gradient'];
export const BADGE_SHAPES = ['shield', 'round', 'heater', 'diamond', 'hex', 'crest', 'oval', 'pennant'];
export const BADGE_PATTERNS = ['plain', 'split', 'stripes', 'chief', 'cross', 'sash', 'quarters', 'chevron'];
export const BADGE_EMBLEMS = ['ball', 'star', 'crown', 'tower', 'anchor', 'tree', 'bird', 'rose', 'hammers', 'waves', 'bolt', 'sword', 'cog', 'ship', 'bee', 'none'];
export const CRESTS = ['anchor-disc', 'crowned-lion', 'crowned-shield', 'eagle-wings', 'hammers-anvil', 'knight-chess', 'monogram-rose', 'oak-tree', 'phoenix', 'roundel-star', 'royal-stripes-badge', 'twin-towers', 'wave-seabird'];
export const LEGACY_KITS: Record<string, { pattern: string; c1: string; c2: string; c3: string }> = {
  'royal-stripes': { pattern: 'stripes', c1: '#0d3b66', c2: '#ffffff', c3: '#0d3b66' },
  'solid-collar': { pattern: 'plain', c1: '#a01029', c2: '#ffffff', c3: '#ffffff' },
  hoops: { pattern: 'hoops', c1: '#0f5f3f', c2: '#ffffff', c3: '#ffffff' },
  'half-and-half': { pattern: 'halves', c1: '#7b1d2e', c2: '#5fb0d8', c3: '#ffffff' },
  'central-sash': { pattern: 'sash', c1: '#0a8ad9', c2: '#ffffff', c3: '#ffffff' },
  'sleeve-panels': { pattern: 'sleeves', c1: '#1a1a1a', c2: '#ff7a1a', c3: '#ff7a1a' },
  pinstripes: { pattern: 'pinstripes', c1: '#0d2240', c2: '#d6a72e', c3: '#d6a72e' },
  'modern-v': { pattern: 'chevron', c1: '#ffffff', c2: '#00b3a7', c3: '#00b3a7' },
};

// ---------- stadium ----------
export interface StandLevel { name: string; cap: number; cost: number; weeks: number; run: number; rep: number; fan: number; needs?: string }
/** Capacities are for the long sides; ends are 70% of the figure. */
export const STAND_LEVELS: StandLevel[] = [
  { name: 'Grass bank', cap: 200, cost: 0, weeks: 0, run: 5, rep: 0, fan: 0 },
  { name: 'Open terrace', cap: 700, cost: 38_000, weeks: 6, run: 25, rep: 0.3, fan: 1 },
  { name: 'Covered terrace', cap: 1_500, cost: 190_000, weeks: 10, run: 70, rep: 0.6, fan: 3 },
  { name: 'Covered seating', cap: 3_200, cost: 1_350_000, weeks: 18, run: 260, rep: 1, fan: 3 },
  { name: 'Large seated stand', cap: 6_500, cost: 6_800_000, weeks: 28, run: 1_100, rep: 1.6, fan: 4 },
  { name: 'Two-tier stand', cap: 12_500, cost: 24_000_000, weeks: 44, run: 3_600, rep: 2.4, fan: 5 },
  { name: 'Three-tier grandstand', cap: 21_000, cost: 72_000_000, weeks: 64, run: 9_000, rep: 3.5, fan: 6 },
];
export const END_FACTOR = 0.7;
export const STAND_NAMES = { main: 'Main stand', opp: 'Opposite stand', home: 'Home end', away: 'Away end' } as const;

export interface ModDef { name: string; max: number; cost: number[]; weeks: number[]; run: number[]; desc: string; effect: (l: number) => string; icon: string; group: 'ground' | 'matchday' | 'football' }
const L = (...x: number[]) => x;
export const MODS: Record<string, ModDef> = {
  corners: { name: 'Corner infills', max: 2, cost: L(3_500_000, 26_000_000), weeks: L(20, 40), run: L(500, 3_000), group: 'ground', icon: 'corners', desc: 'Close the corners into a full bowl. Needs all four stands at large seated level.', effect: (l) => `+${l * 8}% capacity, louder atmosphere` },
  lights: { name: 'Floodlights', max: 4, cost: L(22_000, 90_000, 600_000, 3_500_000), weeks: L(3, 5, 6, 10), run: L(25, 60, 260, 1_200), group: 'ground', icon: 'lights', desc: 'Better lights attract broadcasters and bigger midweek crowds.', effect: (l) => `+${l * 3}% TV income, +${l * 4}% midweek gate` },
  pitch: { name: 'Pitch', max: 5, cost: L(15_000, 70_000, 320_000, 1_200_000, 3_200_000), weeks: L(4, 6, 8, 10, 12), run: L(40, 110, 420, 1_400, 4_200), group: 'ground', icon: 'pitch', desc: 'Drainage, undersoil heating and hybrid turf.', effect: (l) => `${l * 5}% fewer injuries, better football` },
  dressing: { name: 'Dressing rooms', max: 4, cost: L(12_000, 80_000, 450_000, 2_400_000), weeks: L(3, 5, 8, 12), run: L(10, 40, 180, 800), group: 'football', icon: 'dressing', desc: 'Players notice. So do signings.', effect: (l) => `+${l} home performance, +${l * 2} appeal to signings` },
  press: { name: 'Press & media centre', max: 4, cost: L(14_000, 110_000, 700_000, 4_200_000), weeks: L(3, 6, 9, 14), run: L(15, 70, 320, 1_500), group: 'matchday', icon: 'press', desc: 'Media exposure that sponsors pay for.', effect: (l) => `+${l * 4}% sponsorship value` },
  parking: { name: 'Car parking', max: 4, cost: L(18_000, 95_000, 600_000, 3_000_000), weeks: L(3, 5, 8, 10), run: L(10, 45, 200, 700), group: 'matchday', icon: 'parking', desc: 'Easier access and a little extra matchday money.', effect: (l) => `+${l * 2}% attendance, parking income` },
  shop: { name: 'Club shop', max: 5, cost: L(12_000, 60_000, 380_000, 2_100_000, 9_000_000), weeks: L(3, 5, 8, 14, 20), run: L(60, 180, 700, 3_000, 9_000), group: 'matchday', icon: 'shop', desc: 'From a portacabin to a flagship store.', effect: (l) => `+${l * 18}% merchandise sales` },
  bars: { name: 'Bars & concourses', max: 5, cost: L(16_000, 85_000, 520_000, 3_000_000, 12_000_000), weeks: L(3, 6, 10, 14, 22), run: L(50, 160, 650, 2_600, 7_500), group: 'matchday', icon: 'bars', desc: 'Food, drink and a reason to arrive early.', effect: (l) => `+${l * 16}% spend per supporter` },
  hosp: { name: 'Hospitality lounges', max: 5, cost: L(40_000, 260_000, 1_800_000, 8_500_000, 30_000_000), weeks: L(5, 10, 16, 24, 36), run: L(90, 380, 1_900, 8_000, 24_000), group: 'matchday', icon: 'hosp', desc: 'Corporate guests worth many times a normal ticket.', effect: (l) => `${[0, 30, 110, 380, 1200, 3500][l]} hospitality places` },
  boxes: { name: 'Executive boxes', max: 3, cost: L(1_400_000, 7_500_000, 28_000_000), weeks: L(14, 22, 32), run: L(900, 4_200, 14_000), group: 'matchday', icon: 'boxes', desc: 'Needs a main stand of large seated level or above.', effect: (l) => `${[0, 12, 36, 90][l]} boxes on annual contracts` },
  training: { name: 'Training ground', max: 6, cost: L(30_000, 150_000, 900_000, 4_500_000, 16_000_000, 48_000_000), weeks: L(5, 8, 14, 24, 36, 52), run: L(60, 240, 1_100, 5_000, 16_000, 42_000), group: 'football', icon: 'training', desc: 'Drives first-team development.', effect: (l) => `+${l * 9}% player development` },
  medical: { name: 'Medical centre', max: 5, cost: L(18_000, 95_000, 620_000, 3_600_000, 13_000_000), weeks: L(4, 6, 10, 16, 24), run: L(40, 170, 800, 3_400, 9_500), group: 'football', icon: 'medical', desc: 'Prevents injuries and shortens lay-offs.', effect: (l) => `${l * 7}% fewer injuries, ${l * 8}% faster recovery` },
  academy: { name: 'Youth academy', max: 6, cost: L(35_000, 190_000, 1_200_000, 6_000_000, 20_000_000, 55_000_000), weeks: L(6, 10, 18, 28, 40, 56), run: L(80, 380, 1_900, 8_500, 24_000, 60_000), group: 'football', icon: 'academy', desc: 'Better intake and faster youth development.', effect: (l) => `+${l * 3} potential on each intake` },
};
/** cost multiplier by tier for ordinary ground repairs */
export const RELOC_SIZES = [
  { cap: 8_000, per: 2_600, weeks: 48, name: 'Community stadium' },
  { cap: 18_000, per: 3_300, weeks: 62, name: 'Modern league ground' },
  { cap: 32_000, per: 4_300, weeks: 80, name: 'Premier arena' },
  { cap: 52_000, per: 6_000, weeks: 104, name: 'International stadium' },
  { cap: 75_000, per: 8_000, weeks: 130, name: 'National landmark' },
];

// ---------- commercial ----------
export const SLOTS: Record<string, { name: string; weight: number; minTier: number; minRep: number; desc: string }> = {
  shirt: { name: 'Front of shirt', weight: 0.4, minTier: 9, minRep: 0, desc: 'Your most valuable space.' },
  sleeve: { name: 'Sleeve', weight: 0.08, minTier: 4, minRep: 20, desc: 'Unlocks from the National League.' },
  training: { name: 'Training kit', weight: 0.07, minTier: 9, minRep: 0, desc: 'Seen in every photo from the training ground.' },
  naming: { name: 'Stadium naming rights', weight: 0.18, minTier: 9, minRep: 12, desc: 'Big money. Supporters dislike it.' },
  supplier: { name: 'Kit supplier', weight: 0.13, minTier: 9, minRep: 0, desc: 'Pays a fee and lifts replica shirt sales.' },
  local1: { name: 'Local partner', weight: 0.05, minTier: 9, minRep: 0, desc: 'Perimeter boards and programme adverts.' },
  local2: { name: 'Second local partner', weight: 0.04, minTier: 9, minRep: 0, desc: 'Community-minded local business.' },
  intl1: { name: 'International partner', weight: 0.12, minTier: 2, minRep: 45, desc: 'Needs League One status and a reputation abroad.' },
  intl2: { name: 'Global partner', weight: 0.14, minTier: 1, minRep: 62, desc: 'Needs Championship status and a strong brand.' },
};
export const SECTORS: Record<string, { mood: number; rep: number; pay: number; brands: string[] }> = {
  Construction: { mood: 0, rep: 0, pay: 1, brands: ['Hallgate Build', 'Tarn & Sons', 'Brickworks UK', 'Northstone'] },
  Betting: { mood: -5, rep: -1, pay: 1.35, brands: ['Velocity Bet', 'OddsHouse', 'LuckyLane', 'Punt365'] },
  Banking: { mood: 0, rep: 1, pay: 1.08, brands: ['Meridian Bank', 'Castle Mutual', 'Fjord Finance'] },
  Motoring: { mood: 1, rep: 0, pay: 1, brands: ['Kestrel Cars', 'Autohaus Direct', 'Apex Tyres', 'Vanline'] },
  Food: { mood: 2, rep: 0, pay: 0.92, brands: ['Hobson’s Pies', 'Copper Kettle', 'Fieldfare Foods', 'Mill Lane Bakery'] },
  Energy: { mood: 0, rep: 0, pay: 1.05, brands: ['Brightwave Energy', 'Solace Power', 'Tidal North'] },
  Technology: { mood: 1, rep: 1, pay: 1.1, brands: ['Lumen Systems', 'Quanta Cloud', 'Pixelforge', 'Orbit Mobile'] },
  Crypto: { mood: -4, rep: -2, pay: 1.45, brands: ['CoinHarbour', 'BlockNest', 'Tokenly'] },
  Community: { mood: 5, rep: 1, pay: 0.72, brands: ['Hearth Housing', 'Shoreline Credit Union', 'Kindred Care'] },
  Travel: { mood: 1, rep: 1, pay: 1.06, brands: ['AeroGulf', 'Skylark Holidays', 'Harbour Ferries'] },
  Sportswear: { mood: 1, rep: 1, pay: 1, brands: ['Strider', 'Volt Athletic', 'Corinth', 'Halden Sport', 'Apexa'] },
};

export const MERCH: Record<string, { name: string; cost: number; ref: number; rate: number; desc: string }> = {
  shirts: { name: 'Replica shirts', cost: 19, ref: 50, rate: 0.0085, desc: 'The big seller. Peaks when a new kit launches.' },
  training: { name: 'Training wear', cost: 13, ref: 34, rate: 0.004, desc: 'Steady sales to regulars.' },
  scarves: { name: 'Scarves', cost: 4, ref: 14, rate: 0.0085, desc: 'Winter sales and cup runs.' },
  hats: { name: 'Hats', cost: 4, ref: 13, rate: 0.0055, desc: 'Cold evenings, warm margins.' },
  souvenirs: { name: 'Souvenirs', cost: 3, ref: 9, rate: 0.009, desc: 'Mugs, badges, key rings.' },
  matchday: { name: 'Matchday items', cost: 1.6, ref: 4, rate: 0.03, desc: 'Programmes and flags. Only sells on home matchdays.' },
};

export const COMM: Record<string, { name: string; desc: string; effect: (l: number) => string; base: number; run: number; minRep: number[] }> = {
  retail: { name: 'Retail operations', desc: 'Online store, stock control and high-street units.', effect: (l) => `+${l * 14}% merchandise sales`, base: 0.05, run: 0.012, minRep: [0, 10, 25, 42, 60] },
  hospitality: { name: 'Hospitality & events', desc: 'Sell the lounges on non-matchdays: conferences, weddings, concerts.', effect: (l) => `Event income all year, +${l * 8}% hospitality price`, base: 0.06, run: 0.012, minRep: [0, 12, 28, 44, 62] },
  international: { name: 'International fanbase', desc: 'Tours, foreign-language media and overseas academies.', effect: (l) => `+${l * 6}% sponsorship, overseas shirt sales`, base: 0.12, run: 0.022, minRep: [25, 38, 50, 62, 74] },
  partnerships: { name: 'Partnerships team', desc: 'A proper sales team to find and service sponsors.', effect: (l) => `+${l * 5}% on every sponsor offer`, base: 0.05, run: 0.014, minRep: [0, 14, 28, 44, 60] },
  digital: { name: 'Digital membership', desc: 'Streaming, member content and an app.', effect: (l) => `Subscription income from ${l * 3}% of supporters`, base: 0.05, run: 0.01, minRep: [0, 14, 26, 40, 58] },
  branding: { name: 'Club branding', desc: 'Design, photography and storytelling that make the club look bigger.', effect: (l) => `Supporter base grows ${l * 8}% faster`, base: 0.04, run: 0.009, minRep: [0, 10, 24, 40, 58] },
};

export const STAFF_ROLES: Record<string, { name: string; wage: number; attrs: [string, string, string]; does: string }> = {
  assistant: { name: 'Assistant manager', wage: 0.35, attrs: ['Tactics', 'Man management', 'Coaching'], does: 'Adds to match preparation and squad morale.' },
  coach: { name: 'First-team coach', wage: 0.25, attrs: ['Coaching', 'Fitness', 'Discipline'], does: 'Speeds up player development.' },
  scout: { name: 'Chief scout', wage: 0.22, attrs: ['Judging ability', 'Judging potential', 'Network'], does: 'Recommends signings, writes more accurate reports and scouts faster.' },
  physio: { name: 'Head physio', wage: 0.18, attrs: ['Treatment', 'Prevention', 'Fitness'], does: 'Fewer injuries and quicker recoveries.' },
  dof: { name: 'Director of football', wage: 0.4, attrs: ['Negotiation', 'Squad planning', 'Contacts'], does: 'Better transfer terms and squad advice.' },
  commercial: { name: 'Commercial director', wage: 0.3, attrs: ['Sales', 'Brand', 'Negotiation'], does: 'Raises sponsor and merchandise income.' },
  finance: { name: 'Finance director', wage: 0.3, attrs: ['Control', 'Lending', 'Compliance'], does: 'Cuts running costs and loan rates.' },
  academy: { name: 'Head of academy', wage: 0.22, attrs: ['Youth coaching', 'Recruitment', 'Mentoring'], does: 'Better intakes and faster youth progress.' },
  operations: { name: 'Stadium operations manager', wage: 0.18, attrs: ['Projects', 'Safety', 'Matchday'], does: 'Cheaper maintenance and quicker building work.' },
};

export const PROGRAMMES: Record<string, { name: string; cost: number; desc: string; happy: number; fam: number; comm: number }> = {
  schools: { name: 'Schools coaching', cost: 0.06, desc: 'Coaches in local primary schools. Builds future supporters and helps the academy find players.', happy: 0.5, fam: 2, comm: 3 },
  foodbank: { name: 'Matchday food bank', cost: 0.03, desc: 'Collections at every home game.', happy: 0.6, fam: 1, comm: 3 },
  disability: { name: 'Disability football', cost: 0.04, desc: 'Teams and accessible matchdays.', happy: 0.5, fam: 1.4, comm: 3 },
  kidsfree: { name: 'Kids for a quid', cost: 0.05, desc: 'Cheap under-12 tickets with a paying adult. Lowers ticket income by 4%, grows the fanbase.', happy: 1, fam: 4, comm: 2 },
  veterans: { name: 'Walking football & veterans', cost: 0.03, desc: 'Weekly sessions for older supporters.', happy: 0.5, fam: 0.6, comm: 2 },
  safestand: { name: 'Singing section', cost: 0.04, desc: 'Drums, flags and displays. Lifts the atmosphere at home.', happy: 1.4, fam: -0.6, comm: 1 },
};

export const IDENTITIES: Record<string, { name: string; desc: string }> = {
  youth: { name: 'Youth first', desc: 'Supporters want academy players. Playing under-21s lifts happiness; big fees for over-29s hurt it.' },
  spender: { name: 'Big ambitions', desc: 'Supporters expect signings. Spending lifts happiness; sitting on cash hurts it.' },
  underdog: { name: 'Underdog spirit', desc: 'Wins over higher-placed sides mean more, and defeats hurt less.' },
  community: { name: 'Heart of the town', desc: 'Fair prices and community work count double. High prices hurt more.' },
};
export const PLANS: Record<string, { name: string; desc: string; target: string }> = {
  consolidate: { name: 'Stable foundations', desc: 'Break even and stay up. The board forgives mid-table finishes but not losses.', target: 'Finish above the relegation places and avoid a loss' },
  promote: { name: 'Push for promotion', desc: 'The board accepts losses if the club is in the top seven.', target: 'Finish in the top seven' },
  develop: { name: 'Develop and sell', desc: 'Invest in the academy and make money from player sales.', target: 'Give academy players 40 appearances' },
  expand: { name: 'Build the business', desc: 'Grow commercial income and the ground.', target: 'Increase non-ticket income by 10%' },
};

export const STYLE_INFO: Record<StyleKey, { name: string; desc: string; perks: string[] }> = {
  community: { name: 'Community owner', desc: 'Supporters come first.', perks: ['+5% attendance', 'Supporters forgive bad runs faster', '+8% attendance and grants for community work'] },
  prudent: { name: 'Prudent owner', desc: 'Never spend what you do not have.', perks: ['−0.75% loan interest', '−6% running costs', 'Board confidence recovers twice as fast'] },
  investor: { name: 'Ambitious investor', desc: 'Money buys time, and time buys trophies.', perks: ['Players ask for 5% less to join you', '+6% sponsorship', 'Can attract players from a level higher'] },
  youth: { name: 'Youth specialist', desc: 'Grow your own.', perks: ['+2 potential on each intake', '+15% youth development', '+10% on academy player sales'] },
  empire: { name: 'Empire builder', desc: 'One club is only the start.', perks: ['−8% on acquisitions', 'Partnerships cost half as much', '+25% network benefits'] },
};
export const STYLE_STEPS = [20, 45, 75];

export const COUNTRIES: Record<string, { leagues: string[]; scale: number; names: string[]; real: string[]; fans: number }> = {
  Spain: { leagues: ['Primera', 'Segunda', 'Tercera'], scale: 0.7, fans: 1, names: ['Real Almaraz', 'CD Montoro', 'Atlético Lucena', 'UD Cardeña', 'Sporting Ribera'], real: ['Málaga', 'Zaragoza', 'Cádiz', 'Tenerife', 'Albacete'] },
  Italy: { leagues: ['Prima Divisione', 'Seconda Divisione', 'Terza Divisione'], scale: 0.65, fans: 1, names: ['US Valmarina', 'Calcio Pontelungo', 'AC Rivarossa', 'Virtus Sant’Elmo'], real: ['Palermo', 'Bari', 'Sampdoria', 'Venezia'] },
  Germany: { leagues: ['Oberhaus', 'Zweite', 'Dritte'], scale: 0.7, fans: 1.3, names: ['SV Falkenau', 'Eintracht Rheinfeld', 'VfB Lindental', 'TSV Greifen'], real: ['Hannover', 'Nürnberg', 'Bochum', 'Kaiserslautern'] },
  France: { leagues: ['Division Une', 'Division Deux', 'National'], scale: 0.5, fans: 0.8, names: ['Olympique Vernay', 'Stade Corbières', 'AS Montclair', 'FC Rochebrune'], real: ['Saint-Étienne', 'Caen', 'Guingamp', 'Metz'] },
  Portugal: { leagues: ['Primeira', 'Segunda'], scale: 0.28, fans: 0.7, names: ['CF Montemor', 'Académico Ovar', 'SC Tavira'], real: ['Boavista', 'Marítimo', 'Estoril'] },
  Netherlands: { leagues: ['Eerste Klasse', 'Tweede Klasse'], scale: 0.28, fans: 0.7, names: ['FC Zuiderpolder', 'SC Veenendijk', 'VV Oranjestad'], real: ['Breda', 'Groningen', 'Waalwijk'] },
  Belgium: { leagues: ['Pro Division', 'Challenger Division'], scale: 0.24, fans: 0.6, names: ['KV Oosthaven', 'RC Mosane', 'Union Brabant'], real: ['Mechelen', 'Charleroi', 'Leuven'] },
  Denmark: { leagues: ['Superliga', 'First Division'], scale: 0.15, fans: 0.4, names: ['FC Limfjord', 'BK Strandby', 'IF Kronborg'], real: ['Aalborg', 'Odense', 'Esbjerg'] },
  'United States': { leagues: ['Continental League'], scale: 0.55, fans: 0.9, names: ['Tacoma Sound FC', 'Savannah Tide SC', 'Boise Peaks FC'], real: ['San Diego', 'Charlotte', 'Tampa Bay'] },
  Japan: { leagues: ['Division One', 'Division Two'], scale: 0.25, fans: 0.6, names: ['Kisaragi FC', 'Setouchi Blaze', 'Hakuba Verde'], real: ['Nagoya', 'Kobe', 'Sapporo'] },
  Brazil: { leagues: ['Série Ouro', 'Série Prata'], scale: 0.25, fans: 1.2, names: ['EC Araguari', 'Atlético Paracatu', 'Ipiranga FC'], real: ['Santos', 'Recife', 'Curitiba'] },
  Australia: { leagues: ['National Division'], scale: 0.12, fans: 0.4, names: ['Fremantle Harbour', 'Newcastle Rovers SC', 'Geelong City SC'], real: ['Perth', 'Brisbane', 'Adelaide'] },
};
export const EURO_CLUBS = ['Real Castilla Norte', 'Atlético Bastida', 'FC Montjuïc Blau', 'Sevilla del Río', 'AC Lombarda', 'Inter Ticino', 'Torino Vecchia', 'Napoli Vesuvio', 'Roma Tiberina', 'Bayern Isar', 'Borussia Ruhr', 'RB Sachsen', 'Eintracht Taunus', 'Paris Rive Gauche', 'Olympique Phocéen', 'Lyon Confluence', 'Porto Douro', 'Benfica do Tejo', 'Lisboa Leões', 'Ajax Amstel', 'PSV Dommel', 'Feyenoord Maas', 'Brugge Zwin', 'Anderlecht Senne', 'Celtic Clyde', 'Rangers Govan', 'København Øresund', 'Red Bull Mozart', 'Dinamo Sava', 'Galata Bosporus', 'Fener Marmara', 'Shakhtar Kalmius', 'Olympiakos Attica', 'Basel Rhein', 'Slavia Vltava', 'Bodø Aurora', 'Malmö Sund', 'Crvena Dunav', 'Ferencvár Buda', 'Sparta Letná', 'Villarreal Sur', 'Bilbao Nervión', 'Atalanta Orobica', 'Lazio Aquila', 'Leverkusen Werk', 'Monaco Riviera', 'Lille Flandres', 'Braga Minho', 'AZ Noord', 'Gent Leie', 'Betis Guadalquivir', 'Fiorentina Arno', 'Stuttgart Neckar', 'Rennes Vilaine', 'Twente Regge', 'Genk Limburg', 'Rosenborg Nidaros', 'Young Boys Aare', 'Legia Wisła'];

export const ACHIEVEMENTS: { id: string; name: string; desc: string; pts: number }[] = [
  { id: 'firstwin', name: 'Off the mark', desc: 'Win your first competitive match', pts: 5 },
  { id: 'promo1', name: 'Going up', desc: 'Win promotion', pts: 25 },
  { id: 'promo3', name: 'Serial climber', desc: 'Win three promotions with one owner', pts: 60 },
  { id: 'efl', name: 'League club', desc: 'Take a club into the Football League', pts: 50 },
  { id: 'pl', name: 'The promised land', desc: 'Reach the Premier League', pts: 120 },
  { id: 'title', name: 'Champions', desc: 'Win any league title', pts: 30 },
  { id: 'pltitle', name: 'Champions of England', desc: 'Win the Premier League', pts: 250 },
  { id: 'cup', name: 'Silverware', desc: 'Win a cup', pts: 40 },
  { id: 'facup', name: 'Wembley heroes', desc: 'Win the FA Cup', pts: 150 },
  { id: 'euro', name: 'Kings of Europe', desc: 'Win a European trophy', pts: 300 },
  { id: 'giant', name: 'Giant killers', desc: 'Knock out a club two or more levels above you', pts: 25 },
  { id: 'profit', name: 'In the black', desc: 'Finish a season in profit', pts: 15 },
  { id: 'debtfree', name: 'Debt free', desc: 'Clear all debts after borrowing', pts: 15 },
  { id: 'cash10', name: 'War chest', desc: 'Hold £10m in the bank', pts: 40 },
  { id: 'cash100', name: 'Nine figures', desc: 'Hold £100m in the bank', pts: 120 },
  { id: 'cap5', name: 'Proper ground', desc: 'Reach a capacity of 5,000', pts: 20 },
  { id: 'cap20', name: 'Big stage', desc: 'Reach a capacity of 20,000', pts: 60 },
  { id: 'cap50', name: 'Cathedral of football', desc: 'Reach a capacity of 50,000', pts: 150 },
  { id: 'sellout', name: 'House full', desc: 'Sell out a home league match', pts: 10 },
  { id: 'move', name: 'New home', desc: 'Move to a new stadium', pts: 60 },
  { id: 'youth1', name: 'One of our own', desc: 'An academy graduate makes 50 appearances', pts: 25 },
  { id: 'youthsale', name: 'Talent factory', desc: 'Sell an academy graduate for £1m or more', pts: 40 },
  { id: 'legend', name: 'Immortalised', desc: 'Produce a club legend', pts: 40 },
  { id: 'spons', name: 'Fully booked', desc: 'Fill five sponsorship slots at once', pts: 20 },
  { id: 'comm1m', name: 'Commercial engine', desc: 'Earn £1m from sponsorship and retail in a season', pts: 40 },
  { id: 'fans90', name: 'Man of the people', desc: 'Reach 90 supporter happiness', pts: 25 },
  { id: 'empire1', name: 'Second club', desc: 'Buy a stake in another club', pts: 40 },
  { id: 'empire4', name: 'Football empire', desc: 'Hold stakes in four clubs in three countries', pts: 140 },
  { id: 'emptitle', name: 'Glory abroad', desc: 'A club in your network wins its league', pts: 60 },
  { id: 'ten', name: 'Part of the furniture', desc: 'Complete ten seasons', pts: 60 },
  { id: 'unbeaten', name: 'Fortress mentality', desc: 'Go 15 league matches unbeaten', pts: 40 },
  { id: 'survive', name: 'Back from the brink', desc: 'Bring a club out of administration', pts: 40 },
];

export const SCENARIOS: Record<string, { name: string; tag: string; desc: string; div: number; cash: number; debt: number; cap: number; ability: number; fans: number; wealth: number; rep: number; diff: string }> = {
  grassroots: { name: 'Grassroots', tag: 'Level 7', desc: 'A railed-off pitch, a tea hut and a few hundred loyal people. The longest climb.', div: 7, cash: 45_000, debt: 0, cap: 900, ability: 0.5, fans: 900, wealth: 150_000, rep: 8, diff: 'Hard' },
  nonleague: { name: 'Non-league hopefuls', tag: 'Level 6', desc: 'An established non-league club two promotions from the Football League.', div: 5, cash: 120_000, debt: 0, cap: 2_800, ability: 1, fans: 2_600, wealth: 300_000, rep: 16, diff: 'Balanced' },
  phoenix: { name: 'Phoenix club', tag: 'Level 7', desc: 'The old club went bust. Supporters rebuilt it. Huge following, no money.', div: 8, cash: 20_000, debt: 0, cap: 2_200, ability: 0.5, fans: 4_200, wealth: 60_000, rep: 17, diff: 'Balanced' },
  fallen: { name: 'Fallen giant', tag: 'Level 4', desc: 'A famous name with a big, crumbling ground and heavy debts. Results are expected now.', div: 3, cash: 700_000, debt: 6_500_000, cap: 17_500, ability: -1, fans: 15_000, wealth: 2_000_000, rep: 44, diff: 'Very hard' },
  investor: { name: 'Ambitious takeover', tag: 'Level 5', desc: 'You arrive in the National League with money to spend and a board that knows it.', div: 4, cash: 1_500_000, debt: 0, cap: 4_600, ability: 2, fans: 5_200, wealth: 8_000_000, rep: 25, diff: 'Easier' },
  league: { name: 'Football League club', tag: 'Levels 1 to 4', desc: 'A professional club. Start your own in League Two, or take over a real one anywhere up to the Premier League.', div: 3, cash: 600_000, debt: 0, cap: 7_500, ability: 0, fans: 9_500, wealth: 5_000_000, rep: 36, diff: 'Your choice' },
};
