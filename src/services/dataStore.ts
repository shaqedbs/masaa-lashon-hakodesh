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
  RashiHeroId,
  SagaCampaignId,
  StationNumber,
  StoryConfig,
  StudentProfile,
  StudentSessionCheckpoint,
  TeacherAssignment,
  ClassPointAward,
  TeacherVoucherDefinition,
  TimeInIsrael,
  UlpanBonusAssignment,
  UlpanCoordinationNote,
  UlpanGroup,
  UlpanStage,
  UlpanWorksheetPack,
} from '../types/models';
import {
  applyRepeatMultiplier,
  calculateFairEffortCoins,
  createMistakeEntry,
  evaluateGateChallengeResult,
  masteryToStation,
  updateStealthMastery,
} from './adaptiveEngine';
import { isStreakProtectedSince, toIsoDate } from './hebrewCalendar';
import { ACTIVE_SAGA_CAMPAIGNS, RASHI_EPISODES } from '../data/rashiSagaBank';
import { PASSAGES_BANK } from '../data/passagesBank';

const STORAGE_KEY = 'masaa_lashon_v3';
const LAST_STUDENT_KEY = 'masaa_lashon_last_student_v3';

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
  baseAvatarId: 'base-1',
  hat: 'none',
  sunglasses: 'none',
  scarf: 'none',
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
      pinPlain: '1234',
      ageSkin: 'young',
      frenchLiteracy: 'spoken_only',
      ulpanStage: 'pre_reader',
      timeInIsrael: 'under_6m',
      inUlpan: true,
      ulpanGroupId: 'grp-alefbet',
      avatar: {
        ...DEFAULT_BOYS_AVATAR,
        baseAvatarId: 'base-5',
        kippah: 'seruga-green',
        shirt: 'teal-sport',
      },
      ownedItemIds: ['av-base-5', 'room-jerusalem'],
      powerUps: { freezeTimer: 2, nikudLens: 1 },
      effortCoins: 145,
      totalEffortPoints: 185,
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
      audioPrefs: { ...DEFAULT_AUDIO_PREFS, speed: 0.85 },
      vouchersRedeemed: [],
      recentActivityDates: [yesterdayIso],
      storyProgress: {
        ownedHeroIds: ['rashi-dani'],
        completedEpisodeIds: [],
        collectedClues: [],
        activeCampaignId: 'saga-genizah',
      },
    },
    {
      id: 'stu-noam',
      classId: 'class-b1',
      name: 'נוֹעַם לֵוִי',
      gender: 'male',
      pinHash: hashPin('1234'),
      pinType: 'digits',
      pinPlain: '1234',
      ageSkin: 'young',
      frenchLiteracy: 'reads_french',
      ulpanStage: 'developing_olim',
      timeInIsrael: '1y_to_3y',
      inUlpan: true,
      ulpanGroupId: 'grp-tech',
      avatar: {
        ...DEFAULT_BOYS_AVATAR,
        baseAvatarId: 'base-1',
        hat: 'none',
        scarf: 'none',
        sunglasses: 'none',
      },
      ownedItemIds: ['av-base-1', 'room-jerusalem'],
      powerUps: { freezeTimer: 1, nikudLens: 1 },
      effortCoins: 215,
      totalEffortPoints: 260,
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
          nextReviewAt: nextReview,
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
          nextReviewAt: nextReview,
          attempts: 1,
          resolved: false,
        },
      ],
      completedPassages: ['pas-y-l1-shabbat'],
      completedQuests: [],
      completedHolidays: [],
      audioPrefs: { ...DEFAULT_AUDIO_PREFS, speed: 0.85 },
      vouchersRedeemed: [],
      recentActivityDates: [fourDaysAgoIso, yesterdayIso],
      storyProgress: {
        ownedHeroIds: ['rashi-dani'],
        completedEpisodeIds: ['ep-gen-01'],
        collectedClues: ['🗝️ מפתח הפליז של ספריית רש״י'],
        activeCampaignId: 'saga-genizah',
      },
    },
    {
      id: 'stu-daniel',
      classId: 'class-b1',
      name: 'דָּנִיאֵל כֹּהֵן',
      gender: 'male',
      pinHash: hashPin('1111'),
      pinType: 'digits',
      pinPlain: '1111',
      ageSkin: 'young',
      frenchLiteracy: 'spoken_only',
      ulpanStage: 'none',
      timeInIsrael: 'born_in_israel',
      inUlpan: false,
      avatar: {
        ...DEFAULT_BOYS_AVATAR,
        baseAvatarId: 'base-4',
        kippah: 'nachman-white',
        shirt: 'olive-hoodie',
      },
      ownedItemIds: ['av-base-4', 'room-jerusalem'],
      powerUps: { freezeTimer: 2, nikudLens: 1 },
      effortCoins: 290,
      totalEffortPoints: 410,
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
      completedPassages: ['pas-life-1', 'pas-life-2'],
      completedQuests: [],
      completedHolidays: [],
      audioPrefs: { ...DEFAULT_AUDIO_PREFS },
      vouchersRedeemed: [],
      recentActivityDates: [yesterdayIso, todayIso],
      storyProgress: {
        ownedHeroIds: ['rashi-dani', 'rashi-yosef'],
        completedEpisodeIds: ['ep-gen-01', 'ep-gen-02'],
        collectedClues: ['🗝️ מפתח הפליז של ספריית רש״י', '📓 פנקס החידות של הספרייה'],
        activeCampaignId: 'saga-genizah',
      },
    },
    {
      id: 'stu-eliyahu',
      classId: 'class-d1',
      name: 'אֵלִיָּהוּ לֵוִי',
      gender: 'male',
      pinHash: hashPin('4444'),
      pinType: 'digits',
      pinPlain: '4444',
      ageSkin: 'older',
      frenchLiteracy: 'reads_french',
      ulpanStage: 'technical_reader',
      timeInIsrael: '6m_to_1y',
      inUlpan: true,
      ulpanGroupId: 'grp-tech',
      avatar: {
        ...DEFAULT_BOYS_AVATAR,
        baseAvatarId: 'base-2',
        kippah: 'seruga-gold',
        shirt: 'teal-sport',
      },
      ownedItemIds: ['av-base-2', 'room-jerusalem'],
      powerUps: { freezeTimer: 2, nikudLens: 1 },
      effortCoins: 260,
      totalEffortPoints: 340,
      streakDays: 2,
      lastPracticeDate: yesterdayIso,
      placementCompleted: true,
      mastery: { decoding: 3.1, vocabulary: 1.5, comprehension: 1.4, expression: 1.4 },
      currentStation: 2,
      gateClearedStations: [1],
      errorLog: [
        {
          id: 'err-seed-4',
          category: 'et_connector',
          itemId: 'sent-01',
          promptNikud: 'אֲנִי פּוֹתֵחַ ___ הַחֻמָּשׁ בַּשִּׁעוּר.',
          expectedNikud: 'אֶת',
          givenAnswer: 'לְ',
          meaningHe: 'לפני שם עצם מיודע ("הַחֻמָּשׁ") בעברית כותבים "אֶת"',
          meaningFr: 'utiliser את avant un nom défini',
          timestamp: fourDaysAgoIso,
          nextReviewAt: today.toISOString(),
          attempts: 2,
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
      completedPassages: ['pas-hol-chanukah'],
      completedQuests: [],
      completedHolidays: [],
      audioPrefs: { ...DEFAULT_AUDIO_PREFS },
      vouchersRedeemed: [
        {
          id: 'red-seed-1',
          voucherId: 'vouch-d1-1',
          title: 'תעודת הערכה אישית להורים',
          cost: 350,
          requestedAt: fourDaysAgoIso,
          status: 'pending',
        },
      ],
      recentActivityDates: [fourDaysAgoIso],
      storyProgress: {
        ownedHeroIds: ['rashi-dani'],
        completedEpisodeIds: [],
        collectedClues: [],
        activeCampaignId: 'saga-genizah',
      },
    },
    {
      id: 'stu-yonatan',
      classId: 'class-d1',
      name: 'יוֹנָתָן בֶּן דָּוִד',
      gender: 'male',
      pinHash: hashPin('3333'),
      pinType: 'digits',
      pinPlain: '3333',
      ageSkin: 'older',
      frenchLiteracy: 'reads_french',
      ulpanStage: 'none',
      timeInIsrael: '1y_to_3y',
      inUlpan: false,
      avatar: {
        ...DEFAULT_BOYS_AVATAR,
        baseAvatarId: 'base-3',
        kippah: 'velvet-black',
        peyot: 'short',
      },
      ownedItemIds: ['av-base-3', 'wear-shades-round', 'room-jerusalem'],
      powerUps: { freezeTimer: 3, nikudLens: 2 },
      effortCoins: 360,
      totalEffortPoints: 580,
      streakDays: 9,
      lastPracticeDate: todayIso,
      placementCompleted: true,
      mastery: { decoding: 5.0, vocabulary: 4.5, comprehension: 4.9, expression: 4.4 },
      currentStation: 5,
      gateClearedStations: [1, 2, 3, 4],
      errorLog: [],
      completedPassages: ['pas-hol-pesach', 'pas-y-l5-yam-suf', 'pas-y-l6-rashi'],
      completedQuests: [],
      completedHolidays: [],
      audioPrefs: { ...DEFAULT_AUDIO_PREFS, speed: 1.1 },
      vouchersRedeemed: [],
      recentActivityDates: [yesterdayIso, todayIso],
      storyProgress: {
        ownedHeroIds: ['rashi-dani', 'rashi-yosef'],
        completedEpisodeIds: ['ep-gen-01', 'ep-gen-02', 'ep-gen-03'],
        collectedClues: ['🗝️ מפתח הפליז של ספריית רש״י', '📓 פנקס החידות של הספרייה', '🎵 תו הנגינה של החומש'],
        activeCampaignId: 'saga-genizah',
      },
    },
  ];

  const assignments: TeacherAssignment[] = [
    {
      id: 'asg-b1-shemot',
      classId: 'class-b1',
      teacherId,
      title: 'חיזוק מילות יציאת מצרים',
      description: 'חזרה נעימה על 6 מילים מסיפור יציאת מצרים',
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
      id: 'asg-d1-kotel',
      classId: 'class-d1',
      teacherId,
      title: 'הבנת הנקרא: טיול לכותל המערבי בירושלים',
      description: 'קריאה קולית ומציאת הוכחות מתוך הקטע',
      createdAt: yesterdayIso,
      targetType: 'class',
      isQuiz: false,
      kind: 'builtin_pack',
      builtInPackId: 'pas-life-2',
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
      cost: 380,
      icon: '📜',
    },
    {
      id: 'vouch-b1-2',
      classId: 'class-b1',
      title: 'מדבקת כבוד פרטית במחברת הקודש',
      description: 'המורה מעניק בצורה אישית ועדינה מדבקה מיוחדת במחברת',
      cost: 350,
      icon: '⭐',
    },
    {
      id: 'vouch-d1-1',
      classId: 'class-d1',
      title: 'תעודת הערכה אישית להורים',
      description: 'מכתב שבח אישי וגאה על התמדה וקריאה מדויקת',
      cost: 420,
      icon: '📜',
    },
    {
      id: 'vouch-d1-2',
      classId: 'class-d1',
      title: 'בחירת קטע קריאה לקבוצת התרגול',
      description: 'זכות לבחור את הסיפור הבא שנתרגל בקבוצת העברית',
      cost: 480,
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

  const ulpanWorksheets: UlpanWorksheetPack[] = [
    {
      id: 'ws-seed-1',
      ulpanTeacherId,
      title: 'דף עבודה לדוגמה: חפצי הכיתה והבית',
      workbookContext: 'דף עבודה אולפן מס׳ 1 — אוצר מילים בסיסי',
      targetType: 'all_ulpan',
      targetId: 'all',
      rawExtractedText: 'שולחן כיסא ספר מחברת עפרון חלון',
      detectedLetters: ['ש', 'ס', 'ח', 'כ', 'ת', 'ר'],
      items: [
        { id: 'ws1-1', wordNikud: 'שֻׁלְחָן', wordPlain: 'שולחן', meaningHe: 'רהיט שלומדים ואוכלים עליו', meaningFr: 'Table', emoji: '🪵', similarWords: ['חַלּוֹן', 'שָׁלוֹם'], sampleSentenceHe: 'הַמַּחְבֶּרֶת נִמְצֵאת עַל הַ___.' },
        { id: 'ws1-2', wordNikud: 'כִּסֵּא', wordPlain: 'כיסא', meaningHe: 'רהיט שיושבים עליו בכיתה', meaningFr: 'Chaise', emoji: '🪑', similarWords: ['כִּתָּה', 'סֵפֶר'], sampleSentenceHe: 'הַתַּלְמִיד יוֹשֵׁב עַל הַ___.' },
        { id: 'ws1-3', wordNikud: 'סֵפֶר', wordPlain: 'ספר', meaningHe: 'ספר לקריאה וללימוד', meaningFr: 'Livre', emoji: '📖', similarWords: ['סַפָּר', 'סִפּוּר'], sampleSentenceHe: 'אֲנִי קוֹרֵא בַּ___ בַּכִּתָּה.' },
        { id: 'ws1-4', wordNikud: 'מַחְבֶּרֶת', wordPlain: 'מחברת', meaningHe: 'דפים כרוכים לכתיבה בכיתה', meaningFr: 'Cahier', emoji: '📓', similarWords: ['מִלָּה', 'כִּתָּה'], sampleSentenceHe: 'אֲנִי כּוֹתֵב מִלִּים בַּ___.' },
        { id: 'ws1-5', wordNikud: 'עִפָּרוֹן', wordPlain: 'עפרון', meaningHe: 'כלי לכתיבה ולציור שאפשר למחוק', meaningFr: 'Crayon', emoji: '✏️', similarWords: ['חַלּוֹן', 'אֲרוֹן'], sampleSentenceHe: 'אֲנִי מְצַיֵּר בַּ___.' },
        { id: 'ws1-6', wordNikud: 'חַלּוֹן', wordPlain: 'חלון', meaningHe: 'פתח בקיר שמכניס אור ואוויר', meaningFr: 'Fenêtre', emoji: '🪟', similarWords: ['שֻׁלְחָן', 'חֲלוֹם'], sampleSentenceHe: 'הַשֶּׁמֶשׁ נִכְנֶסֶת דֶּרֶךְ הַ___.' },
      ],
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
    version: 3,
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
        name: 'מורה הכיתה (כיתות ב׳ ו-ד׳)',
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
    ulpanWorksheets,
    storyConfig: {
      activeCampaigns: ['saga-genizah'],
      pacingMode: 'multi_month',
      seasonNumber: 1,
    },
  };
}

const ACTIVE_PASSAGE_ID_SET = new Set(PASSAGES_BANK.map((p) => p.id));
const ACTIVE_EPISODE_ID_SET = new Set(RASHI_EPISODES.map((e) => e.id));
const ACTIVE_CLUE_SET = new Set(
  RASHI_EPISODES.flatMap((e) => [e.clueTitleHe, `${e.clueEmoji} ${e.clueTitleHe}`])
);
const ACTIVE_CAMPAIGN_SET = new Set<SagaCampaignId>(ACTIVE_SAGA_CAMPAIGNS);

export function hydrateDatabase(rawDb: Partial<AppDatabase>): AppDatabase {
  const seed = buildSeedDatabase();
  const rawStoryConfig = rawDb.storyConfig || seed.storyConfig;
  const sanitizedCampaigns = (rawStoryConfig.activeCampaigns || []).filter((c) =>
    ACTIVE_CAMPAIGN_SET.has(c)
  );
  const safeStoryConfig: StoryConfig = {
    ...rawStoryConfig,
    activeCampaigns: sanitizedCampaigns.length ? sanitizedCampaigns : [...ACTIVE_SAGA_CAMPAIGNS],
    previousSeasonSnapshot: rawStoryConfig.previousSeasonSnapshot
      ? {
          ...rawStoryConfig.previousSeasonSnapshot,
          activeCampaigns: rawStoryConfig.previousSeasonSnapshot.activeCampaigns.filter((c) =>
            ACTIVE_CAMPAIGN_SET.has(c)
          ).length
            ? rawStoryConfig.previousSeasonSnapshot.activeCampaigns.filter((c) =>
                ACTIVE_CAMPAIGN_SET.has(c)
              )
            : [...ACTIVE_SAGA_CAMPAIGNS],
        }
      : undefined,
  };

  const sanitizedAssignments = (rawDb.assignments || seed.assignments).map((asg) => {
    if (asg.kind !== 'builtin_pack' || !asg.builtInPackId) return asg;
    if (asg.builtInPackId === 'chumash-devarim') {
      return { ...asg, builtInPackId: 'chumash-shemot' };
    }
    if (asg.builtInPackId.startsWith('pas-') && !ACTIVE_PASSAGE_ID_SET.has(asg.builtInPackId)) {
      return { ...asg, builtInPackId: PASSAGES_BANK[0]?.id || 'pas-life-2' };
    }
    return asg;
  });

  return {
    ...seed,
    ...rawDb,
    version: 3,
    ulpanWorksheets: rawDb.ulpanWorksheets || seed.ulpanWorksheets,
    storyConfig: safeStoryConfig,
    assignments: sanitizedAssignments,
    students: (rawDb.students || seed.students).map((s, idx) => {
      const seedMatch = seed.students.find((ss) => ss.id === s.id);
      const rawSp = s.storyProgress || {
        ownedHeroIds: ['rashi-dani'],
        completedEpisodeIds: [],
        collectedClues: [],
        activeCampaignId: 'saga-genizah' as SagaCampaignId,
      };
      const safeCompletedPassages = (s.completedPassages || []).filter((id) =>
        ACTIVE_PASSAGE_ID_SET.has(id)
      );
      const safeCompletedEpisodes = (rawSp.completedEpisodeIds || []).filter((id) =>
        ACTIVE_EPISODE_ID_SET.has(id)
      );
      const safeCollectedClues = (rawSp.collectedClues || []).filter((clue) =>
        ACTIVE_CLUE_SET.has(clue)
      );
      const safeActiveCampaign: SagaCampaignId = ACTIVE_CAMPAIGN_SET.has(rawSp.activeCampaignId)
        ? rawSp.activeCampaignId
        : 'saga-genizah';

      const safeCheckpoint =
        s.savedCheckpoint?.detail?.passageId &&
        !ACTIVE_PASSAGE_ID_SET.has(s.savedCheckpoint.detail.passageId)
          ? undefined
          : s.savedCheckpoint;

      return {
        ...s,
        pinPlain: s.pinPlain ?? seedMatch?.pinPlain,
        studyRoomItems: s.studyRoomItems || [],
        completedPassages: safeCompletedPassages,
        savedCheckpoint: safeCheckpoint,
        avatar: {
          ...DEFAULT_BOYS_AVATAR,
          ...s.avatar,
          baseAvatarId:
            s.avatar?.baseAvatarId || (`base-${(idx % 6) + 1}` as AvatarConfig['baseAvatarId']),
          hat: s.avatar?.hat || 'none',
          sunglasses: s.avatar?.sunglasses || 'none',
          scarf: s.avatar?.scarf || 'none',
        },
        storyProgress: {
          ...rawSp,
          ownedHeroIds: rawSp.ownedHeroIds?.length ? rawSp.ownedHeroIds : ['rashi-dani'],
          completedEpisodeIds: safeCompletedEpisodes,
          collectedClues: safeCollectedClues,
          activeCampaignId: safeActiveCampaign,
        },
      };
    }),
  };
}

export function loadDatabase(): AppDatabase {
  if (typeof window === 'undefined') {
    return buildSeedDatabase();
  }
  try {
    const rawV3 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3) as Partial<AppDatabase>;
      if (parsed && Array.isArray(parsed.students)) {
        return hydrateDatabase(parsed);
      }
    }
    const rawV2 = window.localStorage.getItem('masaa_lashon_v2');
    if (rawV2) {
      const migrated = hydrateDatabase(JSON.parse(rawV2) as Partial<AppDatabase>);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
    const seed = buildSeedDatabase();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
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

export function loadLastActiveStudentId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LAST_STUDENT_KEY);
  } catch {
    return null;
  }
}

export function saveLastActiveStudentId(studentId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (studentId) window.localStorage.setItem(LAST_STUDENT_KEY, studentId);
    else window.localStorage.removeItem(LAST_STUDENT_KEY);
  } catch {
    // ignore
  }
}

export function resetDemoDatabase(): AppDatabase {
  const seed = buildSeedDatabase();
  saveLastActiveStudentId(null);
  return saveDatabase(seed);
}

export function clearDemoStudentsForLaunch(db: AppDatabase): AppDatabase {
  saveLastActiveStudentId(null);
  return saveDatabase({
    ...db,
    students: [],
    coordinationNotes: [],
    ulpanGroups: db.ulpanGroups.map((g) => ({ ...g, studentIds: [] })),
    ulpanBonuses: db.ulpanBonuses.map((b) => ({ ...b, completedByStudentIds: [] })),
    ulpanWorksheets: db.ulpanWorksheets.map((w) => ({ ...w, completedByStudentIds: [] })),
  });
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
        cost: 380,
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
    baseAvatarId?: AvatarConfig['baseAvatarId'];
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
    avatar: {
      ...DEFAULT_BOYS_AVATAR,
      gender: params.gender || 'male',
      baseAvatarId: params.baseAvatarId || 'base-1',
    },
    ownedItemIds: ['av-base-1', 'room-jerusalem'],
    studyRoomItems: [],
    powerUps: { freezeTimer: 1, nikudLens: 1 },
    effortCoins: 40,
    totalEffortPoints: 40,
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
    storyProgress: {
      ownedHeroIds: ['rashi-dani'],
      completedEpisodeIds: [],
      collectedClues: [],
      activeCampaignId: db.storyConfig.activeCampaigns[0] || 'saga-genizah',
    },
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
      s.id === studentId ? { ...s, pinHash: hashPin(newPin), pinType: 'digits', pinPlain: newPin } : s
    ),
  });
}

export function addClassPointAward(
  db: AppDatabase,
  input: Omit<ClassPointAward, 'id' | 'createdAt' | 'status'>
): AppDatabase {
  const award: ClassPointAward = {
    ...input,
    id: `cpa-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    status: 'pending',
  };
  return saveDatabase({ ...db, classPointAwards: [award, ...(db.classPointAwards || [])] });
}

export function setClassPointAwardStatus(
  db: AppDatabase,
  awardId: string,
  status: ClassPointAward['status']
): AppDatabase {
  return saveDatabase({
    ...db,
    classPointAwards: (db.classPointAwards || []).map((a) =>
      a.id === awardId
        ? { ...a, status, recordedAt: status === 'recorded' ? new Date().toISOString() : undefined }
        : a
    ),
  });
}

export function deleteClassPointAward(db: AppDatabase, awardId: string): AppDatabase {
  return saveDatabase({
    ...db,
    classPointAwards: (db.classPointAwards || []).filter((a) => a.id !== awardId),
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

export function saveStudentCheckpoint(
  db: AppDatabase,
  studentId: string,
  checkpoint: StudentSessionCheckpoint
): AppDatabase {
  return updateStudent(db, studentId, (s) => ({
    ...s,
    savedCheckpoint: checkpoint,
  }));
}

export function unlockRashiHero(
  db: AppDatabase,
  studentId: string,
  heroId: RashiHeroId,
  cost: number
): AppDatabase {
  return updateStudent(db, studentId, (s) => {
    const owned = s.storyProgress?.ownedHeroIds || ['rashi-dani'];
    if (owned.includes(heroId) || s.effortCoins < cost) return s;
    return {
      ...s,
      effortCoins: s.effortCoins - cost,
      storyProgress: {
        ...s.storyProgress,
        ownedHeroIds: [...owned, heroId],
      },
    };
  });
}

export function completeStoryEpisode(
  db: AppDatabase,
  studentId: string,
  params: { episodeId: string; clueTitleHe: string; rewardCoins: number }
): { db: AppDatabase; coinsEarned: number; isRepeat: boolean } {
  const target = db.students.find((s) => s.id === studentId);
  if (!target) {
    return { db, coinsEarned: 0, isRepeat: false };
  }
  const prevEps = target.storyProgress?.completedEpisodeIds || [];
  const isRepeat = prevEps.includes(params.episodeId);
  const reward = applyRepeatMultiplier(params.rewardCoins, isRepeat);

  const nextDb = updateStudent(db, studentId, (s) => {
    const eps = s.storyProgress?.completedEpisodeIds || [];
    const prevClues = s.storyProgress?.collectedClues || [];
    return {
      ...s,
      effortCoins: s.effortCoins + reward,
      totalEffortPoints: s.totalEffortPoints + reward,
      storyProgress: {
        ...s.storyProgress,
        completedEpisodeIds: eps.includes(params.episodeId) ? eps : [...eps, params.episodeId],
        collectedClues: prevClues.includes(params.clueTitleHe) ? prevClues : [...prevClues, params.clueTitleHe],
      },
    };
  });
  return { db: nextDb, coinsEarned: reward, isRepeat };
}

export function updateStoryConfig(
  db: AppDatabase,
  patch: Partial<StoryConfig>
): AppDatabase {
  return saveDatabase({
    ...db,
    storyConfig: {
      ...db.storyConfig,
      ...patch,
    },
  });
}

export function startNewStorySeason(
  db: AppDatabase,
  activeCampaigns: SagaCampaignId[]
): AppDatabase {
  const validRequested = activeCampaigns.filter((c) => ACTIVE_CAMPAIGN_SET.has(c));
  const nextCampaigns: SagaCampaignId[] = validRequested.length
    ? validRequested
    : [...ACTIVE_SAGA_CAMPAIGNS];
  const studentCampaignIds: Record<string, SagaCampaignId> = {};
  for (const s of db.students) {
    studentCampaignIds[s.id] = s.storyProgress?.activeCampaignId || 'saga-genizah';
  }
  return saveDatabase({
    ...db,
    storyConfig: {
      ...db.storyConfig,
      activeCampaigns: nextCampaigns,
      seasonNumber: (db.storyConfig.seasonNumber || 1) + 1,
      previousSeasonSnapshot: {
        seasonNumber: db.storyConfig.seasonNumber || 1,
        activeCampaigns: [...(db.storyConfig.activeCampaigns || ['saga-genizah'])],
        studentCampaignIds,
        savedAt: new Date().toISOString(),
      },
    },
    students: db.students.map((s) => ({
      ...s,
      storyProgress: {
        ...s.storyProgress,
        activeCampaignId: nextCampaigns[0] || 'saga-genizah',
      },
    })),
  });
}

export function undoLastStorySeason(db: AppDatabase): AppDatabase {
  const snap = db.storyConfig.previousSeasonSnapshot;
  if (!snap) return db;
  return saveDatabase({
    ...db,
    storyConfig: {
      ...db.storyConfig,
      seasonNumber: snap.seasonNumber,
      activeCampaigns: snap.activeCampaigns.length ? [...snap.activeCampaigns] : ['saga-genizah'],
      previousSeasonSnapshot: undefined,
    },
    students: db.students.map((s) => ({
      ...s,
      storyProgress: {
        ...s.storyProgress,
        activeCampaignId:
          snap.studentCampaignIds[s.id] || s.storyProgress?.activeCampaignId || 'saga-genizah',
      },
    })),
  });
}

export function addUlpanWorksheetPack(
  db: AppDatabase,
  pack: UlpanWorksheetPack
): AppDatabase {
  return saveDatabase({
    ...db,
    ulpanWorksheets: [pack, ...(db.ulpanWorksheets || [])],
  });
}

export function markWorksheetPackCompleted(
  db: AppDatabase,
  studentId: string,
  packId: string
): AppDatabase {
  return saveDatabase({
    ...db,
    ulpanWorksheets: (db.ulpanWorksheets || []).map((w) =>
      w.id === packId && !w.completedByStudentIds.includes(studentId)
        ? { ...w, completedByStudentIds: [...w.completedByStudentIds, studentId] }
        : w
    ),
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
    completedWorksheetId?: string;
    completedItemIds?: string[];
    missionKey?: string;
    isRepeat?: boolean;
  }
): { db: AppDatabase; coinsEarned: number; breakdownHe: string; isRepeat: boolean } {
  const target = db.students.find((s) => s.id === studentId);
  if (!target) {
    return { db, coinsEarned: 0, breakdownHe: '', isRepeat: false };
  }

  const today = new Date();
  const todayIso = toIsoDate(today);
  const isFirstToday = target.lastPracticeDate !== todayIso;
  const existingQuests = target.completedQuests || [];

  const isRepeat =
    params.isRepeat !== undefined
      ? params.isRepeat
      : params.completedPassageId
        ? target.completedPassages.includes(params.completedPassageId)
        : params.completedItemIds && params.completedItemIds.length > 0
          ? params.completedItemIds.every((id) => existingQuests.includes(id))
          : false;

  const activityKind: 'standard' | 'passage' = params.completedPassageId ? 'passage' : 'standard';

  const { coins: baseCoins, breakdownHe: baseBreakdownHe } = calculateFairEffortCoins({
    baseCompleted: true,
    accuracyPercent: params.accuracyPercent,
    isFirstToday,
    isMistakeFix: params.isMistakeFix,
    activityKind,
    isRepeat,
  });

  const hasUpgradedCompanion = Boolean(target.avatar.companion && target.avatar.companion !== 'hoopoe');
  const companionBonus = !isRepeat && hasUpgradedCompanion ? 2 : 0;
  const coins = baseCoins + companionBonus;
  const breakdownHe =
    companionBonus > 0
      ? `${baseBreakdownHe} + 2 🪙 בונוס שותף למידה`
      : baseBreakdownHe;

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

  const nextQuestsSet = new Set(existingQuests);
  if (params.completedItemIds?.length) {
    for (const id of params.completedItemIds) {
      nextQuestsSet.add(id);
    }
  }
  if (!isRepeat && params.missionKey) {
    nextQuestsSet.add(`mission:st${target.currentStation}:${params.missionKey}`);
  }
  const nextQuests = Array.from(nextQuestsSet);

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
    completedQuests: nextQuests,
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

  if (params.completedWorksheetId) {
    nextDb = markWorksheetPackCompleted(nextDb, studentId, params.completedWorksheetId);
  }

  return { db: nextDb, coinsEarned: coins, breakdownHe, isRepeat };
}

export function recordGateChallengeOutcome(
  db: AppDatabase,
  studentId: string,
  correctCount: number
): {
  db: AppDatabase;
  passed: boolean;
  nextStation: StationNumber;
  coinsEarned: number;
  pointsEarned: number;
} {
  const target = db.students.find((s) => s.id === studentId);
  if (!target) {
    return { db, passed: false, nextStation: 1, coinsEarned: 0, pointsEarned: 0 };
  }

  const alreadyCleared = target.gateClearedStations.includes(target.currentStation);
  const outcome = evaluateGateChallengeResult({
    currentStation: target.currentStation,
    correctCount,
    alreadyCleared,
  });

  const nextDb = updateStudent(db, studentId, (s) => ({
    ...s,
    gateClearedStations:
      outcome.passed && !s.gateClearedStations.includes(s.currentStation)
        ? [...s.gateClearedStations, s.currentStation]
        : s.gateClearedStations,
    currentStation: outcome.nextStation,
    effortCoins: s.effortCoins + outcome.coinsEarned,
    totalEffortPoints: s.totalEffortPoints + outcome.pointsEarned,
  }));

  return {
    db: nextDb,
    ...outcome,
  };
}
