import React from 'react';
import { Volume2, VolumeX, Gauge } from 'lucide-react';
import type { AudioPrefs } from '../types/models';

interface AudioControlsProps {
  prefs: AudioPrefs;
  onChange: (next: AudioPrefs) => void;
  compact?: boolean;
}

export const AudioControls: React.FC<AudioControlsProps> = ({ prefs, onChange, compact = false }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '0.5rem',
        background: '#F8F5EC',
        border: '1.5px solid var(--border-subtle)',
        borderRadius: '14px',
        padding: compact ? '0.35rem 0.6rem' : '0.5rem 0.85rem',
        fontSize: '0.84rem',
      }}
      role="group"
      aria-label="הגדרות קול והקראה"
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 700, color: 'var(--teal-ink)' }}>
        <Volume2 size={16} aria-hidden="true" />
        {!compact && 'הגדרות קול:'}
      </span>

      {/* Speed selector */}
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
        <Gauge size={14} aria-hidden="true" color="#475569" />
        {(
          [
            { val: 0.82, label: 'איטי' },
            { val: 0.95, label: 'רגיל' },
            { val: 1.12, label: 'קצבי' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.val}
            type="button"
            onClick={() => onChange({ ...prefs, speed: opt.val })}
            style={{
              minBlockSize: '30px',
              minInlineSize: 'auto',
              padding: '0.2rem 0.55rem',
              borderRadius: '8px',
              border: prefs.speed === opt.val ? '1.5px solid var(--teal-primary)' : '1px solid var(--border-subtle)',
              background: prefs.speed === opt.val ? 'var(--teal-soft)' : '#FFFFFF',
              color: prefs.speed === opt.val ? 'var(--teal-dark)' : 'var(--text-muted)',
              fontWeight: prefs.speed === opt.val ? 700 : 500,
              fontSize: '0.8rem',
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Tone selector */}
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
        {(
          [
            { val: 'clear', label: 'קול צלול' },
            { val: 'warm', label: 'קול חם' },
          ] as const
        ).map((t) => (
          <button
            key={t.val}
            type="button"
            onClick={() => onChange({ ...prefs, voiceTone: t.val })}
            style={{
              minBlockSize: '30px',
              minInlineSize: 'auto',
              padding: '0.2rem 0.55rem',
              borderRadius: '8px',
              border: prefs.voiceTone === t.val ? '1.5px solid #D97706' : '1px solid var(--border-subtle)',
              background: prefs.voiceTone === t.val ? '#FEF3C7' : '#FFFFFF',
              color: prefs.voiceTone === t.val ? '#92400E' : 'var(--text-muted)',
              fontWeight: prefs.voiceTone === t.val ? 700 : 500,
              fontSize: '0.8rem',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Quiet classroom mode toggle */}
      <button
        type="button"
        onClick={() => onChange({ ...prefs, quietMode: !prefs.quietMode })}
        style={{
          minBlockSize: '30px',
          minInlineSize: 'auto',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.25rem',
          padding: '0.2rem 0.6rem',
          borderRadius: '8px',
          border: prefs.quietMode ? '1.5px solid #DC2626' : '1px solid var(--border-subtle)',
          background: prefs.quietMode ? '#FEE2E2' : '#FFFFFF',
          color: prefs.quietMode ? '#991B1B' : 'var(--text-muted)',
          fontWeight: 600,
          fontSize: '0.8rem',
        }}
        title="מצב שקט לכיתה (ללא הפעלה אוטומטית של שמע)"
      >
        <VolumeX size={14} aria-hidden="true" />
        {prefs.quietMode ? 'מצב שקט פעיל' : 'מצב שקט'}
      </button>
    </div>
  );
};
