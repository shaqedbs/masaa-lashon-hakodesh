import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookMarked, CheckCircle2, XCircle } from 'lucide-react';
import type { Classroom, CustomWordItem, ErrorCategory, ErrorEntry, StudentProfile, TeacherAssignment } from '../../types/models';
import { CHUMASH_VOCAB } from '../../data/chumashVocab';
import { VOCAB_BANK } from '../../data/vocabBank';
import { getScaffoldingPolicy } from '../../services/adaptiveEngine';
import { stopSpeech } from '../../services/speechEngine';
import { getEncouragingRetryMessage, getSuccessMessage } from '../../utils/retryFeedback';
import { HoopoeMascot } from '../HoopoeMascot';
import { FrenchSupportPill } from '../FrenchSupportPill';

interface WordBridgeGameProps {
  student: StudentProfile;
  classroom?: Classroom;
  initialTrack?: 'chumash' | 'everyday' | 'false_gender' | 'winter_holidays';
  assignment?: TeacherAssignment;
  onExit: () => void;
  onFinishRound: (result: {
    accuracyPercent: number;
    itemLevel: number;
    mistakes: Omit<ErrorEntry, 'id' | 'timestamp' | 'nextReviewAt' | 'attempts' | 'resolved'>[];
    completedItemIds?: string[];
    missionKey?: string;
  }) => void;
}

interface UnifiedWordCard {
  id: string;
  textNikud: string;
  textPlain: string;
  speechText: string;
  meaningHe: string;
  meaningFr: string;
  noteHe?: string;
  citation?: string;
  root?: string;
  exampleNikud?: string;
  level: number;
  errorCategory: ErrorCategory;
  customAudioDataUrl?: string;
}

function shuffle<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

function filterUpToStation<T extends { id: string; level: number }>(
  items: T[],
  station: number,
  completedIds: string[]
): T[] {
  const doneSet = new Set(completedIds);
  const eligible = items.filter((item) => item.level <= station);
  if (eligible.length > 0) {
    const newAtLevel = shuffle(eligible.filter((i) => i.level === station && !doneSet.has(i.id)));
    const newBelow = shuffle(eligible.filter((i) => i.level < station && !doneSet.has(i.id)));
    const doneAtLevel = shuffle(eligible.filter((i) => i.level === station && doneSet.has(i.id)));
    const doneBelow = shuffle(eligible.filter((i) => i.level < station && doneSet.has(i.id)));
    return [...newAtLevel, ...newBelow, ...doneAtLevel, ...doneBelow];
  }
  const minLevel = Math.min(...items.map((i) => i.level));
  return shuffle(items.filter((i) => i.level === minLevel));
}

export const WordBridgeGame: React.FC<WordBridgeGameProps> = ({
  student,
  classroom: _classroom,
  initialTrack = 'chumash',
  assignment,
  onExit,
  onFinishRound,
}) => {
  const isQuiz = Boolean(assignment?.isQuiz);
  const policy = getScaffoldingPolicy(student, isQuiz);
  const [track, setTrack] = useState<'chumash' | 'everyday' | 'false_gender' | 'winter_holidays'>(initialTrack);
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrongMeanings, setWrongMeanings] = useState<string[]>([]);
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

  const cards = useMemo<UnifiedWordCard[]>(() => {
    if (assignment?.kind === 'custom_words' && assignment.customWords?.length) {
      return assignment.customWords.map((cw: CustomWordItem) => ({
        id: cw.id,
        textNikud: cw.textNikud,
        textPlain: cw.textPlain,
        speechText: cw.speechText || cw.textNikud,
        meaningHe: cw.meaningHe,
        meaningFr: cw.meaningFr || '',
        exampleNikud: cw.exampleNikud,
        level: 2,
        errorCategory: 'vocab',
        customAudioDataUrl: cw.customAudioDataUrl,
      }));
    }

    const completedIds = student.completedQuests || [];

    if (track === 'chumash') {
      const list = filterUpToStation(CHUMASH_VOCAB, student.currentStation, completedIds);
      return list.slice(0, 6).map((w) => ({
        id: w.id,
        textNikud: w.textNikud,
        textPlain: w.textPlain,
        speechText: w.speechText,
        meaningHe: w.meaningHe,
        meaningFr: w.meaningFr,
        citation: `${w.citation} (יציאת מצרים)`,
        root: w.root,
        exampleNikud: w.exampleNikud,
        level: w.level,
        errorCategory: 'vocab',
      }));
    }

    if (track === 'false_gender') {
      const pool = VOCAB_BANK.filter((v) => v.category === 'false_gender' || v.category === 'israeli_phrases');
      return filterUpToStation(pool, student.currentStation, completedIds)
        .slice(0, 6)
        .map((v) => ({
          id: v.id,
          textNikud: v.textNikud,
          textPlain: v.textPlain,
          speechText: v.speechText,
          meaningHe: v.meaningHe,
          meaningFr: v.meaningFr,
          noteHe: v.genderNote,
          root: v.root,
          exampleNikud: v.exampleNikud,
          level: v.level,
          errorCategory: v.category === 'false_gender' ? 'false_gender' : 'israeli_phrasing',
        }));
    }

    if (track === 'winter_holidays') {
      const pool = VOCAB_BANK.filter((v) => v.category === 'winter_nature' || v.category === 'holidays');
      return filterUpToStation(pool, student.currentStation, completedIds)
        .slice(0, 6)
        .map((v) => ({
          id: v.id,
          textNikud: v.textNikud,
          textPlain: v.textPlain,
          speechText: v.speechText,
          meaningHe: v.meaningHe,
          meaningFr: v.meaningFr,
          root: v.root,
          exampleNikud: v.exampleNikud,
          level: v.level,
          errorCategory: 'vocab',
        }));
    }

    const pool = VOCAB_BANK.filter((v) => v.category === 'everyday' || v.category === 'school');
    return filterUpToStation(pool, student.currentStation, completedIds)
      .slice(0, 6)
      .map((v) => ({
        id: v.id,
        textNikud: v.textNikud,
        textPlain: v.textPlain,
        speechText: v.speechText,
        meaningHe: v.meaningHe,
        meaningFr: v.meaningFr,
        root: v.root,
        exampleNikud: v.exampleNikud,
        level: v.level,
        errorCategory: 'vocab',
      }));
  }, [assignment, student.currentStation, student.completedQuests, track]);

  const isRepeatRound = useMemo(
    () => !assignment && cards.length > 0 && cards.every((c) => (student.completedQuests || []).includes(c.id)),
    [assignment, cards, student.completedQuests]
  );

  const card = cards[index] || cards[0];

  const distractorPool = useMemo(() => {
    const allMeanings = [
      ...CHUMASH_VOCAB.map((c) => c.meaningHe),
      ...VOCAB_BANK.map((v) => v.meaningHe),
    ].filter((m) => m !== card.meaningHe);
    return shuffle([card.meaningHe, ...shuffle(allMeanings).slice(0, 3)]);
  }, [card]);

  const resetCardState = () => {
    setSolved(false);
    setWrongMeanings([]);
    setHadError(false);
    setAttemptCount(0);
    setRetryBanner(null);
  };

  const switchTrack = (nextTrack: 'chumash' | 'everyday' | 'false_gender' | 'winter_holidays') => {
    stopSpeech();
    setTrack(nextTrack);
    setIndex(0);
    resetCardState();
    setFirstTryScore(0);
    setMistakes([]);
  };

  const handlePickMeaning = (meaning: string) => {
    if (solved || wrongMeanings.includes(meaning)) return;
    const ok = meaning === card.meaningHe;
    if (ok) {
      setSolved(true);
      setRetryBanner(null);
      if (!hadError) {
        setFirstTryScore((c) => c + 1);
      }
      return;
    }

    const nextAttempt = attemptCount + 1;
    setWrongMeanings((prev) => [...prev, meaning]);
    setAttemptCount(nextAttempt);
    setRetryBanner(getEncouragingRetryMessage(nextAttempt, student.gender, 'choice'));

    if (!hadError) {
      setHadError(true);
      setMistakes((prev) => [
        ...prev,
        {
          category: card.errorCategory,
          itemId: card.id,
          promptNikud: card.textNikud,
          expectedNikud: card.meaningHe,
          givenAnswer: meaning,
          meaningHe: card.noteHe || card.meaningHe,
          meaningFr: card.meaningFr,
        },
      ]);
    }
  };

  const handleNext = () => {
    stopSpeech();
    if (index + 1 < cards.length) {
      setIndex(index + 1);
      resetCardState();
    } else {
      const accuracy = Math.round((firstTryScore / cards.length) * 100);
      onFinishRound({
        accuracyPercent: accuracy,
        itemLevel: card.level,
        mistakes,
        completedItemIds: assignment ? undefined : cards.map((c) => c.id),
        missionKey: assignment ? undefined : `word_bridge_${track}`,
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
          {!assignment && (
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
          )}
          <div className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E' }}>
            <BookMarked size={15} aria-hidden="true" />
            {assignment ? assignment.title : 'גשר המילים ויציאת מצרים'} • {index + 1}/{cards.length}
            {isQuiz && ' • מצב בוחן'}
          </div>
        </div>
      </div>

      {!assignment && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {(
            [
              { id: 'chumash', label: '📜 מילות יציאת מצרים' },
              { id: 'everyday', label: '🏫 בית ספר ויומיום' },
              { id: 'false_gender', label: '⚖️ מלכודות זכר/נקבה וביטויים' },
              { id: 'winter_holidays', label: '🕯️ חגים וארץ ישראל' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              className={track === t.id ? 'btn-primary' : 'btn-soft'}
              onClick={() => switchTrack(t.id)}
              style={{ fontSize: '0.88rem', padding: '0.45rem 0.9rem' }}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      <div className="game-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
          <div>
            {card.citation && (
              <div className="pill-badge" style={{ background: '#FEF3C7', color: '#78350F', marginBottom: '0.4rem' }}>
                📖 מקור מ"ושננתם": {card.citation}
              </div>
            )}
            <div className="nikud-word-big" style={{ color: 'var(--teal-dark)' }}>
              {policy.showNikudByDefault ? card.textNikud : card.textPlain}
            </div>
            {card.root && (
              <span style={{ fontSize: '0.86rem', color: 'var(--text-soft)', fontWeight: 600 }}>
                שורש המילה: {card.root}
              </span>
            )}
          </div>
        </div>

        {card.meaningFr && (
          <div style={{ marginBottom: '0.9rem' }}>
            <FrenchSupportPill
              student={student}
              frKey={card.id}
              writtenFr={card.meaningFr}
              isQuiz={isQuiz}
              label="תרגום המילה לצרפתית"
              compact
            />
          </div>
        )}

        <p style={{ fontWeight: 700, marginBottom: '0.65rem' }}>בְּחַר אֶת הַפֵּרוּשׁ הַמְּדֻיָּק בְּעִבְרִית:</p>

        <div className="options-grid">
          {distractorPool.map((m) => {
            const isCorrect = m === card.meaningHe;
            const isWrongPicked = wrongMeanings.includes(m);
            let border = 'var(--border-subtle)';
            let bg = '#FFFFFF';
            if (solved && isCorrect) {
              border = '#16A34A';
              bg = '#DCFCE7';
            } else if (isWrongPicked) {
              border = '#DC2626';
              bg = '#FEE2E2';
            }
            return (
              <button
                key={m}
                type="button"
                disabled={solved || isWrongPicked}
                onClick={() => handlePickMeaning(m)}
                className="nikud-text"
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: 16,
                  border: `2px solid ${border}`,
                  background: bg,
                  opacity: isWrongPicked && !solved ? 0.68 : 1,
                  textAlign: 'right',
                  fontSize: '1.04rem',
                  fontWeight: 600,
                  color: 'var(--text-ink)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.4rem',
                }}
              >
                <span>{m}</span>
                {solved && isCorrect && <CheckCircle2 size={20} color="#16A34A" />}
                {isWrongPicked && !isCorrect && <XCircle size={20} color="#DC2626" />}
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
              marginTop: '1rem',
              padding: '1rem',
              borderRadius: 16,
              background: '#F0FDF4',
              border: '2px solid #86EFAC',
            }}
          >
            <div style={{ fontWeight: 800, color: '#166534', marginBottom: '0.45rem' }}>
              {getSuccessMessage(student.gender, !hadError)}
            </div>
            <HoopoeMascot
              mood="happy"
              size={60}
              message={
                card.noteHe ||
                (card.exampleNikud
                  ? `דּוּגְמָה בְּמִשְׁפָּט: "${card.exampleNikud}"`
                  : 'נֶהְדָּר! מִלָּה חֲדָשָׁה שֶׁנִּשְׁמֶרֶת בְּאוֹצַר הַמִּלִּים שֶׁלְּךָ.')
              }
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.8rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button type="button" className="btn-primary" onClick={handleNext}>
                {index + 1 < cards.length ? 'לַמִּלָּה הַבָּאָה ←' : 'סַיֵּם וְקַבֵּל מַטְבְּעוֹת! 🪙'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
