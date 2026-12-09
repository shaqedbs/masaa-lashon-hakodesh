import React, { useState } from 'react';
import { ArrowRight, Check, ShoppingBag, Sparkles, Lock } from 'lucide-react';
import type {
  AvatarConfig,
  BaseAvatarId,
  StudentProfile,
  TeacherVoucherDefinition,
  WearableHatId,
  WearableScarfId,
  WearableSunglassesId,
} from '../types/models';
import { filterCatalogByGender, type ShopItem } from '../data/shopCatalog';
import { resolvePublicUrl } from '../services/speechEngine';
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

export const ShopAndAvatar: React.FC<ShopAndAvatarProps> = ({
  student,
  vouchers,
  onBack,
  onUpdateAvatarFree,
  onBuyItem,
  onRedeemVoucher,
  onOpenRashiAlbum,
}) => {
  const [tab, setTab] = useState<'base' | 'wearables' | 'extras'>('wearables');
  const [statusMsg, setStatusMsg] = useState('');

  const catalog = filterCatalogByGender(student.gender);

  const isEquipped = (item: ShopItem): boolean => {
    switch (item.slot) {
      case 'baseAvatar':
        return student.avatar.baseAvatarId === item.value;
      case 'hat':
        return student.avatar.hat === item.value;
      case 'sunglasses':
        return student.avatar.sunglasses === item.value;
      case 'scarf':
        return student.avatar.scarf === item.value;
      case 'room':
        return student.avatar.roomTheme === item.value;
      default:
        return false;
    }
  };

  const applyItem = (item: ShopItem) => {
    const av = { ...student.avatar };
    if (item.slot === 'baseAvatar') av.baseAvatarId = item.value as BaseAvatarId;
    if (item.slot === 'hat') av.hat = item.value as WearableHatId;
    if (item.slot === 'sunglasses') av.sunglasses = item.value as WearableSunglassesId;
    if (item.slot === 'scarf') av.scarf = item.value as WearableScarfId;
    if (item.slot === 'room') av.roomTheme = item.value as AvatarConfig['roomTheme'];
    onUpdateAvatarFree(av);
    setStatusMsg(`✨ הותאם על הדמות: ${item.title}`);
  };

  const handleAction = (item: ShopItem) => {
    const owned = item.cost === 0 || student.ownedItemIds.includes(item.id);
    if (item.slot === 'powerup') {
      if (student.effortCoins < item.cost) {
        setStatusMsg(`חסרים לך עוד ${item.cost - student.effortCoins} מטבעות לכלי העזר — כל תרגול מקרב אותך!`);
        return;
      }
      onBuyItem(item);
      setStatusMsg(`🎉 רכשת כלי עזר: ${item.title}!`);
      return;
    }

    if (owned) {
      applyItem(item);
    } else {
      if (student.effortCoins < item.cost) {
        setStatusMsg(`חסרים לך עוד ${item.cost - student.effortCoins} מטבעות עבור "${item.title}"!`);
        return;
      }
      onBuyItem(item);
      setStatusMsg(`🎉 תתחדש! הפריט "${item.title}" התלבש מיד על הדמות שלך!`);
    }
  };

  const baseItems = catalog.filter((i) => i.slot === 'baseAvatar');
  const hatItems = catalog.filter((i) => i.slot === 'hat');
  const shadeItems = catalog.filter((i) => i.slot === 'sunglasses');
  const scarfItems = catalog.filter((i) => i.slot === 'scarf');
  const extraItems = catalog.filter((i) => i.slot === 'room' || i.slot === 'powerup');

  const renderWearableCard = (item: ShopItem) => {
    const owned = item.cost === 0 || student.ownedItemIds.includes(item.id);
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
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

          {item.previewImg && (
            <div
              style={{
                width: '100%',
                height: 110,
                borderRadius: 14,
                background: item.slot === 'baseAvatar' ? '#FEF3C7' : 'linear-gradient(135deg, #F8FAFC 0%, #EEF2FF 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                marginBottom: '0.5rem',
              }}
            >
              <img
                src={resolvePublicUrl(item.previewImg)}
                alt={item.title}
                style={{
                  maxHeight: item.slot === 'baseAvatar' ? '100%' : '86%',
                  maxWidth: item.slot === 'baseAvatar' ? '100%' : '86%',
                  objectFit: item.slot === 'baseAvatar' ? 'cover' : 'contain',
                  width: item.slot === 'baseAvatar' ? '100%' : 'auto',
                  height: item.slot === 'baseAvatar' ? '100%' : 'auto',
                }}
              />
            </div>
          )}

          <h3 style={{ fontSize: '1rem', color: 'var(--text-ink)', marginBottom: '0.2rem' }}>{item.title}</h3>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>{item.subtitle}</p>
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
            className={equipped ? 'btn-soft' : owned ? 'btn-primary' : canAfford ? 'btn-gold' : 'btn-soft'}
            disabled={equipped}
            onClick={() => handleAction(item)}
            style={{ width: '100%', fontSize: '0.9rem' }}
          >
            {equipped ? (
              <>
                <Check size={16} aria-hidden="true" />
                מולבש עליך כעת
              </>
            ) : owned ? (
              'הלבש על הדמות'
            ) : canAfford ? (
              `קנה והלבש (🪙 ${item.cost})`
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
        <div className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.95rem' }}>
          🪙 מטבעות המאמץ שלך: <strong>{student.effortCoins}</strong>
        </div>
      </div>

      {/* Live Preview Stage */}
      <section className="game-card" style={{ background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFBEB 100%)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.4rem', alignItems: 'center' }}>
          <ToraniAvatar avatar={student.avatar} size={172} showRoom />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 style={{ fontSize: '1.45rem', color: 'var(--teal-dark)', marginBottom: '0.3rem' }}>
              הסטודיו והחנות של {student.name}
            </h1>
            <p style={{ margin: '0 0 0.75rem', color: 'var(--text-muted)', fontSize: '0.94rem' }}>
              בחר את המראה הכללי שלך בחינם, והשתמש במטבעות הלמידה כדי להלביש ישירות על הדמות כובעים, משקפי שמש וצעיפים!
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: onOpenRashiAlbum ? '0.8rem' : 0 }}>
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

      {/* Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button type="button" className={tab === 'base' ? 'btn-primary' : 'btn-soft'} onClick={() => setTab('base')}>
          🧑 מראה כללי (חינם לבחירה)
        </button>
        <button type="button" className={tab === 'wearables' ? 'btn-primary' : 'btn-soft'} onClick={() => setTab('wearables')}>
          🧢 כובעים, משקפיים וצעיפים
        </button>
        <button type="button" className={tab === 'extras' ? 'btn-primary' : 'btn-soft'} onClick={() => setTab('extras')}>
          📜 רקעים, כלי עזר וצ׳ופרים
        </button>
      </div>

      {tab === 'base' && (
        <section>
          <p style={{ margin: '0 0 0.8rem', color: 'var(--text-muted)' }}>
            כל 6 הדמויות המאוירות פתוחות לבחירה בחינם — האביזרים שתקנה יתלבשו אוטומטית על הדמות שתבחר!
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {baseItems.map(renderWearableCard)}
          </div>
        </section>
      )}

      {tab === 'wearables' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section>
            <h2 style={{ fontSize: '1.15rem', color: 'var(--teal-dark)', marginBottom: '0.6rem' }}>
              🧢 כובעים ישראליים וחורפיים
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: '0.85rem' }}>
              {hatItems.map(renderWearableCard)}
            </div>
          </section>

          <section>
            <h2 style={{ fontSize: '1.15rem', color: 'var(--teal-dark)', marginBottom: '0.6rem' }}>
              🕶️ משקפי שמש
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: '0.85rem' }}>
              {shadeItems.map(renderWearableCard)}
            </div>
          </section>

          <section>
            <h2 style={{ fontSize: '1.15rem', color: 'var(--teal-dark)', marginBottom: '0.6rem' }}>
              🧣 צעיפים סרוגים
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: '0.85rem' }}>
              {scarfItems.map(renderWearableCard)}
            </div>
          </section>
        </div>
      )}

      {tab === 'extras' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {extraItems.map(renderWearableCard)}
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
