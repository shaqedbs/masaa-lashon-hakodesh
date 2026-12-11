import React from 'react';
import type { AvatarConfig, BaseAvatarId, RoomTheme } from '../types/models';
import { resolvePublicUrl } from '../services/speechEngine';

interface ToraniAvatarProps {
  avatar: Partial<AvatarConfig>;
  size?: number;
  showRoom?: boolean;
  className?: string;
}

const ROOM_FRAME_STYLES: Record<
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

const COMPANION_BADGES: Record<
  NonNullable<AvatarConfig['companion']>,
  { emoji?: string; img?: string; label: string; bg: string; border: string }
> = {
  hoopoe: { img: '/images/companions/hoopoe.webp', label: 'דוכיפת חוקר', bg: '#FFFFFF', border: '#0D9488' },
  dove: { img: '/images/companions/dove.webp', label: 'יונת ירושלים', bg: '#F0F9FF', border: '#0284C7' },
  gazelle: { img: '/images/companions/gazelle.webp', label: 'יעל עין גדי', bg: '#FFFBEB', border: '#D97706' },
  'hoopoe-winter': { img: '/images/companions/hoopoe-winter.webp', label: 'דוכיפת החורף', bg: '#ECFEFF', border: '#0891B2' },
  'hoopoe-scholar': { img: '/images/companions/hoopoe-scholar.webp', label: 'דוכיפת תלמיד חכם', bg: '#F5F3FF', border: '#7C3AED' },
};

export const ToraniAvatar: React.FC<ToraniAvatarProps> = ({
  avatar,
  size = 110,
  showRoom = false,
  className = '',
}) => {
  const baseId: BaseAvatarId = avatar.baseAvatarId || 'base-1';
  const roomKey: RoomTheme = (avatar.roomTheme as RoomTheme) || 'jerusalem-window';
  const room = ROOM_FRAME_STYLES[roomKey] || ROOM_FRAME_STYLES['jerusalem-window'];
  const companionKey = avatar.companion || 'hoopoe';
  const companion = COMPANION_BADGES[companionKey] || COMPANION_BADGES.hoopoe;

  const framed = showRoom && size >= 110;
  const radius = size <= 70 ? Math.round(size * 0.28) : 24;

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
        border: showRoom ? `3px solid ${room.border}` : '2px solid rgba(255, 255, 255, 0.9)',
        boxShadow: showRoom ? room.shadow : '0 4px 14px rgba(15, 23, 42, 0.1)',
        userSelect: 'none',
        flexShrink: 0,
      }}
      role="img"
      aria-label={`אווטאר התלמיד (${companion.label})`}
    >
      {framed && (
        <img
          src={resolvePublicUrl(room.img)}
          alt=""
          draggable={false}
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
      )}
      {/* Clean Nano Banana Illustrated Base Portrait — zero floating stickers */}
      <img
        src={resolvePublicUrl(`/images/avatars/${baseId}.webp`)}
        alt="דמות התלמיד"
        style={
          framed
            ? {
                position: 'absolute',
                bottom: '6%',
                left: '19%',
                width: '62%',
                height: '62%',
                objectFit: 'cover',
                borderRadius: 16,
                border: '3px solid #fff',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.3)',
                display: 'block',
                pointerEvents: 'none',
              }
            : {
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                pointerEvents: 'none',
              }
        }
      />

      {/* Learning Companion Corner Emblem (never overlaps face or neck) */}
      {size >= 72 && (
        <span
          title={companion.label}
          style={{
            position: 'absolute',
            bottom: 6,
            left: 6,
            width: size >= 130 ? 34 : 26,
            height: size >= 130 ? 34 : 26,
            borderRadius: '50%',
            background: companion.bg,
            border: `2px solid ${companion.border}`,
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.18)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: size >= 130 ? '1.1rem' : '0.86rem',
            pointerEvents: 'none',
          }}
        >
          {companion.img ? (
            <img
              src={resolvePublicUrl(companion.img)}
              alt=""
              draggable={false}
              style={{ width: '88%', height: '88%', objectFit: 'contain', display: 'block' }}
            />
          ) : (
            companion.emoji
          )}
        </span>
      )}

      {/* Room / Landscape Frame Pill */}
      {showRoom && size >= 110 && (
        <span
          style={{
            position: 'absolute',
            bottom: 6,
            right: 6,
            background: 'rgba(255, 255, 255, 0.92)',
            color: room.badgeColor,
            fontSize: '0.67rem',
            fontWeight: 800,
            padding: '2px 7px',
            borderRadius: 999,
            border: `1px solid ${room.border}`,
          }}
        >
          {room.badge}
        </span>
      )}
    </div>
  );
};
