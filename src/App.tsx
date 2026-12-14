import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  BookOpen,
  BookOpenCheck,
  Compass,
  LogOut,
  ShoppingBag,
  Sparkles,
  Square,
  UserCog,
  Volume2,
} from 'lucide-react';
import type {
  AppDatabase,
  AudioPrefs,
  AvatarConfig,
  BaseAvatarId,
  Classroom,
  HolidayKey,
  MasteryAxes,
  RashiHeroId,
  SagaCampaignId,
  StudentProfile,
  StudentSessionCheckpoint,
  TeacherVoucherDefinition,
  WearableHatId,
  WearableScarfId,
  WearableSunglassesId,
} from './types/models';
import {
  addClassPointAward,
  buildEmptyDatabase,
  cloudStaffToTeacherProfile,
  completeStoryEpisode,
  hydrateCloudClassroom,
  hydrateCloudStudent,
  hydrateDatabase,
  loadDatabase,
  queueSchoolCloudSync,
  queueStudentCloudSync,
  recordGateChallengeOutcome,
  recordPracticeResult,
  saveDatabase,
  saveStudentCheckpoint,
  sessionUserToTeacherProfile,
  unlockRashiHero,
  updateStudent,
} from './services/dataStore';
import {
  fetchAdminClassrooms,
  fetchAdminStaff,
  fetchAuthMe,
  fetchSchoolState,
  logoutCloudSession,
  type CloudSessionUser,
} from './services/cloudApi';
import { g } from './data/i18nGender';
import { getShelfItemsByTier, SHELF_TIER_META, type ShopItem } from './data/shopCatalog';
import { PASSAGES_BANK } from './data/passagesBank';
import {
  getSpeechPlaybackState,
  playFrenchAudio,
  setLiveAudioSpeed,
  stopSpeech,
  subscribeSpeechPlayback,
} from './services/speechEngine';
import { AUDIO_SPEED_EVENT } from './utils/audioSpeed';
import { AuthScreen } from './components/AuthScreen';
import { PlacementQuest } from './components/PlacementQuest';
import { JourneyMap, type ActiveGameRoute } from './components/JourneyMap';
import { StationGateChallenge } from './components/StationGateChallenge';
import { ReadingDetectiveGame } from './components/games/ReadingDetectiveGame';
import { WordBridgeGame } from './components/games/WordBridgeGame';
import { SentenceArchitectGame } from './components/games/SentenceArchitectGame';
import { ComprehensionQuestGame } from './components/games/ComprehensionQuestGame';
import { MistakeReviewBox } from './components/games/MistakeReviewBox';
import { UlpanBonusHub } from './components/games/UlpanBonusHub';
import { RashiClubAndSaga } from './components/RashiClubAndSaga';
import { ShopAndAvatar } from './components/ShopAndAvatar';
import { TeacherDashboard } from './components/teacher/TeacherDashboard';
import { UlpanDashboard } from './components/teacher/UlpanDashboard';
import { AudioControls } from './components/AudioControls';
import { HoopoeMascot } from './components/HoopoeMascot';

function describeRouteLabelHe(r: ActiveGameRoute): string {
  switch (r.view) {
    case 'rashi_club':
      return 'חבורת רש״י והעלילה';
    case 'shop':
      return 'החנות והאווטאר';
    case 'ulpan_hub':
      return 'פינת האולפן';
    case 'detective':
      return 'בלש הקריאה';
    case 'word_bridge':
      return 'גשר המילים';
    case 'sentences':
      return 'בונה המשפטים';
    case 'comprehension':
      return 'ספריית הסיפורים';
    case 'gate_challenge':
      return 'אתגר מפתח השער';
    case 'review_box':
      return 'תיבת התיקונים';
    default:
      return 'מפת המסע';
  }
}

function checkpointToRoute(cp?: StudentSessionCheckpoint): ActiveGameRoute {
  if (!cp) return { view: 'map' };
  switch (cp.view) {
    case 'rashi_club':
      return { view: 'rashi_club' };
    case 'shop':
      return { view: 'shop' };
    case 'ulpan_hub':
      return {
        view: 'ulpan_hub',
        activity:
          (cp.detail?.activity as 'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge' | 'worksheet') ||
          'alefbet',
      };
    case 'detective':
      return { view: 'detective' };
    case 'word_bridge':
      return {
        view: 'word_bridge',
        track: cp.detail?.track as 'chumash' | 'everyday' | 'false_gender' | 'winter_holidays' | undefined,
      };
    case 'sentences':
      return { view: 'sentences' };
    case 'comprehension':
      return {
        view: 'comprehension',
        passageId: cp.detail?.passageId,
        filter: (cp.detail?.filter as 'all' | 'winter_nature' | 'holiday') || 'all',
      };
    case 'gate_challenge':
      return { view: 'gate_challenge' };
    case 'review_box':
      return { view: 'review_box' };
    default:
      return { view: 'map' };
  }
}

function routeToCheckpoint(r: ActiveGameRoute): StudentSessionCheckpoint {
  const detail: Record<string, string | undefined> = {};
  if (r.view === 'ulpan_hub' && r.activity) detail.activity = r.activity;
  if (r.view === 'word_bridge' && r.track) detail.track = r.track;
  if (r.view === 'comprehension') {
    if (r.passageId) detail.passageId = r.passageId;
    if (r.filter) detail.filter = r.filter;
  }
  return {
    view: r.view,
    detail,
    savedAt: new Date().toISOString(),
    labelHe: describeRouteLabelHe(r),
  };
}

export function App() {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [authBootLoading, setAuthBootLoading] = useState(true);
  const [systemInitialized, setSystemInitialized] = useState<boolean | null>(null);
  const [cloudUser, setCloudUser] = useState<CloudSessionUser | null>(null);
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [activeTeacherId, setActiveTeacherId] = useState<string | null>(null);
  const [route, setRoute] = useState<ActiveGameRoute>({ view: 'map' });
  const [rewardToast, setRewardToast] = useState<{ coins: number; text: string } | null>(null);
  const [previewHolidayOverride, setPreviewHolidayOverride] = useState<HolidayKey | null>(null);

  // Teacher Inspection Mode (available ONLY after staff authentication)
  const [teacherInspectorMode, setTeacherInspectorMode] = useState(false);
  const [teacherUnlockedAll, setTeacherUnlockedAll] = useState(false);
  const [forcePlacementPreview, setForcePlacementPreview] = useState(false);

  const exitDialogRef = useRef<HTMLDialogElement>(null);
  const intentionalExitRef = useRef(false);
  const speechPlayback = useSyncExternalStore(
    subscribeSpeechPlayback,
    getSpeechPlaybackState,
    getSpeechPlaybackState
  );
  const isExitFrPlaying =
    speechPlayback.isPlaying &&
    speechPlayback.lang === 'fr' &&
    speechPlayback.activeKey === 'exit_confirm_fr';

  const activeStudent = db.students.find((s) => s.id === activeStudentId) || null;
  const activeTeacher = db.teachers.find((t) => t.id === activeTeacherId) || null;
  const activeClassroom = activeStudent
    ? db.classrooms.find((c) => c.id === activeStudent.classId)
    : undefined;

  const hydrateStaffWorkspace = async (user: CloudSessionUser, schoolName?: string) => {
    const [classroomsRes, schoolStateRes, staffRes] = await Promise.all([
      fetchAdminClassrooms(),
      fetchSchoolState().catch(() => ({ state: {} as Record<string, unknown> })),
      user.role === 'super_admin' || user.role === 'school_admin'
        ? fetchAdminStaff().catch(() => ({ staff: [] }))
        : Promise.resolve({ staff: [] }),
    ]);

    const classrooms = classroomsRes.classrooms.map(hydrateCloudClassroom);
    const classById = new Map(classrooms.map((c) => [c.id, c]));
    const students = classroomsRes.students.map((s) =>
      hydrateCloudStudent(s, classById.get(s.classroomId))
    );
    const staffProfiles = staffRes.staff.map(cloudStaffToTeacherProfile);
    const selfProfile = sessionUserToTeacherProfile(
      user,
      classrooms.map((c) => c.id)
    );
    const teachers = staffProfiles.some((t) => t.id === selfProfile.id)
      ? staffProfiles.map((t) => (t.id === selfProfile.id ? { ...t, classIds: selfProfile.classIds } : t))
      : [selfProfile, ...staffProfiles];

    const shared = (schoolStateRes.state || {}) as Partial<AppDatabase>;
    const hydrated = hydrateDatabase({
      ...buildEmptyDatabase(schoolName || db.school.name),
      ...shared,
      school: {
        id: user.schoolId,
        name: schoolName || db.school.name,
        stream: 'תתמ"ד',
        activeGrades: ['א', 'ב', 'ג', 'ד', 'ה', 'ו'],
      },
      classrooms,
      teachers,
      students,
    });

    setDb(saveDatabase(hydrated));
    setCloudUser(user);
    setActiveStudentId(null);
    setActiveTeacherId(selfProfile.id);
  };

  const hydrateStudentWorkspace = async (
    user: CloudSessionUser,
    classroom: Classroom,
    student: StudentProfile,
    schoolName?: string
  ) => {
    const schoolStateRes = await fetchSchoolState().catch(() => ({
      state: {} as Record<string, unknown>,
    }));
    const shared = (schoolStateRes.state || {}) as Partial<AppDatabase>;
    const hydrated = hydrateDatabase({
      ...buildEmptyDatabase(schoolName || db.school.name),
      ...shared,
      school: {
        id: user.schoolId,
        name: schoolName || db.school.name,
        stream: 'תתמ"ד',
        activeGrades: ['א', 'ב', 'ג', 'ד', 'ה', 'ו'],
      },
      classrooms: [classroom],
      teachers: [],
      students: [student],
    });
    const hydratedStudent = hydrated.students[0] || student;
    setDb(saveDatabase(hydrated));
    setCloudUser(user);
    setActiveTeacherId(null);
    setForcePlacementPreview(false);
    setActiveStudentId(hydratedStudent.id);
    const restoredRoute = checkpointToRoute(hydratedStudent.savedCheckpoint);
    setRoute(restoredRoute);
    if (hydratedStudent.savedCheckpoint && hydratedStudent.savedCheckpoint.view !== 'map') {
      setRewardToast({
        coins: 0,
        text: g(
          `ברוך השב! המשכנו אוטומטית מנקודת העצירה שלך: ${hydratedStudent.savedCheckpoint.labelHe}`,
          `ברוכה השבה! המשכנו אוטומטית מנקודת העצירה שלך: ${hydratedStudent.savedCheckpoint.labelHe}`,
          hydratedStudent.gender
        ),
      });
    } else {
      setRewardToast(null);
    }
  };

  // Restore active Cloudflare D1 session on page load
  useEffect(() => {
    let active = true;
    void fetchAuthMe()
      .then(async (me) => {
        if (!active) return;
        setSystemInitialized(me.initialized);
        if (me.school?.name) {
          setDb((prev) => ({
            ...prev,
            school: { ...prev.school, id: me.school.id, name: me.school.name },
          }));
        }
        if (me.authenticated && me.user) {
          if (me.user.subjectType === 'staff') {
            await hydrateStaffWorkspace(me.user, me.school?.name);
          } else if (me.user.subjectType === 'student' && me.classroom && me.student) {
            const cls = hydrateCloudClassroom(me.classroom);
            const stu = hydrateCloudStudent(me.student, cls);
            await hydrateStudentWorkspace(me.user, cls, stu, me.school?.name);
          }
        }
      })
      .catch(() => {
        if (!active) return;
        setSystemInitialized(null);
      })
      .finally(() => {
        if (active) setAuthBootLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdateDb = (nextDb: AppDatabase) => {
    const saved = saveDatabase(nextDb);
    setDb(saved);

    if (cloudUser?.subjectType === 'student' && activeStudentId) {
      const updatedStu = saved.students.find((s) => s.id === activeStudentId);
      if (updatedStu) {
        queueStudentCloudSync(updatedStu);
      }
    } else if (cloudUser?.subjectType === 'staff') {
      if (activeStudentId) {
        const updatedStu = saved.students.find((s) => s.id === activeStudentId);
        if (updatedStu) {
          queueStudentCloudSync(updatedStu, updatedStu.id);
        }
      }
      queueSchoolCloudSync(saved);
    }
  };

  // Quick speed picker (InlineSpeedPicker) → persist chosen read-aloud speed on the active student
  useEffect(() => {
    const onSpeed = (e: Event) => {
      const speed = (e as CustomEvent<{ speed: number }>).detail?.speed;
      if (!activeStudentId || typeof speed !== 'number') return;
      const next = updateStudent(db, activeStudentId, (s) => ({
        ...s,
        audioPrefs: { ...s.audioPrefs, speed },
      }));
      handleUpdateDb(next);
    };
    window.addEventListener(AUDIO_SPEED_EVENT, onSpeed);
    return () => window.removeEventListener(AUDIO_SPEED_EVENT, onSpeed);
  });

  // Continuous Auto-Save Checkpoint whenever student navigates or hides tab
  useEffect(() => {
    if (!activeStudentId || activeTeacherId) return;
    const cp = routeToCheckpoint(route);
    setDb((prev) => {
      const target = prev.students.find((s) => s.id === activeStudentId);
      if (!target) return prev;
      if (
        target.savedCheckpoint?.view === cp.view &&
        JSON.stringify(target.savedCheckpoint?.detail || {}) === JSON.stringify(cp.detail || {})
      ) {
        return prev;
      }
      const next = saveStudentCheckpoint(prev, activeStudentId, cp);
      const updatedStu = next.students.find((s) => s.id === activeStudentId);
      if (updatedStu && cloudUser) {
        queueStudentCloudSync(
          updatedStu,
          cloudUser.subjectType === 'staff' ? updatedStu.id : undefined
        );
      }
      return next;
    });
  }, [activeStudentId, activeTeacherId, route, cloudUser]);

  // Browser Back button + close tab protection while in student session
  useEffect(() => {
    if (!activeStudentId || activeTeacherId || teacherInspectorMode) return;
    if (typeof window === 'undefined') return;

    intentionalExitRef.current = false;
    window.history.pushState({ masaaGuard: true }, '');

    const handlePopState = () => {
      if (intentionalExitRef.current) return;
      window.history.pushState({ masaaGuard: true }, '');
      if (exitDialogRef.current && !exitDialogRef.current.open) {
        exitDialogRef.current.showModal();
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (intentionalExitRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };

    const handleVisibilitySave = () => {
      const stu = db.students.find((s) => s.id === activeStudentId);
      if (stu && cloudUser) {
        queueStudentCloudSync(
          stu,
          cloudUser.subjectType === 'staff' ? stu.id : undefined,
          true
        );
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleVisibilitySave);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleVisibilitySave);
    };
  }, [activeStudentId, activeTeacherId, teacherInspectorMode, db.students, cloudUser]);

  const navigateWithSave = (nextRoute: ActiveGameRoute) => {
    stopSpeech();
    setForcePlacementPreview(false);
    setRewardToast(null);
    setRoute(nextRoute);
  };

  const handleStudentLogin = (stu: StudentProfile) => {
    stopSpeech();
    setActiveTeacherId(null);
    setForcePlacementPreview(false);
    setActiveStudentId(stu.id);
    const restoredRoute = checkpointToRoute(stu.savedCheckpoint);
    setRoute(restoredRoute);
    setRewardToast(null);
  };

  const startInspectorMode = () => {
    if (cloudUser?.subjectType !== 'staff') return;
    stopSpeech();
    setTeacherInspectorMode(true);
    setTeacherUnlockedAll(true);
    setActiveTeacherId(null);
    setForcePlacementPreview(false);
    if (!activeStudentId && db.students[0]) {
      setActiveStudentId(db.students[0].id);
    }
    setRoute({ view: 'map' });
  };

  const performConfirmedLogout = () => {
    stopSpeech();
    intentionalExitRef.current = true;
    if (activeStudentId) {
      const next = saveStudentCheckpoint(db, activeStudentId, routeToCheckpoint(route));
      setDb(next);
      const stu = next.students.find((s) => s.id === activeStudentId);
      if (stu && cloudUser) {
        queueStudentCloudSync(
          stu,
          cloudUser.subjectType === 'staff' ? stu.id : undefined,
          true
        );
      }
    }
    if (exitDialogRef.current?.open) {
      exitDialogRef.current.close();
    }
    void logoutCloudSession().catch(() => {});
    setCloudUser(null);
    setActiveStudentId(null);
    setActiveTeacherId(null);
    setTeacherInspectorMode(false);
    setTeacherUnlockedAll(false);
    setForcePlacementPreview(false);
    setRoute({ view: 'map' });
    setRewardToast(null);
  };

  const requestStudentExit = () => {
    if (teacherInspectorMode || cloudUser?.subjectType === 'staff') {
      if (cloudUser?.subjectType === 'staff') {
        stopSpeech();
        setTeacherInspectorMode(false);
        setActiveStudentId(null);
        setActiveTeacherId(cloudUser.subjectId);
        return;
      }
      performConfirmedLogout();
      return;
    }
    if (exitDialogRef.current && !exitDialogRef.current.open) {
      exitDialogRef.current.showModal();
    } else {
      performConfirmedLogout();
    }
  };

  const renderInspectorBar = () => {
    if (!teacherInspectorMode) return null;
    return (
      <div
        role="region"
        aria-label="סרגל בדיקה מהירה למורה"
        style={{
          background: '#0F172A',
          color: '#FFFFFF',
          padding: '0.55rem 0.85rem',
          borderBottom: '3px solid #F59E0B',
          position: 'sticky',
          top: 0,
          zIndex: 50,
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.45rem',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.82rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
          <span className="pill-badge" style={{ background: '#F59E0B', color: '#0F172A', fontSize: '0.76rem' }}>
            🔍 מצב בדיקה מלא למורה
          </span>

          {db.students.length > 0 && (
            <select
              aria-label="החלף תלמיד לבדיקה ללא סיסמה"
              value={activeStudentId || db.students[0].id}
              onChange={(e) => {
                setActiveTeacherId(null);
                setForcePlacementPreview(false);
                setActiveStudentId(e.target.value);
                setRoute({ view: 'map' });
              }}
              style={{
                padding: '0.28rem 0.5rem',
                borderRadius: 8,
                background: '#1E293B',
                color: '#FFFFFF',
                border: '1px solid #475569',
                fontSize: '0.8rem',
              }}
            >
              {db.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.frenchLiteracy === 'reads_french' ? 'קורא צר׳' : 'שמיעה בלבד'})
                </option>
              ))}
            </select>
          )}

          {[
            { lbl: 'מפת מסע', fn: () => { setActiveTeacherId(null); navigateWithSave({ view: 'map' }); } },
            { lbl: 'מבדק פתיחה', fn: () => { setActiveTeacherId(null); setForcePlacementPreview(true); } },
            { lbl: 'חבורת רש״י', fn: () => { setActiveTeacherId(null); navigateWithSave({ view: 'rashi_club' }); } },
            { lbl: 'חנות ואווטאר', fn: () => { setActiveTeacherId(null); navigateWithSave({ view: 'shop' }); } },
            { lbl: 'פינת אולפן', fn: () => { setActiveTeacherId(null); navigateWithSave({ view: 'ulpan_hub', activity: 'worksheet' }); } },
            { lbl: 'בלש', fn: () => { setActiveTeacherId(null); navigateWithSave({ view: 'detective' }); } },
            { lbl: 'מילים', fn: () => { setActiveTeacherId(null); navigateWithSave({ view: 'word_bridge', track: 'chumash' }); } },
            { lbl: 'משפטים', fn: () => { setActiveTeacherId(null); navigateWithSave({ view: 'sentences' }); } },
            { lbl: 'סיפורים', fn: () => { setActiveTeacherId(null); navigateWithSave({ view: 'comprehension', filter: 'all' }); } },
            { lbl: 'לוח מחנך', fn: () => { setForcePlacementPreview(false); setActiveTeacherId(db.teachers.find((t) => t.role === 'teacher')?.id || 'teacher-1'); } },
            { lbl: 'לוח מורת אולפן', fn: () => { setForcePlacementPreview(false); setActiveTeacherId(db.teachers.find((t) => t.role === 'ulpan_teacher')?.id || 'teacher-ulpan-1'); } },
          ].map((btn) => (
            <button
              key={btn.lbl}
              type="button"
              onClick={btn.fn}
              style={{
                background: '#1E293B',
                color: '#F8FAFC',
                border: '1px solid #475569',
                borderRadius: 8,
                padding: '0.25rem 0.55rem',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {btn.lbl}
            </button>
          ))}

          {activeStudent && (
            <button
              type="button"
              onClick={() => {
                handleUpdateDb(
                  updateStudent(db, activeStudent.id, (s) => ({
                    ...s,
                    effortCoins: s.effortCoins + 500,
                    totalEffortPoints: s.totalEffortPoints + 500,
                  }))
                );
              }}
              style={{
                background: '#065F46',
                color: '#ECFDF5',
                border: '1px solid #34D399',
                borderRadius: 8,
                padding: '0.25rem 0.55rem',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              +500 🪙 לבדיקה
            </button>
          )}

          <button
            type="button"
            onClick={() => setTeacherUnlockedAll((v) => !v)}
            style={{
              background: teacherUnlockedAll ? '#4C1D95' : '#334155',
              color: '#FFFFFF',
              border: '1px solid #A78BFA',
              borderRadius: 8,
              padding: '0.25rem 0.55rem',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {teacherUnlockedAll ? '🔓 כל הפרקים פתוחים' : '🔒 פתח כל הפרקים'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (cloudUser?.subjectType === 'staff') {
              stopSpeech();
              setTeacherInspectorMode(false);
              setActiveStudentId(null);
              setActiveTeacherId(cloudUser.subjectId);
            } else {
              performConfirmedLogout();
            }
          }}
          style={{
            background: '#991B1B',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: 8,
            padding: '0.3rem 0.65rem',
            fontWeight: 700,
            cursor: 'pointer',
            fontSize: '0.78rem',
          }}
        >
          סגור מצב בדיקה
        </button>
      </div>
    );
  };

  if (authBootLoading) {
    return (
      <div style={{ minBlockSize: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
        <div className="game-card" style={{ textAlign: 'center', maxWidth: 360 }}>
          <HoopoeMascot size={72} mood="happy" />
          <p style={{ fontWeight: 700, color: 'var(--teal-dark)', margin: '0.75rem 0 0' }}>
            טוען את מסע לשון הקודש...
          </p>
        </div>
      </div>
    );
  }

  if (activeTeacher) {
    if (activeTeacher.role === 'ulpan_teacher') {
      return (
        <>
          {renderInspectorBar()}
          <UlpanDashboard
            db={db}
            ulpanTeacher={activeTeacher}
            onUpdateDb={handleUpdateDb}
            onLogout={performConfirmedLogout}
            onEnterTeacherInspector={startInspectorMode}
            onLaunchStudentBonusSession={(stu, activity) => {
              stopSpeech();
              setActiveTeacherId(null);
              setForcePlacementPreview(false);
              setActiveStudentId(stu.id);
              setRoute({ view: 'ulpan_hub', activity: activity || 'alefbet' });
              setRewardToast(null);
            }}
          />
        </>
      );
    }
    return (
      <>
        {renderInspectorBar()}
        <TeacherDashboard
          db={db}
          teacher={activeTeacher}
          previewHolidayOverride={previewHolidayOverride}
          onSetPreviewHoliday={setPreviewHolidayOverride}
          onUpdateDb={handleUpdateDb}
          onRefreshCloudData={async () => {
            if (cloudUser?.subjectType === 'staff') {
              await hydrateStaffWorkspace(cloudUser, db.school.name);
            }
          }}
          onLogout={performConfirmedLogout}
          onEnterTeacherInspector={startInspectorMode}
          onPreviewStudentMode={(stu) => handleStudentLogin(stu)}
        />
      </>
    );
  }

  if (!activeStudent) {
    return (
      <AuthScreen
        schoolName={db.school.name}
        initialInitialized={systemInitialized}
        onStudentAuthenticated={({ user, classroom, student }) => {
          void hydrateStudentWorkspace(user, classroom, student, db.school.name);
        }}
        onStaffAuthenticated={(user) => {
          setSystemInitialized(true);
          void hydrateStaffWorkspace(user, db.school.name);
        }}
      />
    );
  }

  if ((!activeStudent.placementCompleted || forcePlacementPreview) && route.view !== 'ulpan_hub') {
    return (
      <>
        {renderInspectorBar()}
        <PlacementQuest
          student={activeStudent}
          onComplete={(res) => {
            const next = updateStudent(db, activeStudent.id, (s) => ({
              ...s,
              placementCompleted: true,
              mastery: res.mastery,
              currentStation: res.station,
              frenchLiteracy: res.frenchLiteracy,
              ulpanStage: res.ulpanStage,
              inUlpan: res.inUlpan,
              ulpanGroupId:
                s.ulpanGroupId ||
                (res.ulpanStage === 'pre_reader'
                  ? 'grp-alefbet'
                  : res.ulpanStage === 'technical_reader'
                    ? 'grp-tech'
                    : undefined),
            }));
            handleUpdateDb(next);
            setForcePlacementPreview(false);
            if (res.ulpanStage === 'pre_reader' || res.ulpanStage === 'technical_reader') {
              setRoute({
                view: 'ulpan_hub',
                activity: res.ulpanStage === 'technical_reader' ? 'meaning_bridge' : 'alefbet',
              });
            } else {
              setRoute({ view: 'map' });
            }
          }}
        />
      </>
    );
  }

  const handleAudioPrefsChange = (nextPrefs: AudioPrefs) => {
    setLiveAudioSpeed(nextPrefs.speed);
    const next = updateStudent(db, activeStudent.id, (s) => ({
      ...s,
      audioPrefs: nextPrefs,
    }));
    handleUpdateDb(next);
  };

  const completeRoundAndCelebrate = (params: {
    axis: keyof MasteryAxes;
    accuracyPercent: number;
    itemLevel: number;
    mistakes?: Parameters<typeof recordPracticeResult>[2]['mistakes'];
    completedPassageId?: string;
    completedHolidayKey?: HolidayKey;
    resolvedErrorIds?: string[];
    isMistakeFix?: boolean;
    assignmentId?: string;
    completedUlpanBonusId?: string;
    completedWorksheetId?: string;
    completedItemIds?: string[];
    missionKey?: string;
  }) => {
    const {
      db: afterOutcome,
      coinsEarned,
      breakdownHe,
      isRepeat,
    } = recordPracticeResult(db, activeStudent.id, params);
    let finalDb = afterOutcome;
    if (params.assignmentId) {
      finalDb = saveDatabase({
        ...afterOutcome,
        assignments: afterOutcome.assignments.map((a) =>
          a.id !== params.assignmentId
            ? a
            : {
                ...a,
                results: {
                  ...a.results,
                  [activeStudent.id]: {
                    completedAt: new Date().toISOString().slice(0, 10),
                    scorePercent: params.accuracyPercent,
                    mistakesCount: params.mistakes?.length || 0,
                    timeSpentSec: 120,
                  },
                },
              }
        ),
      });
    }
    setDb(finalDb);
    setRoute({ view: 'map' });
    setRewardToast({
      coins: coinsEarned,
      text: isRepeat
        ? `חזרה מעולה! זכית ב-${coinsEarned} מטבעות ונקודות. על משימה חדשה מקבלים פי 4 מטבעות ונקודות ⭐`
        : `כל הכבוד! זכית ב-${coinsEarned} מטבעות מאמץ (${breakdownHe})`,
    });
  };

  const handleUpdateAvatarFree = (nextAvatar: AvatarConfig) => {
    handleUpdateDb(updateStudent(db, activeStudent.id, (s) => ({ ...s, avatar: nextAvatar })));
  };

  const handleBuyItem = (item: ShopItem) => {
    let completedShelfTier: (1 | 2 | 3) | null = null;
    let next = updateStudent(db, activeStudent.id, (s) => {
      if (s.effortCoins < item.cost) return s;
      if (item.slot === 'powerup') {
        const nextPwr = { ...s.powerUps };
        if (item.value === 'freezeTimer') nextPwr.freezeTimer += 1;
        if (item.value === 'nikudLens') nextPwr.nikudLens += 1;
        return { ...s, effortCoins: s.effortCoins - item.cost, powerUps: nextPwr };
      }
      if (item.slot === 'studyRoom') {
        const prevRoomItems = s.studyRoomItems || [];
        const updatedRoomItems = prevRoomItems.includes(item.value)
          ? prevRoomItems
          : [...prevRoomItems, item.value];
        const tier = item.shelfTier || 1;
        const tierItems = getShelfItemsByTier(tier);
        const wasComplete = tierItems.every((ti) => prevRoomItems.includes(ti.value));
        const isNowComplete = tierItems.every((ti) => updatedRoomItems.includes(ti.value));
        if (!wasComplete && isNowComplete) {
          completedShelfTier = tier;
        }
        return {
          ...s,
          effortCoins: s.effortCoins - item.cost,
          studyRoomItems: updatedRoomItems,
          ownedItemIds: s.ownedItemIds.includes(item.id) ? s.ownedItemIds : [...s.ownedItemIds, item.id],
        };
      }
      const av = { ...s.avatar };
      if (item.slot === 'baseAvatar') av.baseAvatarId = item.value as BaseAvatarId;
      if (item.slot === 'hat') av.hat = item.value as WearableHatId;
      if (item.slot === 'sunglasses') av.sunglasses = item.value as WearableSunglassesId;
      if (item.slot === 'scarf') av.scarf = item.value as WearableScarfId;
      if (item.slot === 'kippah') av.kippah = item.value as AvatarConfig['kippah'];
      if (item.slot === 'hair') av.hairStyle = item.value as AvatarConfig['hairStyle'];
      if (item.slot === 'peyot') av.peyot = item.value as AvatarConfig['peyot'];
      if (item.slot === 'shirt') av.shirt = item.value as AvatarConfig['shirt'];
      if (item.slot === 'glasses') av.glasses = item.value as AvatarConfig['glasses'];
      if (item.slot === 'accessory') av.accessory = item.value as AvatarConfig['accessory'];
      if (item.slot === 'companion') av.companion = item.value as AvatarConfig['companion'];
      if (item.slot === 'room') av.roomTheme = item.value as AvatarConfig['roomTheme'];

      return {
        ...s,
        effortCoins: s.effortCoins - item.cost,
        ownedItemIds: s.ownedItemIds.includes(item.id) ? s.ownedItemIds : [...s.ownedItemIds, item.id],
        avatar: av,
      };
    });

    const finishedTier = completedShelfTier as (1 | 2 | 3) | null;
    if (finishedTier !== null) {
      const tierMeta = SHELF_TIER_META[finishedTier];
      const reasonTag = `מדף ${finishedTier}`;
      const alreadyRecommended = (next.classPointAwards || []).some(
        (a) => a.studentId === activeStudent.id && a.reason.includes(reasonTag)
      );
      if (!alreadyRecommended) {
        next = addClassPointAward(next, {
          studentId: activeStudent.id,
          classId: activeStudent.classId,
          points: tierMeta.bonusClassPoints,
          reason: `המלצת מערכת: השלמת כל 6 האוצרות ב${reasonTag} בספריית הגיבור (${tierMeta.badge})`,
          awardedByTeacherId: 'system-shelf',
          awardedByName: 'ספריית הגיבור (המלצה אוטומטית)',
          awardedByRole: 'teacher',
        });
      }
      setRewardToast({
        coins: 0,
        text: `🏆 כל הכבוד! השלמת את ${reasonTag} (${tierMeta.badge}) ונשלחה למחנך המלצה ל-${tierMeta.bonusClassPoints} נקודות כיתה!`,
      });
    }

    handleUpdateDb(next);
  };

  const handleRedeemVoucher = (voucher: TeacherVoucherDefinition) => {
    const next = updateStudent(db, activeStudent.id, (s) => {
      if (s.effortCoins < voucher.cost) return s;
      return {
        ...s,
        effortCoins: s.effortCoins - voucher.cost,
        vouchersRedeemed: [
          {
            id: `red-${Date.now()}`,
            voucherId: voucher.id,
            title: voucher.title,
            cost: voucher.cost,
            requestedAt: new Date().toISOString().slice(0, 10),
            status: 'pending',
          },
          ...s.vouchersRedeemed,
        ],
      };
    });
    handleUpdateDb(next);
  };

  const handleGateChallengeComplete = (result: { correctCount: number; passed: boolean }) => {
    const outcome = recordGateChallengeOutcome(db, activeStudent.id, result.correctCount);
    handleUpdateDb(outcome.db);
    if (outcome.passed) {
      setRewardToast({
        coins: outcome.coinsEarned,
        text: `🔑 יש! פתחת את השער לתחנה ${outcome.nextStation}${outcome.coinsEarned > 0 ? ` (+${outcome.coinsEarned} מטבעות ונקודות בונוס)` : ''}!`,
      });
    } else if (outcome.coinsEarned > 0) {
      setRewardToast({
        coins: outcome.coinsEarned,
        text: `🌟 איזה מאמץ! זכית ב-${outcome.coinsEarned} מטבעות השתתפות — עוד תרגול קצר ונפתח את השער!`,
      });
    }
  };

  const classVouchers = db.teacherVouchers.filter((v) => v.classId === activeStudent.classId);
  const showUlpanNav = activeStudent.inUlpan || activeStudent.ulpanStage !== 'none';

  return (
    <div className={`app-shell ${activeStudent.ageSkin === 'young' ? 'age-young' : 'age-older'}`}>
      {renderInspectorBar()}

      {/* Top Bar */}
      <header className="app-topbar" style={{ top: teacherInspectorMode ? 44 : 0 }}>
        <div className="app-topbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
            <HoopoeMascot size={36} animate={false} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '1.02rem', color: 'var(--teal-dark)' }}>מסע בארץ לשון הקודש</strong>
              {previewHolidayOverride && (
                <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.72rem' }}>
                  תצוגה מקדימה לחג
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <AudioControls prefs={activeStudent.audioPrefs} onChange={handleAudioPrefsChange} compact popoverMode />
            <span
              className="pill-badge"
              style={{
                background: '#FFFBEB',
                color: '#92400E',
                border: '1.5px solid #FCD34D',
                fontSize: '0.82rem',
              }}
              title="מטבעות לקנייה בחנות — יורדים כשקונים אוצרות, קלפים וצ׳ופרים"
            >
              🪙 <strong>{activeStudent.effortCoins}</strong>
              <span className="hide-mobile" style={{ fontWeight: 600, fontSize: '0.74rem' }}>מטבעות</span>
            </span>
            <span
              className="pill-badge"
              style={{
                background: '#EEF2FF',
                color: '#3730A3',
                border: '1.5px solid #A5B4FC',
                fontSize: '0.82rem',
              }}
              title="נקודות מאמץ מצטברות — לא יורדות לעולם! פותחות פרקים ותכנים חדשים"
            >
              ⭐ <strong>{activeStudent.totalEffortPoints}</strong>
              <span className="hide-mobile" style={{ fontWeight: 600, fontSize: '0.74rem' }}>מאמץ</span>
            </span>
            <button type="button" className="btn-soft" onClick={requestStudentExit} style={{ padding: '0.35rem 0.75rem', fontSize: '0.84rem' }}>
              <LogOut size={15} aria-hidden="true" />
              צא
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className="app-body">
        {/* Desktop Sidebar */}
        <aside className="desktop-sidebar" aria-label="תפריט ניווט ראשי">
          <button
            type="button"
            className={route.view === 'map' ? 'btn-primary' : 'btn-soft'}
            style={{ justifyContent: 'flex-start' }}
            onClick={() => navigateWithSave({ view: 'map' })}
          >
            <Compass size={18} aria-hidden="true" />
            מַפַּת הַמַּסָּע
          </button>
          <button
            type="button"
            className={route.view === 'rashi_club' ? 'btn-gold' : 'btn-soft'}
            style={{ justifyContent: 'flex-start' }}
            onClick={() => navigateWithSave({ view: 'rashi_club' })}
          >
            <Sparkles size={18} aria-hidden="true" />
            חֲבוּרַת רַשִׁ״י וְהַקְּלָפִים
          </button>
          <button
            type="button"
            className={route.view === 'comprehension' ? 'btn-primary' : 'btn-soft'}
            style={{ justifyContent: 'flex-start' }}
            onClick={() => navigateWithSave({ view: 'comprehension', filter: 'all' })}
          >
            <BookOpen size={18} aria-hidden="true" />
            סִפְרִיַּת הַסִּפּוּרִים
          </button>
          <button
            type="button"
            className={route.view === 'shop' ? 'btn-primary' : 'btn-soft'}
            style={{ justifyContent: 'flex-start' }}
            onClick={() => navigateWithSave({ view: 'shop' })}
          >
            <ShoppingBag size={18} aria-hidden="true" />
            חֲנוּת וְאָוָוטָאר
          </button>
          <button
            type="button"
            className={route.view === 'review_box' ? 'btn-primary' : 'btn-soft'}
            style={{ justifyContent: 'flex-start' }}
            onClick={() => navigateWithSave({ view: 'review_box' })}
          >
            <Sparkles size={18} aria-hidden="true" />
            תֵּיבַת הַתִּקּוּנִים ({activeStudent.errorLog.filter((e) => !e.resolved).length})
          </button>
          {showUlpanNav && (
            <button
              type="button"
              className={route.view === 'ulpan_hub' ? 'btn-primary' : 'btn-soft'}
              style={{
                justifyContent: 'flex-start',
                background: route.view === 'ulpan_hub' ? undefined : '#FCE7F3',
                color: route.view === 'ulpan_hub' ? undefined : '#9D174D',
                borderColor: route.view === 'ulpan_hub' ? undefined : '#FBCFE8',
              }}
              onClick={() =>
                navigateWithSave({
                  view: 'ulpan_hub',
                  activity: activeStudent.ulpanStage === 'technical_reader' ? 'meaning_bridge' : 'alefbet',
                })
              }
            >
              <BookOpenCheck size={18} aria-hidden="true" />
              פִּינַת הָאוּלְפָּן (בּוֹנוּס)
            </button>
          )}
          {cloudUser?.subjectType === 'staff' && (
            <>
              <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', marginBlock: '0.4rem' }} />
              <button
                type="button"
                className="btn-soft"
                style={{ justifyContent: 'flex-start', fontSize: '0.86rem' }}
                onClick={() => {
                  stopSpeech();
                  setTeacherInspectorMode(false);
                  setActiveStudentId(null);
                  setActiveTeacherId(cloudUser.subjectId);
                }}
              >
                <UserCog size={17} aria-hidden="true" />
                חזרה ללוח המורה
              </button>
            </>
          )}
        </aside>

        {/* Active View */}
        <main style={{ minWidth: 0 }}>
          {rewardToast && (
            <div
              className="anim-pop"
              style={{
                marginBottom: '1rem',
                background: 'linear-gradient(135deg, #FEF3C7 0%, #DCFCE7 100%)',
                border: '2px solid #F59E0B',
                borderRadius: 18,
                padding: '0.85rem 1.1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                fontWeight: 700,
              }}
            >
              <span>🎉 {rewardToast.text}</span>
              <button type="button" className="btn-soft" style={{ padding: '0.25rem 0.65rem' }} onClick={() => setRewardToast(null)}>
                סגור
              </button>
            </div>
          )}

          {route.view === 'map' && (
            <JourneyMap
              student={activeStudent}
              classroom={activeClassroom}
              assignments={db.assignments}
              storyConfig={db.storyConfig}
              previewHolidayOverride={previewHolidayOverride}
              onNavigate={(r) => navigateWithSave(r)}
            />
          )}

          {route.view === 'gate_challenge' && (() => {
            const nextNewPassage =
              PASSAGES_BANK.find(
                (p) =>
                  p.level === activeStudent.currentStation &&
                  !activeStudent.completedPassages.includes(p.id)
              ) ||
              PASSAGES_BANK.find(
                (p) =>
                  p.level <= activeStudent.currentStation &&
                  !activeStudent.completedPassages.includes(p.id)
              );
            return (
              <StationGateChallenge
                student={activeStudent}
                recommendedMissionLabel={
                  nextNewPassage ? `קרא סיפור חדש: ${nextNewPassage.titlePlain}` : 'תרגול מילים חדש'
                }
                onExit={() => navigateWithSave({ view: 'map' })}
                onGoToRecommendedMission={() => {
                  if (nextNewPassage) {
                    navigateWithSave({ view: 'comprehension', passageId: nextNewPassage.id });
                  } else {
                    navigateWithSave({ view: 'word_bridge', track: 'chumash' });
                  }
                }}
                onCompleteChallenge={handleGateChallengeComplete}
              />
            );
          })()}

          {route.view === 'rashi_club' && (
            <RashiClubAndSaga
              student={activeStudent}
              storyConfig={db.storyConfig}
              teacherUnlockedAll={teacherUnlockedAll}
              onBack={() => navigateWithSave({ view: 'map' })}
              onBuyHero={(heroId: RashiHeroId, cost: number) => {
                handleUpdateDb(unlockRashiHero(db, activeStudent.id, heroId, cost));
              }}
              onSelectCampaign={(cid: SagaCampaignId) => {
                handleUpdateDb(
                  updateStudent(db, activeStudent.id, (s) => ({
                    ...s,
                    storyProgress: { ...s.storyProgress, activeCampaignId: cid },
                  }))
                );
              }}
              onCompleteEpisode={(res) => {
                const { db: nextDb, coinsEarned, isRepeat } = completeStoryEpisode(db, activeStudent.id, res);
                handleUpdateDb(nextDb);
                setRewardToast({
                  coins: coinsEarned,
                  text: isRepeat
                    ? `חזרה מעולה על הפרק! זכית ב-${coinsEarned} מטבעות. על משימה חדשה מקבלים פי 4 מטבעות ונקודות ⭐`
                    : `כל הכבוד! אספת רמז חדש (${res.clueTitleHe}) וזכית ב-${coinsEarned} מטבעות!`,
                });
              }}
            />
          )}

          {route.view === 'detective' && (
            <ReadingDetectiveGame
              student={activeStudent}
              onExit={() => navigateWithSave({ view: 'map' })}
              onFinishRound={(res) =>
                completeRoundAndCelebrate({
                  axis: 'decoding',
                  accuracyPercent: res.accuracyPercent,
                  itemLevel: res.itemLevel,
                  mistakes: res.mistakes,
                  completedItemIds: res.completedItemIds,
                  missionKey: res.missionKey,
                })
              }
            />
          )}

          {route.view === 'word_bridge' && (
            <WordBridgeGame
              student={activeStudent}
              classroom={activeClassroom}
              initialTrack={route.track}
              assignment={route.assignment}
              onExit={() => navigateWithSave({ view: 'map' })}
              onFinishRound={(res) =>
                completeRoundAndCelebrate({
                  axis: 'vocabulary',
                  accuracyPercent: res.accuracyPercent,
                  itemLevel: res.itemLevel,
                  mistakes: res.mistakes,
                  assignmentId: route.assignment?.id,
                  completedItemIds: res.completedItemIds,
                  missionKey: res.missionKey,
                })
              }
            />
          )}

          {route.view === 'sentences' && (
            <SentenceArchitectGame
              student={activeStudent}
              onExit={() => navigateWithSave({ view: 'map' })}
              onFinishRound={(res) =>
                completeRoundAndCelebrate({
                  axis: 'expression',
                  accuracyPercent: res.accuracyPercent,
                  itemLevel: res.itemLevel,
                  mistakes: res.mistakes,
                  completedItemIds: res.completedItemIds,
                  missionKey: res.missionKey,
                })
              }
            />
          )}

          {route.view === 'comprehension' && (
            <ComprehensionQuestGame
              student={activeStudent}
              initialPassageId={route.passageId}
              initialFilter={route.filter}
              assignment={route.assignment}
              unlockAll={teacherUnlockedAll || teacherInspectorMode}
              onExit={() => navigateWithSave({ view: 'map' })}
              onFinishPassage={(res) =>
                completeRoundAndCelebrate({
                  axis: 'comprehension',
                  accuracyPercent: res.accuracyPercent,
                  itemLevel: res.itemLevel,
                  mistakes: res.mistakes,
                  completedPassageId: res.passageId,
                  completedHolidayKey: res.holidayKey,
                  assignmentId: route.assignment?.id,
                })
              }
            />
          )}

          {route.view === 'review_box' && (
            <MistakeReviewBox
              student={activeStudent}
              onExit={() => navigateWithSave({ view: 'map' })}
              onResolveMistakes={(resolvedIds, acc) =>
                completeRoundAndCelebrate({
                  axis: 'decoding',
                  accuracyPercent: acc,
                  itemLevel: activeStudent.currentStation,
                  resolvedErrorIds: resolvedIds,
                  isMistakeFix: true,
                })
              }
            />
          )}

          {route.view === 'shop' && (
            <ShopAndAvatar
              student={activeStudent}
              vouchers={classVouchers}
              onBack={() => navigateWithSave({ view: 'map' })}
              onUpdateAvatarFree={handleUpdateAvatarFree}
              onBuyItem={handleBuyItem}
              onRedeemVoucher={handleRedeemVoucher}
              onOpenRashiAlbum={() => navigateWithSave({ view: 'rashi_club' })}
            />
          )}

          {route.view === 'ulpan_hub' && (
            <UlpanBonusHub
              student={activeStudent}
              ulpanBonuses={db.ulpanBonuses || []}
              ulpanWorksheets={db.ulpanWorksheets || []}
              initialActivity={route.activity}
              onExit={() => navigateWithSave({ view: 'map' })}
              onCompleteActivity={(res) =>
                completeRoundAndCelebrate({
                  axis:
                    res.activityKind === 'meaning_bridge'
                      ? 'comprehension'
                      : res.activityKind === 'survival'
                        ? 'expression'
                        : 'decoding',
                  accuracyPercent: res.accuracyPercent,
                  itemLevel: 1,
                  completedUlpanBonusId: res.bonusId,
                  completedWorksheetId: res.worksheetPackId,
                })
              }
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (always single row, <= 5 crisp buttons) */}
      <nav className="mobile-bottom-nav" aria-label="ניווט מהיר בנייד">
        <button type="button" className={`nav-tab-btn ${route.view === 'map' ? 'active' : ''}`} onClick={() => navigateWithSave({ view: 'map' })}>
          <Compass size={20} aria-hidden="true" />
          <span>המסע</span>
        </button>
        <button type="button" className={`nav-tab-btn ${route.view === 'rashi_club' ? 'active' : ''}`} onClick={() => navigateWithSave({ view: 'rashi_club' })}>
          <Sparkles size={20} aria-hidden="true" />
          <span>רש״י</span>
        </button>
        <button type="button" className={`nav-tab-btn ${route.view === 'comprehension' ? 'active' : ''}`} onClick={() => navigateWithSave({ view: 'comprehension', filter: 'all' })}>
          <BookOpen size={20} aria-hidden="true" />
          <span>סיפורים</span>
        </button>
        <button type="button" className={`nav-tab-btn ${route.view === 'shop' ? 'active' : ''}`} onClick={() => navigateWithSave({ view: 'shop' })}>
          <ShoppingBag size={20} aria-hidden="true" />
          <span>חנות</span>
        </button>
        {showUlpanNav ? (
          <button
            type="button"
            className={`nav-tab-btn ${route.view === 'ulpan_hub' ? 'active' : ''}`}
            onClick={() =>
              navigateWithSave({
                view: 'ulpan_hub',
                activity: activeStudent.ulpanStage === 'technical_reader' ? 'meaning_bridge' : 'alefbet',
              })
            }
          >
            <BookOpenCheck size={20} aria-hidden="true" />
            <span>אולפן</span>
          </button>
        ) : (
          <button type="button" className={`nav-tab-btn ${route.view === 'review_box' ? 'active' : ''}`} onClick={() => navigateWithSave({ view: 'review_box' })}>
            <Sparkles size={20} aria-hidden="true" />
            <span>תיקונים</span>
          </button>
        )}
      </nav>

      {/* Bilingual Safe Auto-Save & Exit Confirmation Dialog */}
      <dialog ref={exitDialogRef} aria-labelledby="exit-dialog-title">
        <div style={{ padding: '1.5rem', textAlign: 'center' }}>
          <HoopoeMascot size={74} mood="encouraging" />
          <h2 id="exit-dialog-title" className="nikud-text" style={{ fontSize: '1.35rem', color: 'var(--teal-dark)', marginTop: '0.6rem' }}>
            {g(
              'הַאִם אַתָּה בָּטוּחַ שֶׁבָּרְצוֹנְךָ לָצֵאת מֵהָאֲפְּלִיקַצְיָה?',
              'הַאִם אַתְּ בְּטוּחָה שֶׁבָּרְצוֹנֵךְ לָצֵאת מֵהָאֲפְּלִיקַצְיָה?',
              activeStudent.gender
            )}
          </h2>
          <p className="nikud-text" style={{ color: 'var(--text-muted)', margin: '0.5rem 0 0.85rem', lineHeight: 1.55 }}>
            {g(
              `כָּל מָה שֶׁעָשִׂיתָ נִשְׁמַר אוֹטוֹמָטִית! כְּשֶׁתִּכָּנֵס שׁוּב תַּחְזֹר בְּדִיּוּק לְאוֹתָהּ נְקֻדָּה (${describeRouteLabelHe(route)}).`,
              `כָּל מָה שֶׁעָשִׂית נִשְׁמַר אוֹטוֹמָטִית! כְּשֶׁתִּכָּנְסִי שׁוּב תַּחְזְרִי בְּדִיּוּק לְאוֹתָהּ נְקֻדָּה (${describeRouteLabelHe(route)}).`,
              activeStudent.gender
            )}
          </p>

          <div style={{ marginBottom: '1.1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
            {activeStudent.frenchLiteracy === 'reads_french' && (
              <p dir="ltr" style={{ margin: 0, fontSize: '0.88rem', color: '#0369A1', fontWeight: 600, background: '#F0F9FF', padding: '0.6rem 0.85rem', borderRadius: 12 }}>
                🇫🇷 Veux-tu vraiment quitter l’application ? Tout ton travail est enregistré automatiquement et tu reprendras au même endroit.
              </p>
            )}
            <button
              type="button"
              className="btn-soft"
              style={{
                background: isExitFrPlaying ? '#FEE2E2' : undefined,
                borderColor: isExitFrPlaying ? '#F87171' : undefined,
                color: isExitFrPlaying ? '#991B1B' : undefined,
              }}
              onClick={() => {
                if (isExitFrPlaying) {
                  stopSpeech();
                } else {
                  void playFrenchAudio('exit_confirm_fr', activeStudent.audioPrefs);
                }
              }}
            >
              {isExitFrPlaying ? <Square size={15} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
              {isExitFrPlaying
                ? g('מנגן — לחץ לעצירה ⏹', 'מנגן — לחצי לעצירה ⏹', activeStudent.gender)
                : g('🇫🇷 שמע הסבר יציאה בצרפתית 🔊', '🇫🇷 שמעי הסבר יציאה בצרפתית 🔊', activeStudent.gender)}
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                stopSpeech();
                exitDialogRef.current?.close();
              }}
            >
              {g('הִשָּׁאֵר וְהַמְשֵׁךְ לְתַרְגֵּל', 'הִשָּׁאֲרִי וְהַמְשִׁיכִי לְתַרְגֵּל', activeStudent.gender)}
            </button>
            <button
              type="button"
              className="btn-gold"
              onClick={performConfirmedLogout}
            >
              {g('💾 שְׁמוֹר וְצֵא', '💾 שִׁמְרִי וּצְאִי', activeStudent.gender)}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export default App;
