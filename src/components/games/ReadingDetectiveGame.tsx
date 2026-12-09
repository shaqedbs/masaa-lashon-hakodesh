import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Volume2, XCircle } from 'lucide-react';
import type { ErrorEntry, StudentProfile } from '../../types/models';
import { READING_DETECTIVE_BANK, type ReadingDetectiveItem } from '../../data/readingDetectiveBank';
import { playItemAudio, stopSpeech } from '../../services/speechEngine';
import { HoopoeMascot } from '../HoopoeMascot';
import { FrenchSupportPill } from '../FrenchSupportPill';

interface ReadingDetectiveGameProps {
  student: StudentProfile;
  onExit: () => void;
  onFinishRound: (result: {
    accuracyPercent: number;
    itemLevel: number;
    mistakes: Omit<ErrorEntry, 'id' | 'timestamp' | 'nextReviewAt' | 'attempts' | 'resolved'>[];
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
  onExit,
  onFinishRound,
}) => {
  const roundItems = useMemo(() => {
    const nearLevel = READING_DETECTIVE_BANK.filter(
      (item) => Math.abs(item.level - student.currentStation) <= 2
    );
    const pool = nearLevel.length >= 6 ? nearLevel : READING_DETECTIVE_BANK;
    return shuffle(pool).slice(0, 6);
  }, [student.currentStation]);

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState<
    Omit<ErrorEntry, 'id' | 'timestamp' | 'nextReviewAt' | 'attempts' | 'resolved'>[]
  >([]);

  const item: ReadingDetectiveItem = roundItems[index];

  const options = useMemo(() => {
    return shuffle([item.targetNikud, ...item.distractorsNikud]);
  }, [item]);

  const handleChoose = (opt: string) => {
    if (selected !== null) return;
    setSelected(opt);
    const isRight = opt === item.targetNikud;
    if (isRight) {
      setCorrectCount((c) => c + 1);
    } else {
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
    if (!student.audioPrefs.quietMode) {
      void playItemAudio(`${item.id}_sent`, student.audioPrefs);
    }
  };

  const handleNext = () => {
    stopSpeech();
    if (index + 1 < roundItems.length) {
      setIndex(index + 1);
      setSelected(null);
    } else {
      const accuracy = Math.round((correctCount / roundItems.length) * 100);
      onFinishRound({
        accuracyPercent: accuracy,
        itemLevel: item.level,
        mistakes,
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
        <div className="pill-badge" style={{ background: '#CCFBF1', color: '#0F766E' }}>
          🔍 בלש הקריאה • שאלה {index + 1} מתוך {roundItems.length}
        </div>
      </div>

      <div className="game-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <h2 style={{ fontSize: '1.25rem', color: 'var(--teal-dark)' }}>הַאֲזֵן לַמִּלָּה וּבְחַר אֶת הַכְּתִיב הַמְּדֻיָּק:</h2>
            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-muted)' }}>
              {item.meaningHe}
            </p>
            <FrenchSupportPill
              key={`fr-${item.id}`}
              student={student}
              frKey={item.id}
              writtenFr={item.meaningFr}
              label="משמעות בצרפתית"
              compact
            />
          </div>
          <button
            type="button"
            className="btn-gold"
            onClick={() => void playItemAudio(item.id, student.audioPrefs, item.speechText)}
          >
            <Volume2 size={18} aria-hidden="true" />
            הַשְׁמַע מִלָּה
          </button>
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
          <div className="nikud-text" style={{ fontSize: 'clamp(1.25rem, 1.05rem + 0.8vw, 1.7rem)', fontWeight: 700, color: '#1E293B' }}>
            {selected ? item.sentenceNikud.replace('___', item.targetNikud) : item.sentenceNikud}
          </div>
        </div>

        {/* Options */}
        <div className="options-grid">
          {options.map((opt) => {
            const isCorrect = opt === item.targetNikud;
            const isPicked = opt === selected;
            let borderColor = 'var(--border-subtle)';
            let bg = '#FFFFFF';
            if (selected) {
              if (isCorrect) {
                borderColor = '#16A34A';
                bg = '#DCFCE7';
              } else if (isPicked) {
                borderColor = '#DC2626';
                bg = '#FEE2E2';
              }
            }
            return (
              <button
                key={opt}
                type="button"
                disabled={selected !== null}
                onClick={() => handleChoose(opt)}
                className="nikud-word-big"
                style={{
                  padding: '0.9rem',
                  borderRadius: 18,
                  border: `2.5px solid ${borderColor}`,
                  background: bg,
                  color: 'var(--text-ink)',
                  opacity: 1,
                  boxShadow: selected ? 'none' : '0 3px 0 var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                }}
              >
                <span>{opt}</span>
                {selected && isCorrect && <CheckCircle2 size={22} color="#16A34A" />}
                {selected && isPicked && !isCorrect && <XCircle size={22} color="#DC2626" />}
              </button>
            );
          })}
        </div>

        {selected && (
          <div className="anim-pop" style={{ marginTop: '1.15rem', padding: '1rem', borderRadius: 16, background: '#F8FAFC', border: '1.5px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <HoopoeMascot
              mood={selected === item.targetNikud ? 'happy' : 'encouraging'}
              size={64}
              message={item.tipHe}
            />
            <div>
              <FrenchSupportPill
                key={`tip-${item.id}`}
                student={student}
                frKey={`${item.id}_tip`}
                writtenFr={item.tipFr}
                label="הסבר דקדוקי בצרפתית"
                compact
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn-soft"
                onClick={() => void playItemAudio(`${item.id}_sent`, student.audioPrefs)}
              >
                <Volume2 size={16} aria-hidden="true" />
                שמע את המשפט המלא
              </button>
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
