import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpenCheck, CheckCircle2, Sparkles, Volume2, XCircle } from 'lucide-react';
import type { StudentProfile, UlpanBonusAssignment, UlpanWorksheetPack } from '../../types/models';
import {
  ULPAN_ALEFBET,
  ULPAN_MEANING_BRIDGE,
  ULPAN_NIKKUD_SYLLABLES,
  ULPAN_SURVIVAL_SPOKEN,
} from '../../data/ulpanBank';
import { playItemAudio, stopSpeech } from '../../services/speechEngine';
import { getEncouragingRetryMessage, getSuccessMessage } from '../../utils/retryFeedback';
import { HoopoeMascot } from '../HoopoeMascot';
import { FrenchSupportPill } from '../FrenchSupportPill';

interface UlpanBonusHubProps {
  student: StudentProfile;
  ulpanBonuses: UlpanBonusAssignment[];
  ulpanWorksheets?: UlpanWorksheetPack[];
  initialActivity?: 'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge' | 'worksheet';
  initialFocusGroup?: number;
  onExit: () => void;
  onCompleteActivity: (result: {
    activityKind: 'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge';
    accuracyPercent: number;
    bonusId?: string;
    worksheetPackId?: string;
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
  ulpanWorksheets = [],
  initialActivity,
  initialFocusGroup,
  onExit,
  onCompleteActivity,
}) => {
  const defaultTab =
    initialActivity ||
    (student.ulpanStage === 'technical_reader' ? 'meaning_bridge' : 'alefbet');

  const [activity, setActivity] = useState<'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge' | 'worksheet'>(defaultTab);
  const [activeBonusId, setActiveBonusId] = useState<string | undefined>(undefined);

  // AlefBet state
  const [letterGroup, setLetterGroup] = useState<0 | 1 | 2 | 3 | 4>((initialFocusGroup as 1 | 2 | 3 | 4) || 0);
  const [abQuizMode, setAbQuizMode] = useState(false);
  const [abIdx, setAbIdx] = useState(0);
  const [abSolved, setAbSolved] = useState(false);
  const [abWrongIds, setAbWrongIds] = useState<string[]>([]);
  const [abHadError, setAbHadError] = useState(false);
  const [abAttempts, setAbAttempts] = useState(0);
  const [abRetryMsg, setAbRetryMsg] = useState<string | null>(null);
  const [abScore, setAbScore] = useState(0);

  // Nikkud state
  const [nkIdx, setNkIdx] = useState(0);
  const [nkSolved, setNkSolved] = useState(false);
  const [nkWrongIds, setNkWrongIds] = useState<string[]>([]);
  const [nkHadError, setNkHadError] = useState(false);
  const [nkAttempts, setNkAttempts] = useState(0);
  const [nkRetryMsg, setNkRetryMsg] = useState<string | null>(null);
  const [nkScore, setNkScore] = useState(0);

  // Survival spoken state
  const [svQuizMode, setSvQuizMode] = useState(false);
  const [svIdx, setSvIdx] = useState(0);
  const [svSolved, setSvSolved] = useState(false);
  const [svWrongIds, setSvWrongIds] = useState<string[]>([]);
  const [svHadError, setSvHadError] = useState(false);
  const [svAttempts, setSvAttempts] = useState(0);
  const [svRetryMsg, setSvRetryMsg] = useState<string | null>(null);
  const [svScore, setSvScore] = useState(0);

  // Meaning Bridge state
  const [mbIdx, setMbIdx] = useState(0);
  const [mbSolved, setMbSolved] = useState(false);
  const [mbWrongIdx, setMbWrongIdx] = useState<number[]>([]);
  const [mbHadError, setMbHadError] = useState(false);
  const [mbAttempts, setMbAttempts] = useState(0);
  const [mbRetryMsg, setMbRetryMsg] = useState<string | null>(null);
  const [mbScore, setMbScore] = useState(0);

  // Worksheet auto-generated game state
  const myWorksheets = useMemo(
    () =>
      ulpanWorksheets.filter(
        (ws) =>
          ws.targetType === 'all_ulpan' ||
          (ws.targetType === 'student' && ws.targetId === student.id) ||
          (ws.targetType === 'group' && ws.targetId === student.ulpanGroupId)
      ),
    [ulpanWorksheets, student.id, student.ulpanGroupId]
  );
  const [selectedWsId, setSelectedWsId] = useState<string>(myWorksheets[0]?.id || '');
  const [wsGameMode, setWsGameMode] = useState<'memory' | 'audio_quiz' | 'similar'>('memory');
  const [wsMemWordSel, setWsMemWordSel] = useState<string | null>(null);
  const [wsMemMatched, setWsMemMatched] = useState<string[]>([]);
  const [wsMemFeedback, setWsMemFeedback] = useState<string | null>(null);
  const [wsQIdx, setWsQIdx] = useState(0);
  const [wsSolved, setWsSolved] = useState(false);
  const [wsWrongIds, setWsWrongIds] = useState<string[]>([]);
  const [wsHadError, setWsHadError] = useState(false);
  const [wsAttempts, setWsAttempts] = useState(0);
  const [wsRetryMsg, setWsRetryMsg] = useState<string | null>(null);
  const [wsQScore, setWsQScore] = useState(0);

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

  const activeWs = useMemo(
    () => myWorksheets.find((w) => w.id === selectedWsId) || myWorksheets[0],
    [myWorksheets, selectedWsId]
  );
  const wsItems = activeWs?.items || [];
  const wsShuffledMeanings = useMemo(
    () => shuffle(wsItems),
    [activeWs?.id, wsItems.length]
  );
  const wsQuizItems = useMemo(() => wsItems.slice(0, 6), [wsItems]);
  const wsCurrentItem = wsQuizItems[wsQIdx] || wsQuizItems[0];
  const wsAudioOptions = useMemo(() => {
    if (!wsCurrentItem) return [];
    const others = shuffle(wsItems.filter((x) => x.id !== wsCurrentItem.id)).slice(0, 2);
    return shuffle([wsCurrentItem, ...others]);
  }, [wsCurrentItem, wsItems]);
  const wsSimilarOptions = useMemo(() => {
    if (!wsCurrentItem) return [];
    const sims = wsCurrentItem.similarWords.filter((s) => s !== wsCurrentItem.wordNikud).slice(0, 2);
    return shuffle([wsCurrentItem.wordNikud, ...sims]);
  }, [wsCurrentItem]);

  const resetAbQuestion = () => {
    setAbSolved(false);
    setAbWrongIds([]);
    setAbHadError(false);
    setAbAttempts(0);
    setAbRetryMsg(null);
  };

  const resetNkQuestion = () => {
    setNkSolved(false);
    setNkWrongIds([]);
    setNkHadError(false);
    setNkAttempts(0);
    setNkRetryMsg(null);
  };

  const resetSvQuestion = () => {
    setSvSolved(false);
    setSvWrongIds([]);
    setSvHadError(false);
    setSvAttempts(0);
    setSvRetryMsg(null);
  };

  const resetMbQuestion = () => {
    setMbSolved(false);
    setMbWrongIdx([]);
    setMbHadError(false);
    setMbAttempts(0);
    setMbRetryMsg(null);
  };

  const resetWsQuestion = () => {
    setWsSolved(false);
    setWsWrongIds([]);
    setWsHadError(false);
    setWsAttempts(0);
    setWsRetryMsg(null);
  };

  const resetActivityStates = () => {
    stopSpeech();
    setAbQuizMode(false);
    setAbIdx(0);
    resetAbQuestion();
    setAbScore(0);
    setNkIdx(0);
    resetNkQuestion();
    setNkScore(0);
    setSvQuizMode(false);
    setSvIdx(0);
    resetSvQuestion();
    setSvScore(0);
    setMbIdx(0);
    resetMbQuestion();
    setMbScore(0);
    setWsMemWordSel(null);
    setWsMemMatched([]);
    setWsMemFeedback(null);
    setWsQIdx(0);
    resetWsQuestion();
    setWsQScore(0);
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

      {/* 5 Ulpan Bonus Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {(
          [
            { id: 'alefbet', label: '🔤 אותיות האלף-בית (א–ת + סופיות)' },
            { id: 'nikkud', label: '🎵 תנועות וניקוד (A-I-E-O-U)' },
            { id: 'survival', label: '🗣️ עברית ראשונה מהשמיעה' },
            { id: 'meaning_bridge', label: '💡 מקריאה טכנית להבנה' },
            { id: 'worksheet', label: `📄 משחקי דפי עבודה (${myWorksheets.length})` },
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
              onClick={() => {
                setAbQuizMode((m) => !m);
                setAbIdx(0);
                resetAbQuestion();
                setAbScore(0);
              }}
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
                  <FrenchSupportPill student={student} frKey={item.id} writtenFr={item.writtenFr} label="צרפתית" requireTryFirst={false} compact />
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
                  const isWrongPicked = abWrongIds.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={abSolved || isWrongPicked}
                      onClick={() => {
                        if (isRight) {
                          setAbSolved(true);
                          setAbRetryMsg(null);
                          if (!abHadError) setAbScore((s) => s + 1);
                        } else {
                          const nextAtt = abAttempts + 1;
                          setAbWrongIds((prev) => [...prev, opt.id]);
                          setAbHadError(true);
                          setAbAttempts(nextAtt);
                          setAbRetryMsg(getEncouragingRetryMessage(nextAtt, student.gender, 'choice'));
                        }
                      }}
                      className="nikud-text"
                      style={{
                        padding: '1.2rem',
                        borderRadius: 18,
                        border: `2.5px solid ${abSolved && isRight ? '#16A34A' : isWrongPicked ? '#DC2626' : 'var(--border-subtle)'}`,
                        background: abSolved && isRight ? '#DCFCE7' : isWrongPicked ? '#FEE2E2' : '#FFFFFF',
                        color: '#1E293B',
                        opacity: isWrongPicked && !abSolved ? 0.65 : 1,
                        fontSize: '2.5rem',
                        fontWeight: 800,
                      }}
                    >
                      {opt.letter}
                    </button>
                  );
                })}
              </div>

              {abRetryMsg && !abSolved && (
                <div className="anim-pop" style={{ marginTop: '0.9rem', padding: '0.85rem', borderRadius: 16, background: '#FFFBEB', border: '2px solid #FDE68A' }}>
                  <HoopoeMascot mood="encouraging" size={50} message={abRetryMsg} />
                </div>
              )}

              {abSolved && (
                <div className="anim-pop" style={{ marginTop: '1rem', padding: '0.9rem', borderRadius: 14, background: '#F0FDF4', border: '2px solid #86EFAC', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
                  <span>
                    <strong style={{ color: '#166534' }}>{getSuccessMessage(student.gender, !abHadError)}</strong>{' '}
                    {abTarget.anchorEmoji} <strong>{abTarget.nameNikud}</strong> — {abTarget.anchorWordNikud}
                  </span>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      if (abIdx + 1 < abQuizSet.length) {
                        setAbIdx(abIdx + 1);
                        resetAbQuestion();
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
            <FrenchSupportPill student={student} frKey={nkItem.id} writtenFr={nkItem.writtenFr} label="תרגום התנועה לצרפתית" compact />
          </div>

          <div className="options-grid-2">
            {nkOptions.map((syl) => {
              const isRight = syl === nkItem.targetSyllable;
              const isWrongPicked = nkWrongIds.includes(syl);
              return (
                <button
                  key={syl}
                  type="button"
                  disabled={nkSolved || isWrongPicked}
                  onClick={() => {
                    if (isRight) {
                      setNkSolved(true);
                      setNkRetryMsg(null);
                      if (!nkHadError) setNkScore((s) => s + 1);
                    } else {
                      const nextAtt = nkAttempts + 1;
                      setNkWrongIds((prev) => [...prev, syl]);
                      setNkHadError(true);
                      setNkAttempts(nextAtt);
                      setNkRetryMsg(getEncouragingRetryMessage(nextAtt, student.gender, 'choice'));
                    }
                  }}
                  className="nikud-text"
                  style={{
                    padding: '1.1rem',
                    borderRadius: 18,
                    border: `2.5px solid ${nkSolved && isRight ? '#16A34A' : isWrongPicked ? '#DC2626' : 'var(--border-subtle)'}`,
                    background: nkSolved && isRight ? '#DCFCE7' : isWrongPicked ? '#FEE2E2' : '#FFFFFF',
                    color: '#1E293B',
                    opacity: isWrongPicked && !nkSolved ? 0.65 : 1,
                    fontSize: '2.35rem',
                    fontWeight: 800,
                  }}
                >
                  {syl}
                </button>
              );
            })}
          </div>

          {nkRetryMsg && !nkSolved && (
            <div className="anim-pop" style={{ marginTop: '0.9rem', padding: '0.85rem', borderRadius: 16, background: '#FFFBEB', border: '2px solid #FDE68A' }}>
              <HoopoeMascot mood="encouraging" size={50} message={nkRetryMsg} />
            </div>
          )}

          {nkSolved && (
            <div className="anim-pop" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginTop: '1rem', padding: '0.85rem 1rem', borderRadius: 14, background: '#DCFCE7', border: '2px solid #86EFAC' }}>
              <span style={{ fontWeight: 800, color: '#166534' }}>{getSuccessMessage(student.gender, !nkHadError)}</span>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  if (nkIdx + 1 < nikkudSet.length) {
                    setNkIdx(nkIdx + 1);
                    resetNkQuestion();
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
              onClick={() => {
                setSvQuizMode((m) => !m);
                setSvIdx(0);
                resetSvQuestion();
                setSvScore(0);
              }}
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
                  <FrenchSupportPill student={student} frKey={sv.id} writtenFr={sv.writtenFr} label="בצרפתית" requireTryFirst={false} compact />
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
                  const isWrongPicked = svWrongIds.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={svSolved || isWrongPicked}
                      onClick={() => {
                        if (isRight) {
                          setSvSolved(true);
                          setSvRetryMsg(null);
                          if (!svHadError) setSvScore((s) => s + 1);
                        } else {
                          const nextAtt = svAttempts + 1;
                          setSvWrongIds((prev) => [...prev, opt.id]);
                          setSvHadError(true);
                          setSvAttempts(nextAtt);
                          setSvRetryMsg(getEncouragingRetryMessage(nextAtt, student.gender, 'choice'));
                        }
                      }}
                      style={{
                        padding: '1.25rem',
                        borderRadius: 18,
                        border: `2.5px solid ${svSolved && isRight ? '#16A34A' : isWrongPicked ? '#DC2626' : 'var(--border-subtle)'}`,
                        background: svSolved && isRight ? '#DCFCE7' : isWrongPicked ? '#FEE2E2' : '#FFFFFF',
                        color: '#1E293B',
                        opacity: isWrongPicked && !svSolved ? 0.65 : 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.45rem',
                      }}
                    >
                      <span style={{ fontSize: '3rem' }}>{opt.emoji}</span>
                      {(svSolved || isWrongPicked) && <span className="nikud-text" style={{ fontWeight: 700 }}>{opt.hebrewNikud}</span>}
                    </button>
                  );
                })}
              </div>

              {svRetryMsg && !svSolved && (
                <div className="anim-pop" style={{ marginTop: '0.9rem', padding: '0.85rem', borderRadius: 16, background: '#FFFBEB', border: '2px solid #FDE68A' }}>
                  <HoopoeMascot mood="encouraging" size={50} message={svRetryMsg} />
                </div>
              )}

              {svSolved && (
                <div className="anim-pop" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginTop: '1rem', padding: '0.85rem 1rem', borderRadius: 14, background: '#DCFCE7', border: '2px solid #86EFAC' }}>
                  <span style={{ fontWeight: 800, color: '#166534' }}>{getSuccessMessage(student.gender, !svHadError)}</span>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      if (svIdx + 1 < svQuizSet.length) {
                        setSvIdx(svIdx + 1);
                        resetSvQuestion();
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
            <FrenchSupportPill student={student} frKey={mbItem.id} writtenFr={mbItem.writtenFr} label="תרגום המשימה לצרפתית" compact />
          </div>

          <div className="options-grid">
            {mbItem.options.map((opt, idx) => {
              const isRight = idx === mbItem.correctIndex;
              const isWrongPicked = mbWrongIdx.includes(idx);
              return (
                <button
                  key={opt.labelHe}
                  type="button"
                  disabled={mbSolved || isWrongPicked}
                  onClick={() => {
                    if (isRight) {
                      setMbSolved(true);
                      setMbRetryMsg(null);
                      if (!mbHadError) setMbScore((s) => s + 1);
                    } else {
                      const nextAtt = mbAttempts + 1;
                      setMbWrongIdx((prev) => [...prev, idx]);
                      setMbHadError(true);
                      setMbAttempts(nextAtt);
                      setMbRetryMsg(getEncouragingRetryMessage(nextAtt, student.gender, 'choice'));
                    }
                  }}
                  style={{
                    padding: '1rem',
                    borderRadius: 16,
                    border: `2.5px solid ${mbSolved && isRight ? '#16A34A' : isWrongPicked ? '#DC2626' : 'var(--border-subtle)'}`,
                    background: mbSolved && isRight ? '#DCFCE7' : isWrongPicked ? '#FEE2E2' : '#FFFFFF',
                    color: '#1E293B',
                    opacity: isWrongPicked && !mbSolved ? 0.65 : 1,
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
                  {mbSolved && isRight && <CheckCircle2 size={20} color="#16A34A" style={{ marginRight: 'auto' }} />}
                  {isWrongPicked && !isRight && <XCircle size={20} color="#DC2626" style={{ marginRight: 'auto' }} />}
                </button>
              );
            })}
          </div>

          {mbRetryMsg && !mbSolved && (
            <div className="anim-pop" style={{ marginTop: '0.9rem', padding: '0.85rem', borderRadius: 16, background: '#FFFBEB', border: '2px solid #FDE68A' }}>
              <HoopoeMascot mood="encouraging" size={50} message={mbRetryMsg} />
            </div>
          )}

          {mbSolved && (
            <div className="anim-pop" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginTop: '1rem', padding: '0.85rem 1rem', borderRadius: 14, background: '#DCFCE7', border: '2px solid #86EFAC' }}>
              <span style={{ fontWeight: 800, color: '#166534' }}>{getSuccessMessage(student.gender, !mbHadError)}</span>
              <button
                type="button"
                className="btn-gold"
                onClick={() => {
                  if (mbIdx + 1 < mbSet.length) {
                    setMbIdx(mbIdx + 1);
                    resetMbQuestion();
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

      {/* ACTIVITY 5: TEACHER-UPLOADED WORKSHEET AUTO-GENERATED GAMES */}
      {activity === 'worksheet' && (
        <section className="game-card">
          {!activeWs ? (
            <div style={{ textAlign: 'center', padding: '1.5rem' }}>
              <p style={{ color: 'var(--text-muted)' }}>
                אין עדיין דפי עבודה שהועלו עבורך — מורת האולפן יכולה להעלות דף בכל רגע והמערכת תבנה ממנו 3 משחקונים!
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
                <div>
                  <div style={{ fontWeight: 800, color: '#4C1D95', fontSize: '1.15rem' }}>
                    📄 {activeWs.title}
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    📘 {activeWs.workbookContext} • אותיות מיקוד: {activeWs.detectedLetters.join(' · ')}
                  </div>
                </div>
                {myWorksheets.length > 1 && (
                  <select
                    aria-label="בחר דף עבודה"
                    value={activeWs.id}
                    onChange={(e) => {
                      resetActivityStates();
                      setSelectedWsId(e.target.value);
                    }}
                    style={{ padding: '0.4rem 0.7rem', borderRadius: 10, border: '1.5px solid var(--border-strong)' }}
                  >
                    {myWorksheets.map((ws) => (
                      <option key={ws.id} value={ws.id}>{ws.title}</option>
                    ))}
                  </select>
                )}
              </div>

              {/* 3 Game Mode Buttons */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {(
                  [
                    { id: 'memory', label: '🃏 1. זיכרון והתאמה מהדף' },
                    { id: 'audio_quiz', label: '🎧 2. חידון שמע וזיהוי' },
                    { id: 'similar', label: '🔤 3. מילים דומות והשלמה' },
                  ] as const
                ).map((gm) => (
                  <button
                    key={gm.id}
                    type="button"
                    className={wsGameMode === gm.id ? 'btn-gold' : 'btn-soft'}
                    onClick={() => {
                      stopSpeech();
                      setWsGameMode(gm.id);
                      setWsMemWordSel(null);
                      setWsMemMatched([]);
                      setWsMemFeedback(null);
                      setWsQIdx(0);
                      resetWsQuestion();
                      setWsQScore(0);
                    }}
                    style={{ fontSize: '0.88rem', padding: '0.45rem 0.85rem' }}
                  >
                    {gm.label}
                  </button>
                ))}
              </div>

              {/* GAME 1: MEMORY MATCH */}
              {wsGameMode === 'memory' && (() => {
                const hasLongMeanings = wsItems.some((it) => it.meaningHe.length > 45);
                const selectedWordObj = wsItems.find((it) => it.id === wsMemWordSel) || null;
                const handleMeaningPick = (it: (typeof wsItems)[number]) => {
                  if (!wsMemWordSel) {
                    setWsMemFeedback(
                      hasLongMeanings
                        ? 'קודם בחר מילה בעברית למעלה, ואז לחץ על הפירוש התואם!'
                        : 'קודם בחר מילה בעברית מצד ימין, ואז לחץ על הפירוש התואם!'
                    );
                    return;
                  }
                  if (wsMemWordSel === it.id) {
                    setWsMemMatched((prev) => [...prev, it.id]);
                    setWsMemWordSel(null);
                    setWsMemFeedback(null);
                  } else {
                    setWsMemWordSel(null);
                    setWsMemFeedback(getEncouragingRetryMessage(1, student.gender, 'choice'));
                  }
                };

                const renderWordButtons = (compactChip = false) =>
                  wsItems.map((it) => {
                    const isMatched = wsMemMatched.includes(it.id);
                    const isSelected = wsMemWordSel === it.id;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        disabled={isMatched}
                        aria-pressed={isSelected}
                        onClick={() => {
                          setWsMemWordSel(it.id);
                          setWsMemFeedback(null);
                          void playItemAudio('', student.audioPrefs, it.wordNikud);
                        }}
                        className={compactChip ? 'btn-soft nikud-text' : 'btn-soft nikud-text matching-pair-btn'}
                        style={{
                          justifyContent: 'space-between',
                          background: isMatched ? '#DCFCE7' : isSelected ? '#FEF3C7' : '#FFFFFF',
                          borderColor: isMatched ? '#16A34A' : isSelected ? '#F59E0B' : 'var(--border-strong)',
                          color: '#0F172A',
                          opacity: isMatched ? 0.72 : 1,
                          ...(compactChip
                            ? { padding: '0.45rem 0.75rem', fontSize: '1.05rem', minBlockSize: 44 }
                            : { fontSize: 'clamp(0.98rem, 3.4vw, 1.15rem)' }),
                        }}
                      >
                        <span>{it.wordNikud}</span>
                        <span aria-hidden="true">{isMatched ? '✅' : isSelected ? '👈' : '🔊'}</span>
                      </button>
                    );
                  });

                const renderMeaningButtons = () =>
                  wsShuffledMeanings.map((it) => {
                    const isMatched = wsMemMatched.includes(it.id);
                    return (
                      <button
                        key={`m-${it.id}`}
                        type="button"
                        disabled={isMatched}
                        onClick={() => handleMeaningPick(it)}
                        className="btn-soft matching-pair-btn"
                        style={{
                          justifyContent: 'flex-start',
                          gap: '0.4rem',
                          background: isMatched ? '#DCFCE7' : '#FFFFFF',
                          borderColor: isMatched ? '#16A34A' : 'var(--border-subtle)',
                          color: '#0F172A',
                          opacity: isMatched ? 0.72 : 1,
                          textAlign: 'right',
                        }}
                      >
                        <span style={{ fontSize: '1.15rem', flexShrink: 0 }} aria-hidden="true">{it.emoji}</span>
                        <span>{it.meaningHe}</span>
                      </button>
                    );
                  });

                return (
                  <div>
                    <p style={{ margin: '0 0 0.75rem', fontSize: '0.92rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      {hasLongMeanings
                        ? `התאם בין הזוגות — בחר מילה ואז את הפירוש המתאים לה: (${wsMemMatched.length}/${wsItems.length})`
                        : `לחץ על מילה מהדף (בימין) ואז על הפירוש והתמונה המתאימים לה (בשמאל): (${wsMemMatched.length}/${wsItems.length})`}
                    </p>
                    {wsMemFeedback && (
                      <div className="anim-pop" style={{ marginBottom: '0.75rem', padding: '0.65rem 0.85rem', borderRadius: 12, background: '#FFFBEB', border: '1.5px solid #FDE68A', fontWeight: 700, color: '#92400E' }}>
                        {wsMemFeedback}
                      </div>
                    )}

                    {hasLongMeanings ? (
                      <>
                        {/* Mobile compact active-item flow for long sentences */}
                        <div className="matching-long-mobile">
                          <div style={{ background: '#FFFBEB', border: '1.5px solid #FDE68A', borderRadius: 14, padding: '0.7rem' }}>
                            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#92400E', marginBottom: '0.45rem' }}>
                              1. בחר מילה מהדף:
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                              {renderWordButtons(true)}
                            </div>
                            {selectedWordObj && (
                              <div className="nikud-text" style={{ marginTop: '0.55rem', fontSize: '0.95rem', fontWeight: 800, color: 'var(--teal-dark)' }}>
                                מילה נבחרת: "{selectedWordObj.wordNikud}" — כעת בחר את הפירוש למטה 👇
                              </div>
                            )}
                          </div>
                          <div className="matching-pair-col">
                            <div className="matching-pair-col-header">2. בחר את הפירוש המתאים</div>
                            {renderMeaningButtons()}
                          </div>
                        </div>

                        {/* Desktop 2-column view */}
                        <div className="matching-long-desktop">
                          <div className="matching-pair-col">
                            <div className="matching-pair-col-header">מִלָּה מֵהַדַּף</div>
                            {renderWordButtons(false)}
                          </div>
                          <div className="matching-pair-col">
                            <div className="matching-pair-col-header">פֵּרוּשׁ וּתְמוּנָה</div>
                            {renderMeaningButtons()}
                          </div>
                        </div>
                      </>
                    ) : (
                      /* Always 2 compact side-by-side columns on both mobile & desktop */
                      <div className="matching-pair-grid">
                        <div className="matching-pair-col">
                          <div className="matching-pair-col-header">מִלָּה (יָמִין)</div>
                          {renderWordButtons(false)}
                        </div>
                        <div className="matching-pair-col">
                          <div className="matching-pair-col-header">פֵּרוּשׁ (שְׂמֹאל)</div>
                          {renderMeaningButtons()}
                        </div>
                      </div>
                    )}

                    {wsItems.length > 0 && wsMemMatched.length === wsItems.length && (
                      <div className="anim-pop" style={{ marginTop: '1rem', textAlign: 'center' }}>
                        <button
                          type="button"
                          className="btn-gold"
                          onClick={() =>
                            onCompleteActivity({
                              activityKind: 'meaning_bridge',
                              accuracyPercent: 100,
                              worksheetPackId: activeWs.id,
                            })
                          }
                        >
                          <Sparkles size={17} />
                          כל הזוגות חוברו! קַבֵּל מטבעות 🪙
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* GAME 2: AUDIO QUIZ FROM WORKSHEET */}
              {wsGameMode === 'audio_quiz' && wsCurrentItem && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E' }}>
                      מילה {wsQIdx + 1} מתוך {wsQuizItems.length}
                    </span>
                    <button
                      type="button"
                      className="btn-gold"
                      onClick={() => void playItemAudio('', student.audioPrefs, wsCurrentItem.wordNikud)}
                    >
                      <Volume2 size={18} />
                      הַשְׁמַע אֶת הַמִּלָּה מֵהַדַּף
                    </button>
                  </div>

                  <div style={{ marginBottom: '0.85rem', textAlign: 'center', background: '#FAF8F2', padding: '0.9rem', borderRadius: 16 }}>
                    <div style={{ fontSize: '2.2rem', marginBottom: '0.25rem' }}>{wsCurrentItem.emoji}</div>
                    <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: '0.4rem' }}>{wsCurrentItem.meaningHe}</div>
                    {wsCurrentItem.meaningFr && (
                      <FrenchSupportPill
                        student={student}
                        frKey={`ws-${wsCurrentItem.id}`}
                        writtenFr={wsCurrentItem.meaningFr}
                        label="תרגום המילה לצרפתית"
                        compact
                      />
                    )}
                  </div>

                  <div className="options-grid-2">
                    {wsAudioOptions.map((opt) => {
                      const right = opt.id === wsCurrentItem.id;
                      const isWrongPicked = wsWrongIds.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={wsSolved || isWrongPicked}
                          onClick={() => {
                            if (right) {
                              setWsSolved(true);
                              setWsRetryMsg(null);
                              if (!wsHadError) setWsQScore((s) => s + 1);
                            } else {
                              const nextAtt = wsAttempts + 1;
                              setWsWrongIds((prev) => [...prev, opt.id]);
                              setWsHadError(true);
                              setWsAttempts(nextAtt);
                              setWsRetryMsg(getEncouragingRetryMessage(nextAtt, student.gender, 'choice'));
                            }
                          }}
                          className="btn-soft nikud-word-big"
                          style={{
                            borderColor: wsSolved && right ? '#16A34A' : isWrongPicked ? '#DC2626' : 'var(--border-strong)',
                            background: wsSolved && right ? '#DCFCE7' : isWrongPicked ? '#FEE2E2' : '#FFFFFF',
                            color: '#1E293B',
                            opacity: isWrongPicked && !wsSolved ? 0.65 : 1,
                          }}
                        >
                          {opt.wordNikud}
                        </button>
                      );
                    })}
                  </div>

                  {wsRetryMsg && !wsSolved && (
                    <div className="anim-pop" style={{ marginTop: '0.9rem', padding: '0.85rem', borderRadius: 16, background: '#FFFBEB', border: '2px solid #FDE68A' }}>
                      <HoopoeMascot mood="encouraging" size={50} message={wsRetryMsg} />
                    </div>
                  )}

                  {wsSolved && (
                    <div className="anim-pop" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.9rem', padding: '0.85rem 1rem', borderRadius: 14, background: '#DCFCE7', border: '2px solid #86EFAC' }}>
                      <span style={{ fontWeight: 800, color: '#166534' }}>{getSuccessMessage(student.gender, !wsHadError)}</span>
                      <button
                        type="button"
                        className="btn-gold"
                        onClick={() => {
                          if (wsQIdx + 1 < wsQuizItems.length) {
                            setWsQIdx(wsQIdx + 1);
                            resetWsQuestion();
                          } else {
                            onCompleteActivity({
                              activityKind: 'meaning_bridge',
                              accuracyPercent: Math.round((wsQScore / wsQuizItems.length) * 100),
                              worksheetPackId: activeWs.id,
                            });
                          }
                        }}
                      >
                        {wsQIdx + 1 < wsQuizItems.length ? 'לַמִּלָּה הַבָּאָה ←' : 'סַיֵּם וְקַבֵּל מַטְבְּעוֹת! 🪙'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* GAME 3: SIMILAR PATTERN WORDS & SENTENCE FILL */}
              {wsGameMode === 'similar' && wsCurrentItem && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <span className="pill-badge" style={{ background: '#E0F2FE', color: '#0369A1' }}>
                      אתגר {wsQIdx + 1} מתוך {wsQuizItems.length} • מילים דומות מהדף
                    </span>
                    <button
                      type="button"
                      className="btn-soft"
                      onClick={() => void playItemAudio('', student.audioPrefs, `${wsCurrentItem.wordNikud}. ${wsCurrentItem.meaningHe}`)}
                    >
                      <Volume2 size={16} /> הַשְׁמַע
                    </button>
                  </div>

                  <div style={{ background: '#FFFBEB', border: '2px solid #FDE68A', borderRadius: 16, padding: '1rem', marginBottom: '0.85rem' }}>
                    <div className="nikud-text" style={{ fontSize: '1.22rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                      הַשְׁלֵם אֶת הַמִּלָּה הַמַּתְאִימָה לְפִי הַפֵּרוּשׁ ({wsCurrentItem.emoji} {wsCurrentItem.meaningHe}):
                    </div>
                    <div className="nikud-text" style={{ fontSize: '1.1rem', color: '#78350F' }}>
                      {wsCurrentItem.sampleSentenceHe}
                    </div>
                    <div style={{ marginTop: '0.4rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      מילים דומות מאותו דפוס לזיהוי מדויק: {wsCurrentItem.similarWords.join(' · ')}
                    </div>
                  </div>

                  <div className="options-grid-2">
                    {wsSimilarOptions.map((optWord) => {
                      const right = optWord === wsCurrentItem.wordNikud;
                      const isWrongPicked = wsWrongIds.includes(optWord);
                      return (
                        <button
                          key={optWord}
                          type="button"
                          disabled={wsSolved || isWrongPicked}
                          onClick={() => {
                            if (right) {
                              setWsSolved(true);
                              setWsRetryMsg(null);
                              if (!wsHadError) setWsQScore((s) => s + 1);
                            } else {
                              const nextAtt = wsAttempts + 1;
                              setWsWrongIds((prev) => [...prev, optWord]);
                              setWsHadError(true);
                              setWsAttempts(nextAtt);
                              setWsRetryMsg(getEncouragingRetryMessage(nextAtt, student.gender, 'choice'));
                            }
                          }}
                          className="btn-soft nikud-word-big"
                          style={{
                            borderColor: wsSolved && right ? '#16A34A' : isWrongPicked ? '#DC2626' : 'var(--border-strong)',
                            background: wsSolved && right ? '#DCFCE7' : isWrongPicked ? '#FEE2E2' : '#FFFFFF',
                            color: '#1E293B',
                            opacity: isWrongPicked && !wsSolved ? 0.65 : 1,
                          }}
                        >
                          {optWord}
                        </button>
                      );
                    })}
                  </div>

                  {wsRetryMsg && !wsSolved && (
                    <div className="anim-pop" style={{ marginTop: '0.9rem', padding: '0.85rem', borderRadius: 16, background: '#FFFBEB', border: '2px solid #FDE68A' }}>
                      <HoopoeMascot mood="encouraging" size={50} message={wsRetryMsg} />
                    </div>
                  )}

                  {wsSolved && (
                    <div className="anim-pop" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.9rem', padding: '0.85rem 1rem', borderRadius: 14, background: '#DCFCE7', border: '2px solid #86EFAC' }}>
                      <span style={{ fontWeight: 800, color: '#166534' }}>{getSuccessMessage(student.gender, !wsHadError)}</span>
                      <button
                        type="button"
                        className="btn-gold"
                        onClick={() => {
                          if (wsQIdx + 1 < wsQuizItems.length) {
                            setWsQIdx(wsQIdx + 1);
                            resetWsQuestion();
                          } else {
                            onCompleteActivity({
                              activityKind: 'meaning_bridge',
                              accuracyPercent: Math.round((wsQScore / wsQuizItems.length) * 100),
                              worksheetPackId: activeWs.id,
                            });
                          }
                        }}
                      >
                        {wsQIdx + 1 < wsQuizItems.length ? 'לָאֶתְגָּר הַבָּא ←' : 'סַיֵּם וְקַבֵּל מַטְבְּעוֹת! 🪙'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
