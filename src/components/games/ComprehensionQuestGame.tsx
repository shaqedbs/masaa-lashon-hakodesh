import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Lock,
  Palette,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import type { ErrorEntry, HolidayKey, StudentProfile, TeacherAssignment } from '../../types/models';
import { PASSAGES_BANK, type ReadingPassage } from '../../data/passagesBank';
import { getScaffoldingPolicy, isPassageUnlockedForStudent } from '../../services/adaptiveEngine';
import {
  getSpeechPlaybackState,
  playFrenchAudio,
  stopSpeech,
  subscribeSpeechPlayback,
} from '../../services/speechEngine';
import { getActiveHolidayPrep } from '../../services/hebrewCalendar';
import { splitSentences, stripNikud } from '../../utils/hebrewText';
import { buildLevelAdaptedTasks } from '../../utils/passageTasks';
import {
  SENTENCE_PALETTE,
  getEncouragingRetryMessage,
  getSuccessMessage,
} from '../../utils/retryFeedback';
import { HoopoeMascot } from '../HoopoeMascot';
import { FrenchSupportPill } from '../FrenchSupportPill';

interface ComprehensionQuestGameProps {
  student: StudentProfile;
  initialPassageId?: string;
  initialFilter?: 'all' | 'winter_nature' | 'holiday';
  assignment?: TeacherAssignment;
  unlockAll?: boolean;
  onExit: () => void;
  onFinishPassage: (result: {
    passageId: string;
    holidayKey?: HolidayKey;
    accuracyPercent: number;
    itemLevel: number;
    mistakes: Omit<ErrorEntry, 'id' | 'timestamp' | 'nextReviewAt' | 'attempts' | 'resolved'>[];
  }) => void;
}

type PassageLibraryFilter = 'recommended' | 'holiday' | 'winter_nature' | 'kodesh_values' | 'all';

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderSentenceWithGlossary(
  sentence: string,
  glossary: ReadingPassage['glossary'],
  activeGlossIdx: number | null,
  onSelectGloss: (gi: number) => void
): React.ReactNode {
  if (!glossary.length) return sentence;

  const candidates: { term: string; gi: number }[] = [];
  glossary.forEach((g, gi) => {
    const rawTerms = [g.nikud, g.word, stripNikud(g.word), stripNikud(g.nikud)]
      .map((t) => t.replace(/\.{2,}|…/g, '').trim())
      .filter((t) => t.length >= 2);
    for (const term of new Set(rawTerms)) {
      candidates.push({ term, gi });
    }
  });
  candidates.sort((a, b) => b.term.length - a.term.length);
  if (!candidates.length) return sentence;

  const pattern = new RegExp(`(${candidates.map((c) => escapeRegExp(c.term)).join('|')})`, 'g');
  const parts = sentence.split(pattern);
  if (parts.length <= 1) return sentence;

  const termToIdx = new Map<string, number>();
  for (const c of candidates) {
    if (!termToIdx.has(c.term)) termToIdx.set(c.term, c.gi);
  }

  return parts.map((part, i) => {
    const gi = termToIdx.get(part);
    if (gi === undefined) {
      return <React.Fragment key={i}>{part}</React.Fragment>;
    }
    const isActive = activeGlossIdx === gi;
    return (
      <button
        key={i}
        type="button"
        onClick={() => onSelectGloss(gi)}
        title="לחץ לשמיעת פירוש בצרפתית"
        style={{
          display: 'inline',
          padding: '0 2px',
          margin: 0,
          border: 'none',
          borderBottom: '2px dotted #0284C7',
          borderRadius: 4,
          background: isActive ? '#E0F2FE' : 'transparent',
          color: 'inherit',
          font: 'inherit',
          lineHeight: 'inherit',
          cursor: 'pointer',
        }}
      >
        {part}
      </button>
    );
  });
}

export const ComprehensionQuestGame: React.FC<ComprehensionQuestGameProps> = ({
  student,
  initialPassageId,
  initialFilter = 'all',
  assignment,
  unlockAll = false,
  onExit,
  onFinishPassage,
}) => {
  const isQuiz = Boolean(assignment?.isQuiz);
  const policy = getScaffoldingPolicy(student, isQuiz);
  const speechPlayback = useSyncExternalStore(
    subscribeSpeechPlayback,
    getSpeechPlaybackState,
    getSpeechPlaybackState
  );

  const [filter, setFilter] = useState<PassageLibraryFilter>(
    initialFilter === 'all' ? 'recommended' : initialFilter
  );
  const [selectedPassageId, setSelectedPassageId] = useState<string | null>(initialPassageId || null);

  // Reader & retry-first task states
  const [peekNikud, setPeekNikud] = useState(policy.showNikudByDefault);
  const [colorReadingMode, setColorReadingMode] = useState(false);
  const [activeGlossIdx, setActiveGlossIdx] = useState<number | null>(null);

  const [qIndex, setQIndex] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrongOptions, setWrongOptions] = useState<number[]>([]);
  const [wrongSentences, setWrongSentences] = useState<string[]>([]);
  const [hadError, setHadError] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const [retryBanner, setRetryBanner] = useState<string | null>(null);
  const [firstTryScore, setFirstTryScore] = useState(0);
  const [mistakes, setMistakes] = useState<
    Omit<ErrorEntry, 'id' | 'timestamp' | 'nextReviewAt' | 'attempts' | 'resolved'>[]
  >([]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [selectedPassageId, qIndex]);

  const activeHolidayPassageId = useMemo(
    () => getActiveHolidayPrep(new Date(), student.completedHolidays)?.passageId,
    [student.completedHolidays]
  );

  const checkPassageUnlocked = (p: ReadingPassage) =>
    isPassageUnlockedForStudent({
      passageId: p.id,
      passageLevel: p.level,
      studentStation: student.currentStation,
      unlockAll,
      assignedPassageId: assignment?.builtInPackId,
      activeHolidayPassageId,
    });

  const activePassage: ReadingPassage | undefined = useMemo(() => {
    const found = PASSAGES_BANK.find((p) => p.id === selectedPassageId);
    if (!found) return undefined;
    const allowed = isPassageUnlockedForStudent({
      passageId: found.id,
      passageLevel: found.level,
      studentStation: student.currentStation,
      unlockAll,
      assignedPassageId: assignment?.builtInPackId,
      activeHolidayPassageId,
    });
    return allowed ? found : undefined;
  }, [
    selectedPassageId,
    student.currentStation,
    unlockAll,
    assignment?.builtInPackId,
    activeHolidayPassageId,
  ]);

  const levelPassages = useMemo(
    () => PASSAGES_BANK.filter((p) => p.level === student.currentStation),
    [student.currentStation]
  );

  const completedInLevel = useMemo(
    () => levelPassages.filter((p) => student.completedPassages.includes(p.id)).length,
    [levelPassages, student.completedPassages]
  );

  const filteredPassages = useMemo(() => {
    let list: ReadingPassage[];
    if (filter === 'recommended') {
      const unlockedList = PASSAGES_BANK.filter((p) =>
        isPassageUnlockedForStudent({
          passageId: p.id,
          passageLevel: p.level,
          studentStation: student.currentStation,
          unlockAll,
          assignedPassageId: assignment?.builtInPackId,
          activeHolidayPassageId,
        })
      );
      list = unlockedList.length > 0 ? unlockedList : levelPassages;
    } else {
      list = PASSAGES_BANK.filter((p) => {
        if (filter === 'all') return true;
        if (filter === 'kodesh_values') {
          return (
            p.category === 'kodesh_values' ||
            p.category === 'israeli_life' ||
            p.category === 'science_general'
          );
        }
        return p.category === filter;
      });
    }

    return [...list].sort((a, b) => {
      const aUnlocked = isPassageUnlockedForStudent({
        passageId: a.id,
        passageLevel: a.level,
        studentStation: student.currentStation,
        unlockAll,
        assignedPassageId: assignment?.builtInPackId,
        activeHolidayPassageId,
      });
      const bUnlocked = isPassageUnlockedForStudent({
        passageId: b.id,
        passageLevel: b.level,
        studentStation: student.currentStation,
        unlockAll,
        assignedPassageId: assignment?.builtInPackId,
        activeHolidayPassageId,
      });
      if (aUnlocked !== bUnlocked) return aUnlocked ? -1 : 1;
      const aDone = student.completedPassages.includes(a.id);
      const bDone = student.completedPassages.includes(b.id);
      if (aDone !== bDone) return aDone ? 1 : -1;
      const aRec = a.level === student.currentStation;
      const bRec = b.level === student.currentStation;
      if (aRec !== bRec) return aRec ? -1 : 1;
      return a.level - b.level;
    });
  }, [
    filter,
    levelPassages,
    student.completedPassages,
    student.currentStation,
    unlockAll,
    assignment?.builtInPackId,
    activeHolidayPassageId,
  ]);

  const questions = useMemo(
    () => (activePassage ? buildLevelAdaptedTasks(activePassage, student.currentStation) : []),
    [activePassage, student.currentStation]
  );

  const resetQuestionState = () => {
    setSolved(false);
    setWrongOptions([]);
    setWrongSentences([]);
    setHadError(false);
    setAttemptCount(0);
    setRetryBanner(null);
  };

  const openPassage = (pId: string) => {
    const target = PASSAGES_BANK.find((p) => p.id === pId);
    if (!target || !checkPassageUnlocked(target)) return;
    stopSpeech();
    setSelectedPassageId(pId);
    setPeekNikud(policy.showNikudByDefault);
    setColorReadingMode(false);
    setActiveGlossIdx(null);
    setQIndex(0);
    resetQuestionState();
    setFirstTryScore(0);
    setMistakes([]);
  };

  if (!activePassage) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <button
            type="button"
            className="btn-soft"
            onClick={() => {
              stopSpeech();
              onExit();
            }}
          >
            <ArrowRight size={17} aria-hidden="true" />
            חזרה למפה
          </button>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            <span className="pill-badge" style={{ background: '#DCFCE7', color: '#166534' }}>
              ✓ הושלמו {completedInLevel} מתוך {levelPassages.length}
            </span>
            <span className="pill-badge" style={{ background: '#E0F2FE', color: '#0369A1' }}>
              📚 {PASSAGES_BANK.length} סיפורים לכל השנה
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {(
            [
              { id: 'recommended', label: '⭐ פתוח לי עכשיו' },
              { id: 'holiday', label: '🕯️ חגים' },
              { id: 'kodesh_values', label: '📖 ערכים, יציאת מצרים ויומיום' },
              { id: 'all', label: `🌟 הכל (${PASSAGES_BANK.length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              className={filter === f.id ? 'btn-primary' : 'btn-soft'}
              onClick={() => setFilter(f.id)}
              style={{ fontSize: '0.88rem', padding: '0.45rem 0.9rem' }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))',
            gap: '0.85rem',
          }}
        >
          {filteredPassages.map((p) => {
            const isDone = student.completedPassages.includes(p.id);
            const recommended = p.level === student.currentStation;
            const unlocked = checkPassageUnlocked(p);
            return (
              <div
                key={p.id}
                className="game-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.7rem',
                  opacity: unlocked ? 1 : 0.68,
                  background: unlocked ? undefined : '#F8FAFC',
                  borderColor: unlocked
                    ? recommended
                      ? '#10B981'
                      : undefined
                    : '#CBD5E1',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '0.4rem',
                      flexWrap: 'wrap',
                      marginBottom: '0.4rem',
                    }}
                  >
                    {unlocked ? (
                      isDone ? (
                        <span
                          className="pill-badge"
                          style={{
                            background: '#FEF3C7',
                            color: '#92400E',
                            fontSize: '0.75rem',
                          }}
                        >
                          הושלם ✓ — לחזרה
                        </span>
                      ) : (
                        <span
                          className="pill-badge"
                          style={{
                            background: '#DCFCE7',
                            color: '#166534',
                            fontSize: '0.76rem',
                            fontWeight: 800,
                          }}
                        >
                          חדש! ✨ {recommended ? '• מומלץ לרמה שלך' : ''}
                        </span>
                      )
                    ) : (
                      <span
                        className="pill-badge"
                        style={{
                          background: '#E2E8F0',
                          color: '#475569',
                          fontSize: '0.75rem',
                        }}
                      >
                        <Lock size={12} aria-hidden="true" />
                        ייפתח בתחנה {p.level}
                      </span>
                    )}
                  </div>
                  <h3
                    className="nikud-text"
                    style={{
                      fontSize: '1.18rem',
                      color: unlocked ? 'var(--teal-dark)' : '#64748B',
                    }}
                  >
                    {policy.showNikudByDefault ? p.titleNikud : p.titlePlain}
                  </h3>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.87rem', color: 'var(--text-muted)' }}>
                    {p.subtitleHe}
                  </p>
                </div>
                {unlocked ? (
                  <button
                    type="button"
                    className={isDone ? 'btn-soft' : 'btn-primary'}
                    onClick={() => openPassage(p.id)}
                  >
                    <BookOpen size={17} aria-hidden="true" />
                    {isDone ? 'קְרָא שׁוּב לְחֲזָרָה (+10 🪙)' : 'קְרָא וּפְתֹר מְשִׂימוֹת (+40 🪙)'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-soft"
                    disabled
                    aria-disabled="true"
                    style={{ opacity: 0.85, cursor: 'not-allowed', color: '#64748B' }}
                  >
                    <Lock size={16} aria-hidden="true" />
                    ייפתח בתחנה {p.level}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const currentQ = questions[qIndex] || questions[0];
  const displayParagraphs = peekNikud
    ? activePassage.paragraphsNikud
    : activePassage.paragraphsPlain;
  const paragraphSentenceLists = displayParagraphs.map((para) => splitSentences(para));
  const useColoredSentences = currentQ?.type === 'proof' || colorReadingMode;

  const handleToggleGlossaryFrench = (gi: number) => {
    const gloss = activePassage.glossary[gi];
    if (!gloss) return;
    setActiveGlossIdx(gi);
    if (isQuiz) return;
    const frKey = `${activePassage.id}_g${gi}`;
    const isThisPlaying =
      speechPlayback.isPlaying &&
      speechPlayback.lang === 'fr' &&
      speechPlayback.activeKey === frKey;
    if (isThisPlaying) {
      stopSpeech();
    } else {
      void playFrenchAudio(frKey, student.audioPrefs, gloss.fr);
    }
  };

  const handleAnswerOption = (optIdx: number) => {
    if (!currentQ || solved || wrongOptions.includes(optIdx)) return;
    const isRight = optIdx === currentQ.correctIndex;

    if (isRight) {
      setSolved(true);
      setRetryBanner(null);
      if (!hadError) {
        setFirstTryScore((c) => c + 1);
      }
      return;
    }

    const nextAttempt = attemptCount + 1;
    setWrongOptions((prev) => [...prev, optIdx]);
    setAttemptCount(nextAttempt);
    setRetryBanner(getEncouragingRetryMessage(nextAttempt, student.gender, 'choice'));

    if (!hadError) {
      setHadError(true);
      setMistakes((prev) => [
        ...prev,
        {
          category: currentQ.type === 'vocab_context' ? 'vocab' : 'comprehension',
          itemId: `${activePassage.id}-${currentQ.id}`,
          promptNikud: currentQ.promptNikud,
          expectedNikud: currentQ.optionsNikud?.[currentQ.correctIndex ?? 0] || '',
          givenAnswer: currentQ.optionsNikud?.[optIdx] || '',
          meaningHe: currentQ.explanationHe,
        },
      ]);
    }
  };

  const handleSentenceProofClick = (pIdx: number, sIdx: number) => {
    if (!currentQ || currentQ.type !== 'proof' || solved) return;
    const key = `${pIdx}-${sIdx}`;
    if (wrongSentences.includes(key)) return;

    const isRight = pIdx === currentQ.proofParagraphIndex && sIdx === currentQ.proofSentenceIndex;
    if (isRight) {
      setSolved(true);
      setRetryBanner(null);
      if (!hadError) {
        setFirstTryScore((c) => c + 1);
      }
      return;
    }

    const nextAttempt = attemptCount + 1;
    setWrongSentences((prev) => [...prev, key]);
    setAttemptCount(nextAttempt);
    setRetryBanner(getEncouragingRetryMessage(nextAttempt, student.gender, 'highlight'));

    if (!hadError) {
      setHadError(true);
      setMistakes((prev) => [
        ...prev,
        {
          category: 'comprehension',
          itemId: `${activePassage.id}-${currentQ.id}`,
          promptNikud: currentQ.promptNikud,
          expectedNikud: 'משפט ההוכחה מהטקסט',
          givenAnswer: `פסקה ${pIdx + 1}, משפט ${sIdx + 1}`,
          meaningHe: currentQ.explanationHe,
        },
      ]);
    }
  };

  const handleNextQuestion = () => {
    stopSpeech();
    if (qIndex + 1 < questions.length) {
      setQIndex(qIndex + 1);
      resetQuestionState();
    } else {
      const acc = questions.length > 0 ? Math.round((firstTryScore / questions.length) * 100) : 100;
      onFinishPassage({
        passageId: activePassage.id,
        holidayKey: activePassage.holidayKey,
        accuracyPercent: acc,
        itemLevel: activePassage.level,
        mistakes,
      });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <button
          type="button"
          className="btn-soft"
          onClick={() => {
            stopSpeech();
            if (initialPassageId) onExit();
            else setSelectedPassageId(null);
          }}
        >
          <ArrowRight size={17} aria-hidden="true" />
          {initialPassageId ? 'חזרה למפה' : 'חזרה לספרייה'}
        </button>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {policy.allowNikudPeek && !isQuiz && (
            <button type="button" className="btn-soft" onClick={() => setPeekNikud((v) => !v)}>
              <Eye size={16} aria-hidden="true" />
              {peekNikud ? 'בלי ניקוד' : 'עם ניקוד'}
            </button>
          )}
          <button
            type="button"
            className={useColoredSentences ? 'btn-primary' : 'btn-soft'}
            disabled={currentQ?.type === 'proof'}
            onClick={() => setColorReadingMode((v) => !v)}
            title="הפרד משפטים בצבעים לקריאה בהירה"
          >
            <Palette size={16} aria-hidden="true" />
            צביעת משפטים
          </button>
        </div>
      </div>

      {/* Tablet/Desktop Split Pane */}
      <div className="comprehension-split">
        <article id="comprehension-story-article" className="game-card" style={{ padding: '1.3rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '0.6rem',
              flexWrap: 'wrap',
              marginBottom: '0.5rem',
            }}
          >
            <div>
              <h1 className="nikud-text" style={{ fontSize: '1.52rem', color: 'var(--teal-dark)', marginBottom: '0.2rem' }}>
                {peekNikud ? activePassage.titleNikud : activePassage.titlePlain}
              </h1>
              {activePassage.sourceNote && (
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#92400E', fontWeight: 600 }}>
                  📚 {activePassage.sourceNote}
                </p>
              )}
            </div>

            <FrenchSupportPill
              student={student}
              frKey={`${activePassage.id}_full`}
              writtenFr={activePassage.translationFr}
              isQuiz={isQuiz}
              label="תרגום הסיפור לצרפתית"
              compact
            />
          </div>

          {currentQ?.type === 'proof' && !solved && (
            <div
              style={{
                background: '#FEF3C7',
                border: '1.5px solid #F59E0B',
                borderRadius: 12,
                padding: '0.55rem 0.85rem',
                marginBottom: '0.85rem',
                fontWeight: 700,
                color: '#92400E',
                fontSize: '0.92rem',
              }}
            >
              👆 משימת הוכחה בטקסט: לחץ על המשפט הצבוע שמוכיח את התשובה!
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
            {paragraphSentenceLists.map((sents, pIdx) => {
              const sentOffset = paragraphSentenceLists
                .slice(0, pIdx)
                .reduce((acc, arr) => acc + arr.length, 0);

              return (
                <p
                  key={pIdx}
                  className={peekNikud ? 'nikud-text' : 'plain-text'}
                  style={{
                    margin: 0,
                    fontSize: peekNikud ? '1.24rem' : '1.12rem',
                    lineHeight: useColoredSentences ? 2.15 : 1.9,
                    color: 'var(--text-ink)',
                  }}
                >
                  {sents.map((sent, sIdx) => {
                    const globalIdx = sentOffset + sIdx;
                    const token = SENTENCE_PALETTE[globalIdx % SENTENCE_PALETTE.length];
                    const key = `${pIdx}-${sIdx}`;
                    const isWrongSentence =
                      currentQ?.type === 'proof' && wrongSentences.includes(key);
                    const isSolvedProofTarget =
                      currentQ?.type === 'proof' &&
                      solved &&
                      currentQ.proofParagraphIndex === pIdx &&
                      currentQ.proofSentenceIndex === sIdx;

                    let bg = 'transparent';
                    let borderColor = 'transparent';
                    if (isSolvedProofTarget) {
                      bg = '#BBF7D0';
                      borderColor = '#15803D';
                    } else if (isWrongSentence) {
                      bg = '#FEE2E2';
                      borderColor = '#FCA5A5';
                    } else if (useColoredSentences) {
                      bg = token.bg;
                      borderColor = token.border;
                    }

                    const commonStyle: React.CSSProperties = {
                      background: bg,
                      border: useColoredSentences || isSolvedProofTarget || isWrongSentence
                        ? `1.5px solid ${borderColor}`
                        : '1.5px solid transparent',
                      borderRadius: 10,
                      padding: useColoredSentences ? '2px 7px' : '1px 3px',
                      marginInlineEnd: 6,
                      display: useColoredSentences ? 'inline-block' : 'inline',
                      marginBottom: useColoredSentences ? 6 : 0,
                      transition: 'background-color 0.2s ease, border-color 0.2s ease',
                      color: '#0F172A',
                      opacity: isWrongSentence && !isSolvedProofTarget ? 0.72 : 1,
                    };

                    if (currentQ?.type === 'proof') {
                      return (
                        <button
                          key={sIdx}
                          type="button"
                          disabled={solved || isWrongSentence}
                          onClick={() => handleSentenceProofClick(pIdx, sIdx)}
                          style={{
                            ...commonStyle,
                            cursor: solved || isWrongSentence ? 'default' : 'pointer',
                            textAlign: 'right',
                            font: 'inherit',
                            lineHeight: 1.7,
                          }}
                        >
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: 21,
                              height: 21,
                              borderRadius: '50%',
                              fontSize: '0.76rem',
                              fontWeight: 800,
                              marginInlineEnd: 5,
                              background: isSolvedProofTarget
                                ? '#15803D'
                                : isWrongSentence
                                  ? '#DC2626'
                                  : token.badgeBg,
                              color: '#FFFFFF',
                            }}
                          >
                            {isSolvedProofTarget ? '✓' : globalIdx + 1}
                          </span>
                          {sent}
                        </button>
                      );
                    }

                    return (
                      <span key={sIdx} style={commonStyle}>
                        {useColoredSentences && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              marginInlineEnd: 5,
                              background: token.badgeBg,
                              color: token.badgeColor,
                            }}
                          >
                            {globalIdx + 1}
                          </span>
                        )}
                        {!isQuiz
                          ? renderSentenceWithGlossary(
                              sent,
                              activePassage.glossary,
                              activeGlossIdx,
                              handleToggleGlossaryFrench
                            )
                          : sent}{' '}
                      </span>
                    );
                  })}
                </p>
              );
            })}
          </div>

          {/* Always-visible Story Glossary with French TTS per difficult word */}
          {activePassage.glossary.length > 0 && (
            <section
              aria-label="מילון מילים קשות בקטע"
              style={{
                marginTop: '1.25rem',
                padding: '0.9rem 1rem',
                borderRadius: 16,
                background: '#F8FAFC',
                border: '1.5px solid #BAE6FD',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.4rem',
                  marginBottom: '0.65rem',
                }}
              >
                <h2
                  style={{
                    margin: 0,
                    fontWeight: 800,
                    fontSize: '0.96rem',
                    color: 'var(--teal-dark)',
                  }}
                >
                  📖 מילון מילים קשות בקטע ({activePassage.glossary.length})
                </h2>
                {!isQuiz && (
                  <span style={{ fontSize: '0.78rem', color: '#0369A1', fontWeight: 600 }}>
                    לחץ על 🔊 FR לשמיעת הפירוש בצרפתית
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {activePassage.glossary.map((gloss, gi) => {
                  const frKey = `${activePassage.id}_g${gi}`;
                  const isPlayingThis =
                    speechPlayback.isPlaying &&
                    speechPlayback.lang === 'fr' &&
                    speechPlayback.activeKey === frKey;
                  const isHighlighted = activeGlossIdx === gi || isPlayingThis;
                  return (
                    <div
                      key={`${gloss.word}-${gi}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                        padding: '0.55rem 0.75rem',
                        borderRadius: 12,
                        background: isHighlighted ? '#E0F2FE' : '#FFFFFF',
                        border: isHighlighted
                          ? '1.5px solid #0284C7'
                          : '1.5px solid var(--border-subtle)',
                        transition: 'background-color 0.2s ease, border-color 0.2s ease',
                      }}
                    >
                      <div style={{ flex: '1 1 200px', fontSize: '0.94rem', lineHeight: 1.45 }}>
                        <strong className="nikud-text" style={{ color: 'var(--teal-dark)', fontSize: '1.02rem' }}>
                          {peekNikud ? gloss.nikud : stripNikud(gloss.word)}
                        </strong>
                        <span style={{ color: '#334155' }}> — {gloss.he}</span>
                        {gloss.root && (
                          <span style={{ color: 'var(--text-soft)', marginRight: 8, fontSize: '0.84rem' }}>
                            (שורש: {gloss.root})
                          </span>
                        )}
                        {!isQuiz && student.frenchLiteracy === 'reads_french' && gloss.fr && (
                          <div dir="ltr" style={{ fontSize: '0.86rem', color: '#0369A1', fontWeight: 600, marginTop: '0.15rem' }}>
                            🇫🇷 {gloss.fr}
                          </div>
                        )}
                      </div>

                      {!isQuiz && gloss.fr && (
                        <button
                          type="button"
                          onClick={() => handleToggleGlossaryFrench(gi)}
                          aria-label={
                            isPlayingThis
                              ? `עצור השמעה בצרפתית למילה ${stripNikud(gloss.word)}`
                              : `השמע פירוש בצרפתית למילה ${stripNikud(gloss.word)}`
                          }
                          style={{
                            minBlockSize: 34,
                            padding: '0.3rem 0.7rem',
                            borderRadius: 10,
                            border: isPlayingThis ? '1.5px solid #DC2626' : '1.5px solid #0284C7',
                            background: isPlayingThis ? '#FEE2E2' : '#F0F9FF',
                            color: isPlayingThis ? '#991B1B' : '#0369A1',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                            flexShrink: 0,
                          }}
                        >
                          {isPlayingThis ? (
                            <>
                              <Square size={13} aria-hidden="true" />
                              <span>עצור ⏹</span>
                            </>
                          ) : (
                            <>
                              <Volume2 size={14} aria-hidden="true" />
                              <span>🔊 FR</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </article>

        {/* Right/Left Interactive Missions Panel */}
        {currentQ && (
          <section className="game-card" style={{ background: '#F0FDFA', borderColor: '#99F6E4' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.4rem',
                marginBottom: '0.75rem',
              }}
            >
              <span className="pill-badge" style={{ background: '#FFFFFF', color: 'var(--teal-dark)' }}>
                🔐 משימה {qIndex + 1} מתוך {questions.length}
              </span>
              {isQuiz && (
                <span className="pill-badge" style={{ background: '#FEE2E2', color: '#991B1B' }}>
                  מצב בוחן
                </span>
              )}
            </div>

            <h2
              className={peekNikud ? 'nikud-text' : 'plain-text'}
              style={{ fontSize: '1.2rem', color: 'var(--text-ink)', marginBottom: '0.65rem' }}
            >
              {peekNikud ? currentQ.promptNikud : currentQ.promptPlain}
            </h2>

            <div style={{ marginBottom: '0.85rem' }}>
              <FrenchSupportPill
                student={student}
                frKey={currentQ.frKey || `${activePassage.id}_${currentQ.id}`}
                writtenFr={currentQ.promptFr}
                isQuiz={isQuiz}
                label="תרגום השאלה לצרפתית"
                compact
              />
            </div>

            {currentQ.type === 'proof' ? (
              <div
                style={{
                  padding: '0.9rem',
                  borderRadius: 14,
                  background: solved ? '#DCFCE7' : '#FFFFFF',
                  border: `1.5px solid ${solved ? '#16A34A' : '#CBD5E1'}`,
                }}
              >
                {!solved ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', alignItems: 'flex-start' }}>
                    <p style={{ margin: 0, color: 'var(--teal-ink)', fontWeight: 700 }}>
                      לחץ ישירות על אחד המשפטים הצבועים בתוך הסיפור!
                    </p>
                    <button
                      type="button"
                      className="btn-soft mobile-only-inline"
                      style={{ fontSize: '0.86rem', padding: '0.35rem 0.75rem' }}
                      onClick={() => {
                        document.getElementById('comprehension-story-article')?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      }}
                    >
                      👆 עבור אל הסיפור
                    </button>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontWeight: 800, color: '#166534' }}>
                    {getSuccessMessage(student.gender, !hadError)}
                  </p>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {(peekNikud ? currentQ.optionsNikud : currentQ.optionsPlain)?.map((opt, idx) => {
                  const isRight = idx === currentQ.correctIndex;
                  const isWrongPicked = wrongOptions.includes(idx);

                  let border = 'var(--border-subtle)';
                  let bg = '#FFFFFF';
                  if (solved && isRight) {
                    border = '#16A34A';
                    bg = '#DCFCE7';
                  } else if (isWrongPicked) {
                    border = '#EF4444';
                    bg = '#FEE2E2';
                  }

                  return (
                    <button
                      key={`${currentQ.id}-${idx}`}
                      type="button"
                      disabled={solved || isWrongPicked}
                      onClick={() => handleAnswerOption(idx)}
                      className={peekNikud ? 'nikud-text' : 'plain-text'}
                      style={{
                        padding: '0.8rem 1rem',
                        borderRadius: 14,
                        border: `2px solid ${border}`,
                        background: bg,
                        color: '#1E293B',
                        opacity: isWrongPicked && !solved ? 0.68 : 1,
                        textAlign: 'right',
                        fontWeight: 600,
                        fontSize: '1.05rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>{opt}</span>
                      {solved && isRight && <CheckCircle2 size={20} color="#16A34A" />}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Warm Retry Banner on Error — never spoils answer */}
            {retryBanner && !solved && (
              <div
                className="anim-pop"
                style={{
                  marginTop: '0.9rem',
                  padding: '0.85rem',
                  background: '#FFFBEB',
                  border: '2px solid #FDE68A',
                  borderRadius: 16,
                }}
              >
                <HoopoeMascot mood="encouraging" size={50} message={retryBanner} />
              </div>
            )}

            {/* Success & Explanation Panel — revealed ONLY after finding right answer */}
            {solved && (
              <div
                className="anim-pop"
                style={{
                  marginTop: '1rem',
                  padding: '0.95rem',
                  background: '#FFFFFF',
                  border: '2px solid #86EFAC',
                  borderRadius: 16,
                }}
              >
                <div style={{ fontWeight: 800, color: '#166534', marginBottom: '0.5rem' }}>
                  {getSuccessMessage(student.gender, !hadError)}
                </div>
                <HoopoeMascot mood="happy" size={52} message={currentQ.explanationHe} />
                <button
                  type="button"
                  className="btn-gold"
                  onClick={handleNextQuestion}
                  style={{ width: '100%', marginTop: '0.8rem' }}
                >
                  <Sparkles size={17} aria-hidden="true" />
                  {qIndex + 1 < questions.length
                    ? 'לַמְּשִׂימָה הַבָּאָה ←'
                    : 'סִיַּמְתָּ! קַבֵּל מַטְבְּעוֹת עַל הַמַּאֲמָץ 🪙'}
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
