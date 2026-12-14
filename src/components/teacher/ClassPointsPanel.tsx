import React, { useMemo, useState } from 'react';
import { Award, Copy, Mail, MessageCircle, Check, Trash2 } from 'lucide-react';
import type { AppDatabase, ClassPointAward, StudentProfile, TeacherProfile } from '../../types/models';
import { addClassPointAward, deleteClassPointAward, setClassPointAwardStatus } from '../../services/dataStore';

interface ClassPointsPanelProps {
  db: AppDatabase;
  staff: TeacherProfile;
  /** תלמידים שאיש הצוות רשאי להעניק להם נקודות */
  students: StudentProfile[];
  onUpdateDb: (db: AppDatabase) => void;
}

const QUICK_POINTS = [1, 2, 3, 5, 10];
const ROLE_LABEL: Record<TeacherProfile['role'], string> = {
  super_admin: 'מנהל מערכת',
  school_admin: 'מנהל בית ספר',
  teacher: 'מחנך',
  ulpan_teacher: 'מורת אולפן',
  principal: 'מנהל',
};
const inputStyle: React.CSSProperties = {
  padding: '0.5rem 0.75rem',
  borderRadius: 10,
  border: '1.5px solid var(--border-strong)',
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('he-IL');
  } catch {
    return iso.slice(0, 10);
  }
}

export const ClassPointsPanel: React.FC<ClassPointsPanelProps> = ({ db, staff, students, onUpdateDb }) => {
  const [studentId, setStudentId] = useState('');
  const [points, setPoints] = useState(1);
  const [reason, setReason] = useState('');
  const [banner, setBanner] = useState('');
  const [showRecorded, setShowRecorded] = useState(false);

  const studentById = useMemo(() => new Map(db.students.map((s) => [s.id, s])), [db.students]);
  const classById = useMemo(() => new Map(db.classrooms.map((c) => [c.id, c])), [db.classrooms]);

  const isAdminStaff =
    staff.role === 'super_admin' || staff.role === 'school_admin' || staff.role === 'principal';

  const visible = useMemo(() => {
    const all = db.classPointAwards || [];
    if (isAdminStaff) return all;
    if (staff.role === 'teacher') return all.filter((a) => staff.classIds.includes(a.classId) || a.awardedByTeacherId === staff.id);
    return all.filter((a) => a.awardedByTeacherId === staff.id);
  }, [db.classPointAwards, staff, isAdminStaff]);

  const pending = visible.filter((a) => a.status === 'pending');
  const recorded = visible.filter((a) => a.status === 'recorded');

  const homeroomOf = (a: ClassPointAward): TeacherProfile | undefined => {
    const cls = classById.get(a.classId);
    return cls ? db.teachers.find((t) => t.id === cls.teacherId) : undefined;
  };
  const classLabel = (classId: string) => {
    const c = classById.get(classId);
    return c ? `${c.grade}׳${c.classNumber}` : '';
  };

  // Pending awards grouped by homeroom teacher
  const groups = useMemo(() => {
    const map = new Map<string, { teacher?: TeacherProfile; items: ClassPointAward[] }>();
    for (const a of pending) {
      const t = homeroomOf(a);
      const key = t?.id || 'unknown';
      if (!map.has(key)) map.set(key, { teacher: t, items: [] });
      map.get(key)!.items.push(a);
    }
    return Array.from(map.values());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, db.classrooms, db.teachers]);

  const buildReport = (g: { teacher?: TeacherProfile; items: ClassPointAward[] }): string => {
    const lines = g.items.map((a) => {
      const st = studentById.get(a.studentId);
      return `• ${st?.name || 'תלמיד'} (${classLabel(a.classId)}) — ${a.points} נק׳ — ${a.reason} (${a.awardedByName}, ${formatDate(a.createdAt)})`;
    });
    const total = g.items.reduce((n, a) => n + a.points, 0);
    return [
      `שלום ${g.teacher?.name || 'המחנך/ת'},`,
      'בקשה להוסיף בכיתה נקודות אישיות לתלמידים הבאים:',
      ...lines,
      `סה״כ: ${total} נקודות. תודה!`,
    ].join('\n');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const st = studentById.get(studentId);
    const cleanReason = reason.trim();
    if (!st) return setBanner('בחרו תלמיד.');
    if (!cleanReason) return setBanner('כתבו סיבה קצרה.');
    if (!Number.isFinite(points) || points < 1 || points > 50) return setBanner('כמות הנקודות צריכה להיות בין 1 ל-50.');
    onUpdateDb(
      addClassPointAward(db, {
        studentId: st.id,
        classId: st.classId,
        points: Math.round(points),
        reason: cleanReason,
        awardedByTeacherId: staff.id,
        awardedByName: staff.name,
        awardedByRole: staff.role,
      })
    );
    setBanner(`נרשם: ${Math.round(points)} נקודות ל${st.name}. עכשיו אפשר לשלוח דיווח למחנך.`);
    setReason('');
    setPoints(1);
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setBanner('הדיווח הועתק — אפשר להדביק בוואטסאפ או במייל.');
    } catch {
      setBanner('לא ניתן להעתיק אוטומטית. סמנו את הטקסט ידנית.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <section className="game-card">
        <h2 style={{ fontSize: '1.2rem', color: 'var(--teal-dark)', margin: '0 0 0.3rem' }}>
          <Award size={20} aria-hidden="true" style={{ verticalAlign: 'middle' }} /> בונוס נקודות אישיות בכיתה
        </h2>
        <p style={{ margin: '0 0 0.75rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          תנו לתלמיד נקודות על התנהלות, מאמץ או הצלחה. הרישום נשמר כאן, ומשם שולחים דיווח מסודר למחנך כדי שיוסיף את הנקודות בכיתה.
        </p>
        <form onSubmit={submit} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.7rem', alignItems: 'flex-end' }}>
          <div>
            <label htmlFor="cp-student" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700 }}>תלמיד:</label>
            <select id="cp-student" value={studentId} onChange={(e) => setStudentId(e.target.value)} style={inputStyle}>
              <option value="">בחרו תלמיד…</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({classLabel(s.classId)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700 }}>נקודות:</span>
            <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {QUICK_POINTS.map((p) => (
                <button key={p} type="button" className={points === p ? 'btn-gold' : 'btn-soft'} onClick={() => setPoints(p)} style={{ minInlineSize: 40 }}>
                  {p}
                </button>
              ))}
              <label htmlFor="cp-points" className="sr-only">כמות נקודות</label>
              <input id="cp-points" type="number" min={1} max={50} value={points} onChange={(e) => setPoints(Number(e.target.value))} style={{ ...inputStyle, width: 72 }} />
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label htmlFor="cp-reason" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700 }}>סיבה קצרה:</label>
            <input id="cp-reason" value={reason} maxLength={80} onChange={(e) => setReason(e.target.value)} placeholder="למשל: עזר לחבר, קריאה יפה" style={{ ...inputStyle, width: '100%' }} />
          </div>
          <button type="submit" className="btn-primary">
            <Award size={16} aria-hidden="true" /> הענק נקודות
          </button>
        </form>
        {banner && (
          <p role="status" style={{ margin: '0.7rem 0 0', fontSize: '0.88rem', color: '#166534', fontWeight: 700 }}>{banner}</p>
        )}
      </section>

      <section className="game-card">
        <h2 style={{ fontSize: '1.1rem', color: 'var(--teal-dark)', margin: '0 0 0.6rem' }}>
          ממתינות להעברה למחנך ({pending.length})
        </h2>
        {groups.length === 0 && <p style={{ margin: 0, color: 'var(--text-muted)' }}>אין נקודות ממתינות.</p>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {groups.map((g) => {
            const report = buildReport(g);
            const waUrl = `https://wa.me/?text=${encodeURIComponent(report)}`;
            const mailUrl = `mailto:${g.teacher?.email || ''}?subject=${encodeURIComponent('נקודות אישיות לתלמידים')}&body=${encodeURIComponent(report)}`;
            return (
              <div key={g.teacher?.id || 'unknown'} style={{ background: '#FAF8F2', borderRadius: 14, padding: '0.85rem', border: '1.5px solid var(--border-subtle)' }}>
                <strong>למחנך/ת: {g.teacher?.name || 'לא משויך מחנך'}</strong>
                <ul style={{ margin: '0.5rem 0', paddingRight: '1.1rem', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  {g.items.map((a) => (
                    <li key={a.id}>
                      {studentById.get(a.studentId)?.name || 'תלמיד'} ({classLabel(a.classId)}) — <strong>{a.points} נק׳</strong> — {a.reason}
                      <span style={{ color: 'var(--text-muted)' }}> · {a.awardedByName} ({ROLE_LABEL[a.awardedByRole]}), {formatDate(a.createdAt)}</span>
                      {(isAdminStaff || a.awardedByTeacherId === staff.id) && (
                        <button type="button" className="btn-soft" aria-label="מחק רישום" onClick={() => onUpdateDb(deleteClassPointAward(db, a.id))} style={{ marginInlineStart: 6, padding: '0.1rem 0.4rem', minBlockSize: 28 }}>
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <button type="button" className="btn-primary" onClick={() => void copyText(report)}>
                    <Copy size={15} aria-hidden="true" /> העתק דיווח
                  </button>
                  <a className="btn-soft" href={waUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <MessageCircle size={15} aria-hidden="true" /> וואטסאפ
                  </a>
                  <a className="btn-soft" href={mailUrl} style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Mail size={15} aria-hidden="true" /> מייל
                  </a>
                  {(staff.role !== 'ulpan_teacher') && (
                    <button
                      type="button"
                      className="btn-gold"
                      onClick={() => {
                        let next = db;
                        g.items.forEach((a) => { next = setClassPointAwardStatus(next, a.id, 'recorded'); });
                        onUpdateDb(next);
                        setBanner('סומן כנרשם בכיתה.');
                      }}
                    >
                      <Check size={15} aria-hidden="true" /> סמן שנרשם בכיתה
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="game-card">
        <button type="button" className="btn-soft" onClick={() => setShowRecorded((v) => !v)} aria-expanded={showRecorded}>
          {showRecorded ? 'הסתר' : 'הצג'} היסטוריה — נרשמו בכיתה ({recorded.length})
        </button>
        {showRecorded && (
          <ul style={{ margin: '0.7rem 0 0', paddingRight: '1.1rem', fontSize: '0.88rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            {recorded.map((a) => (
              <li key={a.id}>
                {studentById.get(a.studentId)?.name || 'תלמיד'} ({classLabel(a.classId)}) — {a.points} נק׳ — {a.reason} · {a.awardedByName}, {formatDate(a.createdAt)}
              </li>
            ))}
            {recorded.length === 0 && <li style={{ listStyle: 'none', color: 'var(--text-muted)' }}>עדיין אין רישומים.</li>}
          </ul>
        )}
      </section>
    </div>
  );
};
