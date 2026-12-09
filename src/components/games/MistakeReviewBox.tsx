import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import type { StudentProfile } from '../../types/models';
import { HoopoeMascot } from '../HoopoeMascot';

interface MistakeReviewBoxProps {
  student: StudentProfile;
  onExit: () => void;
  onResolveMistakes: (resolvedIds: string[], accuracyPercent: number) => void;
}

export const MistakeReviewBox: React.FC<MistakeReviewBoxProps> = ({
  student,
  onExit,
  onResolveMistakes,
}) => {
  const openItems = useMemo(
    () => student.errorLog.filter((e) => !e.resolved).slice(0, 5),
    [student.errorLog]
  );
  const [step, setStep] = useState(0);
  const [resolvedIds, setResolvedIds] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);

  if (openItems.length === 0) {
    return (
      <div className="game-card" style={{ textAlign: 'center', padding: '2rem' }}>
        <HoopoeMascot mood="happy" size={96} message="כָּל הַכָּבוֹד! תֵּיבַת הַתִּקּוּנִים שֶׁלְּךָ רֵיקָה — הַכֹּל תֻּקַּן בְּהַצְלָחָה!" />
        <button type="button" className="btn-primary" onClick={onExit} style={{ marginTop: '1rem' }}>
          חזרה למפה
        </button>
      </div>
    );
  }

  const item = openItems[step];
  const options = [item.expectedNikud, item.givenAnswer].sort();

  const handleChoose = (opt: string) => {
    if (picked) return;
    setPicked(opt);
    if (opt === item.expectedNikud) {
      setResolvedIds((prev) => [...prev, item.id]);
    }
  };

  const handleNext = () => {
    if (step + 1 < openItems.length) {
      setStep(step + 1);
      setPicked(null);
    } else {
      const acc = Math.round((resolvedIds.length / openItems.length) * 100);
      onResolveMistakes(resolvedIds, acc);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button type="button" className="btn-soft" onClick={onExit}>
          <ArrowRight size={17} aria-hidden="true" />
          חזרה למפה
        </button>
        <div className="pill-badge" style={{ background: '#FFEDD5', color: '#9A3412' }}>
          📦 תיבת ההתמדה והתיקונים ({step + 1}/{openItems.length})
        </div>
      </div>

      <div className="game-card">
        <HoopoeMascot
          mood="encouraging"
          size={64}
          message="טָעוּת הִיא מַתָּנָה לַלְּמִידָה! בּוֹא נְתַקֵּן אוֹתָהּ יַחַד וְתִזְכֶּה בְּבוֹנוּס אַלּוּף הַתִּקּוּנִים!"
        />

        <div style={{ margin: '1rem 0', padding: '1rem', borderRadius: 14, background: '#FFFBEB', border: '1.5px solid #FDE68A' }}>
          <div className="nikud-text" style={{ fontSize: '1.3rem', fontWeight: 700 }}>{item.promptNikud}</div>
          {item.meaningHe && <div style={{ color: '#92400E', marginTop: '0.3rem' }}>💡 {item.meaningHe}</div>}
        </div>

        <div className="options-grid">
          {options.map((opt) => {
            const isCorrect = opt === item.expectedNikud;
            return (
              <button
                key={opt}
                type="button"
                disabled={picked !== null}
                onClick={() => handleChoose(opt)}
                className="nikud-text"
                style={{
                  padding: '0.9rem 1rem',
                  borderRadius: 16,
                  border: `2px solid ${picked ? (isCorrect ? '#16A34A' : '#DC2626') : 'var(--border-subtle)'}`,
                  background: picked ? (isCorrect ? '#DCFCE7' : '#FEE2E2') : '#FFFFFF',
                  fontSize: '1.2rem',
                  fontWeight: 700,
                }}
              >
                {opt} {picked && isCorrect && <CheckCircle2 size={18} style={{ verticalAlign: 'middle' }} />}
              </button>
            );
          })}
        </div>

        {picked && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" className="btn-gold" onClick={handleNext}>
              <Sparkles size={17} aria-hidden="true" />
              {step + 1 < openItems.length ? 'לַתִּקּוּן הַבָּא ←' : 'קַבֵּל בּוֹנוּס אַלּוּף הַתִּקּוּנִים! 🪙'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
