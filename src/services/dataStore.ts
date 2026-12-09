import type {
  AppDatabase,
  AudioPrefs,
  AvatarConfig,
  ChumashName,
  Classroom,
  ClassNumber,
  ErrorEntry,
  FrenchLiteracy,
  Gender,
  GradeLevel,
  HolidayKey,
  MasteryAxes,
  StationNumber,
  StudentProfile,
  TeacherAssignment,
  TeacherVoucherDefinition,
  TimeInIsrael,
  UlpanBonusAssignment,
  UlpanCoordinationNote,
  UlpanGroup,
  UlpanStage,
} from '../types/models';
import {
  calculateFairEffortCoins,
  createMistakeEntry,
  masteryToStation,
  updateStealthMastery,
} from './adaptiveEngine';
import { isStreakProtectedSince, toIsoDate } from './hebrewCalendar';

const STORAGE_KEY = 'masaa_lashon_v2';

export function hashPin(pin: string): string {
  let h = 5381;
  const salted = `mlh-tatmad:${pin.trim()}`;
  for (let i = 0; i < salted.length; i++) {
    h = ((h << 5) + h) ^ salted.charCodeAt(i);
  }
  return `pin_${(h >>> 0).toString(16)}`;
}

export const SYMBOL_PIN_OPTIONS = [
  { id: 'crown', label: 'כתר', emoji: '👑' },
  { id: 'book', label: 'ספר', emoji: '📖' },
  { id: 'bird', label: 'דוכיפת', emoji: '🐦' },
  { id: 'star', label: 'כוכב', emoji: '⭐' },
  { id: 'tree', label: 'זית', emoji: '🌿' },
  { id: 'candle', label: 'נר', emoji: '🕯️' },
];

export const DEFAULT_BOYS_AVATAR: AvatarConfig = {
  gender: 'male',
  skinTone: '#F6D2B5',
  hairColor: '#4A3222',
  hairStyle: 'short-neat',
  peyot: 'none',
  kippah: 'seruga-blue',
  shirt: 'blue-polo',
  tzitzitOut: true,
  glasses: 'none',
  accessory: 'none',
  companion: 'hoopoe',
  roomTheme: 'jerusalem-window',
};

export const DEFAULT_AUDIO_PREFS: AudioPrefs = {
  voiceTone: 'clear',
  voicePack: 'default',
  speed: 0.95,
  quietMode: false,
};

function defaultChumashForGrade(grade: GradeLevel): ChumashName {
  if (grade === 'א' || grade === 'ב') return 'שמות';
  if (grade === 'ג') return 'ויקרא';
  if (grade === 'ה') return 'במדבר';
  return 'דברים';
}

function buildSeedDatabase(): AppDatabase {
  const today = new Date();
  const todayIso = toIsoDate(today);
  const yesterdayIso = toIsoDate(new Date(today.getTime() - 86400000));
  const fourDaysAgoIso = toIsoDate(new Date(today.getTime() - 4 * 86400000));
  const nextReview = new Date(today.getTime() + 2 * 86400000).toISOString();

  const schoolId = 'school-tatmad-1';
  const teacherId = 'teacher-1';
  const ulpanTeacherId = 'teacher-ulpan-1';

  const classrooms: Classroom[] = [
    {
      id: 'class-b1',
      schoolId,
      code: 'B1',
      grade: 'ב',
      classNumber: 1,
      genderTrack: 'boys',
      chumash: 'שמות',
      teacherId,
      enabled: true,
    },
    {
      id: 'class-d1',
      schoolId,
      code: 'D1',
      grade: 'ד',
      classNumber: 1,
      genderTrack: 'boys',
      chumash: 'דברים',
      teacherId,
      enabled: true,
    },
  ];

  const ulpanGroups: UlpanGroup[] = [
    {
      id: 'grp-alefbet',
      schoolId,
      name: 'קבוצת צעד ראשון (אלף-בית ודיבור)',
      stage: 'pre_reader',
      description: 'לעולים חדשים שלומדים עכשיו להכיר את האותיות והתנועות הראשונות בחוברות האולפן',
      studentIds: ['stu-refael'],
    },
    {
      id: 'grp-tech',
      schoolId,
      name: 'קבוצת קריאה להבנה (עולים 6–36 חודשים)',
      stage: 'technical_reader',
      description: 'לתלמידים שכבר מפענחים קריאה טכנית בעברית ובונים אוצר מילים והבנת משמעות',
      studentIds: ['stu-eliyahu', 'stu-noam'],
    },
  ];

  const students: StudentProfile[] = [
    {
      id: 'stu-refael',
      classId: 'class-b1',
      name: 'רָפָאֵל מָרְצִיאָנוֹ',
      gender: 'male',
      pinHash: hashPin('1234'),
      pinType: 'digits',
      ageSkin: 'young',
      frenchLiteracy: 'spoken_only',
      ulpanStage: 'pre_reader',
      timeInIsrael: 'under_6m',
      inUlpan: true,
      ulpanGroupId: 'grp-alefbet',
      avatar: {
        ...DEFAULT_BOYS_AVATAR,
        kippah: 'seruga-green',
        shirt: 'teal-sport',
        accessory: 'flag',
      },
      ownedItemIds: ['kip-seruga-blue', 'kip-seruga-green', 'hair-short', 'peyot-none', 'shirt-polo', 'shirt-teal', 'tzitzit-out', 'acc-none', 'acc-flag', 'comp-hoopoe', 'room-jerusalem'],
      powerUps: { freezeTimer: 2, nikudLens: 1 },
      effortCoins: 55,
      totalEffortPoints: 90,
      streakDays: 3,
      lastPracticeDate: yesterdayIso,
      placementCompleted: true,
      mastery: { decoding: 1.0, vocabulary: 1.1, comprehension: 1.0, expression: 1.0 },
      currentStation: 1,
      gateClearedStations: [],
      errorLog: [],
      completedPassages: [],
      completedQuests: [],
      completedHolidays: [],
      audioPrefs: { ...DEFAULT_AUDIO_PREFS, speed: 0.82 },
      vouchersRedeemed: [],
      recentActivityDates: [yesterdayIso],
    },
    {
      id: 'stu-noam',
      classId: 'class-b1',
      name: 'נוֹעַם לֵוִי',
      gender: 'male',
      pinHash: hashPin('1234'),
      pinType: 'digits',
      ageSkin: 'young',
      frenchLiteracy: 'reads_french',
      ulpanStage: 'developing_olim',
      timeInIsrael: '1y_to_3y',
      inUlpan: true,
      ulpanGroupId: 'grp-tech',
      avatar: {
        ...DEFAULT_BOYS_AVATAR,
        kippah: 'seruga-blue',
        peyot: 'short',
        tzitzitOut: true,
        accessory: 'chumash',
      },
      ownedItemIds: ['kip-seruga-blue', 'hair-short', 'peyot-none', 'peyot-short', 'shirt-polo', 'tzitzit-out', 'acc-none', 'acc-chumash', 'comp-hoopoe', 'room-jerusalem'],
      powerUps: { freezeTimer: 1, nikudLens: 1 },
      effortCoins: 85,
      totalEffortPoints: 145,
      streakDays: 4,
      lastPracticeDate: yesterdayIso,
      placementCompleted: true,
      mastery: { decoding: 1.8, vocabulary: 1.4, comprehension: 1.6, expression: 1.3 },
      currentStation: 1,
      gateClearedStations: [],
      errorLog: [
        {
          id: 'err-seed-1',
          category: 'gutturals',
          itemId: 'rd-01',
          promptNikud: 'הַשְּׁכֵנָה הֵכִינָה כּוֹס ___ חַם בַּבֹּקֶר.',
          expectedNikud: 'חָלָב',
          givenAnswer: 'כֶּלֶב',
          meaningHe: 'משקה לבן (חָלָב ב-ח׳)',
          meaningFr: 'du lait',
          timestamp: yesterdayIso,
          nextReviewAt: today.toISOString(),
          attempts: 1,
          resolved: false,
        },
        {
          id: 'err-seed-2',
          category: 'nikkud',
          itemId: 'rd-03',
          promptNikud: 'הַתַּלְמִיד קָרָא ___ מְעַנְיֵן בַּסִּפְרִיָּה.',
          expectedNikud: 'סֵפֶר',
          givenAnswer: 'סַפָּר',
          meaningHe: 'סֵפֶר (E-E) לעומת סַפָּר (A-A)',
          meaningFr: 'un livre',
          timestamp: yesterdayIso,
          nextReviewAt: today.toISOString(),
          attempts: 1,
          resolved: false,
        },
      ],
      completedPassages: ['pas-winter-1'],
      completedQuests: [],
      completedHolidays: [],
      audioPrefs: { ...DEFAULT_AUDIO_PREFS, speed: 0.82 },
      vouchersRedeemed: [],
      recentActivityDates: [fourDaysAgoIso, yesterdayIso],
    },
    {
      id: 'stu-daniel',
      classId: 'class-b1',
      name: 'דָּנִיאֵל כֹּהֵן',
      gender: 'male',
      pinHash: hashPin('1111'),
      pinType: 'digits',
      ageSkin: 'young',
      frenchLiteracy: 'spoken_only',
      ulpanStage: 'none',
      timeInIsrael: 'born_in_israel',
      inUlpan: false,
      avatar: {
        ...DEFAULT_BOYS_AVATAR,
        skinTone: '#E5B48C',
        hairColor: '#1E1B18',
        hairStyle: 'curly',
        kippah: 'nachman-white',
        shirt: 'teal-sport',
        tzitzitOut: true,
        accessory: 'ball',
      },
      ownedItemIds: ['kip-seruga-blue', 'kip-nachman-white', 'hair-short', 'hair-curly', 'peyot-none', 'shirt-polo', 'shirt-teal', 'tzitzit-out', 'acc-none', 'acc-ball', 'comp-hoopoe', 'room-jerusalem'],
      powerUps: { freezeTimer: 2, nikudLens: 1 },
      effortCoins: 120,
      totalEffortPoints: 260,
      streakDays: 6,
      lastPracticeDate: todayIso,
      placementCompleted: true,
      mastery: { decoding: 3.4, vocabulary: 2.3, comprehension: 2.7, expression: 2.2 },
      currentStation: 3,
      gateClearedStations: [1, 2],
      errorLog: [
        {
          id: 'err-seed-3',
          category: 'false_gender',
          itemId: 'fg-01',
          promptNikud: 'הַשֻּׁלְחָן בַּכִּתָּה ___ וּמְסֻדָּר.',
          expectedNikud: 'נָקִי (זָכָר)',
          givenAnswer: 'נְקִיָּה',
          meaningHe: 'בצרפתית la table היא נקבה, אבל בעברית שולחן הוא זכר!',
          meaningFr: 'la table -> masculin en hébreu',
          timestamp: yesterdayIso,
          nextReviewAt: today.toISOString(),
          attempts: 1,
          resolved: false,
        },
      ],
      completedPassages: ['pas-life-1', 'pas-winter-2'],
      completedQuests: [],
      completedHolidays: [],
      audioPrefs: { ...DEFAULT_AUDIO_PREFS },
      vouchersRedeemed: [],
      recentActivityDates: [yesterdayIso, todayIso],
    },
    {
      id: 'stu-eliyahu',
      classId: 'class-d1',
      name: 'אֵלִיָּהוּ לֵוִי',
      gender: 'male',
      pinHash: hashPin('4444'),
      pinType: 'digits',
      ageSkin: 'older',
      frenchLiteracy: 'reads_french',
      ulpanStage: 'technical_reader',
      timeInIsrael: '6m_to_1y',
      inUlpan: true,
      ulpanGroupId: 'grp-tech',
      avatar: {
        ...DEFAULT_BOYS_AVATAR,
        skinTone: '#E5B48C',
        kippah: 'seruga-sport',
        shirt: 'blue-polo',
        accessory: 'compass',
      },
      ownedItemIds: ['kip-seruga-blue', 'kip-seruga-sport', 'hair-short', 'peyot-none', 'shirt-polo', 'tzitzit-out', 'acc-none', 'acc-compass', 'comp-hoopoe', 'room-jerusalem'],
      powerUps: { freezeTimer: 1, nikudLens: 1 },
      effortCoins: 75,
      totalEffortPoints: 130,
      streakDays: 5,
      lastPracticeDate: todayIso,
      placementCompleted: true,
      mastery: { decoding: 3.5, vocabulary: 1.6, comprehension: 1.5, expression: 1.4 },
      currentStation: 2,
      gateClearedStations: [1],
      errorLog: [],
      completedPassages: ['pas-life-1'],
      completedQuests: [],
      completedHolidays: [],
      audioPrefs: { ...DEFAULT_AUDIO_PREFS },
      vouchersRedeemed: [],
      recentActivityDates: [yesterdayIso, todayIso],
    },
    {
      id: 'stu-eitan',
      classId: 'class-d1',
      name: 'אֵיתָן אָבוּטְבּוּל',
      gender: 'male',
      pinHash: hashPin('2222'),
      pinType: 'digits',
      ageSkin: 'older',
      frenchLiteracy: 'spoken_only',
      ulpanStage: 'none',
      timeInIsrael: 'born_in_israel',
      inUlpan: false,
      avatar: {
        ...DEFAULT_BOYS_AVATAR,
        skinTone: '#E5B48C',
        hairStyle: 'side-part',
        kippah: 'seruga-gold',
        shirt: 'olive-hoodie',
        glasses: 'round',
        tzitzitOut: true,
        accessory: 'magnifier',
        roomTheme: 'galilee-window',
      },
      ownedItemIds: ['kip-seruga-blue', 'kip-seruga-gold', 'hair-short', 'hair-side', 'peyot-none', 'shirt-polo', 'shirt-hoodie', 'glass-round', 'tzitzit-out', 'acc-none', 'acc-magnifier', 'comp-hoopoe', 'room-jerusalem', 'room-galilee'],
      powerUps: { freezeTimer: 1, nikudLens: 2 },
      effortCoins: 95,
      totalEffortPoints: 215,
      streakDays: 2,
      lastPracticeDate: fourDaysAgoIso,
      placementCompleted: true,
      mastery: { decoding: 3.1, vocabulary: 2.9, comprehension: 3.2, expression: 2.5 },
      currentStation: 3,
      gateClearedStations: [1, 2],
      errorLog: [
        {
          id: 'err-seed-4',
          category: 'et_connector',
          itemId: 'sent-01',
          promptNikud: 'אֲנִי פּוֹתֵחַ ___ הַחֻמָּשׁ',
          expectedNikud: 'אֶת',
          givenAnswer: 'לְ',
          meaningHe: 'חובה להוסיף "אֶת" לפני שם מיודע עם הַ־',
          meaningFr: 'il faut placer את devant un objet défini',
          timestamp: fourDaysAgoIso,
          nextReviewAt: nextReview,
          attempts: 1,
          resolved: false,
        },
        {
          id: 'err-seed-5',
          category: 'israeli_phrasing',
          itemId: 'sent-08',
          promptNikud: 'אֵיךְ אוֹמְרִים שֶׁנּוֹסְעִים בְּאוֹטוֹבּוּס?',
          expectedNikud: 'עוֹלֶה עַל הָאוֹטוֹבּוּס',
          givenAnswer: 'לוֹקֵחַ אֶת הָאוֹטוֹבּוּס',
          meaningHe: 'בעברית אומרים "לעלות על אוטובוס" ולא "לקחת אוטובוס"',
          meaningFr: 'monter dans le bus',
          timestamp: fourDaysAgoIso,
          nextReviewAt: today.toISOString(),
          attempts: 1,
          resolved: false,
        },
      ],
      completedPassages: ['pas-winter-3'],
      completedQuests: [],
      completedHolidays: [],
      audioPrefs: { ...DEFAULT_AUDIO_PREFS },
      vouchersRedeemed: [
        {
          id: 'red-seed-1',
          voucherId: 'vouch-d1-1',
          title: 'תעודת הערכה אישית להורים',
          cost: 60,
          requestedAt: fourDaysAgoIso,
          status: 'pending',
        },
      ],
      recentActivityDates: [fourDaysAgoIso],
    },
    {
      id: 'stu-yonatan',
      classId: 'class-d1',
      name: 'יוֹנָתָן בֶּן דָּוִד',
      gender: 'male',
      pinHash: hashPin('3333'),
      pinType: 'digits',
      ageSkin: 'older',
      frenchLiteracy: 'reads_french',
      ulpanStage: 'none',
      timeInIsrael: '1y_to_3y',
      inUlpan: false,
      avatar: {
        ...DEFAULT_BOYS_AVATAR,
        kippah: 'velvet-black',
        peyot: 'medium',
        shirt: 'shabbat-white',
        tzitzitOut: true,
        accessory: 'scroll',
        companion: 'gazelle',
      },
      ownedItemIds: ['kip-seruga-blue', 'kip-velvet-black', 'hair-short', 'peyot-none', 'peyot-medium', 'shirt-polo', 'shirt-shabbat', 'tzitzit-out', 'acc-none', 'acc-scroll', 'comp-hoopoe', 'comp-gazelle', 'room-jerusalem'],
      powerUps: { freezeTimer: 3, nikudLens: 2 },
      effortCoins: 165,
      totalEffortPoints: 410,
      streakDays: 9,
      lastPracticeDate: todayIso,
      placementCompleted: true,
      mastery: { decoding: 5.0, vocabulary: 4.5, comprehension: 4.9, expression: 4.4 },
      currentStation: 5,
      gateClearedStations: [1, 2, 3, 4],
      errorLog: [],
      completedPassages: ['pas-winter-3', 'pas-winter-4', 'pas-science-bees'],
      completedQuests: [],
      completedHolidays: [],
      audioPrefs: { ...DEFAULT_AUDIO_PREFS, speed: 1.12 },
      vouchersRedeemed: [],
      recentActivityDates: [yesterdayIso, todayIso],
    },
  ];

  const assignments: TeacherAssignment[] = [
    {
      id: 'asg-b1-shemot',
      classId: 'class-b1',
      teacherId,
      title: 'חיזוק מילים מפרשת שמות (ושננתם)',
      description: 'חזרה נעימה על 6 מילים מחומש שמות שנלמדו בכיתה השבוע',
      createdAt: yesterdayIso,
      targetType: 'class',
      isQuiz: false,
      kind: 'builtin_pack',
      builtInPackId: 'chumash-shemot',
      results: {
        'stu-daniel': {
          completedAt: yesterdayIso,
          scorePercent: 90,
          mistakesCount: 1,
          timeSpentSec: 160,
        },
      },
    },
    {
      id: 'asg-d1-winter',
      classId: 'class-d1',
      teacherId,
      title: 'הבנת הנקרא: הציפורים הנודדות בישראל',
      description: 'קריאה קולית ומציאת הוכחות מתוך הקטע',
      createdAt: yesterdayIso,
      targetType: 'class',
      isQuiz: false,
      kind: 'builtin_pack',
      builtInPackId: 'pas-winter-3',
      results: {
        'stu-yonatan': {
          completedAt: todayIso,
          scorePercent: 100,
          mistakesCount: 0,
          timeSpentSec: 190,
        },
      },
    },
  ];

  const teacherVouchers: TeacherVoucherDefinition[] = [
    {
      id: 'vouch-b1-1',
      classId: 'class-b1',
      title: 'תעודת הערכה אישית להורים',
      description: 'מכתב שבח אישי וגאה שנשלח הביתה על ההתמדה בעברית',
      cost: 60,
      icon: '📜',
    },
    {
      id: 'vouch-b1-2',
      classId: 'class-b1',
      title: 'מדבקת כבוד פרטית במחברת הקודש',
      description: 'המורה מעניק בצורה אישית ועדינה מדבקה מיוחדת במחברת',
      cost: 40,
      icon: '⭐',
    },
    {
      id: 'vouch-d1-1',
      classId: 'class-d1',
      title: 'תעודת הערכה אישית להורים',
      description: 'מכתב שבח אישי וגאה על התמדה וקריאה מדויקת',
      cost: 60,
      icon: '📜',
    },
    {
      id: 'vouch-d1-2',
      classId: 'class-d1',
      title: 'בחירת קטע קריאה לקבוצת התרגול',
      description: 'זכות לבחור את הסיפור הבא שנתרגל בקבוצת העברית',
      cost: 50,
      icon: '📖',
    },
  ];

  const ulpanBonuses: UlpanBonusAssignment[] = [
    {
      id: 'ubon-1',
      ulpanTeacherId,
      targetType: 'group',
      targetId: 'grp-alefbet',
      title: 'בונוס אותיות א׳–ו׳ לאחר החוברת',
      workbookContext: 'חוברת אולפן צעד ראשון עמ׳ 4–7',
      activityKind: 'alefbet',
      focusGroup: 1,
      createdAt: yesterdayIso,
      completedByStudentIds: [],
    },
    {
      id: 'ubon-2',
      ulpanTeacherId,
      targetType: 'group',
      targetId: 'grp-tech',
      title: 'בונוס קישור מילה לתמונה ומשמעות',
      workbookContext: 'דף עבודה שבועי: קריאה בהבנה — חפצי כיתה ובית',
      activityKind: 'meaning_bridge',
      createdAt: yesterdayIso,
      completedByStudentIds: [],
    },
  ];

  const coordinationNotes: UlpanCoordinationNote[] = [
    {
      id: 'cnote-1',
      studentId: 'stu-refael',
      authorName: 'המורה יעל (אולפן)',
      date: yesterdayIso,
      workbookTopic: 'אותיות א׳–ו׳ + אוצר מילים יומיומי',
      text: 'רפאל מזהה יפה את האותיות א–ו בחוברת, ובכיתה עוזר לו מאוד לשמוע הסבר קולי בצרפתית (עדיין לא קורא צרפתית).',
    },
    {
      id: 'cnote-2',
      studentId: 'stu-eliyahu',
      authorName: 'המורה יעל (אולפן)',
      date: todayIso,
      workbookTopic: 'הבנת הנקרא צעד צעד',
      text: 'אליהו קורא טכנית במהירות יפה, עובדים באולפן על תמונת משמעות לכל משפט שסיים לקרוא.',
    },
  ];

  return {
    version: 2,
    school: {
      id: schoolId,
      name: 'תתמ"ד אורות העברית',
      stream: 'תתמ"ד',
      activeGrades: ['ב', 'ד'],
    },
    classrooms,
    teachers: [
      {
        id: teacherId,
        schoolId,
        name: 'המורה שקד (כיתות ב׳ ו-ד׳)',
        email: 'teacher@tatmad.school',
        role: 'teacher',
        classIds: ['class-b1', 'class-d1'],
      },
      {
        id: ulpanTeacherId,
        schoolId,
        name: 'המורה יעל (מורת האולפן)',
        email: 'ulpan@tatmad.school',
        role: 'ulpan_teacher',
        classIds: ['class-b1', 'class-d1'],
        ulpanGroupIds: ['grp-alefbet', 'grp-tech'],
      },
    ],
    students,
    assignments,
    teacherVouchers,
    ulpanGroups,
    ulpanBonuses,
    coordinationNotes,
  };
}

export function loadDatabase(): AppDatabase {
  if (typeof window === 'undefined') {
    return buildSeedDatabase();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = buildSeedDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as AppDatabase;
    if (!parsed || parsed.version !== 2 || !Array.isArray(parsed.students)) {
      const seed = buildSeedDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return buildSeedDatabase();
  }
}

export function saveDatabase(db: AppDatabase): AppDatabase {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors cleanly
    }
  }
  return db;
}

export function resetDemoDatabase(): AppDatabase {
  const seed = buildSeedDatabase();
  return saveDatabase(seed);
}

export function findClassroomByGradeAndNum(
  db: AppDatabase,
  grade: GradeLevel,
  classNumber: ClassNumber
): Classroom | undefined {
  return db.classrooms.find((c) => c.grade === grade && c.classNumber === classNumber);
}

export function ensureClassroom(
  db: AppDatabase,
  grade: GradeLevel,
  classNumber: ClassNumber,
  genderTrack: 'boys' | 'girls' = 'boys'
): { db: AppDatabase; classroom: Classroom } {
  const existing = findClassroomByGradeAndNum(db, grade, classNumber);
  if (existing) return { db, classroom: existing };

  const codePrefix = { א: 'A', ב: 'B', ג: 'G', ד: 'D', ה: 'H', ו: 'V' }[grade];
  const newClass: Classroom = {
    id: `class-${codePrefix.toLowerCase()}${classNumber}`,
    schoolId: db.school.id,
    code: `${codePrefix}${classNumber}`,
    grade,
    classNumber,
    genderTrack,
    chumash: defaultChumashForGrade(grade),
    teacherId: db.teachers[0]?.id || 'teacher-1',
    enabled: true,
  };
  const nextDb: AppDatabase = {
    ...db,
    classrooms: [...db.classrooms, newClass],
    teachers: db.teachers.map((t) => ({ ...t, classIds: [...t.classIds, newClass.id] })),
    teacherVouchers: [
      ...db.teacherVouchers,
      {
        id: `vouch-${newClass.id}-1`,
        classId: newClass.id,
        title: 'תעודת הערכה אישית להורים',
        description: 'מכתב שבח אישי על ההתמדה בעברית',
        cost: 60,
        icon: '📜',
      },
    ],
  };
  return { db: saveDatabase(nextDb), classroom: newClass };
}

export function registerStudent(
  db: AppDatabase,
  params: {
    classId: string;
    name: string;
    pin: string;
    pinType: 'digits' | 'symbols';
    gender?: Gender;
    grade: GradeLevel;
    frenchLiteracy?: FrenchLiteracy;
    timeInIsrael?: TimeInIsrael;
    ulpanStage?: UlpanStage;
  }
): { db: AppDatabase; student: StudentProfile } {
  const ageSkin = params.grade === 'א' || params.grade === 'ב' || params.grade === 'ג' ? 'young' : 'older';
  const ulpanStage = params.ulpanStage || 'none';
  const inUlpan = ulpanStage !== 'none';
  const student: StudentProfile = {
    id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    classId: params.classId,
    name: params.name.trim(),
    gender: params.gender || 'male',
    pinHash: hashPin(params.pin),
    pinType: params.pinType,
    ageSkin,
    frenchLiteracy: params.frenchLiteracy || 'spoken_only',
    ulpanStage,
    timeInIsrael: params.timeInIsrael || 'born_in_israel',
    inUlpan,
    avatar: { ...DEFAULT_BOYS_AVATAR, gender: params.gender || 'male' },
    ownedItemIds: ['kip-seruga-blue', 'hair-short', 'peyot-none', 'shirt-polo', 'tzitzit-out', 'acc-none', 'comp-hoopoe', 'room-jerusalem'],
    powerUps: { freezeTimer: 1, nikudLens: 1 },
    effortCoins: 20,
    totalEffortPoints: 20,
    streakDays: 1,
    lastPracticeDate: toIsoDate(new Date()),
    placementCompleted: false,
    mastery: { decoding: 1.5, vocabulary: 1.5, comprehension: 1.5, expression: 1.5 },
    currentStation: 1,
    gateClearedStations: [],
    errorLog: [],
    completedPassages: [],
    completedQuests: [],
    completedHolidays: [],
    audioPrefs: { ...DEFAULT_AUDIO_PREFS },
    vouchersRedeemed: [],
    recentActivityDates: [toIsoDate(new Date())],
  };

  const nextDb = saveDatabase({
    ...db,
    students: [...db.students, student],
  });
  return { db: nextDb, student };
}

export function verifyStudentPin(student: StudentProfile, rawPin: string): boolean {
  return student.pinHash === hashPin(rawPin);
}

export function resetStudentPin(
  db: AppDatabase,
  studentId: string,
  newPin: string
): AppDatabase {
  return saveDatabase({
    ...db,
    students: db.students.map((s) =>
      s.id === studentId ? { ...s, pinHash: hashPin(newPin), pinType: 'digits' } : s
    ),
  });
}

export function updateStudent(
  db: AppDatabase,
  studentId: string,
  updater: (s: StudentProfile) => StudentProfile
): AppDatabase {
  return saveDatabase({
    ...db,
    students: db.students.map((s) => (s.id === studentId ? updater(s) : s)),
  });
}

export function recordPracticeResult(
  db: AppDatabase,
  studentId: string,
  params: {
    axis: keyof MasteryAxes;
    accuracyPercent: number;
    itemLevel: number;
    isMistakeFix?: boolean;
    mistakes?: Omit<ErrorEntry, 'id' | 'timestamp' | 'nextReviewAt' | 'attempts' | 'resolved'>[];
    completedPassageId?: string;
    completedHolidayKey?: HolidayKey;
    resolvedErrorIds?: string[];
    completedUlpanBonusId?: string;
  }
): { db: AppDatabase; coinsEarned: number; breakdownHe: string } {
  const target = db.students.find((s) => s.id === studentId);
  if (!target) {
    return { db, coinsEarned: 0, breakdownHe: '' };
  }

  const today = new Date();
  const todayIso = toIsoDate(today);
  const isFirstToday = target.lastPracticeDate !== todayIso;

  const { coins, breakdownHe } = calculateFairEffortCoins({
    baseCompleted: true,
    accuracyPercent: params.accuracyPercent,
    isFirstToday,
    isMistakeFix: params.isMistakeFix,
  });

  let nextStreak = target.streakDays;
  if (isFirstToday) {
    if (isStreakProtectedSince(target.lastPracticeDate, today)) {
      nextStreak = target.streakDays + 1;
    } else {
      nextStreak = 1;
    }
  }

  let nextMastery = updateStealthMastery(
    target.mastery,
    params.axis,
    params.accuracyPercent >= 65,
    params.itemLevel
  );
  if (params.accuracyPercent >= 85) {
    nextMastery = updateStealthMastery(nextMastery, params.axis, true, params.itemLevel);
  }

  let nextErrors = [...target.errorLog];
  if (params.resolvedErrorIds?.length) {
    nextErrors = nextErrors.map((e) =>
      params.resolvedErrorIds!.includes(e.id) ? { ...e, resolved: true, attempts: e.attempts + 1 } : e
    );
  }
  if (params.mistakes?.length) {
    for (const m of params.mistakes) {
      const existing = nextErrors.find((e) => e.itemId === m.itemId && !e.resolved);
      if (existing) {
        existing.attempts += 1;
        existing.timestamp = today.toISOString();
      } else {
        nextErrors.push(createMistakeEntry({ ...m, now: today }));
      }
    }
  }

  const nextPassages =
    params.completedPassageId && !target.completedPassages.includes(params.completedPassageId)
      ? [...target.completedPassages, params.completedPassageId]
      : target.completedPassages;

  const nextHolidays =
    params.completedHolidayKey && !target.completedHolidays.includes(params.completedHolidayKey)
      ? [...target.completedHolidays, params.completedHolidayKey]
      : target.completedHolidays;

  const nextActivityDates = target.recentActivityDates.includes(todayIso)
    ? target.recentActivityDates
    : [...target.recentActivityDates.slice(-13), todayIso];

  const computedStation: StationNumber = masteryToStation(nextMastery);
  const nextStation: StationNumber =
    computedStation > target.currentStation ? target.currentStation : target.currentStation;

  let nextDb = updateStudent(db, studentId, (s) => ({
    ...s,
    effortCoins: s.effortCoins + coins,
    totalEffortPoints: s.totalEffortPoints + coins,
    streakDays: nextStreak,
    lastPracticeDate: todayIso,
    mastery: nextMastery,
    currentStation: nextStation,
    errorLog: nextErrors,
    completedPassages: nextPassages,
    completedHolidays: nextHolidays,
    recentActivityDates: nextActivityDates,
  }));

  if (params.completedUlpanBonusId) {
    nextDb = saveDatabase({
      ...nextDb,
      ulpanBonuses: nextDb.ulpanBonuses.map((b) =>
        b.id === params.completedUlpanBonusId && !b.completedByStudentIds.includes(studentId)
          ? { ...b, completedByStudentIds: [...b.completedByStudentIds, studentId] }
          : b
      ),
    });
  }

  return { db: nextDb, coinsEarned: coins, breakdownHe };
}
