import React from 'react';
import type { AvatarConfig } from '../types/models';

interface ToraniAvatarProps {
  avatar: AvatarConfig;
  size?: number;
  showRoom?: boolean;
}

export const ToraniAvatar: React.FC<ToraniAvatarProps> = ({
  avatar,
  size = 110,
  showRoom = false,
}) => {
  const isGirl = avatar.gender === 'female';

  const shirtColors: Record<string, { main: string; collar: string; trim: string }> = {
    'blue-polo': { main: '#0284C7', collar: '#E0F2FE', trim: '#0369A1' },
    'shabbat-white': { main: '#F8FAFC', collar: '#CBD5E1', trim: '#E2E8F0' },
    'olive-hoodie': { main: '#3F6212', collar: '#65A30D', trim: '#365314' },
    'teal-sport': { main: '#0F766E', collar: '#99F6E4', trim: '#115E59' },
    'modest-dress-blue': { main: '#1D4ED8', collar: '#DBEAFE', trim: '#1E40AF' },
    'modest-blouse-cream': { main: '#FEF3C7', collar: '#FDE68A', trim: '#D97706' },
  };
  const shirt = shirtColors[avatar.shirt] || shirtColors['blue-polo'];

  const renderRoomBackground = () => {
    if (!showRoom) {
      return <rect width="160" height="160" rx="28" fill="#FEF3C7" opacity="0.45" />;
    }
    if (avatar.roomTheme === 'galilee-window') {
      return (
        <g>
          <rect width="160" height="160" rx="24" fill="#E0F2FE" />
          <path d="M0 118 Q40 86 85 108 Q125 84 160 108 L160 160 L0 160 Z" fill="#86EFAC" />
          <ellipse cx="80" cy="134" rx="68" ry="14" fill="#38BDF8" opacity="0.65" />
          {/* Distant migrating V-formation */}
          <path d="M35 34 Q40 30 45 34 M52 28 Q57 24 62 28 M70 36 Q75 32 80 36" stroke="#334155" strokeWidth="2" fill="none" />
        </g>
      );
    }
    if (avatar.roomTheme === 'mediterranean-window') {
      return (
        <g>
          <rect width="160" height="160" rx="24" fill="#BAE6FD" />
          <circle cx="128" cy="34" r="14" fill="#FDE047" />
          <rect x="0" y="108" width="160" height="52" fill="#0284C7" />
          <path d="M0 118 Q20 112 40 118 T80 118 T120 118 T160 118" stroke="#E0F2FE" strokeWidth="2.5" fill="none" />
        </g>
      );
    }
    // Jerusalem stones default
    return (
      <g>
        <rect width="160" height="160" rx="24" fill="#E0F2FE" />
        <circle cx="126" cy="34" r="13" fill="#FBBF24" opacity="0.85" />
        {/* Jerusalem walls silhouette */}
        <path d="M0 112 L16 112 L16 102 L26 102 L26 112 L42 112 L42 96 L64 96 L64 112 L96 112 L96 100 L118 100 L118 112 L140 112 L140 102 L160 102 L160 160 L0 160 Z" fill="#FDE68A" stroke="#D97706" strokeWidth="1.5" />
        <path d="M48 96 Q53 84 58 96 Z" fill="#F59E0B" />
      </g>
    );
  };

  const renderKippah = () => {
    if (isGirl || avatar.kippah === 'none') return null;

    if (avatar.kippah === 'nachman-white') {
      // כיפת נחמן סרוגה לבנה עמוקה עם שוליים סרוגים ופונפון/ציצית בראש
      return (
        <g>
          <path
            d="M49 48 C49 23, 111 23, 111 48 C102 52, 58 52, 49 48 Z"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1.8"
          />
          {/* Knitted rib lines */}
          <path d="M62 29 Q59 38 58 48" stroke="#E2E8F0" strokeWidth="1.4" fill="none" />
          <path d="M80 26 L80 49" stroke="#E2E8F0" strokeWidth="1.4" fill="none" />
          <path d="M98 29 Q101 38 102 48" stroke="#E2E8F0" strokeWidth="1.4" fill="none" />
          {/* Signature Nachman stitched rim band */}
          <path d="M51 45 Q80 49 109 45" stroke="#1D4ED8" strokeWidth="2.6" fill="none" strokeDasharray="3 2" />
          {/* Top knitted pom-pom */}
          <circle cx="80" cy="25" r="4" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
        </g>
      );
    }

    if (avatar.kippah === 'velvet-black') {
      return (
        <g>
          <path d="M53 45 C55 28, 105 28, 107 45 Q80 49 53 45 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
          <path d="M64 33 Q80 30 96 33" stroke="#475569" strokeWidth="1.5" fill="none" opacity="0.6" />
        </g>
      );
    }

    const kippahPalette: Record<string, { fill: string; rim: string }> = {
      'seruga-blue': { fill: '#1D4ED8', rim: '#FFFFFF' },
      'seruga-gold': { fill: '#1E3A8A', rim: '#FBBF24' },
      'seruga-green': { fill: '#15803D', rim: '#DCFCE7' },
      'seruga-sport': { fill: '#0F766E', rim: '#F8FAFC' },
    };
    const kp = kippahPalette[avatar.kippah] || kippahPalette['seruga-blue'];

    return (
      <g>
        <path d="M54 44 C57 29, 103 29, 106 44 Q80 48 54 44 Z" fill={kp.fill} stroke="#0F172A" strokeWidth="1.2" />
        <path d="M56 42 Q80 46 104 42" stroke={kp.rim} strokeWidth="2.4" strokeDasharray="3 2" fill="none" />
      </g>
    );
  };

  const renderPeyot = () => {
    if (isGirl || avatar.peyot === 'none') return null;
    if (avatar.peyot === 'short') {
      return (
        <g fill="none" stroke={avatar.hairColor} strokeWidth="3.5" strokeLinecap="round">
          <path d="M53 56 Q49 68 53 76" />
          <path d="M107 56 Q111 68 107 76" />
        </g>
      );
    }
    // Medium curly peyot
    return (
      <g fill="none" stroke={avatar.hairColor} strokeWidth="3.8" strokeLinecap="round">
        <path d="M53 56 Q46 66 52 74 Q46 82 52 90" />
        <path d="M107 56 Q114 66 108 74 Q114 82 108 90" />
      </g>
    );
  };

  const renderAccessory = () => {
    switch (avatar.accessory) {
      case 'chumash':
        return (
          <g transform="translate(108, 102)">
            <rect x="0" y="0" width="24" height="30" rx="3" fill="#7C2D12" stroke="#FBBF24" strokeWidth="1.6" />
            <rect x="4" y="5" width="16" height="5" rx="1" fill="#FDE68A" />
            <line x1="4" y1="15" x2="20" y2="15" stroke="#FBBF24" strokeWidth="1.3" />
          </g>
        );
      case 'magnifier':
        return (
          <g transform="translate(108, 96)">
            <circle cx="14" cy="14" r="10" fill="#BAE6FD" fillOpacity="0.65" stroke="#0F766E" strokeWidth="3" />
            <line x1="7" y1="22" x2="0" y2="34" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      case 'compass':
        return (
          <g transform="translate(108, 104)">
            <circle cx="14" cy="14" r="12" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.5" />
            <polygon points="14,5 17,14 14,23 11,14" fill="#DC2626" />
            <circle cx="14" cy="14" r="2.2" fill="#1E293B" />
          </g>
        );
      case 'scroll':
        return (
          <g transform="translate(106, 100)">
            <rect x="4" y="2" width="18" height="26" rx="2" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.5" />
            <rect x="2" y="0" width="22" height="5" rx="2" fill="#D97706" />
            <rect x="2" y="25" width="22" height="5" rx="2" fill="#D97706" />
            <line x1="8" y1="10" x2="18" y2="10" stroke="#92400E" strokeWidth="1.3" />
            <line x1="8" y1="16" x2="18" y2="16" stroke="#92400E" strokeWidth="1.3" />
          </g>
        );
      case 'flag':
        return (
          <g transform="translate(114, 78)">
            <line x1="4" y1="0" x2="4" y2="54" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
            <rect x="5" y="2" width="26" height="18" rx="1.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            <rect x="5" y="4.5" width="26" height="2.6" fill="#1D4ED8" />
            <rect x="5" y="15" width="26" height="2.6" fill="#1D4ED8" />
            <circle cx="18" cy="11" r="2.5" fill="none" stroke="#1D4ED8" strokeWidth="1.2" />
          </g>
        );
      case 'ball':
        return (
          <g transform="translate(108, 114)">
            <circle cx="14" cy="14" r="12" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
            <polygon points="14,8 19,12 17,18 11,18 9,12" fill="#1E293B" />
          </g>
        );
      default:
        return null;
    }
  };

  return (
    <svg
      viewBox="0 0 160 160"
      width={size}
      height={size}
      style={{ borderRadius: showRoom ? 22 : 28, flexShrink: 0 }}
      aria-label="אווטאר התלמיד"
    >
      {renderRoomBackground()}

      {/* Neck */}
      <rect x="70" y="92" width="20" height="16" rx="6" fill={avatar.skinTone} />

      {/* Torso / Shirt */}
      <path
        d="M42 152 C42 114, 56 104, 80 104 C104 104, 118 114, 118 152 Z"
        fill={shirt.main}
        stroke={shirt.trim}
        strokeWidth="2"
      />
      {/* Modest Collar */}
      <path d="M64 105 L80 116 L96 105 Z" fill={shirt.collar} />

      {/* Tzitzit out (ציציות בחוץ) */}
      {!isGirl && avatar.tzitzitOut && (
        <g>
          {/* Left side tzitzit corner + strings */}
          <path d="M47 140 L44 156 M50 140 L49 157 M53 140 L54 156" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="50" cy="139" r="3" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.8" />
          {/* Right side tzitzit corner + strings */}
          <path d="M107 140 L106 156 M110 140 L111 157 M113 140 L116 156" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="110" cy="139" r="3" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.8" />
        </g>
      )}

      {/* Arms */}
      <circle cx="42" cy="132" r="9" fill={avatar.skinTone} />
      <circle cx="118" cy="132" r="9" fill={avatar.skinTone} />

      {/* Hair back for girls */}
      {isGirl && (
        <g fill={avatar.hairColor}>
          <path d="M46 64 Q40 94 49 108 L58 100 Z" />
          <path d="M114 64 Q120 94 111 108 L102 100 Z" />
        </g>
      )}

      {/* Ears */}
      <circle cx="51" cy="69" r="6.5" fill={avatar.skinTone} />
      <circle cx="109" cy="69" r="6.5" fill={avatar.skinTone} />

      {/* Head */}
      <ellipse cx="80" cy="68" rx="28" ry="30" fill={avatar.skinTone} />

      {/* Hair top */}
      {avatar.hairStyle === 'curly' ? (
        <g fill={avatar.hairColor}>
          <circle cx="60" cy="48" r="9" />
          <circle cx="72" cy="43" r="10" />
          <circle cx="88" cy="43" r="10" />
          <circle cx="100" cy="48" r="9" />
        </g>
      ) : (
        <path
          d="M52 62 C52 38, 108 38, 108 62 C98 50, 62 50, 52 62 Z"
          fill={avatar.hairColor}
        />
      )}

      {renderPeyot()}
      {renderKippah()}

      {/* Eyes & friendly smile */}
      <circle cx="69" cy="68" r="3.6" fill="#0F172A" />
      <circle cx="70" cy="66.8" r="1.2" fill="#FFFFFF" />
      <circle cx="91" cy="68" r="3.6" fill="#0F172A" />
      <circle cx="92" cy="66.8" r="1.2" fill="#FFFFFF" />
      <path d="M64 60 Q69 57 74 60" stroke={avatar.hairColor} strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M86 60 Q91 57 96 60" stroke={avatar.hairColor} strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* Nose & warm smile */}
      <path d="M80 71 Q78 76 81 77" stroke="#B45309" strokeOpacity="0.4" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M71 83 Q80 90 89 83" stroke="#9A3412" strokeWidth="2.4" fill="none" strokeLinecap="round" />

      {/* Glasses */}
      {avatar.glasses === 'round' && (
        <g fill="none" stroke="#334155" strokeWidth="2.2">
          <circle cx="69" cy="68" r="9" />
          <circle cx="91" cy="68" r="9" />
          <line x1="78" y1="68" x2="82" y2="68" />
        </g>
      )}
      {avatar.glasses === 'sport' && (
        <g fill="none" stroke="#0284C7" strokeWidth="2.6">
          <rect x="59" y="61" width="19" height="13" rx="4" />
          <rect x="82" y="61" width="19" height="13" rx="4" />
          <line x1="78" y1="67" x2="82" y2="67" />
        </g>
      )}

      {renderAccessory()}
    </svg>
  );
};
