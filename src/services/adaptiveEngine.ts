import type {
  ErrorCategory,
  ErrorEntry,
  FrenchLiteracy,
  MasteryAxes,
  StationNumber,
  StudentProfile,
  UlpanStage,
} from '../types/models';

export interface ScaffoldingPolicy {
  showNikudByDefault: boolean;
  allowNikudPeek: boolean;
  showWrittenFrenchByDefault: boolean;
  allowWrittenFrenchLifeline: boolean;
  allowFrenchAudioHint: boolean;
  station: StationNumber;
}

export function averageMastery(m: MasteryAxes): number {
  const avg = (m.decoding + m.vocabulary + m.comprehension + m.expression) / 4;
  return Math.round(avg * 10) / 10;
}

export function masteryToStation(m: MasteryAxes): StationNumber {
  const avg = averageMastery(m);
  if (avg < 1.8) return 1;
  if (avg < 2.6) return 2;
  if (avg < 3.4) return 3;
  if (avg < 4.3) return 4;
  if (avg < 5.2) return 5;
  return 6;
}

/**
 * פיגומי שפה מדורגים לפי תחנת התלמיד, ובהתאמה מדויקת ליכולת הקריאה בצרפתית:
 * - דוברי צרפתית משמיעה בלבד ('spoken_only'): מקבלים תמיכה קולית בצרפתית (ללא טקסט צרפתי).
 * - קוראי צרפתית ('reads_french'): מקבלים גם הסברים כתובים וגם שמע בצרפתית.
 */
export function getScaffoldingPolicy(
  student: StudentProfile,
  isQuiz = false
): ScaffoldingPolicy {
  const station = student.currentStation;
  if (isQuiz) {
    return {
      showNikudByDefault: station <= 3 || student.inUlpan,
      allowNikudPeek: false,
      showWrittenFrenchByDefault: false,
      allowWrittenFrenchLifeline: false,
      allowFrenchAudioHint: false,
      station,
    };
  }
  const readsFr = student.frenchLiteracy === 'reads_french';
  return {
    showNikudByDefault: station <= 3 || student.inUlpan,
    allowNikudPeek: station >= 4 && !student.inUlpan,
    showWrittenFrenchByDefault: readsFr && (station <= 2 || student.inUlpan),
    allowWrittenFrenchLifeline: readsFr && (station <= 4 || student.inUlpan),
    allowFrenchAudioHint: station <= 4 || student.inUlpan,
    station,
  };
}

export const REPEAT_REWARD_MULTIPLIER = 0.25;
export const REPEAT_MIN_COINS = 3;
export const PASSAGE_NEW_BONUS_COINS = 12;
export const GATE_CHALLENGE_PASS_COINS = 50;
export const GATE_CHALLENGE_PARTICIPATION_COINS = 8;
export const GATE_TOTAL_QUESTIONS = 5;
export const GATE_PASS_THRESHOLD = 4;
export const GATE_MISSIONS_REQUIRED = 2;

export function applyRepeatMultiplier(fullReward: number, isRepeat: boolean): number {
  if (!isRepeat) return fullReward;
  return Math.max(REPEAT_MIN_COINS, Math.round(fullReward * REPEAT_REWARD_MULTIPLIER));
}

/**
 * חישוב מטבעות מאמץ שוויוני לחלוטין:
 * תלמיד ברמה 1 או תלמיד אולפן מקבל בדיוק אותו תגמול על השקעה כמו תלמיד ברמה 5!
 * תוכן חדש מקבל 100%, וחזרה על תוכן שכבר הושלם מקבלת 25% (מינימום 3 מטבעות).
 */
export function calculateFairEffortCoins(params: {
  baseCompleted: boolean;
  accuracyPercent: number;
  isFirstToday?: boolean;
  isMistakeFix?: boolean;
  activityKind?: 'standard' | 'passage';
  isRepeat?: boolean;
}): { coins: number; breakdownHe: string; isRepeat: boolean } {
  const base = params.baseCompleted ? 20 : 10;
  const effortBonus = params.accuracyPercent >= 80 ? 8 : params.accuracyPercent >= 50 ? 5 : 4;
  const passageBonus = params.activityKind === 'passage' ? PASSAGE_NEW_BONUS_COINS : 0;
  const dailyBonus = params.isFirstToday ? 10 : 0;
  const fixBonus = params.isMistakeFix ? 12 : 0;
  const rawTotal = base + effortBonus + passageBonus + dailyBonus + fixBonus;

  if (params.isRepeat) {
    const repeatCoins = applyRepeatMultiplier(rawTotal, true);
    return {
      coins: repeatCoins,
      breakdownHe: `תגמול חזרה (25%): +${repeatCoins} 🪙`,
      isRepeat: true,
    };
  }

  const parts = [`+${base} על סיום המשימה`, `+${effortBonus} על השקעה`];
  if (passageBonus > 0) parts.push(`+${passageBonus} השלמת סיפור חדש`);
  if (dailyBonus > 0) parts.push(`+${dailyBonus} כניסה יומית`);
  if (fixBonus > 0) parts.push(`+${fixBonus} אלוף התיקונים`);
  return { coins: rawTotal, breakdownHe: parts.join(' • '), isRepeat: false };
}

/**
 * עדכון הדרגתי ושקט של פרופיל 4 הצירים ללא לחץ מבחנים
 */
export function updateStealthMastery(
  current: MasteryAxes,
  axis: keyof MasteryAxes,
  isCorrect: boolean,
  itemLevel: number
): MasteryAxes {
  const prev = current[axis];
  const delta = isCorrect
    ? itemLevel >= prev
      ? 0.18
      : 0.08
    : -0.05;
  const next = Math.max(1.0, Math.min(6.0, Math.round((prev + delta) * 100) / 100));
  return {
    ...current,
    [axis]: next,
  };
}

/**
 * סופר כמה משימות חדשות (סיפורים או משחקים) השלים התלמיד בתחנה הנוכחית שלו
 */
export function countCompletedMissionsAtStation(
  student: StudentProfile,
  passages: { id: string; level: number }[]
): number {
  const station = student.currentStation;
  const passagesAtStation = passages.filter(
    (p) => p.level === station && student.completedPassages.includes(p.id)
  ).length;
  const missionPrefix = `mission:st${station}:`;
  const gameMissionsAtStation = (student.completedQuests || []).filter((q) =>
    q.startsWith(missionPrefix)
  ).length;
  return passagesAtStation + gameMissionsAtStation;
}

/**
 * בודק האם התלמיד מוכן ל"אתגר מפתח השער 🔑" לפתיחת התחנה הבאה:
 * נפתח לאחר 2 משימות חדשות בתחנה הנוכחית או בהגעה לרף השליטה של התחנה.
 */
export function isReadyForGateChallenge(
  student: StudentProfile,
  completedMissionsAtStation = 0
): boolean {
  if (student.currentStation >= 6) return false;
  if (student.gateClearedStations.includes(student.currentStation)) return false;
  if (completedMissionsAtStation >= GATE_MISSIONS_REQUIRED) return true;
  const avg = averageMastery(student.mastery);
  const nextThreshold = student.currentStation + 0.7;
  return avg >= nextThreshold;
}

/**
 * מעריך תוצאה של "אתגר מפתח השער" (5 שאלות):
 * - 4 או 5 נכונות: פותח את התחנה הבאה + בונוס חד-פעמי (50 מטבעות ונקודות).
 * - פחות מ-4: שומר על התחנה הנוכחית (לעולם לא מוריד רמה) + מטבעות השתתפות קטנים.
 */
export function evaluateGateChallengeResult(params: {
  currentStation: StationNumber;
  correctCount: number;
  alreadyCleared: boolean;
}): {
  passed: boolean;
  nextStation: StationNumber;
  coinsEarned: number;
  pointsEarned: number;
} {
  const passed = params.correctCount >= GATE_PASS_THRESHOLD;
  if (passed) {
    const nextStation = Math.min(6, params.currentStation + 1) as StationNumber;
    const reward = params.alreadyCleared ? 0 : GATE_CHALLENGE_PASS_COINS;
    return {
      passed: true,
      nextStation,
      coinsEarned: reward,
      pointsEarned: reward,
    };
  }
  return {
    passed: false,
    nextStation: params.currentStation,
    coinsEarned: GATE_CHALLENGE_PARTICIPATION_COINS,
    pointsEarned: GATE_CHALLENGE_PARTICIPATION_COINS,
  };
}

/**
 * נעילה מדורגת של סיפורים לפי תחנת התלמיד:
 * - במצב מורה / בדיקה (`unlockAll`) או במשימת מורה ייעודית או בחג פעיל — הסיפור פתוח.
 * - לתלמיד רגיל — נפתחים רק סיפורים ברמה `passageLevel <= student.currentStation`.
 */
export function isPassageUnlockedForStudent(params: {
  passageId: string;
  passageLevel: number;
  studentStation: StationNumber;
  unlockAll?: boolean;
  assignedPassageId?: string;
  activeHolidayPassageId?: string;
}): boolean {
  if (params.unlockAll) return true;
  if (params.assignedPassageId && params.assignedPassageId === params.passageId) return true;
  if (params.activeHolidayPassageId && params.activeHolidayPassageId === params.passageId) {
    return true;
  }
  return params.passageLevel <= params.studentStation;
}

/**
 * מחשב פרופיל התחלתי + קריאת צרפתית + שיוך אולפן מתוך משימת הגילוי (במיפוי שמרני ומדויק)
 */
export function evaluatePlacementQuest(params: {
  answers: { axis: keyof MasteryAxes; level: number; correct: boolean }[];
  frenchLiteracy: FrenchLiteracy;
  canReadHebrewBasic: boolean;
}): {
  mastery: MasteryAxes;
  station: StationNumber;
  frenchLiteracy: FrenchLiteracy;
  ulpanStage: UlpanStage;
  inUlpan: boolean;
} {
  if (!params.canReadHebrewBasic) {
    return {
      mastery: { decoding: 1.0, vocabulary: 1.1, comprehension: 1.0, expression: 1.0 },
      station: 1,
      frenchLiteracy: params.frenchLiteracy,
      ulpanStage: 'pre_reader',
      inUlpan: true,
    };
  }

  const axes: (keyof MasteryAxes)[] = ['decoding', 'vocabulary', 'comprehension', 'expression'];
  const result: MasteryAxes = {
    decoding: 1.5,
    vocabulary: 1.5,
    comprehension: 1.5,
    expression: 1.5,
  };

  for (const axis of axes) {
    const group = params.answers
      .filter((a) => a.axis === axis)
      .sort((a, b) => a.level - b.level);
    if (group.length === 0) continue;
    let score = 1.2;
    let missedFoundation = false;
    for (const item of group) {
      if (item.correct) {
        if (missedFoundation) {
          score = Math.max(score, Math.min(2.0, item.level - 0.5));
        } else {
          score = Math.max(score, item.level + 0.2);
        }
      } else {
        if (item.level <= 2) missedFoundation = true;
        score = Math.max(1.0, Math.min(score, item.level - 0.3));
      }
    }
    result[axis] = Math.max(1.0, Math.min(5.5, Math.round(score * 10) / 10));
  }

  const missedLevel1Decoding = params.answers.some(
    (a) => a.axis === 'decoding' && a.level === 1 && !a.correct
  );

  let ulpanStage: UlpanStage = 'none';
  let inUlpan = false;
  if (missedLevel1Decoding) {
    ulpanStage =
      result.vocabulary <= 1.8 && result.comprehension <= 1.8 ? 'pre_reader' : 'developing_olim';
    inUlpan = true;
  } else if (result.decoding >= 2.5 && result.vocabulary <= 1.9 && result.comprehension <= 1.9) {
    ulpanStage = 'technical_reader';
    inUlpan = true;
  } else if (averageMastery(result) < 2.2) {
    ulpanStage = 'developing_olim';
    inUlpan = true;
  }

  let station: StationNumber = masteryToStation(result);
  if (missedLevel1Decoding) {
    station = 1;
  } else if (result.comprehension < 2.2) {
    station = Math.min(station, 2) as StationNumber;
  } else if (result.comprehension < 3.2) {
    station = Math.min(station, 3) as StationNumber;
  }

  return {
    mastery: result,
    station,
    frenchLiteracy: params.frenchLiteracy,
    ulpanStage,
    inUlpan,
  };
}

export function createMistakeEntry(params: {
  category: ErrorCategory;
  itemId: string;
  promptNikud: string;
  expectedNikud: string;
  givenAnswer: string;
  meaningHe?: string;
  meaningFr?: string;
  now?: Date;
}): ErrorEntry {
  const now = params.now || new Date();
  const next = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  return {
    id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: params.category,
    itemId: params.itemId,
    promptNikud: params.promptNikud,
    expectedNikud: params.expectedNikud,
    givenAnswer: params.givenAnswer,
    meaningHe: params.meaningHe,
    meaningFr: params.meaningFr,
    timestamp: now.toISOString(),
    nextReviewAt: next.toISOString(),
    attempts: 1,
    resolved: false,
  };
}

export const ERROR_CATEGORY_LABELS_HE: Record<ErrorCategory, string> = {
  gutturals: 'אותיות גרוניות (ה / ח / ע / א / כ)',
  nikkud: 'דיוק תנועות וניקוד',
  prefixes: 'אותיות שימוש (ב / כ / ל / מ / ה / ו / ש)',
  false_gender: 'זכר ונקבה (מילים הפוכות מצרפתית)',
  et_connector: 'שימוש במילת היחס "אֶת" ומילות קישור',
  vocab: 'אוצר מילים וחומש',
  comprehension: 'הבנת הנקרא ומציאת הוכחה',
  israeli_phrasing: 'ניסוח ישראלי טבעי',
};
