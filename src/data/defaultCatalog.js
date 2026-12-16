import catalogData from './catalogData.json';

/**
 * Full Behazdaa taxonomy mapped across the official Behazdaa wallet store categories.
 */
export const CATEGORIES = [
  { id: 'all', label: 'הכל' },
  { id: 'fashion', label: 'אופנה ולייף סטייל' },
  { id: 'home', label: 'הכל לבית' },
  { id: 'restaurants', label: 'מסעדות ובתי קפה' },
  { id: 'food', label: 'מזון ופארם' },
  { id: 'fitness', label: 'בריאות וכושר' },
  { id: 'leisure', label: 'בילוי ופנאי' },
  { id: 'hotels', label: 'אירוח ונופש' },
  { id: 'spa', label: 'ספא וטיפולים' },
  { id: 'wine', label: 'יקבים וקולינריה' },
  { id: 'culture', label: 'תרבות' },
  { id: 'consumer', label: 'צרכנות' },
  { id: 'online', label: 'אונליין בלבד' },
  { id: 'other', label: 'אחר' },
];

export const CATEGORY_LABELS = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.label])
);

export const WALLET_COLOR_PRESETS = [
  { id: 'lime-bright', label: 'ירוק מבצע', bg: '#D5F27A', text: '#1F2B11', border: '#C0DF62' },
  { id: 'lime-soft', label: 'ירוק רשתות', bg: '#DFF794', text: '#1F2B11', border: '#CAE47A' },
  { id: 'mint-fighter', label: 'טורקיז פייטר', bg: '#9FE9CA', text: '#0F3325', border: '#82D6B3' },
  { id: 'sky-15', label: 'כחול רשתות', bg: '#9ABBF4', text: '#132242', border: '#80A5E6' },
  { id: 'navy-food', label: 'כחול מסעדות', bg: '#3B4F7D', text: '#FFFFFF', border: '#2E3F66' },
  { id: 'pale-mint', label: 'מנטה בהיר', bg: '#E4F5E9', text: '#1B3A26', border: '#CBE6D4' },
  { id: 'cream-white', label: 'לבן מזון', bg: '#FBFBF8', text: '#262C20', border: '#D7DCD0' },
];

export const DEFAULT_CATALOG = catalogData;
