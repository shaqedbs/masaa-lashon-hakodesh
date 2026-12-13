import React, { useState } from 'react';
import { ArrowRight, Award, Check, Lock, ShoppingBag, Sparkles, Volume2 } from 'lucide-react';
import type {
  AvatarConfig,
  BaseAvatarId,
  StudentProfile,
  TeacherVoucherDefinition,
} from '../types/models';
import {
  filterCatalogByGender,
  getShelfItemsByTier,
  SHELF_TIER_META,
  type ShopItem,
} from '../data/shopCatalog';
import { playItemAudio, resolvePublicUrl } from '../services/speechEngine';
import { StudentLandscapeBanner } from './ToraniAvatar';

interface ShopAndAvatarProps {
  student: StudentProfile;
  vouchers: TeacherVoucherDefinition[];
  onBack: () => void;
  onUpdateAvatarFree: (nextAvatar: AvatarConfig) => void;
  onBuyItem: (item: ShopItem) => void;
  onRedeemVoucher: (voucher: TeacherVoucherDefinition) => void;
  onOpenRashiAlbum?: () => void;
}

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

  const shelf1Items = getShelfItemsByTier(1);
  const shelf2Items = getShelfItemsByTier(2);
  const shelf3Items = getShelfItemsByTier(3);

  const shelf1OwnedCount = shelf1Items.filter(isOwned).length;
  const shelf2OwnedCount = shelf2Items.filter(isOwned).length;
  const shelf3OwnedCount = shelf3Items.filter(isOwned).length;

  const shelf1Complete = shelf1OwnedCount === shelf1Items.length;
  const shelf2Complete = shelf1Complete && shelf2OwnedCount === shelf2Items.length;

  const defaultShelfTier: 1 | 2 | 3 = shelf2Complete ? 3 : shelf1Complete ? 2 : 1;
  const [selectedShelf, setSelectedShelf] = useState<1 | 2 | 3>(defaultShelfTier);

  const isShelfUnlocked = (tier: 1 | 2 | 3): boolean => {
    if (tier === 1) return true;
    if (tier === 2) return shelf1Complete;
    return shelf2Complete;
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
    const updatedVerb = item.grammaticalGender === 'f' ? 'התעדכנה' : 'התעדכן';
    setStatusMsg(`✨ "${item.title}" ${updatedVerb} מיד!`);
  };

  const handleAction = (item: ShopItem) => {
    if (item.slot === 'studyRoom') {
      const tier = item.shelfTier || 1;
      if (!isShelfUnlocked(tier)) {
        setStatusMsg(`השלם קודם את כל 6 האוצרות במדף ${tier - 1} כדי לפתוח את מדף ${tier}!`);
        return;
      }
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
      const addedVerb = item.grammaticalGender === 'f' ? 'נוספה' : 'נוסף';
      setStatusMsg(`🎉 תתחדש! "${item.title}" ${addedVerb} למדף האישי שלך — לחץ על האוצר כדי לשמוע פנינת לשון!`);
      return;
    }

    if (item.slot === 'powerup') {
      if (student.effortCoins < item.cost) {
        setStatusMsg(`חסרים לך עוד ${item.cost - student.effortCoins} מטבעות לכלי העזר — כל תרגול מקרב אותך!`);
        return;
      }
      onBuyItem(item);
      const addedVerb = item.grammaticalGender === 'f' ? 'נוספה' : 'נוסף';
      setStatusMsg(`🎉 תתחדש! "${item.title}" ${addedVerb} לכלי העזר שלך!`);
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
      const updatedVerb = item.grammaticalGender === 'f' ? 'התעדכנה' : 'התעדכן';
      setStatusMsg(`🎉 תתחדש! "${item.title}" ${updatedVerb} מיד!`);
    }
  };

  const activeShelfItems =
    selectedShelf === 1 ? shelf1Items : selectedShelf === 2 ? shelf2Items : shelf3Items;
  const activeShelfMeta = SHELF_TIER_META[selectedShelf];
  const activeShelfUnlocked = isShelfUnlocked(selectedShelf);
  const activeShelfOwnedCount = activeShelfItems.filter(isOwned).length;
  const activeShelfComplete = activeShelfUnlocked && activeShelfOwnedCount === activeShelfItems.length;

  const roomItems = catalog.filter((i) => i.slot === 'room');
  const companionItems = catalog.filter((i) => i.slot === 'companion');
  const baseItems = catalog.filter((i) => i.slot === 'baseAvatar');
  const powerupItems = catalog.filter((i) => i.slot === 'powerup');

  const totalTreasuresOwned = shelf1OwnedCount + shelf2OwnedCount + shelf3OwnedCount;
  const totalTreasuresAvailable = shelf1Items.length + shelf2Items.length + shelf3Items.length;

  const renderItemCard = (item: ShopItem) => {
    const owned = isOwned(item);
    const equipped = isEquipped(item);
    const canAfford = student.effortCoins >= item.cost;
    const pct = item.cost > 0 ? Math.min(100, Math.round((student.effortCoins / item.cost) * 100)) : 100;
    const lockedByShelf = item.slot === 'studyRoom' && !isShelfUnlocked(item.shelfTier || 1);
    const isObjectVisual = item.slot === 'companion' || item.slot === 'studyRoom' || item.slot === 'powerup';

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
          opacity: lockedByShelf ? 0.72 : 1,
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
                height: 124,
                borderRadius: 14,
                background: isObjectVisual ? '#FFFFFF' : '#FEF3C7',
                border: isObjectVisual ? '1px solid var(--border-subtle)' : 'none',
                overflow: 'hidden',
                marginBottom: '0.55rem',
                padding: isObjectVisual ? '0.35rem' : 0,
              }}
            >
              <img
                src={resolvePublicUrl(item.previewImg)}
                alt={item.title}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: isObjectVisual ? 'contain' : 'cover',
                  display: 'block',
                  filter: lockedByShelf ? 'grayscale(0.7)' : 'none',
                }}
              />
            </div>
          ) : (
            <div
              style={{
                width: '100%',
                height: 124,
                borderRadius: 14,
                background: 'linear-gradient(135deg, #F5F3FF 0%, #FFFBEB 100%)',
                border: `1.5px solid ${item.accentColor || '#DDD6FE'}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.3rem',
                marginBottom: '0.55rem',
                color: item.accentColor || '#5B21B6',
              }}
            >
              {lockedByShelf ? <Lock size={28} aria-hidden="true" /> : <Award size={32} aria-hidden="true" />}
              <span style={{ fontSize: '0.74rem', fontWeight: 800 }}>
                {lockedByShelf ? 'ייפתח עם מדף 3' : 'אוצר מדף 3'}
              </span>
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
          {!lockedByShelf && !owned && item.cost > 0 && !canAfford && (
            <div style={{ marginBottom: '0.45rem' }}>
              <div style={{ height: 7, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: '#F59E0B', borderRadius: 999 }} />
              </div>
              <div style={{ fontSize: '0.75rem', color: '#92400E', marginTop: '0.2rem', fontWeight: 700 }}>
                חסרים עוד {item.cost - student.effortCoins} 🪙
              </div>
            </div>
          )}

          <button
            type="button"
            className={
              lockedByShelf
                ? 'btn-soft'
                : item.slot === 'studyRoom' && owned
                  ? 'btn-primary'
                  : equipped
                    ? 'btn-soft'
                    : owned
                      ? 'btn-primary'
                      : canAfford
                        ? 'btn-gold'
                        : 'btn-soft'
            }
            disabled={lockedByShelf || (item.slot !== 'studyRoom' && equipped)}
            onClick={() => handleAction(item)}
            style={{ width: '100%', fontSize: '0.9rem' }}
          >
            {lockedByShelf ? (
              <>
                <Lock size={15} aria-hidden="true" />
                השלם את מדף {(item.shelfTier || 2) - 1}
              </>
            ) : item.slot === 'studyRoom' && owned ? (
              <>
                <Volume2 size={16} aria-hidden="true" />
                שמע פנינת לשון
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button type="button" className="btn-soft" onClick={onBack}>
          <ArrowRight size={17} aria-hidden="true" />
          חזרה למפה
        </button>
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <span className="pill-badge" style={{ background: '#F0FDFA', color: '#0F766E', border: '1px solid #99F6E4' }}>
            📚 אוצרות בספרייה: {totalTreasuresOwned}/{totalTreasuresAvailable}
          </span>
          {(student.powerUps.freezeTimer > 0 || student.powerUps.nikudLens > 0) && (
            <span className="pill-badge" style={{ background: '#EEF2FF', color: '#3730A3', border: '1px solid #C7D2FE' }}>
              כלי עזר: {student.powerUps.freezeTimer + student.powerUps.nikudLens}
            </span>
          )}
        </div>
      </div>

      {/* Wide Landscape Hero Banner with Avatar + Learning Companion */}
      <StudentLandscapeBanner
        avatar={student.avatar}
        avatarSize={108}
        action={
          onOpenRashiAlbum && (
            <button type="button" className="btn-gold" onClick={onOpenRashiAlbum}>
              <Sparkles size={16} aria-hidden="true" />
              קלפי חבורת רש״י ←
            </button>
          )
        }
      >
        <h1 style={{ fontSize: '1.42rem', color: '#FFFFFF', margin: '0 0 0.25rem', textShadow: '0 2px 8px rgba(0,0,0,0.45)' }}>
          ספריית הגיבור והאווטאר של {student.name}
        </h1>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.92)', fontSize: '0.92rem', lineHeight: 1.5, textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}>
          השלם מדפי אוצרות לנקודות כיתה, בחר נוף לבאנר שלך ושדרג שותף למידה (+2 🪙 בכל תרגול).
        </p>
      </StudentLandscapeBanner>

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
          📚 המדף האישי
        </button>
        <button type="button" className={tab === 'frames' ? 'btn-primary' : 'btn-soft'} onClick={() => setTab('frames')}>
          🖼️ באנר ושותף למידה
        </button>
        <button type="button" className={tab === 'base' ? 'btn-primary' : 'btn-soft'} onClick={() => setTab('base')}>
          🧑 חזות הדמות (חינם)
        </button>
        <button type="button" className={tab === 'extras' ? 'btn-primary' : 'btn-soft'} onClick={() => setTab('extras')}>
          🎁 כלי עזר וצ׳ופרים
        </button>
      </div>

      {tab === 'studyRoom' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* 3-Tier Shelf Selector */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            {([1, 2, 3] as const).map((tier) => {
              const items = tier === 1 ? shelf1Items : tier === 2 ? shelf2Items : shelf3Items;
              const count = items.filter(isOwned).length;
              const unlocked = isShelfUnlocked(tier);
              const done = unlocked && count === items.length;
              return (
                <button
                  key={tier}
                  type="button"
                  className={selectedShelf === tier ? 'btn-gold' : 'btn-soft'}
                  onClick={() => setSelectedShelf(tier)}
                  style={{ fontSize: '0.86rem', padding: '0.45rem 0.85rem' }}
                >
                  {done ? '🏆 ' : !unlocked ? '🔒 ' : ''}
                  מדף {tier} ({count}/6)
                </button>
              );
            })}
          </div>

          {/* Interactive Illustrated Shelf */}
          <section className="game-card" style={{ background: '#FFFDF7', borderColor: '#FDE68A' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.55rem' }}>
              <div>
                <h2 style={{ fontSize: '1.12rem', color: '#92400E', margin: 0 }}>
                  {activeShelfMeta.title}
                </h2>
                <p style={{ margin: '0.15rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {activeShelfComplete
                    ? `🏆 כל הכבוד! זכית ב"${activeShelfMeta.badge}" ונשלחה המלצה ל-${activeShelfMeta.bonusClassPoints} נקודות כיתה למחנך!`
                    : activeShelfUnlocked
                      ? activeShelfMeta.subtitle
                      : `השלם את כל 6 האוצרות במדף ${selectedShelf - 1} כדי לפתוח את מדף ${selectedShelf}.`}
                </p>
              </div>
              {activeShelfComplete && (
                <span className="pill-badge" style={{ background: '#DCFCE7', color: '#166534', border: '1.5px solid #86EFAC' }}>
                  <Award size={15} aria-hidden="true" />
                  {activeShelfMeta.badge} • +{activeShelfMeta.bonusClassPoints} נק׳ כיתה
                </span>
              )}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(118px, 1fr))',
                gap: '0.65rem',
                padding: '0.85rem',
                borderRadius: 16,
                background: 'linear-gradient(180deg, #FEF3C7 0%, #FDE68A 100%)',
                borderBottom: '8px solid #92400E',
              }}
            >
              {activeShelfItems.map((item) => {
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
                      background: owned ? '#FFFFFF' : 'rgba(255,255,255,0.52)',
                      border: `2px solid ${owned ? (item.accentColor || '#D97706') : '#CBD5E1'}`,
                      borderRadius: 14,
                      padding: '0.55rem 0.45rem',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.3rem',
                      opacity: owned ? 1 : 0.72,
                      cursor: owned ? 'pointer' : 'default',
                    }}
                  >
                    {item.previewImg ? (
                      <img
                        src={resolvePublicUrl(item.previewImg)}
                        alt={item.title}
                        style={{
                          width: 64,
                          height: 64,
                          objectFit: 'contain',
                          display: 'block',
                          filter: owned ? 'none' : 'grayscale(1) opacity(0.55)',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 64,
                          height: 64,
                          borderRadius: 12,
                          background: '#F5F3FF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: owned ? (item.accentColor || '#5B21B6') : '#94A3B8',
                        }}
                      >
                        {owned ? <Award size={28} aria-hidden="true" /> : <Lock size={22} aria-hidden="true" />}
                      </div>
                    )}
                    <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#1E293B', textAlign: 'center' }}>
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
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                {activeFactItem.previewImg && (
                  <img
                    src={resolvePublicUrl(activeFactItem.previewImg)}
                    alt=""
                    style={{ width: 44, height: 44, objectFit: 'contain', flexShrink: 0 }}
                  />
                )}
                <span>{activeFactItem.learningFactHe}</span>
              </div>
            )}
          </section>

          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {activeShelfItems.map(renderItemCard)}
          </section>
        </div>
      )}

      {tab === 'frames' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          <section>
            <h2 style={{ fontSize: '1.12rem', color: 'var(--teal-dark)', marginBottom: '0.6rem' }}>
              שותפי למידה (+2 🪙 בונוס בכל תרגול)
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
              {companionItems.map(renderItemCard)}
            </div>
          </section>

          <section>
            <h2 style={{ fontSize: '1.12rem', color: 'var(--teal-dark)', marginBottom: '0.6rem' }}>
              נופי ארץ ישראל לבאנר האישי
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
            בחר את הדמות שהכי מתאימה לך — כל 6 הדמויות זמינות בחינם!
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
            <h2 style={{ fontSize: '1.15rem', color: '#92400E', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <ShoppingBag size={20} aria-hidden="true" />
              צ׳ופרים אישיים מהמורה
            </h2>
            <p style={{ margin: '0 0 0.85rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              כשצוברים מטבעות של התמדה, אפשר להזמין צ׳ופר אישי שנמסר בשקט ובעדינות.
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
                      <div style={{ fontSize: '1.6rem' }}>{v.icon}</div>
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
