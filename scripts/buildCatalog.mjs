import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT_DIR, 'src/data/raw');
const OUT_FILE = path.join(ROOT_DIR, 'src/data/catalogData.json');

const WALLETS = [
  {
    id: 'promo-30',
    behatsdaaWalletId: 3379,
    name: 'מבצע ראש השנה 30% הנחה רשתות עד 30/9/2026',
    shortName: 'מבצע ראש השנה 30%',
    discount: 30,
    bg: '#D5F27A',
    text: '#1F2B11',
    border: '#C0DF62',
    isSeasonal: true,
    purchaseUntil: '2026-09-30',
    note: 'הרכישה הסתיימה ב-30/9/2026 — הפעל רק אם נשארה לך יתרה למימוש',
    defaultEnabled: false,
    defaultBalance: 0,
  },
  {
    id: 'chains-20',
    behatsdaaWalletId: 2809,
    name: 'בהצדעה - ארנק רשתות 20%',
    shortName: 'ארנק רשתות 20%',
    discount: 20,
    bg: '#DFF794',
    text: '#1F2B11',
    border: '#CAE47A',
    isSeasonal: false,
    note: 'טעינה ישירה באפליקציית בהצדעה (Swish) ב-20% הנחה',
    defaultEnabled: true,
    defaultBalance: 0,
  },
  {
    id: 'restaurants-20',
    behatsdaaWalletId: 2868,
    name: 'בהצדעה – מסעדות 20% הנחה',
    shortName: 'מסעדות 20%',
    discount: 20,
    bg: '#3B4F7D',
    text: '#FFFFFF',
    border: '#2E3F66',
    isSeasonal: false,
    note: 'למימוש במסעדות, בתי קפה ורשתות מזון מהיר מכבדות',
    defaultEnabled: true,
    defaultBalance: 0,
  },
  {
    id: 'chains-15',
    behatsdaaWalletId: 2110,
    name: 'רשתות בהצדעה 15%',
    shortName: 'רשתות 15%',
    discount: 15,
    bg: '#9ABBF4',
    text: '#132242',
    border: '#80A5E6',
    isSeasonal: false,
    note: 'ארנק הרשתות הקבוע של מועדון בהצדעה',
    defaultEnabled: true,
    defaultBalance: 0,
  },
  {
    id: 'fighter-15',
    behatsdaaWalletId: 3336,
    name: 'ארנק בתשלום עם כרטיס פייטר 15%',
    shortName: 'ארנק פייטר 15%',
    discount: 15,
    bg: '#9FE9CA',
    text: '#0F3325',
    border: '#82D6B3',
    isSeasonal: false,
    note: 'דורש טעינה באמצעות כרטיס Fighter למשרתי מילואים',
    defaultEnabled: true,
    defaultBalance: 0,
  },
  {
    id: 'chains-10',
    behatsdaaWalletId: 3294,
    name: 'בהצדעה 10% הנחה ברשת קרפור (סיטי ומרקט בלבד)',
    shortName: 'קרפור 10%',
    discount: 10,
    bg: '#E4F5E9',
    text: '#1B3A26',
    border: '#CBE6D4',
    isSeasonal: false,
    note: 'למימוש בסניפי קרפור סיטי וקרפור מרקט בלבד',
    defaultEnabled: true,
    defaultBalance: 0,
  },
  {
    id: 'food-online-7',
    behatsdaaWalletId: 2595,
    name: 'בהצדעה - מזון + אתרי אונליין 7% הנחה',
    shortName: 'מזון ואונליין 7%',
    discount: 7,
    bg: '#FBFBF8',
    text: '#262C20',
    border: '#D7DCD0',
    isSeasonal: false,
    note: 'מתאים לסופרים ורשתות מזון ואתרי אונליין נבחרים',
    defaultEnabled: true,
    defaultBalance: 0,
  },
];

const SECTION_HEADERS = new Map([
  ['רכישה אונליין', 'online'],
  ['אופנה ולייף סטייל', 'fashion'],
  ['הכל לבית', 'home'],
  ['מסעדות ובתי קפה', 'restaurants'],
  ['רשתות שיווק מזון ופארמה', 'food'],
  ['מזון', 'food'],
  ['מזון וסופר', 'food'],
  ['רשתות מזון', 'food'],
  ['סופרים', 'food'],
  ['בריאות וכושר', 'fitness'],
  ['בילוי ופנאי', 'leisure'],
  ['אירוח ונופש', 'hotels'],
  ['ספא וטיפולים משלימים', 'spa'],
  ['יקבים וקולינריה', 'wine'],
  ['תרבות', 'culture'],
  ['צרכנות', 'consumer'],
  ['אחר', 'other'],
]);

const UI_NOISE = new Set([
  'הכל',
  'לאתר',
  'לרשימת הסניפים',
  'רשתות מכבדות',
  'טעינת כרטיס',
  'תשלום בקופה',
  'ביטול טעינה',
  'חיפוש רשתות בארנק',
  'אזור אישי',
  'ארנק',
  'סל קניות',
  'קטגוריות',
  'בית',
  'swish',
]);

// Explicit alias redirects for non-identical brand variants across sections
const EXPLICIT_MERGE_KEYS = new Map([
  ['מכלול', 'מכלול ברמן בקמפוס'],
  ['מקדונלדס', 'מקדונלדס ישראל'],
]);

// Bilingual search & display enrichment for popular Israeli chains
const BRAND_ENRICHMENT = {
  'פוקס': { englishName: 'FOX', aliases: ['פוקס בייסיק', 'fox basic', 'פוקס קידס'] },
  'פוקס הום': { englishName: 'FOX HOME', aliases: ['פוקס לבית', 'foxhome'] },
  'נייק': { englishName: 'Nike', aliases: ['נייקי'] },
  'אדידס ישראל': { englishName: 'Adidas', aliases: ['אדידס'] },
  'אלקטרה זכיין אדידס': { englishName: 'Adidas (Electra)', aliases: ['אדידס', 'adidas', 'אלקטרה אדידס'] },
  'מנגו': { englishName: 'Mango', aliases: ['מנגו ישראל'] },
  'אמריקן איגל': { englishName: 'American Eagle', aliases: ['AE', 'איי אי', 'אמריקן'] },
  'גולף': { englishName: 'GOLF', aliases: ['גולף ישראל'] },
  'גולף אנד קו': { englishName: 'GOLF & CO', aliases: ['גולף לבית', 'golf&co'] },
  'GOLF KIDS': { englishName: '', aliases: ['גולף קידס', 'גולף ילדים'] },
  'ללין': { englishName: 'Laline', aliases: ['ללין טיפוח', 'סבונים'] },
  'סבון': { englishName: 'Sabon', aliases: ['סבון של פעם'] },
  'קולומביה': { englishName: 'Columbia', aliases: ['ציוד טיולים', 'שטח'] },
  'מגה ספורט': { englishName: 'Mega Sport', aliases: ['מגה', 'ספורט', 'megasport'] },
  'terminal x': { englishName: 'Terminal X', aliases: ['טרמינל איקס', 'טרמינל X', 'terminalx', 'טרמינל'] },
  'H&O': { englishName: '', aliases: ['אייץ אנד או', 'אייץ׳ אנד או', 'הייץ אנד או', 'h and o'] },
  'פוט לוקר': { englishName: 'Foot Locker', aliases: ['פוטלוקר'] },
  'שילב': { englishName: 'Shilav', aliases: ['תינוקות', 'עגלות'] },
  'מוצצים': { englishName: 'Motsesim', aliases: ['תינוקות', 'ציוד לתינוק'] },
  "Carter's": { englishName: '', aliases: ['קרטרס', 'carters', 'תינוקות'] },
  'VANS': { englishName: '', aliases: ['ואנס', 'וואנס'] },
  'The North Face': { englishName: '', aliases: ['דה נורת פייס', 'נורת פייס', 'north face'] },
  'טימברלנד': { englishName: 'Timberland', aliases: ['נעליים'] },
  'ראלף לורן': { englishName: 'Ralph Lauren', aliases: ['פולו ראלף לורן', 'polo'] },
  'נאוטיקה': { englishName: 'Nautica', aliases: [] },
  'ליוויס': { englishName: "Levi's", aliases: ['levis', 'ליווייס'] },
  'דיזל': { englishName: 'Diesel', aliases: [] },
  'טומי הילפיגר': { englishName: 'Tommy Hilfiger', aliases: ['טומי'] },
  'קלווין קליין': { englishName: 'Calvin Klein', aliases: ['CK'] },
  'פקטורי 54': { englishName: 'Factory 54', aliases: ['פקטורי'] },
  'אנדר ארמור': { englishName: 'Under Armour', aliases: ['אנדר ארמר'] },
  'פומה': { englishName: 'Puma', aliases: [] },
  'ריבוק': { englishName: 'Reebok', aliases: [] },
  'קונברס': { englishName: 'Converse', aliases: ['אולסטאר', 'all star'] },
  'לקוסט': { englishName: 'Lacoste', aliases: [] },
  "סקצ'רס": { englishName: 'Skechers', aliases: ['סקצרס'] },
  'אלדו': { englishName: 'Aldo', aliases: [] },
  'סטיב מאדן': { englishName: 'Steve Madden', aliases: [] },
  'ניין ווסט': { englishName: 'Nine West', aliases: [] },
  'סאקוני': { englishName: 'Saucony', aliases: [] },
  'ברוקס': { englishName: 'Brooks', aliases: [] },
  'המשביר לצרכן': { englishName: 'Hamashbir', aliases: ['משביר', 'משביר 365'] },
  'ריקושט': { englishName: 'Rikushet', aliases: ['ציוד צבאי', 'טיולים', 'מילואים'] },
  'למטייל': { englishName: 'Lametayel', aliases: ['ציוד טיולים', 'טיולים'] },
  'אופטיקנה': { englishName: 'Opticana', aliases: ['משקפיים'] },
  'ACE': { englishName: '', aliases: ['אייס', 'אייס קנה ובנה'] },
  'AUTODEPOT': { englishName: '', aliases: ['אוטו דיפו', 'אוטודיפו', 'רכב'] },
  'קרביץ': { englishName: 'Kravitz', aliases: ['ציוד משרדי', 'בית ספר'] },
  'סטימצקי': { englishName: 'Steimatzky', aliases: ['ספרים'] },
  'צומת ספרים': { englishName: 'Tzomet Sfarim', aliases: ['ספרים', 'צומת'] },
  'שקם אלקטריק': { englishName: 'Shekem Electric', aliases: ['חשמל', 'שקם'] },
  'פוד אפיל': { englishName: 'Food Appeal', aliases: ['כלי מטבח'] },
  'סולתם': { englishName: 'Soltam', aliases: ['סירים', 'כלי מטבח'] },
  'ורדינון': { englishName: 'Vardinon', aliases: ['מצעים', 'טקסטיל'] },
  'נעמן פורצלן': { englishName: 'Naaman', aliases: ['נעמן', 'כלי בית'] },
  'נעמן ורדינון': { englishName: 'Naaman & Vardinon', aliases: ['נעמן', 'ורדינון'] },
  'כיתן': { englishName: 'Kitan', aliases: ['מצעים'] },
  'עמינח': { englishName: 'Aminach', aliases: ['מזרנים', 'מיטות'] },
  'SIMMONS': { englishName: '', aliases: ['סימונס', 'מזרנים'] },
  'FLYING TIGER': { englishName: '', aliases: ['פליינג טייגר', 'טייגר'] },
  'סינמה סיטי': { englishName: 'Cinema City', aliases: ['קולנוע', 'סרטים'] },
  'הולמס פלייס&גו אקטיב': { englishName: 'Holmes Place', aliases: ['הולמס פלייס', 'גו אקטיב', 'go active', 'חדר כושר'] },
  'פלאפון': { englishName: 'Pelephone', aliases: ['סלולר', 'תקשורת'] },
  "גלידות בן אנד ג'ריס": { englishName: "Ben & Jerry's", aliases: ['בן אנד גריס', 'גלידה'] },
  'zer4u': { englishName: '', aliases: ['זר פור יו', 'פרחים', 'מתנות'] },
  'Lenovo': { englishName: '', aliases: ['לנובו', 'מחשבים'] },
  'JANSPORT': { englishName: '', aliases: ['גנספורט', 'ג׳נספורט', 'תיקים'] },
  'קאזה בלה': { englishName: 'Casa Bella', aliases: ['קאזה בלה'] },
  'ביתילי': { englishName: 'Betili', aliases: ['רהיטים'] },
  'אורבן': { englishName: 'Urban', aliases: ['רהיטים'] },
  'שר ספא': { englishName: 'Share Spa', aliases: ['ספא'] },
  'רשת KUNI': { englishName: 'KUNI', aliases: ['kuni'] },
  'רשת מקימי': { englishName: 'Mekimi', aliases: ['מקימי'] },
  'מכלול ברמן בקמפוס': { englishName: 'Michlol', aliases: ['מכלול'] },
  'רשת מקסיקנה': { englishName: 'Mexicana', aliases: ['מקסיקנה', 'מקסיקני'] },
  'פיצה עגבניה': { englishName: 'Pizza Agvania', aliases: ['עגבניה', 'פיצה'] },
  'מאפה נאמן': { englishName: 'Neeman Bakery', aliases: ['נאמן', 'מאפייה'] },
  'רשת וניליה': { englishName: 'Vaniglia', aliases: ['וניליה', 'גלידה'] },
  'רשת גרקו': { englishName: 'Greco', aliases: ['גרקו', 'יווני'] },
  'רשת בייגל קפה': { englishName: 'Bagel Cafe', aliases: ['בייגל קפה', 'בייגל'] },
  'Mikes Place': { englishName: '', aliases: ['מייקס פלייס', 'מייק פלייס'] },
  'אווזי': { englishName: 'Avazi', aliases: ['שיפודים'] },
  'קפה קפית': { englishName: 'Cafe Kapit', aliases: ['קפית'] },
  'פועה- קפה ומסעדה': { englishName: 'Puaa', aliases: ['פועה'] },
  'פסטלה': { englishName: 'Pastel', aliases: ['פסטל'] },
  'סואי סושי': { englishName: 'Soi Sushi', aliases: ['סושי'] },
  'יאן סושי': { englishName: 'Yan Sushi', aliases: ['סושי'] },
  'מיסטר פרצל': { englishName: 'Mr. Pretzel', aliases: ['פרצל', 'מר פרצל'] },
  "ג'אפן ג'אפן": { englishName: 'Japan Japan', aliases: ['גפן גפן', 'סושי'] },
  'קרפור סיטי': { englishName: 'Carrefour City', aliases: ['קרפור', 'carrefour', 'סופר'] },
  'קרפור מרקט': { englishName: 'Carrefour Market', aliases: ['קרפור', 'carrefour', 'סופר'] },
  'ויקטורי': { englishName: 'Victory', aliases: ['סופר'] },
  'טיב טעם': { englishName: 'Tiv Taam', aliases: ['סופר', 'פתוח בשבת'] },
  'מחסני השוק': { englishName: 'Machsanei Hashuk', aliases: ['סופר'] },
  'קינג סטור': { englishName: 'King Store', aliases: ['סופר'] },
  'ניצת הדובדבן': { englishName: 'Nizat Haduvdevan', aliases: ['טבע', 'אורגני'] },
  'גוד פארם- good pharm': { englishName: '', aliases: ['גוד פארם', 'פארם', 'good pharm'] },
  'מקדונלדס ישראל': { englishName: "McDonald's", aliases: ['מקדונלדס', 'מקדונלד׳ס', 'mcdonalds', 'המבורגר'] },
  'גלידה גולדה': { englishName: 'Golda', aliases: ['גולדה', 'גלידה'] },
  'משלוחה': { englishName: 'Mishloha', aliases: ['משלוחים', 'אוכל'] },
  'סנו עד הבית': { englishName: 'Sano', aliases: ['סנו', 'ניקיון'] },
  'רשת אניס': { englishName: 'Anise', aliases: ['אניס', 'טבע'] },
  'שוקיט- shookit': { englishName: '', aliases: ['שוקיט', 'shookit', 'פירות וירקות'] },
  'דומינוס פיצה': { englishName: "Domino's Pizza", aliases: ['דומינוס', 'dominos', 'פיצה'] },
  'קפה גרג': { englishName: 'Cafe Greg', aliases: ['גרג', 'greg', 'קפה'] },
  'קפה קפה': { englishName: 'Cafe Cafe', aliases: ['קפה'] },
  'לחם ארז': { englishName: 'Lechem Erez', aliases: ['ארז', 'מאפייה', 'קפה'] },
  'קפה מנדרין': { englishName: 'Cafe Mandarin', aliases: ['מנדרין'] },
  'קפה נטו': { englishName: 'Cafe Neto', aliases: ['נטו'] },
  'מקס ברנר': { englishName: 'Max Brenner', aliases: ['שוקולד', 'מקס'] },
  'בורגר ראנץ': { englishName: 'Burgeranch', aliases: ['בורגראנץ', 'בורגראנץ׳', 'המבורגר'] },
  'רשת אגאדיר': { englishName: 'Agadir', aliases: ['אגאדיר', 'המבורגר'] },
  'בורגרים': { englishName: 'Burgerim', aliases: ['המבורגר'] },
  'רשת יומנגס': { englishName: 'Humongous', aliases: ['יומנגס', 'המבורגר'] },
  'ביגה': { englishName: 'Biga', aliases: ['קפה', 'מאפייה'] },
  'BLACK': { englishName: '', aliases: ['בלאק', 'בלאק בורגר', 'המבורגר'] },
  'ריבר נודלס בר': { englishName: 'River Noodles Bar', aliases: ['ריבר', 'נודלס', 'אסייתי'] },
  'אצה': { englishName: 'Atza Sushi', aliases: ['אצה סושי', 'סושי'] },
  'נאפיס חולון': { englishName: 'Nafis', aliases: ['נאפיס'] },
  'קפטן בורגר': { englishName: 'Captain Burger', aliases: ['קפטן', 'המבורגר'] },
  'בליקמח': { englishName: 'Bli Kemach', aliases: ['בלי קמח', 'ללא גלוטן', 'גלוטן'] },
  'פינתי': { englishName: 'Pinati', aliases: ['חומוס'] },
  'בורגר סטיישן': { englishName: 'Burger Station', aliases: ['המבורגר'] },
  'מבשלת בירה מלכה': { englishName: 'Malka Beer', aliases: ['בירה מלכה', 'מלכה'] },
  'רשת פיצה סטורי': { englishName: 'Pizza Story', aliases: ['פיצה סטורי', 'פיצה'] },
  'קפה נמרוד תל אביב': { englishName: 'Cafe Nimrod', aliases: ['קפה נמרוד'] },
};

const STORE_NOTES = {
  'DREAM PILATES- דרים פילאטיס לא פעיל': 'מופיע באתר בהצדעה כלא פעיל',
};

const TRAILING_ONLINE_RE = /(?:\s+(?:אונליין|און\s*ליין|online))+$/i;
const BRANCH_LINK_RE =
  /^\[לרשימת הסניפים\]\(https:\/\/www\.behatsdaa\.org\.il\/card\/shops\/branches\?walletId=(\d+)&chainId=(\d+)\)$/;

function normalizeKey(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/['"`״׳\-–—_&.,/()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanDisplayName(raw) {
  return raw.replace(TRAILING_ONLINE_RE, '').trim();
}

function getMergeKey(raw) {
  const withoutOnline = cleanDisplayName(raw);
  const withoutChainPrefix = withoutOnline.replace(/^רשת\s+/, '').trim();
  const mapped = EXPLICIT_MERGE_KEYS.get(withoutChainPrefix) || withoutChainPrefix;
  return normalizeKey(mapped);
}

function pickCategory(prevCat, nextCat) {
  if (!prevCat) return nextCat;
  if (prevCat === 'online' && nextCat !== 'online') return nextCat;
  if (nextCat === 'online' && prevCat !== 'online') return prevCat;
  if (prevCat === 'leisure' && nextCat === 'culture') return 'culture';
  if (prevCat === 'culture' && nextCat === 'leisure') return 'culture';
  return prevCat;
}

function pickDisplayName(prevName, prevHadOnlineSuffix, nextCleanName, nextHadOnlineSuffix) {
  if (!prevName) return nextCleanName;
  // Prefer the name from a non-online-suffixed appearance (e.g. VANS over vans, The North Face, H&O, רשת KUNI, רשת מקימי)
  if (prevHadOnlineSuffix && !nextHadOnlineSuffix) return nextCleanName;
  if (!prevHadOnlineSuffix && nextHadOnlineSuffix) return prevName;
  // Prefer uppercase/titled English or longer descriptive name
  if (nextCleanName.length > prevName.length && !nextHadOnlineSuffix) return nextCleanName;
  return prevName;
}

function slugifyId(key, index) {
  const ascii = key
    .replace(/[^a-z0-9\u0590-\u05ff]+/gi, '-')
    .replace(/^-+|-+$/g, '');
  return ascii ? `store-${ascii}` : `store-${index}`;
}

function isNoiseOrLinkLine(line, walletNames) {
  if (!line) return true;
  if (/^\[.*?\]\(https?:\/\/.*?\)$/.test(line)) return true;
  if (/^https?:\/\//i.test(line)) return true;
  if (UI_NOISE.has(line.toLowerCase())) return true;
  if (line.includes('רשתות מכבדות')) return true;
  for (const wName of walletNames) {
    if (line === wName || line.startsWith(wName)) return true;
  }
  return false;
}

function buildCatalog() {
  const walletIds = new Set(WALLETS.map((w) => w.id));
  const walletNames = WALLETS.map((w) => w.name);

  if (!fs.existsSync(RAW_DIR)) {
    throw new Error(`Raw directory not found: ${RAW_DIR}`);
  }

  const rawFiles = fs
    .readdirSync(RAW_DIR)
    .filter((f) => f.endsWith('.txt'))
    .sort();

  const loadedWallets = [];
  const storeMap = new Map();
  let mergedOnlinePhysicalCount = 0;

  for (const walletDef of WALLETS) {
    const filename = `${walletDef.id}.txt`;
    if (!rawFiles.includes(filename)) continue;

    const filePath = path.join(RAW_DIR, filename);
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split(/\r?\n/).map((l) => l.trim());
    if (!lines.some(Boolean)) continue;

    loadedWallets.push(walletDef.id);
    let currentCategory = 'fashion';
    let inOnlineSection = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (isNoiseOrLinkLine(line, walletNames)) continue;

      if (SECTION_HEADERS.has(line)) {
        const mappedCat = SECTION_HEADERS.get(line);
        currentCategory = mappedCat;
        inOnlineSection = mappedCat === 'online';
        continue;
      }

      let branchChainId = null;
      for (let j = i + 1; j < lines.length; j++) {
        const nextLine = lines[j];
        if (!nextLine) continue;
        const branchMatch = nextLine.match(BRANCH_LINK_RE);
        if (branchMatch) {
          branchChainId = Number(branchMatch[2]);
        }
        break;
      }

      const hadOnlineSuffix = TRAILING_ONLINE_RE.test(line);
      const isOnlineEntry = inOnlineSection || hadOnlineSuffix;
      const isInStoreEntry = !isOnlineEntry;

      const cleanName = cleanDisplayName(line);
      const key = getMergeKey(line);
      if (!key) continue;

      let entry = storeMap.get(key);
      if (!entry) {
        entry = {
          key,
          name: cleanName,
          _hadOnlineSuffixOnly: hadOnlineSuffix,
          category: currentCategory,
          online: isOnlineEntry,
          inStore: isInStoreEntry,
          behatsdaaChainId: branchChainId || null,
          _chainIdFromPhysical: Boolean(branchChainId && !isOnlineEntry),
          wallets: [walletDef.id],
          walletChannels: {
            [walletDef.id]: { online: isOnlineEntry, inStore: isInStoreEntry },
          },
          rawVariants: new Set([line, cleanName]),
        };
        storeMap.set(key, entry);
      } else {
        const prevBoth = entry.online && entry.inStore;
        entry.name = pickDisplayName(
          entry.name,
          entry._hadOnlineSuffixOnly,
          cleanName,
          hadOnlineSuffix
        );
        if (!hadOnlineSuffix) entry._hadOnlineSuffixOnly = false;
        entry.category = pickCategory(entry.category, currentCategory);
        entry.online = entry.online || isOnlineEntry;
        entry.inStore = entry.inStore || isInStoreEntry;
        if (!prevBoth && entry.online && entry.inStore) {
          mergedOnlinePhysicalCount++;
        }
        if (
          branchChainId &&
          (!entry.behatsdaaChainId || (!isOnlineEntry && !entry._chainIdFromPhysical))
        ) {
          entry.behatsdaaChainId = branchChainId;
          entry._chainIdFromPhysical = !isOnlineEntry;
        }
        if (!entry.wallets.includes(walletDef.id)) {
          entry.wallets.push(walletDef.id);
        }
        const prevWc = entry.walletChannels[walletDef.id] || { online: false, inStore: false };
        entry.walletChannels[walletDef.id] = {
          online: prevWc.online || isOnlineEntry,
          inStore: prevWc.inStore || isInStoreEntry,
        };
        entry.rawVariants.add(line);
        entry.rawVariants.add(cleanName);
      }
    }
  }

  // Finalize store objects
  const usedIds = new Set();
  const stores = Array.from(storeMap.values()).map((entry, idx) => {
    let id = slugifyId(entry.key, idx);
    while (usedIds.has(id)) {
      id = `${id}-${idx}`;
    }
    usedIds.add(id);

    const enrichment = BRAND_ENRICHMENT[entry.name] || {};
    const aliases = new Set(enrichment.aliases || []);

    // Preserve any distinct stripped/raw variants (except identical name) in aliases for searchability
    for (const v of entry.rawVariants) {
      if (v && v !== entry.name && v !== enrichment.englishName) {
        aliases.add(v);
      }
    }
    if (entry.name.startsWith('רשת ')) {
      aliases.add(entry.name.replace(/^רשת\s+/, '').trim());
    }

    return {
      id,
      name: entry.name,
      englishName: enrichment.englishName || '',
      aliases: Array.from(aliases),
      category: entry.category,
      online: entry.online,
      inStore: entry.inStore,
      ...(entry.behatsdaaChainId ? { behatsdaaChainId: entry.behatsdaaChainId } : {}),
      wallets: entry.wallets.filter((w) => walletIds.has(w)),
      walletChannels: entry.walletChannels,
      notes: STORE_NOTES[entry.name] || '',
    };
  });

  // Sort alphabetically in Hebrew for deterministic output
  stores.sort((a, b) => a.name.localeCompare(b.name, 'he'));

  const catalog = {
    version: 9,
    isDemo: false,
    updatedAt: '2026-12-16',
    loadedWallets,
    wallets: WALLETS,
    stores,
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(catalog, null, 2) + '\n', 'utf8');

  // Stats summary
  const catCounts = {};
  const walletCounts = {};
  let multiWalletCount = 0;
  let branchLinkCount = 0;
  for (const s of stores) {
    catCounts[s.category] = (catCounts[s.category] || 0) + 1;
    for (const wid of s.wallets) {
      walletCounts[wid] = (walletCounts[wid] || 0) + 1;
    }
    if (s.wallets.length > 1) multiWalletCount++;
    if (s.behatsdaaChainId) branchLinkCount++;
  }
  console.log('Built catalogData.json successfully! (version ' + catalog.version + ')');
  console.log('Loaded wallets:', loadedWallets);
  console.log('Total unique stores:', stores.length);
  console.log('Stores with branch links:', branchLinkCount);
  console.log('Per-wallet counts:', walletCounts);
  console.log('Cross-wallet overlapping stores:', multiWalletCount);
  console.log('Online + inStore merged stores:', mergedOnlinePhysicalCount);
  console.log('Category breakdown:', catCounts);
}

buildCatalog();
