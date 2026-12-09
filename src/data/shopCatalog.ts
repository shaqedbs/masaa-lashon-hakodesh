import type { Gender } from '../types/models';

export interface ShopItem {
  id: string;
  slot:
    | 'baseAvatar'
    | 'hat'
    | 'sunglasses'
    | 'scarf'
    | 'room'
    | 'powerup'
    | 'kippah'
    | 'hair'
    | 'peyot'
    | 'shirt'
    | 'tzitzit'
    | 'glasses'
    | 'accessory'
    | 'companion';
  value: string;
  title: string;
  subtitle: string;
  cost: number;
  genderTarget: 'boys' | 'girls' | 'both';
  previewImg?: string;
  badge?: string;
}

export const SHOP_ITEMS: ShopItem[] = [
  // --- בחירת מראה בסיסי מאויר (חינם מראש לבחירת הילד!) ---
  {
    id: 'av-base-1',
    slot: 'baseAvatar',
    value: 'base-1',
    title: 'דמות קלאסית • כיפה סרוגה כחולה',
    subtitle: 'שיער חום מסודר, כיפה סרוגה כחולה וחולצת תכלת',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-1.webp',
  },
  {
    id: 'av-base-2',
    slot: 'baseAvatar',
    value: 'base-2',
    title: 'מתולתל שמח • כיפת ירושלים זהב',
    subtitle: 'תלתלים כהים, כיפה סרוגה בדוגמת ירושלים וחולצת טורקיז',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-2.webp',
  },
  {
    id: 'av-base-3',
    slot: 'baseAvatar',
    value: 'base-3',
    title: 'מראה תלמיד חכם • כיפת קטיפה שחורה',
    subtitle: 'כיפת קטיפה מהודרת וחולצה מכופתרת בהירה',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-3.webp',
  },
  {
    id: 'av-base-4',
    slot: 'baseAvatar',
    value: 'base-4',
    title: 'כיפת נחמן סרוגה לבנה • חולצת זית',
    subtitle: 'כיפת נחמן סרוגה לבנה עם פונפון קטן ומראה שמח',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-4.webp',
  },
  {
    id: 'av-base-5',
    slot: 'baseAvatar',
    value: 'base-5',
    title: 'סגנון מטיילים • כיפה ירוקה וחולצת נייבי',
    subtitle: 'כיפה סרוגה ירוקה בגוון ארץ ישראל וחולצה כהה',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-5.webp',
  },
  {
    id: 'av-base-6',
    slot: 'baseAvatar',
    value: 'base-6',
    title: 'ספורט וצבע • כיפת פסים טורקיז',
    subtitle: 'שיער בהיר, כיפת פסים ספורט וחולצת פולו לבנה-כחולה',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-6.webp',
  },

  // --- כובעים אמיתיים המתלבשים על הדמות (מטבעות מאמץ מדורגים) ---
  {
    id: 'wear-hat-none',
    slot: 'hat',
    value: 'none',
    title: 'בלי כובע (עם הכיפה)',
    subtitle: 'הכיפה גלויה בבירור',
    cost: 0,
    genderTarget: 'both',
  },
  {
    id: 'wear-hat-tembel',
    slot: 'hat',
    value: 'hat-tembel',
    title: 'כובע טמבל ישראלי (כחול-לבן)',
    subtitle: 'סמל הטיולים והשדה של ארץ ישראל',
    cost: 240,
    genderTarget: 'both',
    previewImg: '/images/wearables/hat-tembel.png',
    badge: 'ישראלי',
  },
  {
    id: 'wear-hat-explorer',
    slot: 'hat',
    value: 'hat-explorer',
    title: 'כובע חוקר ספארי',
    subtitle: 'לחוקרים צעירים בגליל ובהרי יהודה',
    cost: 280,
    genderTarget: 'both',
    previewImg: '/images/wearables/hat-explorer.png',
    badge: 'הרפתקה',
  },
  {
    id: 'wear-hat-winter',
    slot: 'hat',
    value: 'hat-winter',
    title: 'כובע צמר חורפי עם פונפון',
    subtitle: 'מחמם וכיפי לימי החורף הגשומים',
    cost: 320,
    genderTarget: 'both',
    previewImg: '/images/wearables/hat-winter.png',
    badge: 'חורף',
  },

  // --- משקפי שמש המתלבשים ישירות על העיניים ---
  {
    id: 'wear-shades-none',
    slot: 'sunglasses',
    value: 'none',
    title: 'ללא משקפי שמש',
    subtitle: 'מראה נקי ויומיומי',
    cost: 0,
    genderTarget: 'both',
  },
  {
    id: 'wear-shades-round',
    slot: 'sunglasses',
    value: 'shades-round',
    title: 'משקפי שמש עגולים (זהב ודבש)',
    subtitle: 'סטייל רטרו מרשים ומאוזן',
    cost: 200,
    genderTarget: 'both',
    previewImg: '/images/wearables/shades-round.png',
  },
  {
    id: 'wear-shades-aviator',
    slot: 'sunglasses',
    value: 'shades-aviator',
    title: 'משקפי שמש טייסים קלאסיים',
    subtitle: 'מסגרת זהב ועדשות טורקיז כהות',
    cost: 220,
    genderTarget: 'both',
    previewImg: '/images/wearables/shades-aviator.png',
    badge: 'פופולרי',
  },
  {
    id: 'wear-shades-sport',
    slot: 'sunglasses',
    value: 'shades-sport',
    title: 'משקפי ספורט כחולים זוהרים',
    subtitle: 'מראה אנרגטי לטיולים ולשטח',
    cost: 260,
    genderTarget: 'both',
    previewImg: '/images/wearables/shades-sport.png',
  },

  // --- צעיפים סרוגים המתלבשים סביב הצוואר ---
  {
    id: 'wear-scarf-none',
    slot: 'scarf',
    value: 'none',
    title: 'ללא צעיף',
    subtitle: 'צווארון פתוח לקיץ',
    cost: 0,
    genderTarget: 'both',
  },
  {
    id: 'wear-scarf-blue',
    slot: 'scarf',
    value: 'scarf-blue',
    title: 'צעיף צמר כחול-לבן סרוג',
    subtitle: 'צעיף חורפי חמים בצבעי הדגל',
    cost: 180,
    genderTarget: 'both',
    previewImg: '/images/wearables/scarf-blue.png',
  },
  {
    id: 'wear-scarf-gold',
    slot: 'scarf',
    value: 'scarf-gold',
    title: 'צעיף בורדו וזהב חגיגי',
    subtitle: 'צעיף סרוג עשיר לשבת חורף',
    cost: 220,
    genderTarget: 'both',
    previewImg: '/images/wearables/scarf-gold.png',
    badge: 'מהודר',
  },
  {
    id: 'wear-scarf-forest',
    slot: 'scarf',
    value: 'scarf-forest',
    title: 'צעיף סיירים יער-זית ונייבי',
    subtitle: 'צעיף מטיילים חם ונעים לטיולים',
    cost: 250,
    genderTarget: 'both',
    previewImg: '/images/wearables/scarf-forest.png',
  },

  // --- רקעי נוף ארץ ישראל ---
  {
    id: 'room-jerusalem',
    slot: 'room',
    value: 'jerusalem-window',
    title: 'רקע ירושלים של זהב',
    subtitle: 'חומות ירושלים ושמי תכלת חמימים',
    cost: 0,
    genderTarget: 'both',
  },
  {
    id: 'room-galilee',
    slot: 'room',
    value: 'galilee-window',
    title: 'רקע אגם החולה והגליל',
    subtitle: 'ציפורים נודדות ונוף ירוק מרענן',
    cost: 200,
    genderTarget: 'both',
  },
  {
    id: 'room-sea',
    slot: 'room',
    value: 'mediterranean-window',
    title: 'רקע חוף הים התיכון',
    subtitle: 'גלים כחולים ואוויר ים צלול',
    cost: 240,
    genderTarget: 'both',
  },

  // --- כלי עזר שימושיים לתרגול ---
  {
    id: 'pwr-freeze',
    slot: 'powerup',
    value: 'freezeTimer',
    title: 'כרטיס "עצור רגע"',
    subtitle: 'מוסיף זמן רגוע או מבטל לחץ שעון במשימה',
    cost: 90,
    genderTarget: 'both',
  },
  {
    id: 'pwr-lens',
    slot: 'powerup',
    value: 'nikudLens',
    title: 'זכוכית מגדלת לניקוד',
    subtitle: 'חושפת ניקוד ושורש מילה ברמות הגבוהות',
    cost: 90,
    genderTarget: 'both',
  },
];

export function filterCatalogByGender(gender: Gender): ShopItem[] {
  const target = gender === 'female' ? 'girls' : 'boys';
  return SHOP_ITEMS.filter((item) => item.genderTarget === 'both' || item.genderTarget === target);
}
