import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Palette,
  Pause,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { ErrorEntry, HolidayKey, StudentProfile, TeacherAssignment } from '../../types/models';
import { PASSAGES_BANK, type ReadingPassage } from '../../data/passagesBank';
import { getScaffoldingPolicy } from '../../services/adaptiveEngine';
import { playItemAudio, playPassageAudio, stopSpeech } from '../../services/speechEngine';
import { InlineSpeedPicker } from '../InlineSpeedPicker';
import { getActiveHolidayPrep } from '../../services/hebrewCalendar';
import { splitSentences } from '../../utils/hebrewText';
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

export const ComprehensionQuestGame: React.FC<ComprehensionQuestGameProps> = ({
  student,
  initialPassageId,
  initialFilter = 'all',
  assignment,
  onExit,
  onFinishPassage,
}) => {
  const isQuiz = Boolean(assignment?.isQuiz);
  const policy = getScaffoldingPolicy(student, isQuiz);

  const [filter, setFilter] = useState<PassageLibraryFilter>(
    initialFilter === 'all' ? 'recommended' : initialFilter
  );
  const [selectedPassageId, setSelectedPassageId] = useState<string | null>(initialPassageId || null);

  // Reader & retry-first task states
  const [peekNikud, setPeekNikud] = useState(policy.showNikudByDefault);
  const [colorReadingMode, setColorReadingMode] = useState(false);
  const [activeGlossIdx, setActiveGlossIdx] = useState<number | null>(null);
  const [isNarrating, setIsNarrating] = useState(false);
  const [spokenPos, setSpokenPos] = useState<{ pIdx: number; sIdx: number } | null>(null);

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

  const activePassage: ReadingPassage | undefined = useMemo(
    () => PASSAGES_BANK.find((p) => p.id === selectedPassageId),
    [selectedPassageId]
  );

  const levelPassages = useMemo(
    () => PASSAGES_BANK.filter((p) => p.level === student.currentStation),
    [student.currentStation]
  );

  const completedInLevel = useMemo(
    () => levelPassages.filter((p) => student.completedPassages.includes(p.id)).length,
    [levelPassages, student.completedPassages]
  );

  const activeHolidayPassageId = useMemo(
    () => getActiveHolidayPrep(new Date(), student.completedHolidays)?.passageId,
    [student.completedHolidays]
  );

  const filteredPassages = useMemo(() => {
    if (filter === 'recommended') {
      const base =
        levelPassages.length > 0
          ? levelPassages
          : PASSAGES_BANK.filter((p) => Math.abs(p.level - student.currentStation) <= 1);
      // A currently-active holiday is always reachable, regardless of the student's level.
      const holidayPassage = PASSAGES_BANK.find((p) => p.id === activeHolidayPassageId);
      return holidayPassage && !base.some((p) => p.id === holidayPassage.id)
        ? [holidayPassage, ...base]
        : base;
    }
    return PASSAGES_BANK.filter((p) => {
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
  }, [filter, levelPassages, student.currentStation, activeHolidayPassageId]);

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
    stopSpeech();
    setSelectedPassageId(pId);
    setPeekNikud(policy.showNikudByDefault);
    setColorReadingMode(false);
    setActiveGlossIdx(null);
    setIsNarrating(false);
    setSpokenPos(null);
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
              { id: 'recommended', label: '⭐ מומלץ לי' },
              { id: 'holiday', label: '🕯️ חגים' },
              { id: 'winter_nature', label: '🌧️ טבע וחורף' },
              { id: 'kodesh_values', label: '📜 חומש ומידות' },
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
            return (
              <div
                key={p.id}
                className="game-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.7rem',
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
                    <span
                      className="pill-badge"
                      style={{
                        background: recommended ? '#DCFCE7' : '#F1F5F9',
                        color: recommended ? '#166534' : '#475569',
                        fontSize: '0.75rem',
                      }}
                    >
                      {recommended ? '⭐ מומלץ בשבילך' : '📖 סיפור לקריאה'}
                    </span>
                    {isDone && (
                      <span
                        className="pill-badge"
                        style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.75rem' }}
                      >
                        ✓ נקרא
                      </span>
                    )}
                  </div>
                  <h3 className="nikud-text" style={{ fontSize: '1.18rem', color: 'var(--teal-dark)' }}>
                    {policy.showNikudByDefault ? p.titleNikud : p.titlePlain}
                  </h3>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.87rem', color: 'var(--text-muted)' }}>
                    {p.subtitleHe}
                  </p>
                </div>
                <button type="button" className="btn-primary" onClick={() => openPassage(p.id)}>
                  <BookOpen size={17} aria-hidden="true" />
                  קְרָא וּפְתֹר מְשִׂימוֹת
                </button>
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

  const toggleNarration = () => {
    if (isNarrating) {
      stopSpeech();
      setIsNarrating(false);
      setSpokenPos(null);
    } else {
      setIsNarrating(true);
      void playPassageAudio(
        activePassage.id,
        student.audioPrefs,
        (pos) => {
          setSpokenPos(pos);
          if (!pos) setIsNarrating(false);
        },
        activePassage.paragraphsNikud
      );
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
    if (qIndex + 1 < questions.length) {
      setQIndex(qIndex + 1);
      resetQuestionState();
    } else {
      stopSpeech();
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
          <button type="button" className="btn-gold" onClick={toggleNarration}>
            {isNarrating ? <Pause size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
            {isNarrating ? 'עֲצֹר הַקְרָאָה' : 'הַקְרֵא סִפּוּר'}
          </button>
          <InlineSpeedPicker prefs={student.audioPrefs} />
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
                    const isSpoken = spokenPos?.pIdx === pIdx && spokenPos?.sIdx === sIdx;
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
                    } else if (isSpoken) {
                      bg = '#FEF08A';
                      borderColor = '#EAB308';
                    } else if (useColoredSentences) {
                      bg = token.bg;
                      borderColor = token.border;
                    }

                    const commonStyle: React.CSSProperties = {
                      background: bg,
                      border: useColoredSentences || isSolvedProofTarget || isWrongSentence || isSpoken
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
                        {sent}{' '}
                      </span>
                    );
                  })}
                </p>
              );
            })}
          </div>

          {/* Collapsible Word Glossary (reduces visual clutter) */}
          <details
            style={{
              marginTop: '1.2rem',
              paddingTop: '0.85rem',
              borderTop: '1.5px dashed var(--border-subtle)',
            }}
          >
            <summary
              style={{
                cursor: 'pointer',
                fontWeight: 800,
                fontSize: '0.94rem',
                color: 'var(--teal-dark)',
                paddingBlock: '0.25rem',
              }}
            >
              📖 מילון מילים חשובות מהקטע ({activePassage.glossary.length}) — הקש לפתיחה
            </summary>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.65rem' }}>
              {activePassage.glossary.map((gloss, gi) => (
                <button
                  key={gloss.word}
                  type="button"
                  onClick={() => {
                    setActiveGlossIdx(gi);
                    void playItemAudio(`${activePassage.id}_g${gi}`, student.audioPrefs, gloss.nikud);
                  }}
                  className="nikud-text"
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: 10,
                    border:
                      activeGlossIdx === gi
                        ? '2px solid var(--teal-primary)'
                        : '1.5px solid var(--border-subtle)',
                    background: activeGlossIdx === gi ? 'var(--teal-soft)' : '#FFFBEB',
                    fontWeight: 700,
                    fontSize: '1rem',
                  }}
                >
                  🔊 {peekNikud ? gloss.nikud : gloss.word}
                </button>
              ))}
            </div>
            {activeGlossIdx !== null && activePassage.glossary[activeGlossIdx] && (
              <div
                className="anim-pop"
                style={{
                  marginTop: '0.6rem',
                  background: '#F8FAFC',
                  borderRadius: 12,
                  padding: '0.7rem 0.9rem',
                  fontSize: '0.94rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                }}
              >
                <div>
                  <strong>{activePassage.glossary[activeGlossIdx].nikud}:</strong>{' '}
                  {activePassage.glossary[activeGlossIdx].he}
                  {activePassage.glossary[activeGlossIdx].root && (
                    <span style={{ color: 'var(--text-soft)', marginRight: 8 }}>
                      • שורש: {activePassage.glossary[activeGlossIdx].root}
                    </span>
                  )}
                </div>
                <div>
                  <FrenchSupportPill
                    key={`gl-${activePassage.id}-${activeGlossIdx}`}
                    student={student}
                    frKey={`${activePassage.id}_g${activeGlossIdx}`}
                    writtenFr={activePassage.glossary[activeGlossIdx].fr}
                    isQuiz={isQuiz}
                    label="פירוש בצרפתית"
                    compact
                  />
                </div>
              </div>
            )}
          </details>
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
