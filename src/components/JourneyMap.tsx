import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  CloudRain,
  Compass,
  Flame,
  Hammer,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { Classroom, HolidayKey, StoryConfig, StudentProfile, TeacherAssignment } from '../types/models';
import { STATION_META } from '../data/i18nGender';
import { RASHI_HEROES, SAGA_CAMPAIGNS } from '../data/rashiSagaBank';
import { getActiveHolidayPrep, getHebrewDayInfo } from '../services/hebrewCalendar';
import { isReadyForGateChallenge } from '../services/adaptiveEngine';
import { resolvePublicUrl } from '../services/speechEngine';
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
  const [gateStep, setGateStep] = useState(0);
  const [gateCorrect, setGateCorrect] = useState(0);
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

  const myAssignments = assignments.filter((a) => {
    if (a.classId !== student.classId) return false;
    if (a.targetType === 'student') {
      return a.targetStudentIds?.includes(student.id);
    }
    return true;
  });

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
    const isRight = idx === gateQuestions[gateStep].correct;
    const nextCorrect = gateCorrect + (isRight ? 1 : 0);
    setGateCorrect(nextCorrect);
    if (gateStep + 1 < gateQuestions.length) {
      setGateStep(gateStep + 1);
    } else {
      setGateDone(true);
      if (nextCorrect >= 2) {
        onPassGateChallenge();
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* Personal Welcome & Fair Effort Header */}
      <section className="game-card" style={{ background: 'linear-gradient(135deg, #FFFFFF 0%, #F0FDFA 100%)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
            <ToraniAvatar avatar={student.avatar} size={78} />
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.3rem' }}>
                <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E' }}>
                  <CalendarDays size={14} aria-hidden="true" />
                  {dayInfo.hebrewDateStr} • {dayInfo.parashaHe}
                </span>
                <span className="pill-badge" style={{ background: '#DCFCE7', color: '#166534' }} title="בשבתות וחגי ישראל הרצף שלך מוגן אוטומטית!">
                  <ShieldCheck size={14} aria-hidden="true" />
                  מגן שבת וחג פעיל
                </span>
              </div>
              <h1 style={{ fontSize: 'clamp(1.3rem, 1.1rem + 0.9vw, 1.85rem)', color: 'var(--teal-dark)' }} className="nikud-text">
                שָׁלוֹם {student.name}! תַּחֲנָה {student.currentStation}: {currentMeta.name}
              </h1>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.92rem', color: 'var(--text-muted)' }}>
                כיתה {classroom?.grade}׳{classroom?.classNumber} • חומש {classroom?.chumash || 'שמות'} • {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <div style={{ background: '#FFFBEB', border: '2px solid #FCD34D', borderRadius: 16, padding: '0.55rem 0.9rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.78rem', color: '#92400E', fontWeight: 700 }}>מטבעות מאמץ</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#B45309' }}>🪙 {student.effortCoins}</div>
            </div>
            <div style={{ background: '#FFF1F2', border: '2px solid #FECDD3', borderRadius: 16, padding: '0.55rem 0.9rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.78rem', color: '#9F1239', fontWeight: 700 }}>רצף התמדה</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#BE123C', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <Flame size={18} aria-hidden="true" /> {student.streakDays} ימים
              </div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '0.95rem', paddingTop: '0.85rem', borderTop: '1.5px dashed #CCFBF1' }}>
          <HoopoeMascot
            mood={gateReady ? 'happy' : 'encouraging'}
            size={64}
            message={
              student.ulpanStage === 'pre_reader'
                ? 'בּוֹא נְתַרְגֵּל יַחַד בְּפִנַּת הָאוּלְפָּן: הָאוֹתִיּוֹת, הַתְּנוּעוֹת וְהַמִּלִּים הָרִאשׁוֹנוֹת בְּכֵיף!'
                : gateReady
                  ? 'וואו! עָשִׂיתָ הִתְקַדְּמוּת נֶהְדֶּרֶת! נִפְתַּח לְךָ "אֶתְגַּר הַשַּׁעַר" לַמַּעֲבָר לַתַּחֲנָה הַבָּאָה!'
                  : `כָּל תַּרְגִּיל מֵבִיא אוֹתְךָ צַעַד אֶחָד קָדִימָה. בְּחַר מִשְׂחָק אוֹ סִפּוּר לְהַתְחִיל הַיּוֹם!`
            }
          />
        </div>
      </section>

      {/* Featured Rashi Club & Multi-Month Animated Comic Saga */}
      {(() => {
        const ownedCount = student.storyProgress?.ownedHeroIds?.length || 1;
        const doneCount = student.storyProgress?.completedEpisodeIds?.length || 0;
        const activeCamp = SAGA_CAMPAIGNS[storyConfig.activeCampaigns[0] || 'saga-genizah'];
        const firstHero = RASHI_HEROES[0];
        return (
          <section
            className="game-card"
            style={{
              background: 'linear-gradient(135deg, #FFF7ED 0%, #EDE9FE 100%)',
              borderColor: '#C4B5FD',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', flex: 1, minWidth: 240 }}>
              <div
                style={{
                  width: 70,
                  height: 92,
                  borderRadius: 14,
                  overflow: 'hidden',
                  border: `2.5px solid ${firstHero.accentHex}`,
                  flexShrink: 0,
                  boxShadow: '0 6px 16px rgba(15, 23, 42, 0.16)',
                }}
              >
                <img
                  src={resolvePublicUrl(firstHero.portraitPath)}
                  alt={firstHero.nameNikud}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
              <div>
                <div className="pill-badge" style={{ background: '#DDD6FE', color: '#4C1D95', marginBottom: '0.3rem' }}>
                  🃏 חבורת רש״י • עונה {storyConfig.seasonNumber} • {ownedCount}/6 קלפים • {doneCount} פרקים הושלמו
                </div>
                <h2 className="nikud-text" style={{ fontSize: '1.2rem', color: '#4C1D95' }}>
                  {activeCamp.titleNikud}
                </h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  אסוף קלפים במטבעות הלמידה, צא לעלילות קומיקס מונפשות במקביל וגלה רמזים בעברית!
                </p>
              </div>
            </div>
            <button type="button" className="btn-gold" onClick={() => onNavigate({ view: 'rashi_club' })}>
              לְחֲבוּרַת רַשִׁ״י וְהַקְּלָפִים ←
            </button>
          </section>
        );
      })()}

      {/* Featured Ulpan Bonus Banner (Prominent for Ulpan students, available to all) */}
      <section
        className="game-card"
        style={{
          background: student.inUlpan ? 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)' : '#FAF8F2',
          borderColor: student.inUlpan ? '#A78BFA' : 'var(--border-subtle)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div className="pill-badge" style={{ background: '#DDD6FE', color: '#4C1D95', marginBottom: '0.35rem' }}>
            🌟 פינת האולפן — בונוס משלים לחוברות ודפי העבודה
          </div>
          <h2 style={{ fontSize: '1.18rem', color: '#4C1D95' }}>
            {student.ulpanStage === 'pre_reader'
              ? 'אלף-בית, תנועות ודיבור עברי מהשמיעה (ללא צורך בקריאה!)'
              : student.ulpanStage === 'technical_reader'
                ? 'בונוס מקריאה טכנית להבנה + משחקוני אולפן'
                : 'חזרה כיפית על האותיות, הניקוד וביטויים שימושיים'}
          </h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            מיועד לשימוש אחרי העבודה בחוברות של מורת האולפן — עם הסברים בצרפתית {student.frenchLiteracy === 'reads_french' ? '(כתובה + שמע)' : '(בשמיעה בלבד)'}.
          </p>
        </div>
        <button
          type="button"
          className={student.inUlpan ? 'btn-gold' : 'btn-soft'}
          onClick={() =>
            onNavigate({
              view: 'ulpan_hub',
              activity: student.ulpanStage === 'technical_reader' ? 'meaning_bridge' : 'alefbet',
            })
          }
        >
          לְפִנַּת הָאוּלְפָּן ←
        </button>
      </section>

      {/* Gate Challenge Banner (only when ready — gentle & joyful) */}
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
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 800, color: '#92400E', fontSize: '1.1rem' }}>
              <Trophy size={20} aria-hidden="true" />
              אתגר השער לתחנה {student.currentStation + 1} נפתח!
            </div>
            <p style={{ margin: '0.2rem 0 0', color: '#78350F', fontSize: '0.92rem' }}>
              3 שאלות קצרות וכיפיות שפותחות בפניך את השער הבא במסע (בלי לחץ — אפשר לנסות שוב תמיד!).
            </p>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setGateStep(0);
              setGateCorrect(0);
              setGateDone(false);
              gateDialogRef.current?.showModal();
            }}
          >
            <Sparkles size={17} aria-hidden="true" />
            פְּתַח אֶת הַשַּׁעַר!
          </button>
        </section>
      )}

      {/* Automatic 14-Day Holiday Prep Banner (Peninei Halakha Verified!) */}
      {activeHoliday && (
        <section
          className="game-card"
          style={{
            background: 'linear-gradient(135deg, #FFF7ED 0%, #FEF3C7 100%)',
            borderColor: '#F59E0B',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div className="pill-badge" style={{ background: '#FDE68A', color: '#78350F', marginBottom: '0.35rem' }}>
              🕯️ הכנה לחג מתקרב ({activeHoliday.isTodayHoliday ? 'החג היום!' : `בעוד ${activeHoliday.daysUntil} ימים • ${activeHoliday.hebrewDateLabel}`})
            </div>
            <h2 style={{ fontSize: '1.22rem', color: '#78350F' }}>{activeHoliday.titleHe}</h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: '#92400E' }}>
              תוכן הלכתי וחינוכי מדויק על פי <strong>{activeHoliday.sourceNote}</strong> — חיבור לחג, למצוות ולמנהגים.
            </p>
          </div>
          <button
            type="button"
            className="btn-gold"
            onClick={() => onNavigate({ view: 'comprehension', passageId: activeHoliday.passageId })}
          >
            לְמַד עַל הֶחָג עַכְשָׁו ←
          </button>
        </section>
      )}

      {/* Teacher Assigned Missions / Quizzes */}
      {myAssignments.length > 0 && (
        <section className="game-card" style={{ borderColor: '#BAE6FD', background: '#F0F9FF' }}>
          <h2 style={{ fontSize: '1.15rem', color: '#0369A1', marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <ClipboardCheck size={20} aria-hidden="true" />
            משימות ומטלות מהמורה שלך
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem' }}>
            {myAssignments.map((asg) => {
              const done = Boolean(asg.results[student.id]);
              return (
                <div
                  key={asg.id}
                  style={{
                    background: '#FFFFFF',
                    border: '1.5px solid #BAE6FD',
                    borderRadius: 16,
                    padding: '0.85rem 1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.6rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.4rem' }}>
                      <strong style={{ color: 'var(--text-ink)' }}>{asg.title}</strong>
                      {asg.isQuiz && (
                        <span className="pill-badge" style={{ background: '#FEE2E2', color: '#991B1B', fontSize: '0.72rem' }}>
                          בוחן
                        </span>
                      )}
                    </div>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                      {asg.description}
                    </p>
                  </div>
                  {done ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#15803D', fontWeight: 700, fontSize: '0.88rem' }}>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      הושלם! ({asg.results[student.id].scorePercent}%)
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
        </section>
      )}

      {/* 4 Main Learning Games + Winter Quest + Mistake Review */}
      <section>
        <h2 style={{ fontSize: '1.22rem', color: 'var(--teal-dark)', marginBottom: '0.75rem' }}>
          מִשְׂחֲקֵי הַלְּמִידָה וְהַקְּרִיאָה שֶׁלְּךָ
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))', gap: '0.9rem' }}>
          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <div className="pill-badge" style={{ background: '#CCFBF1', color: '#0F766E', marginBottom: '0.5rem' }}>
                <Search size={15} aria-hidden="true" /> דיוק קריאה וניקוד
              </div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '0.3rem' }}>בַּלָּשׁ הַקְּרִיאָה</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                זהה את המילה המדויקת לפי השמע והניקוד (חָלָב מול כֶּלֶב, סֵפֶר מול סַפָּר).
              </p>
            </div>
            <button type="button" className="btn-primary" onClick={() => onNavigate({ view: 'detective' })}>
              שַׂחֵק עַכְשָׁו (+28 🪙)
            </button>
          </div>

          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <div className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', marginBottom: '0.5rem' }}>
                <Compass size={15} aria-hidden="true" /> אוצר מילים + חומש {classroom?.chumash}
              </div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '0.3rem' }}>גֶּשֶׁר הַמִּלִּים וְהַחֻמָּשׁ</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                מילים מחומש {classroom?.chumash || 'שמות'} (ע״פ ושננתם), יומיום, ומלכודות זכר/נקבה מצרפתית!
              </p>
            </div>
            <button type="button" className="btn-primary" onClick={() => onNavigate({ view: 'word_bridge', track: 'chumash' })}>
              לְגֶשֶׁר הַמִּלִּים (+28 🪙)
            </button>
          </div>

          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <div className="pill-badge" style={{ background: '#DCFCE7', color: '#166534', marginBottom: '0.5rem' }}>
                <Hammer size={15} aria-hidden="true" /> התנסחות ותחביר
              </div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '0.3rem' }}>בַּנַּאי הַמִּשְׁפָּטִים</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                בנה משפטים ישראליים תקינים עם אבני "אֶת", מילות קישור ותיקוני תרגום מצרפתית.
              </p>
            </div>
            <button type="button" className="btn-primary" onClick={() => onNavigate({ view: 'sentences' })}>
              בְּנֵה מִשְׁפָּטִים (+28 🪙)
            </button>
          </div>

          <div className="game-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <div className="pill-badge" style={{ background: '#E0F2FE', color: '#0369A1', marginBottom: '0.5rem' }}>
                <BookOpen size={15} aria-hidden="true" /> הבנת הנקרא והקראה
              </div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '0.3rem' }}>חֶדֶר בְּרִיחָה — סִפּוּרִים</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                17 סיפורים מדורגים (חורף, ציפורים נודדות, חגי ישראל, מידות וטבע) עם הקראה חיה!
              </p>
            </div>
            <button type="button" className="btn-primary" onClick={() => onNavigate({ view: 'comprehension', filter: 'all' })}>
              פְּתַח סִפְרִיָּה (+30 🪙)
            </button>
          </div>
        </div>
      </section>

      {/* Featured Seasonal & Mistake Review Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '0.9rem' }}>
        <div className="game-card" style={{ background: 'linear-gradient(135deg, #EFF6FF 0%, #FFFFFF 100%)', borderColor: '#BFDBFE', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.8rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 800, color: '#1D4ED8' }}>
              <CloudRain size={18} aria-hidden="true" />
              מסלול העונה: חורף וציפורים נודדות
            </div>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              4 קטעי קריאה מרתקים על הגשם, החסידות והעגורים בארץ ישראל.
            </p>
          </div>
          <button type="button" className="btn-soft" onClick={() => onNavigate({ view: 'comprehension', filter: 'winter_nature' })}>
            לַקְּטָעִים ←
          </button>
        </div>

        <div className="game-card" style={{ background: 'linear-gradient(135deg, #FFF7ED 0%, #FFFFFF 100%)', borderColor: '#FED7AA', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.8rem' }}>
          <div>
            <div style={{ fontWeight: 800, color: '#9A3412' }}>
              📦 תֵּיבַת הַתִּקּוּנִים הַחֲכָמָה ({openMistakes.length} לחזרה)
            </div>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              {openMistakes.length > 0
                ? 'תקן מילים שטעית בהן וזכה בבונוס "אלוף ההתמדה" (+32 🪙)!'
                : 'כל הכבוד! תיבת התיקונים שלך נקייה כרגע.'}
            </p>
          </div>
          {openMistakes.length > 0 && (
            <button type="button" className="btn-gold" onClick={() => onNavigate({ view: 'review_box' })}>
              תַּקֵּן עַכְשָׁו
            </button>
          )}
        </div>
      </div>

      {/* 6-Station Illustrated Journey Path */}
      <section className="game-card">
        <h2 style={{ fontSize: '1.18rem', color: 'var(--teal-dark)', marginBottom: '0.85rem' }}>
          מַפַּת 6 הַתַּחֲנוֹת שֶׁל אֶרֶץ לְשׁוֹן הַקֹּדֶשׁ
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '0.75rem' }}>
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
      </section>

      {/* Gate Challenge Dialog */}
      <dialog ref={gateDialogRef} closedby="any" aria-labelledby="gate-dialog-title">
        <div style={{ padding: '1.5rem' }}>
          <h1 id="gate-dialog-title" style={{ fontSize: '1.35rem', color: 'var(--teal-dark)', marginBottom: '0.75rem' }}>
            אתגר השער לתחנה {student.currentStation + 1}!
          </h1>

          {gateDone ? (
            <div style={{ textAlign: 'center' }}>
              <HoopoeMascot
                mood={gateCorrect >= 2 ? 'happy' : 'encouraging'}
                size={90}
                message={
                  gateCorrect >= 2
                    ? `מַזָּל טוֹב! עָנִיתָ נָכוֹן עַל ${gateCorrect} מִתּוֹךְ 3! הַשַּׁעַר נִפְתַּח לְפָנֶיךָ!`
                    : `יוֹפִי שֶׁנִּסִּיתָ! הַמְשֵׁךְ לְתַרְגֵּל עוֹד מְעַט וְאוּכַל לִפְתֹּחַ אֶת הַשַּׁעַר מָחָר.`
                }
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
                {gateQuestions[gateStep].opts.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    className="btn-soft nikud-text"
                    onClick={() => handleGatePick(idx)}
                    style={{ justifyContent: 'flex-start', padding: '0.85rem 1rem', fontSize: '1.08rem' }}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
};
