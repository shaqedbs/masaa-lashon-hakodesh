/**
 * מילון מרכזי להחרגות הגייה של ההקראה (TTS).
 *
 * מנוע ההקראה מתעלם מהניקוד ומנחש הגייה, ולכן מילים מסוימות נשמעות לא נכון.
 * כדי לתקן: מוסיפים שורה כאן, ואז מריצים `npm run audio:generate`.
 * הסקריפט יפיק מחדש רק קובצי שמע שהטקסט שלהם השתנה (ראו scripts/tts-hashes.json).
 */

/**
 * 1) החרגות לפי מילה/ביטוי — חלות בכל מקום באפליקציה ובכל קובצי השמע.
 *    מפתח: המילה כפי שהיא כתובה בנתונים (עדיף עם ניקוד, בדיוק כמו בטקסט).
 *    ערך: איות פונטי מנוקד שמנוע ההקראה יקרא נכון.
 *    דוגמה (מוסבר, לא פעיל):  'מילה': 'מִילָּה',
 */
export const PRONUNCIATION_OVERRIDES: Record<string, string> = {};

/**
 * 2) החרגות לפי מזהה פריט — מחליפות את כל הטקסט המוקרא של פריט אחד
 *    (למשל מזהה מילה 'shemot-01', או משפט בקטע 'pas-winter-1_p0_s2').
 *    דוגמה (מוסבר, לא פעיל):  'shemot-01': 'טֶקְסְט פוֹנֶטִי',
 */
export const ITEM_SPEECH_OVERRIDES: Record<string, string> = {};

const HEB = '\\u05D0-\\u05EA\\u05B0-\\u05C7';

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** מחליף מילים/ביטויים מהמילון, רק כשהם עומדים בפני עצמם (לא בתוך מילה ארוכה יותר). */
export function applyPronunciationOverrides(input: string): string {
  let out = input;
  const keys = Object.keys(PRONUNCIATION_OVERRIDES).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (!key) continue;
    const re = new RegExp(`(?<![${HEB}])${escapeRegExp(key)}(?![${HEB}])`, 'g');
    out = out.replace(re, PRONUNCIATION_OVERRIDES[key]);
  }
  return out;
}

/** החרגה לפי מזהה פריט (אם קיימת), אחרת הטקסט המקורי. */
export function applyItemSpeechOverride(id: string, text: string): string {
  return ITEM_SPEECH_OVERRIDES[id] ?? text;
}
