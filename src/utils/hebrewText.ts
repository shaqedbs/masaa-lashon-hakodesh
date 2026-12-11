import { applyPronunciationOverrides } from '../data/pronunciationOverrides.ts';

/**
 * הסרת סימני ניקוד וטעמים ממחרוזת עברית
 */
export function stripNikud(input: string): string {
  return input.replace(/[\u0591-\u05C7]/g, '');
}

/**
 * פיצול פסקה למשפטים אמיתיים מבלי לפרק שורשים כמו ש.מ.ר או קיצורים.
 */
export function splitSentences(paragraph: string): string[] {
  const trimmed = paragraph.trim();
  if (!trimmed) return [];
  return trimmed
    .split(/(?<=[.!?]["״']?)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * ניקוי והכנת טקסט עברי מנוקד להגייה מדויקת במנוע הדיבור
 */
export function cleanHebrewForTTS(input: string): string {
  let out = applyPronunciationOverrides(input)
    .replace(/\[\d+\]/g, '')
    .replace(/([בלמכהו]?)[ה]['׳](?=\s|$|[.,!?:;])/g, '$1הַשֵּׁם')
    .replace(/ט״ו/g, 'טוּ')
    .replace(/בְּה׳\s+בְּאִיָּר/g, 'בְּהֵא בְּאִיָּר')
    .replace(/בְּו׳\s+בְּסִיוָן/g, 'בְּוָו בְּסִיוָן')
    .replace(/בְּי׳\s+בְּתִשְׁרֵי/g, 'בְּיוּד בְּתִשְׁרֵי')
    .replace(/בְּכִתָּה\s+ב['׳]/g, 'בְּכִתָּה בֵּית')
    .replace(/בְּכִתָּה\s+ד['׳]/g, 'בְּכִתָּה דָּלֶת')
    .replace(/ש\.מ\.ר/g, 'שִׁין מֵם רֵישׁ')
    .replace(/ש\.מ\.ע/g, 'שִׁין מֵם עַיִן')
    .replace(/[״"]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return out;
}

/**
 * חלוקה בטוחה לקטעים קצרים (< 170 תווים) לנקודת קצה של TTS
 */
export function splitIntoTTSChunks(text: string, maxLen = 170): string[] {
  const clean = cleanHebrewForTTS(text);
  if (clean.length <= maxLen) return [clean];

  const chunks: string[] = [];
  let remaining = clean;
  while (remaining.length > maxLen) {
    let sliceIdx = remaining.lastIndexOf(',', maxLen);
    if (sliceIdx < maxLen * 0.4) {
      sliceIdx = remaining.lastIndexOf(' ', maxLen);
    }
    if (sliceIdx <= 0) sliceIdx = maxLen;
    chunks.push(remaining.slice(0, sliceIdx + 1).trim());
    remaining = remaining.slice(sliceIdx + 1).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}
