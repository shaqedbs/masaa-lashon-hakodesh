import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lock,
  Sparkles,
  Star,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  RashiHeroId,
  SagaCampaignId,
  StoryConfig,
  StudentProfile,
} from '../types/models';
import {
  RASHI_EPISODES,
  RASHI_HEROES,
  SAGA_CAMPAIGNS,
  type RashiEpisode,
} from '../data/rashiSagaBank';
import { playItemAudio, resolvePublicUrl, stopSpeech } from '../services/speechEngine';
import { getEncouragingRetryMessage, getSuccessMessage } from '../utils/retryFeedback';
import { HoopoeMascot } from './HoopoeMascot';
import { RashiSceneStage } from './RashiSceneStage';
import { FrenchSupportPill } from './FrenchSupportPill';

interface RashiClubAndSagaProps {
  student: StudentProfile;
  storyConfig: StoryConfig;
  teacherUnlockedAll?: boolean;
  onBack: () => void;
  onBuyHero: (heroId: RashiHeroId, cost: number) => void;
  onSelectCampaign: (campaignId: SagaCampaignId) => void;
  onCompleteEpisode: (result: {
    episodeId: string;
    clueTitleHe: string;
    rewardCoins: number;
    accuracyPercent: number;
  }) => void;
}

export const RashiClubAndSaga: React.FC<RashiClubAndSagaProps> = ({
  student,
  storyConfig,
  teacherUnlockedAll = false,
  onBack,
  onBuyHero,
  onSelectCampaign,
  onCompleteEpisode,
}) => {
  const [subTab, setSubTab] = useState<'story' | 'album'>('story');
  const [storySection, setStorySection] = useState<'main' | 'side'>('main');
  const [selectedMainCampaign, setSelectedMainCampaign] = useState<SagaCampaignId>(
    storyConfig.activeCampaigns.includes(student.storyProgress.activeCampaignId)
      ? student.storyProgress.activeCampaignId
      : storyConfig.activeCampaigns[0] || 'saga-genizah'
  );
  const ownedHeroes = student.storyProgress?.ownedHeroIds?.length
    ? student.storyProgress.ownedHeroIds
    : (['rashi-dani'] as RashiHeroId[]);
  const [selectedSideHeroId, setSelectedSideHeroId] = useState<RashiHeroId>(ownedHeroes[0] || 'rashi-dani');
  const [activeEpisode, setActiveEpisode] = useState<RashiEpisode | null>(null);
  const [panelIdx, setPanelIdx] = useState(0);
  const [stagePhase, setStagePhase] = useState<'comic' | 'challenge' | 'reward'>('comic');
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [challengeSolved, setChallengeSolved] = useState(false);
  const [wrongOptions, setWrongOptions] = useState<number[]>([]);
  const [challengeHadError, setChallengeHadError] = useState(false);
  const [challengeAttempts, setChallengeAttempts] = useState(0);
  const [challengeRetryMsg, setChallengeRetryMsg] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');

  const completedEpisodes = student.storyProgress?.completedEpisodeIds || [];
  const collectedClues = student.storyProgress?.collectedClues || [];

  const availableCampaignIds = storyConfig.activeCampaigns.length
    ? storyConfig.activeCampaigns
    : (['saga-genizah'] as SagaCampaignId[]);

  const availableMainCampaigns = useMemo(
    () =>
      (['saga-genizah', 'saga-hoopoe'] as SagaCampaignId[]).filter(
        (cid) => teacherUnlockedAll || availableCampaignIds.includes(cid)
      ),
    [availableCampaignIds, teacherUnlockedAll]
  );

  const activeMainCampaignId: SagaCampaignId = availableMainCampaigns.includes(selectedMainCampaign)
    ? selectedMainCampaign
    : availableMainCampaigns[0] || 'saga-genizah';

  const mainEpisodes = useMemo(
    () =>
      RASHI_EPISODES.filter((ep) => ep.campaignId === activeMainCampaignId).sort(
        (a, b) => a.episodeNumber - b.episodeNumber
      ),
    [activeMainCampaignId]
  );

  const visibleSideHeroes = useMemo(
    () =>
      teacherUnlockedAll
        ? RASHI_HEROES
        : RASHI_HEROES.filter((h) => ownedHeroes.includes(h.id)),
    [ownedHeroes, teacherUnlockedAll]
  );

  const activeSideHero =
    visibleSideHeroes.find((h) => h.id === selectedSideHeroId) || visibleSideHeroes[0] || RASHI_HEROES[0];

  const activeSideEpisodes = useMemo(
    () =>
      RASHI_EPISODES.filter(
        (ep) => ep.campaignId === 'hero-side' && ep.requiredHeroId === activeSideHero.id
      ).sort((a, b) => a.episodeNumber - b.episodeNumber),
    [activeSideHero.id]
  );

  const getEpisodeLockState = (ep: RashiEpisode, idx: number, list: RashiEpisode[]) => {
    const done = completedEpisodes.includes(ep.id);
    if (teacherUnlockedAll || storyConfig.pacingMode === 'teacher_unlocked' || done) {
      return { unlocked: true, done, neededPoints: 0, lockReason: '' };
    }
    const prevEp = idx > 0 ? list[idx - 1] : null;
    const prevDone = !prevEp || completedEpisodes.includes(prevEp.id);
    const neededPoints = Math.max(0, ep.requiredTotalEffortPoints - student.totalEffortPoints);
    const unlocked = prevDone && neededPoints === 0;
    let lockReason = '';
    if (!prevDone && neededPoints > 0 && prevEp) {
      lockReason = `השלם פרק ${prevEp.episodeNumber} + עוד ${neededPoints} ⭐`;
    } else if (!prevDone && prevEp) {
      lockReason = `השלם את פרק ${prevEp.episodeNumber}`;
    } else if (neededPoints > 0) {
      lockReason = `עוד ${neededPoints} נקודות מאמץ ⭐`;
    }
    return { unlocked, done, neededPoints, lockReason };
  };

  const resetChallengeState = () => {
    setChallengeSolved(false);
    setWrongOptions([]);
    setChallengeHadError(false);
    setChallengeAttempts(0);
    setChallengeRetryMsg(null);
  };

  const startEpisode = (ep: RashiEpisode) => {
    stopSpeech();
    setActiveEpisode(ep);
    setPanelIdx(0);
    setStagePhase('comic');
    setChallengeIdx(0);
    resetChallengeState();
    setCorrectCount(0);
  };

  // --- ACTIVE INTERACTIVE COMIC + CHALLENGE VIEW ---
  if (activeEpisode) {
    if (stagePhase === 'comic') {
      const panel = activeEpisode.panels[panelIdx];
      const speaker = RASHI_HEROES.find((h) => h.id === panel.speakerHeroId) || RASHI_HEROES[0];
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn-soft"
              onClick={() => {
                stopSpeech();
                setActiveEpisode(null);
              }}
            >
              <ArrowRight size={17} aria-hidden="true" />
              חזרה לעלילה
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <span className="pill-badge" style={{ background: '#EDE9FE', color: '#5B21B6' }}>
                סצנה {panelIdx + 1} מתוך {activeEpisode.panels.length}
              </span>
              <div style={{ display: 'inline-flex', gap: '0.3rem', alignItems: 'center' }} aria-label="התקדמות סצנות">
                {activeEpisode.panels.map((_, idx) => (
                  <span
                    key={idx}
                    style={{
                      width: idx === panelIdx ? 20 : 8,
                      height: 8,
                      borderRadius: 999,
                      background: idx <= panelIdx ? speaker.accentHex : '#CBD5E1',
                      transition: 'all 0.25s ease',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          <section className="game-card" style={{ padding: '1rem' }}>
            <h1 className="nikud-text" style={{ fontSize: '1.32rem', color: 'var(--teal-dark)', marginBottom: '0.75rem' }}>
              {activeEpisode.titleNikud}
            </h1>

            <RashiSceneStage
              sceneId={panel.sceneId}
              cameraMotion={panel.cameraMotion}
              ambientEffect={panel.ambientEffect}
              panelKey={`${activeEpisode.id}-${panelIdx}`}
            >
              <div
                key={`${activeEpisode.id}-fg-${panelIdx}`}
                className="rashi-comic-overlay"
              >
                {/* Animated Illustrated Speaker Card Cut-in */}
                <div
                  className="rashi-comic-portrait rashi-hero-enter"
                  style={{
                    border: `3px solid ${speaker.accentHex}`,
                    background: speaker.colorTheme,
                  }}
                >
                  <img
                    src={resolvePublicUrl(speaker.portraitPath)}
                    alt={speaker.nameNikud}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>

                {/* High-Contrast Comic Speech Bubble with Tail */}
                <div
                  className="rashi-comic-bubble rashi-bubble-enter"
                  style={
                    {
                      border: `3px solid ${speaker.accentHex}`,
                      '--bubble-accent': speaker.accentHex,
                    } as React.CSSProperties
                  }
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <strong className="nikud-text" style={{ color: speaker.accentHex, fontSize: '1rem' }}>
                      {speaker.nameNikud}
                    </strong>
                    <button
                      type="button"
                      className="btn-gold"
                      style={{ padding: '0.28rem 0.72rem', fontSize: '0.82rem' }}
                      onClick={() => void playItemAudio(`${activeEpisode.id}_p${panelIdx}`, student.audioPrefs, panel.bubbleNikud)}
                    >
                      <Volume2 size={14} aria-hidden="true" />
                      הַשְׁמַע
                    </button>
                  </div>
                  <p className="nikud-text" style={{ margin: '0 0 0.5rem', fontSize: '1.14rem', lineHeight: 1.6, color: '#0F172A' }}>
                    {panel.bubbleNikud}
                  </p>
                  <FrenchSupportPill
                    student={student}
                    frKey={`${activeEpisode.id}_p${panelIdx}`}
                    writtenFr={panel.hintFr}
                    label="תרגום הסצנה בצרפתית"
                    compact
                  />
                </div>
              </div>
            </RashiSceneStage>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.6rem' }}>
              <button
                type="button"
                className="btn-soft"
                disabled={panelIdx === 0}
                onClick={() => {
                  stopSpeech();
                  setPanelIdx((i) => Math.max(0, i - 1));
                }}
              >
                <ArrowRight size={16} aria-hidden="true" />
                סצנה קודמת
              </button>

              {panelIdx + 1 < activeEpisode.panels.length ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    stopSpeech();
                    setPanelIdx((i) => i + 1);
                  }}
                >
                  לסצנה הבאה
                  <ArrowLeft size={16} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-gold"
                  onClick={() => {
                    stopSpeech();
                    setStagePhase('challenge');
                    setChallengeIdx(0);
                    resetChallengeState();
                  }}
                >
                  <Sparkles size={17} aria-hidden="true" />
                  לְאֶתְגְּרֵי הָעִבְרִית שֶׁל הַפֶּרֶק ←
                </button>
              )}
            </div>
          </section>
        </div>
      );
    }

    if (stagePhase === 'challenge') {
      const ch = activeEpisode.challenges[challengeIdx];
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button type="button" className="btn-soft" onClick={() => setStagePhase('comic')}>
              <ArrowRight size={17} aria-hidden="true" />
              חֲזֹר לַקּוֹמִיקְס
            </button>
            <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E' }}>
              אתגר {challengeIdx + 1} מתוך {activeEpisode.challenges.length}
            </span>
          </div>

          <section className="game-card">
            <h2 className="nikud-text" style={{ fontSize: '1.35rem', color: 'var(--teal-dark)', marginBottom: '0.6rem' }}>
              {ch.questionNikud}
            </h2>

            <div style={{ marginBottom: '0.9rem' }}>
              <FrenchSupportPill
                student={student}
                frKey={`${activeEpisode.id}_c${challengeIdx}`}
                writtenFr={ch.explanationFr}
                label="תרגום ועזרה בצרפתית"
                compact
              />
            </div>

            <div className="options-grid" style={{ marginBottom: '1rem' }}>
              {ch.options.map((opt, idx) => {
                const isWrongPicked = wrongOptions.includes(idx);
                const isCorrect = idx === ch.correctIndex;
                let bg = '#FFFFFF';
                let border = 'var(--border-strong)';
                let color = '#1E293B';
                if (challengeSolved && isCorrect) {
                  bg = '#DCFCE7';
                  border = '#16A34A';
                  color = '#14532D';
                } else if (isWrongPicked) {
                  bg = '#FEE2E2';
                  border = '#DC2626';
                  color = '#991B1B';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={challengeSolved || isWrongPicked}
                    onClick={() => {
                      if (isCorrect) {
                        setChallengeSolved(true);
                        setChallengeRetryMsg(null);
                        if (!challengeHadError) {
                          setCorrectCount((c) => c + 1);
                        }
                      } else {
                        const nextAtt = challengeAttempts + 1;
                        setWrongOptions((prev) => [...prev, idx]);
                        setChallengeHadError(true);
                        setChallengeAttempts(nextAtt);
                        setChallengeRetryMsg(
                          getEncouragingRetryMessage(nextAtt, student.gender, 'choice')
                        );
                      }
                    }}
                    className="btn-soft nikud-text"
                    style={{
                      background: bg,
                      borderColor: border,
                      color,
                      opacity: isWrongPicked && !challengeSolved ? 0.68 : 1,
                      padding: '0.9rem 1rem',
                      fontSize: '1.12rem',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>{opt}</span>
                    {challengeSolved && isCorrect && <CheckCircle2 size={18} color="#16A34A" />}
                    {isWrongPicked && !isCorrect && <XCircle size={18} color="#DC2626" />}
                  </button>
                );
              })}
            </div>

            {challengeRetryMsg && !challengeSolved && (
              <div
                className="anim-pop"
                style={{
                  background: '#FFFBEB',
                  border: '2px solid #FDE68A',
                  borderRadius: 16,
                  padding: '0.9rem',
                  marginBottom: '0.9rem',
                }}
              >
                <HoopoeMascot mood="encouraging" size={52} message={challengeRetryMsg} />
              </div>
            )}

            {challengeSolved && (
              <div
                className="anim-pop"
                style={{
                  background: '#F0FDF4',
                  border: '2px solid #86EFAC',
                  borderRadius: 16,
                  padding: '0.95rem',
                  marginBottom: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                }}
              >
                <div style={{ fontWeight: 800, color: '#166534' }}>
                  {getSuccessMessage(student.gender, !challengeHadError)}
                </div>
                <p style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>
                  {ch.explanationHe}
                </p>
              </div>
            )}

            {challengeSolved && (
              <button
                type="button"
                className="btn-gold"
                onClick={() => {
                  if (challengeIdx + 1 < activeEpisode.challenges.length) {
                    setChallengeIdx((c) => c + 1);
                    resetChallengeState();
                  } else {
                    setStagePhase('reward');
                  }
                }}
              >
                {challengeIdx + 1 < activeEpisode.challenges.length ? 'לְאֶתְגָּר הַבָּא ←' : 'קַבֵּל אֶת רֶמֶז הַפֶּרֶק! 🏆'}
              </button>
            )}
          </section>
        </div>
      );
    }

    // stagePhase === 'reward'
    const acc = Math.round((correctCount / activeEpisode.challenges.length) * 100);
    return (
      <section className="game-card anim-pop" style={{ textAlign: 'center', padding: '2rem 1.2rem' }}>
        <div style={{ fontSize: '3.6rem', marginBottom: '0.5rem' }}>{activeEpisode.clueEmoji}</div>
        <h2 className="nikud-text" style={{ fontSize: '1.5rem', color: 'var(--teal-dark)' }}>
          פִּתַּחְתָּ אֶת "{activeEpisode.clueTitleHe}"!
        </h2>
        <p style={{ color: 'var(--text-muted)', margin: '0.45rem 0 1.2rem' }}>
          השלמת את {activeEpisode.titleNikud} עם {acc}% הצלחה וזכית ב-🪙 {activeEpisode.rewardCoins} מטבעות מאמץ!
        </p>
        <button
          type="button"
          className="btn-gold"
          style={{ fontSize: '1.1rem' }}
          onClick={() => {
            const ep = activeEpisode;
            setActiveEpisode(null);
            onCompleteEpisode({
              episodeId: ep.id,
              clueTitleHe: `${ep.clueEmoji} ${ep.clueTitleHe}`,
              rewardCoins: ep.rewardCoins,
              accuracyPercent: acc,
            });
          }}
        >
          אֱסֹף אֶת הַפְּרָס וְהַמְשֵׁךְ ←
        </button>
      </section>
    );
  }

  // --- MAIN HUB VIEW (STORY CHAPTERS + TRADING CARD ALBUM) ---
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button type="button" className="btn-soft" onClick={onBack}>
          <ArrowRight size={17} aria-hidden="true" />
          חזרה למפה
        </button>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span className="pill-badge" style={{ background: '#EDE9FE', color: '#5B21B6' }}>
            🃏 קלפים: {ownedHeroes.length} / {RASHI_HEROES.length}
          </span>
          <span className="pill-badge" style={{ background: '#DCFCE7', color: '#166534' }}>
            🗝️ רמזים שנאספו: {collectedClues.length}
          </span>
        </div>
      </div>

      {/* Hero Club Header */}
      <section
        className="game-card"
        style={{
          background: 'linear-gradient(135deg, #F5F3FF 0%, #FFFBEB 100%)',
          borderColor: '#C4B5FD',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.8rem' }}>
          <div>
            <div className="pill-badge" style={{ background: '#DDD6FE', color: '#4C1D95', marginBottom: '0.35rem' }}>
              עונה {storyConfig.seasonNumber} • הרפתקה רב-חודשית של חבורת תתמ"ד
            </div>
            <h1 className="nikud-text" style={{ fontSize: '1.55rem', color: '#4C1D95' }}>
              חֲבוּרַת רַשִׁ״י — הַקְּלָפִים וְהָעֲלִילָה
            </h1>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.94rem' }}>
              קנה קלפים של חברי חבורת רש״י במטבעות הלמידה שלך, פתח לכל דמות עלילה אישית במקביל, והתקדם בפרקי הקומיקס המונפשים לאורך השנה!
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={subTab === 'story' ? 'btn-primary' : 'btn-soft'}
              onClick={() => setSubTab('story')}
            >
              <BookOpen size={17} aria-hidden="true" />
              פרקי העלילה
            </button>
            <button
              type="button"
              className={subTab === 'album' ? 'btn-gold' : 'btn-soft'}
              onClick={() => setSubTab('album')}
            >
              <Sparkles size={17} aria-hidden="true" />
              אלבום הקלפים ({ownedHeroes.length}/6)
            </button>
          </div>
        </div>
      </section>

      {statusMsg && (
        <div className="anim-pop" style={{ padding: '0.75rem 1rem', borderRadius: 16, background: '#DCFCE7', color: '#166534', fontWeight: 700, border: '1.5px solid #86EFAC' }}>
          {statusMsg}
        </div>
      )}

      {/* SUBTAB 1: FOCUSED STORY HUB (NEXT ACTIVE EPISODE + COMPACT LISTS + OWNED SIDE STORIES) */}
      {subTab === 'story' && (() => {
        const currentList = storySection === 'main' ? mainEpisodes : activeSideEpisodes;
        const nextIdx = currentList.findIndex((ep) => !completedEpisodes.includes(ep.id));
        const nextEp = nextIdx >= 0 ? currentList[nextIdx] : null;
        const nextState = nextEp ? getEpisodeLockState(nextEp, nextIdx, currentList) : null;
        const nextHero = nextEp
          ? RASHI_HEROES.find((h) => h.id === (nextEp.requiredHeroId || nextEp.panels[0].speakerHeroId)) || RASHI_HEROES[0]
          : RASHI_HEROES[0];

        const completedList = currentList.filter((ep) => completedEpisodes.includes(ep.id));
        const upcomingLockedList =
          nextIdx >= 0
            ? currentList.slice(nextIdx + 1).filter((ep) => !completedEpisodes.includes(ep.id))
            : [];

        const progressPct =
          nextEp && nextEp.requiredTotalEffortPoints > 0
            ? Math.min(100, Math.round((student.totalEffortPoints / nextEp.requiredTotalEffortPoints) * 100))
            : 100;

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Clean 2-section switcher: Main Story vs. My Owned Hero Stories */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button
                  type="button"
                  className={storySection === 'main' ? 'btn-primary' : 'btn-soft'}
                  onClick={() => setStorySection('main')}
                >
                  📖 העלילה הראשית
                </button>
                <button
                  type="button"
                  className={storySection === 'side' ? 'btn-primary' : 'btn-soft'}
                  onClick={() => setStorySection('side')}
                >
                  🃏 עלילות הקלפים שלי ({visibleSideHeroes.length})
                </button>
              </div>

              {storySection === 'main' && availableMainCampaigns.length > 1 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {availableMainCampaigns.map((cid) => {
                    const meta = SAGA_CAMPAIGNS[cid];
                    const active = activeMainCampaignId === cid;
                    return (
                      <button
                        key={cid}
                        type="button"
                        className={active ? 'btn-gold' : 'btn-soft'}
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.84rem' }}
                        onClick={() => {
                          setSelectedMainCampaign(cid);
                          onSelectCampaign(cid);
                        }}
                      >
                        {meta.badgeHe}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Owned Hero selector (only for heroes the student already unlocked in the album) */}
            {storySection === 'side' && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                {visibleSideHeroes.map((h) => {
                  const active = activeSideHero.id === h.id;
                  const heroDoneCount = RASHI_EPISODES.filter(
                    (ep) => ep.campaignId === 'hero-side' && ep.requiredHeroId === h.id && completedEpisodes.includes(ep.id)
                  ).length;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      className={active ? 'btn-gold' : 'btn-soft'}
                      style={{ padding: '0.38rem 0.78rem', fontSize: '0.86rem' }}
                      onClick={() => setSelectedSideHeroId(h.id)}
                    >
                      {h.nameNikud} ({heroDoneCount}/3)
                    </button>
                  );
                })}
              </div>
            )}

            {/* CENTERPIECE: NEXT ACTIVE EPISODE SPOTLIGHT */}
            {nextEp && nextState ? (
              <section
                className="game-card anim-pop"
                style={{
                  padding: '1.25rem',
                  borderWidth: '3px',
                  borderColor: nextState.unlocked ? nextHero.accentHex : '#CBD5E1',
                  background: nextState.unlocked
                    ? `linear-gradient(135deg, ${nextHero.colorTheme} 0%, #FFFFFF 60%, #FFFBEB 100%)`
                    : 'linear-gradient(135deg, #F8FAFC 0%, #FFFFFF 100%)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', flexWrap: 'wrap' }}>
                  <div
                    style={{
                      width: 96,
                      aspectRatio: '3 / 4',
                      borderRadius: 16,
                      overflow: 'hidden',
                      border: `3px solid ${nextHero.accentHex}`,
                      background: '#FFFDF7',
                      flexShrink: 0,
                      boxShadow: '0 8px 20px rgba(15, 23, 42, 0.14)',
                    }}
                  >
                    <img
                      src={resolvePublicUrl(nextHero.portraitPath)}
                      alt={nextHero.nameNikud}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>

                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center', marginBottom: '0.45rem' }}>
                      <span
                        className="pill-badge"
                        style={{ background: nextHero.accentHex, color: '#FFFFFF', fontSize: '0.78rem' }}
                      >
                        {storySection === 'main'
                          ? `${SAGA_CAMPAIGNS[activeMainCampaignId].badgeHe} • פרק ${nextEp.episodeNumber} מתוך ${currentList.length}`
                          : `עלילת ${activeSideHero.nameNikud} • פרק ${nextEp.episodeNumber} מתוך 3`}
                      </span>
                      <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E', fontSize: '0.78rem' }}>
                        {nextEp.clueEmoji} פרס: 🪙 {nextEp.rewardCoins}
                      </span>
                    </div>

                    <h2 className="nikud-text" style={{ fontSize: '1.42rem', color: '#0F172A', margin: '0 0 0.3rem' }}>
                      {nextEp.titleNikud}
                    </h2>
                    <p style={{ margin: '0 0 0.9rem', fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      {nextEp.summaryHe}
                    </p>

                    {nextState.unlocked ? (
                      <button
                        type="button"
                        className="btn-gold"
                        onClick={() => startEpisode(nextEp)}
                        style={{ fontSize: '1.12rem', padding: '0.78rem 1.5rem' }}
                      >
                        התחל פרק {nextEp.episodeNumber} 🎬
                      </button>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', maxWidth: 420 }}>
                        <div style={{ height: 10, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${progressPct}%`,
                              height: '100%',
                              background: 'linear-gradient(90deg, #F59E0B, #D97706)',
                              borderRadius: 999,
                            }}
                          />
                        </div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#92400E' }}>
                          🔒 לפתיחת פרק {nextEp.episodeNumber}: {nextState.lockReason} ({student.totalEffortPoints}/{nextEp.requiredTotalEffortPoints} ⭐)
                        </div>
                        <div>
                          <button type="button" className="btn-soft" onClick={onBack}>
                            חזור למפת התרגול לצבור ⭐
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            ) : (
              <section
                className="game-card anim-pop"
                style={{
                  textAlign: 'center',
                  padding: '1.5rem 1.1rem',
                  background: 'linear-gradient(135deg, #F0FDF4 0%, #FFFBEB 100%)',
                  borderColor: '#86EFAC',
                }}
              >
                <div style={{ fontSize: '2.5rem', marginBottom: '0.35rem' }}>🏆</div>
                <h2 className="nikud-text" style={{ fontSize: '1.35rem', color: '#166534', margin: '0 0 0.3rem' }}>
                  כָּל הַכָּבוֹד! הִשְׁלַמְתָּ אֶת כָּל הַפְּרָקִים בָּעֲלִילָה זוֹ!
                </h2>
                <p style={{ margin: '0 0 0.85rem', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                  אפשר לצפות שוב בכל פרק מהרשימה למטה או להמשיך לעלילות אישיות של הקלפים שלך.
                </p>
                {storySection === 'main' && (
                  <button type="button" className="btn-gold" onClick={() => setStorySection('side')}>
                    🃏 לעלילות הקלפים שלי
                  </button>
                )}
              </section>
            )}

            {/* Compact Collected Clues Strip */}
            {collectedClues.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center', background: '#FFFBEB', padding: '0.65rem 0.85rem', borderRadius: 16, border: '1.5px solid #FDE68A' }}>
                <strong style={{ fontSize: '0.84rem', color: '#92400E' }}>🗝️ תיבת הרמזים ({collectedClues.length}):</strong>
                {collectedClues.slice(0, 8).map((clue) => (
                  <span key={clue} className="pill-badge" style={{ background: '#FFFFFF', color: '#78350F', border: '1px solid #FCD34D', fontSize: '0.78rem' }}>
                    {clue}
                  </span>
                ))}
                {collectedClues.length > 8 && (
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#92400E' }}>
                    +{collectedClues.length - 8} נוספים
                  </span>
                )}
              </div>
            )}

            {/* COMPACT COMPLETED EPISODES LIST (FOR REPLAY) */}
            {completedList.length > 0 && (
              <section className="game-card" style={{ padding: '0.95rem 1rem' }}>
                <h3 style={{ margin: '0 0 0.65rem', fontSize: '0.98rem', color: '#166534', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <CheckCircle2 size={18} color="#16A34A" aria-hidden="true" />
                  פרקים שהושלמו ({completedList.length}) — לצפייה חוזרת
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {completedList.map((ep) => (
                    <div
                      key={ep.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.6rem',
                        flexWrap: 'wrap',
                        padding: '0.55rem 0.75rem',
                        borderRadius: 12,
                        background: '#F0FDF4',
                        border: '1px solid #BBF7D0',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                        <span style={{ fontSize: '1.1rem' }}>{ep.clueEmoji}</span>
                        <span className="nikud-text" style={{ fontWeight: 700, fontSize: '0.96rem', color: '#14532D' }}>
                          {ep.titleNikud}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn-soft"
                        style={{ padding: '0.32rem 0.72rem', fontSize: '0.82rem' }}
                        onClick={() => startEpisode(ep)}
                      >
                        צפה שוב
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* COMPACT UPCOMING LOCKED EPISODES LIST */}
            {upcomingLockedList.length > 0 && (
              <section className="game-card" style={{ padding: '0.95rem 1rem', background: '#F8FAFC' }}>
                <h3 style={{ margin: '0 0 0.65rem', fontSize: '0.98rem', color: '#334155', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Lock size={16} color="#64748B" aria-hidden="true" />
                  הפרקים הבאים במסע ({upcomingLockedList.length})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {upcomingLockedList.map((ep) => {
                    const idx = currentList.findIndex((item) => item.id === ep.id);
                    const state = getEpisodeLockState(ep, idx, currentList);
                    return (
                      <div
                        key={ep.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.6rem',
                          flexWrap: 'wrap',
                          padding: '0.55rem 0.75rem',
                          borderRadius: 12,
                          background: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                          <Lock size={14} color="#94A3B8" aria-hidden="true" />
                          <span className="nikud-text" style={{ fontWeight: 700, fontSize: '0.94rem', color: '#475569' }}>
                            {ep.titleNikud}
                          </span>
                        </div>
                        {teacherUnlockedAll ? (
                          <button
                            type="button"
                            className="btn-soft"
                            style={{ padding: '0.28rem 0.65rem', fontSize: '0.8rem' }}
                            onClick={() => startEpisode(ep)}
                          >
                            פתח (תצוגת מורה)
                          </button>
                        ) : (
                          <span
                            className="pill-badge"
                            style={{ background: '#E2E8F0', color: '#334155', fontSize: '0.76rem' }}
                          >
                            🔒 {state.lockReason || `השלם פרק ${ep.episodeNumber - 1}`}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Gentle link to Card Album if more personal hero stories can be unlocked */}
            {storySection === 'side' && !teacherUnlockedAll && ownedHeroes.length < RASHI_HEROES.length && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.6rem',
                  padding: '0.8rem 1rem',
                  borderRadius: 16,
                  background: '#F5F3FF',
                  border: '1.5px solid #DDD6FE',
                }}
              >
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#4C1D95' }}>
                  🃏 יש עוד {RASHI_HEROES.length - ownedHeroes.length} דמויות באלבום — כל קלף שתשיג יפתח כאן עלילה אישית חדשה!
                </span>
                <button
                  type="button"
                  className="btn-gold"
                  style={{ padding: '0.38rem 0.85rem', fontSize: '0.84rem' }}
                  onClick={() => setSubTab('album')}
                >
                  לאלבום הקלפים ←
                </button>
              </div>
            )}
          </div>
        );
      })()}

      {/* SUBTAB 2: TARYAG-STYLE GLOSSY TRADING CARD ALBUM */}
      {subTab === 'album' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
          {RASHI_HEROES.map((hero) => {
            const owned = ownedHeroes.includes(hero.id);
            const canAfford = student.effortCoins >= hero.cost;
            const pct = hero.cost > 0 ? Math.min(100, Math.round((student.effortCoins / hero.cost) * 100)) : 100;

            return (
              <div
                key={hero.id}
                className={`game-card rashi-hero-card rashi-aura-${hero.id}`}
                style={{
                  padding: '0.9rem',
                  borderColor: hero.accentHex,
                  borderWidth: '3px',
                  background: `linear-gradient(180deg, ${hero.colorTheme} 0%, #FFFFFF 65%)`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.65rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                    <span className="pill-badge" style={{ background: hero.accentHex, color: '#FFFFFF', fontSize: '0.75rem' }}>
                      קלף #{hero.cardNumber} • {hero.rarity}
                    </span>
                    <span style={{ display: 'inline-flex', gap: 2, color: '#F59E0B' }} aria-label={`${hero.stars} כוכבים`}>
                      {Array.from({ length: hero.stars }).map((_, i) => (
                        <Star key={i} size={14} fill="#F59E0B" />
                      ))}
                    </span>
                  </div>

                  <div
                    style={{
                      width: '100%',
                      aspectRatio: '3 / 4',
                      borderRadius: 16,
                      overflow: 'hidden',
                      border: `2px solid ${hero.accentHex}`,
                      marginBottom: '0.55rem',
                      background: '#FFFDF7',
                      filter: owned || teacherUnlockedAll ? 'none' : 'grayscale(0.35)',
                    }}
                  >
                    <img
                      src={resolvePublicUrl(hero.portraitPath)}
                      alt={hero.nameNikud}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>

                  <h3 className="nikud-text" style={{ fontSize: '1.2rem', color: hero.accentHex, margin: '0 0 0.15rem' }}>
                    {hero.nameNikud}
                  </h3>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                    {hero.roleTitleHe}
                  </div>
                  <p style={{ margin: '0 0 0.45rem', fontSize: '0.84rem', color: '#1E293B' }}>
                    ⚡ <strong>כוח-על:</strong> {hero.superpowerHe}
                  </p>
                  <div style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.85)', padding: '0.4rem 0.6rem', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                    <span className="nikud-text">"{hero.mottoNikud}"</span>
                    <div style={{ marginTop: '0.25rem' }}>
                      <FrenchSupportPill
                        student={student}
                        frKey={hero.id}
                        writtenFr={hero.mottoFr}
                        label="הקשב למוטו בצרפתית"
                        compact
                      />
                    </div>
                  </div>
                </div>

                <div>
                  {owned ? (
                    <div style={{ display: 'flex', gap: '0.4rem', flexDirection: 'column' }}>
                      <button
                        type="button"
                        className="btn-gold"
                        onClick={() => {
                          setStorySection('side');
                          setSelectedSideHeroId(hero.id);
                          setSubTab('story');
                        }}
                      >
                        <Sparkles size={16} aria-hidden="true" />
                        שַׂחֵק בָּעֲלִילָה שֶׁל {hero.nameNikud} (3 פְּרָקִים)
                      </button>
                      <button
                        type="button"
                        className="btn-soft"
                        style={{ padding: '0.35rem 0.7rem', fontSize: '0.82rem' }}
                        onClick={() => void playItemAudio(hero.id, student.audioPrefs, `${hero.nameNikud}. ${hero.mottoNikud}`)}
                      >
                        <Volume2 size={14} aria-hidden="true" />
                        שמע הכרות עם הגיבור
                      </button>
                    </div>
                  ) : (
                    <div>
                      {!canAfford && (
                        <div style={{ marginBottom: '0.4rem' }}>
                          <div style={{ height: 7, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: '#F59E0B', borderRadius: 999 }} />
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#92400E', fontWeight: 700, marginTop: '0.15rem' }}>
                            חסרים עוד {hero.cost - student.effortCoins} 🪙 לשחרור הקלף והעלילה
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        className={canAfford ? 'btn-gold' : 'btn-soft'}
                        style={{ width: '100%' }}
                        onClick={() => {
                          if (!canAfford) {
                            setStatusMsg(`צבור עוד ${hero.cost - student.effortCoins} מטבעות כדי לרכוש את ${hero.nameNikud} ולפתוח 3 פרקים אישיים!`);
                            return;
                          }
                          onBuyHero(hero.id, hero.cost);
                          setStatusMsg(`🎉 כל הכבוד! שחררת את קלף ${hero.nameNikud} ופתחת את 3 הפרקים האישיים שלו!`);
                        }}
                      >
                        {canAfford ? `קנה קלף ופתח עלילה (🪙 ${hero.cost})` : `🔒 עוד ${hero.cost - student.effortCoins} 🪙`}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
