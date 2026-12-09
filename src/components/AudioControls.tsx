import React, { useId, useRef } from 'react';
import { Volume2, VolumeX, Gauge, X } from 'lucide-react';
import type { AudioPrefs } from '../types/models';

interface AudioControlsProps {
  prefs: AudioPrefs;
  onChange: (next: AudioPrefs) => void;
  compact?: boolean;
  popoverMode?: boolean;
}

export const AudioControls: React.FC<AudioControlsProps> = ({
  prefs,
  onChange,
  compact = false,
  popoverMode = false,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const controlsBody = (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '0.55rem',
        background: '#F8F5EC',
        border: '1.5px solid var(--border-subtle)',
        borderRadius: '14px',
        padding: compact && !popoverMode ? '0.35rem 0.6rem' : '0.65rem 0.9rem',
        fontSize: '0.86rem',
      }}
      role="group"
      aria-label="הגדרות קול והקראה"
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 700, color: 'var(--teal-ink)' }}>
        <Volume2 size={16} aria-hidden="true" />
        {(!compact || popoverMode) && 'קצב וגוון קול:'}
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
              minBlockSize: '32px',
              minInlineSize: 'auto',
              padding: '0.22rem 0.6rem',
              borderRadius: '8px',
              border: prefs.speed === opt.val ? '1.5px solid var(--teal-primary)' : '1px solid var(--border-subtle)',
              background: prefs.speed === opt.val ? 'var(--teal-soft)' : '#FFFFFF',
              color: prefs.speed === opt.val ? 'var(--teal-dark)' : 'var(--text-muted)',
              fontWeight: prefs.speed === opt.val ? 700 : 500,
              fontSize: '0.82rem',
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
              minBlockSize: '32px',
              minInlineSize: 'auto',
              padding: '0.22rem 0.6rem',
              borderRadius: '8px',
              border: prefs.voiceTone === t.val ? '1.5px solid #D97706' : '1px solid var(--border-subtle)',
              background: prefs.voiceTone === t.val ? '#FEF3C7' : '#FFFFFF',
              color: prefs.voiceTone === t.val ? '#92400E' : 'var(--text-muted)',
              fontWeight: prefs.voiceTone === t.val ? 700 : 500,
              fontSize: '0.82rem',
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
          minBlockSize: '32px',
          minInlineSize: 'auto',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.25rem',
          padding: '0.22rem 0.65rem',
          borderRadius: '8px',
          border: prefs.quietMode ? '1.5px solid #DC2626' : '1px solid var(--border-subtle)',
          background: prefs.quietMode ? '#FEE2E2' : '#FFFFFF',
          color: prefs.quietMode ? '#991B1B' : 'var(--text-muted)',
          fontWeight: 600,
          fontSize: '0.82rem',
        }}
        title="מצב שקט לכיתה (ללא הפעלה אוטומטית של שמע)"
      >
        <VolumeX size={14} aria-hidden="true" />
        {prefs.quietMode ? 'מצב שקט פעיל' : 'מצב שקט'}
      </button>
    </div>
  );

  if (!popoverMode) {
    return controlsBody;
  }

  return (
    <>
      <button
        type="button"
        className="btn-soft"
        onClick={() => {
          if (dialogRef.current && !dialogRef.current.open) {
            dialogRef.current.showModal();
          }
        }}
        style={{
          padding: '0.35rem 0.7rem',
          fontSize: '0.82rem',
          borderRadius: 12,
          minBlockSize: 36,
        }}
        aria-label="פתח הגדרות קול והקראה"
      >
        {prefs.quietMode ? <VolumeX size={16} color="#DC2626" aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
        <span>{prefs.quietMode ? 'שקט' : 'קול'}</span>
      </button>

      <dialog ref={dialogRef} closedby="any" aria-labelledby={titleId}>
        <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h1 id={titleId} style={{ fontSize: '1.2rem', margin: 0, color: 'var(--teal-dark)' }}>
              🔊 הגדרות קול והקראה
            </h1>
            <button
              type="button"
              className="btn-soft"
              style={{ padding: '0.3rem 0.6rem', fontSize: '0.82rem' }}
              onClick={() => dialogRef.current?.close()}
              aria-label="סגור"
            >
              <X size={15} aria-hidden="true" />
              סגור
            </button>
          </div>
          {controlsBody}
        </div>
      </dialog>
    </>
  );
};
