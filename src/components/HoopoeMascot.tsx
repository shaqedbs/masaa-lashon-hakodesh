import React from 'react';
import { resolvePublicUrl } from '../services/speechEngine';

export type HoopoeMood = 'idle' | 'happy' | 'thinking' | 'encouraging';

// Real illustrated hoopoe (transparent WebP). 'thinking' reuses the calm 'idle' pose.
const HOOPOE_IMAGES: Record<HoopoeMood, string> = {
  idle: '/images/hoopoe/hoopoe-idle.webp',
  happy: '/images/hoopoe/hoopoe-happy.webp',
  thinking: '/images/hoopoe/hoopoe-idle.webp',
  encouraging: '/images/hoopoe/hoopoe-encouraging.webp',
};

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
        <img
          src={resolvePublicUrl(HOOPOE_IMAGES[mood] || HOOPOE_IMAGES.idle)}
          alt=""
          width={size}
          height={size}
          draggable={false}
          style={{ width: size, height: size, objectFit: 'contain', display: 'block' }}
        />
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
