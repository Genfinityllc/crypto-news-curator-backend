// Buildings for the Cover Studio's building cut-outs (owner 2026-12-09:
// "generate government building cut outs in the style of the graphic selected
// for the background generation ... parliment, capitol, federal reserve,
// central banks, german bank, European central Bank ... pick from the long
// list of buildings ... for specific articles that mention them").
//
// Each building has its own real reference photo from Wikimedia Commons (owner
// the same day: "we would need actual reference images for each one
// specifically ... so we dont veer away from the actual look of the correct
// architecture"). The generator gets that photo as the authority on the
// architecture and the style's sample only for the look. `ref` is the Commons
// file, its licence and its author as Commons states them; the Studio shows
// the credit beside the photo.
//
//   id        stable id (stored with every cut-out made of it: never rename)
//   name      as shown in the Studio
//   place     city, country (also given to the generator)
//   group     heading in the Studio's list
//   aspect    the generated picture's shape: '21:9' very wide, '16:9' wide,
//             '4:3', '3:4' tall, '9:16' very tall
//   keywords  words an article or headline uses for it (search and suggestions)
//   ref       { file, license, author } on Wikimedia Commons

const GROUPS = [
  'United States',
  'United Kingdom',
  'European Union',
  'Germany',
  'France',
  'Europe',
  'Asia-Pacific',
  'Americas',
  'Middle East and Africa',
  'International',
];

const BUILDINGS = [
  // ---- United States
  { id: 'us-capitol', name: 'US Capitol', place: 'Washington, D.C., United States', group: 'United States', aspect: '16:9', keywords: ['capitol', 'congress', 'senate', 'house of representatives', 'capitol hill', 'lawmakers', 'us congress'] },
  { id: 'white-house', name: 'White House', place: 'Washington, D.C., United States', group: 'United States', aspect: '16:9', keywords: ['white house', 'president', 'trump', 'administration', 'executive order', 'oval office'] },
  { id: 'fed-eccles', name: 'Federal Reserve (Eccles Building)', place: 'Washington, D.C., United States', group: 'United States', aspect: '16:9', keywords: ['federal reserve', 'the fed', 'fed', 'fomc', 'powell', 'interest rates', 'rate cut', 'rate hike', 'central bank'] },
  { id: 'ny-fed', name: 'Federal Reserve Bank of New York', place: 'New York City, United States', group: 'United States', aspect: '3:4', keywords: ['new york fed', 'ny fed', 'federal reserve bank of new york', 'repo', 'fed'] },
  { id: 'us-treasury', name: 'US Treasury', place: 'Washington, D.C., United States', group: 'United States', aspect: '16:9', keywords: ['treasury', 'treasury department', 'bessent', 'yellen', 'sanctions', 'ofac', 'irs', 'stablecoin bill'] },
  { id: 'supreme-court', name: 'US Supreme Court', place: 'Washington, D.C., United States', group: 'United States', aspect: '16:9', keywords: ['supreme court', 'scotus', 'justices', 'ruling'] },
  { id: 'sec-hq', name: 'SEC Headquarters', place: 'Washington, D.C., United States', group: 'United States', aspect: '16:9', keywords: ['sec', 'securities and exchange commission', 'atkins', 'gensler', 'etf approval', 'regulator'] },
  { id: 'doj', name: 'Department of Justice', place: 'Washington, D.C., United States', group: 'United States', aspect: '16:9', keywords: ['department of justice', 'doj', 'justice department', 'attorney general', 'indictment', 'prosecutors'] },
  { id: 'pentagon', name: 'The Pentagon', place: 'Arlington, Virginia, United States', group: 'United States', aspect: '16:9', keywords: ['pentagon', 'department of defense', 'military', 'defense'] },
  { id: 'nyse', name: 'New York Stock Exchange', place: 'New York City, United States', group: 'United States', aspect: '4:3', keywords: ['nyse', 'new york stock exchange', 'wall street', 'ipo', 'listing', 'stocks'] },
  { id: 'federal-hall', name: 'Federal Hall, Wall Street', place: 'New York City, United States', group: 'United States', aspect: '4:3', keywords: ['federal hall', 'wall street'] },

  // ---- United Kingdom
  { id: 'westminster', name: 'Houses of Parliament (Westminster)', place: 'London, United Kingdom', group: 'United Kingdom', aspect: '21:9', keywords: ['parliament', 'westminster', 'uk parliament', 'house of commons', 'house of lords', 'big ben', 'mps'] },
  { id: 'bank-of-england', name: 'Bank of England', place: 'London, United Kingdom', group: 'United Kingdom', aspect: '16:9', keywords: ['bank of england', 'boe', 'bailey', 'digital pound', 'uk central bank'] },
  { id: 'downing-street', name: '10 Downing Street', place: 'London, United Kingdom', group: 'United Kingdom', aspect: '3:4', keywords: ['downing street', 'prime minister', 'no 10', 'uk government'] },
  { id: 'hm-treasury', name: 'HM Treasury', place: 'London, United Kingdom', group: 'United Kingdom', aspect: '16:9', keywords: ['hm treasury', 'chancellor', 'reeves', 'uk treasury', 'fca'] },
  { id: 'royal-exchange', name: 'Royal Exchange, London', place: 'London, United Kingdom', group: 'United Kingdom', aspect: '4:3', keywords: ['royal exchange', 'city of london', 'london stock exchange'] },

  // ---- European Union
  { id: 'ecb', name: 'European Central Bank', place: 'Frankfurt, Germany', group: 'European Union', aspect: '3:4', keywords: ['european central bank', 'ecb', 'lagarde', 'digital euro', 'eurozone', 'euro'] },
  { id: 'eu-parliament-strasbourg', name: 'European Parliament (Strasbourg)', place: 'Strasbourg, France', group: 'European Union', aspect: '16:9', keywords: ['european parliament', 'meps', 'mica', 'strasbourg', 'eu parliament'] },
  { id: 'eu-parliament-brussels', name: 'European Parliament (Brussels)', place: 'Brussels, Belgium', group: 'European Union', aspect: '16:9', keywords: ['european parliament', 'meps', 'brussels', 'eu parliament'] },
  { id: 'berlaymont', name: 'European Commission (Berlaymont)', place: 'Brussels, Belgium', group: 'European Union', aspect: '16:9', keywords: ['european commission', 'commission', 'von der leyen', 'brussels', 'eu', 'mica'] },
  { id: 'europa-building', name: 'Council of the EU (Europa building)', place: 'Brussels, Belgium', group: 'European Union', aspect: '4:3', keywords: ['council of the eu', 'european council', 'eu council', 'eu ministers'] },

  // ---- Germany
  { id: 'bundesbank', name: 'Deutsche Bundesbank', place: 'Frankfurt, Germany', group: 'Germany', aspect: '16:9', keywords: ['bundesbank', 'german central bank', 'nagel', 'german bank'] },
  { id: 'reichstag', name: 'Reichstag (Bundestag)', place: 'Berlin, Germany', group: 'Germany', aspect: '16:9', keywords: ['bundestag', 'reichstag', 'german parliament', 'berlin', 'germany'] },
  { id: 'deutsche-bank-towers', name: 'Deutsche Bank Twin Towers', place: 'Frankfurt, Germany', group: 'Germany', aspect: '3:4', keywords: ['deutsche bank', 'german bank', 'frankfurt'] },
  { id: 'chancellery', name: 'Federal Chancellery', place: 'Berlin, Germany', group: 'Germany', aspect: '16:9', keywords: ['chancellery', 'chancellor', 'merz', 'german government'] },
  { id: 'german-finance-ministry', name: 'Federal Ministry of Finance (Germany)', place: 'Berlin, Germany', group: 'Germany', aspect: '21:9', keywords: ['finance ministry', 'ministry of finance', 'finance ministries', 'german finance ministry', 'federal ministry of finance', 'bundesfinanzministerium', 'bmf', 'finance minister', 'germany'] },
  { id: 'frankfurt-boerse', name: 'Frankfurt Stock Exchange', place: 'Frankfurt, Germany', group: 'Germany', aspect: '4:3', keywords: ['frankfurt stock exchange', 'deutsche boerse', 'deutsche börse', 'dax', 'boerse'] },

  // ---- France
  { id: 'banque-de-france', name: 'Banque de France', place: 'Paris, France', group: 'France', aspect: '16:9', keywords: ['banque de france', 'bank of france', 'villeroy', 'french central bank'] },
  { id: 'elysee', name: 'Élysée Palace', place: 'Paris, France', group: 'France', aspect: '16:9', keywords: ['elysee', 'élysée', 'macron', 'french president', 'france'] },
  { id: 'assemblee-nationale', name: 'National Assembly (Palais Bourbon)', place: 'Paris, France', group: 'France', aspect: '16:9', keywords: ['national assembly', 'assemblée nationale', 'french parliament'] },
  { id: 'bercy', name: 'Ministry of Economy and Finance (Bercy)', place: 'Paris, France', group: 'France', aspect: '21:9', keywords: ['finance ministry', 'ministry of finance', 'finance ministries', 'french finance ministry', 'bercy', 'ministry of economy', 'finance minister', 'france'] },
  { id: 'palais-brongniart', name: 'Paris Bourse (Palais Brongniart)', place: 'Paris, France', group: 'France', aspect: '16:9', keywords: ['paris bourse', 'euronext', 'palais brongniart', 'amf'] },

  // ---- Europe
  { id: 'swiss-national-bank', name: 'Swiss National Bank', place: 'Bern, Switzerland', group: 'Europe', aspect: '16:9', keywords: ['swiss national bank', 'snb', 'swiss franc', 'switzerland'] },
  { id: 'federal-palace-bern', name: 'Swiss Federal Palace', place: 'Bern, Switzerland', group: 'Europe', aspect: '16:9', keywords: ['federal palace', 'swiss parliament', 'swiss government', 'finma'] },
  { id: 'bis', name: 'Bank for International Settlements', place: 'Basel, Switzerland', group: 'Europe', aspect: '3:4', keywords: ['bis', 'bank for international settlements', 'basel', 'project agora', 'basel committee'] },
  { id: 'banca-italia', name: "Bank of Italy (Palazzo Koch)", place: 'Rome, Italy', group: 'Europe', aspect: '16:9', keywords: ["banca d'italia", 'bank of italy', 'italian central bank'] },
  { id: 'montecitorio', name: 'Italian Parliament (Montecitorio)', place: 'Rome, Italy', group: 'Europe', aspect: '16:9', keywords: ['italian parliament', 'montecitorio', 'italy'] },
  { id: 'banco-espana', name: 'Bank of Spain', place: 'Madrid, Spain', group: 'Europe', aspect: '16:9', keywords: ['bank of spain', 'banco de españa', 'spain'] },
  { id: 'hungarian-parliament', name: 'Hungarian Parliament', place: 'Budapest, Hungary', group: 'Europe', aspect: '21:9', keywords: ['hungarian parliament', 'hungary', 'budapest'] },
  { id: 'kremlin', name: 'Moscow Kremlin', place: 'Moscow, Russia', group: 'Europe', aspect: '16:9', keywords: ['kremlin', 'putin', 'russia', 'moscow', 'bank of russia'] },

  // ---- Asia-Pacific
  { id: 'bank-of-japan', name: 'Bank of Japan', place: 'Tokyo, Japan', group: 'Asia-Pacific', aspect: '16:9', keywords: ['bank of japan', 'boj', 'ueda', 'yen', 'japan'] },
  { id: 'national-diet', name: 'National Diet Building', place: 'Tokyo, Japan', group: 'Asia-Pacific', aspect: '16:9', keywords: ['national diet', 'japanese parliament', 'diet', 'japan', 'fsa'] },
  { id: 'tokyo-stock-exchange', name: 'Tokyo Stock Exchange', place: 'Tokyo, Japan', group: 'Asia-Pacific', aspect: '4:3', keywords: ['tokyo stock exchange', 'tse', 'nikkei', 'jpx'] },
  { id: 'pboc', name: "People's Bank of China", place: 'Beijing, China', group: 'Asia-Pacific', aspect: '16:9', keywords: ["people's bank of china", 'pboc', 'digital yuan', 'e-cny', 'china central bank', 'yuan'] },
  { id: 'great-hall', name: 'Great Hall of the People', place: 'Beijing, China', group: 'Asia-Pacific', aspect: '21:9', keywords: ['great hall of the people', "national people's congress", 'beijing', 'china'] },
  { id: 'bank-of-china-tower', name: 'Bank of China Tower', place: 'Hong Kong', group: 'Asia-Pacific', aspect: '9:16', keywords: ['bank of china', 'hong kong'] },
  { id: 'hkma', name: 'Hong Kong Monetary Authority (Two IFC)', place: 'Hong Kong', group: 'Asia-Pacific', aspect: '9:16', keywords: ['hkma', 'hong kong monetary authority', 'hong kong', 'sfc', 'stablecoin licence'] },
  { id: 'mas', name: 'Monetary Authority of Singapore', place: 'Singapore', group: 'Asia-Pacific', aspect: '3:4', keywords: ['monetary authority of singapore', 'mas', 'singapore', 'project guardian'] },
  { id: 'singapore-parliament', name: 'Parliament House, Singapore', place: 'Singapore', group: 'Asia-Pacific', aspect: '16:9', keywords: ['singapore parliament', 'singapore'] },
  { id: 'rbi', name: 'Reserve Bank of India', place: 'Mumbai, India', group: 'Asia-Pacific', aspect: '3:4', keywords: ['reserve bank of india', 'rbi', 'digital rupee', 'india', 'rupee'] },
  { id: 'india-parliament', name: 'Parliament of India', place: 'New Delhi, India', group: 'Asia-Pacific', aspect: '16:9', keywords: ['indian parliament', 'sansad', 'lok sabha', 'india', 'new delhi'] },
  { id: 'bank-of-korea', name: 'Bank of Korea', place: 'Seoul, South Korea', group: 'Asia-Pacific', aspect: '16:9', keywords: ['bank of korea', 'bok', 'won', 'south korea', 'korea'] },
  { id: 'korea-assembly', name: 'National Assembly of Korea', place: 'Seoul, South Korea', group: 'Asia-Pacific', aspect: '16:9', keywords: ['national assembly', 'korean parliament', 'south korea', 'korea', 'fsc'] },
  { id: 'rba', name: 'Reserve Bank of Australia', place: 'Sydney, Australia', group: 'Asia-Pacific', aspect: '3:4', keywords: ['reserve bank of australia', 'rba', 'australia', 'bullock'] },
  { id: 'australia-parliament', name: 'Parliament House, Canberra', place: 'Canberra, Australia', group: 'Asia-Pacific', aspect: '21:9', keywords: ['australian parliament', 'canberra', 'australia', 'asic'] },

  // ---- Americas
  { id: 'bank-of-canada', name: 'Bank of Canada', place: 'Ottawa, Canada', group: 'Americas', aspect: '4:3', keywords: ['bank of canada', 'boc', 'macklem', 'canada'] },
  { id: 'parliament-hill', name: 'Parliament of Canada (Parliament Hill)', place: 'Ottawa, Canada', group: 'Americas', aspect: '16:9', keywords: ['parliament hill', 'canadian parliament', 'ottawa', 'canada'] },
  { id: 'banxico', name: 'Bank of Mexico', place: 'Mexico City, Mexico', group: 'Americas', aspect: '4:3', keywords: ['banxico', 'bank of mexico', 'banco de méxico', 'mexico', 'peso'] },
  { id: 'bcb', name: 'Central Bank of Brazil', place: 'Brasília, Brazil', group: 'Americas', aspect: '3:4', keywords: ['central bank of brazil', 'banco central do brasil', 'drex', 'pix', 'brazil'] },
  { id: 'brazil-congress', name: 'National Congress of Brazil', place: 'Brasília, Brazil', group: 'Americas', aspect: '16:9', keywords: ['brazilian congress', 'national congress', 'brasilia', 'brazil'] },

  // ---- Middle East and Africa
  { id: 'difc', name: 'DIFC Gate Building', place: 'Dubai, United Arab Emirates', group: 'Middle East and Africa', aspect: '4:3', keywords: ['difc', 'dubai', 'vara', 'dfsa', 'uae', 'emirates'] },
  { id: 'knesset', name: 'Knesset', place: 'Jerusalem, Israel', group: 'Middle East and Africa', aspect: '16:9', keywords: ['knesset', 'israel', 'israeli parliament'] },
  { id: 'sarb', name: 'South African Reserve Bank', place: 'Pretoria, South Africa', group: 'Middle East and Africa', aspect: '3:4', keywords: ['south african reserve bank', 'sarb', 'south africa', 'rand'] },
  { id: 'union-buildings', name: 'Union Buildings', place: 'Pretoria, South Africa', group: 'Middle East and Africa', aspect: '21:9', keywords: ['union buildings', 'south african government', 'pretoria', 'south africa'] },

  // ---- International
  { id: 'imf', name: 'International Monetary Fund', place: 'Washington, D.C., United States', group: 'International', aspect: '16:9', keywords: ['imf', 'international monetary fund', 'georgieva'] },
  { id: 'world-bank', name: 'World Bank', place: 'Washington, D.C., United States', group: 'International', aspect: '16:9', keywords: ['world bank'] },
  { id: 'un-hq', name: 'United Nations Headquarters', place: 'New York City, United States', group: 'International', aspect: '9:16', keywords: ['united nations', 'un', 'general assembly', 'security council'] },
];

// The reference photo for each building (filled from the vetted picks).
const REFS = {
  'fed-eccles': { file: 'File:Eccles Building (26088200676).jpg', license: 'Public domain', author: 'Federal Reserve' },
};

BUILDINGS.forEach((b) => {
  b.ref = REFS[b.id] || null;
});

const byId = (id) => BUILDINGS.find((b) => b.id === id) || null;

module.exports = { BUILDINGS, GROUPS, byId };
