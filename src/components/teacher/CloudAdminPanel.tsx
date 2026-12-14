import React, { useState } from 'react';
import { Copy, KeyRound, Plus, ShieldCheck, Upload, Users } from 'lucide-react';
import type {
  AppDatabase,
  ChumashName,
  CloudStaffRole,
  GenderTrack,
  TeacherProfile,
} from '../../types/models';
import {
  bulkImportStudents,
  createAdminClassroom,
  createAdminStaff,
  requestPasswordReset,
} from '../../services/cloudApi';

interface CloudAdminPanelProps {
  db: AppDatabase;
  staff: TeacherProfile;
  onRefreshCloudData: () => Promise<void>;
}

const inputStyle: React.CSSProperties = {
  padding: '0.55rem 0.75rem',
  borderRadius: 10,
  border: '1.5px solid var(--border-strong)',
  fontFamily: 'inherit',
};

export const CloudAdminPanel: React.FC<CloudAdminPanelProps> = ({
  db,
  staff,
  onRefreshCloudData,
}) => {
  const isSuperAdmin = staff.role === 'super_admin' || staff.cloudRole === 'super_admin';
  const isAdmin =
    isSuperAdmin ||
    staff.role === 'school_admin' ||
    staff.cloudRole === 'school_admin' ||
    staff.role === 'principal';

  const visibleClassrooms = isAdmin
    ? db.classrooms
    : db.classrooms.filter((c) => staff.classIds.includes(c.id));

  // Classroom creation state (admin only)
  const [clsName, setClsName] = useState('');
  const [clsGrade, setClsGrade] = useState('ב׳');
  const [clsTrack, setClsTrack] = useState<GenderTrack>('boys');
  const [clsCode, setClsCode] = useState('');
  const [clsChumash, setClsChumash] = useState<ChumashName>('שמות');
  const [clsTeacherId, setClsTeacherId] = useState('');

  // Bulk student import state
  const [bulkClassId, setBulkClassId] = useState(visibleClassrooms[0]?.id || '');
  const [bulkCsv, setBulkCsv] = useState('');

  // Staff creation state (admin only)
  const [stName, setStName] = useState('');
  const [stEmail, setStEmail] = useState('');
  const [stPass, setStPass] = useState('');
  const [stRole, setStRole] = useState<CloudStaffRole>('teacher');
  const [stSpecialty, setStSpecialty] = useState<'homeroom' | 'ulpan' | 'admin'>('homeroom');
  const [stClassIds, setStClassIds] = useState<string[]>([]);

  // Reset link state
  const [issuedResetUrl, setIssuedResetUrl] = useState('');

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const res = await createAdminClassroom({
        name: clsName.trim(),
        gradeLabel: clsGrade.trim(),
        genderTrack: clsTrack,
        joinCode: clsCode.trim().toUpperCase(),
        chumash: clsChumash,
        teacherId: clsTeacherId || null,
      });
      setClsName('');
      setClsCode('');
      setBulkClassId(res.classroom.id);
      await onRefreshCloudData();
      setStatusMsg(`✅ הכיתה "${res.classroom.name}" נוצרה בהצלחה (קוד הצטרפות: ${res.classroom.joinCode}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'שגיאה ביצירת כיתה.');
    } finally {
      setBusy(false);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    const targetClassId = bulkClassId || visibleClassrooms[0]?.id || '';
    if (!targetClassId) {
      setErrorMsg('יש ליצור או לבחור כיתה לפני ייבוא תלמידים.');
      return;
    }
    setBusy(true);
    try {
      const res = await bulkImportStudents({
        classroomId: targetClassId,
        csvText: bulkCsv,
      });
      setBulkCsv('');
      await onRefreshCloudData();
      setStatusMsg(`✅ יובאו ${res.count} תלמידים בהצלחה עם קודים מוצפנים ב-D1.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'שגיאה בייבוא תלמידים.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const res = await createAdminStaff({
        displayName: stName.trim(),
        email: stEmail.trim(),
        password: stPass,
        role: isSuperAdmin ? stRole : 'teacher',
        staffSpecialty: stRole === 'teacher' ? stSpecialty : 'admin',
        classroomIds: stClassIds,
      });
      setStName('');
      setStEmail('');
      setStPass('');
      setStClassIds([]);
      await onRefreshCloudData();
      setStatusMsg(`✅ איש הצוות ${res.user.displayName} (${res.user.email}) נוסף בהצלחה.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'שגיאה בהוספת איש צוות.');
    } finally {
      setBusy(false);
    }
  };

  const handleIssueResetLink = async (email: string) => {
    setErrorMsg('');
    setStatusMsg('');
    setIssuedResetUrl('');
    setBusy(true);
    try {
      const res = await requestPasswordReset(email);
      setStatusMsg(res.message);
      if (res.resetUrl) {
        setIssuedResetUrl(res.resetUrl);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'שגיאה בהנפקת קישור שחזור.');
    } finally {
      setBusy(false);
    }
  };

  const toggleClassSelection = (cid: string) => {
    setStClassIds((prev) => (prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid]));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {statusMsg && (
        <div className="anim-pop" style={{ padding: '0.75rem 1rem', borderRadius: 14, background: '#DCFCE7', color: '#166534', fontWeight: 700, border: '1.5px solid #86EFAC' }}>
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: 14, background: '#FEE2E2', color: '#991B1B', fontWeight: 700, border: '1.5px solid #FCA5A5' }}>
          ⚠️ {errorMsg}
        </div>
      )}
      {issuedResetUrl && (
        <div style={{ padding: '0.85rem 1rem', borderRadius: 14, background: '#EFF6FF', color: '#1E40AF', border: '1.5px solid #93C5FD', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <strong>קישור שחזור חד-פעמי (למסירה ישירה לאיש הצוות):</strong>
          <code dir="ltr" style={{ wordBreak: 'break-all', background: '#FFFFFF', padding: '0.45rem 0.65rem', borderRadius: 8 }}>
            {issuedResetUrl}
          </code>
          <button
            type="button"
            className="btn-soft"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => void navigator.clipboard?.writeText(issuedResetUrl)}
          >
            <Copy size={15} aria-hidden="true" />
            העתק קישור שחזור
          </button>
        </div>
      )}

      {/* Section 1: Bulk Import Students */}
      <section className="game-card">
        <h2 style={{ fontSize: '1.18rem', color: 'var(--teal-dark)', margin: '0 0 0.35rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Upload size={18} aria-hidden="true" />
          ייבוא מהיר של רשימת תלמידים לכיתה (מוצפן ב-D1)
        </h2>
        <p style={{ margin: '0 0 0.85rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          הזינו תלמיד אחד בכל שורה בפורמט: <strong>שם פרטי + אות, מגדר (זכר/נקבה), קוד כניסה</strong>.
          המערכת מצפינה כל קוד אוטומטית ב-PBKDF2 ומתאימה את לשון הפנייה לפי המגדר.
        </p>

        <form onSubmit={handleBulkImport} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div>
            <label htmlFor="bulk-class-select" style={{ display: 'block', fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.3rem' }}>
              כיתת יעד:
            </label>
            <select
              id="bulk-class-select"
              value={bulkClassId || visibleClassrooms[0]?.id || ''}
              onChange={(e) => setBulkClassId(e.target.value)}
              style={{ ...inputStyle, minWidth: 220 }}
            >
              {visibleClassrooms.length === 0 && <option value="">אין כיתות זמינות — צרו כיתה תחילה</option>}
              {visibleClassrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name || `כיתה ${c.grade}׳${c.classNumber}`} (קוד: {c.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bulk-csv-text" style={{ display: 'block', fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.3rem' }}>
              רשימת תלמידים (שורה לכל תלמיד/ה):
            </label>
            <textarea
              id="bulk-csv-text"
              rows={6}
              required
              value={bulkCsv}
              onChange={(e) => setBulkCsv(e.target.value)}
              placeholder={'דוגמה:\nתלמיד א., זכר, 4821\nתלמידה ב., נקבה, 7392'}
              style={{ ...inputStyle, width: '100%', resize: 'vertical' }}
            />
          </div>

          <div>
            <button type="submit" className="btn-primary" disabled={busy || visibleClassrooms.length === 0}>
              <Upload size={16} aria-hidden="true" />
              {busy ? 'מייבא...' : 'ייבא תלמידים לענן'}
            </button>
          </div>
        </form>
      </section>

      {/* Section 2: Create Classroom (super_admin & school_admin only) */}
      {isAdmin && (
        <section className="game-card">
          <h2 style={{ fontSize: '1.18rem', color: 'var(--teal-dark)', margin: '0 0 0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Plus size={18} aria-hidden="true" />
            הקמת כיתה חדשה וקוד הצטרפות
          </h2>
          <form onSubmit={handleCreateClassroom} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.7rem', alignItems: 'flex-end' }}>
            <div>
              <label htmlFor="cls-name" style={{ display: 'block', fontWeight: 700, fontSize: '0.84rem' }}>שם הכיתה:</label>
              <input id="cls-name" required value={clsName} onChange={(e) => setClsName(e.target.value)} placeholder="למשל: כיתה ב׳1" style={inputStyle} />
            </div>
            <div>
              <label htmlFor="cls-grade" style={{ display: 'block', fontWeight: 700, fontSize: '0.84rem' }}>שכבה:</label>
              <select id="cls-grade" value={clsGrade} onChange={(e) => setClsGrade(e.target.value)} style={inputStyle}>
                {['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳'].map((gr) => (
                  <option key={gr} value={gr}>{gr}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cls-track" style={{ display: 'block', fontWeight: 700, fontSize: '0.84rem' }}>מסלול מגדרי:</label>
              <select id="cls-track" value={clsTrack} onChange={(e) => setClsTrack(e.target.value as GenderTrack)} style={inputStyle}>
                <option value="boys">בנים</option>
                <option value="girls">בנות</option>
                <option value="mixed">מעורב</option>
              </select>
            </div>
            <div>
              <label htmlFor="cls-chumash" style={{ display: 'block', fontWeight: 700, fontSize: '0.84rem' }}>חומש:</label>
              <select id="cls-chumash" value={clsChumash} onChange={(e) => setClsChumash(e.target.value as ChumashName)} style={inputStyle}>
                {(['בראשית', 'שמות', 'ויקרא', 'במדבר', 'דברים'] as ChumashName[]).map((ch) => (
                  <option key={ch} value={ch}>{ch}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cls-code" style={{ display: 'block', fontWeight: 700, fontSize: '0.84rem' }}>קוד כיתה (אנגלית/ספרות):</label>
              <input id="cls-code" dir="ltr" required value={clsCode} onChange={(e) => setClsCode(e.target.value.toUpperCase())} placeholder="B1-26" style={{ ...inputStyle, width: 130 }} />
            </div>
            <div>
              <label htmlFor="cls-teacher" style={{ display: 'block', fontWeight: 700, fontSize: '0.84rem' }}>מחנך משויך:</label>
              <select id="cls-teacher" value={clsTeacherId} onChange={(e) => setClsTeacherId(e.target.value)} style={inputStyle}>
                <option value="">ללא שיוך עדיין</option>
                {db.teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn-primary" disabled={busy}>
              <Plus size={16} aria-hidden="true" />
              צור כיתה
            </button>
          </form>
        </section>
      )}

      {/* Section 3: Staff Management & Password Reset Links (super_admin & school_admin only) */}
      {isAdmin && (
        <section className="game-card">
          <h2 style={{ fontSize: '1.18rem', color: 'var(--teal-dark)', margin: '0 0 0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <ShieldCheck size={18} aria-hidden="true" />
            ניהול צוות חינוכי והרשאות
          </h2>

          {db.teachers.length > 0 && (
            <div style={{ overflowX: 'auto', marginBottom: '1rem' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', minWidth: 520 }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-subtle)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.5rem' }}>שם</th>
                    <th style={{ padding: '0.5rem' }}>מייל</th>
                    <th style={{ padding: '0.5rem' }}>תפקיד והרשאה</th>
                    <th style={{ padding: '0.5rem' }}>שחזור סיסמה</th>
                  </tr>
                </thead>
                <tbody>
                  {db.teachers.map((t) => (
                    <tr key={t.id} style={{ borderBottom: '1px solid #F1EFEA' }}>
                      <td style={{ padding: '0.55rem', fontWeight: 700 }}>{t.name}</td>
                      <td style={{ padding: '0.55rem' }} dir="ltr">{t.email}</td>
                      <td style={{ padding: '0.55rem' }}>
                        {t.role === 'super_admin'
                          ? 'מנהל מערכת (super_admin)'
                          : t.role === 'school_admin'
                            ? 'מנהל בית ספר (school_admin)'
                            : t.role === 'ulpan_teacher'
                              ? 'מורת אולפן (teacher)'
                              : 'מחנך כיתה (teacher)'}
                      </td>
                      <td style={{ padding: '0.55rem' }}>
                        <button
                          type="button"
                          className="btn-soft"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}
                          disabled={busy}
                          onClick={() => void handleIssueResetLink(t.email)}
                        >
                          <KeyRound size={14} aria-hidden="true" />
                          הנפק קישור שחזור
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <form onSubmit={handleCreateStaff} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--border-subtle)' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--teal-dark)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Users size={16} aria-hidden="true" />
              הוספת איש צוות חדש
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
              <input required value={stName} onChange={(e) => setStName(e.target.value)} placeholder="שם תצוגה" style={inputStyle} />
              <input required type="email" value={stEmail} onChange={(e) => setStEmail(e.target.value)} placeholder="כתובת מייל" style={inputStyle} />
              <input required type="password" minLength={8} value={stPass} onChange={(e) => setStPass(e.target.value)} placeholder="סיסמה זמנית (8+ תווים)" style={inputStyle} />
              <select
                value={stRole}
                onChange={(e) => setStRole(e.target.value as CloudStaffRole)}
                style={inputStyle}
                disabled={!isSuperAdmin}
              >
                <option value="teacher">מורה / אולפן (teacher)</option>
                {isSuperAdmin && <option value="school_admin">מנהל בית ספר (school_admin)</option>}
                {isSuperAdmin && <option value="super_admin">מנהל מערכת (super_admin)</option>}
              </select>
              {stRole === 'teacher' && (
                <select value={stSpecialty} onChange={(e) => setStSpecialty(e.target.value as 'homeroom' | 'ulpan')} style={inputStyle}>
                  <option value="homeroom">מחנך כיתה</option>
                  <option value="ulpan">מורת אולפן</option>
                </select>
              )}
            </div>

            {stRole === 'teacher' && db.classrooms.length > 0 && (
              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  שיוך כיתות מורשות למורה:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {db.classrooms.map((c) => {
                    const checked = stClassIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className={checked ? 'btn-primary' : 'btn-soft'}
                        style={{ padding: '0.3rem 0.7rem', fontSize: '0.82rem' }}
                        onClick={() => toggleClassSelection(c.id)}
                      >
                        {checked ? '✓ ' : ''}{c.name || `כיתה ${c.grade}׳${c.classNumber}`} ({c.code})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <button type="submit" className="btn-primary" disabled={busy}>
                <Plus size={16} aria-hidden="true" />
                צור חשבון צוות
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
};
