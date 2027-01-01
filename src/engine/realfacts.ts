/**
 * Grounds and money at the real clubs, for the start of 2026/27.
 * One line per club: name | ground | nickname | year the ground opened | owed to lenders | owed to the owners | cash in the bank
 * Money is in millions of pounds, from each club's latest published accounts (mostly 2024/25) as reported by theorangeledger.com and dragonfootball.co.uk.
 * Most published figures below the top two divisions are one net total, which is counted as owner lending unless lenders are named. "?" means no published figure was found.
 * Loans from the old owner are cleared when a club is sold, so only the money owed to lenders comes with it.
 */
const FACTS = `Arsenal|Emirates Stadium|The Gunners|2006|18.2|340.1|
Liverpool|Anfield|The Reds|1884|69|217.9|
Man City|Etihad Stadium|The Citizens|2003|0|102|
Man United|Old Trafford|The Red Devils|1910|637|0|
Chelsea|Stamford Bridge|The Blues|1877|0|0|
Newcastle|St James’ Park|The Magpies|1892|58.3|572.8|
Tottenham|Tottenham Hotspur Stadium|Spurs|2019|851.7|0|
Aston Villa|Villa Park|The Villans|1897|110.6|35.4|
Everton|Hill Dickinson Stadium|The Toffees|2025|468.5|0|
Brighton|American Express Stadium|The Seagulls|2011|0|406.5|
Nottm Forest|City Ground|The Reds|1898|86.8|136.2|
Crystal Palace|Selhurst Park|The Eagles|1924|95.4|27|
Leeds|Elland Road|The Whites|1897|0|22.5|
Sunderland|Stadium of Light|The Black Cats|1997|0|14|
Fulham|Craven Cottage|The Cottagers|1896|125|0|
Brentford|Brentford Community Stadium|The Bees|2020|71|60|
Bournemouth|Dean Court|The Cherries|1910|48.9|0|
Ipswich|Portman Road|The Tractor Boys|1884|0|14.6|
Coventry|Coventry Building Society Arena|The Sky Blues|2005|0|49|
Hull|MKM Stadium|The Tigers|2002|0|76|
West Ham|London Stadium|The Hammers|2012|20.8|0|0.42
Wolves|Molineux|Wolves|1889|101.4|247.5|33.4
Southampton|St Mary’s Stadium|The Saints|2001|94.7|11.8|9.3
Burnley|Turf Moor|The Clarets|1883|63|0|23.3
Sheff United|Bramall Lane|The Blades|1855|65|0|2.8
West Brom|The Hawthorns|The Baggies|1900|72|0|0.47
Norwich|Carrow Road|The Canaries|1935|21.5|43.5|1.7
Middlesbrough|Riverside Stadium|Boro|1995|0|16|0.16
Birmingham|St Andrew’s|The Blues|1906|0|371|14.2
Watford|Vicarage Road|The Hornets|1922|0|58|1.3
Derby|Pride Park|The Rams|1997|?|?|1.6
Stoke|bet365 Stadium|The Potters|1997|0|166|25.5
Swansea|Swansea.com Stadium|The Swans|2005|0|0|3
Blackburn|Ewood Park|Rovers|1882|12.8|138.8|0.26
QPR|Loftus Road|The Hoops|1904|0|0|0.07
Cardiff|Cardiff City Stadium|The Bluebirds|2009|0|288|1.4
Wrexham|Racecourse Ground|The Red Dragons|1864|0|0|
Bristol City|Ashton Gate|The Robins|1904|0|3.1|0.03
Portsmouth|Fratton Park|Pompey|1899|0|6|2
Millwall|The Den|The Lions|1993|0|8.9|0.79
Preston|Deepdale|The Lilywhites|1878|0|0|2.4
Charlton|The Valley|The Addicks|1919|0|49|0.46
Bolton|Toughsheet Community Stadium|The Trotters|1997|0|0|0.34
Lincoln|Sincil Bank|The Imps|1895|0|0|1.6
Leicester|King Power Stadium|The Foxes|2002|99.1|119|
Sheff Wed|Hillsborough|The Owls|1899|0|0|
Reading|Madejski Stadium|The Royals|1998|0|112.2|
Luton|Kenilworth Road|The Hatters|1905|0|0|
Huddersfield|Kirklees Stadium|The Terriers|1994|0|79|
Oxford United|Kassam Stadium|The U’s|2001|0|58|
Barnsley|Oakwell|The Tykes|1887|0|0|
Plymouth|Home Park|The Pilgrims|1901|0.05|0|
Wigan|Brick Community Stadium|The Latics|1999|0|19|
Bradford|Valley Parade|The Bantams|1886|0|0|
Blackpool|Bloomfield Road|The Seasiders|1899|0.15|0|
Peterborough|London Road|The Posh|1913|0|28|
Stockport|Edgeley Park|The Hatters|1901|0|0|
Wycombe|Adams Park|The Chairboys|1990|0|0|
Notts County|Meadow Lane|The Magpies|1910|0|0|
Doncaster|Eco-Power Stadium|Rovers|2007|0.07|0|
MK Dons|Stadium MK|The Dons|2007|0|13|
Leyton Orient|Brisbane Road|The O’s|1905|0|0|
Cambridge|Abbey Stadium|The U’s|1923|0|2.6|
Mansfield|Field Mill|The Stags|1861|0|0|
Stevenage|Broadhall Way|The Boro|1961|0.02|0|
Burton|Pirelli Stadium|The Brewers|2005|0|9.3|
Wimbledon|Plough Lane|The Dons|2020|0|15|
Bromley|Hayes Lane|The Ravens|1938|?|?|
Rotherham|New York Stadium|The Millers|2012|0|9.2|
Northampton|Sixfields|The Cobblers|1994|0|13|
Port Vale|Vale Park|The Valiants|1950|0|0|
Shrewsbury|New Meadow|The Shrews|2007|0|0|
Exeter|St James Park|The Grecians|1904|0|0|
Bristol Rovers|Memorial Stadium|The Gas|1921|0|15|
Swindon|County Ground|The Robins|1896|0|10|
Gillingham|Priestfield|The Gills|1893|0|7|
Oldham|Boundary Park|The Latics|1904|0.32|0|
Chesterfield|SMH Group Stadium|The Spireites|2010|0|0|
Walsall|Bescot Stadium|The Saddlers|1990|0|15|
Tranmere|Prenton Park|Rovers|1912|0.91|0|
Crewe|Gresty Road|The Railwaymen|1906|0.06|0|
Colchester|Colchester Community Stadium|The U’s|2008|0|40|
Grimsby|Blundell Park|The Mariners|1899|0.85|0|
Cheltenham|Whaddon Road|The Robins|1927|0.13|0|
Crawley|Broadfield Stadium|The Red Devils|1997|0|0|
Fleetwood|Highbury Stadium|The Cod Army|1939|?|?|
Newport|Rodney Parade|The Exiles|1877|0.06|0|
Salford|Moor Lane|The Ammies|1978|0|0|
Rochdale|Spotland|The Dale|1920|0|0|
York|York Community Stadium|The Minstermen|2021|0|0|
Accrington|Crown Ground|The Stanley|1968|0|5.7|
Barnet|The Hive|The Bees|2013|0|3.3|
Carlisle|Brunton Park|The Cumbrians|1909|0|10|
Southend|Roots Hall|The Shrimpers|1955|0|4.9|
Forest Green|The New Lawn|The Green Devils|2006|0|7.9|
Barrow|Holker Street|The Bluebirds|1909|?|?|
Harrogate|Wetherby Road|The Sulphurites|1920|0|6.3|
Hartlepool|Victoria Park|The Pools|1886|0|0|
Yeovil|Huish Park|The Glovers|1990|0.17|0|
Scunthorpe|Glanford Park|The Iron|1988|0|0|
Halifax|The Shay|The Shaymen|1921|0|0|
Boston|Boston Community Stadium|The Pilgrims|2020|0.04|0|
Aldershot|The Recreation Ground|The Shots|1926|0|0|
Woking|Kingfield|The Cards|1922|0|0|
Sutton|Gander Green Lane|The U’s|1912|0|0|
Gateshead|Gateshead International Stadium|The Heed|1955|0|0|
Altrincham|Moss Lane|The Robins|1910|0|0|
Solihull|Damson Park|The Moors||0|7.2|
Eastleigh|Ten Acres|The Spitfires|1957|0|1.2|
Boreham Wood|Meadow Park|The Wood|1963|0|0|
Kidderminster|Aggborough|The Harriers|1890|?|?|
Fylde|Mill Farm|The Coasters|2016|?|?|
Tamworth|The Lamb Ground|The Lambs|1934|0|0|
Wealdstone|Grosvenor Vale|The Stones||0|0|
Worthing|Woodside Road|The Rebels|1901|?|?|
Hornchurch|Hornchurch Stadium|The Urchins|1956|?|?|
Hereford|Edgar Street|The Bulls|1924|?|?|
Morecambe|Halo Aerospace Stadium|The Shrimps|2010|1.4|1.6|0.083
Chester|Deva Stadium|The Seals|1992|?|?|
Darlington|Blackwell Meadows|The Quakers||?|?|
Telford|New Bucks Head|The Bucks|2003|?|?|
Kings Lynn|The Walks|The Linnets|1879|?|?|
South Shields|Mariners Park|The Mariners|1992|?|?|
Macclesfield|Moss Rose|The Silkmen|1891|?|?|
Scarborough|Scarborough Sports Village|The Seadogs|2017|?|?|
Southport|Haig Avenue|The Sandgrounders|1905|?|?|
Chorley|Victory Park|The Magpies|1920|?|?|
Merthyr|Penydarren Park|The Martyrs|1905|?|?|
Spennymoor|The Brewery Field|The Moors|1904|?|?|
Brackley|St James Park|The Saints|1974|?|?|
Oxford City|Marsh Lane|The Hoops|1993|?|?|
Buxton|The Silverlands|The Bucks|1884|?|?|
Marine|Rossett Park|The Mariners|1903|?|?|
Radcliffe|Stainton Park|The Boro||?|?|
Worksop|Sandy Lane|The Tigers||?|?|
Bedford|The Eyrie|The Eagles||?|?|
Hednesford|Keys Park|The Pitmen|1995|?|?|
Hebburn|The Green Energy Sports Ground|The Hornets||?|?|
Harborough|Bowden Park|The Bees||?|?|
Spalding|Sir Halley Stewart Field|The Tulips||?|?|
Torquay|Plainmoor|The Gulls|1921|?|?|
Dagenham|Victoria Road|The Daggers|1917|?|?|
Maidstone|Gallagher Stadium|The Stones|2012|?|?|
Ebbsfleet|Stonebridge Road|The Fleet|1905|?|?|
Dorking|Meadowbank|The Wanderers|2018|?|?|
Maidenhead|York Road|The Magpies|1871|?|?|
Braintree|Cressing Road|The Iron|1923|?|?|
Chelmsford|Melbourne Stadium|The Clarets|1934|?|?|
Weston-super-Mare|Woodspring Stadium|The Seagulls|2004|?|?|
Truro|Truro City Stadium|The Tinners|2024|?|?|
Dover|Crabble|The Whites|1931|?|?|
Farnborough|Cherrywood Road|The Boro|1975|?|?|
Hemel Hempstead|Vauxhall Road|The Tudors|1972|?|?|
Tonbridge|Longmead Stadium|The Angels|1980|?|?|
Slough|Arbour Park|The Rebels|2016|?|?|
Salisbury|Raymond McEnhill Stadium|The Whites|1997|?|?|
Hampton & Richmond|Beveree Stadium|The Beavers|1959|?|?|
Chesham|The Meadow|The Generals|1919|?|?|
Totton|Testwood Stadium|The Stags|2011|?|?|
Horsham|Hop Oast Stadium|The Hornets|2019|?|?|
Folkestone|Cheriton Road|The Seasiders||?|?|
Farnham|The Memorial Ground|The Town||?|?|
Billericay|New Lodge|The Blues|1971|?|?|
Walton & Hersham|Elmbridge Sports Hub|The Swans|2017|?|?|
Bury|Gigg Lane|The Shakers|1885|?|?|
Guiseley|Nethermoor Park|The Lions|1909|?|?|
Warrington Town|Cantilever Park|The Wire||?|?|
Curzon Ashton|Tameside Stadium|The Nash|2004|?|?|
Alfreton|North Street|The Reds|1959|?|?|
Gainsborough|The Northolme|The Blues|1884|?|?|
Lancaster|The Giant Axe|The Dolly Blues|1905|?|?|
Workington|Borough Park|The Reds|1937|?|?|
United of Manchester|Broadhurst Park|The Red Rebels|2015|?|?|
Ashton United|Hurst Cross|The Robins|1880|?|?|
Hyde|Ewen Fields|The Tigers|1885|?|?|
Whitby|Turnbull Ground|The Seasiders|1929|?|?|
Ilkeston|New Manor Ground|The Robins|1992|?|?|
Bamber Bridge|Irongate|The Brig||?|?|
Leek|Harrison Park|The Blues||?|?|
Stockton|Bishopton Road West|The Anchors||?|?|
Warrington Rylands|Gorsey Lane|The Blues||?|?|
Cleethorpes|Clee Road|The Owls||?|?|
Emley|Fantastic Media Welfare Ground|The Pewits||?|?|
Quorn|Farley Way Stadium|The Reds||?|?|
Redcar|Green Lane|The Steelmen||?|?|
Avro|Whitebank Stadium|The Avro||?|?|
Bath|Twerton Park|The Romans|1909|?|?|
Havant & Waterlooville|Westleigh Park|The Hawks|1982|?|?|
Gloucester|Meadow Park|The Tigers|2020|?|?|
Chippenham|Hardenhuish Park|The Bluebirds|1919|?|?|
Taunton|Wordsworth Drive|The Peacocks|1953|?|?|
Basingstoke|Winklebury Football Complex|The Dragons||?|?|
Poole|The BlackGold Stadium|The Dolphins||?|?|
Gosport|Privett Park|The Boro|1937|?|?|
Frome|Badgers Hill|The Robins||?|?|
Wimborne|The Cuthbury|The Magpies||?|?|
Evesham|Jubilee Stadium|The Robins|2012|?|?|
Uxbridge|Honeycroft|The Reds|1978|?|?|
Hanwell|Powerday Stadium|The Geordies||?|?|
Berkhamsted|Broadwater|The Comrades||?|?|
Chertsey|Alwyns Lane|The Curfews||?|?|
Bracknell|SB Stadium|The Robins||?|?|
Plymouth Parkway|Bolitho Park|The Parkway||?|?|
Yate|Lodge Road|The Bluebells||?|?|
Sholing|Universal Stadium|The Boatmen||?|?|
Malvern|Langland Stadium|The Hillsiders||?|?|
Chichester|Oaklands Park|The Lilywhites||?|?|
Hanworth Villa|Rectory Meadow|The Vees||?|?|`;
export interface RealFacts { ground: string; nick: string; built?: number; /** owed to banks and other lenders, in pounds */ lenders: number; /** owed to the owners who are selling */ owners: number; cash?: number; /** false when the club publishes no debt figure we could find */ known: boolean }
export const REAL_FACTS: Record<string, RealFacts> = Object.fromEntries(FACTS.split('\n').map((l) => { const [name, ground, nick, built, len, own, cash] = l.split('|'); const m = (x: string) => (x === '?' ? 0 : Math.round(+x * 1e6)); return [name, { ground, nick, built: built ? +built : undefined, lenders: m(len), owners: m(own), cash: cash ? m(cash) : undefined, known: len !== '?' }]; }));
/** Bigger debts are long-term finance for grounds, at lower rates. Tottenham's stadium bonds are the cheapest of all. */
export const debtTerms = (debt: number, name = ''): { rate: number; years: number; title: string } => (name === 'Tottenham' ? { rate: 0.03, years: 30, title: 'Stadium bonds' } : debt >= 50e6 ? { rate: 0.045, years: 30, title: 'Inherited long-term debt' } : debt >= 5e6 ? { rate: 0.055, years: 20, title: 'Inherited debt' } : { rate: 0.06, years: 15, title: 'Inherited debt' });

/** Seasons since each club dropped out of the Premier League, for those still paid for it in 2026/27. */
export const DROPPED: Record<string, number> = { 'West Ham': 1, Wolves: 1, Burnley: 1, Leicester: 2, Southampton: 2 };

/** Clubs rebuilt by their supporters after the old one went bust. */
export const PHOENIX = ['Bury', 'Hereford', 'Chester', 'Darlington', 'Macclesfield', 'Scarborough', 'Telford', 'Halifax', 'Merthyr', 'Salisbury', 'Ilkeston', 'Maidstone', 'Aldershot', 'Newport', 'Accrington', 'Spennymoor', 'Farnborough', 'Berkhamsted'];
/** Famous names a long way below where they used to play. */
export const FALLEN = ['Leicester', 'Sheff Wed', 'Reading', 'Luton', 'Huddersfield', 'Wigan', 'Bradford', 'Blackpool', 'Barnsley', 'Notts County', 'Oldham', 'Swindon', 'Grimsby', 'Carlisle', 'Southend', 'Scunthorpe'];
