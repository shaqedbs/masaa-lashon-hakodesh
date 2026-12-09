import React, { useEffect, useRef, useState } from 'react';
import { Lock, Plus, School, UserCheck, KeyRound, Sparkles } from 'lucide-react';
import type { AppDatabase, ClassNumber, GradeLevel, StudentProfile, TeacherProfile } from '../types/models';
import { SYMBOL_PIN_OPTIONS, ensureClassroom, registerStudent, verifyStudentPin } from '../services/dataStore';
import { HoopoeMascot } from './HoopoeMascot';
import { ToraniAvatar } from './ToraniAvatar';

interface AuthScreenProps {
  db: AppDatabase;
  onUpdateDb: (db: AppDatabase) => void;
  onStudentLogin: (student: StudentProfile) => void;
  onTeacherLogin: (teacher: TeacherProfile) => void;
  onEnterTeacherInspector?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  db,
  onUpdateDb,
  onStudentLogin,
  onTeacherLogin,
  onEnterTeacherInspector,
}) => {
  const [grade, setGrade] = useState<GradeLevel>('ב');
  const [classNum, setClassNum] = useState<ClassNumber>(1);
  const [codeInput, setCodeInput] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  const [pinEntry, setPinEntry] = useState('');
  const [symbolEntry, setSymbolEntry] = useState<string[]>([]);
  const [pinError, setPinError] = useState('');

  // New student state
  const [newName, setNewName] = useState('');
  const [newPinType, setNewPinType] = useState<'digits' | 'symbols'>('digits');
  const [newDigitsPin, setNewDigitsPin] = useState('');
  const [newSymbolPin, setNewSymbolPin] = useState<string[]>([]);
  const [registerError, setRegisterError] = useState('');

  // Teacher auth state
  const [teacherEmail, setTeacherEmail] = useState('teacher@tatmad.school');
  const [teacherPass, setTeacherPass] = useState('1234');
  const [teacherErr, setTeacherErr] = useState('');

  const pinDialogRef = useRef<HTMLDialogElement>(null);
  const newDialogRef = useRef<HTMLDialogElement>(null);
  const teacherDialogRef = useRef<HTMLDialogElement>(null);

  const activeClass = db.classrooms.find((c) => c.grade === grade && c.classNumber === classNum);
  const classStudents = activeClass
    ? db.students.filter((s) => s.classId === activeClass.id)
    : [];

  // Fallback light-dismiss polyfill behavior where <dialog closedby="any"> isn't supported
  useEffect(() => {
    const dialogs = [pinDialogRef.current, newDialogRef.current, teacherDialogRef.current].filter(
      (d): d is HTMLDialogElement => Boolean(d)
    );
    const cleanups: (() => void)[] = [];
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      for (const dialog of dialogs) {
        let pressedOutside = false;
        const outside = (e: PointerEvent) => {
          const r = dialog.getBoundingClientRect();
          return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        const down = (e: PointerEvent) => {
          pressedOutside = outside(e);
        };
        const up = (e: PointerEvent) => {
          if (pressedOutside && outside(e)) dialog.close();
        };
        dialog.addEventListener('pointerdown', down);
        dialog.addEventListener('pointerup', up);
        cleanups.push(() => {
          dialog.removeEventListener('pointerdown', down);
          dialog.removeEventListener('pointerup', up);
        });
      }
    }
    return () => cleanups.forEach((fn) => fn());
  }, []);

  const handleClassCodeLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    const found = db.classrooms.find((c) => c.code.toUpperCase() === cleaned);
    if (found) {
      setGrade(found.grade);
      setClassNum(found.classNumber);
      setCodeInput('');
    }
  };

  const openPinDialog = (stu: StudentProfile) => {
    setSelectedStudent(stu);
    setPinEntry('');
    setSymbolEntry([]);
    setPinError('');
    pinDialogRef.current?.showModal();
  };

  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    const raw = selectedStudent.pinType === 'symbols' ? symbolEntry.join('-') : pinEntry;
    if (verifyStudentPin(selectedStudent, raw)) {
      pinDialogRef.current?.close();
      onStudentLogin(selectedStudent);
    } else {
      setPinError('הקוד לא תואם — נסה שוב או בקש מהמורה לאפס את הקוד.');
    }
  };

  const openNewStudentDialog = () => {
    setNewName('');
    setNewDigitsPin('');
    setNewSymbolPin([]);
    setNewPinType(grade === 'ב' ? 'symbols' : 'digits');
    setRegisterError('');
    newDialogRef.current?.showModal();
  };

  const handleRegisterStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2) {
      setRegisterError('נא לכתוב שם פרטי מלא.');
      return;
    }
    const rawPin = newPinType === 'symbols' ? newSymbolPin.join('-') : newDigitsPin.trim();
    if (newPinType === 'digits' && rawPin.length < 4) {
      setRegisterError('נא לבחור קוד אישי בן 4 ספרות.');
      return;
    }
    if (newPinType === 'symbols' && newSymbolPin.length < 4) {
      setRegisterError('נא לבחור 4 סמלים לקוד האישי שלך.');
      return;
    }
    const ensured = ensureClassroom(db, grade, classNum, 'boys');
    const { db: updatedDb, student } = registerStudent(ensured.db, {
      classId: ensured.classroom.id,
      name: newName,
      pin: rawPin,
      pinType: newPinType,
      gender: 'male',
      grade,
    });
    onUpdateDb(updatedDb);
    newDialogRef.current?.close();
    onStudentLogin(student);
  };

  const handleTeacherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = db.teachers.find((t) => t.email.toLowerCase() === teacherEmail.trim().toLowerCase());
    if (found && teacherPass.trim() === '1234') {
      teacherDialogRef.current?.close();
      onTeacherLogin(found);
    } else {
      setTeacherErr('פרטי המורה שגויים. במצב הדגמה הסיסמה היא 1234.');
    }
  };

  return (
    <div style={{ minBlockSize: '100dvh', position: 'relative', overflowX: 'clip' }}>
      {/* Decorative sunlit clouds */}
      <div aria-hidden="true" style={{ position: 'absolute', top: 14, right: '6%', opacity: 0.85, pointerEvents: 'none' }} className="anim-cloud">
        <svg width="120" height="52" viewBox="0 0 120 52">
          <path d="M22 44 Q8 44 8 32 Q8 22 19 20 Q25 6 44 8 Q58 2 72 14 Q92 10 100 24 Q114 26 112 38 Q110 44 96 44 Z" fill="#FFFFFF" />
        </svg>
      </div>
      <div aria-hidden="true" style={{ position: 'absolute', top: 38, left: '8%', opacity: 0.75, pointerEvents: 'none' }} className="anim-cloud-slow">
        <svg width="96" height="44" viewBox="0 0 120 52">
          <path d="M22 44 Q8 44 8 32 Q8 22 19 20 Q25 6 44 8 Q58 2 72 14 Q92 10 100 24 Q114 26 112 38 Q110 44 96 44 Z" fill="#FFFFFF" />
        </svg>
      </div>

      <main style={{ maxWidth: 960, marginInline: 'auto', padding: '1.25rem 1rem 3rem', position: 'relative', zIndex: 2 }}>
        {/* Hero Header */}
        <header style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', border: '1.5px solid #FCD34D', marginBottom: '0.65rem' }}>
            <School size={16} aria-hidden="true" />
            <span>{db.school.name} • פיילוט כיתות ב׳ ו-ד׳</span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 1.3rem + 1.8vw, 2.7rem)', color: 'var(--teal-dark)', marginBottom: '0.45rem' }}>
            מַסָּע בְּאֶרֶץ לְשׁוֹן הַקֹּדֶשׁ
          </h1>
          <p style={{ color: 'var(--text-muted)', maxWidth: 620, marginInline: 'auto', fontSize: '1.05rem', marginTop: 0 }}>
            לומדים לקרוא בדיוק, להבין כל סיפור, להעשיר את אוצר המילים מהכיתה ומהחומש ולדבר עברית בביטחון!
          </p>
        </header>

        {/* Hoopoe Welcome Card */}
        <section className="game-card" style={{ marginBottom: '1.25rem', background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFBEB 100%)' }}>
          <HoopoeMascot
            mood="happy"
            size={84}
            message="שָׁלוֹם חֲבֵרִים! אֲנִי הַדּוּכִיפַת, הַמְּלַוָּה שֶׁלָּכֶם. בְּחַר אֶת הַכִּתָּה וְהַשֵּׁם שֶׁלְּךָ כְּדֵי לְהַמְשִׁיךְ בַּמַּסָּע, אוֹ הִצְטָרֵף כְּתַלְמִיד חָדָשׁ!"
          />
        </section>

        {/* Classroom Picker */}
        <section className="game-card" style={{ marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', color: 'var(--teal-dark)' }}>1. בְּחַר אֶת הַשִּׁכְבָה וְהַכִּתָּה</h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', color: 'var(--text-soft)' }}>
                מותאם לכיתות ב׳ (חומש שמות) וכיתה ד׳ (חומש דברים), עם בחירת כיתה 1–3
              </p>
            </div>

            <form onSubmit={handleClassCodeLookup} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <label htmlFor="class-code-input" className="sr-only">קוד כיתה</label>
              <input
                id="class-code-input"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="קוד כיתה (למשל B1)"
                style={{
                  width: 150,
                  padding: '0.45rem 0.7rem',
                  borderRadius: 10,
                  border: '1.5px solid var(--border-subtle)',
                  fontSize: '0.9rem',
                }}
              />
              <button type="submit" className="btn-soft" style={{ padding: '0.45rem 0.85rem' }}>
                כניסה בקוד
              </button>
            </form>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>שכבה:</span>
              {(['ב', 'ד'] as GradeLevel[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGrade(g)}
                  className={grade === g ? 'btn-primary' : 'btn-soft'}
                  style={{ minWidth: 115 }}
                >
                  כיתה {g}׳ {g === 'ב' ? '(שמות)' : '(דברים)'}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>כיתה:</span>
              {([1, 2, 3] as ClassNumber[]).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setClassNum(num)}
                  className={classNum === num ? 'btn-gold' : 'btn-soft'}
                  style={{ minWidth: 54 }}
                >
                  {grade}׳{num}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Student Selector Grid */}
        <section className="game-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', color: 'var(--teal-dark)' }}>
                2. מִי נִכְנָס לְתַרְגֵּל בְּכִתָּה {grade}׳{classNum}?
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--text-soft)' }}>
                לכל תלמיד יש קוד אישי סודי כדי שאחרים לא ייכנסו במקומו.
              </p>
            </div>
            <button type="button" className="btn-primary" onClick={openNewStudentDialog}>
              <Plus size={18} aria-hidden="true" />
              אני תלמיד חדש — הרשמה מהירה
            </button>
          </div>

          {classStudents.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1.75rem 1rem', background: 'var(--surface-soft)', borderRadius: 16 }}>
              <p style={{ margin: '0 0 0.85rem', fontWeight: 600 }}>
                עדיין אין תלמידים רשומים בכיתה {grade}׳{classNum}. לחץ על הכפתור כדי להצטרף!
              </p>
              <button type="button" className="btn-gold" onClick={openNewStudentDialog}>
                <Sparkles size={18} aria-hidden="true" />
                הצטרף עכשיו לכיתה {grade}׳{classNum}
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))',
                gap: '0.9rem',
              }}
            >
              {classStudents.map((stu) => (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => openPinDialog(stu)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '1rem 0.75rem',
                    background: '#FFFFFF',
                    border: '2px solid var(--border-subtle)',
                    borderRadius: 20,
                    boxShadow: '0 4px 0 var(--border-subtle)',
                    transition: 'transform 0.14s ease, border-color 0.14s ease',
                  }}
                >
                  <ToraniAvatar avatar={stu.avatar} size={88} />
                  <div style={{ fontWeight: 800, fontSize: '1.08rem', color: 'var(--text-ink)' }} className="nikud-text">
                    {stu.name}
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.82rem', color: 'var(--teal-primary)', fontWeight: 600 }}>
                    <Lock size={14} aria-hidden="true" />
                    כניסה עם קוד אישי
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Discreet Teacher & Ulpan Access Bar */}
          <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1.5px dashed var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.86rem', color: 'var(--text-soft)' }}>
              צוות בית הספר? כניסה ייעודית למחנכי הכיתות ולמורת האולפן.
            </span>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {onEnterTeacherInspector && (
                <button
                  type="button"
                  className="btn-gold"
                  onClick={onEnterTeacherInspector}
                >
                  🔍 מצב בדיקה מלא למורה (ללא סיסמאות)
                </button>
              )}
              <button
                type="button"
                className="btn-soft"
                onClick={() => {
                  setTeacherEmail('ulpan@tatmad.school');
                  setTeacherErr('');
                  teacherDialogRef.current?.showModal();
                }}
              >
                <Sparkles size={17} aria-hidden="true" />
                כניסת מורת האולפן
              </button>
              <button
                type="button"
                className="btn-soft"
                onClick={() => {
                  setTeacherEmail('teacher@tatmad.school');
                  setTeacherErr('');
                  teacherDialogRef.current?.showModal();
                }}
              >
                <UserCheck size={17} aria-hidden="true" />
                כניסת מורה (ב׳ ו-ד׳)
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Dialog 1: Student PIN Entry */}
      <dialog ref={pinDialogRef} closedby="any" aria-labelledby="pin-modal-title">
        <div style={{ padding: '1.4rem' }}>
          {selectedStudent && (
            <form onSubmit={handleVerifyPin}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1rem' }}>
                <ToraniAvatar avatar={selectedStudent.avatar} size={64} />
                <div>
                  <h1 id="pin-modal-title" style={{ fontSize: '1.3rem', color: 'var(--teal-dark)' }}>
                    שָׁלוֹם {selectedStudent.name}!
                  </h1>
                  <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {selectedStudent.pinType === 'symbols'
                      ? 'הקש על 4 הסמלים הסודיים שלך לפי הסדר:'
                      : 'הקלד את הקוד הסודי בן 4 הספרות שלך:'}
                  </p>
                  {selectedStudent.pinPlain && (
                    <span className="pill-badge" style={{ marginTop: '0.35rem', background: '#FEF3C7', color: '#92400E', fontSize: '0.78rem' }}>
                      קוד הדגמה לבדיקת המורה: <strong>{selectedStudent.pinPlain}</strong>
                    </span>
                  )}
                </div>
              </div>

              {selectedStudent.pinType === 'symbols' ? (
                <div>
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginBottom: '0.85rem', minHeight: 46 }}>
                    {[0, 1, 2, 3].map((idx) => {
                      const chosen = SYMBOL_PIN_OPTIONS.find((o) => o.id === symbolEntry[idx]);
                      return (
                        <div
                          key={idx}
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 12,
                            border: '2px solid var(--teal-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.5rem',
                            background: '#F8FAFC',
                          }}
                        >
                          {chosen ? chosen.emoji : '•'}
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                    {SYMBOL_PIN_OPTIONS.map((sym) => (
                      <button
                        key={sym.id}
                        type="button"
                        className="btn-soft"
                        onClick={() => symbolEntry.length < 4 && setSymbolEntry([...symbolEntry, sym.id])}
                      >
                        <span style={{ fontSize: '1.3rem' }}>{sym.emoji}</span>
                        <span>{sym.label}</span>
                      </button>
                    ))}
                  </div>
                  {symbolEntry.length > 0 && (
                    <button
                      type="button"
                      className="btn-soft"
                      onClick={() => setSymbolEntry([])}
                      style={{ marginTop: '0.6rem', width: '100%' }}
                    >
                      נקה בחירה
                    </button>
                  )}
                </div>
              ) : (
                <div>
                  <label htmlFor="pin-digits-field" style={{ display: 'block', fontWeight: 700, marginBottom: '0.35rem' }}>
                    קוד סודי:
                  </label>
                  <input
                    id="pin-digits-field"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinEntry}
                    onChange={(e) => setPinEntry(e.target.value)}
                    autoFocus
                    placeholder="****"
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      fontSize: '1.3rem',
                      letterSpacing: '0.35em',
                      textAlign: 'center',
                      borderRadius: 12,
                      border: '2px solid var(--border-strong)',
                    }}
                  />
                </div>
              )}

              {pinError && (
                <p style={{ color: '#B91C1C', fontWeight: 600, marginTop: '0.75rem', marginBottom: 0 }}>{pinError}</p>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.2rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn-soft" onClick={() => pinDialogRef.current?.close()}>
                  ביטול
                </button>
                <button type="submit" className="btn-primary">
                  <KeyRound size={17} aria-hidden="true" />
                  היכנס למסע
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>

      {/* Dialog 2: New Student Registration */}
      <dialog ref={newDialogRef} closedby="any" aria-labelledby="new-stu-title">
        <form onSubmit={handleRegisterStudent} style={{ padding: '1.4rem', overflowY: 'auto' }}>
          <h1 id="new-stu-title" style={{ fontSize: '1.3rem', color: 'var(--teal-dark)', marginBottom: '0.4rem' }}>
            ברוך הבא לכיתה {grade}׳{classNum}!
          </h1>
          <p style={{ margin: '0 0 1rem', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            כתוב את שמך ובחר קוד סודי אישי שרק אתה תדע.
          </p>

          <label htmlFor="new-stu-name" style={{ display: 'block', fontWeight: 700, marginBottom: '0.35rem' }}>
            השם המלא שלך:
          </label>
          <input
            id="new-stu-name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="לדוגמה: גבריאל בן ארי"
            autoFocus
            style={{
              width: '100%',
              padding: '0.65rem 0.9rem',
              borderRadius: 12,
              border: '2px solid var(--border-strong)',
              marginBottom: '1rem',
              fontSize: '1rem',
            }}
          />

          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.85rem' }}>
            <button
              type="button"
              className={newPinType === 'digits' ? 'btn-primary' : 'btn-soft'}
              onClick={() => setNewPinType('digits')}
              style={{ flex: 1 }}
            >
              קוד 4 ספרות
            </button>
            <button
              type="button"
              className={newPinType === 'symbols' ? 'btn-primary' : 'btn-soft'}
              onClick={() => setNewPinType('symbols')}
              style={{ flex: 1 }}
            >
              קוד 4 סמלים (קל לכיתה ב׳)
            </button>
          </div>

          {newPinType === 'digits' ? (
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newDigitsPin}
              onChange={(e) => setNewDigitsPin(e.target.value.replace(/\D/g, ''))}
              placeholder="בחר 4 ספרות (למשל 2468)"
              style={{
                width: '100%',
                padding: '0.65rem 0.9rem',
                borderRadius: 12,
                border: '2px solid var(--border-strong)',
                textAlign: 'center',
                fontSize: '1.1rem',
              }}
            />
          ) : (
            <div>
              <div style={{ display: 'flex', gap: '0.45rem', justifyContent: 'center', marginBottom: '0.65rem' }}>
                {[0, 1, 2, 3].map((i) => {
                  const chosen = SYMBOL_PIN_OPTIONS.find((s) => s.id === newSymbolPin[i]);
                  return (
                    <div
                      key={i}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 10,
                        border: '2px solid var(--teal-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.35rem',
                      }}
                    >
                      {chosen ? chosen.emoji : '•'}
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem' }}>
                {SYMBOL_PIN_OPTIONS.map((sym) => (
                  <button
                    key={sym.id}
                    type="button"
                    className="btn-soft"
                    onClick={() => newSymbolPin.length < 4 && setNewSymbolPin([...newSymbolPin, sym.id])}
                  >
                    <span>{sym.emoji}</span>
                    <span>{sym.label}</span>
                  </button>
                ))}
              </div>
              {newSymbolPin.length > 0 && (
                <button type="button" className="btn-soft" onClick={() => setNewSymbolPin([])} style={{ width: '100%', marginTop: '0.4rem' }}>
                  אפס סמלים
                </button>
              )}
            </div>
          )}

          {registerError && <p style={{ color: '#B91C1C', fontWeight: 600, marginTop: '0.6rem' }}>{registerError}</p>}

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.2rem' }}>
            <button type="button" className="btn-soft" onClick={() => newDialogRef.current?.close()}>
              ביטול
            </button>
            <button type="submit" className="btn-gold">
              צא למשימת ההיכרות!
            </button>
          </div>
        </form>
      </dialog>

      {/* Dialog 3: Teacher & Ulpan Login */}
      <dialog ref={teacherDialogRef} closedby="any" aria-labelledby="teacher-login-title">
        <form onSubmit={handleTeacherSubmit} style={{ padding: '1.4rem' }}>
          <h1 id="teacher-login-title" style={{ fontSize: '1.3rem', color: 'var(--teal-dark)', marginBottom: '0.35rem' }}>
            כניסת צוות חינוכי — תתמ"ד
          </h1>
          <p style={{ margin: '0 0 1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            בחר כניסה מהירה למחנך כיתות ב׳/ד׳ או למורת האולפן הפרטנית.
          </p>

          <label htmlFor="t-email" style={{ display: 'block', fontWeight: 700, marginBottom: '0.3rem' }}>
            אימייל צוות:
          </label>
          <input
            id="t-email"
            type="email"
            value={teacherEmail}
            onChange={(e) => setTeacherEmail(e.target.value)}
            style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)', marginBottom: '0.8rem' }}
          />

          <label htmlFor="t-pass" style={{ display: 'block', fontWeight: 700, marginBottom: '0.3rem' }}>
            סיסמה (הדגמה: 1234):
          </label>
          <input
            id="t-pass"
            type="password"
            value={teacherPass}
            onChange={(e) => setTeacherPass(e.target.value)}
            style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
          />

          {teacherErr && <p style={{ color: '#B91C1C', fontWeight: 600, marginTop: '0.6rem' }}>{teacherErr}</p>}

          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-gold"
                onClick={() => {
                  const t = db.teachers.find((x) => x.role === 'teacher') || db.teachers[0];
                  if (t) {
                    teacherDialogRef.current?.close();
                    onTeacherLogin(t);
                  }
                }}
              >
                כניסת מחנך (הדגמה)
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  const u = db.teachers.find((x) => x.role === 'ulpan_teacher');
                  if (u) {
                    teacherDialogRef.current?.close();
                    onTeacherLogin(u);
                  }
                }}
              >
                כניסת מורת אולפן (הדגמה)
              </button>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn-soft" onClick={() => teacherDialogRef.current?.close()}>
                ביטול
              </button>
              <button type="submit" className="btn-soft">
                התחבר
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </div>
  );
};
