import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Pause,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { ErrorEntry, HolidayKey, StudentProfile, TeacherAssignment } from '../../types/models';
import { PASSAGES_BANK, type ReadingPassage } from '../../data/passagesBank';
import { getScaffoldingPolicy } from '../../services/adaptiveEngine';
import { playItemAudio, playPassageAudio, stopSpeech } from '../../services/speechEngine';
import { splitSentences } from '../../utils/hebrewText';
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

  const [filter, setFilter] = useState<'all' | 'winter_nature' | 'holiday' | 'israeli_life'>(
    initialFilter === 'all' ? 'all' : initialFilter
  );
  const [selectedPassageId, setSelectedPassageId] = useState<string | null>(initialPassageId || null);

  // Reader state
  const [peekNikud, setPeekNikud] = useState(policy.showNikudByDefault);
  const [activeGlossIdx, setActiveGlossIdx] = useState<number | null>(null);
  const [isNarrating, setIsNarrating] = useState(false);
  const [spokenPos, setSpokenPos] = useState<{ pIdx: number; sIdx: number } | null>(null);

  const [qIndex, setQIndex] = useState(0);
  const [qFeedback, setQFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState<
    Omit<ErrorEntry, 'id' | 'timestamp' | 'nextReviewAt' | 'attempts' | 'resolved'>[]
  >([]);

  const activePassage: ReadingPassage | undefined = useMemo(
    () => PASSAGES_BANK.find((p) => p.id === selectedPassageId),
    [selectedPassageId]
  );

  const filteredPassages = useMemo(() => {
    return PASSAGES_BANK.filter((p) => {
      if (filter === 'all') return true;
      if (filter === 'israeli_life') {
        return p.category === 'israeli_life' || p.category === 'kodesh_values' || p.category === 'science_general';
      }
      return p.category === filter;
    });
  }, [filter]);

  const openPassage = (pId: string) => {
    stopSpeech();
    setSelectedPassageId(pId);
    setPeekNikud(policy.showNikudByDefault);
    setActiveGlossIdx(null);
    setIsNarrating(false);
    setSpokenPos(null);
    setQIndex(0);
    setQFeedback('idle');
    setCorrectCount(0);
    setMistakes([]);
  };

  if (!activePassage) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button type="button" className="btn-soft" onClick={() => { stopSpeech(); onExit(); }}>
            <ArrowRight size={17} aria-hidden="true" />
            חזרה למפה
          </button>
          <div className="pill-badge" style={{ background: '#E0F2FE', color: '#0369A1' }}>
            📚 ספריית 17 סיפורי המסע (מותאם לרמה {student.currentStation})
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {(
            [
              { id: 'all', label: '🌟 הכל (17 קטעים)' },
              { id: 'winter_nature', label: '🌧️ חורף וציפורים נודדות' },
              { id: 'holiday', label: '🕯️ מועדי ישראל (פניני הלכה)' },
              { id: 'israeli_life', label: '🇮🇱 חיי יומיום, מידות ושורשים' },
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

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))', gap: '0.85rem' }}>
          {filteredPassages.map((p) => {
            const isDone = student.completedPassages.includes(p.id);
            const recommended = Math.abs(p.level - student.currentStation) <= 1;
            return (
              <div key={p.id} className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.7rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                    <span className="pill-badge" style={{ background: recommended ? '#DCFCE7' : '#F1F5F9', color: recommended ? '#166534' : '#475569', fontSize: '0.75rem' }}>
                      {recommended ? '⭐ מומלץ לרמה שלך' : `רמה ${p.level}`}
                    </span>
                    {isDone && (
                      <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.75rem' }}>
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
                  קְרָא וּפְתֹר אֶת הַשְּׁעָרִים
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const questions = activePassage.questions;
  const currentQ = questions[qIndex];
  const displayParagraphs = peekNikud ? activePassage.paragraphsNikud : activePassage.paragraphsPlain;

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
    if (qFeedback !== 'idle') return;
    const isRight = optIdx === currentQ.correctIndex;
    setQFeedback(isRight ? 'correct' : 'wrong');
    if (isRight) {
      setCorrectCount((c) => c + 1);
    } else {
      setMistakes((prev) => [
        ...prev,
        {
          category: 'comprehension',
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
    if (currentQ.type !== 'proof' || qFeedback !== 'idle') return;
    const isRight = pIdx === currentQ.proofParagraphIndex && sIdx === currentQ.proofSentenceIndex;
    setQFeedback(isRight ? 'correct' : 'wrong');
    if (isRight) {
      setCorrectCount((c) => c + 1);
    } else {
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
      setQFeedback('idle');
    } else {
      stopSpeech();
      const acc = Math.round((correctCount / questions.length) * 100);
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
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

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {policy.allowNikudPeek && !isQuiz && (
            <button type="button" className="btn-soft" onClick={() => setPeekNikud((v) => !v)}>
              <Eye size={16} aria-hidden="true" />
              {peekNikud ? 'הסתר ניקוד' : 'הצץ בניקוד'}
            </button>
          )}
          <button type="button" className="btn-gold" onClick={toggleNarration}>
            {isNarrating ? <Pause size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
            {isNarrating ? 'עֲצֹר הַקְרָאָה' : 'הַקְרֵא אֶת הַסִּפּוּר'}
          </button>
        </div>
      </div>

      {/* Tablet/Desktop Split Pane: Passage Right, Interactive Gate Left */}
      <div className="comprehension-split">
        <article className="game-card" style={{ padding: '1.35rem' }}>
          <h1 className="nikud-text" style={{ fontSize: '1.55rem', color: 'var(--teal-dark)', marginBottom: '0.3rem' }}>
            {peekNikud ? activePassage.titleNikud : activePassage.titlePlain}
          </h1>
          {activePassage.sourceNote && (
            <p style={{ margin: '0 0 0.85rem', fontSize: '0.84rem', color: '#92400E', fontWeight: 600 }}>
              📚 {activePassage.sourceNote}
            </p>
          )}

          {currentQ.type === 'proof' && qFeedback === 'idle' && (
            <div style={{ background: '#FEF3C7', border: '1.5px solid #F59E0B', borderRadius: 12, padding: '0.55rem 0.85rem', marginBottom: '0.85rem', fontWeight: 700, color: '#92400E', fontSize: '0.92rem' }}>
              👆 משימת בלש: לחץ על המשפט בתוך הסיפור שמוכיח את התשובה!
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
            {displayParagraphs.map((para, pIdx) => {
              const sents = splitSentences(para);
              return (
                <p
                  key={pIdx}
                  className={peekNikud ? 'nikud-text' : 'plain-text'}
                  style={{ margin: 0, fontSize: peekNikud ? '1.25rem' : '1.12rem', color: 'var(--text-ink)' }}
                >
                  {sents.map((sent, sIdx) => {
                    const isSpoken = spokenPos?.pIdx === pIdx && spokenPos?.sIdx === sIdx;
                    const isProofTarget =
                      currentQ.type === 'proof' &&
                      qFeedback !== 'idle' &&
                      currentQ.proofParagraphIndex === pIdx &&
                      currentQ.proofSentenceIndex === sIdx;
                    const isClickableProof = currentQ.type === 'proof' && qFeedback === 'idle';
                    return (
                      <span
                        key={sIdx}
                        onClick={() => handleSentenceProofClick(pIdx, sIdx)}
                        style={{
                          cursor: isClickableProof ? 'pointer' : 'default',
                          background: isProofTarget
                            ? '#BBF7D0'
                            : isSpoken
                              ? '#FEF08A'
                              : isClickableProof
                                ? 'rgba(15, 118, 110, 0.05)'
                                : 'transparent',
                          borderRadius: 6,
                          paddingInline: 3,
                          transition: 'background-color 0.2s ease',
                        }}
                      >
                        {sent}{' '}
                      </span>
                    );
                  })}
                </p>
              );
            })}
          </div>

          {/* Interactive Word Glossary */}
          <div style={{ marginTop: '1.2rem', paddingTop: '1rem', borderTop: '1.5px dashed var(--border-subtle)' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--teal-ink)', marginBottom: '0.5rem' }}>
              💡 מילון הסיפור (הקש על מילה להשמעה ופירוש):
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {activePassage.glossary.map((g, gi) => (
                <button
                  key={g.word}
                  type="button"
                  onClick={() => {
                    setActiveGlossIdx(gi);
                    void playItemAudio(`${activePassage.id}_g${gi}`, student.audioPrefs, g.nikud);
                  }}
                  className="nikud-text"
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: 10,
                    border: activeGlossIdx === gi ? '2px solid var(--teal-primary)' : '1.5px solid var(--border-subtle)',
                    background: activeGlossIdx === gi ? 'var(--teal-soft)' : '#FFFBEB',
                    fontWeight: 700,
                    fontSize: '1rem',
                  }}
                >
                  🔊 {peekNikud ? g.nikud : g.word}
                </button>
              ))}
            </div>
            {activeGlossIdx !== null && activePassage.glossary[activeGlossIdx] && (
              <div className="anim-pop" style={{ marginTop: '0.6rem', background: '#F8FAFC', borderRadius: 12, padding: '0.7rem 0.9rem', fontSize: '0.94rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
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
          </div>
        </article>

        {/* Right/Left Gate Questions Panel */}
        <section className="game-card" style={{ background: '#F0FDFA', borderColor: '#99F6E4' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span className="pill-badge" style={{ background: '#FFFFFF', color: 'var(--teal-dark)' }}>
              🔐 שער {qIndex + 1} מתוך {questions.length}
            </span>
            {isQuiz && <span className="pill-badge" style={{ background: '#FEE2E2', color: '#991B1B' }}>מצב בוחן</span>}
          </div>

          <h2 className={peekNikud ? 'nikud-text' : 'plain-text'} style={{ fontSize: '1.22rem', color: 'var(--text-ink)', marginBottom: '0.9rem' }}>
            {peekNikud ? currentQ.promptNikud : currentQ.promptPlain}
          </h2>

          {currentQ.type === 'proof' ? (
            <div style={{ padding: '0.9rem', borderRadius: 14, background: '#FFFFFF', border: '1.5px solid #CBD5E1' }}>
              {qFeedback === 'idle' ? (
                <p style={{ margin: 0, color: 'var(--teal-ink)', fontWeight: 600 }}>
                  לחץ ישירות על המשפט המוכיח בתוך הטקסט מימין!
                </p>
              ) : (
                <p style={{ margin: 0, fontWeight: 700, color: qFeedback === 'correct' ? '#166534' : '#991B1B' }}>
                  {qFeedback === 'correct'
                    ? 'בְּדִיּוּק! מָצָאתָ אֶת הַהוֹכָחָה בַּטֶּקְסְט!'
                    : 'הַמִּשְׁפָּט הַמּוֹכִיחַ הֻדְגַּשׁ בְּיָרֹק בַּטֶּקְסְט — הִתְבּוֹנֵן בּוֹ!'}
                </p>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {(peekNikud ? currentQ.optionsNikud : currentQ.optionsPlain)?.map((opt, idx) => {
                const isRight = idx === currentQ.correctIndex;
                let border = 'var(--border-subtle)';
                let bg = '#FFFFFF';
                if (qFeedback !== 'idle') {
                  if (isRight) {
                    border = '#16A34A';
                    bg = '#DCFCE7';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={qFeedback !== 'idle'}
                    onClick={() => handleAnswerOption(idx)}
                    className={peekNikud ? 'nikud-text' : 'plain-text'}
                    style={{
                      padding: '0.8rem 1rem',
                      borderRadius: 14,
                      border: `2px solid ${border}`,
                      background: bg,
                      color: '#1E293B',
                      opacity: 1,
                      textAlign: 'right',
                      fontWeight: 600,
                      fontSize: '1.06rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>{opt}</span>
                    {qFeedback !== 'idle' && isRight && <CheckCircle2 size={20} color="#16A34A" />}
                  </button>
                );
              })}
            </div>
          )}

          {qFeedback !== 'idle' && (
            <div className="anim-pop" style={{ marginTop: '1rem', padding: '0.9rem', background: '#FFFFFF', borderRadius: 16 }}>
              <HoopoeMascot
                mood={qFeedback === 'correct' ? 'happy' : 'encouraging'}
                size={54}
                message={currentQ.explanationHe}
              />
              <button type="button" className="btn-gold" onClick={handleNextQuestion} style={{ width: '100%', marginTop: '0.8rem' }}>
                <Sparkles size={17} aria-hidden="true" />
                {qIndex + 1 < questions.length ? 'לַשַּׁעַר הַבָּא ←' : 'פְּתַח אֶת הָאוֹצָר וְקַבֵּל מַטְבְּעוֹת! 🪙'}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
