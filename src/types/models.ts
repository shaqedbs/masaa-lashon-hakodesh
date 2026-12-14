export type GradeLevel = 'א' | 'ב' | 'ג' | 'ד' | 'ה' | 'ו';
export type ClassNumber = 1 | 2 | 3;
export type ChumashName = 'בראשית' | 'שמות' | 'ויקרא' | 'במדבר' | 'דברים';
export type CloudStaffRole = 'super_admin' | 'school_admin' | 'teacher';
export type UserRole = 'student' | 'teacher' | 'ulpan_teacher' | 'school_admin' | 'super_admin' | 'principal';
export type Gender = 'male' | 'female';
export type GenderTrack = 'boys' | 'girls' | 'mixed';
export type AgeSkin = 'young' | 'older';
export type StationNumber = 1 | 2 | 3 | 4 | 5 | 6;

export type FrenchLiteracy = 'spoken_only' | 'reads_french';
export type UlpanStage = 'none' | 'pre_reader' | 'technical_reader' | 'developing_olim';
export type TimeInIsrael = 'born_in_israel' | 'under_6m' | '6m_to_1y' | '1y_to_3y' | 'over_3y';

export type ErrorCategory =
  | 'gutturals'
  | 'nikkud'
  | 'prefixes'
  | 'false_gender'
  | 'et_connector'
  | 'vocab'
  | 'comprehension'
  | 'israeli_phrasing';

export type HolidayKey =
  | 'rosh_hashanah'
  | 'yom_kippur'
  | 'sukkot'
  | 'chanukah'
  | 'tu_bishvat'
  | 'purim'
  | 'pesach'
  | 'yom_haatzmaut'
  | 'shavuot';

export type RashiHeroId =
  | 'rashi-dani'
  | 'rashi-yosef'
  | 'rashi-yehuda'
  | 'rashi-shmuel'
  | 'rashi-ariel'
  | 'rashi-eitan';

export type SagaCampaignId = 'saga-genizah' | 'saga-hoopoe';
export type StoryPacingMode = 'multi_month' | 'teacher_unlocked';

export interface StorySeasonSnapshot {
  seasonNumber: number;
  activeCampaigns: SagaCampaignId[];
  studentCampaignIds: Record<string, SagaCampaignId>;
  savedAt: string;
}

export interface StoryConfig {
  activeCampaigns: SagaCampaignId[];
  pacingMode: StoryPacingMode;
  seasonNumber: number;
  previousSeasonSnapshot?: StorySeasonSnapshot;
}

export interface StudentStoryProgress {
  ownedHeroIds: RashiHeroId[];
  completedEpisodeIds: string[];
  collectedClues: string[];
  activeCampaignId: SagaCampaignId;
}

export interface StudentSessionCheckpoint {
  view: string;
  detail?: Record<string, string | undefined>;
  savedAt: string;
  labelHe: string;
}

export interface WorksheetVocabEntry {
  id: string;
  wordNikud: string;
  wordPlain: string;
  meaningHe: string;
  meaningFr?: string;
  emoji: string;
  similarWords: string[];
  sampleSentenceHe: string;
}

export interface UlpanWorksheetPack {
  id: string;
  ulpanTeacherId: string;
  title: string;
  workbookContext: string;
  targetType: 'group' | 'student' | 'all_ulpan';
  targetId: string;
  sourceFileName?: string;
  previewImageDataUrl?: string;
  rawExtractedText: string;
  detectedLetters: string[];
  items: WorksheetVocabEntry[];
  createdAt: string;
  completedByStudentIds: string[];
}

export interface School {
  id: string;
  name: string;
  stream: 'תתמ"ד';
  activeGrades: GradeLevel[]; // Pilot starts with ['ב', 'ד'], expands seamlessly to א–ו
}

export interface Classroom {
  id: string;
  schoolId: string;
  name?: string;
  code: string; // e.g., 'B1', 'D1' (maps to D1 join_code)
  grade: GradeLevel;
  gradeLabel?: string;
  classNumber: ClassNumber;
  genderTrack: GenderTrack;
  chumash: ChumashName;
  teacherId: string;
  enabled: boolean;
  storyConfig?: StoryConfig;
}

export interface TeacherProfile {
  id: string;
  schoolId: string;
  name: string;
  email: string;
  role: 'super_admin' | 'school_admin' | 'teacher' | 'ulpan_teacher' | 'principal';
  cloudRole?: CloudStaffRole;
  staffSpecialty?: 'homeroom' | 'ulpan' | 'admin';
  classIds: string[];
  ulpanGroupIds?: string[];
}

export interface UlpanGroup {
  id: string;
  schoolId: string;
  name: string;
  stage: Exclude<UlpanStage, 'none'>;
  description: string;
  studentIds: string[];
}

export interface UlpanBonusAssignment {
  id: string;
  ulpanTeacherId: string;
  targetType: 'group' | 'student';
  targetId: string;
  title: string;
  workbookContext: string;
  activityKind: 'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge';
  focusGroup?: number;
  createdAt: string;
  completedByStudentIds: string[];
}

export interface UlpanCoordinationNote {
  id: string;
  studentId: string;
  authorName: string;
  date: string;
  text: string;
  workbookTopic?: string;
}

export type BaseAvatarId = 'base-1' | 'base-2' | 'base-3' | 'base-4' | 'base-5' | 'base-6';
export type WearableHatId = 'none' | 'hat-tembel' | 'hat-explorer' | 'hat-winter';
export type WearableSunglassesId = 'none' | 'shades-aviator' | 'shades-sport' | 'shades-round';
export type WearableScarfId = 'none' | 'scarf-blue' | 'scarf-gold' | 'scarf-forest';

export type KippahType =
  | 'seruga-blue'
  | 'seruga-gold'
  | 'seruga-green'
  | 'seruga-sport'
  | 'velvet-black'
  | 'nachman-white'
  | 'none';

export type HairStyle = 'short-neat' | 'curly' | 'side-part' | 'braids' | 'ponytail';
export type PeyotStyle = 'none' | 'short' | 'medium';
export type ShirtStyle = 'blue-polo' | 'shabbat-white' | 'olive-hoodie' | 'teal-sport' | 'modest-dress-blue' | 'modest-blouse-cream';
export type GlassesStyle = 'none' | 'round' | 'sport';
export type HandAccessory = 'none' | 'chumash' | 'magnifier' | 'compass' | 'scroll' | 'flag' | 'ball';
export type RoomTheme =
  | 'jerusalem-window'
  | 'galilee-window'
  | 'mediterranean-window'
  | 'shkediya-spring'
  | 'chumash-gold';

export interface AvatarConfig {
  gender: Gender;
  baseAvatarId: BaseAvatarId;
  hat: WearableHatId;
  sunglasses: WearableSunglassesId;
  scarf: WearableScarfId;
  skinTone: '#F6D2B5' | '#E5B48C' | '#C88E63' | '#8D5B3C';
  hairColor: '#1E1B18' | '#4A3222' | '#7C4F2B' | '#B88340';
  hairStyle: HairStyle;
  peyot: PeyotStyle;
  kippah: KippahType;
  shirt: ShirtStyle;
  tzitzitOut: boolean;
  glasses: GlassesStyle;
  accessory: HandAccessory;
  companion: 'hoopoe' | 'dove' | 'gazelle' | 'hoopoe-winter' | 'hoopoe-scholar';
  roomTheme: RoomTheme;
}

export interface MasteryAxes {
  decoding: number;      // 1.0 - 6.0
  vocabulary: number;    // 1.0 - 6.0
  comprehension: number; // 1.0 - 6.0
  expression: number;    // 1.0 - 6.0
}

export interface ErrorEntry {
  id: string;
  category: ErrorCategory;
  itemId: string;
  promptNikud: string;
  expectedNikud: string;
  givenAnswer: string;
  meaningHe?: string;
  meaningFr?: string;
  timestamp: string;
  nextReviewAt: string;
  attempts: number;
  resolved: boolean;
}

export interface VoucherRedemption {
  id: string;
  voucherId: string;
  title: string;
  cost: number;
  requestedAt: string;
  status: 'pending' | 'approved' | 'delivered';
}

export interface AudioPrefs {
  voiceTone: 'clear' | 'warm';
  voicePack?: 'default' | 'male' | 'female';
  speed: number; // see AUDIO_SPEED_OPTIONS in utils/audioSpeed.ts
  quietMode: boolean;
}

export interface StudentProfile {
  id: string;
  classId: string;
  name: string;
  gender: Gender;
  pinHash: string;
  pinType: 'digits' | 'symbols';
  ageSkin: AgeSkin;
  frenchLiteracy: FrenchLiteracy;
  ulpanStage: UlpanStage;
  timeInIsrael: TimeInIsrael;
  inUlpan: boolean;
  ulpanGroupId?: string;
  avatar: AvatarConfig;
  ownedItemIds: string[];
  studyRoomItems?: string[];
  powerUps: {
    freezeTimer: number;
    nikudLens: number;
  };
  effortCoins: number;
  totalEffortPoints: number;
  streakDays: number;
  lastPracticeDate: string; // YYYY-MM-DD
  placementCompleted: boolean;
  mastery: MasteryAxes;
  currentStation: StationNumber;
  gateClearedStations: StationNumber[];
  errorLog: ErrorEntry[];
  completedPassages: string[];
  completedQuests: string[];
  completedHolidays: HolidayKey[];
  audioPrefs: AudioPrefs;
  vouchersRedeemed: VoucherRedemption[];
  recentActivityDates: string[];
  storyProgress: StudentStoryProgress;
  savedCheckpoint?: StudentSessionCheckpoint;
}

export interface CustomWordItem {
  id: string;
  textNikud: string;
  textPlain: string;
  speechText?: string;
  meaningHe: string;
  meaningFr?: string;
  exampleNikud?: string;
  customAudioDataUrl?: string; // Teacher recorded audio via MediaRecorder
}

export interface TeacherAssignment {
  id: string;
  classId: string;
  teacherId: string;
  title: string;
  description: string;
  createdAt: string;
  dueDate?: string;
  targetType: 'class' | 'group' | 'student';
  targetStudentIds?: string[];
  targetGroupLabel?: string;
  isQuiz: boolean; // When true, locks French hints & Peeking Nikkud
  kind: 'builtin_pack' | 'custom_words' | 'custom_passage';
  builtInPackId?: string;
  customWords?: CustomWordItem[];
  customPassage?: {
    titleNikud: string;
    bodyNikud: string;
    bodyPlain: string;
    questions: {
      prompt: string;
      options: string[];
      correctIndex: number;
    }[];
  };
  results: Record<
    string,
    {
      completedAt: string;
      scorePercent: number;
      mistakesCount: number;
      timeSpentSec: number;
    }
  >;
}

export interface TeacherVoucherDefinition {
  id: string;
  classId: string;
  title: string;
  description: string;
  cost: number;
  icon: string;
}

/** בונוס נקודות אישיות בכיתה שאנשי צוות מעניקים; המחנך מוסיף אותן בפועל בכיתה. */
export interface ClassPointAward {
  id: string;
  studentId: string;
  classId: string;
  points: number;
  reason: string;
  awardedByTeacherId: string;
  awardedByName: string;
  awardedByRole: TeacherProfile['role'];
  createdAt: string;
  status: 'pending' | 'recorded';
  recordedAt?: string;
}

export interface AppDatabase {
  version: number;
  school: School;
  classrooms: Classroom[];
  teachers: TeacherProfile[];
  students: StudentProfile[];
  assignments: TeacherAssignment[];
  teacherVouchers: TeacherVoucherDefinition[];
  ulpanGroups: UlpanGroup[];
  ulpanBonuses: UlpanBonusAssignment[];
  coordinationNotes: UlpanCoordinationNote[];
  ulpanWorksheets: UlpanWorksheetPack[];
  storyConfig: StoryConfig;
  classPointAwards?: ClassPointAward[];
}

// Phase-2 AI interface ready without any breaking changes
export interface SpeechEvaluationResult {
  transcript: string;
  accuracyPercent: number;
  mispronouncedWords: string[];
  encouragingFeedbackHe: string;
}

export interface AIFeedbackProvider {
  isAvailable(): boolean;
  evaluateReadingAloud(audioBlob: Blob, expectedText: string): Promise<SpeechEvaluationResult>;
  reviewFreeWriting(studentText: string, promptHe: string, level: number): Promise<string>;
}
