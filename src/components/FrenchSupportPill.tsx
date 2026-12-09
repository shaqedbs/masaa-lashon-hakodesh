import React, { useState } from 'react';
import { HelpCircle, Volume2 } from 'lucide-react';
import type { StudentProfile } from '../types/models';
import { getScaffoldingPolicy } from '../services/adaptiveEngine';
import { playFrenchAudio } from '../services/speechEngine';

interface FrenchSupportPillProps {
  student: StudentProfile;
  frKey?: string;
  writtenFr?: string;
  isQuiz?: boolean;
  label?: string;
  compact?: boolean;
}

/**
 * מציג תמיכה בצרפתית המותאמת במדויק ליכולת הקריאה בצרפתית:
 * - תלמיד משמיעה בלבד ('spoken_only'): מקבל כפתור שמע צרפתי נקי ללא טקסט כתוב.
 * - תלמיד קורא צרפתית ('reads_french'): מקבל גם טקסט צרפתי (אוטומטית או בלחיצת הצלה) וגם כפתור שמע.
 */
export const FrenchSupportPill: React.FC<FrenchSupportPillProps> = ({
  student,
  frKey = '',
  writtenFr,
  isQuiz = false,
  label = 'הסבר בצרפתית',
  compact = false,
}) => {
  const policy = getScaffoldingPolicy(student, isQuiz);
  const [revealed, setRevealed] = useState(policy.showWrittenFrenchByDefault);

  if (isQuiz || (!policy.allowFrenchAudioHint && !policy.allowWrittenFrenchLifeline)) {
    return null;
  }

  const isReadsFrench = student.frenchLiteracy === 'reads_french';

  // Spoken-only mode: audio button ONLY (no written French!)
  if (!isReadsFrench) {
    return (
      <button
        type="button"
        className="btn-soft"
        onClick={() => void playFrenchAudio(frKey, student.audioPrefs, writtenFr)}
        style={{
          background: '#F0F9FF',
          borderColor: '#BAE6FD',
          color: '#0369A1',
          padding: compact ? '0.35rem 0.7rem' : '0.45rem 0.9rem',
          fontSize: compact ? '0.84rem' : '0.9rem',
        }}
      >
        <Volume2 size={16} aria-hidden="true" />
        <span>🇫🇷 {label} (שמיעה)</span>
      </button>
    );
  }

  // Reads French mode: if revealed (by default at low stations or after clicking lifeline) show written + audio button
  if (!revealed) {
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn-soft"
          onClick={() => setRevealed(true)}
          style={{
            background: '#F0F9FF',
            borderColor: '#BAE6FD',
            color: '#0369A1',
            padding: compact ? '0.35rem 0.7rem' : '0.45rem 0.9rem',
            fontSize: '0.86rem',
          }}
        >
          <HelpCircle size={15} aria-hidden="true" />
          רמז בצרפתית (כתוב + שמע)
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        flexWrap: 'wrap',
        background: '#F0F9FF',
        border: '1.5px solid #BAE6FD',
        borderRadius: 12,
        padding: compact ? '0.35rem 0.7rem' : '0.5rem 0.85rem',
        fontSize: '0.9rem',
        color: '#0369A1',
      }}
    >
      {writtenFr && (
        <span dir="ltr" style={{ fontWeight: 600 }}>
          🇫🇷 {writtenFr}
        </span>
      )}
      <button
        type="button"
        onClick={() => void playFrenchAudio(frKey, student.audioPrefs, writtenFr)}
        aria-label="האזן להסבר בצרפתית"
        style={{
          minBlockSize: 30,
          minInlineSize: 30,
          borderRadius: 8,
          border: '1px solid #7DD3FC',
          background: '#FFFFFF',
          color: '#0369A1',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.25rem',
          padding: '0.2rem 0.5rem',
          fontWeight: 700,
          fontSize: '0.8rem',
        }}
      >
        <Volume2 size={14} aria-hidden="true" />
        שמע
      </button>
    </div>
  );
};
