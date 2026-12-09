import React from 'react';
import type {
  AvatarConfig,
  BaseAvatarId,
  WearableHatId,
  WearableScarfId,
  WearableSunglassesId,
} from '../types/models';
import { resolvePublicUrl } from '../services/speechEngine';

interface ToraniAvatarProps {
  avatar: Partial<AvatarConfig>;
  size?: number;
  showRoom?: boolean;
  className?: string;
}

const WEARABLE_BOXES: Record<
  Exclude<WearableHatId | WearableSunglassesId | WearableScarfId, 'none'>,
  { left: string; top: string; width: string }
> = {
  'hat-tembel': { left: '23%', top: '-0.5%', width: '54%' },
  'hat-explorer': { left: '18%', top: '-0.5%', width: '64%' },
  'hat-winter': { left: '29.5%', top: '-7.2%', width: '41%' },
  'shades-aviator': { left: '29%', top: '38.6%', width: '42%' },
  'shades-sport': { left: '29.2%', top: '38.2%', width: '41.6%' },
  'shades-round': { left: '29%', top: '38.6%', width: '42%' },
  'scarf-blue': { left: '28%', top: '69.5%', width: '44%' },
  'scarf-gold': { left: '28%', top: '69.5%', width: '44%' },
  'scarf-forest': { left: '28%', top: '69.5%', width: '44%' },
};

const ROOM_FRAME_STYLES: Record<
  string,
  { border: string; shadow: string; badge: string; badgeColor: string; bgGrad: string }
> = {
  'jerusalem-window': {
    border: '#F59E0B',
    shadow: '0 8px 22px rgba(245, 158, 11, 0.25)',
    badge: 'ירושלים',
    badgeColor: '#92400E',
    bgGrad: 'linear-gradient(180deg, #E0F2FE 0%, #FEF3C7 100%)',
  },
  'galilee-window': {
    border: '#10B981',
    shadow: '0 8px 22px rgba(16, 185, 129, 0.24)',
    badge: 'הגליל והחולה',
    badgeColor: '#065F46',
    bgGrad: 'linear-gradient(180deg, #E0F2FE 0%, #DCFCE7 100%)',
  },
  'mediterranean-window': {
    border: '#0284C7',
    shadow: '0 8px 22px rgba(2, 132, 199, 0.24)',
    badge: 'הים התיכון',
    badgeColor: '#075985',
    bgGrad: 'linear-gradient(180deg, #BAE6FD 0%, #E0F2FE 100%)',
  },
};

export const ToraniAvatar: React.FC<ToraniAvatarProps> = ({
  avatar,
  size = 110,
  showRoom = false,
  className = '',
}) => {
  const baseId: BaseAvatarId = avatar.baseAvatarId || 'base-1';
  const hat: WearableHatId = avatar.hat || 'none';
  const sunglasses: WearableSunglassesId = avatar.sunglasses || 'none';
  const scarf: WearableScarfId = avatar.scarf || 'none';
  const room = ROOM_FRAME_STYLES[avatar.roomTheme || 'jerusalem-window'] || ROOM_FRAME_STYLES['jerusalem-window'];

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
      aria-label="אווטאר התלמיד"
    >
      {/* Layer 1: Nano Banana Illustrated Base Portrait */}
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

      {/* Layer 2: Knitted Scarf around Neck */}
      {scarf !== 'none' && (
        <img
          src={resolvePublicUrl(`/images/wearables/${scarf}.png`)}
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: WEARABLE_BOXES[scarf].left,
            top: WEARABLE_BOXES[scarf].top,
            width: WEARABLE_BOXES[scarf].width,
            height: 'auto',
            pointerEvents: 'none',
            filter: 'drop-shadow(0 3px 5px rgba(15, 23, 42, 0.22))',
          }}
        />
      )}

      {/* Layer 3: Sunglasses on Eyes */}
      {sunglasses !== 'none' && (
        <img
          src={resolvePublicUrl(`/images/wearables/${sunglasses}.png`)}
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: WEARABLE_BOXES[sunglasses].left,
            top: WEARABLE_BOXES[sunglasses].top,
            width: WEARABLE_BOXES[sunglasses].width,
            height: 'auto',
            pointerEvents: 'none',
            filter: 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.28))',
          }}
        />
      )}

      {/* Layer 4: Hat resting cleanly above eyebrows */}
      {hat !== 'none' && (
        <img
          src={resolvePublicUrl(`/images/wearables/${hat}.png`)}
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: WEARABLE_BOXES[hat].left,
            top: WEARABLE_BOXES[hat].top,
            width: WEARABLE_BOXES[hat].width,
            height: 'auto',
            pointerEvents: 'none',
            filter: 'drop-shadow(0 4px 7px rgba(15, 23, 42, 0.24))',
          }}
        />
      )}

      {showRoom && size >= 110 && (
        <span
          style={{
            position: 'absolute',
            bottom: 6,
            right: 6,
            background: 'rgba(255, 255, 255, 0.88)',
            color: room.badgeColor,
            fontSize: '0.68rem',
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
