import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, KeyRound, RotateCcw, Sparkles } from 'lucide-react';
import type { StationNumber, StudentProfile } from '../types/models';
import { CHUMASH_VOCAB } from '../data/chumashVocab';
import { VOCAB_BANK } from '../data/vocabBank';
import { READING_DETECTIVE_BANK } from '../data/readingDetectiveBank';
import { SENTENCE_BANK } from '../data/sentenceBank';
import { PASSAGES_BANK } from '../data/passagesBank';
import { STATION_META } from '../data/i18nGender';
import {
  GATE_CHALLENGE_PARTICIPATION_COINS,
  GATE_CHALLENGE_PASS_COINS,
  GATE_PASS_THRESHOLD,
} from '../services/adaptiveEngine';
import { stopSpeech } from '../services/speechEngine';
import { splitSentences } from '../utils/hebrewText';
import { HoopoeMascot } from './HoopoeMascot';
import { FrenchSupportPill } from './FrenchSupportPill';

export type GateQuestionKind = 'vocab' | 'detective' | 'sentence' | 'comprehension';

export interface GateQuestion {
  id: string;
  kind: GateQuestionKind;
  kindLabelHe: string;
  promptNikud: string;
  contextNikud?: string;
  hintHe?: string;
  options: string[];
  correctIndex: number;
  frKey: string;
  writtenFr: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickPrioritized<T extends { level: number }>(items: T[], station: StationNumber, count: number): T[] {
  const eligible = items.filter((item) => item.level <= station);
  const atLevel = shuffle(eligible.filter((i) => i.level === station));
  const below = shuffle(eligible.filter((i) => i.level < station));
  const combined = [...atLevel, ...below];
  return (combined.length >= count ? combined : shuffle(items)).slice(0, count);
}

/**
 * בונה דינמית 5 שאלות מגוונות מתכני הרמה הנוכחית (<= station):
 * 2 אוצר מילים, 1 בלש קריאה, 1 בונה משפטים/השלמה, ו-1 הבנת הנקרא קצרה.
 */
export function buildStationGateQuestions(station: StationNumber): GateQuestion[] {
  const questions: GateQuestion[] = [];

  // 1–2. Two Vocabulary questions
  const allVocab = [
    ...CHUMASH_VOCAB.map((w) => ({
      id: w.id,
      textNikud: w.textNikud,
      meaningHe: w.meaningHe,
      meaningFr: w.meaningFr,
      level: w.level,
    })),
    ...VOCAB_BANK.map((v) => ({
      id: v.id,
      textNikud: v.textNikud,
      meaningHe: v.meaningHe,
      meaningFr: v.meaningFr,
      level: v.level,
    })),
  ];
  const pickedVocab = pickPrioritized(allVocab, station, 2);
  for (const v of pickedVocab) {
    const distractors = shuffle(
      allVocab.map((x) => x.meaningHe).filter((m) => m !== v.meaningHe)
    ).slice(0, 3);
    const options = shuffle([v.meaningHe, ...distractors]);
    questions.push({
      id: `gate-vocab-${v.id}`,
      kind: 'vocab',
      kindLabelHe: '🧭 אוצר מילים',
      promptNikud: `מַה פֵּרוּשׁ הַמִּלָּה "${v.textNikud}"?`,
      options,
      correctIndex: options.indexOf(v.meaningHe),
      frKey: v.id,
      writtenFr: v.meaningFr,
    });
  }

  // 3. One Reading Detective question
  const pickedRd = pickPrioritized(READING_DETECTIVE_BANK, station, 1)[0];
  if (pickedRd) {
    const options = shuffle([pickedRd.targetNikud, ...pickedRd.distractorsNikud]);
    questions.push({
      id: `gate-rd-${pickedRd.id}`,
      kind: 'detective',
      kindLabelHe: '🔍 בלש הקריאה',
      promptNikud: 'בְּחַר אֶת הַמִּלָּה הַמְּדֻיֶּקֶת לְהַשְׁלָמַת הַמִּשְׁפָּט:',
      contextNikud: pickedRd.sentenceNikud,
      hintHe: pickedRd.meaningHe,
      options,
      correctIndex: options.indexOf(pickedRd.targetNikud),
      frKey: pickedRd.id,
      writtenFr: pickedRd.meaningFr,
    });
  }

  // 4. One Sentence Builder / Completion question
  const pickedSent = pickPrioritized(SENTENCE_BANK, station, 1)[0];
  if (pickedSent) {
    const tiles = pickedSent.wordTilesNikud;
    const correctSentence = tiles.join(' ');
    const distractors: string[] = [];

    // Distractor 1: swap two key words if possible
    if (tiles.length >= 3) {
      const swapped = [...tiles];
      [swapped[0], swapped[tiles.length - 1]] = [swapped[tiles.length - 1], swapped[0]];
      const s1 = swapped.join(' ');
      if (s1 !== correctSentence) distractors.push(s1);
    }
    // Distractor 2: substitute a distractor tile if provided, else reverse middle words
    if (pickedSent.distractorTilesNikud && pickedSent.distractorTilesNikud.length > 0 && tiles.length >= 2) {
      const replaced = [...tiles];
      const replaceIdx = Math.min(1, replaced.length - 1);
      replaced[replaceIdx] = pickedSent.distractorTilesNikud[0];
      const s2 = replaced.join(' ');
      if (s2 !== correctSentence && !distractors.includes(s2)) distractors.push(s2);
    }
    if (distractors.length < 2 && tiles.length >= 2) {
      const rev = [...tiles].reverse().join(' ');
      if (rev !== correctSentence && !distractors.includes(rev)) distractors.push(rev);
    }
    const options = shuffle([correctSentence, ...distractors.slice(0, 2)]);
    questions.push({
      id: `gate-sent-${pickedSent.id}`,
      kind: 'sentence',
      kindLabelHe: '🧱 בנאי המשפטים',
      promptNikud: pickedSent.promptHe,
      hintHe: 'בְּחַר אֶת הַמִּשְׁפָּט הַבָּנוּי הֲכִי נָכוֹן:',
      options,
      correctIndex: options.indexOf(correctSentence),
      frKey: `${pickedSent.id}_prompt`,
      writtenFr: pickedSent.promptFr || pickedSent.explanationFr,
    });
  }

  // 5. One Short Reading Comprehension question
  const passagesWithMc = PASSAGES_BANK.filter((p) =>
    p.questions.some((q) => q.type !== 'proof' && q.optionsNikud && q.optionsNikud.length >= 2)
  );
  const pickedPassage = pickPrioritized(passagesWithMc, station, 1)[0];
  if (pickedPassage) {
    const mcQ = pickedPassage.questions.find(
      (q) => q.type !== 'proof' && q.optionsNikud && q.optionsNikud.length >= 2 && q.correctIndex !== undefined
    )!;
    const excerptSentences = splitSentences(pickedPassage.paragraphsNikud[0] || '').slice(0, 2).join(' ');
    const correctOpt = mcQ.optionsNikud![mcQ.correctIndex!];
    const options = shuffle([...mcQ.optionsNikud!]);
    questions.push({
      id: `gate-comp-${pickedPassage.id}-${mcQ.id}`,
      kind: 'comprehension',
      kindLabelHe: '📖 הבנת הנקרא',
      promptNikud: mcQ.promptNikud,
      contextNikud: excerptSentences,
      options,
      correctIndex: options.indexOf(correctOpt),
      frKey: `${pickedPassage.id}_full`,
      writtenFr: mcQ.promptFr || pickedPassage.translationFr || '',
    });
  }

  return questions;
}

interface StationGateChallengeProps {
  student: StudentProfile;
  recommendedMissionLabel: string;
  onExit: () => void;
  onGoToRecommendedMission: () => void;
  onCompleteChallenge: (result: { correctCount: number; passed: boolean }) => void;
}

export const StationGateChallenge: React.FC<StationGateChallengeProps> = ({
  student,
  recommendedMissionLabel,
  onExit,
  onGoToRecommendedMission,
  onCompleteChallenge,
}) => {
  const targetStation = Math.min(6, student.currentStation + 1) as StationNumber;
  const targetMeta = STATION_META.find((s) => s.station === targetStation);
  const [attemptSeed, setAttemptSeed] = useState(0);
  const questions = useMemo(
    () => buildStationGateQuestions(student.currentStation),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [student.currentStation, attemptSeed]
  );

  const [step, setStep] = useState(0);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [passedResult, setPassedResult] = useState(false);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const currentQ = questions[step];
  const answered = pickedIdx !== null;
  const isCurrentRight = answered && pickedIdx === currentQ?.correctIndex;

  const handlePick = (idx: number) => {
    if (answered || !currentQ) return;
    setPickedIdx(idx);
    if (idx === currentQ.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleAdvance = () => {
    stopSpeech();
    if (step + 1 < questions.length) {
      setStep(step + 1);
      setPickedIdx(null);
      return;
    }
    const finalPassed = correctCount >= GATE_PASS_THRESHOLD;
    setPassedResult(finalPassed);
    setFinished(true);
    onCompleteChallenge({ correctCount, passed: finalPassed });
  };

  const handleRetry = () => {
    stopSpeech();
    setAttemptSeed((s) => s + 1);
    setStep(0);
    setPickedIdx(null);
    setCorrectCount(0);
    setFinished(false);
    setPassedResult(false);
  };

  if (finished) {
    return (
      <div className="game-card anim-pop" style={{ textAlign: 'center', padding: '1.5rem' }}>
        {passedResult ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div className="pill-badge" style={{ background: '#DCFCE7', color: '#166534', fontWeight: 800 }}>
              🔑 השער נפתח!
            </div>
            <HoopoeMascot
              mood="happy"
              size={110}
              message={`כָּל הַכָּבוֹד ${student.name}! עָנִיתָ נָכוֹן עַל ${correctCount} מִתּוֹךְ ${questions.length} חִידוֹת!`}
            />
            <h1 className="nikud-text" style={{ fontSize: '1.5rem', color: 'var(--teal-dark)', margin: 0 }}>
              בָּרוּךְ הַבָּא לְתַחֲנָה {targetStation}: {targetMeta?.name || ''}!
            </h1>
            <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 480 }}>
              זכית ב-<strong>+{GATE_CHALLENGE_PASS_COINS} מטבעות ונקודות</strong> בונוס, והסיפורים והמשחקים החדשים של תחנה {targetStation} כבר פתוחים בשבילך!
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                stopSpeech();
                onExit();
              }}
            >
              <Sparkles size={17} aria-hidden="true" />
              צֵא לְתַחֲנָה {targetStation}!
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontWeight: 800 }}>
              🌟 כל הכבוד על הניסיון! (+{GATE_CHALLENGE_PARTICIPATION_COINS} 🪙)
            </div>
            <HoopoeMascot
              mood="encouraging"
              size={105}
              message="איזה מאמץ! כבר כמעט פתחת את השער — עוד תרגול קצר וננסה שוב!"
            />
            <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 480 }}>
              הצלחת ב-<strong>{correctCount} מתוך {questions.length}</strong> חידות וקיבלת <strong>+{GATE_CHALLENGE_PARTICIPATION_COINS} מטבעות השתתפות</strong> על ההשקעה! הרמה שלך נשמרת ותמיד אפשר לנסות שוב.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  stopSpeech();
                  onGoToRecommendedMission();
                }}
              >
                🎯 {recommendedMissionLabel} ←
              </button>
              <button type="button" className="btn-gold" onClick={handleRetry}>
                <RotateCcw size={16} aria-hidden="true" />
                נַסֵּה שׁוּב עַכְשָׁו
              </button>
              <button
                type="button"
                className="btn-soft"
                onClick={() => {
                  stopSpeech();
                  onExit();
                }}
              >
                חזרה למפה
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!currentQ) {
    return null;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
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
          <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontWeight: 800 }}>
            <KeyRound size={14} aria-hidden="true" />
            אתגר מפתח השער לתחנה {targetStation}
          </span>
          <span className="pill-badge" style={{ background: '#E0F2FE', color: '#0369A1' }}>
            חידה {step + 1} מתוך {questions.length}
          </span>
        </div>
      </div>

      {/* Progress dots */}
      <div style={{ display: 'flex', gap: '0.45rem', justifyContent: 'center' }} aria-label="התקדמות בחידות השער">
        {questions.map((q, i) => (
          <span
            key={q.id}
            style={{
              height: 10,
              width: i === step ? 28 : 12,
              borderRadius: 999,
              background: i < step ? '#10B981' : i === step ? '#F59E0B' : '#CBD5E1',
              transition: 'all 0.25s ease',
            }}
          />
        ))}
      </div>

      <div className="game-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <span className="pill-badge" style={{ background: '#CCFBF1', color: '#0F766E' }}>
            {currentQ.kindLabelHe}
          </span>
          <FrenchSupportPill
            student={student}
            frKey={currentQ.frKey}
            writtenFr={currentQ.writtenFr}
            label="עזר בצרפתית"
            compact
          />
        </div>

        {currentQ.contextNikud && (
          <div
            className="nikud-text"
            style={{
              background: '#FFFBEB',
              border: '2px solid #FDE68A',
              borderRadius: 14,
              padding: '0.9rem 1.05rem',
              marginBottom: '0.95rem',
              fontSize: 'clamp(1.12rem, 1rem + 0.5vw, 1.38rem)',
              lineHeight: 1.75,
              color: '#1E293B',
            }}
          >
            {currentQ.contextNikud}
          </div>
        )}

        <h2 className="nikud-text" style={{ fontSize: '1.22rem', color: 'var(--teal-dark)', marginBottom: '0.35rem' }}>
          {currentQ.promptNikud}
        </h2>
        {currentQ.hintHe && (
          <p style={{ margin: '0 0 0.85rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            {currentQ.hintHe}
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.8rem' }}>
          {currentQ.options.map((opt, idx) => {
            const isCorrectOpt = idx === currentQ.correctIndex;
            const isPicked = idx === pickedIdx;
            return (
              <button
                key={`${currentQ.id}-${idx}`}
                type="button"
                disabled={answered}
                className="btn-soft nikud-text"
                onClick={() => handlePick(idx)}
                style={{
                  justifyContent: 'space-between',
                  padding: '0.85rem 1rem',
                  fontSize: '1.08rem',
                  textAlign: 'right',
                  borderColor:
                    answered && isCorrectOpt
                      ? '#16A34A'
                      : answered && isPicked && !isCorrectOpt
                        ? '#F59E0B'
                        : undefined,
                  background:
                    answered && isCorrectOpt
                      ? '#DCFCE7'
                      : answered && isPicked && !isCorrectOpt
                        ? '#FEF3C7'
                        : undefined,
                }}
              >
                <span>{opt}</span>
                {answered && isCorrectOpt && <CheckCircle2 size={18} color="#16A34A" />}
              </button>
            );
          })}
        </div>

        {answered && (
          <div
            className="anim-pop"
            style={{
              marginTop: '1rem',
              padding: '0.85rem 1rem',
              borderRadius: 14,
              background: isCurrentRight ? '#DCFCE7' : '#FFFBEB',
              border: `2px solid ${isCurrentRight ? '#86EFAC' : '#FDE68A'}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <span style={{ fontWeight: 800, color: isCurrentRight ? '#166534' : '#92400E' }}>
              {isCurrentRight
                ? 'יופי! תשובה מדויקת ✨'
                : `כמעט! התשובה המדויקת מודגשת בירוק — ממשיכים קדימה!`}
            </span>
            <button type="button" className="btn-primary" onClick={handleAdvance}>
              {step + 1 < questions.length ? 'לַחִידָה הַבָּאָה ←' : 'לְפְתִיחַת הַשַּׁעַר 🔑'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
