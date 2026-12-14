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
  ClassPointAward,
  TeacherProfile,
  TimeInIsrael,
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

import type {
  CloudClassroomDTO,
  CloudSessionUser,
  CloudStaffDTO,
  CloudStudentDTO,
} from './cloudApi';
import { cloudflareAdapter } from './cloudAdapter';

const STORAGE_KEY = 'masaa_lashon_v4';
const LAST_CLASS_CODE_KEY = 'masaa_lashon_last_class_code';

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

export const DEFAULT_GIRLS_AVATAR: AvatarConfig = {
  gender: 'female',
  baseAvatarId: 'base-2',
  hat: 'none',
  sunglasses: 'none',
  scarf: 'none',
  skinTone: '#F6D2B5',
  hairColor: '#4A3222',
  hairStyle: 'braids',
  peyot: 'none',
  kippah: 'none',
  shirt: 'modest-dress-blue',
  tzitzitOut: false,
  glasses: 'none',
  accessory: 'none',
  companion: 'hoopoe',
  roomTheme: 'jerusalem-window',
};

export function createDefaultAvatar(gender: Gender = 'male'): AvatarConfig {
  return gender === 'female' ? { ...DEFAULT_GIRLS_AVATAR } : { ...DEFAULT_BOYS_AVATAR };
}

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

function parseGradeFromLabel(label: string): GradeLevel {
  const cleaned = label.replace(/[׳'"]/g, '').trim();
  const valid: GradeLevel[] = ['א', 'ב', 'ג', 'ד', 'ה', 'ו'];
  for (const g of valid) {
    if (cleaned.startsWith(g)) return g;
  }
  return 'ב';
}

function parseClassNumberFromLabel(label: string): ClassNumber {
  const m = label.match(/[1-3]/);
  if (m) return Number(m[0]) as ClassNumber;
  return 1;
}

export function buildEmptyDatabase(schoolName = 'מסע בארץ לשון הקודש'): AppDatabase {
  const schoolId = 'school-default';
  return {
    version: 4,
    school: {
      id: schoolId,
      name: schoolName,
      stream: 'תתמ"ד',
      activeGrades: ['א', 'ב', 'ג', 'ד', 'ה', 'ו'],
    },
    classrooms: [],
    teachers: [],
    students: [],
    assignments: [],
    teacherVouchers: [],
    ulpanGroups: [],
    ulpanBonuses: [],
    coordinationNotes: [],
    ulpanWorksheets: [],
    storyConfig: {
      activeCampaigns: ['saga-genizah'],
      pacingMode: 'multi_month',
      seasonNumber: 1,
    },
    classPointAwards: [],
  };
}

export function hydrateCloudClassroom(dto: CloudClassroomDTO): Classroom {
  const grade = parseGradeFromLabel(dto.gradeLabel || dto.name);
  const classNumber = parseClassNumberFromLabel(dto.name || dto.gradeLabel);
  const validChumash: ChumashName[] = ['בראשית', 'שמות', 'ויקרא', 'במדבר', 'דברים'];
  const chumash: ChumashName = validChumash.includes(dto.chumash as ChumashName)
    ? (dto.chumash as ChumashName)
    : defaultChumashForGrade(grade);

  return {
    id: dto.id,
    schoolId: dto.schoolId || 'school-default',
    name: dto.name,
    code: dto.joinCode,
    grade,
    gradeLabel: dto.gradeLabel,
    classNumber,
    genderTrack: dto.genderTrack || 'boys',
    chumash,
    teacherId: dto.teacherId || '',
    enabled: true,
  };
}

export function hydrateCloudStudent(
  dto: CloudStudentDTO,
  classroom?: Classroom
): StudentProfile {
  const raw = dto.state || {};
  const gender: Gender = dto.gender === 'female' ? 'female' : 'male';
  const grade = classroom?.grade || 'ב';
  const ageSkin =
    raw.ageSkin || (grade === 'א' || grade === 'ב' || grade === 'ג' ? 'young' : 'older');
  const todayIso = toIsoDate(new Date());
  const defaultAvatar = createDefaultAvatar(gender);

  return {
    id: dto.id,
    classId: dto.classroomId,
    name: dto.displayName,
    gender,
    pinHash: '',
    pinType: dto.pinType || 'digits',
    ageSkin,
    frenchLiteracy: raw.frenchLiteracy || 'spoken_only',
    ulpanStage: raw.ulpanStage || 'none',
    timeInIsrael: raw.timeInIsrael || 'born_in_israel',
    inUlpan: Boolean(raw.inUlpan || (raw.ulpanStage && raw.ulpanStage !== 'none')),
    ulpanGroupId: raw.ulpanGroupId,
    avatar: {
      ...defaultAvatar,
      ...(raw.avatar || {}),
      gender,
    },
    ownedItemIds: raw.ownedItemIds?.length
      ? raw.ownedItemIds
      : [gender === 'female' ? 'av-base-2' : 'av-base-1', 'room-jerusalem'],
    studyRoomItems: raw.studyRoomItems || [],
    powerUps: raw.powerUps || { freezeTimer: 1, nikudLens: 1 },
    effortCoins: typeof raw.effortCoins === 'number' ? raw.effortCoins : 40,
    totalEffortPoints: typeof raw.totalEffortPoints === 'number' ? raw.totalEffortPoints : 40,
    streakDays: typeof raw.streakDays === 'number' ? raw.streakDays : 1,
    lastPracticeDate: raw.lastPracticeDate || todayIso,
    placementCompleted: Boolean(raw.placementCompleted),
    mastery: raw.mastery || { decoding: 1.5, vocabulary: 1.5, comprehension: 1.5, expression: 1.5 },
    currentStation: raw.currentStation || 1,
    gateClearedStations: raw.gateClearedStations || [],
    errorLog: raw.errorLog || [],
    completedPassages: raw.completedPassages || [],
    completedQuests: raw.completedQuests || [],
    completedHolidays: raw.completedHolidays || [],
    audioPrefs: { ...DEFAULT_AUDIO_PREFS, ...(raw.audioPrefs || {}) },
    vouchersRedeemed: raw.vouchersRedeemed || [],
    recentActivityDates: raw.recentActivityDates?.length ? raw.recentActivityDates : [todayIso],
    storyProgress: {
      ownedHeroIds: raw.storyProgress?.ownedHeroIds?.length
        ? raw.storyProgress.ownedHeroIds
        : ['rashi-dani'],
      completedEpisodeIds: raw.storyProgress?.completedEpisodeIds || [],
      collectedClues: raw.storyProgress?.collectedClues || [],
      activeCampaignId: raw.storyProgress?.activeCampaignId || 'saga-genizah',
    },
    savedCheckpoint: raw.savedCheckpoint,
  };
}

export function sessionUserToTeacherProfile(
  user: CloudSessionUser,
  classIds: string[]
): TeacherProfile {
  const uiRole: TeacherProfile['role'] =
    user.role === 'super_admin'
      ? 'super_admin'
      : user.role === 'school_admin'
        ? 'school_admin'
        : user.staffSpecialty === 'ulpan'
          ? 'ulpan_teacher'
          : 'teacher';

  return {
    id: user.subjectId,
    schoolId: user.schoolId,
    name: user.displayName,
    email: user.email || '',
    role: uiRole,
    cloudRole: user.role === 'student' ? 'teacher' : user.role,
    staffSpecialty: user.staffSpecialty,
    classIds,
  };
}

export function cloudStaffToTeacherProfile(dto: CloudStaffDTO): TeacherProfile {
  const uiRole: TeacherProfile['role'] =
    dto.role === 'super_admin'
      ? 'super_admin'
      : dto.role === 'school_admin'
        ? 'school_admin'
        : dto.staffSpecialty === 'ulpan'
          ? 'ulpan_teacher'
          : 'teacher';
  return {
    id: dto.id,
    schoolId: dto.schoolId,
    name: dto.displayName,
    email: dto.email,
    role: uiRole,
    cloudRole: dto.role,
    staffSpecialty: dto.staffSpecialty,
    classIds: dto.classroomAccess.map((a) => a.classroomId),
  };
}

const ACTIVE_PASSAGE_ID_SET = new Set(PASSAGES_BANK.map((p) => p.id));
const ACTIVE_EPISODE_ID_SET = new Set(RASHI_EPISODES.map((e) => e.id));
const ACTIVE_CLUE_SET = new Set(
  RASHI_EPISODES.flatMap((e) => [e.clueTitleHe, `${e.clueEmoji} ${e.clueTitleHe}`])
);
const ACTIVE_CAMPAIGN_SET = new Set<SagaCampaignId>(ACTIVE_SAGA_CAMPAIGNS);

export function hydrateDatabase(rawDb: Partial<AppDatabase>): AppDatabase {
  const base = buildEmptyDatabase(rawDb.school?.name);
  const rawStoryConfig = rawDb.storyConfig || base.storyConfig;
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

  const sanitizedAssignments = (rawDb.assignments || []).map((asg) => {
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
    ...base,
    ...rawDb,
    version: 4,
    ulpanWorksheets: rawDb.ulpanWorksheets || [],
    storyConfig: safeStoryConfig,
    assignments: sanitizedAssignments,
    students: (rawDb.students || []).map((s, idx) => {
      const gender: Gender = s.gender === 'female' ? 'female' : 'male';
      const defaultAvatar = createDefaultAvatar(gender);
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
        gender,
        studyRoomItems: s.studyRoomItems || [],
        completedPassages: safeCompletedPassages,
        savedCheckpoint: safeCheckpoint,
        avatar: {
          ...defaultAvatar,
          ...s.avatar,
          gender,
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
    return buildEmptyDatabase();
  }
  try {
    const rawV4 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV4) {
      const parsed = JSON.parse(rawV4) as Partial<AppDatabase>;
      if (parsed && Array.isArray(parsed.students)) {
        return hydrateDatabase(parsed);
      }
    }
    const empty = buildEmptyDatabase();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
    return empty;
  } catch {
    return buildEmptyDatabase();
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

export function loadSavedClassCode(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(LAST_CLASS_CODE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveLastClassCode(code: string): void {
  if (typeof window === 'undefined') return;
  try {
    const cleaned = code.trim().toUpperCase();
    if (cleaned) window.localStorage.setItem(LAST_CLASS_CODE_KEY, cleaned);
    else window.localStorage.removeItem(LAST_CLASS_CODE_KEY);
  } catch {
    // ignore
  }
}

let studentSyncTimer: ReturnType<typeof setTimeout> | null = null;
let schoolSyncTimer: ReturnType<typeof setTimeout> | null = null;

export function queueStudentCloudSync(
  student: StudentProfile,
  explicitStudentId?: string,
  immediate = false
): void {
  if (typeof window === 'undefined') return;
  if (studentSyncTimer) {
    clearTimeout(studentSyncTimer);
    studentSyncTimer = null;
  }
  const run = () => {
    void cloudflareAdapter.syncStudentState(student, explicitStudentId);
  };
  if (immediate) {
    run();
  } else {
    studentSyncTimer = setTimeout(run, 650);
  }
}

export function queueSchoolCloudSync(db: AppDatabase, immediate = false): void {
  if (typeof window === 'undefined') return;
  if (schoolSyncTimer) {
    clearTimeout(schoolSyncTimer);
    schoolSyncTimer = null;
  }
  const run = () => {
    void cloudflareAdapter.syncSchoolState(db);
  };
  if (immediate) {
    run();
  } else {
    schoolSyncTimer = setTimeout(run, 650);
  }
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
  genderTrack: 'boys' | 'girls' | 'mixed' = 'boys'
): { db: AppDatabase; classroom: Classroom } {
  const existing = findClassroomByGradeAndNum(db, grade, classNumber);
  if (existing) return { db, classroom: existing };

  const codePrefix = { א: 'A', ב: 'B', ג: 'G', ד: 'D', ה: 'H', ו: 'V' }[grade];
  const newClass: Classroom = {
    id: `class-${codePrefix.toLowerCase()}${classNumber}`,
    schoolId: db.school.id,
    name: `כיתה ${grade}׳${classNumber}`,
    code: `${codePrefix}${classNumber}`,
    grade,
    gradeLabel: `${grade}׳`,
    classNumber,
    genderTrack,
    chumash: defaultChumashForGrade(grade),
    teacherId: db.teachers[0]?.id || '',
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
  const gender: Gender = params.gender || 'male';
  const defaultAvatar = createDefaultAvatar(gender);
  const student: StudentProfile = {
    id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    classId: params.classId,
    name: params.name.trim(),
    gender,
    pinHash: hashPin(params.pin),
    pinType: params.pinType,
    ageSkin,
    frenchLiteracy: params.frenchLiteracy || 'spoken_only',
    ulpanStage,
    timeInIsrael: params.timeInIsrael || 'born_in_israel',
    inUlpan,
    avatar: {
      ...defaultAvatar,
      baseAvatarId: params.baseAvatarId || defaultAvatar.baseAvatarId,
    },
    ownedItemIds: [gender === 'female' ? 'av-base-2' : 'av-base-1', 'room-jerusalem'],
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
      s.id === studentId ? { ...s, pinHash: hashPin(newPin), pinType: 'digits' } : s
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
