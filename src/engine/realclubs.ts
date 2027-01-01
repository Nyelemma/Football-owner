import type { BadgeSpec, KitSpec } from './types';

/**
 * Real clubs, by the names people use for them, in their real colours. Line-ups are the 2026/27 season.
 * Badges are our own neutral shapes, never real crests, and all players are invented.
 * One line per club: name | scoreboard name | N or S | stature | usual crowd | ground holds | founded | shirt
 * Stature is the size of the club in the long run (0 to 98): it is what giants fall back on after a bad year.
 * Shirt is a pattern letter and colours: p plain, s stripes, h hoops, v halves, q quarters, l other sleeves, d sash, b band, y yoke, n pinstripes.
 */
const PL = `Arsenal|ARS|S|95|60200|60704|1886|l:RWW
Liverpool|LIV|N|95|60300|61276|1892|p:RRW
Man City|MCI|N|95|53000|61038|1880|p:SWN
Man United|MUN|N|92|73800|74158|1878|p:RWK
Chelsea|CHE|S|91|39700|40044|1905|p:BBW
Newcastle|NEW|N|86|52100|52729|1892|s:KWK
Tottenham|TOT|S|86|61000|62850|1882|p:WNN
Aston Villa|AVL|N|84|42000|42900|1874|l:CSS
Everton|EVE|N|79|51500|52769|1878|p:BWW
Brighton|BHA|S|77|31500|32176|1901|s:BWB
Nottm Forest|NFO|N|77|30000|31212|1865|p:RWW
Crystal Palace|CRY|S|76|25000|25194|1905|s:BRR
Leeds|LEE|N|76|36700|37633|1919|p:WWB
Sunderland|SUN|N|76|46500|48095|1879|s:RWK
Fulham|FUL|S|75|27000|28107|1879|p:WKK
Brentford|BRE|S|75|17100|17250|1889|s:RWK
Bournemouth|BOU|S|74|11200|12357|1899|s:RKK
Ipswich|IPS|S|69|29000|30056|1878|p:BWW
Coventry|COV|N|68|29500|32609|1883|p:SSW
Hull|HUL|N|67|23000|24983|1904|s:AKK`;
const CH = `West Ham|WHU|S|75|60000|62500|1895|l:CSS
Wolves|WOL|N|72|29500|31750|1877|p:AKK
Southampton|SOU|S|70|29500|32384|1885|s:RWK
Burnley|BUR|N|69|19800|21990|1882|l:CSS
Sheff United|SHU|N|68|28500|32050|1889|s:RWK
West Brom|WBA|N|65|24500|26850|1878|s:NWN
Norwich|NOR|S|65|26500|27359|1902|p:YGG
Middlesbrough|MID|N|65|26500|34742|1876|b:RWR
Birmingham|BIR|N|64|27500|29409|1875|p:BWW
Watford|WAT|S|62|19500|22200|1881|s:YKR
Derby|DER|N|61|29500|33597|1884|p:WKK
Stoke|STK|N|61|24500|30089|1863|s:RWR
Swansea|SWA|S|59|16500|21088|1912|p:WWK
Blackburn|BLB|N|59|15000|31367|1875|v:BWR
QPR|QPR|S|59|16500|18439|1882|h:BWB
Cardiff|CAR|S|59|20500|33280|1899|p:BWW
Wrexham|WRE|N|59|10771|10771|1864|p:RWW
Bristol City|BRC|S|58|21500|26462|1894|p:RWW
Portsmouth|POR|S|57|20300|20867|1898|p:BWR
Millwall|MIL|S|57|17000|20146|1885|p:NWW
Preston|PNE|N|56|16800|23408|1880|p:WNN
Charlton|CHA|S|55|20500|27111|1905|p:RWW
Bolton|BOL|N|54|21500|28723|1874|p:WNN
Lincoln|LIN|N|47|9500|11400|1884|s:RWK`;
const L1 = `Leicester|LEI|N|71|28500|32259|1884|p:BWW
Sheff Wed|SHW|N|58|23500|39732|1867|s:BWK
Reading|REA|S|52|13500|24161|1871|h:BWB
Luton|LUT|S|54|11500|12056|1885|p:OWN
Huddersfield|HUD|N|51|18500|24121|1908|s:BWB
Oxford United|OXF|S|50|11200|12500|1893|p:YNN
Barnsley|BAR|N|48|11500|23287|1887|p:RWW
Plymouth|PLY|S|49|15500|17900|1886|p:GWW
Wigan|WIG|N|47|10000|25138|1932|s:BWB
Bradford|BRD|N|46|18500|24840|1903|s:CAA
Blackpool|BLP|N|46|9500|16500|1887|p:OWW
Peterborough|PET|S|45|8500|13512|1934|p:BWW
Stockport|STO|N|45|9700|10852|1883|p:BWW
Wycombe|WYC|S|44|5500|10446|1887|q:SNN
Notts County|NCO|N|44|11500|19841|1862|s:KWW
Doncaster|DON|N|42|8500|15231|1879|h:RWR
MK Dons|MKD|S|42|7000|30500|2004|p:WRR
Leyton Orient|LEY|S|44|8300|9271|1881|p:RRW
Cambridge|CAM|S|41|6500|7937|1912|s:AKK
Mansfield|MAN|N|41|8000|10022|1897|p:ABB
Stevenage|STE|S|41|4500|7318|1976|p:WRR
Burton|BRT|N|39|3700|6912|1950|s:YKK
Wimbledon|WIM|S|40|8000|9215|2002|p:BBY
Bromley|BRO|S|35|4200|6100|1892|p:WKK`;
const L2 = `Rotherham|ROT|N|44|9000|12021|1925|l:RWW
Northampton|NOR|S|40|7000|8203|1897|p:CWW
Port Vale|PVA|N|40|7000|16800|1876|p:WKA
Shrewsbury|SHR|N|39|6000|9875|1886|s:BAA
Exeter|EXE|S|40|7000|8219|1901|s:RWK
Bristol Rovers|BRR|S|41|8000|12500|1883|q:BWW
Swindon|SWI|S|39|8500|14753|1879|p:RWW
Gillingham|GIL|S|38|6500|11582|1893|p:BWK
Oldham|OLD|N|38|7500|13186|1895|p:BWW
Chesterfield|CHF|N|38|8500|10292|1866|p:BWW
Walsall|WAL|N|37|6500|11300|1888|p:RWG
Tranmere|TRA|N|36|6500|16587|1884|p:WBB
Crewe|CRE|N|36|4700|10153|1877|p:RWW
Colchester|COL|S|36|5000|10105|1937|s:BWB
Grimsby|GRI|N|37|6700|9546|1878|s:KWR
Cheltenham|CHT|S|35|4300|7066|1887|p:RKW
Crawley|CRA|S|34|4000|6134|1896|p:RRW
Fleetwood|FLE|N|34|3300|5327|1908|l:RWW
Newport|NEW|S|33|4400|7850|1912|p:AKK
Salford|SAL|N|35|3300|5108|1940|p:RWW
Rochdale|ROC|N|34|3800|10249|1907|p:BKK
York|YOR|N|34|6700|8500|1922|p:RBB
Accrington|ACC|N|32|2800|5450|1968|p:RWW
Barnet|BNT|S|32|2800|6500|1888|p:AKK`;
const NL = `Carlisle|CLI|N|38|7000|17949|1904|p:BWR
Southend|SOU|S|34|7000|12392|1906|p:NWW
Forest Green|FGR|S|31|2700|5147|1889|h:GKK
Barrow|BRW|N|31|3400|6500|1901|p:BWW
Harrogate|HAR|N|30|2800|5000|1914|s:YKK
Hartlepool|HPL|N|29|3700|7856|1908|s:BWB
Yeovil|YEO|S|28|3200|9566|1895|p:GWW
Scunthorpe|SCU|N|30|4700|9088|1899|p:CSS
Halifax|HAL|N|26|1900|10400|1911|p:BWW
Boston|BOS|N|23|2300|5061|1933|s:AKK
Aldershot|ALD|S|25|2600|7100|1926|p:RBB
Woking|WOK|S|25|2400|6036|1889|v:RWK
Sutton|SUT|S|26|2300|5013|1898|p:ACC
Gateshead|GAT|N|25|1300|11800|1977|p:WKK
Altrincham|ALT|N|25|2500|7700|1891|s:RWK
Solihull|SOL|N|24|1500|5500|2007|p:YBB
Eastleigh|EAS|S|24|2300|5250|1946|p:BWW
Boreham Wood|BOR|S|24|1300|4500|1948|p:WKK
Kidderminster|KID|N|26|2500|6444|1886|v:RWR
Fylde|FYL|N|22|1400|6000|1988|p:WBB
Tamworth|TAM|N|20|1700|4565|1933|p:RKK
Wealdstone|WEA|S|21|1700|4085|1899|p:BWW
Worthing|WOR|S|20|1700|4000|1886|p:RRW
Hornchurch|HOR|S|18|1000|3500|1923|s:RWR`;
const NLN = `Hereford|HER|N|24|2700|5250|2015|p:WKK
Morecambe|MOR|N|25|2600|6476|1920|p:RWW
Chester|CHS|N|23|2200|5400|2010|s:BWB
Darlington|DAR|N|21|1700|3300|1883|h:KWK
Telford|TEL|N|20|1500|6300|2004|p:WKK
Kings Lynn|KLN|N|18|1100|8200|1879|p:BYY
South Shields|SSH|N|21|1700|4000|1888|p:CSS
Macclesfield|MAC|N|21|2300|5300|2020|p:BWW
Scarborough|SCA|N|19|1500|3251|2007|p:RWW
Southport|SPT|N|18|1000|6008|1881|p:YKK
Chorley|CHO|N|18|1200|4100|1883|s:KWK
Merthyr|MER|N|17|900|4000|2010|s:KWK
Spennymoor|SPE|N|17|900|4300|2005|s:KWK
Brackley|BRA|N|18|700|3500|1890|s:RWR
Oxford City|OXC|N|16|500|3500|1882|h:BWB
Buxton|BUX|N|17|700|5200|1877|p:BBW
Marine|MRN|N|16|900|3000|1894|p:WKK
Radcliffe|RAD|N|14|700|3500|1949|p:BWW
Worksop|WKS|N|14|900|3400|1861|s:AKK
Bedford|BED|N|14|700|3000|1989|p:BWW
Hednesford|HED|N|13|800|6039|1880|p:WKK
Hebburn|HEB|N|12|700|3000|1912|s:YBB
Harborough|HBO|N|11|500|2400|1976|s:YKK
Spalding|SPA|N|11|500|2700|1921|s:BWB`;
const NLS = `Torquay|TOR|S|25|2600|6500|1899|p:YBB
Dagenham|DAG|S|23|1700|6078|1992|v:RBW
Maidstone|MAI|S|22|2000|4200|1992|p:AKK
Ebbsfleet|EBB|S|21|1400|4800|1946|p:RWW
Dorking|DRK|S|19|1100|4250|1999|v:RWR
Maidenhead|MDH|S|20|1200|4000|1870|s:KWK
Braintree|BRI|S|18|800|4222|1898|p:OBB
Chelmsford|CLM|S|19|1300|3502|1938|p:CWW
Weston-super-Mare|WSM|S|17|900|3500|1887|p:WKK
Truro|TRU|S|19|1500|3600|1889|p:WRK
Dover|DOV|S|18|900|6500|1983|p:WKK
Farnborough|FAR|S|17|700|7000|1967|p:YBB
Hemel Hempstead|HEM|S|16|800|3152|1885|p:RRW
Tonbridge|TON|S|16|900|3000|1947|p:BWW
Slough|SLO|S|16|800|3000|1890|h:ANN
Salisbury|SLI|S|16|900|5000|2015|p:WKK
Hampton & Richmond|HRB|S|15|700|3500|1921|h:RBB
Chesham|CHM|S|15|800|5000|1917|p:CSS
Totton|TOT|S|14|800|3000|1886|p:BWW
Horsham|HSM|S|15|1100|3000|1881|s:AGG
Folkestone|FOL|S|14|900|4000|1936|s:AKK
Farnham|FNM|S|13|900|2200|1906|p:CSS
Billericay|BIL|S|13|700|3500|1880|p:BWW
Walton & Hersham|WAL|S|12|700|2097|1945|p:RWW`;
const NPL = `Bury|BUR|N|19|3300|12500|1885|p:WBB
Guiseley|GUI|N|13|650|4000|1909|p:WBB
Warrington Town|WAR|N|12|600|2500|1949|p:YBB
Curzon Ashton|CUR|N|13|450|4000|1963|p:BWW
Alfreton|ALF|N|13|500|3600|1959|p:RWW
Gainsborough|GAI|N|12|550|4304|1873|p:BWW
Lancaster|LAN|N|12|500|3500|1911|p:BWW
Workington|WKG|N|10|550|3101|1884|p:RWW
United of Manchester|UOM|N|14|1700|4400|2005|p:RWK
Ashton United|ASH|N|9|400|4500|1878|v:RWR
Hyde|HYD|N|10|500|4250|1885|p:RWW
Whitby|WHI|N|9|450|3500|1926|p:BBW
Ilkeston|ILK|N|10|650|3029|2017|p:RWW
Bamber Bridge|BAM|N|8|400|2642|1952|p:WKK
Leek|LEK|N|9|600|3600|1946|p:BWW
Stockton|STN|N|10|700|2200|1979|p:YBB
Warrington Rylands|WRY|N|8|350|1345|1906|p:BWW
Cleethorpes|CLE|N|7|350|1000|1998|p:BKK
Emley|EML|N|8|500|2000|1903|p:CSS
Quorn|QUO|N|6|300|1477|1924|p:RWW
Redcar|RED|N|6|350|1000|1993|s:RWK
Avro|AVR|N|5|250|1500|1937|p:RKK`;
const SPL = `Bath|BAT|S|15|1100|8840|1889|s:KWK
Havant & Waterlooville|HAV|S|14|700|5300|1998|p:WNN
Gloucester|GLO|S|14|800|4000|1883|s:YKK
Chippenham|CHP|S|12|550|3000|1873|p:BWW
Taunton|TAU|S|12|700|3000|1947|p:CSS
Basingstoke|BAS|S|11|600|2000|1896|s:BYY
Poole|POO|S|10|500|2500|1880|h:RWR
Gosport|GOS|S|10|550|4500|1944|p:YBB
Frome|FRO|S|8|450|3000|1904|p:RWW
Wimborne|WMB|S|9|450|3250|1878|s:KWK
Evesham|EVE|S|8|400|3000|1945|s:RWR
Uxbridge|UXB|S|7|250|3770|1871|p:RWW
Hanwell|HAN|S|7|350|3000|1920|s:KWK
Berkhamsted|BER|S|7|350|1950|2009|p:YKK
Chertsey|CTY|S|8|500|2500|1890|s:BWB
Bracknell|BKN|S|7|350|1950|1896|p:RWW
Plymouth Parkway|PPY|S|7|350|3500|1988|p:YBB
Yate|YAT|S|7|350|2000|1906|p:WNN
Sholing|SHO|S|6|250|2500|1884|s:RWK
Malvern|MAL|S|6|300|2500|1946|p:SCC
Chichester|CCH|S|7|450|2000|2000|p:WGG
Hanworth Villa|HWV|S|5|250|1800|1976|s:RWK`;
/** Local derbies. A club keeps the first rival it is given. */
const DERBIES = `Arsenal~Tottenham,Liverpool~Everton,Man City~Man United,Newcastle~Sunderland,Chelsea~Fulham,Crystal Palace~Brighton,Aston Villa~Birmingham,Leeds~Huddersfield,Nottm Forest~Derby,Brentford~QPR,Bournemouth~Southampton,Portsmouth~Southampton,Ipswich~Norwich,Coventry~Leicester,Hull~Grimsby,West Ham~Millwall,Wolves~West Brom,Sheff United~Sheff Wed,Burnley~Blackburn,Middlesbrough~Hartlepool,Watford~Luton,Stoke~Port Vale,Swansea~Cardiff,Wrexham~Chester,Bristol City~Bristol Rovers,Preston~Blackpool,Charlton~Gillingham,Bolton~Wigan,Lincoln~Scunthorpe,Reading~Oxford United,Barnsley~Rotherham,Plymouth~Exeter,Bradford~Harrogate,Peterborough~Cambridge,Stockport~Macclesfield,Wycombe~Aldershot,Notts County~Mansfield,Doncaster~York,MK Dons~Wimbledon,Leyton Orient~Dagenham,Stevenage~Barnet,Burton~Tamworth,Bromley~Sutton,Northampton~Kettering,Shrewsbury~Telford,Swindon~Cheltenham,Oldham~Rochdale,Chesterfield~Alfreton,Walsall~Hednesford,Tranmere~Southport,Crewe~Kidderminster,Colchester~Southend,Crawley~Horsham,Fleetwood~Morecambe,Newport~Merthyr,Salford~Bury,Accrington~Chorley,Carlisle~Barrow,Forest Green~Gloucester,Yeovil~Torquay,Halifax~Guiseley,Boston~Kings Lynn,Woking~Farnborough,Gateshead~South Shields,Altrincham~Curzon Ashton,Solihull~Evesham,Eastleigh~Totton,Boreham Wood~Hemel Hempstead,Fylde~Lancaster,Wealdstone~Uxbridge,Worthing~Chichester,Hornchurch~Billericay,Hereford~Malvern,Darlington~Spennymoor,Scarborough~Whitby,Brackley~Oxford City,Buxton~Leek,Marine~Warrington Town,Radcliffe~United of Manchester,Worksop~Gainsborough,Bedford~Harborough,Hebburn~Stockton,Maidstone~Tonbridge,Ebbsfleet~Dover,Dorking~Walton & Hersham,Maidenhead~Slough,Braintree~Chelmsford,Weston-super-Mare~Bath,Truro~Plymouth Parkway,Salisbury~Chippenham,Hampton & Richmond~Hanworth Villa,Chesham~Berkhamsted,Folkestone~Dover,Farnham~Basingstoke,Ashton United~Hyde,Warrington Rylands~Warrington Town,Ilkeston~Quorn,Bamber Bridge~Workington,Cleethorpes~Spalding,Emley~Avro,Havant & Waterlooville~Gosport,Taunton~Frome,Poole~Wimborne,Hanwell~Chertsey,Yate~Gloucester,Bracknell~Maidenhead,Sholing~Totton,Redcar~Stockton`;
/** Clubs with owners rich enough to change a league. */
const RICH = new Set(['Man City', 'Chelsea', 'Newcastle', 'Arsenal', 'Aston Villa', 'Birmingham', 'Nottm Forest']);

export interface RealClub { name: string; short: string; region: 'N' | 'S'; big: number; gate: number; cap: number; founded: number; kit: string; rich: boolean }
export const REAL: RealClub[][] = [PL, CH, L1, L2, NL, NLN, NLS, NPL, SPL].map((t) => t.split('\n').map((l) => { const [name, short, r, big, gate, cap, y, kit] = l.split('|'); return { name, short, region: r as 'N', big: +big, gate: +gate, cap: +cap, founded: +y, kit, rich: RICH.has(name) }; }));
export const REAL_DERBIES = DERBIES.split(',').map((x) => x.split('~') as [string, string]);

export const realClub = (name: string): RealClub | undefined => REAL.flat().find((r) => r.name === name);
/** The badge, kits and nickname a club wears when you take it over from the start. */
export const clubLook = (r: RealClub) => realLook(r.kit, r.name.length * 7 + r.founded);

/** Clubs abroad met in European competition: name | country | strength | shirt */
export const REAL_EURO = `Real Madrid|Spain|90|p:WWP;Barcelona|Spain|90|s:BCY;Atlético Madrid|Spain|85|s:RWB;Athletic Bilbao|Spain|81|s:RWK;Villarreal|Spain|80|p:YYB;Real Betis|Spain|79|s:GWG;Real Sociedad|Spain|78|s:BWB;Sevilla|Spain|77|p:WWR;Valencia|Spain|76|p:WKO;Inter Milan|Italy|87|s:BKK;AC Milan|Italy|84|s:RKK;Juventus|Italy|84|s:KWK;Napoli|Italy|85|p:SWW;Roma|Italy|82|p:CAA;Atalanta|Italy|81|s:BKK;Lazio|Italy|79|p:SWW;Bologna|Italy|79|s:RNN;Fiorentina|Italy|78|p:PWW;Bayern Munich|Germany|90|p:RRW;Dortmund|Germany|84|p:YKK;Leverkusen|Germany|84|p:RKK;Leipzig|Germany|81|p:WRR;Frankfurt|Germany|80|p:KWR;Stuttgart|Germany|80|b:WRR;Mönchengladbach|Germany|76|p:WKG;Paris|France|90|b:NRW;Marseille|France|81|p:WSS;Monaco|France|80|v:RWR;Lyon|France|79|p:WBR;Lille|France|79|p:RNN;Nice|France|77|s:RKK;Rennes|France|76|p:RKK;Porto|Portugal|81|s:BWB;Benfica|Portugal|82|p:RWW;Sporting Lisbon|Portugal|82|h:GWK;Braga|Portugal|77|l:RWW;Ajax|Netherlands|78|b:WRR;PSV Eindhoven|Netherlands|80|s:RWR;Feyenoord|Netherlands|79|v:RWK;Alkmaar|Netherlands|74|p:RWW;Twente|Netherlands|73|p:RRW;Club Brugge|Belgium|78|s:BKK;Anderlecht|Belgium|74|p:PWW;Genk|Belgium|74|p:BWW;Celtic|Scotland|76|h:GWW;Rangers|Scotland|75|p:BWR;Copenhagen|Denmark|75|p:WBB;Midtjylland|Denmark|73|p:KRR;Salzburg|Austria|75|p:WRR;Zagreb|Croatia|74|p:BBW;Galatasaray|Turkey|80|v:ARR;Fenerbahçe|Turkey|79|s:YNN;Beşiktaş|Turkey|75|s:KWK;Shakhtar Donetsk|Ukraine|75|s:OKK;Olympiacos|Greece|77|s:RWR;Basel|Switzerland|73|v:RBB;Slavia Prague|Czechia|75|v:RWW;Bodø/Glimt|Norway|76|p:YYK;Malmö|Sweden|72|p:SWW`.split(';').map((l) => { const [name, country, ab, kit] = l.split('|'); return { name, country, ab: +ab, kit }; });

const HEX: Record<string, string> = { R: '#d0121f', B: '#1548b0', N: '#16244a', S: '#7cb9e8', C: '#7a1f3d', W: '#ffffff', K: '#141414', Y: '#ffd91a', A: '#f5a11a', O: '#f26a1b', G: '#0b7a3e', P: '#5b2a86' };
const PAT: Record<string, string> = { p: 'plain', s: 'stripes', h: 'hoops', v: 'halves', q: 'quarters', l: 'sleeves', d: 'sash', b: 'band', y: 'yoke', n: 'pinstripes' };
const light = (c: string) => 'WYAS'.includes(c);
const NICK: Record<string, string> = { R: 'Reds', B: 'Blues', N: 'Blues', S: 'Sky Blues', C: 'Clarets', W: 'Whites', K: 'Black and Whites', Y: 'Yellows', A: 'Golds', O: 'Tangerines', G: 'Greens', P: 'Violets' };
/** Kits in the club's colours and a neutral badge that is not a copy of anyone's crest. */
export function realLook(kit: string, n: number): { badge: BadgeSpec; home: KitSpec; away: KitSpec; nick: string } {
  const [p, cs] = kit.split(':'), [a, b, c] = cs; const other = b !== a ? b : c; const aw = light(a) ? (a === 'W' ? (b === 'W' ? 'N' : b) : 'N') : 'W'; const trim = aw === a ? 'K' : a;
  const wide = 'svhq'.includes(p);
  return { nick: `The ${NICK[a]}`, home: { pattern: PAT[p], c1: HEX[a], c2: HEX[b], c3: HEX[c] }, away: { pattern: 'plain', c1: HEX[aw], c2: HEX[trim], c3: HEX[trim] }, badge: { shape: ['shield', 'round', 'heater', 'crest', 'hex', 'oval'][n % 6], pattern: wide ? ['split', 'stripes', 'chief'][n % 3] : ['chief', 'plain', 'chevron', 'sash'][n % 4], emblem: ['ball', 'star', 'ball', 'none'][(n >> 2) % 4], c1: HEX[a], c2: HEX[other], c3: light(a) ? HEX[light(other) ? 'N' : other] : '#ffffff' } };
}
