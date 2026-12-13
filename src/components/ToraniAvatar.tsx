import React from 'react';
import type { AvatarConfig, BaseAvatarId, RoomTheme } from '../types/models';
import { resolvePublicUrl } from '../services/speechEngine';

interface ToraniAvatarProps {
  avatar: Partial<AvatarConfig>;
  size?: number;
  showRoom?: boolean;
  hideCompanionBadge?: boolean;
  className?: string;
}

export const ROOM_FRAME_STYLES: Record<
  RoomTheme,
  { border: string; shadow: string; badge: string; badgeColor: string; bgGrad: string; img: string }
> = {
  'jerusalem-window': {
    img: '/images/rooms/room-jerusalem.webp',
    border: '#F59E0B',
    shadow: '0 8px 22px rgba(245, 158, 11, 0.25)',
    badge: 'ירושלים של זהב',
    badgeColor: '#92400E',
    bgGrad: 'linear-gradient(180deg, #E0F2FE 0%, #FEF3C7 100%)',
  },
  'galilee-window': {
    img: '/images/rooms/room-galilee.webp',
    border: '#10B981',
    shadow: '0 8px 22px rgba(16, 185, 129, 0.24)',
    badge: 'הגליל והחולה',
    badgeColor: '#065F46',
    bgGrad: 'linear-gradient(180deg, #E0F2FE 0%, #DCFCE7 100%)',
  },
  'mediterranean-window': {
    img: '/images/rooms/room-sea.webp',
    border: '#0284C7',
    shadow: '0 8px 22px rgba(2, 132, 199, 0.24)',
    badge: 'הים התיכון',
    badgeColor: '#075985',
    bgGrad: 'linear-gradient(180deg, #BAE6FD 0%, #E0F2FE 100%)',
  },
  'shkediya-spring': {
    img: '/images/rooms/room-shkediya.webp',
    border: '#EC4899',
    shadow: '0 8px 22px rgba(236, 72, 153, 0.22)',
    badge: 'פריחת השקדייה',
    badgeColor: '#9D174D',
    bgGrad: 'linear-gradient(180deg, #FCE7F3 0%, #FDF2F8 100%)',
  },
  'chumash-gold': {
    img: '/images/rooms/room-chumash.webp',
    border: '#7C3AED',
    shadow: '0 8px 22px rgba(124, 58, 237, 0.22)',
    badge: 'כתר תורה',
    badgeColor: '#5B21B6',
    bgGrad: 'linear-gradient(180deg, #EDE9FE 0%, #FEF3C7 100%)',
  },
};

export const COMPANION_BADGES: Record<
  NonNullable<AvatarConfig['companion']>,
  { img: string; label: string; bg: string; border: string }
> = {
  hoopoe: { img: '/images/companions/hoopoe.webp', label: 'דוכיפת חוקר', bg: '#FFFFFF', border: '#0D9488' },
  dove: { img: '/images/companions/dove.webp', label: 'יונת ירושלים', bg: '#F0F9FF', border: '#0284C7' },
  gazelle: { img: '/images/companions/gazelle.webp', label: 'יעל עין גדי', bg: '#FFFBEB', border: '#D97706' },
  'hoopoe-winter': { img: '/images/companions/hoopoe-winter.webp', label: 'דוכיפת החורף', bg: '#ECFEFF', border: '#0891B2' },
  'hoopoe-scholar': { img: '/images/companions/hoopoe-scholar.webp', label: 'דוכיפת תלמיד חכם', bg: '#F5F3FF', border: '#7C3AED' },
};

export function getRoomFrameMeta(roomTheme?: RoomTheme) {
  return ROOM_FRAME_STYLES[roomTheme || 'jerusalem-window'] || ROOM_FRAME_STYLES['jerusalem-window'];
}

export function getCompanionMeta(companion?: AvatarConfig['companion']) {
  return COMPANION_BADGES[companion || 'hoopoe'] || COMPANION_BADGES.hoopoe;
}

export const ToraniAvatar: React.FC<ToraniAvatarProps> = ({
  avatar,
  size = 110,
  showRoom = false,
  hideCompanionBadge = false,
  className = '',
}) => {
  const baseId: BaseAvatarId = avatar.baseAvatarId || 'base-1';
  const room = getRoomFrameMeta(avatar.roomTheme as RoomTheme);
  const companion = getCompanionMeta(avatar.companion);
  const radius = size <= 70 ? Math.round(size * 0.28) : 22;

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
        borderRadius: radius,
        overflow: 'hidden',
        background: room.bgGrad,
        border: showRoom ? `3px solid ${room.border}` : '3px solid rgba(255, 255, 255, 0.94)',
        boxShadow: showRoom ? room.shadow : '0 6px 18px rgba(15, 23, 42, 0.22)',
        userSelect: 'none',
        flexShrink: 0,
      }}
      role="img"
      aria-label={`אווטאר התלמיד (${companion.label})`}
    >
      <img
        src={resolvePublicUrl(`/images/avatars/${baseId}.webp`)}
        alt="דמות התלמיד"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
          pointerEvents: 'none',
        }}
      />

      {!hideCompanionBadge && size >= 72 && (
        <span
          title={companion.label}
          style={{
            position: 'absolute',
            bottom: 6,
            left: 6,
            width: size >= 120 ? 34 : 26,
            height: size >= 120 ? 34 : 26,
            borderRadius: '50%',
            background: companion.bg,
            border: `2px solid ${companion.border}`,
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <img
            src={resolvePublicUrl(companion.img)}
            alt=""
            draggable={false}
            style={{ width: '88%', height: '88%', objectFit: 'contain', display: 'block' }}
          />
        </span>
      )}
    </div>
  );
};

interface StudentLandscapeBannerProps {
  avatar: Partial<AvatarConfig>;
  avatarSize?: number;
  children: React.ReactNode;
  action?: React.ReactNode;
}

/**
 * באנר נוף רחב ומרשים בראש כרטיס התלמיד (במפת המסע ובחנות)
 * עם הצללה עדינה לקריאות מושלמת, האווטאר ושותף הלמידה.
 */
export const StudentLandscapeBanner: React.FC<StudentLandscapeBannerProps> = ({
  avatar,
  avatarSize = 96,
  children,
  action,
}) => {
  const room = getRoomFrameMeta(avatar.roomTheme as RoomTheme);
  const companion = getCompanionMeta(avatar.companion);

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 20,
        overflow: 'hidden',
        border: `2px solid ${room.border}`,
        boxShadow: room.shadow,
        background: room.bgGrad,
      }}
    >
      {/* Full-width landscape backdrop */}
      <img
        src={resolvePublicUrl(room.img)}
        alt={`נוף ${room.badge}`}
        draggable={false}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          display: 'block',
          pointerEvents: 'none',
        }}
      />

      {/* Soft readable scrim gradient */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(100deg, rgba(15, 23, 42, 0.56) 0%, rgba(15, 23, 42, 0.68) 55%, rgba(15, 23, 42, 0.78) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Foreground content */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '1.15rem 1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', flex: 1, minWidth: 220 }}>
          {/* Avatar + Learning Companion side-by-side */}
          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'flex-end', flexShrink: 0 }}>
            <ToraniAvatar avatar={avatar} size={avatarSize} hideCompanionBadge />
            <div
              title={`שותף הלמידה שלך: ${companion.label}`}
              style={{
                width: Math.round(avatarSize * 0.52),
                height: Math.round(avatarSize * 0.52),
                borderRadius: '50%',
                background: '#FFFFFF',
                border: `2.5px solid ${companion.border}`,
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                marginRight: -16,
                marginBottom: -4,
                zIndex: 2,
                padding: 3,
              }}
            >
              <img
                src={resolvePublicUrl(companion.img)}
                alt={companion.label}
                draggable={false}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 200, color: '#FFFFFF' }}>{children}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
          <span
            className="pill-badge"
            style={{
              background: 'rgba(255, 255, 255, 0.92)',
              color: room.badgeColor,
              border: `1px solid ${room.border}`,
              fontSize: '0.74rem',
              fontWeight: 800,
            }}
          >
            {room.badge}
          </span>
          {action}
        </div>
      </div>
    </div>
  );
};
