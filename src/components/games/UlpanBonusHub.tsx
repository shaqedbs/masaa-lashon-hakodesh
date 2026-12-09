import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpenCheck, CheckCircle2, Sparkles, Volume2, XCircle } from 'lucide-react';
import type { StudentProfile, UlpanBonusAssignment } from '../../types/models';
import {
  ULPAN_ALEFBET,
  ULPAN_MEANING_BRIDGE,
  ULPAN_NIKKUD_SYLLABLES,
  ULPAN_SURVIVAL_SPOKEN,
} from '../../data/ulpanBank';
import { playItemAudio, stopSpeech } from '../../services/speechEngine';
import { HoopoeMascot } from '../HoopoeMascot';
import { FrenchSupportPill } from '../FrenchSupportPill';

interface UlpanBonusHubProps {
  student: StudentProfile;
  ulpanBonuses: UlpanBonusAssignment[];
  initialActivity?: 'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge';
  initialFocusGroup?: number;
  onExit: () => void;
  onCompleteActivity: (result: {
    activityKind: 'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge';
    accuracyPercent: number;
    bonusId?: string;
  }) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const UlpanBonusHub: React.FC<UlpanBonusHubProps> = ({
  student,
  ulpanBonuses,
  initialActivity,
  initialFocusGroup,
  onExit,
  onCompleteActivity,
}) => {
  const defaultTab =
    initialActivity ||
    (student.ulpanStage === 'technical_reader' ? 'meaning_bridge' : 'alefbet');

  const [activity, setActivity] = useState<'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge'>(defaultTab);
  const [activeBonusId, setActiveBonusId] = useState<string | undefined>(undefined);

  // AlefBet state
  const [letterGroup, setLetterGroup] = useState<0 | 1 | 2 | 3 | 4>((initialFocusGroup as 1 | 2 | 3 | 4) || 0);
  const [abQuizMode, setAbQuizMode] = useState(false);
  const [abIdx, setAbIdx] = useState(0);
  const [abPicked, setAbPicked] = useState<string | null>(null);
  const [abScore, setAbScore] = useState(0);

  // Nikkud state
  const [nkIdx, setNkIdx] = useState(0);
  const [nkPicked, setNkPicked] = useState<string | null>(null);
  const [nkScore, setNkScore] = useState(0);

  // Survival spoken state
  const [svQuizMode, setSvQuizMode] = useState(false);
  const [svIdx, setSvIdx] = useState(0);
  const [svPicked, setSvPicked] = useState<string | null>(null);
  const [svScore, setSvScore] = useState(0);

  // Meaning Bridge state
  const [mbIdx, setMbIdx] = useState(0);
  const [mbPicked, setMbPicked] = useState<number | null>(null);
  const [mbScore, setMbScore] = useState(0);

  const myBonuses = useMemo(() => {
    return ulpanBonuses.filter(
      (b) =>
        (b.targetType === 'student' && b.targetId === student.id) ||
        (b.targetType === 'group' && b.targetId === student.ulpanGroupId)
    );
  }, [ulpanBonuses, student.id, student.ulpanGroupId]);

  const filteredLetters = useMemo(
    () => (letterGroup === 0 ? ULPAN_ALEFBET : ULPAN_ALEFBET.filter((l) => l.group === letterGroup)),
    [letterGroup]
  );

  const abQuizSet = useMemo(() => shuffle(filteredLetters).slice(0, Math.min(5, filteredLetters.length)), [filteredLetters]);
  const abTarget = abQuizSet[abIdx] || abQuizSet[0];
  const abOptions = useMemo(() => {
    const others = shuffle(ULPAN_ALEFBET.filter((x) => x.id !== abTarget.id)).slice(0, 3);
    return shuffle([abTarget, ...others]);
  }, [abTarget]);

  const nikkudSet = useMemo(() => shuffle(ULPAN_NIKKUD_SYLLABLES).slice(0, 6), []);
  const nkItem = nikkudSet[nkIdx] || nikkudSet[0];
  const nkOptions = useMemo(
    () => shuffle([nkItem.targetSyllable, ...nkItem.distractors]),
    [nkItem]
  );

  const svQuizSet = useMemo(() => shuffle(ULPAN_SURVIVAL_SPOKEN).slice(0, 5), []);
  const svTarget = svQuizSet[svIdx] || svQuizSet[0];
  const svOptions = useMemo(() => {
    const others = shuffle(ULPAN_SURVIVAL_SPOKEN.filter((s) => s.id !== svTarget.id)).slice(0, 2);
    return shuffle([svTarget, ...others]);
  }, [svTarget]);

  const mbSet = useMemo(() => ULPAN_MEANING_BRIDGE.slice(0, 6), []);
  const mbItem = mbSet[mbIdx] || mbSet[0];

  const resetActivityStates = () => {
    stopSpeech();
    setAbQuizMode(false);
    setAbIdx(0);
    setAbPicked(null);
    setAbScore(0);
    setNkIdx(0);
    setNkPicked(null);
    setNkScore(0);
    setSvQuizMode(false);
    setSvIdx(0);
    setSvPicked(null);
    setSvScore(0);
    setMbIdx(0);
    setMbPicked(null);
    setMbScore(0);
  };

  const launchBonus = (b: UlpanBonusAssignment) => {
    resetActivityStates();
    setActiveBonusId(b.id);
    setActivity(b.activityKind);
    if (b.focusGroup && b.activityKind === 'alefbet') {
      setLetterGroup(b.focusGroup as 1 | 2 | 3 | 4);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button type="button" className="btn-soft" onClick={() => { stopSpeech(); onExit(); }}>
          <ArrowRight size={17} aria-hidden="true" />
          חזרה למפה
        </button>
        <div className="pill-badge" style={{ background: '#EDE9FE', color: '#5B21B6' }}>
          🌟 פינת האולפן — בונוס משלים לחוברות ודפי העבודה
        </div>
      </div>

      {/* Hoopoe Warm Framing */}
      <section className="game-card" style={{ background: 'linear-gradient(135deg, #FFFFFF 0%, #F5F3FF 100%)', borderColor: '#DDD6FE' }}>
        <HoopoeMascot
          mood="happy"
          size={72}
          message={
            student.ulpanStage === 'pre_reader'
              ? 'ברוך הבא לפינת האולפן! אחרי שעבדת יפה בחוברת עם המורה יעל, בוא נשחק יחד עם האותיות, התנועות והדיבור בעברית — ונקבל מטבעות מאמץ!'
              : 'יופי שאתה כבר קורא! כאן מחברים כל מילה ומשפט מהחוברת אל המשמעות האמיתית והתמונה — צעד אחר צעד!'
          }
        />

        {myBonuses.length > 0 && (
          <div style={{ marginTop: '0.9rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.65rem' }}>
            {myBonuses.map((b) => {
              const done = b.completedByStudentIds.includes(student.id);
              return (
                <div key={b.id} style={{ background: '#FFFFFF', border: '1.5px solid #C4B5FD', borderRadius: 14, padding: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.96rem', color: '#4C1D95' }}>{b.title}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>📘 {b.workbookContext}</div>
                  </div>
                  {done ? (
                    <span className="pill-badge" style={{ background: '#DCFCE7', color: '#166534' }}>✓ הושלם</span>
                  ) : (
                    <button type="button" className="btn-gold" style={{ padding: '0.35rem 0.75rem', fontSize: '0.84rem' }} onClick={() => launchBonus(b)}>
                      הפעל בונוס
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4 Ulpan Bonus Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {(
          [
            { id: 'alefbet', label: '🔤 אותיות האלף-בית (א–ת + סופיות)' },
            { id: 'nikkud', label: '🎵 תנועות וניקוד (A-I-E-O-U)' },
            { id: 'survival', label: '🗣️ עברית ראשונה מהשמיעה' },
            { id: 'meaning_bridge', label: '💡 מקריאה טכנית להבנה' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            className={activity === t.id ? 'btn-primary' : 'btn-soft'}
            onClick={() => { resetActivityStates(); setActivity(t.id); }}
            style={{ fontSize: '0.88rem', padding: '0.5rem 0.9rem' }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ACTIVITY 1: ALEF-BET COMPANION */}
      {activity === 'alefbet' && (
        <section className="game-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.9rem' }}>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {(
                [
                  { id: 0, label: 'כל האותיות (27)' },
                  { id: 1, label: 'קבוצה 1: א׳–ו׳' },
                  { id: 2, label: 'קבוצה 2: ז׳–ל׳' },
                  { id: 3, label: 'קבוצה 3: מ׳–ע׳' },
                  { id: 4, label: 'קבוצה 4: פ׳–ת׳ + סופיות' },
                ] as const
              ).map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  className={letterGroup === grp.id ? 'btn-gold' : 'btn-soft'}
                  style={{ padding: '0.35rem 0.7rem', fontSize: '0.83rem' }}
                  onClick={() => { setLetterGroup(grp.id); setAbQuizMode(false); }}
                >
                  {grp.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className={abQuizMode ? 'btn-soft' : 'btn-primary'}
              onClick={() => { setAbQuizMode((m) => !m); setAbIdx(0); setAbPicked(null); setAbScore(0); }}
            >
              {abQuizMode ? 'חֲזֹר לְכַרְטִיסִיּוֹת הָאוֹתִיּוֹת' : '🎯 תְּפֹס אֶת הָאוֹת שֶׁשָּׁמַעְתָּ! (+28 🪙)'}
            </button>
          </div>

          {!abQuizMode ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.7rem' }}>
              {filteredLetters.map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: item.isSofit ? '#FFFBEB' : '#FFFFFF',
                    border: '2px solid var(--border-subtle)',
                    borderRadius: 16,
                    padding: '0.75rem',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem',
                    alignItems: 'center',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => void playItemAudio(item.id, student.audioPrefs, item.speechHe)}
                    style={{
                      width: '100%',
                      border: 'none',
                      background: 'transparent',
                      padding: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.2rem',
                    }}
                  >
                    <span className="nikud-text" style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--teal-dark)', lineHeight: 1.1 }}>
                      {item.letter}
                    </span>
                    <span className="nikud-text" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                      {item.nameNikud}
                    </span>
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      {item.anchorEmoji} {item.anchorWordNikud}
                    </span>
                    <span className="pill-badge" style={{ background: 'var(--teal-soft)', color: 'var(--teal-dark)', fontSize: '0.75rem' }}>
                      <Volume2 size={13} /> שמע
                    </span>
                  </button>
                  <FrenchSupportPill student={student} frKey={item.id} writtenFr={item.writtenFr} label="צרפתית" compact />
                </div>
              ))}
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h2 style={{ fontSize: '1.2rem', color: 'var(--teal-dark)' }}>
                  שאלה {abIdx + 1}/{abQuizSet.length}: הַקְשֵׁב וּבְחַר אֶת הָאוֹת הַנְּכוֹנָה!
                </h2>
                <button type="button" className="btn-gold" onClick={() => void playItemAudio(abTarget.id, student.audioPrefs, abTarget.speechHe)}>
                  <Volume2 size={18} /> הַשְׁמַע אוֹת
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.75rem' }}>
                {abOptions.map((opt) => {
                  const isRight = opt.id === abTarget.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={abPicked !== null}
                      onClick={() => {
                        setAbPicked(opt.id);
                        if (isRight) setAbScore((s) => s + 1);
                      }}
                      className="nikud-text"
                      style={{
                        padding: '1.2rem',
                        borderRadius: 18,
                        border: `2.5px solid ${abPicked ? (isRight ? '#16A34A' : opt.id === abPicked ? '#DC2626' : 'var(--border-subtle)') : 'var(--border-subtle)'}`,
                        background: abPicked ? (isRight ? '#DCFCE7' : opt.id === abPicked ? '#FEE2E2' : '#FFFFFF') : '#FFFFFF',
                        color: '#1E293B',
                        opacity: 1,
                        fontSize: '2.5rem',
                        fontWeight: 800,
                      }}
                    >
                      {opt.letter}
                    </button>
                  );
                })}
              </div>
              {abPicked && (
                <div className="anim-pop" style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
                  <span>
                    {abTarget.anchorEmoji} <strong>{abTarget.nameNikud}</strong> — {abTarget.anchorWordNikud}
                  </span>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      if (abIdx + 1 < abQuizSet.length) {
                        setAbIdx(abIdx + 1);
                        setAbPicked(null);
                      } else {
                        onCompleteActivity({
                          activityKind: 'alefbet',
                          accuracyPercent: Math.round((abScore / abQuizSet.length) * 100),
                          bonusId: activeBonusId,
                        });
                      }
                    }}
                  >
                    {abIdx + 1 < abQuizSet.length ? 'לָאוֹת הַבָּאָה ←' : 'קַבֵּל מַטְבְּעוֹת בּוֹנוּס! 🪙'}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ACTIVITY 2: NIKKUD SYLLABLES */}
      {activity === 'nikkud' && (
        <section className="game-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.22rem', color: 'var(--teal-dark)' }}>
                זְהֵה אֶת הַצְּלִיל וְהַנִּקּוּד ({nkIdx + 1}/{nikkudSet.length})
              </h2>
              <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)' }}>
                {nkItem.vowelNameHe} • {nkItem.exampleEmoji} דוגמה: {nkItem.exampleWordNikud}
              </p>
            </div>
            <button type="button" className="btn-gold" onClick={() => void playItemAudio(nkItem.id, student.audioPrefs, nkItem.speechHe)}>
              <Volume2 size={18} /> הַשְׁמַע תְּנוּעָה
            </button>
          </div>

          <div style={{ marginBottom: '0.85rem' }}>
            <FrenchSupportPill key={`nkfr-${nkItem.id}`} student={student} frKey={nkItem.id} writtenFr={nkItem.writtenFr} label="הסבר התנועה בצרפתית" compact />
          </div>

          <div className="options-grid">
            {nkOptions.map((syl) => {
              const isRight = syl === nkItem.targetSyllable;
              return (
                <button
                  key={syl}
                  type="button"
                  disabled={nkPicked !== null}
                  onClick={() => {
                    setNkPicked(syl);
                    if (isRight) setNkScore((s) => s + 1);
                  }}
                  className="nikud-text"
                  style={{
                    padding: '1.1rem',
                    borderRadius: 18,
                    border: `2.5px solid ${nkPicked ? (isRight ? '#16A34A' : syl === nkPicked ? '#DC2626' : 'var(--border-subtle)') : 'var(--border-subtle)'}`,
                    background: nkPicked ? (isRight ? '#DCFCE7' : syl === nkPicked ? '#FEE2E2' : '#FFFFFF') : '#FFFFFF',
                    color: '#1E293B',
                    opacity: 1,
                    fontSize: '2.35rem',
                    fontWeight: 800,
                  }}
                >
                  {syl}
                </button>
              );
            })}
          </div>

          {nkPicked && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  if (nkIdx + 1 < nikkudSet.length) {
                    setNkIdx(nkIdx + 1);
                    setNkPicked(null);
                  } else {
                    onCompleteActivity({
                      activityKind: 'nikkud',
                      accuracyPercent: Math.round((nkScore / nikkudSet.length) * 100),
                      bonusId: activeBonusId,
                    });
                  }
                }}
              >
                {nkIdx + 1 < nikkudSet.length ? 'לַתְּנוּעָה הַבָּאָה ←' : 'סַיֵּם וְקַבֵּל מַטְבְּעוֹת! 🪙'}
              </button>
            </div>
          )}
        </section>
      )}

      {/* ACTIVITY 3: ZERO-READING SPOKEN SURVIVAL HEBREW */}
      {activity === 'survival' && (
        <section className="game-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.9rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', color: 'var(--teal-dark)' }}>עִבְרִית רִאשׁוֹנָה מֵהַשְּׁמִיעָה — לְעוֹלִים חֲדָשִׁים (לְלֹא צֹרֶךְ בִּקְרִיאָה!)</h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                הקש על כל תמונה כדי לשמוע איך אומרים זאת בעברית בכיתה ובהפסקה.
              </p>
            </div>
            <button
              type="button"
              className={svQuizMode ? 'btn-soft' : 'btn-primary'}
              onClick={() => { setSvQuizMode((m) => !m); setSvIdx(0); setSvPicked(null); setSvScore(0); }}
            >
              {svQuizMode ? 'חֲזֹר לַכַּרְטִיסִיּוֹת' : '🎮 חִידוֹן תְּמוּנוֹת מֵהַשְּׁמִיעָה (+28 🪙)'}
            </button>
          </div>

          {!svQuizMode ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '0.8rem' }}>
              {ULPAN_SURVIVAL_SPOKEN.map((sv) => (
                <div key={sv.id} style={{ background: '#FFFFFF', border: '2px solid var(--border-subtle)', borderRadius: 16, padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center', textAlign: 'center' }}>
                  <div style={{ fontSize: '2.4rem' }}>{sv.emoji}</div>
                  <div className="nikud-text" style={{ fontWeight: 700, fontSize: '1.12rem', color: 'var(--teal-dark)' }}>{sv.hebrewNikud}</div>
                  <button type="button" className="btn-gold" style={{ padding: '0.35rem 0.75rem', fontSize: '0.85rem' }} onClick={() => void playItemAudio(sv.id, student.audioPrefs, sv.speechHe)}>
                    <Volume2 size={15} /> שמע בעברית
                  </button>
                  <FrenchSupportPill student={student} frKey={sv.id} writtenFr={sv.writtenFr} label="בצרפתית" compact />
                </div>
              ))}
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <strong style={{ fontSize: '1.1rem' }}>שאלה {svIdx + 1}/{svQuizSet.length}: הַאֲזֵן לַמִּשְׁפָּט וּבְחַר אֶת הַתְּמוּנָה הַמַּתְאִימָה!</strong>
                <button type="button" className="btn-gold" onClick={() => void playItemAudio(svTarget.id, student.audioPrefs, svTarget.speechHe)}>
                  <Volume2 size={18} /> הַשְׁמַע מִשְׁפָּט
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.8rem' }}>
                {svOptions.map((opt) => {
                  const isRight = opt.id === svTarget.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={svPicked !== null}
                      onClick={() => {
                        setSvPicked(opt.id);
                        if (isRight) setSvScore((s) => s + 1);
                      }}
                      style={{
                        padding: '1.25rem',
                        borderRadius: 18,
                        border: `2.5px solid ${svPicked ? (isRight ? '#16A34A' : opt.id === svPicked ? '#DC2626' : 'var(--border-subtle)') : 'var(--border-subtle)'}`,
                        background: svPicked ? (isRight ? '#DCFCE7' : opt.id === svPicked ? '#FEE2E2' : '#FFFFFF') : '#FFFFFF',
                        color: '#1E293B',
                        opacity: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.45rem',
                      }}
                    >
                      <span style={{ fontSize: '3rem' }}>{opt.emoji}</span>
                      {svPicked && <span className="nikud-text" style={{ fontWeight: 700 }}>{opt.hebrewNikud}</span>}
                    </button>
                  );
                })}
              </div>
              {svPicked && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      if (svIdx + 1 < svQuizSet.length) {
                        setSvIdx(svIdx + 1);
                        setSvPicked(null);
                      } else {
                        onCompleteActivity({
                          activityKind: 'survival',
                          accuracyPercent: Math.round((svScore / svQuizSet.length) * 100),
                          bonusId: activeBonusId,
                        });
                      }
                    }}
                  >
                    {svIdx + 1 < svQuizSet.length ? 'לַמִּשְׁפָּט הַבָּא ←' : 'קַבֵּל מַטְבְּעוֹת! 🪙'}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ACTIVITY 4: TECHNICAL READER -> MEANING BRIDGE */}
      {activity === 'meaning_bridge' && (
        <section className="game-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.85rem' }}>
            <span className="pill-badge" style={{ background: '#DCFCE7', color: '#166534' }}>
              <BookOpenCheck size={15} /> מקריאה טכנית להבנה • משימה {mbIdx + 1}/{mbSet.length}
            </span>
            <button type="button" className="btn-gold" onClick={() => void playItemAudio(mbItem.id, student.audioPrefs, mbItem.speechHe)}>
              <Volume2 size={18} /> הַשְׁמַע לְוִדּוּא
            </button>
          </div>

          <div style={{ background: '#FFFBEB', border: '2px solid #FDE68A', borderRadius: 16, padding: '1.1rem', marginBottom: '0.9rem', textAlign: 'center' }}>
            <div className="nikud-text" style={{ fontSize: mbItem.mode === 'word' ? '2rem' : '1.35rem', fontWeight: 700, color: '#1E293B' }}>
              {mbItem.promptNikud}
            </div>
          </div>

          <div style={{ marginBottom: '0.9rem' }}>
            <FrenchSupportPill key={`mb-${mbItem.id}`} student={student} frKey={mbItem.id} writtenFr={mbItem.writtenFr} label="משמעות בצרפתית" compact />
          </div>

          <div className="options-grid">
            {mbItem.options.map((opt, idx) => {
              const isRight = idx === mbItem.correctIndex;
              return (
                <button
                  key={opt.labelHe}
                  type="button"
                  disabled={mbPicked !== null}
                  onClick={() => {
                    setMbPicked(idx);
                    if (isRight) setMbScore((s) => s + 1);
                  }}
                  style={{
                    padding: '1rem',
                    borderRadius: 16,
                    border: `2.5px solid ${mbPicked !== null ? (isRight ? '#16A34A' : idx === mbPicked ? '#DC2626' : 'var(--border-subtle)') : 'var(--border-subtle)'}`,
                    background: mbPicked !== null ? (isRight ? '#DCFCE7' : idx === mbPicked ? '#FEE2E2' : '#FFFFFF') : '#FFFFFF',
                    color: '#1E293B',
                    opacity: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    textAlign: 'right',
                    fontSize: '1.08rem',
                    fontWeight: 700,
                  }}
                >
                  <span style={{ fontSize: '2rem' }}>{opt.emoji}</span>
                  <span className="nikud-text">{opt.labelHe}</span>
                  {mbPicked !== null && isRight && <CheckCircle2 size={20} color="#16A34A" style={{ marginRight: 'auto' }} />}
                  {mbPicked !== null && idx === mbPicked && !isRight && <XCircle size={20} color="#DC2626" style={{ marginRight: 'auto' }} />}
                </button>
              );
            })}
          </div>

          {mbPicked !== null && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button
                type="button"
                className="btn-gold"
                onClick={() => {
                  if (mbIdx + 1 < mbSet.length) {
                    setMbIdx(mbIdx + 1);
                    setMbPicked(null);
                  } else {
                    onCompleteActivity({
                      activityKind: 'meaning_bridge',
                      accuracyPercent: Math.round((mbScore / mbSet.length) * 100),
                      bonusId: activeBonusId,
                    });
                  }
                }}
              >
                <Sparkles size={17} />
                {mbIdx + 1 < mbSet.length ? 'לַבָּא ←' : 'סַיֵּם וְקַבֵּל מַטְבְּעוֹת! 🪙'}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
