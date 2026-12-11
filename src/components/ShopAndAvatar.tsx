import React, { useState } from 'react';
import { ArrowRight, Check, Lock, ShoppingBag, Sparkles, Volume2 } from 'lucide-react';
import type {
  AvatarConfig,
  BaseAvatarId,
  RoomTheme,
  StudentProfile,
  TeacherVoucherDefinition,
} from '../types/models';
import { filterCatalogByGender, type ShopItem } from '../data/shopCatalog';
import { playItemAudio, resolvePublicUrl } from '../services/speechEngine';
import { ToraniAvatar } from './ToraniAvatar';

interface ShopAndAvatarProps {
  student: StudentProfile;
  vouchers: TeacherVoucherDefinition[];
  onBack: () => void;
  onUpdateAvatarFree: (nextAvatar: AvatarConfig) => void;
  onBuyItem: (item: ShopItem) => void;
  onRedeemVoucher: (voucher: TeacherVoucherDefinition) => void;
  onOpenRashiAlbum?: () => void;
}

const ROOM_STAGE_BACKDROPS: Record<RoomTheme, string> = {
  'jerusalem-window': 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
  'galilee-window': 'linear-gradient(135deg, #ECFDF5 0%, #DCFCE7 100%)',
  'mediterranean-window': 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)',
  'shkediya-spring': 'linear-gradient(135deg, #FDF2F8 0%, #FCE7F3 100%)',
  'chumash-gold': 'linear-gradient(135deg, #F5F3FF 0%, #FEF3C7 100%)',
};

export const ShopAndAvatar: React.FC<ShopAndAvatarProps> = ({
  student,
  vouchers,
  onBack,
  onUpdateAvatarFree,
  onBuyItem,
  onRedeemVoucher,
  onOpenRashiAlbum,
}) => {
  const [tab, setTab] = useState<'studyRoom' | 'frames' | 'base' | 'extras'>('studyRoom');
  const [statusMsg, setStatusMsg] = useState('');
  const [activeFactItem, setActiveFactItem] = useState<ShopItem | null>(null);

  const catalog = filterCatalogByGender(student.gender);
  const ownedRoomValues = student.studyRoomItems || [];

  const isOwned = (item: ShopItem): boolean => {
    if (item.cost === 0) return true;
    if (item.slot === 'studyRoom') {
      return ownedRoomValues.includes(item.value) || student.ownedItemIds.includes(item.id);
    }
    return student.ownedItemIds.includes(item.id);
  };

  const isEquipped = (item: ShopItem): boolean => {
    switch (item.slot) {
      case 'baseAvatar':
        return student.avatar.baseAvatarId === item.value;
      case 'room':
        return student.avatar.roomTheme === item.value;
      case 'companion':
        return student.avatar.companion === item.value;
      case 'studyRoom':
        return isOwned(item);
      default:
        return false;
    }
  };

  const applyItem = (item: ShopItem) => {
    const av = { ...student.avatar };
    if (item.slot === 'baseAvatar') av.baseAvatarId = item.value as BaseAvatarId;
    if (item.slot === 'room') av.roomTheme = item.value as AvatarConfig['roomTheme'];
    if (item.slot === 'companion') av.companion = item.value as AvatarConfig['companion'];
    onUpdateAvatarFree(av);
    setStatusMsg(`✨ הוגדר בהצלחה: ${item.title}`);
  };

  const handleAction = (item: ShopItem) => {
    if (item.slot === 'studyRoom') {
      if (isOwned(item)) {
        setActiveFactItem(item);
        if (item.learningFactHe) {
          void playItemAudio('', student.audioPrefs, item.learningFactHe);
        }
        return;
      }
      if (student.effortCoins < item.cost) {
        setStatusMsg(`חסרים לך עוד ${item.cost - student.effortCoins} מטבעות עבור "${item.title}"!`);
        return;
      }
      onBuyItem(item);
      setActiveFactItem(item);
      if (item.learningFactHe) {
        void playItemAudio('', student.audioPrefs, item.learningFactHe);
      }
      setStatusMsg(`🎉 תתחדש! "${item.title}" נוסף לספריית הגיבור שלך — לחץ עליו במדף לשמוע פנינת לשון!`);
      return;
    }

    if (item.slot === 'powerup') {
      if (student.effortCoins < item.cost) {
        setStatusMsg(`חסרים לך עוד ${item.cost - student.effortCoins} מטבעות לכלי העזר — כל תרגול מקרב אותך!`);
        return;
      }
      onBuyItem(item);
      setStatusMsg(`🎉 רכשת כלי עזר: ${item.title}!`);
      return;
    }

    if (isOwned(item)) {
      applyItem(item);
    } else {
      if (student.effortCoins < item.cost) {
        setStatusMsg(`חסרים לך עוד ${item.cost - student.effortCoins} מטבעות עבור "${item.title}"!`);
        return;
      }
      onBuyItem(item);
      setStatusMsg(`🎉 תתחדש! "${item.title}" התעדכן מיד!`);
    }
  };

  const studyRoomCatalog = catalog.filter((i) => i.slot === 'studyRoom');
  const roomItems = catalog.filter((i) => i.slot === 'room');
  const companionItems = catalog.filter((i) => i.slot === 'companion');
  const baseItems = catalog.filter((i) => i.slot === 'baseAvatar');
  const powerupItems = catalog.filter((i) => i.slot === 'powerup');

  const renderItemCard = (item: ShopItem) => {
    const owned = isOwned(item);
    const equipped = isEquipped(item);
    const canAfford = student.effortCoins >= item.cost;
    const pct = item.cost > 0 ? Math.min(100, Math.round((student.effortCoins / item.cost) * 100)) : 100;

    return (
      <div
        key={item.id}
        className="game-card"
        style={{
          padding: '0.95rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '0.6rem',
          borderColor: equipped ? 'var(--teal-primary)' : undefined,
          background: equipped ? '#F0FDFA' : '#FFFFFF',
        }}
      >
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
            {item.badge ? (
              <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.72rem' }}>
                {item.badge}
              </span>
            ) : (
              <span />
            )}
            <span style={{ fontWeight: 800, color: item.cost === 0 ? 'var(--teal-primary)' : '#B45309', fontSize: '0.9rem' }}>
              {item.cost === 0 ? 'חינם' : `🪙 ${item.cost}`}
            </span>
          </div>

          {item.previewImg ? (
            <div
              style={{
                width: '100%',
                height: 120,
                borderRadius: 14,
                background: item.slot === 'companion' ? 'linear-gradient(135deg, #FFFBEB 0%, #ECFEFF 100%)' : '#FEF3C7',
                overflow: 'hidden',
                marginBottom: '0.55rem',
              }}
            >
              <img
                src={resolvePublicUrl(item.previewImg)}
                alt={item.title}
                style={{ width: '100%', height: '100%', objectFit: item.slot === 'companion' ? 'contain' : 'cover' }}
              />
            </div>
          ) : (
            <div
              style={{
                width: '100%',
                height: 74,
                borderRadius: 14,
                background: 'linear-gradient(135deg, #F8FAFC 0%, #EEF2FF 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2.35rem',
                marginBottom: '0.55rem',
              }}
            >
              {item.iconEmoji || '✨'}
            </div>
          )}

          <h3 style={{ fontSize: '1rem', color: 'var(--text-ink)', marginBottom: '0.2rem' }}>{item.title}</h3>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>{item.subtitle}</p>
          {item.learningPerkHe && (
            <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', fontWeight: 800, color: '#0F766E' }}>
              🌟 {item.learningPerkHe}
            </div>
          )}
        </div>

        <div>
          {!owned && item.cost > 0 && !canAfford && (
            <div style={{ marginBottom: '0.45rem' }}>
              <div style={{ height: 7, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: '#F59E0B', borderRadius: 999 }} />
              </div>
              <div style={{ fontSize: '0.75rem', color: '#92400E', marginTop: '0.2rem', fontWeight: 700 }}>
                חסרים עוד {item.cost - student.effortCoins} 🪙 להשגה
              </div>
            </div>
          )}

          <button
            type="button"
            className={
              item.slot === 'studyRoom' && owned
                ? 'btn-primary'
                : equipped
                  ? 'btn-soft'
                  : owned
                    ? 'btn-primary'
                    : canAfford
                      ? 'btn-gold'
                      : 'btn-soft'
            }
            disabled={item.slot !== 'studyRoom' && equipped}
            onClick={() => handleAction(item)}
            style={{ width: '100%', fontSize: '0.9rem' }}
          >
            {item.slot === 'studyRoom' && owned ? (
              <>
                <Volume2 size={16} aria-hidden="true" />
                שמע פנינת לשון מהאוצר
              </>
            ) : equipped ? (
              <>
                <Check size={16} aria-hidden="true" />
                נבחר כעת
              </>
            ) : owned ? (
              'בחר והפעל'
            ) : canAfford ? (
              `קנה עכשיו (🪙 ${item.cost})`
            ) : (
              <>
                <Lock size={15} aria-hidden="true" />
                צבור עוד מטבעות
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  const backdropStyle =
    ROOM_STAGE_BACKDROPS[student.avatar.roomTheme] || ROOM_STAGE_BACKDROPS['jerusalem-window'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button type="button" className="btn-soft" onClick={onBack}>
          <ArrowRight size={17} aria-hidden="true" />
          חזרה למפה
        </button>
        <div className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.95rem' }}>
          🪙 מטבעות המאמץ שלך: <strong>{student.effortCoins}</strong>
        </div>
      </div>

      {/* Clean Hero Stage & Study Room Overview */}
      <section className="game-card" style={{ background: backdropStyle }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center' }}>
          <ToraniAvatar avatar={student.avatar} size={152} showRoom />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 style={{ fontSize: '1.4rem', color: 'var(--teal-dark)', marginBottom: '0.3rem' }}>
              ספריית הגיבור והאווטאר של {student.name}
            </h1>
            <p style={{ margin: '0 0 0.7rem', color: 'var(--text-muted)', fontSize: '0.93rem' }}>
              בחר מראה נקי לדמות, שדרג שותף למידה (+2 🪙 בונוס בכל תרגול!) ואסוף אוצרות חיים לספרייה שמספרים פניני לשון.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: onOpenRashiAlbum ? '0.75rem' : 0 }}>
              <span className="pill-badge" style={{ background: '#FFFFFF', color: '#0F766E' }}>
                📚 אוצרות בספרייה: {ownedRoomValues.length}/6
              </span>
              <span className="pill-badge" style={{ background: '#E0F2FE', color: '#0369A1' }}>
                ⏱️ עצור רגע: {student.powerUps.freezeTimer}
              </span>
              <span className="pill-badge" style={{ background: '#EDE9FE', color: '#5B21B6' }}>
                🔍 זכוכית ניקוד: {student.powerUps.nikudLens}
              </span>
            </div>
            {onOpenRashiAlbum && (
              <button type="button" className="btn-gold" onClick={onOpenRashiAlbum}>
                <Sparkles size={17} aria-hidden="true" />
                לאלבום קלפי חבורת רש״י והעלילה ←
              </button>
            )}
          </div>
        </div>
      </section>

      {statusMsg && (
        <div
          className="anim-pop"
          style={{
            padding: '0.75rem 1rem',
            borderRadius: 16,
            background: '#DCFCE7',
            border: '2px solid #86EFAC',
            color: '#166534',
            fontWeight: 700,
          }}
        >
          {statusMsg}
        </div>
      )}

      {/* Clean Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button type="button" className={tab === 'studyRoom' ? 'btn-primary' : 'btn-soft'} onClick={() => setTab('studyRoom')}>
          📚 ספריית הגיבור שלי
        </button>
        <button type="button" className={tab === 'frames' ? 'btn-primary' : 'btn-soft'} onClick={() => setTab('frames')}>
          🖼️ מסגרות ושותף למידה
        </button>
        <button type="button" className={tab === 'base' ? 'btn-primary' : 'btn-soft'} onClick={() => setTab('base')}>
          🧑 חזות הדמות (חינם)
        </button>
        <button type="button" className={tab === 'extras' ? 'btn-primary' : 'btn-soft'} onClick={() => setTab('extras')}>
          🎁 כלי עזר וצ׳ופרים
        </button>
      </div>

      {tab === 'studyRoom' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {/* Interactive Illustrated Shelf */}
          <section className="game-card" style={{ background: '#FFFDF7', borderColor: '#FDE68A' }}>
            <h2 style={{ fontSize: '1.15rem', color: '#92400E', marginBottom: '0.35rem' }}>
              🏛️ המדף האישי שלך (לחץ על כל אוצר שנרכש לשמוע פנינת לשון!)
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))',
                gap: '0.65rem',
                padding: '0.85rem',
                borderRadius: 16,
                background: 'linear-gradient(180deg, #FEF3C7 0%, #FDE68A 100%)',
                borderBottom: '8px solid #92400E',
              }}
            >
              {studyRoomCatalog.map((item) => {
                const owned = isOwned(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!owned}
                    onClick={() => {
                      if (!owned) return;
                      setActiveFactItem(item);
                      if (item.learningFactHe) {
                        void playItemAudio('', student.audioPrefs, item.learningFactHe);
                      }
                    }}
                    style={{
                      background: owned ? '#FFFFFF' : 'rgba(255,255,255,0.45)',
                      border: `2px solid ${owned ? (item.accentColor || '#D97706') : '#CBD5E1'}`,
                      borderRadius: 14,
                      padding: '0.6rem 0.45rem',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.25rem',
                      opacity: owned ? 1 : 0.6,
                      cursor: owned ? 'pointer' : 'default',
                    }}
                  >
                    <span style={{ fontSize: '2rem', filter: owned ? 'none' : 'grayscale(1)' }}>
                      {item.iconEmoji}
                    </span>
                    <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#1E293B' }}>
                      {item.title}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: owned ? '#0F766E' : '#64748B', fontWeight: 700 }}>
                      {owned ? '🔊 שמע פנינה' : `🔒 🪙 ${item.cost}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeFactItem && activeFactItem.learningFactHe && (
              <div
                className="anim-pop nikud-text"
                style={{
                  marginTop: '0.85rem',
                  padding: '0.9rem 1rem',
                  borderRadius: 14,
                  background: '#F0FDFA',
                  border: '2px solid #99F6E4',
                  color: '#0F172A',
                  fontSize: '1.06rem',
                  fontWeight: 700,
                }}
              >
                {activeFactItem.iconEmoji} {activeFactItem.learningFactHe}
              </div>
            )}
          </section>

          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {studyRoomCatalog.map(renderItemCard)}
          </section>
        </div>
      )}

      {tab === 'frames' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          <section>
            <h2 style={{ fontSize: '1.15rem', color: 'var(--teal-dark)', marginBottom: '0.6rem' }}>
              🐦 שותפי למידה (נותנים +2 🪙 בונוס בכל תרגול שתסיים!)
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
              {companionItems.map(renderItemCard)}
            </div>
          </section>

          <section>
            <h2 style={{ fontSize: '1.15rem', color: 'var(--teal-dark)', marginBottom: '0.6rem' }}>
              🖼️ מסגרות נופי ארץ ישראל לדמות
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
              {roomItems.map(renderItemCard)}
            </div>
          </section>
        </div>
      )}

      {tab === 'base' && (
        <section>
          <p style={{ margin: '0 0 0.8rem', color: 'var(--text-muted)' }}>
            כל 6 הדמויות המאוירות זמינות לבחירה בחינם — מעוצבות בנקיות וללא מדבקות חופפות.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {baseItems.map(renderItemCard)}
          </div>
        </section>
      )}

      {tab === 'extras' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {powerupItems.map(renderItemCard)}
          </section>

          <section className="game-card" style={{ borderColor: '#FDE68A', background: '#FFFDF7' }}>
            <h2 style={{ fontSize: '1.18rem', color: '#92400E', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <ShoppingBag size={20} aria-hidden="true" />
              צ׳ופרים אישיים מהמורה (נמסרים בשקט ובעדינות)
            </h2>
            <p style={{ margin: '0 0 0.85rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              כשצוברים הרבה מטבעות של התמדה, אפשר להזמין צ׳ופר אישי שמחזק אותך בלי להביך אף אחד בכיתה.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.85rem' }}>
              {vouchers.map((v) => {
                const canAfford = student.effortCoins >= v.cost;
                return (
                  <div
                    key={v.id}
                    style={{
                      background: '#FFFFFF',
                      border: '1.5px solid #FDE68A',
                      borderRadius: 16,
                      padding: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '0.7rem',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '1.8rem' }}>{v.icon}</div>
                      <h3 style={{ fontSize: '1.02rem', color: '#78350F', margin: '0.2rem 0' }}>{v.title}</h3>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{v.description}</p>
                    </div>
                    <button
                      type="button"
                      className={canAfford ? 'btn-gold' : 'btn-soft'}
                      onClick={() => {
                        if (!canAfford) {
                          setStatusMsg(`חסרים עוד ${v.cost - student.effortCoins} מטבעות לצ׳ופר "${v.title}"!`);
                          return;
                        }
                        onRedeemVoucher(v);
                        setStatusMsg(`🎉 הבקשה לצ׳ופר "${v.title}" נשלחה בשקט למורה!`);
                      }}
                    >
                      <Sparkles size={15} aria-hidden="true" />
                      ממש צ׳ופר (🪙 {v.cost})
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
