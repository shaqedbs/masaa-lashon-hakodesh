import React from 'react';

export type HoopoeMood = 'idle' | 'happy' | 'thinking' | 'encouraging';

interface HoopoeMascotProps {
  mood?: HoopoeMood;
  size?: number;
  message?: string;
  animate?: boolean;
}

export const HoopoeMascot: React.FC<HoopoeMascotProps> = ({
  mood = 'idle',
  size = 96,
  message,
  animate = true,
}) => {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
      <div
        className={animate ? 'anim-bob' : undefined}
        style={{
          width: size,
          height: size,
          flexShrink: 0,
          filter: 'drop-shadow(0 6px 12px rgba(217, 119, 6, 0.18))',
        }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 128 128" width={size} height={size}>
          <defs>
            <linearGradient id="hoopoeBody" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
            <linearGradient id="crestGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>

          {/* Soft aura */}
          <circle cx="64" cy="70" r="48" fill="#FEF3C7" opacity="0.55" />

          {/* Hoopoe fan crest */}
          <path
            d="M42 44 C34 22, 48 16, 54 32 C58 14, 71 14, 69 32 C76 17, 90 22, 84 44 Z"
            fill="url(#crestGrad)"
            stroke="#78350F"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="44" cy="23" r="3.4" fill="#1E293B" />
          <circle cx="62" cy="18" r="3.4" fill="#1E293B" />
          <circle cx="81" cy="23" r="3.4" fill="#1E293B" />

          {/* Body */}
          <ellipse cx="64" cy="76" rx="28" ry="29" fill="url(#hoopoeBody)" />
          <ellipse cx="64" cy="84" rx="19" ry="18" fill="#FFFBEB" />

          {/* Iconic striped wings */}
          <g transform={mood === 'happy' ? 'rotate(-14 38 72)' : undefined}>
            <path d="M37 64 Q22 78 39 95 Q45 82 43 66 Z" fill="#1E293B" />
            <path d="M35 72 Q30 78 39 85" stroke="#FFFBF2" strokeWidth="3.2" fill="none" strokeLinecap="round" />
            <path d="M37 80 Q34 85 40 90" stroke="#FFFBF2" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>
          <g transform={mood === 'happy' ? 'rotate(14 90 72)' : undefined}>
            <path d="M91 64 Q106 78 89 95 Q83 82 85 66 Z" fill="#1E293B" />
            <path d="M93 72 Q98 78 89 85" stroke="#FFFBF2" strokeWidth="3.2" fill="none" strokeLinecap="round" />
            <path d="M91 80 Q94 85 88 90" stroke="#FFFBF2" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>

          {/* Head */}
          <circle cx="64" cy="52" r="20" fill="#FCD34D" stroke="#D97706" strokeWidth="1.5" />

          {/* Eyes based on mood */}
          {mood === 'happy' ? (
            <>
              <path d="M52 51 Q56 46 60 51" stroke="#0F172A" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M68 51 Q72 46 76 51" stroke="#0F172A" strokeWidth="3" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="56" cy="50" r="4" fill="#0F172A" />
              <circle cx="57.4" cy="48.5" r="1.4" fill="#FFFFFF" />
              <circle cx="72" cy="50" r="4" fill="#0F172A" />
              <circle cx="73.4" cy="48.5" r="1.4" fill="#FFFFFF" />
            </>
          )}

          {/* Rosy cheeks */}
          <circle cx="48" cy="56" r="3.2" fill="#F97316" opacity="0.35" />
          <circle cx="80" cy="56" r="3.2" fill="#F97316" opacity="0.35" />

          {/* Beak */}
          <path d="M60 55 L64 68 L68 55 Z" fill="#78350F" stroke="#451A03" strokeWidth="1.2" strokeLinejoin="round" />

          {/* Thinking bubble star or happy sparkle */}
          {mood === 'thinking' && (
            <text x="90" y="34" fontSize="16" fontWeight="bold" fill="#0F766E">?</text>
          )}
          {mood === 'encouraging' && (
            <path d="M96 30 L98 35 L103 35 L99 38 L100 43 L96 40 L92 43 L93 38 L89 35 L94 35 Z" fill="#F59E0B" />
          )}

          {/* Tiny feet */}
          <path d="M54 103 L52 111 M54 108 L49 111 M54 108 L57 111" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M74 103 L76 111 M74 108 L71 111 M74 108 L79 111" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>

      {message && (
        <div
          style={{
            background: '#FFFFFF',
            border: '2px solid #FDE68A',
            borderRadius: '18px',
            padding: '0.65rem 1rem',
            boxShadow: '0 4px 12px rgba(217, 119, 6, 0.08)',
            flex: 1,
            minWidth: '200px',
            fontSize: '0.96rem',
            lineHeight: 1.55,
            color: '#1E293B',
            fontWeight: 500,
          }}
        >
          {message}
        </div>
      )}
    </div>
  );
};
