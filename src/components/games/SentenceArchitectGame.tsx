import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Volume2, XCircle } from 'lucide-react';
import type { ErrorEntry, StudentProfile } from '../../types/models';
import { SENTENCE_BANK } from '../../data/sentenceBank';
import { playItemAudio, stopSpeech } from '../../services/speechEngine';
import { HoopoeMascot } from '../HoopoeMascot';
import { FrenchSupportPill } from '../FrenchSupportPill';

interface SentenceArchitectGameProps {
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

export const SentenceArchitectGame: React.FC<SentenceArchitectGameProps> = ({
  student,
  onExit,
  onFinishRound,
}) => {
  const roundItems = useMemo(() => {
    const filtered = SENTENCE_BANK.filter((s) => Math.abs(s.level - student.currentStation) <= 2);
    return (filtered.length >= 5 ? filtered : SENTENCE_BANK).slice(0, 5);
  }, [student.currentStation]);

  const [index, setIndex] = useState(0);
  const [chosenTiles, setChosenTiles] = useState<string[]>([]);
  const [checkedStatus, setCheckedStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState<
    Omit<ErrorEntry, 'id' | 'timestamp' | 'nextReviewAt' | 'attempts' | 'resolved'>[]
  >([]);

  const item = roundItems[index];

  const allAvailableTiles = useMemo(() => {
    const combined = [...item.wordTilesNikud, ...(item.distractorTilesNikud || [])];
    return shuffle(combined.map((t, i) => ({ key: `${item.id}-${i}-${t}`, text: t })));
  }, [item]);

  const handleAddTile = (text: string) => {
    if (checkedStatus !== 'idle') return;
    setChosenTiles((prev) => [...prev, text]);
  };

  const handleRemoveChosenAt = (idx: number) => {
    if (checkedStatus !== 'idle') return;
    setChosenTiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCheck = () => {
    const built = chosenTiles.join(' ').trim();
    const target = item.wordTilesNikud.join(' ').trim();
    const isRight = built === target;
    if (isRight) {
      setCheckedStatus('correct');
      setCorrectCount((c) => c + 1);
    } else {
      setCheckedStatus('wrong');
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
    if (!student.audioPrefs.quietMode) {
      void playItemAudio(item.id, student.audioPrefs, item.speechText);
    }
  };

  const handleNext = () => {
    stopSpeech();
    if (index + 1 < roundItems.length) {
      setIndex(index + 1);
      setChosenTiles([]);
      setCheckedStatus('idle');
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
        <div className="pill-badge" style={{ background: '#DCFCE7', color: '#166534' }}>
          🧱 בנאי המשפטים • משפט {index + 1}/{roundItems.length}
        </div>
      </div>

      <div className="game-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <h2 className="nikud-text" style={{ fontSize: '1.25rem', color: 'var(--teal-dark)' }}>{item.promptHe}</h2>
            <FrenchSupportPill
              key={`sp-${item.id}`}
              student={student}
              frKey={item.id}
              writtenFr={item.promptFr || item.explanationFr}
              label="רמז בצרפתית"
              compact
            />
          </div>
          <button
            type="button"
            className="btn-gold"
            onClick={() => void playItemAudio(item.id, student.audioPrefs, item.speechText)}
          >
            <Volume2 size={18} aria-hidden="true" />
            שמע משפט מטרה
          </button>
        </div>

        {/* Construction Zone */}
        <div
          style={{
            minHeight: 74,
            background: '#FFFBEB',
            border: `2px dashed ${checkedStatus === 'correct' ? '#16A34A' : checkedStatus === 'wrong' ? '#DC2626' : '#F59E0B'}`,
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
            <span style={{ color: '#92400E', fontSize: '0.94rem' }}>הקש על אבני המילים למטה כדי להרכיב את המשפט...</span>
          ) : (
            chosenTiles.map((tile, idx) => (
              <button
                key={`${idx}-${tile}`}
                type="button"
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
            const disabled = usedCount >= totalInPool || checkedStatus !== 'idle';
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

        {checkedStatus === 'idle' ? (
          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-soft" onClick={() => setChosenTiles([])}>
              <RotateCcw size={16} aria-hidden="true" />
              נקה
            </button>
            <button type="button" className="btn-primary" disabled={chosenTiles.length === 0} onClick={handleCheck}>
              בְּדֹק מִשְׁפָּט ✓
            </button>
          </div>
        ) : (
          <div className="anim-pop" style={{ padding: '1rem', borderRadius: 16, background: checkedStatus === 'correct' ? '#F0FDF4' : '#FEF2F2', border: `1.5px solid ${checkedStatus === 'correct' ? '#86EFAC' : '#FECACA'}`, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: checkedStatus === 'correct' ? '#166534' : '#991B1B' }}>
              {checkedStatus === 'correct' ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
              {checkedStatus === 'correct' ? 'מִשְׁפָּט יִשְׂרְאֵלִי מֻשְׁלָם!' : `כִּמְעַט! הַמִּשְׁפָּט הַתַּקִּין הוּא: "${item.targetSentenceNikud}"`}
            </div>
            <HoopoeMascot
              mood={checkedStatus === 'correct' ? 'happy' : 'encouraging'}
              size={58}
              message={item.explanationHe}
            />
            <div>
              <FrenchSupportPill
                key={`sf-${item.id}`}
                student={student}
                frKey={item.id}
                writtenFr={item.explanationFr}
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
