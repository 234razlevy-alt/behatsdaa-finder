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

export const DEFAULT_CATALOG = catalogData;
