import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import type { ErrorEntry, StudentProfile } from '../../types/models';
import { READING_DETECTIVE_BANK, type ReadingDetectiveItem } from '../../data/readingDetectiveBank';
import { stopSpeech } from '../../services/speechEngine';
import { getEncouragingRetryMessage, getSuccessMessage } from '../../utils/retryFeedback';
import { HoopoeMascot } from '../HoopoeMascot';
import { FrenchSupportPill } from '../FrenchSupportPill';

interface ReadingDetectiveGameProps {
  student: StudentProfile;
  isQuiz?: boolean;
  onExit: () => void;
  onFinishRound: (result: {
    accuracyPercent: number;
    itemLevel: number;
    mistakes: Omit<ErrorEntry, 'id' | 'timestamp' | 'nextReviewAt' | 'attempts' | 'resolved'>[];
    completedItemIds?: string[];
    missionKey?: string;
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

export const ReadingDetectiveGame: React.FC<ReadingDetectiveGameProps> = ({
  student,
  isQuiz = false,
  onExit,
  onFinishRound,
}) => {
  const roundItems = useMemo(() => {
    const doneSet = new Set(student.completedQuests || []);
    const eligible = READING_DETECTIVE_BANK.filter(
      (item) => item.level <= student.currentStation
    );
    const newAtLevel = shuffle(
      eligible.filter((item) => item.level === student.currentStation && !doneSet.has(item.id))
    );
    const newBelow = shuffle(
      eligible.filter((item) => item.level < student.currentStation && !doneSet.has(item.id))
    );
    const doneAtLevel = shuffle(
      eligible.filter((item) => item.level === student.currentStation && doneSet.has(item.id))
    );
    const doneBelow = shuffle(
      eligible.filter((item) => item.level < student.currentStation && doneSet.has(item.id))
    );
    const prioritized = [...newAtLevel, ...newBelow, ...doneAtLevel, ...doneBelow];
    const pool = prioritized.length > 0 ? prioritized : READING_DETECTIVE_BANK.slice(0, 5);
    return pool.slice(0, 6);
  }, [student.currentStation, student.completedQuests]);

  const isRepeatRound = useMemo(
    () => roundItems.every((r) => (student.completedQuests || []).includes(r.id)),
    [roundItems, student.completedQuests]
  );

  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrongOpts, setWrongOpts] = useState<string[]>([]);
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
  }, []);

  const item: ReadingDetectiveItem = roundItems[index];

  const options = useMemo(() => {
    return shuffle([item.targetNikud, ...item.distractorsNikud]);
  }, [item]);

  const handleChoose = (opt: string) => {
    if (solved || wrongOpts.includes(opt)) return;
    const isRight = opt === item.targetNikud;

    if (isRight) {
      setSolved(true);
      setRetryBanner(null);
      if (!hadError) {
        setFirstTryScore((c) => c + 1);
      }
      return;
    }

    const nextAttempt = attemptCount + 1;
    setWrongOpts((prev) => [...prev, opt]);
    setAttemptCount(nextAttempt);
    setRetryBanner(getEncouragingRetryMessage(nextAttempt, student.gender, 'choice'));

    if (!hadError) {
      setHadError(true);
      setMistakes((prev) => [
        ...prev,
        {
          category: item.errorCategory,
          itemId: item.id,
          promptNikud: item.sentenceNikud,
          expectedNikud: item.targetNikud,
          givenAnswer: opt,
          meaningHe: item.meaningHe,
          meaningFr: item.meaningFr,
        },
      ]);
    }
  };

  const handleNext = () => {
    stopSpeech();
    if (index + 1 < roundItems.length) {
      setIndex(index + 1);
      setSolved(false);
      setWrongOpts([]);
      setHadError(false);
      setAttemptCount(0);
      setRetryBanner(null);
    } else {
      const accuracy = Math.round((firstTryScore / roundItems.length) * 100);
      onFinishRound({
        accuracyPercent: accuracy,
        itemLevel: item.level,
        mistakes,
        completedItemIds: roundItems.map((r) => r.id),
        missionKey: 'detective',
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
            onExit();
          }}
        >
          <ArrowRight size={17} aria-hidden="true" />
          חזרה למפה
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <span
            className="pill-badge"
            style={
              isRepeatRound
                ? { background: '#FEF3C7', color: '#92400E' }
                : { background: '#DCFCE7', color: '#166534', fontWeight: 800 }
            }
          >
            {isRepeatRound ? 'הושלם ✓ — לחזרה' : 'חדש! ✨'}
          </span>
          <div className="pill-badge" style={{ background: '#CCFBF1', color: '#0F766E' }}>
            🔍 בלש הקריאה • שאלה {index + 1} מתוך {roundItems.length}
          </div>
        </div>
      </div>

      <div className="game-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <h2 className="nikud-text" style={{ fontSize: '1.25rem', color: 'var(--teal-dark)' }}>
              קְרָא וּבְחַר אֶת הַמִּלָּה הַמְּדֻיֶּקֶת לְהַשְׁלָמַת הַמִּשְׁפָּט:
            </h2>
            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-muted)' }}>
              {item.meaningHe}
            </p>
            <FrenchSupportPill
              student={student}
              frKey={item.id}
              writtenFr={item.meaningFr}
              isQuiz={isQuiz}
              label="תרגום המילה לצרפתית"
              compact
            />
          </div>
        </div>

        {/* Sentence Cloze Context */}
        <div
          style={{
            background: '#FFFBEB',
            border: '2px solid #FDE68A',
            borderRadius: 16,
            padding: '1rem 1.2rem',
            marginBottom: '1.15rem',
            textAlign: 'center',
          }}
        >
          <div
            className="nikud-text"
            style={{ fontSize: 'clamp(1.25rem, 1.05rem + 0.8vw, 1.7rem)', fontWeight: 700, color: '#1E293B' }}
          >
            {solved ? item.sentenceNikud.replace('___', item.targetNikud) : item.sentenceNikud}
          </div>
        </div>

        {/* Options */}
        <div className="options-grid-2">
          {options.map((opt) => {
            const isCorrect = opt === item.targetNikud;
            const isWrongPicked = wrongOpts.includes(opt);
            let borderColor = 'var(--border-subtle)';
            let bg = '#FFFFFF';
            if (solved && isCorrect) {
              borderColor = '#16A34A';
              bg = '#DCFCE7';
            } else if (isWrongPicked) {
              borderColor = '#DC2626';
              bg = '#FEE2E2';
            }
            return (
              <button
                key={opt}
                type="button"
                disabled={solved || isWrongPicked}
                onClick={() => handleChoose(opt)}
                className="nikud-word-big"
                style={{
                  padding: '0.9rem',
                  borderRadius: 18,
                  border: `2.5px solid ${borderColor}`,
                  background: bg,
                  color: 'var(--text-ink)',
                  opacity: isWrongPicked && !solved ? 0.68 : 1,
                  boxShadow: solved ? 'none' : '0 3px 0 var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                }}
              >
                <span>{opt}</span>
                {solved && isCorrect && <CheckCircle2 size={22} color="#16A34A" />}
                {isWrongPicked && !isCorrect && <XCircle size={22} color="#DC2626" />}
              </button>
            );
          })}
        </div>

        {retryBanner && !solved && (
          <div
            className="anim-pop"
            style={{
              marginTop: '1rem',
              padding: '0.9rem',
              borderRadius: 16,
              background: '#FFFBEB',
              border: '2px solid #FDE68A',
            }}
          >
            <HoopoeMascot mood="encouraging" size={54} message={retryBanner} />
          </div>
        )}

        {solved && (
          <div
            className="anim-pop"
            style={{
              marginTop: '1.15rem',
              padding: '1rem',
              borderRadius: 16,
              background: '#F0FDF4',
              border: '2px solid #86EFAC',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <div style={{ fontWeight: 800, color: '#166534' }}>
              {getSuccessMessage(student.gender, !hadError)}
            </div>
            <HoopoeMascot mood="happy" size={62} message={item.tipHe} />
            <div>
              <FrenchSupportPill
                student={student}
                frKey={`${item.id}_tip`}
                writtenFr={item.tipFr}
                isQuiz={isQuiz}
                label="הסבר דקדוקי בצרפתית"
                compact
              />
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <button type="button" className="btn-primary" onClick={handleNext}>
                {index + 1 < roundItems.length ? 'לַמִּלָּה הַבָּאָה ←' : 'סַיֵּם וְקַבֵּל מַטְבְּעוֹת! 🪙'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
