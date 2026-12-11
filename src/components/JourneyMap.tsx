import React, { useId, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Flame,
  Hammer,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { Classroom, HolidayKey, StoryConfig, StudentProfile, TeacherAssignment } from '../types/models';
import { STATION_META } from '../data/i18nGender';
import { PASSAGES_BANK } from '../data/passagesBank';
import { RASHI_HEROES, SAGA_CAMPAIGNS } from '../data/rashiSagaBank';
import { getActiveHolidayPrep, getHebrewDayInfo } from '../services/hebrewCalendar';
import { isReadyForGateChallenge } from '../services/adaptiveEngine';
import { resolvePublicUrl } from '../services/speechEngine';
import { getEncouragingRetryMessage, getSuccessMessage } from '../utils/retryFeedback';
import { HoopoeMascot } from './HoopoeMascot';
import { ToraniAvatar } from './ToraniAvatar';

export type ActiveGameRoute =
  | { view: 'map' }
  | { view: 'detective'; assignment?: TeacherAssignment }
  | { view: 'word_bridge'; track?: 'chumash' | 'everyday' | 'false_gender' | 'winter_holidays'; assignment?: TeacherAssignment }
  | { view: 'sentences'; assignment?: TeacherAssignment }
  | { view: 'comprehension'; passageId?: string; filter?: 'all' | 'winter_nature' | 'holiday'; assignment?: TeacherAssignment }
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
  onPassGateChallenge: () => void;
}

export const JourneyMap: React.FC<JourneyMapProps> = ({
  student,
  classroom,
  assignments,
  storyConfig = { activeCampaigns: ['saga-genizah'], pacingMode: 'multi_month', seasonNumber: 1 },
  previewHolidayOverride,
  onNavigate,
  onPassGateChallenge,
}) => {
  const gateDialogRef = useRef<HTMLDialogElement>(null);
  const gateTitleId = useId();
  const [gateStep, setGateStep] = useState(0);
  const [gateWrongOpts, setGateWrongOpts] = useState<number[]>([]);
  const [gateSolved, setGateSolved] = useState(false);
  const [gateHadError, setGateHadError] = useState(false);
  const [gateAttempts, setGateAttempts] = useState(0);
  const [gateRetryMsg, setGateRetryMsg] = useState<string | null>(null);
  const [gateFirstTryCount, setGateFirstTryCount] = useState(0);
  const [gateDone, setGateDone] = useState(false);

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
  const gateReady = isReadyForGateChallenge(student);
  const studyRoomCount = student.studyRoomItems?.length || 0;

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
      ) || PASSAGES_BANK.find((p) => !student.completedPassages.includes(p.id)),
    [student.completedPassages, student.currentStation]
  );

  // Single clear Primary Next-Step Recommendation (decluttered UX)
  const primaryAction = useMemo(() => {
    if (pendingAssignment) {
      return {
        badge: pendingAssignment.isQuiz ? '📝 בוחן מהמורה' : '📋 משימה מהמורה',
        title: pendingAssignment.title,
        subtitle: pendingAssignment.description,
        cta: 'בוא נבצע את המשימה ←',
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
        cta: 'התחל בפינת האולפן ←',
        onClick: () => onNavigate({ view: 'ulpan_hub', activity: 'alefbet' }),
      };
    }

    if (openMistakes.length >= 3) {
      return {
        badge: `📦 ${openMistakes.length} מילים לחיזוק`,
        title: 'תיבת התיקונים מחכה לך (+32 🪙)',
        subtitle: 'חיזוק קצר של טעויות קודמות מזכה בבונוס התמדה',
        cta: 'תקן מילים עכשיו ←',
        onClick: () => onNavigate({ view: 'review_box' }),
      };
    }

    if (nextUnreadPassage) {
      return {
        badge: '📖 מומלץ בשבילך',
        title: nextUnreadPassage.titlePlain,
        subtitle: nextUnreadPassage.subtitleHe,
        cta: 'קרא ופתור משימות ←',
        onClick: () => onNavigate({ view: 'comprehension', passageId: nextUnreadPassage.id }),
      };
    }

    return {
      badge: `📜 חומש ${classroom?.chumash || 'שמות'}`,
      title: 'תרגול מילים וביטויים יומי',
      subtitle: 'בחר משמעות נכונה וצבור מטבעות מאמץ',
      cta: 'התחל תרגול קצר ←',
      onClick: () => onNavigate({ view: 'word_bridge', track: 'chumash' }),
    };
  }, [
    pendingAssignment,
    student.ulpanStage,
    student.currentStation,
    openMistakes.length,
    nextUnreadPassage,
    classroom?.chumash,
    onNavigate,
  ]);

  const gateQuestions = [
    {
      q: 'בְּחַר אֶת הַמִּשְׁפָּט הַנָּכוֹן בְּעִבְרִית:',
      opts: ['הַשֻּׁלְחָן הַגָּדוֹל נִמְצָא בַּכִּתָּה', 'הַשֻּׁלְחָן הַגְּדוֹלָה נִמְצֵאת בַּכִּתָּה'],
      correct: 0,
    },
    {
      q: 'אֵיךְ נָכוֹן לְהַשְׁלִים: "הַתַּלְמִיד שָׁאַל ___ הַמּוֹרֶה עַל הַחוּמָּשׁ"?',
      opts: ['אֶת', 'לְ', 'בְּ'],
      correct: 0,
    },
    {
      q: 'מַה פֵּרוּשׁ הַמִּלָּה "חָלָב" לְעוּמַּת "כֶּלֶב"?',
      opts: ['חָלָב הוּא מַשְׁקֶה לָבָן, כֶּלֶב הוּא חַיָּה', 'שְׁנֵיהֶם אוֹתוֹ הַדָּבָר'],
      correct: 0,
    },
  ];

  const handleGatePick = (idx: number) => {
    if (gateSolved || gateWrongOpts.includes(idx)) return;
    const isRight = idx === gateQuestions[gateStep].correct;

    if (isRight) {
      setGateSolved(true);
      setGateRetryMsg(null);
      if (!gateHadError) {
        setGateFirstTryCount((c) => c + 1);
      }
      return;
    }

    const nextAtt = gateAttempts + 1;
    setGateWrongOpts((prev) => [...prev, idx]);
    setGateHadError(true);
    setGateAttempts(nextAtt);
    setGateRetryMsg(getEncouragingRetryMessage(nextAtt, student.gender, 'choice'));
  };

  const handleGateAdvance = () => {
    if (gateStep + 1 < gateQuestions.length) {
      setGateStep(gateStep + 1);
      setGateWrongOpts([]);
      setGateSolved(false);
      setGateHadError(false);
      setGateAttempts(0);
      setGateRetryMsg(null);
    } else {
      setGateDone(true);
      onPassGateChallenge();
    }
  };

  const ownedCount = student.storyProgress?.ownedHeroIds?.length || 1;
  const doneCount = student.storyProgress?.completedEpisodeIds?.length || 0;
  const activeCamp = SAGA_CAMPAIGNS[storyConfig.activeCampaigns[0] || 'saga-genizah'];
  const firstHero = RASHI_HEROES[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {/* 1. Compact Welcome Card + Single Primary Next-Step CTA */}
      <section
        className="game-card"
        style={{
          background: 'linear-gradient(135deg, #FFFFFF 0%, #F0FDFA 100%)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.95rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <ToraniAvatar avatar={student.avatar} size={86} showRoom />
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.3rem' }}>
                <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.78rem' }}>
                  <CalendarDays size={13} aria-hidden="true" />
                  {dayInfo.hebrewDateStr} • {dayInfo.parashaHe}
                </span>
                <span className="pill-badge" style={{ background: '#DCFCE7', color: '#166534', fontSize: '0.78rem' }}>
                  <ShieldCheck size={13} aria-hidden="true" />
                  רצף {student.streakDays} ימים <Flame size={13} aria-hidden="true" />
                </span>
                <span className="pill-badge" style={{ background: '#EDE9FE', color: '#5B21B6', fontSize: '0.78rem' }}>
                  📚 {studyRoomCount}/6 בספרייה
                </span>
              </div>
              <h1 style={{ fontSize: 'clamp(1.25rem, 1.05rem + 0.8vw, 1.7rem)', color: 'var(--teal-dark)' }} className="nikud-text">
                שָׁלוֹם {student.name}! תחנה {student.currentStation}: {currentMeta.name}
              </h1>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                כיתה {classroom?.grade}׳{classroom?.classNumber} • חומש {classroom?.chumash || 'שמות'}
              </p>
            </div>
          </div>

          <button type="button" className="btn-soft" onClick={() => onNavigate({ view: 'shop' })}>
            📚 החדר והחנות שלי (🪙 {student.effortCoins})
          </button>
        </div>

        {/* Single Clear Next-Step Action Banner */}
        <div
          style={{
            background: '#FFFFFF',
            border: '2px solid #99F6E4',
            borderRadius: 16,
            padding: '0.9rem 1.05rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.8rem',
          }}
        >
          <div style={{ minWidth: 210, flex: 1 }}>
            <span className="pill-badge" style={{ background: '#CCFBF1', color: '#0F766E', fontSize: '0.76rem', marginBottom: '0.3rem' }}>
              🎯 הצעד הבא שלך • {primaryAction.badge}
            </span>
            <h2 className="nikud-text" style={{ fontSize: '1.15rem', color: 'var(--teal-dark)', margin: '0.1rem 0' }}>
              {primaryAction.title}
            </h2>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>{primaryAction.subtitle}</p>
          </div>
          <button type="button" className="btn-primary" onClick={primaryAction.onClick}>
            {primaryAction.cta}
          </button>
        </div>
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

      {/* Gate Challenge Banner (shown only when earned) */}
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
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 800, color: '#92400E', fontSize: '1.08rem' }}>
              <Trophy size={19} aria-hidden="true" />
              אתגר השער לתחנה {student.currentStation + 1} נפתח!
            </div>
            <p style={{ margin: '0.2rem 0 0', color: '#78350F', fontSize: '0.9rem' }}>
              3 שאלות קצרות וכיפיות שפותחות את התחנה הבאה במסע!
            </p>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setGateStep(0);
              setGateWrongOpts([]);
              setGateSolved(false);
              setGateHadError(false);
              setGateAttempts(0);
              setGateRetryMsg(null);
              setGateFirstTryCount(0);
              setGateDone(false);
              gateDialogRef.current?.showModal();
            }}
          >
            <Sparkles size={17} aria-hidden="true" />
            פְּתַח אֶת הַשַּׁעַר!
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
              <div className="pill-badge" style={{ background: '#CCFBF1', color: '#0F766E', marginBottom: '0.45rem' }}>
                <Search size={14} aria-hidden="true" /> דיוק קריאה וניקוד
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.25rem' }}>בַּלָּשׁ הַקְּרִיאָה</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                זהה את המילה המדויקת לפי השמע והניקוד.
              </p>
            </div>
            <button type="button" className="btn-primary" onClick={() => onNavigate({ view: 'detective' })}>
              שַׂחֵק עַכְשָׁו (+28 🪙)
            </button>
          </div>

          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.7rem' }}>
            <div>
              <div className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', marginBottom: '0.45rem' }}>
                <Compass size={14} aria-hidden="true" /> חומש {classroom?.chumash || 'שמות'} ואוצר מילים
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.25rem' }}>גֶּשֶׁר הַמִּלִּים וְהַחֻמָּשׁ</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                מילים מהחומש (ושננתם), יומיום ומלכודות זכר/נקבה.
              </p>
            </div>
            <button type="button" className="btn-primary" onClick={() => onNavigate({ view: 'word_bridge', track: 'chumash' })}>
              לְגֶשֶׁר הַמִּלִּים (+28 🪙)
            </button>
          </div>

          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.7rem' }}>
            <div>
              <div className="pill-badge" style={{ background: '#DCFCE7', color: '#166534', marginBottom: '0.45rem' }}>
                <Hammer size={14} aria-hidden="true" /> התנסחות ותחביר
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.25rem' }}>בַּנַּאי הַמִּשְׁפָּטִים</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                בנה משפטים ישראליים ברורים עם מילות קישור.
              </p>
            </div>
            <button type="button" className="btn-primary" onClick={() => onNavigate({ view: 'sentences' })}>
              בְּנֵה מִשְׁפָּטִים (+28 🪙)
            </button>
          </div>

          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.7rem' }}>
            <div>
              <div className="pill-badge" style={{ background: '#E0F2FE', color: '#0369A1', marginBottom: '0.45rem' }}>
                <BookOpen size={14} aria-hidden="true" /> הבנת הנקרא
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.25rem' }}>סִפְרִיַּת הַסִּפּוּרִים</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                {PASSAGES_BANK.length} סיפורים מדורגים לכל השנה עם משפטים צבועים.
              </p>
            </div>
            <button type="button" className="btn-primary" onClick={() => onNavigate({ view: 'comprehension', filter: 'all' })}>
              פְּתַח סִפְרִיָּה (+30 🪙)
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

      {/* Gate Challenge Dialog (Retry-First, No Premature Spoiling) */}
      <dialog ref={gateDialogRef} closedby="any" aria-labelledby={gateTitleId}>
        <div style={{ padding: '1.5rem' }}>
          <h1 id={gateTitleId} style={{ fontSize: '1.35rem', color: 'var(--teal-dark)', marginBottom: '0.75rem' }}>
            אתגר השער לתחנה {student.currentStation + 1}!
          </h1>

          {gateDone ? (
            <div style={{ textAlign: 'center' }}>
              <HoopoeMascot
                mood="happy"
                size={90}
                message={`כָּל הַכָּבוֹד! סִיַּמְתָּ אֶת אֶתְגַּר הַשַּׁעַר (${gateFirstTryCount}/3 מִנִּסָּיוֹן רִאשׁוֹן)! הַשַּׁעַר הַבָּא נִפְתַּח לְפָנֶיךָ!`}
              />
              <button
                type="button"
                className="btn-primary"
                style={{ marginTop: '1rem' }}
                onClick={() => gateDialogRef.current?.close()}
              >
                חֲזֹר לַמַּפָּה
              </button>
            </div>
          ) : (
            <div>
              <p style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '1rem' }} className="nikud-text">
                שאלה {gateStep + 1}/3: {gateQuestions[gateStep].q}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {gateQuestions[gateStep].opts.map((opt, idx) => {
                  const isCorrect = idx === gateQuestions[gateStep].correct;
                  const isWrongPicked = gateWrongOpts.includes(idx);
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={gateSolved || isWrongPicked}
                      className="btn-soft nikud-text"
                      onClick={() => handleGatePick(idx)}
                      style={{
                        justifyContent: 'space-between',
                        padding: '0.85rem 1rem',
                        fontSize: '1.08rem',
                        borderColor: gateSolved && isCorrect ? '#16A34A' : isWrongPicked ? '#DC2626' : undefined,
                        background: gateSolved && isCorrect ? '#DCFCE7' : isWrongPicked ? '#FEE2E2' : undefined,
                        opacity: isWrongPicked && !gateSolved ? 0.65 : 1,
                      }}
                    >
                      <span>{opt}</span>
                      {gateSolved && isCorrect && <CheckCircle2 size={18} color="#16A34A" />}
                      {isWrongPicked && !isCorrect && <XCircle size={18} color="#DC2626" />}
                    </button>
                  );
                })}
              </div>

              {gateRetryMsg && !gateSolved && (
                <div className="anim-pop" style={{ marginTop: '0.9rem', padding: '0.85rem', borderRadius: 14, background: '#FFFBEB', border: '2px solid #FDE68A' }}>
                  <HoopoeMascot mood="encouraging" size={50} message={gateRetryMsg} />
                </div>
              )}

              {gateSolved && (
                <div className="anim-pop" style={{ marginTop: '0.95rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', padding: '0.8rem', borderRadius: 14, background: '#DCFCE7', border: '2px solid #86EFAC' }}>
                  <span style={{ fontWeight: 800, color: '#166534' }}>
                    {getSuccessMessage(student.gender, !gateHadError)}
                  </span>
                  <button type="button" className="btn-primary" onClick={handleGateAdvance}>
                    {gateStep + 1 < gateQuestions.length ? 'לַשְּׁאֵלָה הַבָּאָה ←' : 'פְּתַח אֶת הַשַּׁעַר! 🏆'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
};
