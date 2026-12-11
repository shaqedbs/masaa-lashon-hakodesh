import React from 'react';
import { Gauge } from 'lucide-react';
import type { AudioPrefs } from '../types/models';
import { AUDIO_SPEED_EVENT, AUDIO_SPEED_OPTIONS, normalizeSpeed } from '../utils/audioSpeed';

/**
 * בורר מהירות הקראה קומפקטי ובולט, להצבה ליד כפתורי ה-🔊.
 * שומר את הבחירה בפרופיל התלמיד דרך אירוע שהאפליקציה הראשית מאזינה לו.
 */
export const InlineSpeedPicker: React.FC<{ prefs: AudioPrefs }> = ({ prefs }) => {
  const current = normalizeSpeed(prefs.speed);
  return (
    <div
      role="group"
      aria-label="מהירות הקראה"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.25rem',
        flexWrap: 'wrap',
        background: '#FFFBEB',
        border: '1.5px solid #FCD34D',
        borderRadius: 14,
        padding: '0.2rem 0.4rem',
      }}
    >
      <Gauge size={15} aria-hidden="true" color="#92400E" />
      {AUDIO_SPEED_OPTIONS.map((o) => {
        const active = o.val === current;
        return (
          <button
            key={o.val}
            type="button"
            aria-pressed={active}
            title={`מהירות: ${o.label}`}
            onClick={() =>
              window.dispatchEvent(new CustomEvent(AUDIO_SPEED_EVENT, { detail: { speed: o.val } }))
            }
            style={{
              minBlockSize: 36,
              minInlineSize: 'auto',
              padding: '0.2rem 0.5rem',
              borderRadius: 10,
              border: active ? '2px solid #D97706' : '1px solid var(--border-subtle)',
              background: active ? '#FEF3C7' : '#FFFFFF',
              color: active ? '#92400E' : 'var(--text-muted)',
              fontWeight: active ? 800 : 500,
              fontSize: '0.8rem',
            }}
          >
            <span aria-hidden="true">{o.short} </span>
            {o.label}
          </button>
        );
      })}
    </div>
  );
};
