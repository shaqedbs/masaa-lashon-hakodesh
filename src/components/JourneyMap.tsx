import React, { useMemo } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Flame,
  Hammer,
  KeyRound,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { Classroom, HolidayKey, StoryConfig, StudentProfile, TeacherAssignment } from '../types/models';
import { g, STATION_META } from '../data/i18nGender';
import { PASSAGES_BANK } from '../data/passagesBank';
import { CHUMASH_VOCAB } from '../data/chumashVocab';
import { VOCAB_BANK } from '../data/vocabBank';
import { READING_DETECTIVE_BANK } from '../data/readingDetectiveBank';
import { SENTENCE_BANK } from '../data/sentenceBank';
import { getSagaCampaignMeta, RASHI_EPISODES, RASHI_HEROES } from '../data/rashiSagaBank';
import { getActiveHolidayPrep, getHebrewDayInfo } from '../services/hebrewCalendar';
import { countCompletedMissionsAtStation, isReadyForGateChallenge } from '../services/adaptiveEngine';
import { resolvePublicUrl } from '../services/speechEngine';
import { HoopoeMascot } from './HoopoeMascot';
import { StudentLandscapeBanner } from './ToraniAvatar';

export type ActiveGameRoute =
  | { view: 'map' }
  | { view: 'detective'; assignment?: TeacherAssignment }
  | { view: 'word_bridge'; track?: 'chumash' | 'everyday' | 'false_gender' | 'winter_holidays'; assignment?: TeacherAssignment }
  | { view: 'sentences'; assignment?: TeacherAssignment }
  | { view: 'comprehension'; passageId?: string; filter?: 'all' | 'winter_nature' | 'holiday'; assignment?: TeacherAssignment }
  | { view: 'gate_challenge' }
  | { view: 'review_box' }
  | { view: 'shop' }
  | { view: 'rashi_club' }
  | { view: 'ulpan_hub'; activity?: 'alefbet' | 'nikkud' | 'survival' | 'meaning_bridge' | 'worksheet' };

interface JourneyMapProps {
  student: StudentProfile;
  classroom?: Classroom;
  assignments: TeacherAssignment[];
  storyConfig?: StoryConfig;
  previewHolidayOverride: HolidayKey | null;
  onNavigate: (route: ActiveGameRoute) => void;
}

export const JourneyMap: React.FC<JourneyMapProps> = ({
  student,
  classroom: _classroom,
  assignments,
  storyConfig = { activeCampaigns: ['saga-genizah'], pacingMode: 'multi_month', seasonNumber: 1 },
  previewHolidayOverride,
  onNavigate,
}) => {
  const dayInfo = useMemo(() => getHebrewDayInfo(new Date()), []);
  const activeHoliday = useMemo(() => {
    if (previewHolidayOverride) {
      const overrideDates: Record<HolidayKey, Date> = {
        rosh_hashanah: new Date(2026, 8, 5),
        yom_kippur: new Date(2026, 8, 17),
        sukkot: new Date(2026, 8, 23),
        chanukah: new Date(2026, 10, 28),
        tu_bishvat: new Date(2027, 0, 15),
        purim: new Date(2027, 2, 14),
        pesach: new Date(2027, 3, 12),
        yom_haatzmaut: new Date(2027, 4, 5),
        shavuot: new Date(2027, 5, 3),
      };
      return getActiveHolidayPrep(overrideDates[previewHolidayOverride], []);
    }
    return getActiveHolidayPrep(new Date(), student.completedHolidays);
  }, [previewHolidayOverride, student.completedHolidays]);

  const currentMeta = STATION_META.find((s) => s.station === student.currentStation)!;
  const openMistakes = student.errorLog.filter((e) => !e.resolved);
  const completedMissionsAtStation = useMemo(
    () => countCompletedMissionsAtStation(student, PASSAGES_BANK),
    [student]
  );
  const gateReady = isReadyForGateChallenge(student, completedMissionsAtStation);

  const completedQuests = student.completedQuests || [];
  const newDetectiveCount = useMemo(
    () =>
      READING_DETECTIVE_BANK.filter(
        (i) => i.level <= student.currentStation && !completedQuests.includes(i.id)
      ).length,
    [student.currentStation, completedQuests]
  );
  const newVocabCount = useMemo(
    () =>
      [...CHUMASH_VOCAB, ...VOCAB_BANK].filter(
        (i) => i.level <= student.currentStation && !completedQuests.includes(i.id)
      ).length,
    [student.currentStation, completedQuests]
  );
  const newSentenceCount = useMemo(
    () =>
      SENTENCE_BANK.filter(
        (i) => i.level <= student.currentStation && !completedQuests.includes(i.id)
      ).length,
    [student.currentStation, completedQuests]
  );
  const newPassageCount = useMemo(
    () =>
      PASSAGES_BANK.filter(
        (p) => p.level <= student.currentStation && !student.completedPassages.includes(p.id)
      ).length,
    [student.currentStation, student.completedPassages]
  );

  const myAssignments = assignments.filter((a) => {
    if (a.classId !== student.classId) return false;
    if (a.targetType === 'student') {
      return a.targetStudentIds?.includes(student.id);
    }
    return true;
  });

  const pendingAssignment = myAssignments.find((a) => !a.results[student.id]);
  const nextUnreadPassage = useMemo(
    () =>
      PASSAGES_BANK.find(
        (p) => p.level === student.currentStation && !student.completedPassages.includes(p.id)
      ) ||
      PASSAGES_BANK.find(
        (p) => p.level <= student.currentStation && !student.completedPassages.includes(p.id)
      ),
    [student.completedPassages, student.currentStation]
  );

  // Single clear Primary Next-Step Recommendation (decluttered UX)
  const primaryAction = useMemo(() => {
    if (pendingAssignment) {
      return {
        badge: pendingAssignment.isQuiz ? '📝 בוחן מהמורה' : '📋 משימה מהמורה',
        title: pendingAssignment.title,
        subtitle: pendingAssignment.description,
        cta: g('בוא נבצע את המשימה ←', 'בואי נבצע את המשימה ←', student.gender),
        onClick: () => {
          if (pendingAssignment.builtInPackId?.startsWith('pas-')) {
            onNavigate({
              view: 'comprehension',
              passageId: pendingAssignment.builtInPackId,
              assignment: pendingAssignment,
            });
          } else {
            onNavigate({ view: 'word_bridge', track: 'chumash', assignment: pendingAssignment });
          }
        },
      };
    }

    if (student.ulpanStage === 'pre_reader') {
      return {
        badge: '🌟 צעד ראשון באולפן',
        title: 'עברית מהשמיעה, אלף-בית ותנועות',
        subtitle: 'משחקוני בונוס קצרים עם הסברים ברורים',
        cta: g('התחל בפינת האולפן ←', 'התחילי בפינת האולפן ←', student.gender),
        onClick: () => onNavigate({ view: 'ulpan_hub', activity: 'alefbet' }),
      };
    }

    if (openMistakes.length >= 3) {
      return {
        badge: `📦 ${openMistakes.length} מילים לחיזוק`,
        title: 'תיבת התיקונים מחכה לך (+32 🪙)',
        subtitle: 'חיזוק קצר של טעויות קודמות מזכה בבונוס התמדה',
        cta: g('תקן מילים עכשיו ←', 'תקני מילים עכשיו ←', student.gender),
        onClick: () => onNavigate({ view: 'review_box' }),
      };
    }

    if (nextUnreadPassage) {
      return {
        badge: '📖 מומלץ בשבילך',
        title: nextUnreadPassage.titlePlain,
        subtitle: nextUnreadPassage.subtitleHe,
        cta: g('קרא ופתור משימות ←', 'קראי ופתרי משימות ←', student.gender),
        onClick: () => onNavigate({ view: 'comprehension', passageId: nextUnreadPassage.id }),
      };
    }

    return {
      badge: '📜 מילות יציאת מצרים',
      title: 'תרגול מילים וביטויים יומי',
      subtitle: g(
        'בחר משמעות נכונה וצבור מטבעות מאמץ',
        'בחרי משמעות נכונה וצברי מטבעות מאמץ',
        student.gender
      ),
      cta: g('התחל תרגול קצר ←', 'התחילי תרגול קצר ←', student.gender),
      onClick: () => onNavigate({ view: 'word_bridge', track: 'chumash' }),
    };
  }, [
    pendingAssignment,
    student.ulpanStage,
    student.currentStation,
    student.gender,
    openMistakes.length,
    nextUnreadPassage,
    onNavigate,
  ]);

  const ownedCount = student.storyProgress?.ownedHeroIds?.length || 1;
  const activeEpisodeIds = useMemo(() => new Set(RASHI_EPISODES.map((e) => e.id)), []);
  const doneCount = (student.storyProgress?.completedEpisodeIds || []).filter((id) =>
    activeEpisodeIds.has(id)
  ).length;
  const activeCamp = getSagaCampaignMeta(storyConfig.activeCampaigns[0]);
  const firstHero = RASHI_HEROES[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* 1. Wide Landscape Banner with Avatar + Learning Companion */}
      <StudentLandscapeBanner
        avatar={student.avatar}
        avatarSize={92}
        action={
          <button
            type="button"
            className="btn-soft"
            style={{ background: 'rgba(255,255,255,0.95)', fontSize: '0.86rem' }}
            onClick={() => onNavigate({ view: 'shop' })}
          >
            📚 החדר והחנות שלי
          </button>
        }
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.35rem' }}>
          <span
            className="pill-badge"
            style={{ background: 'rgba(255, 255, 255, 0.92)', color: '#92400E', fontSize: '0.76rem' }}
          >
            <CalendarDays size={13} aria-hidden="true" />
            {dayInfo.hebrewDateStr} • {dayInfo.parashaHe}
          </span>
          <span
            className="pill-badge"
            style={{ background: 'rgba(220, 252, 231, 0.95)', color: '#166534', fontSize: '0.76rem' }}
          >
            <ShieldCheck size={13} aria-hidden="true" />
            רצף {student.streakDays} ימים <Flame size={13} aria-hidden="true" />
          </span>
        </div>
        <h1
          style={{
            fontSize: 'clamp(1.28rem, 1.08rem + 0.8vw, 1.72rem)',
            color: '#FFFFFF',
            margin: 0,
            textShadow: '0 2px 8px rgba(0, 0, 0, 0.45)',
          }}
          className="nikud-text"
        >
          שָׁלוֹם {student.name}! תחנה {student.currentStation}: {currentMeta.name}
        </h1>
        <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'rgba(255, 255, 255, 0.92)', textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}>
          {currentMeta.subtitle}
        </p>
      </StudentLandscapeBanner>

      {/* Single Clear Next-Step Action Card */}
      <section
        className="game-card"
        style={{
          background: 'linear-gradient(135deg, #FFFFFF 0%, #F0FDFA 100%)',
          borderColor: '#99F6E4',
          padding: '1rem 1.15rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.85rem',
        }}
      >
        <div style={{ minWidth: 210, flex: 1 }}>
          <span className="pill-badge" style={{ background: '#CCFBF1', color: '#0F766E', fontSize: '0.76rem', marginBottom: '0.3rem' }}>
            🎯 הצעד הבא שלך • {primaryAction.badge}
          </span>
          <h2 className="nikud-text" style={{ fontSize: '1.16rem', color: 'var(--teal-dark)', margin: '0.1rem 0' }}>
            {primaryAction.title}
          </h2>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>{primaryAction.subtitle}</p>
        </div>
        <button type="button" className="btn-primary" onClick={primaryAction.onClick}>
          {primaryAction.cta}
        </button>
      </section>

      {/* Holiday card: always visible when a holiday is active (never hidden by a teacher assignment) */}
      {activeHoliday && (
        <section
          className="game-card anim-pop"
          aria-label="הכנה לחג"
          style={{
            background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
            borderColor: '#F59E0B',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.8rem',
          }}
        >
          <div style={{ minWidth: 210, flex: 1 }}>
            <span className="pill-badge" style={{ background: '#FDE68A', color: '#92400E', fontSize: '0.76rem', marginBottom: '0.3rem' }}>
              🕯️ הכנה לחג • {activeHoliday.isTodayHoliday ? 'היום!' : `בעוד ${activeHoliday.daysUntil} ימים`}
              {activeHoliday.hebrewDateLabel ? ` • ${activeHoliday.hebrewDateLabel}` : ''}
              {previewHolidayOverride ? ' • תצוגה מקדימה' : ''}
            </span>
            <h2 className="nikud-text" style={{ fontSize: '1.15rem', color: '#92400E', margin: '0.1rem 0' }}>
              {activeHoliday.titleHe}
            </h2>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#78350F' }}>
              לימוד הלכה ומושגים על פי {activeHoliday.sourceNote}
            </p>
          </div>
          <button
            type="button"
            className="btn-gold"
            onClick={() => onNavigate({ view: 'comprehension', passageId: activeHoliday.passageId })}
          >
            למד על החג עכשיו ←
          </button>
        </section>
      )}

      {/* Gate Challenge Banner (lights up after 2 new missions or mastery threshold — never forced) */}
      {gateReady && (
        <section
          className="game-card anim-pop"
          style={{
            background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
            borderColor: '#F59E0B',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flex: 1, minWidth: 220 }}>
            <HoopoeMascot mood="happy" size={56} animate={false} />
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 800, color: '#92400E', fontSize: '1.08rem' }}>
                <KeyRound size={19} aria-hidden="true" />
                🔑 אתגר מפתח השער — פתח את תחנה {student.currentStation + 1}!
              </div>
              <p style={{ margin: '0.2rem 0 0', color: '#78350F', fontSize: '0.9rem' }}>
                5 חידות קצרות וכיפיות עם הדוכיפת — בלי לחץ ובלי שעון, פותחות את התחנה הבאה (+50 🪙)!
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => onNavigate({ view: 'gate_challenge' })}
          >
            <KeyRound size={17} aria-hidden="true" />
            🔑 אתגר מפתח השער — פתח את תחנה {student.currentStation + 1}!
          </button>
        </section>
      )}

      {/* 2. Core 4 Learning Activities (clean 2x2 / responsive grid) */}
      <section>
        <h2 style={{ fontSize: '1.16rem', color: 'var(--teal-dark)', marginBottom: '0.65rem' }}>
          מִשְׂחֲקֵי הַלְּמִידָה וְהַקְּרִיאָה שֶׁלְּךָ
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))', gap: '0.85rem' }}>
          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.7rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                <div className="pill-badge" style={{ background: '#CCFBF1', color: '#0F766E' }}>
                  <Search size={14} aria-hidden="true" /> דיוק קריאה וניקוד
                </div>
                <span
                  className="pill-badge"
                  style={
                    newDetectiveCount > 0
                      ? { background: '#DCFCE7', color: '#166534', fontSize: '0.74rem', fontWeight: 800 }
                      : { background: '#FEF3C7', color: '#92400E', fontSize: '0.74rem' }
                  }
                >
                  {newDetectiveCount > 0 ? 'חדש! ✨' : 'הושלם ✓ — לחזרה'}
                </span>
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.25rem' }}>בַּלָּשׁ הַקְּרִיאָה</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                קרא ובחר את המילה המדויקת לפי ההקשר והניקוד.
              </p>
            </div>
            <button
              type="button"
              className={newDetectiveCount > 0 ? 'btn-primary' : 'btn-soft'}
              onClick={() => onNavigate({ view: 'detective' })}
            >
              {newDetectiveCount > 0 ? 'שַׂחֵק עַכְשָׁו (+28 🪙)' : 'תִּרְגּוּל חֲזָרָה (+7 🪙)'}
            </button>
          </div>

          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.7rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                <div className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E' }}>
                  <Compass size={14} aria-hidden="true" /> אוצר מילים ויציאת מצרים
                </div>
                <span
                  className="pill-badge"
                  style={
                    newVocabCount > 0
                      ? { background: '#DCFCE7', color: '#166534', fontSize: '0.74rem', fontWeight: 800 }
                      : { background: '#FEF3C7', color: '#92400E', fontSize: '0.74rem' }
                  }
                >
                  {newVocabCount > 0 ? 'חדש! ✨' : 'הושלם ✓ — לחזרה'}
                </span>
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.25rem' }}>גֶּשֶׁר הַמִּלִּים</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                מילים מסיפור יציאת מצרים, יומיום, חגים ומלכודות זכר/נקבה.
              </p>
            </div>
            <button
              type="button"
              className={newVocabCount > 0 ? 'btn-primary' : 'btn-soft'}
              onClick={() => onNavigate({ view: 'word_bridge', track: 'chumash' })}
            >
              {newVocabCount > 0 ? 'לְגֶשֶׁר הַמִּלִּים (+28 🪙)' : 'חֲזָרָה עַל מִלִּים (+7 🪙)'}
            </button>
          </div>

          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.7rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                <div className="pill-badge" style={{ background: '#DCFCE7', color: '#166534' }}>
                  <Hammer size={14} aria-hidden="true" /> התנסחות ותחביר
                </div>
                <span
                  className="pill-badge"
                  style={
                    newSentenceCount > 0
                      ? { background: '#DCFCE7', color: '#166534', fontSize: '0.74rem', fontWeight: 800 }
                      : { background: '#FEF3C7', color: '#92400E', fontSize: '0.74rem' }
                  }
                >
                  {newSentenceCount > 0 ? 'חדש! ✨' : 'הושלם ✓ — לחזרה'}
                </span>
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.25rem' }}>בַּנַּאי הַמִּשְׁפָּטִים</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                בנה משפטים ישראליים ברורים עם מילות קישור.
              </p>
            </div>
            <button
              type="button"
              className={newSentenceCount > 0 ? 'btn-primary' : 'btn-soft'}
              onClick={() => onNavigate({ view: 'sentences' })}
            >
              {newSentenceCount > 0 ? 'בְּנֵה מִשְׁפָּטִים (+28 🪙)' : 'חֲזָרָה עַל מִשְׁפָּטִים (+7 🪙)'}
            </button>
          </div>

          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.7rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                <div className="pill-badge" style={{ background: '#E0F2FE', color: '#0369A1' }}>
                  <BookOpen size={14} aria-hidden="true" /> הבנת הנקרא
                </div>
                <span
                  className="pill-badge"
                  style={
                    newPassageCount > 0
                      ? { background: '#DCFCE7', color: '#166534', fontSize: '0.74rem', fontWeight: 800 }
                      : { background: '#FEF3C7', color: '#92400E', fontSize: '0.74rem' }
                  }
                >
                  {newPassageCount > 0 ? 'חדש! ✨' : 'הושלם ✓ — לחזרה'}
                </span>
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.25rem' }}>סִפְרִיַּת הַסִּפּוּרִים</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                {PASSAGES_BANK.length} סיפורים מדורגים לכל השנה עם משפטים צבועים.
              </p>
            </div>
            <button
              type="button"
              className={newPassageCount > 0 ? 'btn-primary' : 'btn-soft'}
              onClick={() => onNavigate({ view: 'comprehension', filter: 'all' })}
            >
              {newPassageCount > 0 ? 'פְּתַח סִפְרִיָּה (+40 🪙)' : 'סִפּוּרִים לְחֲזָרָה (+10 🪙)'}
            </button>
          </div>
        </div>
      </section>

      {/* 3. Secondary Clean Row: Rashi Club + Mistake Box + Ulpan Corner */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.85rem' }}>
        <div
          className="game-card"
          style={{
            background: 'linear-gradient(135deg, #FFF7ED 0%, #EDE9FE 100%)',
            borderColor: '#C4B5FD',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <img
              src={resolvePublicUrl(firstHero.portraitPath)}
              alt={firstHero.nameNikud}
              style={{
                width: 52,
                height: 66,
                borderRadius: 10,
                objectFit: 'cover',
                border: `2px solid ${firstHero.accentHex}`,
                flexShrink: 0,
              }}
            />
            <div>
              <div style={{ fontWeight: 800, color: '#4C1D95', fontSize: '0.96rem' }}>
                🃏 חבורת רש״י ({ownedCount}/6)
              </div>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {activeCamp.titleNikud} • {doneCount} פרקים
              </p>
            </div>
          </div>
          <button type="button" className="btn-gold" style={{ padding: '0.4rem 0.75rem', fontSize: '0.84rem' }} onClick={() => onNavigate({ view: 'rashi_club' })}>
            לַסִּפּוּר ←
          </button>
        </div>

        <div
          className="game-card"
          style={{
            background: 'linear-gradient(135deg, #FFF7ED 0%, #FFFFFF 100%)',
            borderColor: '#FED7AA',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <div>
            <div style={{ fontWeight: 800, color: '#9A3412', fontSize: '0.96rem' }}>
              📦 תיבת התיקונים ({openMistakes.length})
            </div>
            <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {openMistakes.length > 0 ? 'תקן טעויות וזכה בבונוס!' : 'תיבת התיקונים נקייה'}
            </p>
          </div>
          {openMistakes.length > 0 && (
            <button type="button" className="btn-gold" style={{ padding: '0.4rem 0.75rem', fontSize: '0.84rem' }} onClick={() => onNavigate({ view: 'review_box' })}>
              תַּקֵּן ←
            </button>
          )}
        </div>

        <div
          className="game-card"
          style={{
            background: student.inUlpan ? 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)' : '#FAF8F2',
            borderColor: student.inUlpan ? '#A78BFA' : 'var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <div>
            <div style={{ fontWeight: 800, color: '#4C1D95', fontSize: '0.96rem' }}>
              🌟 פינת האולפן
            </div>
            <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              אותיות, תנועות ודפי מורת האולפן
            </p>
          </div>
          <button
            type="button"
            className={student.inUlpan ? 'btn-gold' : 'btn-soft'}
            style={{ padding: '0.4rem 0.75rem', fontSize: '0.84rem' }}
            onClick={() =>
              onNavigate({
                view: 'ulpan_hub',
                activity: student.ulpanStage === 'technical_reader' ? 'meaning_bridge' : 'alefbet',
              })
            }
          >
            כְּנִיסָה ←
          </button>
        </div>
      </div>

      {/* Additional Teacher Assignments (when more than 1 exists) */}
      {myAssignments.length > 1 && (
        <details className="game-card" style={{ borderColor: '#BAE6FD', background: '#F0F9FF' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 800, color: '#0369A1', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <ClipboardCheck size={18} aria-hidden="true" />
            כל המשימות והבחנים מהמורה ({myAssignments.length})
          </summary>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.75rem', marginTop: '0.85rem' }}>
            {myAssignments.map((asg) => {
              const done = Boolean(asg.results[student.id]);
              return (
                <div
                  key={asg.id}
                  style={{
                    background: '#FFFFFF',
                    border: '1.5px solid #BAE6FD',
                    borderRadius: 14,
                    padding: '0.8rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                  }}
                >
                  <div>
                    <strong>{asg.title}</strong>
                    <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>{asg.description}</p>
                  </div>
                  {done ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#15803D', fontWeight: 700, fontSize: '0.85rem' }}>
                      <CheckCircle2 size={15} aria-hidden="true" /> הושלם! ({asg.results[student.id].scorePercent}%)
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        if (asg.builtInPackId?.startsWith('pas-')) {
                          onNavigate({ view: 'comprehension', passageId: asg.builtInPackId, assignment: asg });
                        } else {
                          onNavigate({ view: 'word_bridge', track: 'chumash', assignment: asg });
                        }
                      }}
                    >
                      התחל משימה
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </details>
      )}

      {/* 4. Collapsible 6-Station Roadmap (closed by default to prevent visual overwhelm) */}
      <details className="game-card">
        <summary style={{ cursor: 'pointer', fontWeight: 800, color: 'var(--teal-dark)', fontSize: '1.02rem' }}>
          🗺️ הצג את מפת 6 התחנות המלאה (אתה בתחנה {student.currentStation}/6)
        </summary>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '0.75rem', marginTop: '0.9rem' }}>
          {STATION_META.map((st) => {
            const isCurrent = st.station === student.currentStation;
            const isPassed = st.station < student.currentStation;
            return (
              <div
                key={st.station}
                style={{
                  borderRadius: 16,
                  padding: '0.85rem',
                  border: isCurrent ? `2.5px solid ${st.color}` : '1.5px solid var(--border-subtle)',
                  background: isCurrent ? '#F0FDFA' : isPassed ? '#F0FDF4' : '#FAF8F2',
                  opacity: st.station > student.currentStation ? 0.8 : 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <span style={{ fontWeight: 800, color: st.color, fontSize: '0.88rem' }}>תחנה {st.station}</span>
                  <span>{isPassed ? '✅' : isCurrent ? '🚩 כאן אתה' : '🔒'}</span>
                </div>
                <div className="nikud-text" style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-ink)' }}>
                  {st.name}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{st.subtitle}</div>
              </div>
            );
          })}
        </div>
      </details>
    </div>
  );
};
