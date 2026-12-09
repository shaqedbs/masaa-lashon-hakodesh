import React, { useMemo, useState } from 'react';
import { BookOpenCheck, LogOut, MessageSquarePlus, Play, Plus, Sparkles, Users } from 'lucide-react';
import type {
  AppDatabase,
  FrenchLiteracy,
  StudentProfile,
  TeacherProfile,
  TimeInIsrael,
  UlpanBonusAssignment,
  UlpanCoordinationNote,
  UlpanStage,
} from '../../types/models';
import { saveDatabase, updateStudent } from '../../services/dataStore';
import { toIsoDate } from '../../services/hebrewCalendar';

interface UlpanDashboardProps {
  db: AppDatabase;
  ulpanTeacher: TeacherProfile;
  onUpdateDb: (db: AppDatabase) => void;
  onLogout: () => void;
  onLaunchStudentBonusSession: (student: StudentProfile, activity?: 'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge') => void;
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
  onLaunchStudentBonusSession,
}) => {
  const [tab, setTab] = useState<'groups' | 'bonuses' | 'coordination'>('groups');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [statusMsg, setStatusMsg] = useState('');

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

  const ulpanStudents = useMemo(() => {
    const base = db.students.filter((s) => s.inUlpan);
    if (selectedGroupId === 'all') return base;
    return base.filter((s) => s.ulpanGroupId === selectedGroupId);
  }, [db.students, selectedGroupId]);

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
        <button type="button" className="btn-primary" onClick={onLogout}>
          <LogOut size={16} aria-hidden="true" />
          חזרה למסך הכניסה
        </button>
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
            { id: 'groups', label: 'תלמידי האולפן והגדרת רמות', icon: Users },
            { id: 'bonuses', label: 'בונוסים משלימים לחוברות ודפים', icon: Sparkles },
            { id: 'coordination', label: 'תיאום שוטף עם מחנך הכיתה', icon: MessageSquarePlus },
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

      {/* TAB 1: ULPAN STUDENTS & PULL-OUT GROUPS */}
      {tab === 'groups' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <button type="button" className={selectedGroupId === 'all' ? 'btn-gold' : 'btn-soft'} onClick={() => setSelectedGroupId('all')}>
              כל תלמידי האולפן ({db.students.filter((s) => s.inUlpan).length})
            </button>
            {db.ulpanGroups.map((g) => (
              <button
                key={g.id}
                type="button"
                className={selectedGroupId === g.id ? 'btn-gold' : 'btn-soft'}
                onClick={() => setSelectedGroupId(g.id)}
              >
                {g.name}
              </button>
            ))}
          </div>

          <section className="game-card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 780, textAlign: 'right' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-subtle)', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.6rem' }}>תלמיד וכיתה</th>
                  <th style={{ padding: '0.6rem' }}>ותק בארץ</th>
                  <th style={{ padding: '0.6rem' }}>קריאה בעברית (שלב אולפן)</th>
                  <th style={{ padding: '0.6rem' }}>קריאה בצרפתית</th>
                  <th style={{ padding: '0.6rem' }}>שיעור פרטני</th>
                </tr>
              </thead>
              <tbody>
                {ulpanStudents.map((stu) => {
                  const cls = db.classrooms.find((c) => c.id === stu.classId);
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
                      <td style={{ padding: '0.7rem 0.6rem' }}>
                        <button
                          type="button"
                          className="btn-gold"
                          style={{ padding: '0.4rem 0.75rem', fontSize: '0.84rem' }}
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

      {/* TAB 2: WORKBOOK BONUS ASSIGNMENTS */}
      {tab === 'bonuses' && (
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
      )}

      {/* TAB 3: TEACHER COORDINATION NOTES */}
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
    </div>
  );
};
