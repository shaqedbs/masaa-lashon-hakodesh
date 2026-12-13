import { HebrewCalendar, HDate, Sedra, flags } from '@hebcal/core';
import type { HolidayKey } from '../types/models';

export interface HebrewDayInfo {
  isoDate: string;
  hebrewDateStr: string;
  hebrewYear: number;
  parashaHe: string;
  isShabbat: boolean;
  isYomTov: boolean;
  isStreakFrozenDay: boolean; // מגן שבת וחג
  holidayNamesHe: string[];
}

export interface ActiveHolidayPrep {
  holidayKey: HolidayKey;
  titleHe: string;
  passageId: string;
  hebrewDateLabel: string;
  daysUntil: number;
  isTodayHoliday: boolean;
  sourceNote: string;
}

export interface MultiYearHolidayRow {
  hebrewYear: number;
  hebrewYearStr: string;
  items: {
    holidayKey: HolidayKey;
    titleHe: string;
    gregorianDate: string;
    hebrewDateStr: string;
    prepStartDate: string;
  }[];
}

const HEBREW_NUM_MAP: Record<number, string> = {
  1: 'א׳', 2: 'ב׳', 3: 'ג׳', 4: 'ד׳', 5: 'ה׳', 6: 'ו׳', 7: 'ז׳', 8: 'ח׳', 9: 'ט׳',
  10: 'י׳', 11: 'י״א', 12: 'י״ב', 13: 'י״ג', 14: 'י״ד', 15: 'ט״ו', 16: 'ט״ז', 17: 'י״ז',
  18: 'י״ח', 19: 'י״ט', 20: 'כ׳', 21: 'כ״א', 22: 'כ״ב', 23: 'כ״ג', 24: 'כ״ד', 25: 'כ״ה',
  26: 'כ״ו', 27: 'כ״ז', 28: 'כ״ח', 29: 'כ״ט', 30: 'ל׳',
};

const HOLIDAY_META: Record<HolidayKey, { titleHe: string; passageId: string; sourceNote: string }> = {
  rosh_hashanah: {
    titleHe: 'הכנה לראש השנה (יום דין ושופר)',
    passageId: 'pas-hol-rosh-hashanah',
    sourceNote: 'פניני הלכה ימים נוראים',
  },
  yom_kippur: {
    titleHe: 'הכנה ליום הכיפורים (תשובה וסליחה)',
    passageId: 'pas-hol-yom-kippur',
    sourceNote: 'פניני הלכה ימים נוראים',
  },
  sukkot: {
    titleHe: 'הכנה לסוכות, ארבעת המינים ושמיני עצרת',
    passageId: 'pas-hol-sukkot',
    sourceNote: 'פניני הלכה סוכות ומועדים',
  },
  chanukah: {
    titleHe: 'הכנה לחנוכה (פרסום הנס ודיני הדלקה)',
    passageId: 'pas-hol-chanukah',
    sourceNote: 'פניני הלכה זמנים פרק י״ב',
  },
  tu_bishvat: {
    titleHe: 'הכנה לט״ו בשבט (ראש השנה לאילנות)',
    passageId: 'pas-hol-tubishvat',
    sourceNote: 'פניני הלכה זמנים פרק י״ד',
  },
  purim: {
    titleHe: 'הכנה לפורים (ארבע מצוות הפורים)',
    passageId: 'pas-hol-purim',
    sourceNote: 'פניני הלכה זמנים פרק ט״ז',
  },
  pesach: {
    titleHe: 'הכנה לפסח (ליל הסדר ומצוות החירות)',
    passageId: 'pas-hol-pesach',
    sourceNote: 'פניני הלכה פסח פרק ט״ז',
  },
  yom_haatzmaut: {
    titleHe: 'הכנה ליום העצמאות (הודאה ושמחה)',
    passageId: 'pas-hol-atzmaut',
    sourceNote: 'פניני הלכה זמנים פרק ד׳',
  },
  shavuot: {
    titleHe: 'הכנה לשבועות (מתן תורה והביכורים)',
    passageId: 'pas-hol-shavuot',
    sourceNote: 'פניני הלכה מועדים י״ג',
  },
};

export function getHolidayMeta(holidayKey: HolidayKey): {
  titleHe: string;
  passageId: string;
  sourceNote: string;
} {
  return HOLIDAY_META[holidayKey];
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}

function diffDays(target: Date, base: Date): number {
  const t = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  const b = Date.UTC(base.getFullYear(), base.getMonth(), base.getDate());
  return Math.round((t - b) / (1000 * 60 * 60 * 24));
}

function formatGematriyaNumber(num: number): string {
  if (HEBREW_NUM_MAP[num]) return HEBREW_NUM_MAP[num];
  return String(num);
}

function formatHebrewYear(hyear: number): string {
  const thousands = Math.floor(hyear / 1000);
  const rem = hyear % 1000;
  const hundredsMap: Record<number, string> = {
    700: 'תש',
    800: 'תת',
  };
  const h = Math.floor(rem / 100) * 100;
  const tens = Math.floor((rem % 100) / 10) * 10;
  const ones = rem % 10;
  const tensLetters: Record<number, string> = {
    10: 'י', 20: 'כ', 30: 'ל', 40: 'מ', 50: 'נ', 60: 'ס', 70: 'ע', 80: 'פ', 90: 'צ',
  };
  const onesLetters: Record<number, string> = {
    1: 'א', 2: 'ב', 3: 'ג', 4: 'ד', 5: 'ה', 6: 'ו', 7: 'ז', 8: 'ח', 9: 'ט',
  };
  let str = (hundredsMap[h] || (thousands >= 5 ? 'תש' : '')) + (tensLetters[tens] || '') + (onesLetters[ones] || '');
  if (str.length >= 2) {
    str = str.slice(0, -1) + '״' + str.slice(-1);
  }
  return str || String(hyear);
}

function mapEventDescToHolidayKey(desc: string): HolidayKey | null {
  if (desc.startsWith('Rosh Hashana')) return 'rosh_hashanah';
  if (desc.startsWith('Yom Kippur')) return 'yom_kippur';
  if (desc.startsWith('Sukkot') || desc.startsWith('Shmini Atzeret') || desc.startsWith('Simchat Torah')) {
    return 'sukkot';
  }
  if (desc.startsWith('Chanukah')) return 'chanukah';
  if (desc.startsWith('Tu BiShvat')) return 'tu_bishvat';
  if (desc.startsWith('Purim')) return 'purim';
  if (desc.startsWith('Pesach')) return 'pesach';
  if (desc.startsWith("Yom HaAtzma'ut")) return 'yom_haatzmaut';
  if (desc.startsWith('Shavuot')) return 'shavuot';
  return null;
}

export function getHebrewDayInfo(date: Date = new Date()): HebrewDayInfo {
  const localDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const hd = new HDate(localDay);
  const events = HebrewCalendar.calendar({
    start: localDay,
    end: localDay,
    il: true,
    sedrot: false,
    candlelighting: false,
  });

  const isShabbat = localDay.getDay() === 6;
  let isYomTov = false;
  const holidayNamesHe: string[] = [];

  for (const ev of events) {
    const mask = ev.getFlags();
    if ((mask & flags.CHAG) !== 0) {
      isYomTov = true;
    }
    const he = ev.render('he');
    if (he && !holidayNamesHe.includes(he)) {
      holidayNamesHe.push(he);
    }
  }

  // Parasha for this week in Israel
  let parashaHe = '';
  try {
    const sedra = new Sedra(hd.getFullYear(), true);
    const saturday = addDays(localDay, (6 - localDay.getDay() + 7) % 7);
    const parasha = sedra.lookup(new HDate(saturday));
    if (parasha?.parsha?.length) {
      parashaHe = parasha.parsha
        .map((p) => {
          const evList = HebrewCalendar.calendar({
            start: saturday,
            end: saturday,
            il: true,
            sedrot: true,
          });
          const found = evList.find((e) => e.getDesc().includes(p));
          return found ? found.render('he') : p;
        })
        .join(' - ');
    }
  } catch {
    parashaHe = '';
  }

  const monthNamesHe: Record<number, string> = {
    1: 'ניסן', 2: 'אייר', 3: 'סיוון', 4: 'תמוז', 5: 'אב', 6: 'אלול',
    7: 'תשרי', 8: 'חשוון', 9: 'כסלו', 10: 'טבת', 11: 'שבט',
    12: hd.isLeapYear() ? 'אדר א׳' : 'אדר',
    13: 'אדר ב׳',
  };

  const dayStr = formatGematriyaNumber(hd.getDate());
  const monthStr = monthNamesHe[hd.getMonth()] || hd.getMonthName();
  const yearStr = formatHebrewYear(hd.getFullYear());

  return {
    isoDate: toIsoDate(localDay),
    hebrewDateStr: `${dayStr} ב${monthStr} ${yearStr}`,
    hebrewYear: hd.getFullYear(),
    parashaHe: parashaHe || 'פרשת השבוע',
    isShabbat,
    isYomTov,
    isStreakFrozenDay: isShabbat || isYomTov,
    holidayNamesHe,
  };
}

interface HolidayAnchor {
  holidayKey: HolidayKey;
  startDate: Date;
  endDate: Date;
  hebrewDateLabel: string;
}

function getHolidayAnchorsAround(baseDate: Date): HolidayAnchor[] {
  const start = addDays(baseDate, -20);
  const end = addDays(baseDate, 60);
  const events = HebrewCalendar.calendar({
    start,
    end,
    il: true,
    sedrot: false,
    candlelighting: false,
  });

  const grouped = new Map<string, { holidayKey: HolidayKey; dates: Date[]; label: string }>();

  for (const ev of events) {
    const desc = ev.getDesc();
    if (desc.includes('Shushan') || desc.includes('Katan') || desc.includes('Sheni')) continue;
    const hKey = mapEventDescToHolidayKey(desc);
    if (!hKey) continue;
    const gDate = ev.getDate().greg();
    const hYear = ev.getDate().getFullYear();
    const bucketKey = `${hKey}-${hYear}`;
    const existing = grouped.get(bucketKey);
    if (!existing) {
      grouped.set(bucketKey, {
        holidayKey: hKey,
        dates: [gDate],
        label: getHebrewDayInfo(gDate).hebrewDateStr,
      });
    } else {
      existing.dates.push(gDate);
    }
  }

  const anchors: HolidayAnchor[] = [];
  for (const val of grouped.values()) {
    val.dates.sort((a, b) => a.getTime() - b.getTime());
    anchors.push({
      holidayKey: val.holidayKey,
      startDate: val.dates[0],
      endDate: val.dates[val.dates.length - 1],
      hebrewDateLabel: val.label,
    });
  }
  anchors.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  return anchors;
}

/**
 * מנוע הכנה לחגים (14 ימים לפני כל חג + רצף חגי תשרי):
 * מתחיל שבועיים לפני ראש השנה, וממשיך אוטומטית ליום הכיפורים ולסוכות עם סיום כל חג
 * או מיד כשהתלמיד משלים את משימת החג הנוכחית.
 */
export function getActiveHolidayPrep(
  date: Date = new Date(),
  completedHolidays: HolidayKey[] = []
): ActiveHolidayPrep | null {
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const anchors = getHolidayAnchorsAround(today);

  // Filter holidays whose window [startDate - 14 days, endDate] covers today
  const inWindow = anchors.filter((a) => {
    const dToStart = diffDays(a.startDate, today);
    const dToEnd = diffDays(a.endDate, today);
    return dToStart <= 14 && dToEnd >= 0;
  });

  if (inWindow.length === 0) return null;

  // Prefer earliest holiday not yet completed (enforces Tishrei sequential flow: RH -> YK -> Sukkot)
  const chosen =
    inWindow.find((a) => !completedHolidays.includes(a.holidayKey)) ||
    inWindow[0];

  const meta = HOLIDAY_META[chosen.holidayKey];
  const daysUntil = Math.max(0, diffDays(chosen.startDate, today));
  const isTodayHoliday = diffDays(chosen.startDate, today) <= 0 && diffDays(chosen.endDate, today) >= 0;

  return {
    holidayKey: chosen.holidayKey,
    titleHe: meta.titleHe,
    passageId: meta.passageId,
    hebrewDateLabel: chosen.hebrewDateLabel,
    daysUntil,
    isTodayHoliday,
    sourceNote: meta.sourceNote,
  };
}

/**
 * בודק האם רצף הימים של התלמיד מוגן (מגן שבת וחג אוטומטי):
 * אם בין יום התרגול האחרון להיום היו רק שבתות ו/או ימי טובים — הרצף נשמר!
 */
export function isStreakProtectedSince(lastPracticeIso: string, todayDate: Date = new Date()): boolean {
  if (!lastPracticeIso) return false;
  const [y, m, d] = lastPracticeIso.split('-').map(Number);
  const last = new Date(y, m - 1, d);
  const today = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  const gap = diffDays(today, last);
  if (gap <= 1) return true;
  if (gap > 6) return false; // More than 6 days without practicing even with Chagim

  // Check every missed day strictly between last+1 and today-1
  for (let i = 1; i < gap; i++) {
    const mid = addDays(last, i);
    const info = getHebrewDayInfo(mid);
    if (!info.isStreakFrozenDay) {
      return false;
    }
  }
  return true;
}

/**
 * הפקת לוח חגים ומועדים ל-6 שנים קדימה (תשפ"ז–תשצ"ב) לבית הספר ולתכנון המורה
 */
export function getMultiYearHolidaySchedule(startGregYear = 2026, years = 6): MultiYearHolidayRow[] {
  const rows: MultiYearHolidayRow[] = [];
  const startHYear = new HDate(new Date(startGregYear, 8, 15)).getFullYear();

  for (let i = 0; i < years; i++) {
    const hYear = startHYear + i;
    const events = HebrewCalendar.calendar({
      year: hYear,
      isHebrewYear: true,
      il: true,
      sedrot: false,
      candlelighting: false,
    });

    const seen = new Set<HolidayKey>();
    const items: MultiYearHolidayRow['items'] = [];

    for (const ev of events) {
      const desc = ev.getDesc();
      if (desc.includes('Shushan') || desc.includes('Katan')) continue;
      const hKey = mapEventDescToHolidayKey(desc);
      if (!hKey || seen.has(hKey)) continue;
      seen.add(hKey);

      const gDate = ev.getDate().greg();
      const prepStart = addDays(gDate, -14);
      items.push({
        holidayKey: hKey,
        titleHe: HOLIDAY_META[hKey].titleHe.replace('הכנה ל', ''),
        gregorianDate: toIsoDate(gDate),
        hebrewDateStr: getHebrewDayInfo(gDate).hebrewDateStr,
        prepStartDate: toIsoDate(prepStart),
      });
    }

    rows.push({
      hebrewYear: hYear,
      hebrewYearStr: formatHebrewYear(hYear),
      items,
    });
  }

  return rows;
}
