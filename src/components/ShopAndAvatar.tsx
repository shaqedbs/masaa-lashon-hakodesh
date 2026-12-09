import React, { useState } from 'react';
import { ArrowRight, Check, ShoppingBag, Sparkles } from 'lucide-react';
import type { AvatarConfig, StudentProfile, TeacherVoucherDefinition } from '../types/models';
import { filterCatalogByGender, type ShopItem } from '../data/shopCatalog';
import { ToraniAvatar } from './ToraniAvatar';

interface ShopAndAvatarProps {
  student: StudentProfile;
  vouchers: TeacherVoucherDefinition[];
  onBack: () => void;
  onUpdateAvatarFree: (nextAvatar: AvatarConfig) => void;
  onBuyItem: (item: ShopItem) => void;
  onRedeemVoucher: (voucher: TeacherVoucherDefinition) => void;
}

export const ShopAndAvatar: React.FC<ShopAndAvatarProps> = ({
  student,
  vouchers,
  onBack,
  onUpdateAvatarFree,
  onBuyItem,
  onRedeemVoucher,
}) => {
  const [tab, setTab] = useState<'kippah_hair' | 'clothes_props' | 'room_companions' | 'powerups_vouchers'>('kippah_hair');
  const [statusMsg, setStatusMsg] = useState('');

  const catalog = filterCatalogByGender(student.gender);

  const isEquipped = (item: ShopItem): boolean => {
    switch (item.slot) {
      case 'kippah':
        return student.avatar.kippah === item.value;
      case 'hair':
        return student.avatar.hairStyle === item.value;
      case 'peyot':
        return student.avatar.peyot === item.value;
      case 'shirt':
        return student.avatar.shirt === item.value;
      case 'tzitzit':
        return student.avatar.tzitzitOut === (item.value === 'true');
      case 'glasses':
        return student.avatar.glasses === item.value;
      case 'accessory':
        return student.avatar.accessory === item.value;
      case 'companion':
        return student.avatar.companion === item.value;
      case 'room':
        return student.avatar.roomTheme === item.value;
      default:
        return false;
    }
  };

  const applyItem = (item: ShopItem) => {
    const av = { ...student.avatar };
    if (item.slot === 'kippah') av.kippah = item.value as AvatarConfig['kippah'];
    if (item.slot === 'hair') av.hairStyle = item.value as AvatarConfig['hairStyle'];
    if (item.slot === 'peyot') av.peyot = item.value as AvatarConfig['peyot'];
    if (item.slot === 'shirt') av.shirt = item.value as AvatarConfig['shirt'];
    if (item.slot === 'tzitzit') av.tzitzitOut = !av.tzitzitOut;
    if (item.slot === 'glasses') av.glasses = item.value as AvatarConfig['glasses'];
    if (item.slot === 'accessory') av.accessory = item.value as AvatarConfig['accessory'];
    if (item.slot === 'companion') av.companion = item.value as AvatarConfig['companion'];
    if (item.slot === 'room') av.roomTheme = item.value as AvatarConfig['roomTheme'];
    onUpdateAvatarFree(av);
    setStatusMsg(`✨ הותאם בהצלחה: ${item.title}`);
  };

  const handleAction = (item: ShopItem) => {
    const owned = item.cost === 0 || student.ownedItemIds.includes(item.id);
    if (item.slot === 'powerup') {
      if (student.effortCoins < item.cost) {
        setStatusMsg('אין עדיין מספיק מטבעות — שחק עוד משימה אחת!');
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
        setStatusMsg(`חסרים לך עוד ${item.cost - student.effortCoins} מטבעות לפריט הזה!`);
        return;
      }
      onBuyItem(item);
      setStatusMsg(`🎉 תתחדש! רכשת והלבשת: ${item.title}`);
    }
  };

  const filteredItems = catalog.filter((item) => {
    if (tab === 'kippah_hair') return item.slot === 'kippah' || item.slot === 'hair' || item.slot === 'peyot';
    if (tab === 'clothes_props') return item.slot === 'shirt' || item.slot === 'tzitzit' || item.slot === 'glasses' || item.slot === 'accessory';
    if (tab === 'room_companions') return item.slot === 'companion' || item.slot === 'room';
    return item.slot === 'powerup';
  });

  const companionLabels: Record<AvatarConfig['companion'], string> = {
    hoopoe: '🐦 הדוכיפת החכמה',
    dove: '🕊️ יונת השלום',
    gazelle: '🦌 הצבי הארצישראלי',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button type="button" className="btn-soft" onClick={onBack}>
          <ArrowRight size={17} aria-hidden="true" />
          חזרה למפה
        </button>
        <div className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.95rem' }}>
          🪙 יתרת מטבעות המאמץ שלך: <strong>{student.effortCoins}</strong>
        </div>
      </div>

      {/* Live Preview Stage */}
      <section className="game-card" style={{ background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFBEB 100%)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <ToraniAvatar avatar={student.avatar} size={160} showRoom />
            <div style={{ marginTop: '0.45rem', fontSize: '0.84rem', fontWeight: 700, color: 'var(--teal-ink)' }}>
              מלווה: {companionLabels[student.avatar.companion]} • 📚 {student.completedPassages.length} ספרים על המדף
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 230 }}>
            <h1 style={{ fontSize: '1.38rem', color: 'var(--teal-dark)', marginBottom: '0.35rem' }}>
              סטודיו האווטאר והחנות של {student.name}
            </h1>
            <p style={{ margin: '0 0 0.85rem', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              התאם את הכיפה, הפאות, הציציות בחוץ, חדר החוקר והכלים — מותאם ב-100% לאווירה התורנית שלנו.
            </p>

            {/* Quick skin, hair color & tzitzit controls */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>גוון עור:</span>
                {(['#F6D2B5', '#E5B48C', '#C88E63', '#8D5B3C'] as const).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    aria-label="גוון עור"
                    onClick={() => onUpdateAvatarFree({ ...student.avatar, skinTone: tone })}
                    style={{
                      width: 28,
                      height: 28,
                      minBlockSize: 28,
                      minInlineSize: 28,
                      borderRadius: '50%',
                      background: tone,
                      border: student.avatar.skinTone === tone ? '3px solid var(--teal-primary)' : '1.5px solid #94A3B8',
                    }}
                  />
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>צבע שיער:</span>
                {(['#1E1B18', '#4A3222', '#7C4F2B', '#B88340'] as const).map((hc) => (
                  <button
                    key={hc}
                    type="button"
                    aria-label="צבע שיער"
                    onClick={() => onUpdateAvatarFree({ ...student.avatar, hairColor: hc })}
                    style={{
                      width: 28,
                      height: 28,
                      minBlockSize: 28,
                      minInlineSize: 28,
                      borderRadius: '50%',
                      background: hc,
                      border: student.avatar.hairColor === hc ? '3px solid var(--gold-primary)' : '1.5px solid #94A3B8',
                    }}
                  />
                ))}
              </div>

              <button
                type="button"
                className={student.avatar.tzitzitOut ? 'btn-primary' : 'btn-soft'}
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.84rem' }}
                onClick={() => onUpdateAvatarFree({ ...student.avatar, tzitzitOut: !student.avatar.tzitzitOut })}
              >
                {student.avatar.tzitzitOut ? '✓ ציציות בחוץ' : 'ציציות בפנים'}
              </button>
            </div>
          </div>
        </div>
        {statusMsg && (
          <div className="anim-pop" style={{ marginTop: '0.85rem', padding: '0.55rem 0.9rem', borderRadius: 12, background: '#DCFCE7', color: '#166534', fontWeight: 700 }}>
            {statusMsg}
          </div>
        )}
      </section>

      {/* Shop Category Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {(
          [
            { id: 'kippah_hair', label: '🧢 כיפות, תסרוקות ופאות' },
            { id: 'clothes_props', label: '👕 בגדים, ציציות ואביזרים' },
            { id: 'room_companions', label: '🏞️ נוף וחיות כשרות' },
            { id: 'powerups_vouchers', label: '🎁 כלי עזר וצ׳ופרים מהמורה' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? 'btn-primary' : 'btn-soft'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Items Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.85rem' }}>
        {filteredItems.map((item) => {
          const owned = item.cost === 0 || student.ownedItemIds.includes(item.id);
          const equipped = isEquipped(item);
          return (
            <div key={item.id} className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.65rem', borderColor: equipped ? 'var(--teal-primary)' : undefined }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
                  <strong style={{ fontSize: '1.03rem', color: 'var(--teal-dark)' }}>{item.title}</strong>
                  {item.badge && (
                    <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.72rem' }}>
                      {item.badge}
                    </span>
                  )}
                </div>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>{item.subtitle}</p>
              </div>

              {item.slot === 'powerup' ? (
                <button type="button" className="btn-gold" onClick={() => handleAction(item)}>
                  <ShoppingBag size={16} aria-hidden="true" />
                  קנה עוד ({item.cost} 🪙) • יש לך {item.value === 'freezeTimer' ? student.powerUps.freezeTimer : student.powerUps.nikudLens}
                </button>
              ) : equipped ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', padding: '0.55rem', borderRadius: 12, background: 'var(--teal-soft)', color: 'var(--teal-dark)', fontWeight: 700 }}>
                  <Check size={17} aria-hidden="true" />
                  נבחר כעת
                </div>
              ) : owned ? (
                <button type="button" className="btn-soft" onClick={() => handleAction(item)}>
                  הלבש / בחר (שלך!)
                </button>
              ) : (
                <button type="button" className="btn-gold" onClick={() => handleAction(item)}>
                  <Sparkles size={16} aria-hidden="true" />
                  קנה ב-{item.cost} 🪙
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Discreet Teacher Personal Vouchers */}
      {tab === 'powerups_vouchers' && (
        <section className="game-card" style={{ background: '#F0F9FF', borderColor: '#BAE6FD' }}>
          <h2 style={{ fontSize: '1.15rem', color: '#0369A1', marginBottom: '0.35rem' }}>
            📜 צ׳ופרים אישיים מהמורה (נמסרים בשקט ובכבוד — ללא תחרות פומבית בכיתה)
          </h2>
          <p style={{ margin: '0 0 0.85rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            כשתזמין שובר, המורה יקבל התראה אישית ויוכל לשלוח מכתב שבח הביתה או להעניק את הצ׳ופר בעדינות.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))', gap: '0.75rem' }}>
            {vouchers.map((v) => (
              <div key={v.id} style={{ background: '#FFFFFF', borderRadius: 16, padding: '0.9rem', border: '1.5px solid #BAE6FD', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.6rem' }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>{v.icon} {v.title}</div>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{v.description}</p>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={student.effortCoins < v.cost}
                  onClick={() => {
                    onRedeemVoucher(v);
                    setStatusMsg(`🎉 הבקשה ל"${v.title}" נשלחה בשקט למורה!`);
                  }}
                >
                  בקש שובר ({v.cost} 🪙)
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
