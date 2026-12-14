import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  Copy,
  FilePlus2,
  KeyRound,
  LogOut,
  Mic,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Users,
  Award,
} from 'lucide-react';
import type {
  AppDatabase,
  ClassNumber,
  CustomWordItem,
  ErrorCategory,
  Gender,
  GradeLevel,
  HolidayKey,
  StudentProfile,
  TeacherAssignment,
  TeacherProfile,
  UlpanStage,
} from '../../types/models';
import {
  ERROR_CATEGORY_LABELS_HE,
  averageMastery,
} from '../../services/adaptiveEngine';
import { getHolidayMeta, getMultiYearHolidaySchedule, toIsoDate } from '../../services/hebrewCalendar';
import {
  ensureClassroom,
  registerStudent,
  resetStudentPin,
  startNewStorySeason,
  undoLastStorySeason,
  updateStoryConfig,
  updateStudent,
} from '../../services/dataStore';
import { bulkImportStudents, resetStudentPinCloud } from '../../services/cloudApi';
import { ClassPointsPanel } from './ClassPointsPanel';
import { CloudAdminPanel } from './CloudAdminPanel';
import { ACTIVE_SAGA_CAMPAIGNS, getSagaCampaignMeta } from '../../data/rashiSagaBank';
import { PASSAGES_BANK } from '../../data/passagesBank';
import { CHUMASH_VOCAB } from '../../data/chumashVocab';
import { VOCAB_BANK } from '../../data/vocabBank';

interface TeacherDashboardProps {
  db: AppDatabase;
  teacher: TeacherProfile;
  previewHolidayOverride: HolidayKey | null;
  onSetPreviewHoliday: (h: HolidayKey | null) => void;
  onUpdateDb: (db: AppDatabase) => void;
  onRefreshCloudData?: () => Promise<void>;
  onLogout: () => void;
  onEnterTeacherInspector?: () => void;
  onPreviewStudentMode: (student: StudentProfile) => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  db,
  teacher,
  previewHolidayOverride,
  onSetPreviewHoliday,
  onUpdateDb,
  onRefreshCloudData,
  onLogout,
  onEnterTeacherInspector,
  onPreviewStudentMode,
}) => {
  const [tab, setTab] = useState<'students' | 'cloud_admin' | 'heatmap' | 'studio' | 'parents' | 'calendar' | 'points'>('students');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [statusBanner, setStatusBanner] = useState('');
  const pinResetDialogRef = useRef<HTMLDialogElement>(null);
  const [pinResetTarget, setPinResetTarget] = useState<StudentProfile | null>(null);
  const [pinResetValue, setPinResetValue] = useState('');
  const confirmDialogRef = useRef<HTMLDialogElement>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    description: string;
    note?: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const openConfirm = (cfg: {
    title: string;
    description: string;
    note?: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  }) => {
    setPendingConfirm(cfg);
    setTimeout(() => {
      if (confirmDialogRef.current && !confirmDialogRef.current.open) {
        confirmDialogRef.current.showModal();
      }
    }, 0);
  };

  // Add student state
  const [newStuName, setNewStuName] = useState('');
  const [newStuGender, setNewStuGender] = useState<Gender>('male');
  const [newStuGrade, setNewStuGrade] = useState<GradeLevel>('ב');
  const [newStuClassNum, setNewStuClassNum] = useState<ClassNumber>(1);
  const [newStuPin, setNewStuPin] = useState('');

  // Studio assignment + live recording state
  const [asgTitle, setAsgTitle] = useState('');
  const [asgDesc, setAsgDesc] = useState('');
  const [asgClassId, setAsgClassId] = useState(db.classrooms[0]?.id || '');
  const [asgIsQuiz, setAsgIsQuiz] = useState(false);
  const [asgKind, setAsgKind] = useState<'builtin_pack' | 'custom_words'>('custom_words');
  const [asgBuiltinId, setAsgBuiltinId] = useState('chumash-shemot');
  const [customWords, setCustomWords] = useState<CustomWordItem[]>([]);
  const [cwNikud, setCwNikud] = useState('');
  const [cwMeaningHe, setCwMeaningHe] = useState('');
  const [cwMeaningFr, setCwMeaningFr] = useState('');
  const [cwAudioData, setCwAudioData] = useState<string | undefined>(undefined);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecRef = useRef<MediaRecorder | null>(null);

  const isAdminStaff =
    teacher.role === 'super_admin' ||
    teacher.role === 'school_admin' ||
    teacher.role === 'principal' ||
    teacher.cloudRole === 'super_admin' ||
    teacher.cloudRole === 'school_admin';

  // Parent Report state
  const myClasses = useMemo(
    () => (isAdminStaff ? db.classrooms : db.classrooms.filter((c) => teacher.classIds.includes(c.id))),
    [db.classrooms, teacher.classIds, isAdminStaff]
  );

  const scopedStudents = useMemo(() => {
    const classIds = selectedClassId === 'all' ? myClasses.map((c) => c.id) : [selectedClassId];
    return db.students.filter((s) => classIds.includes(s.classId));
  }, [db.students, myClasses, selectedClassId]);

  const [reportStudentId, setReportStudentId] = useState<string>(scopedStudents[0]?.id || db.students[0]?.id || '');

  const multiYearHolidays = useMemo(() => getMultiYearHolidaySchedule(2026, 6), []);

  // Error heatmap computation across scoped students
  const heatmapData = useMemo(() => {
    const counts = new Map<ErrorCategory, number>();
    for (const st of scopedStudents) {
      for (const err of st.errorLog) {
        counts.set(err.category, (counts.get(err.category) || 0) + err.attempts);
      }
    }
    return Array.from(counts.entries())
      .map(([cat, count]) => ({ cat, label: ERROR_CATEGORY_LABELS_HE[cat], count }))
      .sort((a, b) => b.count - a.count);
  }, [scopedStudents]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newStuName.trim();
    const trimmedPin = newStuPin.trim();
    if (!trimmedName || trimmedPin.length < 4) {
      setStatusBanner('⚠️ נא להזין שם פרטי + אות וקוד אישי בן 4 ספרות לפחות.');
      return;
    }

    const targetClassroom =
      myClasses.find((c) => c.id === selectedClassId) ||
      myClasses.find((c) => c.grade === newStuGrade && c.classNumber === newStuClassNum) ||
      myClasses[0];

    if (targetClassroom && onRefreshCloudData) {
      try {
        await bulkImportStudents({
          classroomId: targetClassroom.id,
          rows: [{ displayName: trimmedName, gender: newStuGender, pin: trimmedPin, pinType: 'digits' }],
        });
        await onRefreshCloudData();
        setNewStuName('');
        setNewStuPin('');
        setStatusBanner(`✅ ${trimmedName} נוסף/ה בהצלחה לכיתה ${targetClassroom.name || targetClassroom.code}.`);
        return;
      } catch (err) {
        setStatusBanner(`⚠️ ${err instanceof Error ? err.message : 'שגיאה בהוספת תלמיד בענן.'}`);
        return;
      }
    }

    const ensured = ensureClassroom(db, newStuGrade, newStuClassNum, newStuGender === 'female' ? 'girls' : 'boys');
    const { db: nextDb } = registerStudent(ensured.db, {
      classId: ensured.classroom.id,
      name: trimmedName,
      pin: trimmedPin,
      pinType: 'digits',
      gender: newStuGender,
      grade: newStuGrade,
    });
    onUpdateDb(nextDb);
    setNewStuName('');
    setNewStuPin('');
    setStatusBanner(`✅ ${trimmedName} נוסף/ה לכיתה ${newStuGrade}׳${newStuClassNum}.`);
  };

  const handleResetPin = (stu: StudentProfile) => {
    setPinResetTarget(stu);
    setPinResetValue('');
    pinResetDialogRef.current?.showModal();
  };

  const handleConfirmCustomPinReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinResetTarget) return;
    const cleaned = pinResetValue.trim();
    if (cleaned.length < 4) {
      setStatusBanner('⚠️ הקוד החדש חייב להכיל לפחות 4 תווים.');
      return;
    }
    try {
      await resetStudentPinCloud({ studentId: pinResetTarget.id, newPin: cleaned, pinType: 'digits' });
    } catch {
      // Fallback local update if cloud API is unavailable
      onUpdateDb(resetStudentPin(db, pinResetTarget.id, cleaned));
    }
    pinResetDialogRef.current?.close();
    setStatusBanner(`🔑 הקוד האישי של ${pinResetTarget.name} עודכן והוצפן בהצלחה.`);
    setPinResetTarget(null);
    setPinResetValue('');
  };

  const handleToggleFrenchLiteracy = (stu: StudentProfile) => {
    const nextLit = stu.frenchLiteracy === 'reads_french' ? 'spoken_only' : 'reads_french';
    const nextDb = updateStudent(db, stu.id, (s) => ({
      ...s,
      frenchLiteracy: nextLit,
    }));
    onUpdateDb(nextDb);
    setStatusBanner(
      nextLit === 'reads_french'
        ? `📖 עודכן עבור ${stu.name}: יודע לקרוא צרפתית (יקבל סיוע בצרפתית כתובה + שמע).`
        : `🔊 עודכן עבור ${stu.name}: שמיעה ודיבור בלבד בצרפתית (סיוע בשמע צרפתית בלבד, ללא טקסט בצרפתית).`
    );
  };

  const ulpanStageLabels: Record<UlpanStage, string> = {
    none: 'ללא אולפן',
    pre_reader: '🌱 אולפן: קדם-קריאה (אלף-בית)',
    technical_reader: '🔤 אולפן: קריאה טכנית ללא הבנה',
    developing_olim: '🌿 אולפן: עולה מתקדם',
  };

  const scopedCoordinationNotes = useMemo(() => {
    const ids = new Set(scopedStudents.map((s) => s.id));
    return (db.coordinationNotes || []).filter((note) => ids.has(note.studentId));
  }, [db.coordinationNotes, scopedStudents]);

  const toggleRecording = async () => {
    if (isRecording && mediaRecRef.current) {
      mediaRecRef.current.stop();
      setIsRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          setCwAudioData(reader.result as string);
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      setStatusBanner('לא זוהה מיקרופון זמין בדפדפן — ניתן לשמור מילים גם ללא הקלטה.');
    }
  };

  const handleAddCustomWord = () => {
    if (!cwNikud.trim() || !cwMeaningHe.trim()) return;
    const plain = cwNikud.replace(/[\u0591-\u05C7]/g, '');
    setCustomWords((prev) => [
      ...prev,
      {
        id: `cw-${Date.now()}-${prev.length}`,
        textNikud: cwNikud.trim(),
        textPlain: plain,
        meaningHe: cwMeaningHe.trim(),
        meaningFr: cwMeaningFr.trim() || undefined,
        customAudioDataUrl: cwAudioData,
      },
    ]);
    setCwNikud('');
    setCwMeaningHe('');
    setCwMeaningFr('');
    setCwAudioData(undefined);
  };

  const handlePublishAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim()) return;
    if (asgKind === 'custom_words' && customWords.length === 0) {
      setStatusBanner('נא להוסיף לפחות מילה אחת לפני שליחת המשימה.');
      return;
    }
    const newAsg: TeacherAssignment = {
      id: `asg-${Date.now()}`,
      classId: asgClassId,
      teacherId: teacher.id,
      title: asgTitle.trim(),
      description: asgDesc.trim() || (asgIsQuiz ? 'בוחן כיתתי מהמורה' : 'תרגול מותאם מהמורה'),
      createdAt: toIsoDate(new Date()),
      targetType: 'class',
      isQuiz: asgIsQuiz,
      kind: asgKind,
      builtInPackId: asgKind === 'builtin_pack' ? asgBuiltinId : undefined,
      customWords: asgKind === 'custom_words' ? customWords : undefined,
      results: {},
    };
    onUpdateDb({ ...db, assignments: [newAsg, ...db.assignments] });
    setAsgTitle('');
    setAsgDesc('');
    setCustomWords([]);
    setStatusBanner(`🚀 המשימה "${newAsg.title}" פורסמה בהצלחה לתלמידים!`);
  };

  const handleApproveVoucher = (stuId: string, redemptionId: string) => {
    onUpdateDb({
      ...db,
      students: db.students.map((s) =>
        s.id !== stuId
          ? s
          : {
              ...s,
              vouchersRedeemed: s.vouchersRedeemed.map((r) =>
                r.id === redemptionId ? { ...r, status: 'approved' } : r
              ),
            }
      ),
    });
    setStatusBanner('✅ השובר אושר למסירה אישית ושקטה לתלמיד / להורים.');
  };

  const reportStudent = db.students.find((s) => s.id === reportStudentId) || scopedStudents[0];
  const reportClass = reportStudent ? db.classrooms.find((c) => c.id === reportStudent.classId) : undefined;

  const homePracticeWords = useMemo(() => {
    const cWords = CHUMASH_VOCAB.slice(0, 2);
    const fg = VOCAB_BANK.find((v) => v.category === 'false_gender');
    return [
      ...cWords.map((w) => ({ he: w.textNikud, def: w.meaningHe, fr: w.meaningFr })),
      ...(fg ? [{ he: fg.textNikud, def: fg.meaningHe, fr: fg.meaningFr }] : []),
    ];
  }, []);

  const bilingualReportText = reportStudent
    ? `שלום להורים היקרים של ${reportStudent.name} (כיתה ${reportClass?.grade || 'ב'}׳${reportClass?.classNumber || 1})! 🌟\n` +
      `השבוע ${reportStudent.name} השקיע מאוד ב"מסע בארץ לשון הקודש":\n` +
      `• צבר ${reportStudent.totalEffortPoints} נקודות מאמץ ורצף של ${reportStudent.streakDays} ימים (מוגן שבת וחג).\n` +
      `• שלב נוכחי במסע: תחנה ${reportStudent.currentStation} (דיוק קריאה: ${reportStudent.mastery.decoding.toFixed(1)}, הבנת הנקרא: ${reportStudent.mastery.comprehension.toFixed(1)}).\n` +
      `3 מילים מהשבוע שכדאי לשוחח עליהן בבית:\n` +
      homePracticeWords.map((w, i) => `${i + 1}. ${w.he} — ${w.def} (${w.fr})`).join('\n') +
      `\n\n--- Version en français ---\n` +
      `Chers parents de ${reportStudent.name},\n` +
      `Cette semaine, ${reportStudent.name} a fait de beaux efforts en hébreu dans « Masaa Be'Eretz Lashon HaKodesh » :\n` +
      `• ${reportStudent.totalEffortPoints} points d'effort et une série de ${reportStudent.streakDays} jours.\n` +
      `• Étape actuelle : Station ${reportStudent.currentStation} (lecture : ${reportStudent.mastery.decoding.toFixed(1)}/6, compréhension : ${reportStudent.mastery.comprehension.toFixed(1)}/6).\n` +
      `3 mots à réviser joyeusement à la maison :\n` +
      homePracticeWords.map((w, i) => `${i + 1}. ${w.he} : ${w.fr}`).join('\n')
    : '';

  const daysSince = (iso: string): number => {
    if (!iso) return 99;
    const d = new Date(iso);
    return Math.round((Date.now() - d.getTime()) / 86400000);
  };

  return (
    <div style={{ maxWidth: 1180, marginInline: 'auto', padding: '1rem 1rem 3rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Top Bar */}
      <header className="game-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', background: 'linear-gradient(135deg, #FFFFFF 0%, #F0FDFA 100%)' }}>
        <div>
          <span className="pill-badge" style={{ background: '#CCFBF1', color: '#0F766E', marginBottom: '0.3rem' }}>
            לוח בקרה למורה • תתמ"ד (הפרדת כיתות מלאה — מוכן להרחבת מנהל)
          </span>
          <h1 style={{ fontSize: '1.45rem', color: 'var(--teal-dark)' }}>
            שלום, {teacher.name}
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <label htmlFor="class-filter" className="sr-only">סינון לפי כיתה</label>
          <select
            id="class-filter"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            style={{ padding: '0.45rem 0.75rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
          >
            <option value="all">כל הכיתות שלי ({myClasses.length})</option>
            {myClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name || `כיתה ${c.grade}׳${c.classNumber}`} (קוד: {c.code} • חומש {c.chumash})
              </option>
            ))}
          </select>

          {onEnterTeacherInspector && (
            <button type="button" className="btn-gold" onClick={onEnterTeacherInspector}>
              <Search size={15} aria-hidden="true" />
              תצוגת בדיקה למורה
            </button>
          )}

          <button type="button" className="btn-primary" onClick={onLogout}>
            <LogOut size={16} aria-hidden="true" />
            יציאה
          </button>
        </div>
      </header>

      {statusBanner && (
        <div className="anim-pop" style={{ padding: '0.7rem 1rem', borderRadius: 14, background: '#DCFCE7', color: '#166534', fontWeight: 700, border: '1.5px solid #86EFAC' }}>
          {statusBanner}
        </div>
      )}

      {/* Navigation Tabs */}
      <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }} aria-label="לשוניות המורה">
        {(
          [
            { id: 'students', label: 'מעקב תלמידים ורמות', icon: Users },
            { id: 'cloud_admin', label: 'ניהול כיתות, ייבוא וצוות', icon: ShieldCheck },
            { id: 'heatmap', label: 'מפת קשיים כיתתית', icon: BarChart3 },
            { id: 'studio', label: 'סטודיו משימות, בחנים והקלטה', icon: FilePlus2 },
            { id: 'parents', label: 'דוח הורים דו-לשוני (עברית/צרפתית)', icon: Activity },
            { id: 'calendar', label: 'לוח חגים 2026–2032 ותצוגה מקדימה', icon: Calendar },
            { id: 'points', label: 'נקודות אישיות בכיתה', icon: Award },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? 'btn-primary' : 'btn-soft'}
              onClick={() => setTab(t.id)}
            >
              <Icon size={17} aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </nav>

      {tab === 'cloud_admin' && (
        <CloudAdminPanel
          db={db}
          staff={teacher}
          onRefreshCloudData={onRefreshCloudData || (async () => {})}
        />
      )}

      {/* TAB 1: STUDENTS & STEALTH MASTERY */}
      {tab === 'students' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <section className="game-card" style={{ overflowX: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <h2 style={{ fontSize: '1.2rem', margin: 0, color: 'var(--teal-dark)' }}>
                מצב התלמידים (הרמות מוצגות למורה ולצוות — התלמיד חווה תגמול הוגן על מאמץ)
              </h2>
            </div>

            {scopedStudents.length === 0 ? (
              <p style={{ margin: '0.5rem 0', color: 'var(--text-muted)' }}>
                עדיין אין תלמידים בכיתות המשויכות. השתמשו בלשונית &quot;ניהול כיתות, ייבוא וצוות&quot; או בטופס למטה כדי להוסיף תלמידים.
              </p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720, textAlign: 'right' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    <th style={{ padding: '0.6rem' }}>תלמיד וכיתה</th>
                    <th style={{ padding: '0.6rem' }}>צרפתית ואולפן</th>
                    <th style={{ padding: '0.6rem' }}>תחנה / רמת מערכת</th>
                    <th style={{ padding: '0.6rem' }}>4 צירים (קריאה / אוצר / הבנה / ניסוח)</th>
                    <th style={{ padding: '0.6rem' }}>מאמץ ורצף</th>
                    <th style={{ padding: '0.6rem' }}>מעקב והערות</th>
                    <th style={{ padding: '0.6rem' }}>פעולות</th>
                  </tr>
                </thead>
                <tbody>
                  {scopedStudents.map((stu) => {
                    const cls = db.classrooms.find((c) => c.id === stu.classId);
                    const inactiveDays = daysSince(stu.lastPracticeDate);
                    const sysLevel = averageMastery(stu.mastery);
                    const isReadsFrench = stu.frenchLiteracy === 'reads_french';
                    return (
                      <tr key={stu.id} style={{ borderBottom: '1px solid #F1EFEA' }}>
                        <td style={{ padding: '0.7rem 0.6rem' }}>
                          <strong className="nikud-text" style={{ fontSize: '1.05rem' }}>{stu.name}</strong>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>
                            {cls?.name || `כיתה ${cls?.grade}׳${cls?.classNumber}`} • {stu.gender === 'female' ? 'תלמידה' : 'תלמיד'}
                          </div>
                        </td>
                      <td style={{ padding: '0.7rem 0.6rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'flex-start' }}>
                          <button
                            type="button"
                            className="btn-soft"
                            onClick={() => handleToggleFrenchLiteracy(stu)}
                            title="לחץ להחלפת מצב קריאת צרפתית"
                            style={{
                              padding: '0.28rem 0.6rem',
                              fontSize: '0.78rem',
                              background: isReadsFrench ? '#E0F2FE' : '#FEF3C7',
                              color: isReadsFrench ? '#075985' : '#92400E',
                              borderColor: isReadsFrench ? '#BAE6FD' : '#FDE68A',
                            }}
                          >
                            {isReadsFrench ? '📖 קורא צרפתית (כתוב + שמע)' : '🔊 צרפתית שמיעה בלבד'}
                          </button>
                          {(stu.inUlpan || stu.ulpanStage !== 'none') && (
                            <span
                              className="pill-badge"
                              style={{
                                background: stu.ulpanStage === 'pre_reader' ? '#FCE7F3' : '#EDE9FE',
                                color: stu.ulpanStage === 'pre_reader' ? '#9D174D' : '#5B21B6',
                                fontSize: '0.75rem',
                              }}
                            >
                              {ulpanStageLabels[stu.ulpanStage]}
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '0.7rem 0.6rem' }}>
                        <span className="pill-badge" style={{ background: '#CCFBF1', color: '#0F766E' }}>
                          תחנה {stu.currentStation} • רמה {sysLevel}/6.0
                        </span>
                      </td>
                      <td style={{ padding: '0.7rem 0.6rem', fontSize: '0.84rem' }}>
                        קריאה: <strong>{stu.mastery.decoding.toFixed(1)}</strong> | אוצר: <strong>{stu.mastery.vocabulary.toFixed(1)}</strong>
                        <br />
                        הבנה: <strong>{stu.mastery.comprehension.toFixed(1)}</strong> | ניסוח: <strong>{stu.mastery.expression.toFixed(1)}</strong>
                      </td>
                      <td style={{ padding: '0.7rem 0.6rem' }}>
                        <div>🪙 {stu.effortCoins} ({stu.totalEffortPoints} סה״כ)</div>
                        <div style={{ fontSize: '0.84rem', color: '#BE123C' }}>🔥 {stu.streakDays} ימים</div>
                      </td>
                      <td style={{ padding: '0.7rem 0.6rem' }}>
                        {inactiveDays >= 3 ? (
                          <span className="pill-badge" style={{ background: '#FEE2E2', color: '#991B1B' }}>
                            לא תרגל {inactiveDays} ימים
                          </span>
                        ) : (
                          <span className="pill-badge" style={{ background: '#DCFCE7', color: '#166534' }}>
                            פעיל השבוע
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '0.7rem 0.6rem' }}>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <button type="button" className="btn-soft" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }} onClick={() => handleResetPin(stu)}>
                            <KeyRound size={14} aria-hidden="true" />
                            אפס קוד
                          </button>
                          <button type="button" className="btn-soft" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }} onClick={() => onPreviewStudentMode(stu)}>
                            צפה כתלמיד
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            )}
          </section>

          {/* Add Student Quick Form */}
          <form onSubmit={handleAddStudent} className="game-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'flex-end' }}>
            <div>
              <label htmlFor="m-st-name" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700 }}>שם פרטי + אות:</label>
              <input id="m-st-name" value={newStuName} onChange={(e) => setNewStuName(e.target.value)} placeholder="למשל: תלמיד א." style={{ padding: '0.5rem 0.75rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }} />
            </div>
            <div>
              <label htmlFor="m-st-gender" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700 }}>מגדר:</label>
              <select id="m-st-gender" value={newStuGender} onChange={(e) => setNewStuGender(e.target.value as Gender)} style={{ padding: '0.5rem 0.75rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}>
                <option value="male">בן (זכר)</option>
                <option value="female">בת (נקבה)</option>
              </select>
            </div>
            <div>
              <label htmlFor="m-st-grade" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700 }}>שכבה:</label>
              <select id="m-st-grade" value={newStuGrade} onChange={(e) => setNewStuGrade(e.target.value as GradeLevel)} style={{ padding: '0.5rem 0.75rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}>
                {(['א', 'ב', 'ג', 'ד', 'ה', 'ו'] as GradeLevel[]).map((gr) => (
                  <option key={gr} value={gr}>כיתה {gr}׳</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="m-st-num" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700 }}>כיתה (1–3):</label>
              <select id="m-st-num" value={newStuClassNum} onChange={(e) => setNewStuClassNum(Number(e.target.value) as ClassNumber)} style={{ padding: '0.5rem 0.75rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}>
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </select>
            </div>
            <div>
              <label htmlFor="m-st-pin" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700 }}>קוד אישי (4+ ספרות):</label>
              <input id="m-st-pin" type="password" inputMode="numeric" value={newStuPin} onChange={(e) => setNewStuPin(e.target.value)} maxLength={8} placeholder="••••" style={{ width: 110, padding: '0.5rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }} />
            </div>
            <button type="submit" className="btn-primary">
              <Plus size={16} aria-hidden="true" />
              הוסף תלמיד/ה
            </button>
          </form>

          {/* Rashi Story Campaign & Season Control */}
          <section className="game-card" style={{ background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFBEB 100%)', borderColor: '#FDE68A' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.65rem' }}>
              <div>
                <h2 style={{ fontSize: '1.15rem', margin: 0, color: '#4C1D95', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <BookOpen size={18} aria-hidden="true" />
                  ניהול עלילות חבורת רש״י (עונה {db.storyConfig.seasonNumber})
                </h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  בחרו אילו עלילות פתוחות במקביל (לכמה חודשים), פתחו פרקים חופשית או התחילו עלילה / עונה חדשה לכל בית הספר.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                {db.storyConfig.previousSeasonSnapshot && (
                  <button
                    type="button"
                    className="btn-soft"
                    onClick={() => {
                      const prevNum = db.storyConfig.previousSeasonSnapshot?.seasonNumber ?? 1;
                      openConfirm({
                        title: `↩️ חזרה לעונה הקודמת (עונה ${prevNum})`,
                        description: `פעולה זו תחזיר את מספר העונה ל-${prevNum} ותשחזר לכל תלמיד את העלילה הפעילה שבה היה לפני השינוי. התקדמות הפרקים, הרמזים והקלפים נשמרים.`,
                        confirmLabel: `כן, חזור לעונה ${prevNum}`,
                        onConfirm: () => {
                          onUpdateDb(undoLastStorySeason(db));
                          setStatusBanner(`↩️ הוחזרה בהצלחה עונה ${prevNum} של חבורת רש״י.`);
                        },
                      });
                    }}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    חזור לעונה הקודמת (עונה {db.storyConfig.previousSeasonSnapshot.seasonNumber})
                  </button>
                )}
                <button
                  type="button"
                  className="btn-gold"
                  onClick={() =>
                    openConfirm({
                      title: `✨ הפעלת עונה ${db.storyConfig.seasonNumber + 1} בחבורת רש״י`,
                      description: `פעולה זו תעלה את מספר העונה ל-${db.storyConfig.seasonNumber + 1} ותחזיר את הלשונית הפעילה של התלמידים לעלילה הראשית. התקדמות התלמידים, הפרקים שהושלמו, הקלפים והמטבעות לא יימחקו.`,
                      note: 'לחצת בטעות? ניתן יהיה לחזור מיד לעונה הקודמת באמצעות כפתור "חזור לעונה הקודמת".',
                      confirmLabel: `כן, הפעל עונה ${db.storyConfig.seasonNumber + 1}`,
                      onConfirm: () => {
                        onUpdateDb(startNewStorySeason(db, db.storyConfig.activeCampaigns));
                        setStatusBanner(`✨ הופעלה עונה ${db.storyConfig.seasonNumber + 1} חדשה לחבורת רש״י!`);
                      },
                    })
                  }
                >
                  <Sparkles size={16} aria-hidden="true" />
                  התחל עלילה / עונה חדשה
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              {ACTIVE_SAGA_CAMPAIGNS.map((cid) => {
                const isActive = db.storyConfig.activeCampaigns.includes(cid);
                return (
                  <button
                    key={cid}
                    type="button"
                    className={isActive ? 'btn-primary' : 'btn-soft'}
                    onClick={() => {
                      const nextList = isActive
                        ? db.storyConfig.activeCampaigns.filter((x) => x !== cid)
                        : [...db.storyConfig.activeCampaigns, cid];
                      if (nextList.length === 0) return;
                      onUpdateDb(updateStoryConfig(db, { activeCampaigns: nextList }));
                      setStatusBanner('📚 העלילות הפעילות של חבורת רש״י עודכנו בהצלחה.');
                    }}
                  >
                    {isActive ? '✓ פעיל: ' : '+ הפעל: '}
                    {getSagaCampaignMeta(cid).badgeHe}
                  </button>
                );
              })}

              <button
                type="button"
                className={db.storyConfig.pacingMode === 'teacher_unlocked' ? 'btn-gold' : 'btn-soft'}
                onClick={() => {
                  const nextMode =
                    db.storyConfig.pacingMode === 'teacher_unlocked'
                      ? 'multi_month'
                      : 'teacher_unlocked';
                  onUpdateDb(updateStoryConfig(db, { pacingMode: nextMode }));
                  setStatusBanner(
                    nextMode === 'teacher_unlocked'
                      ? '🔓 כל פרקי העלילה נפתחו לתלמידים ולבדיקת המורה!'
                      : '📅 הוחזר קצב התקדמות רב-חודשי לפי נקודות מאמץ.'
                  );
                }}
              >
                {db.storyConfig.pacingMode === 'teacher_unlocked'
                  ? 'מצב פתיחה: כל הפרקים פתוחים (לחץ לחזור לקצב רב-חודשי)'
                  : 'מצב פתיחה: קצב רב-חודשי (לחץ לפתוח הכל לבדיקה)'}
              </button>
            </div>
          </section>

          {/* Coordination Notes from Ulpan Teacher */}
          <section className="game-card">
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.35rem', color: 'var(--teal-dark)' }}>
              הערות תיאום ממורת האולפן (חיבור בין החוברת לכיתה)
            </h2>
            <p style={{ margin: '0 0 0.75rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              עדכונים משותפים ממורת האולפן על ההתקדמות הפרטנית של התלמידים העולים בחוברות ובמשימות הבונוס.
            </p>
            {scopedCoordinationNotes.length === 0 ? (
              <p style={{ color: 'var(--text-soft)', margin: 0 }}>אין עדיין הערות תיאום ממורת האולפן לכיתות שנבחרו.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {scopedCoordinationNotes.map((note) => {
                  const st = db.students.find((s) => s.id === note.studentId);
                  return (
                    <div
                      key={note.id}
                      style={{
                        background: '#FAF8F2',
                        borderRadius: 14,
                        padding: '0.75rem 1rem',
                        border: '1.5px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.3rem' }}>
                        <strong>
                          {st?.name || 'תלמיד'} • {note.authorName}
                        </strong>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                          {note.workbookTopic && (
                            <span className="pill-badge" style={{ background: '#E0F2FE', color: '#075985', fontSize: '0.76rem' }}>
                              📓 {note.workbookTopic}
                            </span>
                          )}
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>{note.date}</span>
                        </div>
                      </div>
                      <p style={{ margin: 0, color: '#1E293B', lineHeight: 1.5 }}>{note.text}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: ERROR HEATMAP */}
      {tab === 'heatmap' && (
        <section className="game-card">
          <h2 style={{ fontSize: '1.2rem', color: 'var(--teal-dark)', marginBottom: '0.35rem' }}>
            מפת הקשיים הנפוצים אצל התלמידים הדוברים צרפתית
          </h2>
          <p style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            מרוכז מתוך תרגול התלמידים כדי שתוכל למקד את השיעור הכיתתי או לשלוח חיזוק שקט.
          </p>
          {heatmapData.length === 0 ? (
            <p>אין עדיין שגיאות פתוחות בטווח הכיתה שנבחר!</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {heatmapData.map((row) => {
                const maxCount = Math.max(...heatmapData.map((r) => r.count), 1);
                const widthPct = Math.round((row.count / maxCount) * 100);
                return (
                  <div key={row.cat} style={{ background: '#FAF8F2', padding: '0.85rem 1rem', borderRadius: 14, border: '1.5px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <strong>{row.label}</strong>
                      <span style={{ fontWeight: 700, color: '#B45309' }}>{row.count} שגיאות מתועדות</span>
                    </div>
                    <div style={{ height: 12, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ width: `${widthPct}%`, height: '100%', background: '#E06D53', borderRadius: 999 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: STUDIO ASSIGNMENTS, QUIZZES & TEACHER RECORDING */}
      {tab === 'studio' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          <form onSubmit={handlePublishAssignment} className="game-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <h2 style={{ fontSize: '1.2rem', color: 'var(--teal-dark)' }}>יצירת משימה, בוחן או רשימת מילים אישית</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
              <div>
                <label htmlFor="asg-cls" style={{ fontWeight: 700, fontSize: '0.86rem' }}>לכיתה:</label>
                <select id="asg-cls" value={asgClassId} onChange={(e) => setAsgClassId(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}>
                  {myClasses.map((c) => (
                    <option key={c.id} value={c.id}>כיתה {c.grade}׳{c.classNumber}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, cursor: 'pointer' }}>
                  <input type="checkbox" checked={asgIsQuiz} onChange={(e) => setAsgIsQuiz(e.target.checked)} />
                  מצב בוחן (נועל רמזים בצרפתית)
                </label>
              </div>
            </div>

            <input value={asgTitle} onChange={(e) => setAsgTitle(e.target.value)} placeholder="כותרת המשימה (למשל: מילים מפרשת יתרו)" style={{ padding: '0.55rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }} />
            <input value={asgDesc} onChange={(e) => setAsgDesc(e.target.value)} placeholder="הנחיה קצרה לתלמיד" style={{ padding: '0.55rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }} />

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className={asgKind === 'custom_words' ? 'btn-primary' : 'btn-soft'} onClick={() => setAsgKind('custom_words')} style={{ flex: 1 }}>
                מילים אישיות של המורה + הקלטה
              </button>
              <button type="button" className={asgKind === 'builtin_pack' ? 'btn-primary' : 'btn-soft'} onClick={() => setAsgKind('builtin_pack')} style={{ flex: 1 }}>
                חבילה מובנית מהמאגר
              </button>
            </div>

            {asgKind === 'builtin_pack' ? (
              <select value={asgBuiltinId} onChange={(e) => setAsgBuiltinId(e.target.value)} style={{ padding: '0.55rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}>
                <option value="chumash-shemot">מילות יציאת מצרים (אוניברסלי)</option>
                <option value="pas-life-1">הבנת הנקרא: החבר החדש מצרפת</option>
                <option value="pas-life-2">הבנת הנקרא: טיול לכותל המערבי בירושלים</option>
                <option value="pas-hol-chanukah">הכנה לחנוכה (פניני הלכה)</option>
                <option value="pas-y-l6-rashi">הבנת הנקרא: רש״י — המפרש הגדול מצרפת</option>
              </select>
            ) : (
              <div style={{ background: '#FAF8F2', padding: '0.85rem', borderRadius: 14, border: '1.5px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>הוסף מילה מותאמת (אופציונלי — הקלט בקולך!):</div>
                <input value={cwNikud} onChange={(e) => setCwNikud(e.target.value)} placeholder="מילה מנוקדת (למשל: סְגֻלָּה)" style={{ padding: '0.45rem 0.7rem', borderRadius: 8, border: '1.5px solid var(--border-strong)' }} />
                <input value={cwMeaningHe} onChange={(e) => setCwMeaningHe(e.target.value)} placeholder="פירוש בעברית פשוטה" style={{ padding: '0.45rem 0.7rem', borderRadius: 8, border: '1.5px solid var(--border-strong)' }} />
                <input value={cwMeaningFr} onChange={(e) => setCwMeaningFr(e.target.value)} placeholder="רמז בצרפתית (אופציונלי)" style={{ padding: '0.45rem 0.7rem', borderRadius: 8, border: '1.5px solid var(--border-strong)' }} />
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button type="button" className={isRecording ? 'btn-gold' : 'btn-soft'} onClick={toggleRecording}>
                    {isRecording ? <Square size={15} /> : <Mic size={15} />}
                    {isRecording ? 'עצור הקלטה' : cwAudioData ? '✓ הוקלט! (הקלט שוב)' : 'הקלט מילה במיקרופון'}
                  </button>
                  <button type="button" className="btn-soft" onClick={handleAddCustomWord}>
                    <Plus size={15} />
                    הוסף מילה לרשימה ({customWords.length})
                  </button>
                </div>
              </div>
            )}

            <button type="submit" className="btn-gold">
              פרסם משימה לתלמידים
            </button>
          </form>

          {/* Discreet Vouchers Queue */}
          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h2 style={{ fontSize: '1.2rem', color: 'var(--teal-dark)' }}>בקשות צ׳ופרים אישיים (למסירה שקטה)</h2>
            {scopedStudents.every((s) => s.vouchersRedeemed.length === 0) ? (
              <p style={{ color: 'var(--text-muted)' }}>אין בקשות ממתינות כרגע.</p>
            ) : (
              scopedStudents.flatMap((s) =>
                s.vouchersRedeemed.map((r) => (
                  <div key={r.id} style={{ padding: '0.75rem', borderRadius: 12, background: '#F0F9FF', border: '1.5px solid #BAE6FD', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <div>
                      <strong>{s.name}</strong> — {r.title}
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>הוזמן בתאריך {r.requestedAt}</div>
                    </div>
                    {r.status === 'pending' ? (
                      <button type="button" className="btn-primary" style={{ padding: '0.35rem 0.7rem', fontSize: '0.84rem' }} onClick={() => handleApproveVoucher(s.id, r.id)}>
                        <Check size={15} /> אשר למסירה
                      </button>
                    ) : (
                      <span className="pill-badge" style={{ background: '#DCFCE7', color: '#166534' }}>✓ אושר</span>
                    )}
                  </div>
                ))
              )
            )}
          </div>
        </div>
      )}

      {/* TAB 4: BILINGUAL PARENT REPORT */}
      {tab === 'parents' && (
        <section className="game-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', color: 'var(--teal-dark)' }}>דוח הורים דו-לשוני (עברית + צרפתית)</h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                משתף את ההורים דוברי הצרפתית בהתקדמות הילד וב-3 מילים לתרגול נעים בבית.
              </p>
            </div>
            <select value={reportStudent?.id || ''} onChange={(e) => setReportStudentId(e.target.value)} style={{ padding: '0.5rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}>
              {db.students.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <textarea
            readOnly
            value={bilingualReportText}
            rows={13}
            style={{ width: '100%', padding: '0.9rem', borderRadius: 14, border: '1.5px solid var(--border-subtle)', background: '#FAF8F2', fontFamily: 'inherit', fontSize: '0.94rem', lineHeight: 1.65 }}
          />

          <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.85rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                void navigator.clipboard?.writeText(bilingualReportText);
                setStatusBanner('📋 הדוח הועתק! אפשר להדביק ישירות בווטסאפ להורים.');
              }}
            >
              <Copy size={16} aria-hidden="true" />
              העתק לווטסאפ / אימייל
            </button>
            <button type="button" className="btn-soft" onClick={() => window.print()}>
              <Printer size={16} aria-hidden="true" />
              הדפס כרטיס הורים
            </button>
          </div>
        </section>
      )}

      {tab === 'points' && (
        <ClassPointsPanel
          db={db}
          staff={teacher}
          students={isAdminStaff ? db.students : scopedStudents}
          onUpdateDb={onUpdateDb}
        />
      )}

      {/* TAB 5: MULTI-YEAR CALENDAR & HOLIDAY PREVIEW */}
      {tab === 'calendar' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <section className="game-card" style={{ background: '#FFFBEB', borderColor: '#FCD34D' }}>
            <h2 style={{ fontSize: '1.18rem', color: '#92400E', marginBottom: '0.4rem' }}>
              תצוגה מקדימה למורה: הכנה אוטומטית לחגים (14 ימים לפני החג, ע״פ פניני הלכה)
            </h2>
            <p style={{ margin: '0 0 0.75rem', fontSize: '0.9rem', color: '#78350F' }}>
              בחר חג כדי לבדוק מיד איך נראים מערכי ההכנה לחג כשתפתח תצוגת תלמיד:
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              <button type="button" className={!previewHolidayOverride ? 'btn-primary' : 'btn-soft'} onClick={() => onSetPreviewHoliday(null)}>
                לפי התאריך האמיתי היום
              </button>
              {(
                [
                  ['rosh_hashanah', 'ראש השנה'],
                  ['yom_kippur', 'יום כיפור'],
                  ['sukkot', 'סוכות ושמחת תורה'],
                  ['chanukah', 'חנוכה'],
                  ['tu_bishvat', 'ט״ו בשבט'],
                  ['purim', 'פורים'],
                  ['pesach', 'פסח'],
                  ['yom_haatzmaut', 'יום העצמאות'],
                  ['shavuot', 'שבועות'],
                ] as [HolidayKey, string][]
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={previewHolidayOverride === k ? 'btn-gold' : 'btn-soft'}
                  onClick={() => onSetPreviewHoliday(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {previewHolidayOverride && (() => {
              const meta = getHolidayMeta(previewHolidayOverride);
              const passage = PASSAGES_BANK.find((p) => p.id === meta.passageId);
              const sampleQ = passage?.questions?.[0];
              const previewStudent = scopedStudents[0] || db.students[0];
              return (
                <div
                  className="anim-pop"
                  style={{
                    marginTop: '1rem',
                    background: '#FFFFFF',
                    border: '2px solid #F59E0B',
                    borderRadius: 16,
                    padding: '1rem 1.15rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.6rem' }}>
                    <div>
                      <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.78rem', marginBottom: '0.3rem' }}>
                        🕯️ תצוגה מקדימה חיה • {meta.sourceNote}
                      </span>
                      <h3 className="nikud-text" style={{ margin: 0, fontSize: '1.22rem', color: 'var(--teal-dark)' }}>
                        {passage ? passage.titleNikud : meta.titleHe}
                      </h3>
                      {passage && (
                        <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                          {meta.titleHe} • {passage.subtitleHe}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      className="btn-gold"
                      onClick={() => {
                        onSetPreviewHoliday(previewHolidayOverride);
                        if (previewStudent) {
                          onPreviewStudentMode(previewStudent);
                        } else if (onEnterTeacherInspector) {
                          onEnterTeacherInspector();
                        }
                      }}
                    >
                      <Sparkles size={16} aria-hidden="true" />
                      פתח במסך התלמיד לחג זה
                    </button>
                  </div>

                  {passage?.paragraphsNikud?.[0] && (
                    <div
                      style={{
                        background: '#FAF8F2',
                        borderRadius: 12,
                        padding: '0.75rem 0.95rem',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>
                        פסקת פתיחה מתוך קטע הקריאה:
                      </div>
                      <p className="nikud-text" style={{ margin: 0, fontSize: '1.08rem', lineHeight: 1.75, color: '#0F172A' }}>
                        {passage.paragraphsNikud[0]}
                      </p>
                    </div>
                  )}

                  {sampleQ && (
                    <div
                      style={{
                        background: '#F0FDFA',
                        borderRadius: 12,
                        padding: '0.75rem 0.95rem',
                        border: '1px solid #99F6E4',
                      }}
                    >
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F766E', marginBottom: '0.25rem' }}>
                        שאלה לדוגמה מתוך מערך החג:
                      </div>
                      <div className="nikud-text" style={{ fontWeight: 700, fontSize: '1.02rem', color: '#0F172A', marginBottom: '0.4rem' }}>
                        {sampleQ.promptNikud}
                      </div>
                      {sampleQ.optionsNikud && sampleQ.optionsNikud.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                          {sampleQ.optionsNikud.map((opt, idx) => (
                            <span
                              key={idx}
                              className="pill-badge nikud-text"
                              style={{
                                background: idx === sampleQ.correctIndex ? '#DCFCE7' : '#FFFFFF',
                                color: idx === sampleQ.correctIndex ? '#166534' : '#334155',
                                border: idx === sampleQ.correctIndex ? '1px solid #86EFAC' : '1px solid #CBD5E1',
                                fontSize: '0.84rem',
                              }}
                            >
                              {idx === sampleQ.correctIndex ? '✓ ' : ''}{opt}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </section>

          <section className="game-card">
            <h2 style={{ fontSize: '1.2rem', color: 'var(--teal-dark)', marginBottom: '0.75rem' }}>
              לוח מועדי ישראל רב-שנתי (2026–2032 • חישוב דינמי לישראל עם מגן שבת וחג)
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '0.85rem' }}>
              {multiYearHolidays.map((yr) => (
                <div key={yr.hebrewYear} style={{ background: '#FAF8F2', borderRadius: 14, padding: '0.85rem', border: '1.5px solid var(--border-subtle)' }}>
                  <h3 style={{ fontSize: '1.05rem', color: 'var(--teal-dark)', marginBottom: '0.5rem' }}>
                    שנת {yr.hebrewYearStr} ({yr.hebrewYear})
                  </h3>
                  <ul style={{ margin: 0, paddingRight: '1.1rem', fontSize: '0.86rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    {yr.items.map((it) => (
                      <li key={it.holidayKey}>
                        <strong>{it.titleHe}:</strong> {it.hebrewDateStr} (
                        <span dir="ltr" style={{ whiteSpace: 'nowrap', display: 'inline-block' }}>{it.gregorianDate}</span>
                        ) — הכנה מ-
                        <span dir="ltr" style={{ whiteSpace: 'nowrap', display: 'inline-block' }}>{it.prepStartDate}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Generic Confirmation Modal for Sensitive Teacher Actions */}
      <dialog ref={confirmDialogRef} closedby="any" aria-labelledby="teacher-confirm-title">
        {pendingConfirm && (
          <div style={{ padding: '1.5rem', maxWidth: 460 }}>
            <h2
              id="teacher-confirm-title"
              style={{
                fontSize: '1.22rem',
                color: pendingConfirm.danger ? '#991B1B' : 'var(--teal-dark)',
                margin: '0 0 0.6rem',
              }}
            >
              {pendingConfirm.title}
            </h2>
            <p style={{ margin: '0 0 0.85rem', color: '#334155', lineHeight: 1.6, fontSize: '0.94rem' }}>
              {pendingConfirm.description}
            </p>
            {pendingConfirm.note && (
              <p style={{ margin: '0 0 1.1rem', fontSize: '0.84rem', color: 'var(--text-muted)', background: '#FAF8F2', padding: '0.55rem 0.75rem', borderRadius: 10 }}>
                💡 {pendingConfirm.note}
              </p>
            )}
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-soft"
                onClick={() => {
                  confirmDialogRef.current?.close();
                  setPendingConfirm(null);
                }}
              >
                ביטול
              </button>
              <button
                type="button"
                className="btn-primary"
                style={pendingConfirm.danger ? { background: '#DC2626', borderColor: '#B91C1C' } : undefined}
                onClick={() => {
                  const fn = pendingConfirm.onConfirm;
                  confirmDialogRef.current?.close();
                  setPendingConfirm(null);
                  fn();
                }}
              >
                {pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* Custom Student PIN Reset Dialog */}
      <dialog ref={pinResetDialogRef} aria-labelledby="reset-pin-title">
        {pinResetTarget && (
          <form onSubmit={handleConfirmCustomPinReset} style={{ padding: '1.5rem', maxWidth: 420 }}>
            <h2 id="reset-pin-title" style={{ fontSize: '1.22rem', color: 'var(--teal-dark)', margin: '0 0 0.5rem' }}>
              🔑 עדכון קוד כניסה עבור {pinResetTarget.name}
            </h2>
            <p style={{ margin: '0 0 0.85rem', color: '#334155', lineHeight: 1.5, fontSize: '0.92rem' }}>
              הזינו קוד אישי חדש (לפחות 4 ספרות). הקוד יישמר מוצפן ב-PBKDF2 וההתקדמות של התלמיד/ה תישמר במלואה.
            </p>
            <label htmlFor="custom-reset-pin-input" style={{ display: 'block', fontWeight: 700, marginBottom: '0.3rem' }}>
              קוד אישי חדש:
            </label>
            <input
              id="custom-reset-pin-input"
              type="password"
              inputMode="numeric"
              minLength={4}
              maxLength={8}
              required
              autoFocus
              value={pinResetValue}
              onChange={(e) => setPinResetValue(e.target.value)}
              placeholder="••••"
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                borderRadius: 10,
                border: '1.5px solid var(--border-strong)',
                textAlign: 'center',
                fontSize: '1.15rem',
                letterSpacing: '0.25em',
                marginBottom: '1rem',
              }}
            />
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-soft"
                onClick={() => {
                  pinResetDialogRef.current?.close();
                  setPinResetTarget(null);
                  setPinResetValue('');
                }}
              >
                ביטול
              </button>
              <button type="submit" className="btn-primary">
                <KeyRound size={15} aria-hidden="true" />
                שמור קוד חדש
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
};
