import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Lightbulb, RotateCcw } from 'lucide-react';
import type { ErrorEntry, StudentProfile } from '../../types/models';
import { SENTENCE_BANK } from '../../data/sentenceBank';
import { stopSpeech } from '../../services/speechEngine';
import { getEncouragingRetryMessage, getSuccessMessage } from '../../utils/retryFeedback';
import { HoopoeMascot } from '../HoopoeMascot';
import { FrenchSupportPill } from '../FrenchSupportPill';

interface SentenceArchitectGameProps {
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

export const SentenceArchitectGame: React.FC<SentenceArchitectGameProps> = ({
  student,
  isQuiz = false,
  onExit,
  onFinishRound,
}) => {
  const roundItems = useMemo(() => {
    const doneSet = new Set(student.completedQuests || []);
    const eligible = SENTENCE_BANK.filter((s) => s.level <= student.currentStation);
    const newAtLevel = shuffle(eligible.filter((s) => s.level === student.currentStation && !doneSet.has(s.id)));
    const newBelow = shuffle(eligible.filter((s) => s.level < student.currentStation && !doneSet.has(s.id)));
    const doneAtLevel = shuffle(eligible.filter((s) => s.level === student.currentStation && doneSet.has(s.id)));
    const doneBelow = shuffle(eligible.filter((s) => s.level < student.currentStation && doneSet.has(s.id)));
    const prioritized = [...newAtLevel, ...newBelow, ...doneAtLevel, ...doneBelow];
    return (prioritized.length > 0 ? prioritized : SENTENCE_BANK.slice(0, 3)).slice(0, 5);
  }, [student.currentStation, student.completedQuests]);

  const isRepeatRound = useMemo(
    () => roundItems.every((r) => (student.completedQuests || []).includes(r.id)),
    [roundItems, student.completedQuests]
  );

  const [index, setIndex] = useState(0);
  const [chosenTiles, setChosenTiles] = useState<string[]>([]);
  const [checkedStatus, setCheckedStatus] = useState<'idle' | 'retry' | 'correct'>('idle');
  const [hadError, setHadError] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const [retryBanner, setRetryBanner] = useState<string | null>(null);
  const [showFirstWordHint, setShowFirstWordHint] = useState(false);
  const [firstTryScore, setFirstTryScore] = useState(0);
  const [mistakes, setMistakes] = useState<
    Omit<ErrorEntry, 'id' | 'timestamp' | 'nextReviewAt' | 'attempts' | 'resolved'>[]
  >([]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const item = roundItems[index];

  const allAvailableTiles = useMemo(() => {
    const combined = [...item.wordTilesNikud, ...(item.distractorTilesNikud || [])];
    return shuffle(combined.map((t, i) => ({ key: `${item.id}-${i}-${t}`, text: t })));
  }, [item]);

  const handleAddTile = (text: string) => {
    if (checkedStatus === 'correct') return;
    if (checkedStatus === 'retry') setCheckedStatus('idle');
    setChosenTiles((prev) => [...prev, text]);
  };

  const handleRemoveChosenAt = (idx: number) => {
    if (checkedStatus === 'correct') return;
    if (checkedStatus === 'retry') setCheckedStatus('idle');
    setChosenTiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCheck = () => {
    const built = chosenTiles.join(' ').trim();
    const target = item.wordTilesNikud.join(' ').trim();
    const isRight = built === target;

    if (isRight) {
      setCheckedStatus('correct');
      setRetryBanner(null);
      if (!hadError) {
        setFirstTryScore((c) => c + 1);
      }
      return;
    }

    const nextAttempt = attemptCount + 1;
    setCheckedStatus('retry');
    setAttemptCount(nextAttempt);
    setRetryBanner(getEncouragingRetryMessage(nextAttempt, student.gender, 'sentence'));

    if (!hadError) {
      setHadError(true);
      setMistakes((prev) => [
        ...prev,
        {
          category: item.errorCategory,
          itemId: item.id,
          promptNikud: item.promptHe,
          expectedNikud: item.targetSentenceNikud,
          givenAnswer: built || '(ריק)',
          meaningHe: item.explanationHe,
          meaningFr: item.explanationFr,
        },
      ]);
    }
  };

  const handleNext = () => {
    stopSpeech();
    if (index + 1 < roundItems.length) {
      setIndex(index + 1);
      setChosenTiles([]);
      setCheckedStatus('idle');
      setHadError(false);
      setAttemptCount(0);
      setRetryBanner(null);
      setShowFirstWordHint(false);
    } else {
      const accuracy = Math.round((firstTryScore / roundItems.length) * 100);
      onFinishRound({
        accuracyPercent: accuracy,
        itemLevel: item.level,
        mistakes,
        completedItemIds: roundItems.map((r) => r.id),
        missionKey: 'sentences',
      });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button type="button" className="btn-soft" onClick={() => { stopSpeech(); onExit(); }}>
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
          <div className="pill-badge" style={{ background: '#DCFCE7', color: '#166534' }}>
            🧱 בנאי המשפטים • משפט {index + 1}/{roundItems.length}
          </div>
        </div>
      </div>

      <div className="game-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <h2 className="nikud-text" style={{ fontSize: '1.25rem', color: 'var(--teal-dark)' }}>{item.promptHe}</h2>
            <FrenchSupportPill
              student={student}
              frKey={`${item.id}_prompt`}
              writtenFr={item.promptFr || item.explanationFr}
              isQuiz={isQuiz}
              label="תרגום המשימה לצרפתית"
              compact
            />
          </div>
        </div>

        {/* Construction Zone */}
        <div
          style={{
            minHeight: 74,
            background: checkedStatus === 'correct' ? '#F0FDF4' : '#FFFBEB',
            border: `2px dashed ${checkedStatus === 'correct' ? '#16A34A' : checkedStatus === 'retry' ? '#F97316' : '#F59E0B'}`,
            borderRadius: 16,
            padding: '0.85rem',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.5rem',
            alignItems: 'center',
            marginBottom: '1rem',
          }}
        >
          {chosenTiles.length === 0 ? (
            <span style={{ color: '#92400E', fontSize: '0.94rem' }}>
              הקש על אבני המילים למטה כדי להרכיב את המשפט ({item.wordTilesNikud.length} מילים נדרשות)...
            </span>
          ) : (
            chosenTiles.map((tile, idx) => (
              <button
                key={`${idx}-${tile}`}
                type="button"
                disabled={checkedStatus === 'correct'}
                onClick={() => handleRemoveChosenAt(idx)}
                className="nikud-text"
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: 12,
                  border: tile === 'אֶת' ? '2px solid #D97706' : '2px solid var(--teal-primary)',
                  background: tile === 'אֶת' ? '#FEF3C7' : '#FFFFFF',
                  fontSize: '1.15rem',
                  fontWeight: 700,
                  color: 'var(--text-ink)',
                }}
              >
                {tile}
              </button>
            ))
          )}
        </div>

        {/* Tile Bank */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1.1rem' }}>
          {allAvailableTiles.map((t) => {
            const usedCount = chosenTiles.filter((c) => c === t.text).length;
            const totalInPool = allAvailableTiles.filter((p) => p.text === t.text).length;
            const disabled = usedCount >= totalInPool || checkedStatus === 'correct';
            const isConnector = t.text === 'אֶת' || t.text === 'כִּי' || t.text === 'וְלָכֵן' || t.text === 'לַמְרוֹת שֶׁ';
            return (
              <button
                key={t.key}
                type="button"
                disabled={disabled}
                onClick={() => handleAddTile(t.text)}
                className="nikud-text"
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: 12,
                  border: isConnector ? '2px solid #F59E0B' : '2px solid var(--border-strong)',
                  background: disabled ? '#F1F5F9' : isConnector ? '#FFFBEB' : '#FFFFFF',
                  opacity: disabled ? 0.45 : 1,
                  fontSize: '1.15rem',
                  fontWeight: 700,
                  boxShadow: disabled ? 'none' : '0 3px 0 var(--border-subtle)',
                }}
              >
                {t.text}
              </button>
            );
          })}
        </div>

        {checkedStatus !== 'correct' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {retryBanner && (
              <div
                className="anim-pop"
                style={{
                  padding: '0.9rem',
                  borderRadius: 16,
                  background: '#FFFBEB',
                  border: '2px solid #FDE68A',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <HoopoeMascot mood="encouraging" size={52} message={retryBanner} />
                <div style={{ fontSize: '0.86rem', color: '#92400E', fontWeight: 700 }}>
                  💡 טיפ: בדוק שמספר המילים ({item.wordTilesNikud.length}) והסדר נשמעים לך טבעיים בעברית.
                </div>
                {attemptCount >= 2 && !showFirstWordHint && (
                  <button
                    type="button"
                    className="btn-soft"
                    onClick={() => setShowFirstWordHint(true)}
                    style={{ alignSelf: 'flex-start', fontSize: '0.85rem', padding: '0.35rem 0.75rem' }}
                  >
                    <Lightbulb size={15} aria-hidden="true" />
                    רמז קטן: המילה הראשונה
                  </button>
                )}
                {showFirstWordHint && (
                  <div className="nikud-text" style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0369A1' }}>
                    ✨ המילה הראשונה במשפט: "{item.wordTilesNikud[0]}"
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-soft"
                onClick={() => {
                  setChosenTiles([]);
                  if (checkedStatus === 'retry') setCheckedStatus('idle');
                }}
              >
                <RotateCcw size={16} aria-hidden="true" />
                נקה
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={chosenTiles.length === 0}
                onClick={handleCheck}
              >
                בְּדֹק מִשְׁפָּט ✓
              </button>
            </div>
          </div>
        )}

        {checkedStatus === 'correct' && (
          <div
            className="anim-pop"
            style={{
              padding: '1rem',
              borderRadius: 16,
              background: '#F0FDF4',
              border: '2px solid #86EFAC',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: '#166534' }}>
              <CheckCircle2 size={20} />
              {getSuccessMessage(student.gender, !hadError)}
            </div>
            <HoopoeMascot mood="happy" size={58} message={item.explanationHe} />
            <div>
              <FrenchSupportPill
                student={student}
                frKey={item.id}
                writtenFr={item.explanationFr}
                isQuiz={isQuiz}
                label="הסבר בצרפתית"
                compact
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn-primary" onClick={handleNext}>
                {index + 1 < roundItems.length ? 'לַמִּשְׁפָּט הַבָּא ←' : 'סַיֵּם וְקַבֵּל מַטְבְּעוֹת! 🪙'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
