import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import type { StudentProfile } from '../../types/models';
import { getEncouragingRetryMessage, getSuccessMessage } from '../../utils/retryFeedback';
import { HoopoeMascot } from '../HoopoeMascot';
import { FrenchSupportPill } from '../FrenchSupportPill';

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
  const [solved, setSolved] = useState(false);
  const [wrongOpts, setWrongOpts] = useState<string[]>([]);
  const [hadError, setHadError] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const [retryBanner, setRetryBanner] = useState<string | null>(null);
  const [firstTryScore, setFirstTryScore] = useState(0);

  if (openItems.length === 0) {
    return (
      <div className="game-card" style={{ textAlign: 'center', padding: '2rem' }}>
        <HoopoeMascot
          mood="happy"
          size={96}
          message="כָּל הַכָּבוֹד! תֵּיבַת הַתִּקּוּנִים שֶׁלְּךָ רֵיקָה — הַכֹּל תֻּקַּן בְּהַצְלָחָה!"
        />
        <button type="button" className="btn-primary" onClick={onExit} style={{ marginTop: '1rem' }}>
          חזרה למפה
        </button>
      </div>
    );
  }

  const item = openItems[step];
  const options = Array.from(new Set([item.expectedNikud, item.givenAnswer])).sort();

  const handleChoose = (opt: string) => {
    if (solved || wrongOpts.includes(opt)) return;
    if (opt === item.expectedNikud) {
      setSolved(true);
      setRetryBanner(null);
      setResolvedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
      if (!hadError) {
        setFirstTryScore((c) => c + 1);
      }
      return;
    }

    const nextAttempt = attemptCount + 1;
    setWrongOpts((prev) => [...prev, opt]);
    setHadError(true);
    setAttemptCount(nextAttempt);
    setRetryBanner(getEncouragingRetryMessage(nextAttempt, student.gender, 'choice'));
  };

  const handleNext = () => {
    if (step + 1 < openItems.length) {
      setStep(step + 1);
      setSolved(false);
      setWrongOpts([]);
      setHadError(false);
      setAttemptCount(0);
      setRetryBanner(null);
    } else {
      const acc = Math.round((firstTryScore / openItems.length) * 100);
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

        <div
          style={{
            margin: '1rem 0',
            padding: '1rem',
            borderRadius: 14,
            background: '#FFFBEB',
            border: '1.5px solid #FDE68A',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.45rem',
          }}
        >
          <div className="nikud-text" style={{ fontSize: '1.3rem', fontWeight: 700 }}>
            {item.promptNikud}
          </div>
          {item.meaningHe && <div style={{ color: '#92400E' }}>💡 {item.meaningHe}</div>}
          {item.meaningFr && (
            <div>
              <FrenchSupportPill
                student={student}
                frKey={`err_${item.itemId}`}
                writtenFr={item.meaningFr}
                label="תרגום ועזרה בצרפתית"
                compact
              />
            </div>
          )}
        </div>

        <div className="options-grid">
          {options.map((opt) => {
            const isCorrect = opt === item.expectedNikud;
            const isWrongPicked = wrongOpts.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                disabled={solved || isWrongPicked}
                onClick={() => handleChoose(opt)}
                className="nikud-text"
                style={{
                  padding: '0.9rem 1rem',
                  borderRadius: 16,
                  border: `2px solid ${
                    solved && isCorrect ? '#16A34A' : isWrongPicked ? '#DC2626' : 'var(--border-subtle)'
                  }`,
                  background: solved && isCorrect ? '#DCFCE7' : isWrongPicked ? '#FEE2E2' : '#FFFFFF',
                  opacity: isWrongPicked && !solved ? 0.68 : 1,
                  fontSize: '1.2rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                }}
              >
                <span>{opt}</span>
                {solved && isCorrect && <CheckCircle2 size={18} color="#16A34A" />}
                {isWrongPicked && !isCorrect && <XCircle size={18} color="#DC2626" />}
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
            <HoopoeMascot mood="encouraging" size={52} message={retryBanner} />
          </div>
        )}

        {solved && (
          <div
            className="anim-pop"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.65rem',
              marginTop: '1rem',
              padding: '0.85rem 1rem',
              borderRadius: 14,
              background: '#DCFCE7',
              border: '2px solid #86EFAC',
            }}
          >
            <span style={{ fontWeight: 800, color: '#166534' }}>
              {getSuccessMessage(student.gender, !hadError)}
            </span>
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
