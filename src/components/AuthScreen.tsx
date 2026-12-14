import React, { useEffect, useRef, useState } from 'react';
import {
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  School,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { Classroom, StudentProfile } from '../types/models';
import { g } from '../data/i18nGender';
import {
  bootstrapSuperAdmin,
  CloudApiError,
  confirmPasswordReset,
  fetchAuthStatus,
  loginStaff,
  loginStudent,
  lookupClassroomByCode,
  requestPasswordReset,
  type CloudClassroomDTO,
  type CloudRosterStudentDTO,
  type CloudSessionUser,
  type CloudStudentDTO,
} from '../services/cloudApi';
import {
  createDefaultAvatar,
  hydrateCloudClassroom,
  hydrateCloudStudent,
  loadSavedClassCode,
  saveLastClassCode,
  SYMBOL_PIN_OPTIONS,
} from '../services/dataStore';
import { HoopoeMascot } from './HoopoeMascot';
import { ToraniAvatar } from './ToraniAvatar';

interface AuthScreenProps {
  schoolName: string;
  initialInitialized: boolean | null;
  onStudentAuthenticated: (payload: {
    user: CloudSessionUser;
    classroom: Classroom;
    student: StudentProfile;
  }) => void;
  onStaffAuthenticated: (user: CloudSessionUser) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  schoolName: initialSchoolName,
  initialInitialized,
  onStudentAuthenticated,
  onStaffAuthenticated,
}) => {
  const [initialized, setInitialized] = useState<boolean | null>(initialInitialized);
  const [schoolName, setSchoolName] = useState(initialSchoolName);
  const [cloudOffline, setCloudOffline] = useState(false);

  // URL reset token handling (?resetToken=...)
  const [resetToken, setResetToken] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('resetToken') || '';
  });
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [resetErr, setResetErr] = useState('');
  const [resetBusy, setResetBusy] = useState(false);

  // Initial super_admin bootstrap form
  const [bsSchoolName, setBsSchoolName] = useState('');
  const [bsName, setBsName] = useState('');
  const [bsEmail, setBsEmail] = useState('');
  const [bsPassword, setBsPassword] = useState('');
  const [bsSecret, setBsSecret] = useState('');
  const [bsErr, setBsErr] = useState('');
  const [bsBusy, setBsBusy] = useState(false);

  // Student classroom join_code + roster state
  const [joinCodeInput, setJoinCodeInput] = useState<string>(() => loadSavedClassCode());
  const [activeJoinCode, setActiveJoinCode] = useState<string>(() => loadSavedClassCode());
  const [classroomDto, setClassroomDto] = useState<CloudClassroomDTO | null>(null);
  const [roster, setRoster] = useState<CloudRosterStudentDTO[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [rosterError, setRosterError] = useState('');

  // Student PIN dialog state
  const [selectedStudent, setSelectedStudent] = useState<CloudRosterStudentDTO | null>(null);
  const [pinEntry, setPinEntry] = useState('');
  const [symbolEntry, setSymbolEntry] = useState<string[]>([]);
  const [pinError, setPinError] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

  // Staff login + forgot-password dialog state
  const [staffMode, setStaffMode] = useState<'login' | 'forgot'>('login');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffErr, setStaffErr] = useState('');
  const [staffInfo, setStaffInfo] = useState('');
  const [staffBusy, setStaffBusy] = useState(false);

  const pinDialogRef = useRef<HTMLDialogElement>(null);
  const staffDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setInitialized(initialInitialized);
  }, [initialInitialized]);

  useEffect(() => {
    setSchoolName(initialSchoolName);
  }, [initialSchoolName]);

  // Verify bootstrap status if not yet provided
  useEffect(() => {
    if (initialized !== null) return;
    let active = true;
    void fetchAuthStatus()
      .then((res) => {
        if (!active) return;
        setInitialized(res.initialized);
        if (res.schoolName) setSchoolName(res.schoolName);
        setCloudOffline(false);
      })
      .catch(() => {
        if (!active) return;
        setCloudOffline(true);
        setInitialized(true);
      });
    return () => {
      active = false;
    };
  }, [initialized]);

  const loadRosterForCode = async (code: string) => {
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    setRosterLoading(true);
    setRosterError('');
    try {
      const res = await lookupClassroomByCode(cleaned);
      setClassroomDto(res.classroom);
      setRoster(res.students);
      setActiveJoinCode(res.classroom.joinCode);
      setJoinCodeInput(res.classroom.joinCode);
      saveLastClassCode(res.classroom.joinCode);
      setCloudOffline(false);
    } catch (err) {
      setClassroomDto(null);
      setRoster([]);
      if (err instanceof CloudApiError && err.code === 'NON_JSON_RESPONSE') {
        setCloudOffline(true);
        setRosterError('שרת הענן אינו זמין כרגע. ודאו שהאתר פועל על Cloudflare Pages.');
      } else {
        setRosterError(err instanceof Error ? err.message : 'לא נמצאה כיתה עם הקוד שהוזן.');
      }
    } finally {
      setRosterLoading(false);
    }
  };

  // Auto-load saved classroom code on mount once system is initialized
  useEffect(() => {
    if (initialized === true && activeJoinCode && !classroomDto && !rosterLoading) {
      void loadRosterForCode(activeJoinCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialized]);

  const handleClassCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadRosterForCode(joinCodeInput);
  };

  const handleSwitchClassroom = () => {
    setClassroomDto(null);
    setRoster([]);
    setActiveJoinCode('');
    setJoinCodeInput('');
    setRosterError('');
    saveLastClassCode('');
  };

  const openPinDialog = (stu: CloudRosterStudentDTO) => {
    setSelectedStudent(stu);
    setPinEntry('');
    setSymbolEntry([]);
    setPinError('');
    pinDialogRef.current?.showModal();
  };

  const handleVerifyStudentPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !classroomDto) return;
    const rawPin = selectedStudent.pinType === 'symbols' ? symbolEntry.join('-') : pinEntry.trim();
    if (!rawPin) {
      setPinError(
        g('נא להזין את הקוד האישי שלך.', 'נא להזין את הקוד האישי שלך.', selectedStudent.gender)
      );
      return;
    }
    setPinBusy(true);
    setPinError('');
    try {
      const res = await loginStudent({
        joinCode: classroomDto.joinCode,
        studentId: selectedStudent.id,
        pin: rawPin,
      });
      const hydratedClass = hydrateCloudClassroom(res.classroom);
      const hydratedStudent = hydrateCloudStudent(res.student as CloudStudentDTO, hydratedClass);
      pinDialogRef.current?.close();
      onStudentAuthenticated({
        user: res.user,
        classroom: hydratedClass,
        student: hydratedStudent,
      });
    } catch (err) {
      setPinError(
        err instanceof Error
          ? err.message
          : g(
              'הקוד לא תואם — נסה שוב או בקש עזרה מהמורה.',
              'הקוד לא תואם — נסי שוב או בקשי עזרה מהמורה.',
              selectedStudent.gender
            )
      );
    } finally {
      setPinBusy(false);
    }
  };

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffErr('');
    setStaffInfo('');
    setStaffBusy(true);
    try {
      if (staffMode === 'forgot') {
        const res = await requestPasswordReset(staffEmail.trim());
        setStaffInfo(res.message);
      } else {
        const res = await loginStaff(staffEmail.trim(), staffPassword);
        staffDialogRef.current?.close();
        setStaffPassword('');
        onStaffAuthenticated(res.user);
      }
    } catch (err) {
      setStaffErr(err instanceof Error ? err.message : 'שגיאה בהתחברות.');
    } finally {
      setStaffBusy(false);
    }
  };

  const handleBootstrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBsErr('');
    setBsBusy(true);
    try {
      const res = await bootstrapSuperAdmin({
        schoolName: bsSchoolName.trim() || undefined,
        displayName: bsName.trim(),
        email: bsEmail.trim(),
        password: bsPassword,
        bootstrapSecret: bsSecret.trim(),
      });
      setInitialized(true);
      onStaffAuthenticated(res.user);
    } catch (err) {
      setBsErr(err instanceof Error ? err.message : 'שגיאה באתחול המערכת.');
    } finally {
      setBsBusy(false);
    }
  };

  const handleConfirmResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetErr('');
    setResetMsg('');
    if (resetNewPass.length < 8) {
      setResetErr('הסיסמה החדשה חייבת להכיל לפחות 8 תווים.');
      return;
    }
    if (resetNewPass !== resetConfirmPass) {
      setResetErr('הסיסמאות אינן תואמות.');
      return;
    }
    setResetBusy(true);
    try {
      const res = await confirmPasswordReset(resetToken, resetNewPass);
      setResetMsg(res.message);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.delete('resetToken');
        window.history.replaceState({}, '', url.toString());
      }
      setResetToken('');
    } catch (err) {
      setResetErr(err instanceof Error ? err.message : 'שגיאה באיפוס הסיסמה.');
    } finally {
      setResetBusy(false);
    }
  };

  // Mode 1: Password Reset Link Confirmation
  if (resetToken) {
    return (
      <div style={{ minBlockSize: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.25rem' }}>
        <main className="game-card" style={{ maxWidth: 460, width: '100%' }}>
          <h1 style={{ fontSize: '1.4rem', color: 'var(--teal-dark)', marginBottom: '0.4rem' }}>
            <KeyRound size={20} aria-hidden="true" style={{ verticalAlign: 'middle', marginLeft: 6 }} />
            בחירת סיסמה חדשה לצוות
          </h1>
          <p style={{ margin: '0 0 1rem', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            הזינו סיסמה חדשה בת 8 תווים לפחות.
          </p>
          <form onSubmit={handleConfirmResetSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <label htmlFor="rst-pass" style={{ display: 'block', fontWeight: 700, marginBottom: '0.3rem' }}>
                סיסמה חדשה:
              </label>
              <input
                id="rst-pass"
                type="password"
                minLength={8}
                required
                value={resetNewPass}
                onChange={(e) => setResetNewPass(e.target.value)}
                style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
              />
            </div>
            <div>
              <label htmlFor="rst-pass-2" style={{ display: 'block', fontWeight: 700, marginBottom: '0.3rem' }}>
                אימות סיסמה חדשה:
              </label>
              <input
                id="rst-pass-2"
                type="password"
                minLength={8}
                required
                value={resetConfirmPass}
                onChange={(e) => setResetConfirmPass(e.target.value)}
                style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
              />
            </div>
            {resetErr && <p style={{ color: '#B91C1C', fontWeight: 600, margin: 0 }}>{resetErr}</p>}
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button type="button" className="btn-soft" onClick={() => setResetToken('')}>
                חזרה למסך הכניסה
              </button>
              <button type="submit" className="btn-primary" disabled={resetBusy}>
                {resetBusy ? 'שומר...' : 'עדכן סיסמה'}
              </button>
            </div>
          </form>
        </main>
      </div>
    );
  }

  // Mode 2: Initial Bootstrap Screen (only when D1 users table is empty)
  if (initialized === false) {
    return (
      <div style={{ minBlockSize: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.25rem' }}>
        <main className="game-card" style={{ maxWidth: 520, width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.75rem' }}>
            <ShieldCheck size={28} color="#0F766E" aria-hidden="true" />
            <div>
              <h1 style={{ fontSize: '1.45rem', color: 'var(--teal-dark)', margin: 0 }}>
                התקנה ראשונית — הקמת מנהל מערכת
              </h1>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                מסך זה מופיע פעם אחת בלבד כאשר אין עדיין משתמשי צוות במסד הנתונים.
              </p>
            </div>
          </div>

          <form onSubmit={handleBootstrapSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div>
              <label htmlFor="bs-school" style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}>
                שם בית הספר / המערכת (אופציונלי):
              </label>
              <input
                id="bs-school"
                value={bsSchoolName}
                onChange={(e) => setBsSchoolName(e.target.value)}
                placeholder="לדוגמה: מסע בארץ לשון הקודש"
                style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
              />
            </div>

            <div>
              <label htmlFor="bs-name" style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}>
                שם תצוגה למנהל הראשי:
              </label>
              <input
                id="bs-name"
                required
                value={bsName}
                onChange={(e) => setBsName(e.target.value)}
                placeholder="שם מלא או תואר"
                style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
              />
            </div>

            <div>
              <label htmlFor="bs-email" style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}>
                כתובת מייל (להתחברות):
              </label>
              <input
                id="bs-email"
                type="email"
                required
                value={bsEmail}
                onChange={(e) => setBsEmail(e.target.value)}
                placeholder="admin@school.example"
                style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
              />
            </div>

            <div>
              <label htmlFor="bs-pass" style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}>
                סיסמה חזקה (לפחות 8 תווים):
              </label>
              <input
                id="bs-pass"
                type="password"
                minLength={8}
                required
                value={bsPassword}
                onChange={(e) => setBsPassword(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
              />
            </div>

            <div>
              <label htmlFor="bs-secret" style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}>
                קוד התקנה ראשונית (BOOTSTRAP_SECRET מ-Cloudflare):
              </label>
              <input
                id="bs-secret"
                type="password"
                required
                value={bsSecret}
                onChange={(e) => setBsSecret(e.target.value)}
                placeholder="הזינו את ה-BOOTSTRAP_SECRET שהוגדר ב-Cloudflare Pages"
                style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
              />
            </div>

            {bsErr && <p style={{ color: '#B91C1C', fontWeight: 600, margin: 0 }}>{bsErr}</p>}

            <button type="submit" className="btn-primary" disabled={bsBusy} style={{ marginTop: '0.25rem' }}>
              <ShieldCheck size={18} aria-hidden="true" />
              {bsBusy ? 'מקים חשבון מנהל...' : 'הקם חשבון מנהל מערכת ראשי'}
            </button>
          </form>
        </main>
      </div>
    );
  }

  // Mode 3: Clean Production Student & Staff Login
  return (
    <div style={{ minBlockSize: '100dvh', position: 'relative', overflowX: 'clip' }}>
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
        <header style={{ textAlign: 'center', marginBottom: '1.4rem' }}>
          <div className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', border: '1.5px solid #FCD34D', marginBottom: '0.65rem' }}>
            <School size={16} aria-hidden="true" />
            <span>{schoolName}</span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 1.3rem + 1.8vw, 2.7rem)', color: 'var(--teal-dark)', marginBottom: '0.45rem' }}>
            מַסָּע בְּאֶרֶץ לְשׁוֹן הַקֹּדֶשׁ
          </h1>
          <p style={{ color: 'var(--text-muted)', maxWidth: 620, marginInline: 'auto', fontSize: '1.05rem', marginTop: 0 }}>
            לומדים לקרוא בדיוק, להבין כל סיפור, להעשיר את אוצר המילים מהכיתה ומהחומש ולדבר עברית בביטחון!
          </p>
        </header>

        {resetMsg && (
          <div className="anim-pop" style={{ marginBottom: '1rem', padding: '0.8rem 1rem', borderRadius: 14, background: '#DCFCE7', color: '#166534', fontWeight: 700, border: '1.5px solid #86EFAC' }}>
            ✅ {resetMsg}
          </div>
        )}

        {cloudOffline && (
          <div style={{ marginBottom: '1rem', padding: '0.8rem 1rem', borderRadius: 14, background: '#FEF3C7', color: '#92400E', fontWeight: 600, border: '1.5px solid #FCD34D' }}>
            ⚠️ לא זוהה חיבור לשרת Cloudflare Pages Functions בסביבה המקומית. בסביבת Cloudflare Pages (או `wrangler pages dev`) הכניסה והשמירה בענן יפעלו באופן מלא.
          </div>
        )}

        {/* Hoopoe Welcome Card */}
        <section className="game-card" style={{ marginBottom: '1.25rem', background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFBEB 100%)' }}>
          <HoopoeMascot
            mood="happy"
            size={84}
            message="שָׁלוֹם! אֲנִי הַדּוּכִיפַת, הַמְּלַוָּה שֶׁלָּכֶם בַּמַּסָּע. הַקְלִידוּ אֶת קוֹד הַכִּתָּה, בַּחֲרוּ אֶת הַשֵּׁם וְהִכָּנְסוּ עִם הַקּוֹד הָאִישִׁי!"
          />
        </section>

        {/* Step 1: Classroom Join Code */}
        <section className="game-card" style={{ marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', color: 'var(--teal-dark)', margin: 0 }}>
                {classroomDto ? `כִּתָּה פְּעִילָה: ${classroomDto.name} (${classroomDto.joinCode})` : '1. הַקְלִידוּ אֶת קוֹד הַכִּתָּה'}
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', color: 'var(--text-soft)' }}>
                {classroomDto
                  ? 'קוד הכיתה נשמר במכשיר הזה לנוחות התלמידים.'
                  : 'את קוד הכיתה מקבלים מהמורה. הקוד יישמר אוטומטית במכשיר לפעמים הבאות.'}
              </p>
            </div>

            {classroomDto ? (
              <button type="button" className="btn-soft" onClick={handleSwitchClassroom}>
                <RefreshCw size={16} aria-hidden="true" />
                החלף כיתה
              </button>
            ) : (
              <form onSubmit={handleClassCodeSubmit} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <label htmlFor="class-join-code" className="sr-only">קוד כיתה</label>
                <input
                  id="class-join-code"
                  dir="ltr"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="קוד כיתה"
                  autoComplete="off"
                  style={{
                    width: 170,
                    padding: '0.6rem 0.85rem',
                    borderRadius: 12,
                    border: '2px solid var(--border-strong)',
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    textAlign: 'center',
                    letterSpacing: '0.08em',
                  }}
                />
                <button type="submit" className="btn-primary" disabled={rosterLoading || !joinCodeInput.trim()}>
                  {rosterLoading ? 'מחפש...' : 'פתח כיתה'}
                </button>
              </form>
            )}
          </div>

          {rosterError && (
            <p style={{ color: '#B91C1C', fontWeight: 600, margin: '0.75rem 0 0' }}>{rosterError}</p>
          )}
        </section>

        {/* Step 2: Kid-friendly Student Card Picker */}
        {classroomDto && (
          <section className="game-card" style={{ marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.25rem', color: 'var(--teal-dark)', marginBottom: '0.35rem' }}>
              2. בַּחֲרוּ אֶת הַשֵּׁם שֶׁלָּכֶם בְּ{classroomDto.name}
            </h2>
            <p style={{ margin: '0 0 1rem', fontSize: '0.88rem', color: 'var(--text-soft)' }}>
              לכל תלמיד ותלמידה יש קוד אישי קצר השומר על ההתקדמות האישית בענן.
            </p>

            {roster.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '1.5rem 1rem', background: 'var(--surface-soft)', borderRadius: 16 }}>
                <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-muted)' }}>
                  עדיין לא נוספו תלמידים לכיתה זו. המורה יכול להוסיף תלמידים מלוח הצוות.
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))',
                  gap: '0.9rem',
                }}
              >
                {roster.map((stu) => {
                  const previewAvatar = {
                    ...createDefaultAvatar(stu.gender),
                    ...(stu.avatar || {}),
                    gender: stu.gender,
                  };
                  return (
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
                      <ToraniAvatar avatar={previewAvatar} size={86} />
                      <div style={{ fontWeight: 800, fontSize: '1.08rem', color: 'var(--text-ink)' }} className="nikud-text">
                        {stu.displayName}
                      </div>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.82rem', color: 'var(--teal-primary)', fontWeight: 600 }}>
                        <Lock size={14} aria-hidden="true" />
                        כניסה עם קוד אישי
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Staff Login Bar */}
        <section className="game-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-soft)' }}>
            צוות חינוכי, מורת אולפן או הנהלת בית הספר?
          </span>
          <button
            type="button"
            className="btn-soft"
            onClick={() => {
              setStaffMode('login');
              setStaffErr('');
              setStaffInfo('');
              staffDialogRef.current?.showModal();
            }}
          >
            <UserCheck size={17} aria-hidden="true" />
            כניסת צוות ומורים
          </button>
        </section>
      </main>

      {/* Dialog 1: Student Personal PIN Entry */}
      <dialog ref={pinDialogRef} closedby="any" aria-labelledby="pin-modal-title">
        <div style={{ padding: '1.4rem' }}>
          {selectedStudent && (
            <form onSubmit={handleVerifyStudentPin}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1rem' }}>
                <ToraniAvatar
                  avatar={{
                    ...createDefaultAvatar(selectedStudent.gender),
                    ...(selectedStudent.avatar || {}),
                    gender: selectedStudent.gender,
                  }}
                  size={64}
                />
                <div>
                  <h1 id="pin-modal-title" style={{ fontSize: '1.3rem', color: 'var(--teal-dark)', margin: 0 }}>
                    שָׁלוֹם {selectedStudent.displayName}!
                  </h1>
                  <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {selectedStudent.pinType === 'symbols'
                      ? g(
                          'הקש על 4 הסמלים הסודיים שלך לפי הסדר:',
                          'הקישי על 4 הסמלים הסודיים שלך לפי הסדר:',
                          selectedStudent.gender
                        )
                      : g(
                          'הקלד את הקוד האישי הסודי שלך:',
                          'הקלידי את הקוד האישי הסודי שלך:',
                          selectedStudent.gender
                        )}
                  </p>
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
                    קוד אישי:
                  </label>
                  <input
                    id="pin-digits-field"
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={pinEntry}
                    onChange={(e) => setPinEntry(e.target.value)}
                    autoFocus
                    placeholder="••••"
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
                <button type="submit" className="btn-primary" disabled={pinBusy}>
                  <KeyRound size={17} aria-hidden="true" />
                  {pinBusy
                    ? 'מתחבר...'
                    : g('היכנס למסע', 'היכנסי למסע', selectedStudent.gender)}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>

      {/* Dialog 2: Staff Login & Password Reset Request */}
      <dialog ref={staffDialogRef} closedby="any" aria-labelledby="staff-login-title">
        <form onSubmit={handleStaffSubmit} style={{ padding: '1.4rem', minWidth: 300 }}>
          <h1 id="staff-login-title" style={{ fontSize: '1.3rem', color: 'var(--teal-dark)', marginBottom: '0.35rem' }}>
            {staffMode === 'forgot' ? 'שחזור סיסמה לצוות' : 'כניסת צוות חינוכי'}
          </h1>
          <p style={{ margin: '0 0 1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {staffMode === 'forgot'
              ? 'הזינו את כתובת המייל הרשומה במערכת לקבלת קישור שחזור.'
              : 'התחברות מאובטחת למחנכים, מורת האולפן והנהלת בית הספר.'}
          </p>

          <label htmlFor="staff-email" style={{ display: 'block', fontWeight: 700, marginBottom: '0.3rem' }}>
            כתובת מייל:
          </label>
          <input
            id="staff-email"
            type="email"
            required
            autoComplete="email"
            value={staffEmail}
            onChange={(e) => setStaffEmail(e.target.value)}
            placeholder="name@school.example"
            style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)', marginBottom: '0.8rem' }}
          />

          {staffMode === 'login' && (
            <>
              <label htmlFor="staff-pass" style={{ display: 'block', fontWeight: 700, marginBottom: '0.3rem' }}>
                סיסמה:
              </label>
              <input
                id="staff-pass"
                type="password"
                required
                autoComplete="current-password"
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
              />
            </>
          )}

          {staffErr && <p style={{ color: '#B91C1C', fontWeight: 600, marginTop: '0.6rem', marginBottom: 0 }}>{staffErr}</p>}
          {staffInfo && <p style={{ color: '#166534', fontWeight: 600, marginTop: '0.6rem', marginBottom: 0 }}>{staffInfo}</p>}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.15rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => {
                setStaffMode((m) => (m === 'login' ? 'forgot' : 'login'));
                setStaffErr('');
                setStaffInfo('');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--teal-primary)',
                fontWeight: 700,
                cursor: 'pointer',
                padding: '0.2rem 0',
                fontSize: '0.88rem',
                textDecoration: 'underline',
              }}
            >
              {staffMode === 'login' ? 'שכחתי סיסמה' : 'חזרה להתחברות'}
            </button>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn-soft" onClick={() => staffDialogRef.current?.close()}>
                ביטול
              </button>
              <button type="submit" className="btn-primary" disabled={staffBusy}>
                {staffMode === 'forgot' ? <Mail size={16} aria-hidden="true" /> : <KeyRound size={16} aria-hidden="true" />}
                {staffBusy ? 'שולח...' : staffMode === 'forgot' ? 'שלח בקשת שחזור' : 'התחבר'}
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </div>
  );
};
