import type { Gender } from '../types/models';

/**
 * מנוע פנייה מגדרי מובנה מהיום הראשון:
 * מאפשר לפנות לכל תלמיד בלשון זכר ולכל תלמידה בלשון נקבה בהרחבת בית הספר.
 */
export function g(maleText: string, femaleText: string, gender: Gender = 'male'): string {
  return gender === 'female' ? femaleText : maleText;
}

export const STATION_META = [
  {
    station: 1 as const,
    name: 'שַׁעַר הַמִּלִּים',
    namePlain: 'שער המילים',
    subtitle: 'דיוק אותיות וניקוד מלא + עזרה מלאה בצרפתית',
    color: '#0F766E',
    landmark: 'שער אבן קדום ודגל בראש הגבעה',
  },
  {
    station: 2 as const,
    name: 'שְׁבִיל הַקְּרִיאָה',
    namePlain: 'שביל הקריאה',
    subtitle: 'אותיות שימוש (ב/כ/ל/מ) וטקסטים מנוקדים קצרים',
    color: '#0284C7',
    landmark: 'עצי זית ושביל מרוצף לאורך הנחל',
  },
  {
    station: 3 as const,
    name: 'עִיר הַסִּפּוּרִים',
    namePlain: 'עיר הסיפורים',
    subtitle: 'אוצר מילים יומיומי ומילות יציאת מצרים, גלגל הצלה בצרפתית',
    color: '#D97706',
    landmark: 'סמטאות האבן והשוק הצבעוני',
  },
  {
    station: 4 as const,
    name: 'גֶּשֶׁר הַהַבָּעָה',
    namePlain: 'גשר ההבעה',
    subtitle: 'מעבר לכתיב מלא + "הצץ בניקוד", מילות קישור והסקה',
    color: '#16A34A',
    landmark: 'גשר הקשתות מעל הנחל השוצף',
  },
  {
    station: 5 as const,
    name: 'שַׁעֲרֵי יְרוּשָׁלַיִם',
    namePlain: 'שערי ירושלים',
    subtitle: 'קריאה ללא ניקוד, עברית-לעברית ומשפחות שורשים',
    color: '#B45309',
    landmark: 'מגדל דוד וחומות העיר העתיקה',
  },
  {
    station: 6 as const,
    name: 'פִּסְגַּת לְשׁוֹן הַקֹּדֶשׁ',
    namePlain: 'פסגת לשון הקודש',
    subtitle: 'שליטה ישראלית מלאה בקריאה, הבנה והתנסחות',
    color: '#7C2D12',
    landmark: 'בית המדרש והתצפית אל כל הארץ',
  },
];
