import { useState } from 'react';
import { BookOpen, BookOpenCheck, Compass, LogOut, ShoppingBag, Sparkles, UserCog } from 'lucide-react';
import type {
  AppDatabase,
  AudioPrefs,
  AvatarConfig,
  HolidayKey,
  MasteryAxes,
  StationNumber,
  StudentProfile,
  TeacherProfile,
  TeacherVoucherDefinition,
} from './types/models';
import type { ShopItem } from './data/shopCatalog';
import { loadDatabase, recordPracticeResult, saveDatabase, updateStudent } from './services/dataStore';
import { stopSpeech } from './services/speechEngine';
import { AuthScreen } from './components/AuthScreen';
import { PlacementQuest } from './components/PlacementQuest';
import { JourneyMap, type ActiveGameRoute } from './components/JourneyMap';
import { ReadingDetectiveGame } from './components/games/ReadingDetectiveGame';
import { WordBridgeGame } from './components/games/WordBridgeGame';
import { SentenceArchitectGame } from './components/games/SentenceArchitectGame';
import { ComprehensionQuestGame } from './components/games/ComprehensionQuestGame';
import { MistakeReviewBox } from './components/games/MistakeReviewBox';
import { UlpanBonusHub } from './components/games/UlpanBonusHub';
import { ShopAndAvatar } from './components/ShopAndAvatar';
import { TeacherDashboard } from './components/teacher/TeacherDashboard';
import { UlpanDashboard } from './components/teacher/UlpanDashboard';
import { AudioControls } from './components/AudioControls';
import { HoopoeMascot } from './components/HoopoeMascot';

export function App() {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [activeTeacherId, setActiveTeacherId] = useState<string | null>(null);
  const [route, setRoute] = useState<ActiveGameRoute>({ view: 'map' });
  const [rewardToast, setRewardToast] = useState<{ coins: number; text: string } | null>(null);
  const [previewHolidayOverride, setPreviewHolidayOverride] = useState<HolidayKey | null>(null);

  const activeStudent = db.students.find((s) => s.id === activeStudentId) || null;
  const activeTeacher = db.teachers.find((t) => t.id === activeTeacherId) || null;
  const activeClassroom = activeStudent
    ? db.classrooms.find((c) => c.id === activeStudent.classId)
    : undefined;

  const handleUpdateDb = (nextDb: AppDatabase) => {
    setDb(saveDatabase(nextDb));
  };

  const handleStudentLogin = (stu: StudentProfile) => {
    stopSpeech();
    setActiveTeacherId(null);
    setActiveStudentId(stu.id);
    setRoute({ view: 'map' });
    setRewardToast(null);
  };

  const handleTeacherLogin = (teacher: TeacherProfile) => {
    stopSpeech();
    setActiveStudentId(null);
    setActiveTeacherId(teacher.id);
  };

  const handleLogoutAll = () => {
    stopSpeech();
    setActiveStudentId(null);
    setActiveTeacherId(null);
    setRoute({ view: 'map' });
    setRewardToast(null);
  };

  if (activeTeacher) {
    if (activeTeacher.role === 'ulpan_teacher') {
      return (
        <UlpanDashboard
          db={db}
          ulpanTeacher={activeTeacher}
          onUpdateDb={handleUpdateDb}
          onLogout={handleLogoutAll}
          onLaunchStudentBonusSession={(stu, activity) => {
            stopSpeech();
            setActiveTeacherId(null);
            setActiveStudentId(stu.id);
            setRoute({ view: 'ulpan_hub', activity: activity || 'alefbet' });
            setRewardToast(null);
          }}
        />
      );
    }
    return (
      <TeacherDashboard
        db={db}
        teacher={activeTeacher}
        previewHolidayOverride={previewHolidayOverride}
        onSetPreviewHoliday={setPreviewHolidayOverride}
        onUpdateDb={handleUpdateDb}
        onLogout={handleLogoutAll}
        onPreviewStudentMode={(stu) => handleStudentLogin(stu)}
      />
    );
  }

  if (!activeStudent) {
    return (
      <AuthScreen
        db={db}
        onUpdateDb={handleUpdateDb}
        onStudentLogin={handleStudentLogin}
        onTeacherLogin={handleTeacherLogin}
      />
    );
  }

  if (!activeStudent.placementCompleted && route.view !== 'ulpan_hub') {
    return (
      <PlacementQuest
        student={activeStudent}
        onComplete={(res) => {
          const next = updateStudent(db, activeStudent.id, (s) => ({
            ...s,
            placementCompleted: true,
            mastery: res.mastery,
            currentStation: res.station,
            frenchLiteracy: res.frenchLiteracy,
            ulpanStage: res.ulpanStage,
            inUlpan: res.inUlpan,
            ulpanGroupId:
              s.ulpanGroupId ||
              (res.ulpanStage === 'pre_reader'
                ? 'grp-alefbet'
                : res.ulpanStage === 'technical_reader'
                  ? 'grp-tech'
                  : undefined),
          }));
          handleUpdateDb(next);
          if (res.ulpanStage === 'pre_reader' || res.ulpanStage === 'technical_reader') {
            setRoute({
              view: 'ulpan_hub',
              activity: res.ulpanStage === 'technical_reader' ? 'meaning_bridge' : 'alefbet',
            });
          }
        }}
      />
    );
  }

  const handleAudioPrefsChange = (nextPrefs: AudioPrefs) => {
    const next = updateStudent(db, activeStudent.id, (s) => ({
      ...s,
      audioPrefs: nextPrefs,
    }));
    handleUpdateDb(next);
  };

  const completeRoundAndCelebrate = (params: {
    axis: keyof MasteryAxes;
    accuracyPercent: number;
    itemLevel: number;
    mistakes?: Parameters<typeof recordPracticeResult>[2]['mistakes'];
    completedPassageId?: string;
    completedHolidayKey?: HolidayKey;
    resolvedErrorIds?: string[];
    isMistakeFix?: boolean;
    assignmentId?: string;
    completedUlpanBonusId?: string;
  }) => {
    const { db: afterOutcome, coinsEarned, breakdownHe } = recordPracticeResult(db, activeStudent.id, params);
    let finalDb = afterOutcome;
    if (params.assignmentId) {
      finalDb = saveDatabase({
        ...afterOutcome,
        assignments: afterOutcome.assignments.map((a) =>
          a.id !== params.assignmentId
            ? a
            : {
                ...a,
                results: {
                  ...a.results,
                  [activeStudent.id]: {
                    completedAt: new Date().toISOString().slice(0, 10),
                    scorePercent: params.accuracyPercent,
                    mistakesCount: params.mistakes?.length || 0,
                    timeSpentSec: 120,
                  },
                },
              }
        ),
      });
    }
    setDb(finalDb);
    setRoute({ view: 'map' });
    setRewardToast({
      coins: coinsEarned,
      text: `כל הכבוד! זכית ב-${coinsEarned} מטבעות מאמץ (${breakdownHe})`,
    });
  };

  const handleUpdateAvatarFree = (nextAvatar: AvatarConfig) => {
    handleUpdateDb(updateStudent(db, activeStudent.id, (s) => ({ ...s, avatar: nextAvatar })));
  };

  const handleBuyItem = (item: ShopItem) => {
    const next = updateStudent(db, activeStudent.id, (s) => {
      if (s.effortCoins < item.cost) return s;
      if (item.slot === 'powerup') {
        const nextPwr = { ...s.powerUps };
        if (item.value === 'freezeTimer') nextPwr.freezeTimer += 1;
        if (item.value === 'nikudLens') nextPwr.nikudLens += 1;
        return { ...s, effortCoins: s.effortCoins - item.cost, powerUps: nextPwr };
      }
      const av = { ...s.avatar };
      if (item.slot === 'kippah') av.kippah = item.value as AvatarConfig['kippah'];
      if (item.slot === 'hair') av.hairStyle = item.value as AvatarConfig['hairStyle'];
      if (item.slot === 'peyot') av.peyot = item.value as AvatarConfig['peyot'];
      if (item.slot === 'shirt') av.shirt = item.value as AvatarConfig['shirt'];
      if (item.slot === 'glasses') av.glasses = item.value as AvatarConfig['glasses'];
      if (item.slot === 'accessory') av.accessory = item.value as AvatarConfig['accessory'];
      if (item.slot === 'companion') av.companion = item.value as AvatarConfig['companion'];
      if (item.slot === 'room') av.roomTheme = item.value as AvatarConfig['roomTheme'];

      return {
        ...s,
        effortCoins: s.effortCoins - item.cost,
        ownedItemIds: s.ownedItemIds.includes(item.id) ? s.ownedItemIds : [...s.ownedItemIds, item.id],
        avatar: av,
      };
    });
    handleUpdateDb(next);
  };

  const handleRedeemVoucher = (voucher: TeacherVoucherDefinition) => {
    const next = updateStudent(db, activeStudent.id, (s) => {
      if (s.effortCoins < voucher.cost) return s;
      return {
        ...s,
        effortCoins: s.effortCoins - voucher.cost,
        vouchersRedeemed: [
          {
            id: `red-${Date.now()}`,
            voucherId: voucher.id,
            title: voucher.title,
            cost: voucher.cost,
            requestedAt: new Date().toISOString().slice(0, 10),
            status: 'pending',
          },
          ...s.vouchersRedeemed,
        ],
      };
    });
    handleUpdateDb(next);
  };

  const handlePassGateChallenge = () => {
    const nextStation = Math.min(6, activeStudent.currentStation + 1) as StationNumber;
    const next = updateStudent(db, activeStudent.id, (s) => ({
      ...s,
      gateClearedStations: s.gateClearedStations.includes(s.currentStation)
        ? s.gateClearedStations
        : [...s.gateClearedStations, s.currentStation],
      currentStation: nextStation,
      effortCoins: s.effortCoins + 25,
      totalEffortPoints: s.totalEffortPoints + 25,
    }));
    handleUpdateDb(next);
    setRewardToast({ coins: 25, text: `🎉 פתחת את השער לתחנה ${nextStation} (+25 מטבעות בונוס)!` });
  };

  const classVouchers = db.teacherVouchers.filter((v) => v.classId === activeStudent.classId);

  return (
    <div className={`app-shell ${activeStudent.ageSkin === 'young' ? 'age-young' : 'age-older'}`}>
      {/* Top Bar */}
      <header className="app-topbar">
        <div className="app-topbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <HoopoeMascot size={38} animate={false} />
            <div>
              <strong style={{ fontSize: '1.05rem', color: 'var(--teal-dark)' }}>מסע בארץ לשון הקודש</strong>
              {previewHolidayOverride && (
                <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', marginRight: 8, fontSize: '0.72rem' }}>
                  תצוגה מקדימה לחג
                </span>
              )}
            </div>
          </div>

          <AudioControls prefs={activeStudent.audioPrefs} onChange={handleAudioPrefsChange} compact />

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="pill-badge" style={{ background: '#FFFBEB', color: '#B45309', border: '1px solid #FCD34D' }}>
              🪙 {activeStudent.effortCoins}
            </span>
            <button type="button" className="btn-soft" onClick={handleLogoutAll} style={{ padding: '0.35rem 0.8rem', fontSize: '0.86rem' }}>
              <LogOut size={15} aria-hidden="true" />
              החלף תלמיד
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className="app-body">
        {/* Desktop Sidebar */}
        <aside className="desktop-sidebar" aria-label="תפריט ניווט ראשי">
          <button
            type="button"
            className={route.view === 'map' ? 'btn-primary' : 'btn-soft'}
            style={{ justifyContent: 'flex-start' }}
            onClick={() => { stopSpeech(); setRoute({ view: 'map' }); }}
          >
            <Compass size={18} aria-hidden="true" />
            מַפַּת הַמַּסָּע
          </button>
          <button
            type="button"
            className={route.view === 'comprehension' ? 'btn-primary' : 'btn-soft'}
            style={{ justifyContent: 'flex-start' }}
            onClick={() => { stopSpeech(); setRoute({ view: 'comprehension', filter: 'all' }); }}
          >
            <BookOpen size={18} aria-hidden="true" />
            סִפְרִיַּת הַסִּפּוּרִים
          </button>
          <button
            type="button"
            className={route.view === 'shop' ? 'btn-primary' : 'btn-soft'}
            style={{ justifyContent: 'flex-start' }}
            onClick={() => { stopSpeech(); setRoute({ view: 'shop' }); }}
          >
            <ShoppingBag size={18} aria-hidden="true" />
            חֲנוּת וְאָוָוטָאר
          </button>
          <button
            type="button"
            className={route.view === 'review_box' ? 'btn-primary' : 'btn-soft'}
            style={{ justifyContent: 'flex-start' }}
            onClick={() => { stopSpeech(); setRoute({ view: 'review_box' }); }}
          >
            <Sparkles size={18} aria-hidden="true" />
            תֵּיבַת הַתִּקּוּנִים ({activeStudent.errorLog.filter((e) => !e.resolved).length})
          </button>
          {(activeStudent.inUlpan || activeStudent.ulpanStage !== 'none') && (
            <button
              type="button"
              className={route.view === 'ulpan_hub' ? 'btn-primary' : 'btn-soft'}
              style={{
                justifyContent: 'flex-start',
                background: route.view === 'ulpan_hub' ? undefined : '#FCE7F3',
                color: route.view === 'ulpan_hub' ? undefined : '#9D174D',
                borderColor: route.view === 'ulpan_hub' ? undefined : '#FBCFE8',
              }}
              onClick={() => {
                stopSpeech();
                setRoute({
                  view: 'ulpan_hub',
                  activity: activeStudent.ulpanStage === 'technical_reader' ? 'meaning_bridge' : 'alefbet',
                });
              }}
            >
              <BookOpenCheck size={18} aria-hidden="true" />
              פִּינַת הָאוּלְפָּן (בּוֹנוּס)
            </button>
          )}
          <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', marginBlock: '0.4rem' }} />
          <button
            type="button"
            className="btn-soft"
            style={{ justifyContent: 'flex-start', fontSize: '0.86rem' }}
            onClick={() => {
              stopSpeech();
              setActiveStudentId(null);
              setActiveTeacherId(db.teachers[0]?.id || 'teacher-1');
            }}
          >
            <UserCog size={17} aria-hidden="true" />
            מעבר ללוח המורה
          </button>
        </aside>

        {/* Active View */}
        <main style={{ minWidth: 0 }}>
          {rewardToast && (
            <div
              className="anim-pop"
              style={{
                marginBottom: '1rem',
                background: 'linear-gradient(135deg, #FEF3C7 0%, #DCFCE7 100%)',
                border: '2px solid #F59E0B',
                borderRadius: 18,
                padding: '0.85rem 1.1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                fontWeight: 700,
              }}
            >
              <span>🎉 {rewardToast.text}</span>
              <button type="button" className="btn-soft" style={{ padding: '0.25rem 0.65rem' }} onClick={() => setRewardToast(null)}>
                סגור
              </button>
            </div>
          )}

          {route.view === 'map' && (
            <JourneyMap
              student={activeStudent}
              classroom={activeClassroom}
              assignments={db.assignments}
              previewHolidayOverride={previewHolidayOverride}
              onNavigate={(r) => { setRewardToast(null); setRoute(r); }}
              onPassGateChallenge={handlePassGateChallenge}
            />
          )}

          {route.view === 'detective' && (
            <ReadingDetectiveGame
              student={activeStudent}
              onExit={() => setRoute({ view: 'map' })}
              onFinishRound={(res) =>
                completeRoundAndCelebrate({
                  axis: 'decoding',
                  accuracyPercent: res.accuracyPercent,
                  itemLevel: res.itemLevel,
                  mistakes: res.mistakes,
                })
              }
            />
          )}

          {route.view === 'word_bridge' && (
            <WordBridgeGame
              student={activeStudent}
              classroom={activeClassroom}
              initialTrack={route.track}
              assignment={route.assignment}
              onExit={() => setRoute({ view: 'map' })}
              onFinishRound={(res) =>
                completeRoundAndCelebrate({
                  axis: 'vocabulary',
                  accuracyPercent: res.accuracyPercent,
                  itemLevel: res.itemLevel,
                  mistakes: res.mistakes,
                  assignmentId: route.assignment?.id,
                })
              }
            />
          )}

          {route.view === 'sentences' && (
            <SentenceArchitectGame
              student={activeStudent}
              onExit={() => setRoute({ view: 'map' })}
              onFinishRound={(res) =>
                completeRoundAndCelebrate({
                  axis: 'expression',
                  accuracyPercent: res.accuracyPercent,
                  itemLevel: res.itemLevel,
                  mistakes: res.mistakes,
                })
              }
            />
          )}

          {route.view === 'comprehension' && (
            <ComprehensionQuestGame
              student={activeStudent}
              initialPassageId={route.passageId}
              initialFilter={route.filter}
              assignment={route.assignment}
              onExit={() => setRoute({ view: 'map' })}
              onFinishPassage={(res) =>
                completeRoundAndCelebrate({
                  axis: 'comprehension',
                  accuracyPercent: res.accuracyPercent,
                  itemLevel: res.itemLevel,
                  mistakes: res.mistakes,
                  completedPassageId: res.passageId,
                  completedHolidayKey: res.holidayKey,
                  assignmentId: route.assignment?.id,
                })
              }
            />
          )}

          {route.view === 'review_box' && (
            <MistakeReviewBox
              student={activeStudent}
              onExit={() => setRoute({ view: 'map' })}
              onResolveMistakes={(resolvedIds, acc) =>
                completeRoundAndCelebrate({
                  axis: 'decoding',
                  accuracyPercent: acc,
                  itemLevel: activeStudent.currentStation,
                  resolvedErrorIds: resolvedIds,
                  isMistakeFix: true,
                })
              }
            />
          )}

          {route.view === 'shop' && (
            <ShopAndAvatar
              student={activeStudent}
              vouchers={classVouchers}
              onBack={() => setRoute({ view: 'map' })}
              onUpdateAvatarFree={handleUpdateAvatarFree}
              onBuyItem={handleBuyItem}
              onRedeemVoucher={handleRedeemVoucher}
            />
          )}

          {route.view === 'ulpan_hub' && (
            <UlpanBonusHub
              student={activeStudent}
              ulpanBonuses={db.ulpanBonuses || []}
              initialActivity={route.activity}
              onExit={() => setRoute({ view: 'map' })}
              onCompleteActivity={(res) =>
                completeRoundAndCelebrate({
                  axis:
                    res.activityKind === 'meaning_bridge'
                      ? 'comprehension'
                      : res.activityKind === 'survival'
                        ? 'expression'
                        : 'decoding',
                  accuracyPercent: res.accuracyPercent,
                  itemLevel: 1,
                  completedUlpanBonusId: res.bonusId,
                })
              }
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="ניווט מהיר בנייד">
        <button type="button" className={`nav-tab-btn ${route.view === 'map' ? 'active' : ''}`} onClick={() => { stopSpeech(); setRoute({ view: 'map' }); }}>
          <Compass size={20} aria-hidden="true" />
          <span>המסע</span>
        </button>
        {(activeStudent.inUlpan || activeStudent.ulpanStage !== 'none') && (
          <button
            type="button"
            className={`nav-tab-btn ${route.view === 'ulpan_hub' ? 'active' : ''}`}
            onClick={() => {
              stopSpeech();
              setRoute({
                view: 'ulpan_hub',
                activity: activeStudent.ulpanStage === 'technical_reader' ? 'meaning_bridge' : 'alefbet',
              });
            }}
          >
            <BookOpenCheck size={20} aria-hidden="true" />
            <span>אולפן</span>
          </button>
        )}
        <button type="button" className={`nav-tab-btn ${route.view === 'comprehension' ? 'active' : ''}`} onClick={() => { stopSpeech(); setRoute({ view: 'comprehension', filter: 'all' }); }}>
          <BookOpen size={20} aria-hidden="true" />
          <span>סיפורים</span>
        </button>
        <button type="button" className={`nav-tab-btn ${route.view === 'shop' ? 'active' : ''}`} onClick={() => { stopSpeech(); setRoute({ view: 'shop' }); }}>
          <ShoppingBag size={20} aria-hidden="true" />
          <span>חנות</span>
        </button>
        <button type="button" className={`nav-tab-btn ${route.view === 'review_box' ? 'active' : ''}`} onClick={() => { stopSpeech(); setRoute({ view: 'review_box' }); }}>
          <Sparkles size={20} aria-hidden="true" />
          <span>תיקונים</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
