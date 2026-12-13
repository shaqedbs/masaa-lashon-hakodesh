import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  BookOpenCheck,
  Gamepad2,
  LogOut,
  MessageSquarePlus,
  Play,
  Plus,
  RotateCcw,
  ScanLine,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Wand2,
  Award,
} from 'lucide-react';
import type {
  AppDatabase,
  FrenchLiteracy,
  SagaCampaignId,
  StudentProfile,
  TeacherProfile,
  TimeInIsrael,
  UlpanBonusAssignment,
  UlpanCoordinationNote,
  UlpanStage,
  UlpanWorksheetPack,
  WorksheetVocabEntry,
} from '../../types/models';
import {
  addUlpanWorksheetPack,
  saveDatabase,
  startNewStorySeason,
  undoLastStorySeason,
  updateStoryConfig,
  updateStudent,
} from '../../services/dataStore';
import { averageMastery } from '../../services/adaptiveEngine';
import {
  analyzeHebrewWorksheetText,
  analyzeWorksheetWithGemini,
  extractTextFromDocx,
  extractTextFromImageLocalOCR,
  fileToPreviewDataUrl,
} from '../../services/worksheetAnalyzer';
import { ClassPointsPanel } from './ClassPointsPanel';
import { SAGA_CAMPAIGNS } from '../../data/rashiSagaBank';
import { toIsoDate } from '../../services/hebrewCalendar';

interface UlpanDashboardProps {
  db: AppDatabase;
  ulpanTeacher: TeacherProfile;
  onUpdateDb: (db: AppDatabase) => void;
  onLogout: () => void;
  onEnterTeacherInspector?: () => void;
  onLaunchStudentBonusSession: (
    student: StudentProfile,
    activity?: 'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge' | 'worksheet'
  ) => void;
}

const ULPAN_STAGE_LABELS: Record<UlpanStage, string> = {
  none: 'ללא אולפן (משולב מלא בכיתה)',
  pre_reader: 'טרום-קריאה (אלף-בית ודיבור)',
  technical_reader: 'קורא טכנית (ללא הבנה עדיין)',
  developing_olim: 'עולה מתקדם (1–3 שנים בארץ)',
};

const TIME_IN_ISRAEL_LABELS: Record<TimeInIsrael, string> = {
  under_6m: 'חדש בארץ (פחות מ-6 חודשים)',
  '6m_to_1y': 'חצי שנה עד שנה בארץ',
  '1y_to_3y': '1–3 שנים בארץ',
  over_3y: 'מעל 3 שנים בארץ',
  born_in_israel: 'נולד בישראל (בית דובר צרפתית)',
};

export const UlpanDashboard: React.FC<UlpanDashboardProps> = ({
  db,
  ulpanTeacher,
  onUpdateDb,
  onLogout,
  onEnterTeacherInspector,
  onLaunchStudentBonusSession,
}) => {
  const [tab, setTab] = useState<'groups' | 'scanner' | 'bonuses' | 'coordination' | 'points'>('groups');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [statusMsg, setStatusMsg] = useState('');
  const confirmDialogRef = useRef<HTMLDialogElement>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    description: string;
    note?: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  const openConfirm = (cfg: {
    title: string;
    description: string;
    note?: string;
    confirmLabel: string;
    onConfirm: () => void;
  }) => {
    setPendingConfirm(cfg);
    setTimeout(() => {
      if (confirmDialogRef.current && !confirmDialogRef.current.open) {
        confirmDialogRef.current.showModal();
      }
    }, 0);
  };

  // Worksheet scanner state
  const [wsTitle, setWsTitle] = useState('');
  const [wsContext, setWsContext] = useState('');
  const [wsRawText, setWsRawText] = useState('שֻׁלְחָן כִּסֵּא סֵפֶר מַחְבֶּרֶת חַלּוֹן תַּלְמִיד');
  const [wsPreviewUrl, setWsPreviewUrl] = useState<string | undefined>(undefined);
  const [wsFile, setWsFile] = useState<File | null>(null);
  const [wsDetectedLetters, setWsDetectedLetters] = useState<string[]>(['ש', 'ל', 'מ', 'ס', 'ח']);
  const [wsItems, setWsItems] = useState<WorksheetVocabEntry[]>(() =>
    analyzeHebrewWorksheetText('שֻׁלְחָן כִּסֵּא סֵפֶר מַחְבֶּרֶת חַלּוֹן תַּלְמִיד', 'דף עבודה מהאולפן').items
  );
  const [wsTargetType, setWsTargetType] = useState<'all_ulpan' | 'group' | 'student'>('all_ulpan');
  const [wsTargetId, setWsTargetId] = useState<string>('all');
  const [wsBusyMsg, setWsBusyMsg] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');

  // Assign Bonus state
  const [bonusTitle, setBonusTitle] = useState('');
  const [workbookCtx, setWorkbookCtx] = useState('');
  const [targetType, setTargetType] = useState<'group' | 'student'>('group');
  const [targetId, setTargetId] = useState(db.ulpanGroups[0]?.id || 'grp-alefbet');
  const [activityKind, setActivityKind] = useState<'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge'>('alefbet');
  const [focusGroup, setFocusGroup] = useState<number>(1);

  // Add student to Ulpan
  const [enrollStudentId, setEnrollStudentId] = useState(
    db.students.find((s) => !s.inUlpan)?.id || db.students[0]?.id || ''
  );

  // Coordination note state
  const [noteStudentId, setNoteStudentId] = useState(
    db.students.find((s) => s.inUlpan)?.id || db.students[0]?.id || ''
  );
  const [noteTopic, setNoteTopic] = useState('');
  const [noteText, setNoteText] = useState('');

  const allOlim = useMemo(() => db.students.filter((s) => s.inUlpan), [db.students]);

  const olimKpis = useMemo(() => {
    const byClassCount =
      selectedClassFilter === 'all'
        ? allOlim
        : allOlim.filter((s) => s.classId === selectedClassFilter);
    return {
      total: byClassCount.length,
      preReader: byClassCount.filter((s) => s.ulpanStage === 'pre_reader').length,
      technical: byClassCount.filter((s) => s.ulpanStage === 'technical_reader').length,
      developing: byClassCount.filter((s) => s.ulpanStage === 'developing_olim').length,
    };
  }, [allOlim, selectedClassFilter]);

  const ulpanStudents = useMemo(() => {
    let base = allOlim;
    if (selectedClassFilter !== 'all') {
      base = base.filter((s) => s.classId === selectedClassFilter);
    }
    if (selectedGroupId !== 'all') {
      base = base.filter((s) => s.ulpanGroupId === selectedGroupId);
    }
    return base;
  }, [allOlim, selectedClassFilter, selectedGroupId]);

  const runTextAnalysis = (txt: string, titleHint?: string) => {
    const res = analyzeHebrewWorksheetText(txt, titleHint || wsTitle || 'דף עבודה');
    setWsDetectedLetters(res.detectedLetters);
    setWsItems(res.items);
    if (res.items.length > 0) {
      setStatusMsg(`✨ זוהו ${res.items.length} מילים מנוקדות ונוצרו מילים דומות והסברים בצרפתית!`);
    } else {
      setStatusMsg('לא נמצאו מילים בעברית בטקסט — הקלידי או הדביקי מילים בעברית.');
    }
  };

  const handleWorksheetFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setWsFile(file);
    if (!wsTitle.trim()) {
      setWsTitle(file.name.replace(/\.[^.]+$/, ''));
    }
    const lower = file.name.toLowerCase();
    try {
      if (file.type.startsWith('image/')) {
        setWsBusyMsg('טוען תצוגה מקדימה של הדף...');
        const dataUrl = await fileToPreviewDataUrl(file, 720);
        setWsPreviewUrl(dataUrl);
        setWsBusyMsg('תמונת הדף מוכנה! לחצי על "זהה טקסט מתמונה (OCR חינמי)" או "Gemini Vision".');
      } else if (lower.endsWith('.docx')) {
        setWsPreviewUrl(undefined);
        setWsBusyMsg('קורא טקסט מתוך קובץ Word (.docx)...');
        const extracted = await extractTextFromDocx(file);
        setWsRawText(extracted);
        runTextAnalysis(extracted, file.name.replace(/\.[^.]+$/, ''));
        setWsBusyMsg('✅ הטקסט חולץ מ-Word ונבנו הצעות למשחקונים!');
      } else if (file.type.startsWith('text/') || lower.endsWith('.txt')) {
        setWsPreviewUrl(undefined);
        const txt = await file.text();
        setWsRawText(txt);
        runTextAnalysis(txt, file.name.replace(/\.[^.]+$/, ''));
        setWsBusyMsg('✅ קובץ הטקסט נטען ונותח!');
      }
    } catch (err) {
      setWsBusyMsg(err instanceof Error ? err.message : 'שגיאה בקריאת הקובץ — אפשר להדביק טקסט ידנית.');
    }
  };

  const handleRunLocalOcr = async () => {
    if (!wsFile) {
      setStatusMsg('העלי קודם תמונת דף עבודה (JPG/PNG).');
      return;
    }
    try {
      setWsBusyMsg('מזהה עברית מהתמונה (0%)...');
      const txt = await extractTextFromImageLocalOCR(wsFile, (pct) => {
        setWsBusyMsg(`מזהה עברית מהתמונה (${pct}%)...`);
      });
      if (txt) {
        setWsRawText(txt);
        runTextAnalysis(txt, wsTitle || 'דף סרוק');
        setWsBusyMsg('✅ זיהוי OCR הושלם! אפשר לערוך או לתקן מילים לפני הפרסום.');
      } else {
        setWsBusyMsg('ה-OCR לא זיהה טקסט ברור — אפשר להקליד מילים ידנית או להשתמש ב-Gemini Vision.');
      }
    } catch (err) {
      setWsBusyMsg(err instanceof Error ? err.message : 'שגיאה בהפעלת OCR — אפשר להקליד מילים ידנית.');
    }
  };

  const handleRunGeminiVision = async () => {
    if (!wsFile || !geminiApiKey.trim()) {
      setStatusMsg('נדרשת תמונת דף ומפתח Gemini API כדי לנתח אוטומטית.');
      return;
    }
    try {
      setWsBusyMsg('מנתח את דף העבודה עם Gemini Vision...');
      const res = await analyzeWorksheetWithGemini(wsFile, geminiApiKey.trim());
      if (res.title && !wsTitle.trim()) setWsTitle(res.title);
      setWsRawText(res.rawText);
      setWsItems(res.words);
      const analyzed = analyzeHebrewWorksheetText(res.rawText, res.title || wsTitle || 'דף');
      setWsDetectedLetters(analyzed.detectedLetters);
      setWsBusyMsg(`✅ Gemini חילץ ${res.words.length} מילים מנוקדות ודוגמאות מוכנות למשחק!`);
    } catch (err) {
      setWsBusyMsg(err instanceof Error ? err.message : 'שגיאה בקריאה ל-Gemini.');
    }
  };

  const handlePublishWorksheetPack = () => {
    let itemsToSave = wsItems;
    let lettersToSave = wsDetectedLetters;
    if (itemsToSave.length === 0 && wsRawText.trim()) {
      const auto = analyzeHebrewWorksheetText(wsRawText, wsTitle || 'דף עבודה');
      itemsToSave = auto.items;
      lettersToSave = auto.detectedLetters;
      setWsItems(auto.items);
      setWsDetectedLetters(auto.detectedLetters);
    }
    if (itemsToSave.length < 2) {
      setStatusMsg('נא לכלול לפחות 2 מילים בעברית כדי לייצר 3 משחקונים תקינים.');
      return;
    }
    const pack: UlpanWorksheetPack = {
      id: `ws-${Date.now()}`,
      ulpanTeacherId: ulpanTeacher.id,
      title: wsTitle.trim() || 'דף תרגול מהאולפן',
      workbookContext: wsContext.trim() || 'דף עבודה מותאם מהאולפן',
      createdAt: toIsoDate(new Date()),
      targetType: wsTargetType,
      targetId: wsTargetType === 'all_ulpan' ? 'all' : wsTargetId,
      sourceFileName: wsFile?.name,
      rawExtractedText: wsRawText,
      detectedLetters: lettersToSave.length ? lettersToSave : ['א', 'ב'],
      items: itemsToSave,
      previewImageDataUrl: wsPreviewUrl,
      completedByStudentIds: [],
    };
    onUpdateDb(addUlpanWorksheetPack(db, pack));
    setStatusMsg(`🎮 פורסמו 3 משחקונים אוטומטיים מתוך "${pack.title}"! התלמידים יראו אותם בטאב דפי העבודה.`);
  };

  const handleFieldChange = (
    stuId: string,
    patch: Partial<Pick<StudentProfile, 'ulpanStage' | 'frenchLiteracy' | 'timeInIsrael' | 'ulpanGroupId' | 'inUlpan'>>
  ) => {
    const nextDb = updateStudent(db, stuId, (s) => ({
      ...s,
      ...patch,
      inUlpan: patch.ulpanStage ? patch.ulpanStage !== 'none' : s.inUlpan,
    }));
    onUpdateDb(nextDb);
    setStatusMsg('✅ הפרופיל של התלמיד עודכן בהצלחה.');
  };

  const handleEnrollStudent = () => {
    if (!enrollStudentId) return;
    const defaultGrp = selectedGroupId !== 'all' ? selectedGroupId : db.ulpanGroups[0]?.id;
    const nextDb = updateStudent(db, enrollStudentId, (s) => ({
      ...s,
      inUlpan: true,
      ulpanStage: s.ulpanStage === 'none' ? 'developing_olim' : s.ulpanStage,
      ulpanGroupId: defaultGrp,
    }));
    onUpdateDb(nextDb);
    setStatusMsg('✅ התלמיד צורף לרשימת האולפן הפרטנית.');
  };

  const handleCreateBonus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bonusTitle.trim() || !workbookCtx.trim()) {
      setStatusMsg('נא למלא כותרת והקשר לחוברת / דף העבודה.');
      return;
    }
    const newBonus: UlpanBonusAssignment = {
      id: `ubon-${Date.now()}`,
      ulpanTeacherId: ulpanTeacher.id,
      targetType,
      targetId,
      title: bonusTitle.trim(),
      workbookContext: workbookCtx.trim(),
      activityKind,
      focusGroup: activityKind === 'alefbet' ? focusGroup : undefined,
      createdAt: toIsoDate(new Date()),
      completedByStudentIds: [],
    };
    onUpdateDb(saveDatabase({ ...db, ulpanBonuses: [newBonus, ...db.ulpanBonuses] }));
    setBonusTitle('');
    setWorkbookCtx('');
    setStatusMsg(`🌟 בונוס "${newBonus.title}" שויך בהצלחה להשלמת החוברת!`);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteStudentId || !noteText.trim()) return;
    const note: UlpanCoordinationNote = {
      id: `cnote-${Date.now()}`,
      studentId: noteStudentId,
      authorName: ulpanTeacher.name,
      date: toIsoDate(new Date()),
      workbookTopic: noteTopic.trim() || undefined,
      text: noteText.trim(),
    };
    onUpdateDb(saveDatabase({ ...db, coordinationNotes: [note, ...db.coordinationNotes] }));
    setNoteTopic('');
    setNoteText('');
    setStatusMsg('📝 הודעת התיאום נשמרה ומופיעה גם אצל מחנך הכיתה!');
  };

  return (
    <div style={{ maxWidth: 1180, marginInline: 'auto', padding: '1rem 1rem 3rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <header className="game-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', background: 'linear-gradient(135deg, #FFFFFF 0%, #F5F3FF 100%)', borderColor: '#DDD6FE' }}>
        <div>
          <span className="pill-badge" style={{ background: '#EDE9FE', color: '#5B21B6', marginBottom: '0.3rem' }}>
            אזור מורת האולפן • עבודה פרטנית ובקבוצות (כיתות ב׳ ו-ד׳)
          </span>
          <h1 style={{ fontSize: '1.45rem', color: '#4C1D95' }}>שלום, {ulpanTeacher.name}</h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            פעילויות בונוס חווייתיות להשלמת החוברות ודפי העבודה — לעולים מרגע העלייה ועד 3 שנים בארץ.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {onEnterTeacherInspector && (
            <button type="button" className="btn-gold" onClick={onEnterTeacherInspector}>
              <Search size={16} aria-hidden="true" />
              🔍 מצב בדיקה מלא למורה
            </button>
          )}
          <button type="button" className="btn-primary" onClick={onLogout}>
            <LogOut size={16} aria-hidden="true" />
            חזרה למסך הכניסה
          </button>
        </div>
      </header>

      {statusMsg && (
        <div className="anim-pop" style={{ padding: '0.7rem 1rem', borderRadius: 14, background: '#DCFCE7', color: '#166534', fontWeight: 700, border: '1.5px solid #86EFAC' }}>
          {statusMsg}
        </div>
      )}

      {/* Navigation Tabs */}
      <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }} aria-label="לשוניות מורת האולפן">
        {(
          [
            { id: 'groups', label: 'כל תלמידי האולפן (לפי כיתות)', icon: Users },
            { id: 'scanner', label: 'סורק דפי עבודה ומשחקים', icon: ScanLine },
            { id: 'bonuses', label: 'בונוסים ועלילות חבורת רש״י', icon: Sparkles },
            { id: 'coordination', label: 'תיאום שוטף עם מחנך הכיתה', icon: MessageSquarePlus },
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

      {/* TAB 1: ALL OLIM STUDENTS & CLASS / GROUP FILTERS */}
      {tab === 'groups' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* KPI Summary Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.7rem' }}>
            {[
              { label: 'סה״כ עולים בתצוגה', val: olimKpis.total, bg: '#EDE9FE', fg: '#4C1D95' },
              { label: 'טרום-קריאה (אלף-בית)', val: olimKpis.preReader, bg: '#FCE7F3', fg: '#9D174D' },
              { label: 'קוראים טכנית (ללא הבנה)', val: olimKpis.technical, bg: '#FEF3C7', fg: '#92400E' },
              { label: 'עולים מתקדמים (1–3 שנים)', val: olimKpis.developing, bg: '#DCFCE7', fg: '#166534' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="game-card"
                style={{ padding: '0.75rem 1rem', background: kpi.bg, borderColor: 'transparent', textAlign: 'center' }}
              >
                <div style={{ fontSize: '1.6rem', fontWeight: 900, color: kpi.fg }}>{kpi.val}</div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: kpi.fg }}>{kpi.label}</div>
              </div>
            ))}
          </div>

          {/* Class Filter + Group Filter */}
          <div className="game-card" style={{ padding: '0.85rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.88rem', color: 'var(--teal-dark)' }}>תצוגה לפי כיתות:</strong>
              <button
                type="button"
                className={selectedClassFilter === 'all' ? 'btn-primary' : 'btn-soft'}
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
                onClick={() => setSelectedClassFilter('all')}
              >
                כל הכיתות בבת אחת ({allOlim.length})
              </button>
              {db.classrooms.map((c) => {
                const count = allOlim.filter((s) => s.classId === c.id).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={selectedClassFilter === c.id ? 'btn-primary' : 'btn-soft'}
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
                    onClick={() => setSelectedClassFilter(c.id)}
                  >
                    כיתה {c.grade}׳{c.classNumber} ({count})
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.88rem', color: '#5B21B6' }}>קבוצת אולפן:</strong>
              <button
                type="button"
                className={selectedGroupId === 'all' ? 'btn-gold' : 'btn-soft'}
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
                onClick={() => setSelectedGroupId('all')}
              >
                כל הקבוצות
              </button>
              {db.ulpanGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={selectedGroupId === g.id ? 'btn-gold' : 'btn-soft'}
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
                  onClick={() => setSelectedGroupId(g.id)}
                >
                  {g.name}
                </button>
              ))}
            </div>
          </div>

          <section className="game-card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 820, textAlign: 'right' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-subtle)', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.6rem' }}>תלמיד וכיתה</th>
                  <th style={{ padding: '0.6rem' }}>ותק בארץ</th>
                  <th style={{ padding: '0.6rem' }}>קריאה בעברית (שלב אולפן)</th>
                  <th style={{ padding: '0.6rem' }}>קריאה בצרפתית</th>
                  <th style={{ padding: '0.6rem' }}>שליטה ומעקב</th>
                  <th style={{ padding: '0.6rem' }}>שיעור פרטני / משחק דפים</th>
                </tr>
              </thead>
              <tbody>
                {ulpanStudents.map((stu) => {
                  const cls = db.classrooms.find((c) => c.id === stu.classId);
                  const avg = averageMastery(stu.mastery);
                  return (
                    <tr key={stu.id} style={{ borderBottom: '1px solid #F1EFEA' }}>
                      <td style={{ padding: '0.7rem 0.6rem' }}>
                        <strong className="nikud-text" style={{ fontSize: '1.05rem' }}>{stu.name}</strong>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>כיתה {cls?.grade}׳{cls?.classNumber}</div>
                      </td>
                      <td style={{ padding: '0.7rem 0.6rem' }}>
                        <select
                          aria-label={`ותק בארץ עבור ${stu.name}`}
                          value={stu.timeInIsrael}
                          onChange={(e) => handleFieldChange(stu.id, { timeInIsrael: e.target.value as TimeInIsrael })}
                          style={{ padding: '0.35rem 0.5rem', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: '0.84rem' }}
                        >
                          {Object.entries(TIME_IN_ISRAEL_LABELS).map(([k, lbl]) => (
                            <option key={k} value={k}>{lbl}</option>
                          ))}
                        </select>
                      </td>
                      <td style={{ padding: '0.7rem 0.6rem' }}>
                        <select
                          aria-label={`שלב אולפן עבור ${stu.name}`}
                          value={stu.ulpanStage}
                          onChange={(e) => handleFieldChange(stu.id, { ulpanStage: e.target.value as UlpanStage })}
                          style={{ padding: '0.35rem 0.5rem', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: '0.84rem' }}
                        >
                          {Object.entries(ULPAN_STAGE_LABELS).map(([k, lbl]) => (
                            <option key={k} value={k}>{lbl}</option>
                          ))}
                        </select>
                      </td>
                      <td style={{ padding: '0.7rem 0.6rem' }}>
                        <select
                          aria-label={`קריאה בצרפתית עבור ${stu.name}`}
                          value={stu.frenchLiteracy}
                          onChange={(e) => handleFieldChange(stu.id, { frenchLiteracy: e.target.value as FrenchLiteracy })}
                          style={{ padding: '0.35rem 0.5rem', borderRadius: 8, border: '1.5px solid var(--border-strong)', fontSize: '0.84rem' }}
                        >
                          <option value="reads_french">קורא צרפתית (כתוב + שמע)</option>
                          <option value="spoken_only">שמיעה בלבד (שמע צרפתי)</option>
                        </select>
                      </td>
                      <td style={{ padding: '0.7rem 0.6rem', fontSize: '0.8rem' }}>
                        <div style={{ fontWeight: 700, color: '#0F766E' }}>ממוצע {avg}/6 • תחנה {stu.currentStation}</div>
                        <div style={{ color: 'var(--text-muted)' }}>
                          ק:{stu.mastery.decoding.toFixed(1)} | א:{stu.mastery.vocabulary.toFixed(1)} | ה:{stu.mastery.comprehension.toFixed(1)} | נ:{stu.mastery.expression.toFixed(1)}
                        </div>
                        <div style={{ color: 'var(--text-soft)' }}>תרגול אחרון: {stu.lastPracticeDate || 'טרם תורגל'}</div>
                      </td>
                      <td style={{ padding: '0.7rem 0.6rem' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                          <button
                            type="button"
                            className="btn-gold"
                            style={{ padding: '0.4rem 0.7rem', fontSize: '0.82rem' }}
                            onClick={() =>
                              onLaunchStudentBonusSession(
                                stu,
                                stu.ulpanStage === 'technical_reader' ? 'meaning_bridge' : 'alefbet'
                              )
                            }
                          >
                            <Play size={14} aria-hidden="true" />
                            הפעל בונוס לתלמיד
                          </button>
                          <button
                            type="button"
                            className="btn-soft"
                            style={{ padding: '0.4rem 0.65rem', fontSize: '0.82rem' }}
                            onClick={() => onLaunchStudentBonusSession(stu, 'worksheet')}
                          >
                            <Gamepad2 size={14} aria-hidden="true" />
                            משחקי דף
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <div className="game-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <strong>צרף תלמיד נוסף מהכיתה לקבוצת האולפן:</strong>
            <select value={enrollStudentId} onChange={(e) => setEnrollStudentId(e.target.value)} style={{ padding: '0.45rem 0.75rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}>
              {db.students.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <button type="button" className="btn-primary" onClick={handleEnrollStudent}>
              <Plus size={16} /> צרף לאולפן
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: WORKSHEET SCANNER & AUTO-GAME GENERATOR */}
      {tab === 'scanner' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
          <section className="game-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="pill-badge" style={{ background: '#EDE9FE', color: '#5B21B6', alignSelf: 'flex-start' }}>
              <ScanLine size={15} aria-hidden="true" /> העלאת דף עבודה ← הפקת 3 משחקונים אוטומטיים!
            </div>
            <h2 style={{ fontSize: '1.2rem', color: '#4C1D95', margin: 0 }}>
              סורק דפי עבודה, זיהוי מילים ויצירת תרגול דומה
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
              <input
                value={wsTitle}
                onChange={(e) => setWsTitle(e.target.value)}
                placeholder="שם דף העבודה (למשל: דף אולפן 4)"
                style={{ padding: '0.55rem 0.75rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
              />
              <input
                value={wsContext}
                onChange={(e) => setWsContext(e.target.value)}
                placeholder="הקשר לחוברת (למשל: חוברת עמ׳ 14)"
                style={{ padding: '0.55rem 0.75rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
              />
            </div>

            <label
              style={{
                border: '2px dashed #A78BFA',
                borderRadius: 14,
                padding: '0.9rem',
                background: '#F5F3FF',
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                cursor: 'pointer',
                fontWeight: 700,
                color: '#5B21B6',
              }}
            >
              <Upload size={19} aria-hidden="true" />
              <span>העלי צילום דף עבודה (JPG/PNG), קובץ Word (.docx) או טקסט (.txt)</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.docx,.txt"
                onChange={handleWorksheetFileChange}
                style={{ display: 'none' }}
              />
            </label>

            {wsPreviewUrl && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: '#FAF8F2', padding: '0.7rem', borderRadius: 12, border: '1.5px solid var(--border-subtle)' }}>
                <img
                  src={wsPreviewUrl}
                  alt="תצוגה מקדימה של דף העבודה שהועלה"
                  style={{ maxHeight: 200, objectFit: 'contain', borderRadius: 10 }}
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button type="button" className="btn-gold" onClick={handleRunLocalOcr}>
                    <ScanLine size={16} aria-hidden="true" />
                    🔍 זהה טקסט מתמונה (OCR חינמי)
                  </button>
                </div>
                <details style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 700 }}>מתקדם: שימוש ב-Gemini Vision לניתוח עמוק יותר (אופציונלי)</summary>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                    <input
                      type="password"
                      value={geminiApiKey}
                      onChange={(e) => setGeminiApiKey(e.target.value)}
                      placeholder="הדביקי מפתח Gemini API (נשמר לשימוש נוכחי בלבד)"
                      style={{ flex: 1, minWidth: 180, padding: '0.4rem 0.65rem', borderRadius: 8, border: '1px solid var(--border-strong)' }}
                    />
                    <button type="button" className="btn-soft" onClick={handleRunGeminiVision}>
                      ✨ הפעל Gemini Vision
                    </button>
                  </div>
                </details>
              </div>
            )}

            {wsBusyMsg && (
              <div style={{ fontSize: '0.85rem', padding: '0.45rem 0.7rem', borderRadius: 10, background: '#EFF6FF', color: '#1E40AF', fontWeight: 600 }}>
                {wsBusyMsg}
              </div>
            )}

            <div>
              <label htmlFor="ws-raw-txt" style={{ display: 'block', fontWeight: 700, fontSize: '0.86rem', marginBottom: '0.3rem' }}>
                טקסט ומילים מתוך הדף (אפשר להדביק או לערוך ישירות):
              </label>
              <textarea
                id="ws-raw-txt"
                rows={3}
                value={wsRawText}
                onChange={(e) => setWsRawText(e.target.value)}
                placeholder="לדוגמה: שֻׁלְחָן כִּסֵּא סֵפֶר מַחְבֶּרֶת חַלּוֹן..."
                style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: 10, border: '1.5px solid var(--border-strong)', fontFamily: 'inherit' }}
              />
              <button
                type="button"
                className="btn-soft"
                style={{ marginTop: '0.45rem' }}
                onClick={() => runTextAnalysis(wsRawText, wsTitle)}
              >
                <Wand2 size={16} aria-hidden="true" />
                נתח טקסט והפק מילים דומות + משחקונים
              </button>
            </div>

            {wsItems.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <strong style={{ fontSize: '0.9rem', color: '#4C1D95' }}>
                    מילים מזוהות ({wsItems.length}) • אותיות מיקוד: {wsDetectedLetters.join(' · ')}
                  </strong>
                  <button
                    type="button"
                    className="btn-soft"
                    style={{ padding: '0.25rem 0.6rem', fontSize: '0.78rem' }}
                    onClick={() =>
                      setWsItems((prev) => [
                        ...prev,
                        {
                          id: `ws-man-${Date.now()}`,
                          wordNikud: 'מִלָּה',
                          wordPlain: 'מילה',
                          meaningHe: 'פירוש קצר לתלמיד',
                          meaningFr: 'Mot',
                          emoji: '📘',
                          similarWords: ['שָׁלוֹם', 'לַיְלָה'],
                          sampleSentenceHe: 'בַּכִּתָּה לָמַדְנוּ אֶת הַמִּלָּה "___".',
                        },
                      ])
                    }
                  >
                    + הוסף מילה ידנית
                  </button>
                </div>

                <div style={{ maxHeight: 260, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {wsItems.map((it, idx) => (
                    <div
                      key={it.id}
                      style={{
                        background: '#FAF8F2',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 10,
                        padding: '0.5rem',
                        display: 'grid',
                        gridTemplateColumns: '1fr 1.4fr 1.2fr auto',
                        gap: '0.35rem',
                        alignItems: 'center',
                      }}
                    >
                      <input
                        aria-label={`מילה ${idx + 1}`}
                        value={it.wordNikud}
                        onChange={(e) =>
                          setWsItems((prev) =>
                            prev.map((x) => (x.id === it.id ? { ...x, wordNikud: e.target.value } : x))
                          )
                        }
                        style={{ padding: '0.3rem 0.45rem', borderRadius: 6, border: '1px solid var(--border-strong)', fontWeight: 700 }}
                      />
                      <input
                        aria-label={`פירוש בעברית ${idx + 1}`}
                        value={it.meaningHe}
                        onChange={(e) =>
                          setWsItems((prev) =>
                            prev.map((x) => (x.id === it.id ? { ...x, meaningHe: e.target.value } : x))
                          )
                        }
                        style={{ padding: '0.3rem 0.45rem', borderRadius: 6, border: '1px solid var(--border-strong)', fontSize: '0.82rem' }}
                      />
                      <input
                        aria-label={`מילים דומות ${idx + 1}`}
                        value={it.similarWords.join(', ')}
                        onChange={(e) =>
                          setWsItems((prev) =>
                            prev.map((x) =>
                              x.id === it.id
                                ? {
                                    ...x,
                                    similarWords: e.target.value
                                      .split(/[,·]/)
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  }
                                : x
                            )
                          )
                        }
                        placeholder="מילים דומות מופרדות בפסיק"
                        style={{ padding: '0.3rem 0.45rem', borderRadius: 6, border: '1px solid var(--border-strong)', fontSize: '0.8rem' }}
                      />
                      <button
                        type="button"
                        aria-label={`הסר מילה ${it.wordNikud}`}
                        className="btn-soft"
                        style={{ padding: '0.3rem 0.45rem', color: '#DC2626' }}
                        onClick={() => setWsItems((prev) => prev.filter((x) => x.id !== it.id))}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <select
                aria-label="יעד פרסום דף העבודה"
                value={wsTargetType}
                onChange={(e) => {
                  const val = e.target.value as 'all_ulpan' | 'group' | 'student';
                  setWsTargetType(val);
                  if (val === 'group') setWsTargetId(db.ulpanGroups[0]?.id || 'grp-alefbet');
                  else if (val === 'student') setWsTargetId(allOlim[0]?.id || db.students[0]?.id || '');
                  else setWsTargetId('all');
                }}
                style={{ padding: '0.45rem 0.65rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
              >
                <option value="all_ulpan">לכל תלמידי האולפן</option>
                <option value="group">לקבוצת אולפן מסוימת</option>
                <option value="student">לתלמיד פרטני</option>
              </select>

              {wsTargetType === 'group' && (
                <select
                  value={wsTargetId}
                  onChange={(e) => setWsTargetId(e.target.value)}
                  style={{ padding: '0.45rem 0.65rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
                >
                  {db.ulpanGroups.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              )}

              {wsTargetType === 'student' && (
                <select
                  value={wsTargetId}
                  onChange={(e) => setWsTargetId(e.target.value)}
                  style={{ padding: '0.45rem 0.65rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
                >
                  {db.students.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              )}
            </div>

            <button type="button" className="btn-gold" onClick={handlePublishWorksheetPack}>
              <Gamepad2 size={18} aria-hidden="true" />
              🎮 צור ופרסם 3 משחקונים אוטומטיים!
            </button>
          </section>

          <section className="game-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h2 style={{ fontSize: '1.18rem', color: '#4C1D95', margin: 0 }}>
              דפי עבודה ומשחקונים שפורסמו ({(db.ulpanWorksheets || []).length})
            </h2>
            {(db.ulpanWorksheets || []).length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>עדיין לא פורסמו דפי עבודה.</p>
            ) : (
              (db.ulpanWorksheets || []).map((ws) => {
                const sampleStu = allOlim[0] || db.students[0];
                return (
                  <div
                    key={ws.id}
                    style={{
                      background: '#FAF8F2',
                      border: '1.5px solid var(--border-subtle)',
                      borderRadius: 14,
                      padding: '0.85rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong style={{ color: '#4C1D95' }}>📄 {ws.title}</strong>
                      <span className="pill-badge" style={{ background: '#EDE9FE', color: '#5B21B6', fontSize: '0.75rem' }}>
                        {ws.items.length} מילים • 3 משחקונים
                      </span>
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      📘 {ws.workbookContext} • אותיות מיקוד: {ws.detectedLetters.join(' · ')}
                    </div>
                    {ws.previewImageDataUrl && (
                      <img
                        src={ws.previewImageDataUrl}
                        alt={ws.title}
                        style={{ maxHeight: 90, alignSelf: 'flex-start', borderRadius: 8, border: '1px solid var(--border-subtle)' }}
                      />
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.2rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <span style={{ fontSize: '0.78rem', color: '#15803D', fontWeight: 700 }}>
                        השלימו: {ws.completedByStudentIds.length} תלמידים
                      </span>
                      {sampleStu && (
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '0.35rem 0.7rem', fontSize: '0.82rem' }}
                          onClick={() => onLaunchStudentBonusSession(sampleStu, 'worksheet')}
                        >
                          <Play size={14} aria-hidden="true" />
                          בדוק משחק כתלמיד
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* TAB 3: WORKBOOK BONUS ASSIGNMENTS + RASHI STORY CONTROL */}
      {tab === 'bonuses' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
            <form onSubmit={handleCreateBonus} className="game-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', alignSelf: 'flex-start' }}>
                <BookOpenCheck size={15} /> בונוס חווייתי כהמשך לחוברות ודפי העבודה
              </div>
              <h2 style={{ fontSize: '1.18rem', color: '#4C1D95' }}>הקצאת פעילות בונוס לקבוצה או לתלמיד</h2>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className={targetType === 'group' ? 'btn-primary' : 'btn-soft'}
                  style={{ flex: 1 }}
                  onClick={() => { setTargetType('group'); setTargetId(db.ulpanGroups[0]?.id || 'grp-alefbet'); }}
                >
                  קבוצת אולפן
                </button>
                <button
                  type="button"
                  className={targetType === 'student' ? 'btn-primary' : 'btn-soft'}
                  style={{ flex: 1 }}
                  onClick={() => { setTargetType('student'); setTargetId(ulpanStudents[0]?.id || db.students[0]?.id || ''); }}
                >
                  תלמיד פרטני
                </button>
              </div>

              <select value={targetId} onChange={(e) => setTargetId(e.target.value)} style={{ padding: '0.5rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}>
                {targetType === 'group'
                  ? db.ulpanGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)
                  : db.students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>

              <input value={bonusTitle} onChange={(e) => setBonusTitle(e.target.value)} placeholder="שם הבונוס (למשל: חיזוק תנועת חיריק)" style={{ padding: '0.55rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }} />
              <input value={workbookCtx} onChange={(e) => setWorkbookCtx(e.target.value)} placeholder="לפי איזו חוברת/דף עבודה? (למשל: חוברת אולפן עמ׳ 12)" style={{ padding: '0.55rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }} />

              <select value={activityKind} onChange={(e) => setActivityKind(e.target.value as UlpanBonusAssignment['activityKind'])} style={{ padding: '0.5rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}>
                <option value="alefbet">🔤 אותיות האלף-בית</option>
                <option value="nikkud">🎵 תנועות וניקוד</option>
                <option value="survival">🗣️ עברית ראשונה מהשמיעה (ללא קריאה)</option>
                <option value="meaning_bridge">💡 מקריאה טכנית להבנה</option>
              </select>

              {activityKind === 'alefbet' && (
                <select value={focusGroup} onChange={(e) => setFocusGroup(Number(e.target.value))} style={{ padding: '0.5rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}>
                  <option value={1}>קבוצה 1: א׳–ו׳</option>
                  <option value={2}>קבוצה 2: ז׳–ל׳</option>
                  <option value={3}>קבוצה 3: מ׳–ע׳</option>
                  <option value={4}>קבוצה 4: פ׳–ת׳ + סופיות</option>
                </select>
              )}

              <button type="submit" className="btn-gold">שלח בונוס לתלמיד / לקבוצה</button>
            </form>

            <div className="game-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <h2 style={{ fontSize: '1.18rem', color: '#4C1D95' }}>בונוסים פעילים כעת</h2>
              {db.ulpanBonuses.map((b) => (
                <div key={b.id} style={{ background: '#FAF8F2', border: '1.5px solid var(--border-subtle)', borderRadius: 14, padding: '0.85rem' }}>
                  <div style={{ fontWeight: 800, color: '#4C1D95' }}>{b.title}</div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>📘 {b.workbookContext}</div>
                  <div style={{ fontSize: '0.8rem', color: '#15803D', marginTop: '0.35rem', fontWeight: 700 }}>
                    השלימו: {b.completedByStudentIds.length} תלמידים
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Rashi Story Campaign Management for Ulpan Teacher */}
          <section className="game-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFBEB 100%)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2 style={{ fontSize: '1.18rem', color: '#4C1D95', margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <BookOpen size={19} aria-hidden="true" />
                ניהול עלילות חבורת רש״י (עונה {db.storyConfig.seasonNumber})
              </h2>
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
                          setStatusMsg(`↩️ הוחזרה בהצלחה עונה ${prevNum} של חבורת רש״י.`);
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
                        setStatusMsg(`✨ הופעלה עונה ${db.storyConfig.seasonNumber + 1} חדשה לחבורת רש״י!`);
                      },
                    })
                  }
                >
                  ✨ התחל עלילה / עונה חדשה
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              {(['saga-genizah', 'saga-hoopoe'] as SagaCampaignId[]).map((cid) => {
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
                      setStatusMsg('📚 העלילות הפעילות עודכנו לתלמידים.');
                    }}
                  >
                    {isActive ? '✓ ' : '+ '}
                    {SAGA_CAMPAIGNS[cid].badgeHe}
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
                  setStatusMsg(
                    nextMode === 'teacher_unlocked'
                      ? '🔓 כל פרקי העלילה נפתחו לתלמידים ולבדיקה!'
                      : '📅 הוחזר קצב התקדמות רב-חודשי לפי מאמץ.'
                  );
                }}
              >
                {db.storyConfig.pacingMode === 'teacher_unlocked'
                  ? 'מצב נוכחי: פתוח חופשי (לחץ להחזרת קצב רב-חודשי)'
                  : 'מצב נוכחי: קצב רב-חודשי מדורג (לחץ לפתיחה חופשית)'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: TEACHER COORDINATION NOTES */}
      {tab === 'points' && (
        <ClassPointsPanel db={db} staff={ulpanTeacher} students={allOlim} onUpdateDb={onUpdateDb} />
      )}

      {tab === 'coordination' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          <form onSubmit={handleAddNote} className="game-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <h2 style={{ fontSize: '1.18rem', color: '#4C1D95' }}>עדכון למחנך הכיתה</h2>
            <select value={noteStudentId} onChange={(e) => setNoteStudentId(e.target.value)} style={{ padding: '0.5rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}>
              {db.students.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <input value={noteTopic} onChange={(e) => setNoteTopic(e.target.value)} placeholder="נושא בחוברת / בדף העבודה (אופציונלי)" style={{ padding: '0.55rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }} />
            <textarea rows={4} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="כתוב הערה קצרה למחנך (למשל: הילד התקדם בקריאת קמץ, מומלץ לשלב אותו בבלש הקריאה)..." style={{ padding: '0.6rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)', fontFamily: 'inherit' }} />
            <button type="submit" className="btn-primary">שמור ושלח ללוח המחנך</button>
          </form>

          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h2 style={{ fontSize: '1.18rem', color: '#4C1D95' }}>הערות תיאום אחרונות</h2>
            {db.coordinationNotes.map((n) => {
              const st = db.students.find((s) => s.id === n.studentId);
              return (
                <div key={n.id} style={{ background: '#F5F3FF', border: '1.5px solid #DDD6FE', borderRadius: 14, padding: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: '#5B21B6', fontWeight: 700 }}>
                    <span>{st?.name || 'תלמיד'}</span>
                    <span>{n.date}</span>
                  </div>
                  {n.workbookTopic && <div style={{ fontSize: '0.82rem', color: '#7C3AED', marginTop: '0.2rem' }}>📘 {n.workbookTopic}</div>}
                  <p style={{ margin: '0.35rem 0 0', fontSize: '0.92rem' }}>{n.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Confirmation Modal for Sensitive Ulpan Teacher Actions */}
      <dialog ref={confirmDialogRef} closedby="any" aria-labelledby="ulpan-confirm-title">
        {pendingConfirm && (
          <div style={{ padding: '1.5rem', maxWidth: 460 }}>
            <h2 id="ulpan-confirm-title" style={{ fontSize: '1.22rem', color: '#4C1D95', margin: '0 0 0.6rem' }}>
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
    </div>
  );
};
