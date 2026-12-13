import React, { useEffect, useState } from 'react';
import { resolvePublicUrl } from '../services/speechEngine';

export type RashiSceneId =
  | 'scene-library'
  | 'scene-oldcity'
  | 'scene-hula'
  | 'scene-beitmidrash'
  | 'scene-cave'
  | 'scene-galilee';

export type CameraMotion = 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'pan-up';
export type AmbientEffect = 'sparkles' | 'birds' | 'lantern' | 'notes';

interface RashiSceneStageProps {
  sceneId: RashiSceneId;
  cameraMotion?: CameraMotion;
  ambientEffect?: AmbientEffect;
  panelKey?: string | number;
  children?: React.ReactNode;
}

const SCENE_PALETTES: Record<
  RashiSceneId,
  { skyTop: string; skyBot: string; accent: string; ground: string; labelHe: string }
> = {
  'scene-library': {
    skyTop: '#291D14',
    skyBot: '#6B4226',
    accent: '#FBBF24',
    ground: '#3E2723',
    labelHe: 'ספריית גניזת רש״י',
  },
  'scene-oldcity': {
    skyTop: '#7DD3FC',
    skyBot: '#FEF3C7',
    accent: '#F59E0B',
    ground: '#D6B88D',
    labelHe: 'סמטאות ירושלים העתיקה',
  },
  'scene-hula': {
    skyTop: '#38BDF8',
    skyBot: '#BAE6FD',
    accent: '#22C55E',
    ground: '#15803D',
    labelHe: 'שמורת אגם החולה והגליל',
  },
  'scene-beitmidrash': {
    skyTop: '#93C5FD',
    skyBot: '#FEF9C3',
    accent: '#0F766E',
    ground: '#D9B99B',
    labelHe: 'חצר תלמוד התורה',
  },
  'scene-cave': {
    skyTop: '#451A03',
    skyBot: '#B45309',
    accent: '#FDE047',
    ground: '#78350F',
    labelHe: 'מערת הגילוי במדבר יהודה',
  },
  'scene-galilee': {
    skyTop: '#FB923C',
    skyBot: '#FDE68A',
    accent: '#0284C7',
    ground: '#166534',
    labelHe: 'תצפית אל הכנרת והגליל',
  },
};

export const RashiSceneStage: React.FC<RashiSceneStageProps> = ({
  sceneId,
  cameraMotion = 'zoom-in',
  ambientEffect = 'sparkles',
  panelKey,
  children,
}) => {
  const pal = SCENE_PALETTES[sceneId] || SCENE_PALETTES['scene-library'];
  const webpSrc = resolvePublicUrl(`/images/rashi/scenes/${sceneId}.webp`);
  const [webpLoaded, setWebpLoaded] = useState(false);
  const [webpFailed, setWebpFailed] = useState(false);

  useEffect(() => {
    setWebpLoaded(false);
    setWebpFailed(false);
  }, [sceneId]);

  const motionClass = `rashi-motion-${cameraMotion}`;

  return (
    <div
      className="rashi-stage-frame"
      style={{
        background: `linear-gradient(180deg, ${pal.skyTop} 0%, ${pal.skyBot} 100%)`,
      }}
    >
      {/* Animated Motion Backdrop Layer (WebP when available, clean SVG fallback until Stage 4b) */}
      <div
        key={`${sceneId}-${panelKey ?? ''}-${cameraMotion}`}
        className="rashi-scene-enter"
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        {!webpFailed && (
          <img
            src={webpSrc}
            alt=""
            aria-hidden="true"
            className={motionClass}
            onLoad={() => setWebpLoaded(true)}
            onError={() => setWebpFailed(true)}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: webpLoaded ? 1 : 0,
              transition: 'opacity 0.45s ease',
              zIndex: 1,
            }}
          />
        )}

        {(!webpLoaded || webpFailed) && (
          <svg
            viewBox="0 0 960 540"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            className={motionClass}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          >
            <defs>
          <linearGradient id={`grad-${sceneId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.skyTop} />
            <stop offset="72%" stopColor={pal.skyBot} />
            <stop offset="100%" stopColor={pal.ground} />
          </linearGradient>
          <radialGradient id={`glow-${sceneId}`} cx="50%" cy="40%" r="48%">
            <stop offset="0%" stopColor={pal.accent} stopOpacity="0.55" />
            <stop offset="100%" stopColor={pal.accent} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="960" height="540" fill={`url(#grad-${sceneId})`} />
        <ellipse cx="480" cy="215" rx="340" ry="200" fill={`url(#glow-${sceneId})`} />

        {sceneId === 'scene-library' && (
          <g>
            {/* Arched stone beams & wooden bookcases */}
            <path d="M60 540 L60 170 Q480 20 900 170 L900 540" fill="none" stroke="#854D0E" strokeWidth="22" opacity="0.55" />
            <rect x="40" y="90" width="170" height="390" rx="8" fill="#451A03" opacity="0.85" />
            <rect x="750" y="90" width="170" height="390" rx="8" fill="#451A03" opacity="0.85" />
            {[155, 225, 295, 365].map((y) => (
              <g key={y} opacity="0.78">
                <line x1="48" y1={y} x2="202" y2={y} stroke="#B45309" strokeWidth="6" />
                <line x1="758" y1={y} x2="912" y2={y} stroke="#B45309" strokeWidth="6" />
                <rect x="58" y={y - 36} width="18" height="34" rx="2" fill="#991B1B" />
                <rect x="82" y={y - 42} width="22" height="40" rx="2" fill="#0F766E" />
                <rect x="110" y={y - 32} width="20" height="30" rx="2" fill="#D97706" />
                <rect x="770" y={y - 38} width="20" height="36" rx="2" fill="#1E40AF" />
                <rect x="798" y={y - 34} width="24" height="32" rx="2" fill="#92400E" />
              </g>
            ))}
            <rect x="0" y="465" width="960" height="75" fill="#291D14" />
          </g>
        )}

        {sceneId === 'scene-oldcity' && (
          <g>
            <circle cx="800" cy="110" r="46" fill="#FDE047" opacity="0.9" />
            <path d="M0 540 L0 190 L130 190 L130 245 Q190 165 250 245 L250 540 Z" fill="#FDE68A" opacity="0.92" />
            <path d="M680 540 L680 210 L820 210 L820 155 L960 155 L960 540 Z" fill="#F3D6A4" opacity="0.92" />
            <path d="M350 430 Q480 270 610 430 L610 540 L350 540 Z" fill="#E7C99B" opacity="0.7" />
            <rect x="0" y="450" width="960" height="90" fill="#C29B6B" />
          </g>
        )}

        {sceneId === 'scene-hula' && (
          <g>
            <circle cx="820" cy="95" r="42" fill="#FEF08A" />
            <path d="M0 320 L210 185 L430 295 L690 170 L960 285 L960 400 L0 400 Z" fill="#86EFAC" opacity="0.85" />
            <polygon points="360,260 460,150 560,260" fill="#E2E8F0" opacity="0.7" />
            <rect x="0" y="385" width="960" height="155" fill="#0284C7" opacity="0.75" />
            <path d="M0 440 Q240 420 480 440 T960 440 L960 540 L0 540 Z" fill="#15803D" opacity="0.85" />
          </g>
        )}

        {sceneId === 'scene-beitmidrash' && (
          <g>
            <circle cx="150" cy="90" r="40" fill="#FDE047" />
            <rect x="80" y="210" width="800" height="250" rx="16" fill="#FEF3C7" stroke="#D97706" strokeWidth="4" />
            {[220, 380, 540, 700].map((wx) => (
              <path key={wx} d={`M${wx} 390 L${wx} 285 Q${wx + 40} 245 ${wx + 80} 285 L${wx + 80} 390 Z`} fill="#7DD3FC" stroke="#B45309" strokeWidth="4" />
            ))}
            <rect x="0" y="455" width="960" height="85" fill="#B48A5A" />
          </g>
        )}

        {sceneId === 'scene-cave' && (
          <g>
            <path d="M0 0 L960 0 L960 540 L740 540 C780 280, 680 120, 480 120 C280 120, 180 280, 220 540 L0 540 Z" fill="#451A03" opacity="0.88" />
            <ellipse cx="480" cy="340" rx="190" ry="150" fill="#F59E0B" opacity="0.22" />
            <circle cx="290" cy="310" r="14" fill="#FDE047" opacity="0.92" />
            <circle cx="670" cy="310" r="14" fill="#FDE047" opacity="0.92" />
            <rect x="0" y="470" width="960" height="70" fill="#291509" />
          </g>
        )}

        {sceneId === 'scene-galilee' && (
          <g>
            <circle cx="480" cy="230" r="68" fill="#FDE047" opacity="0.9" />
            <path d="M0 300 Q220 220 480 285 Q740 215 960 290 L960 360 L0 360 Z" fill="#334155" opacity="0.45" />
            <rect x="0" y="340" width="960" height="140" fill="#0284C7" opacity="0.85" />
            <path d="M0 445 Q320 410 960 440 L960 540 L0 540 Z" fill="#166534" />
          </g>
        )}
          </svg>
        )}

        {/* Subtle bottom scrim so foreground character & speech bubble stay legible over any WebP scene */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            background:
              'linear-gradient(180deg, rgba(15, 23, 42, 0.08) 0%, rgba(15, 23, 42, 0.14) 48%, rgba(15, 23, 42, 0.5) 100%)',
          }}
        />
      </div>

      {/* Ambient Floating Particles Layer */}
      <div
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none', overflow: 'hidden' }}
      >
        {ambientEffect === 'birds' && (
          <>
            <span className="rashi-float-slow" style={{ position: 'absolute', top: '14%', left: '18%', fontSize: '1.35rem' }}>🕊️</span>
            <span className="rashi-float-delay" style={{ position: 'absolute', top: '20%', left: '34%', fontSize: '1.15rem' }}>🦅</span>
          </>
        )}
        {ambientEffect === 'notes' && (
          <>
            <span className="rashi-float-slow" style={{ position: 'absolute', top: '16%', left: '22%', fontSize: '1.4rem' }}>🎵</span>
            <span className="rashi-float-delay" style={{ position: 'absolute', top: '24%', right: '22%', fontSize: '1.3rem' }}>✨</span>
          </>
        )}
        {(ambientEffect === 'sparkles' || ambientEffect === 'lantern') && (
          <>
            <span className="rashi-float-slow" style={{ position: 'absolute', top: '16%', left: '15%', fontSize: '1.25rem' }}>
              {ambientEffect === 'lantern' ? '🏮' : '✨'}
            </span>
            <span className="rashi-float-delay" style={{ position: 'absolute', top: '22%', right: '18%', fontSize: '1.15rem' }}>
              ✨
            </span>
          </>
        )}
      </div>

      {/* Foreground interactive overlay slot */}
      <div style={{ position: 'relative', zIndex: 3, width: '100%', height: '100%' }}>
        {children}
      </div>

      {/* Location Tag Pill */}
      <span
        style={{
          position: 'absolute',
          top: 10,
          left: 12,
          zIndex: 4,
          background: 'rgba(15, 23, 42, 0.72)',
          color: '#FFFFFF',
          fontSize: '0.76rem',
          fontWeight: 700,
          padding: '0.25rem 0.65rem',
          borderRadius: 999,
          backdropFilter: 'blur(4px)',
        }}
      >
        📍 {pal.labelHe}
      </span>
    </div>
  );
};
