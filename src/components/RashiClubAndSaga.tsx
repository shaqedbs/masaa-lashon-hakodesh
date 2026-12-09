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
  const [selectedCampaignTab, setSelectedCampaignTab] = useState<SagaCampaignId | 'hero-side'>(
    storyConfig.activeCampaigns.includes(student.storyProgress.activeCampaignId)
      ? student.storyProgress.activeCampaignId
      : storyConfig.activeCampaigns[0] || 'saga-genizah'
  );
  const [selectedHeroFilter, setSelectedHeroFilter] = useState<RashiHeroId | 'all'>('all');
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

  const ownedHeroes = student.storyProgress?.ownedHeroIds || ['rashi-dani'];
  const completedEpisodes = student.storyProgress?.completedEpisodeIds || [];
  const collectedClues = student.storyProgress?.collectedClues || [];

  const availableCampaignIds = storyConfig.activeCampaigns.length
    ? storyConfig.activeCampaigns
    : (['saga-genizah'] as SagaCampaignId[]);

  const filteredEpisodes = useMemo(() => {
    return RASHI_EPISODES.filter((ep) => {
      if (ep.campaignId !== selectedCampaignTab) return false;
      if (selectedCampaignTab === 'hero-side' && selectedHeroFilter !== 'all') {
        return ep.requiredHeroId === selectedHeroFilter;
      }
      return true;
    });
  }, [selectedCampaignTab, selectedHeroFilter]);

  const isEpisodeUnlocked = (ep: RashiEpisode): boolean => {
    if (teacherUnlockedAll || storyConfig.pacingMode === 'teacher_unlocked') {
      return true;
    }
    if (ep.requiredHeroId && !ownedHeroes.includes(ep.requiredHeroId)) {
      return false;
    }
    return student.totalEffortPoints >= ep.requiredTotalEffortPoints;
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
              חזרה למפת העלילה
            </button>
            <span className="pill-badge" style={{ background: '#EDE9FE', color: '#5B21B6' }}>
              סצנה {panelIdx + 1} מתוך {activeEpisode.panels.length} • {activeEpisode.gateLabelHe}
            </span>
          </div>

          <section className="game-card" style={{ padding: '1rem' }}>
            <h1 className="nikud-text" style={{ fontSize: '1.35rem', color: 'var(--teal-dark)', marginBottom: '0.75rem' }}>
              {activeEpisode.titleNikud}
            </h1>

            <RashiSceneStage
              sceneId={panel.sceneId}
              cameraMotion={panel.cameraMotion}
              ambientEffect={panel.ambientEffect}
            >
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  padding: '2.4rem 0.9rem 0.9rem',
                  gap: '0.85rem',
                  flexWrap: 'wrap',
                }}
              >
                {/* Animated Illustrated Speaker Card Cut-in */}
                <div
                  className="anim-bob"
                  style={{
                    width: 'clamp(92px, 19%, 155px)',
                    aspectRatio: '3 / 4',
                    borderRadius: 16,
                    overflow: 'hidden',
                    border: `3px solid ${speaker.accentHex}`,
                    boxShadow: '0 10px 26px rgba(15, 23, 42, 0.34)',
                    background: speaker.colorTheme,
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={resolvePublicUrl(speaker.portraitPath)}
                    alt={speaker.nameNikud}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>

                {/* High-Contrast Comic Speech Bubble */}
                <div
                  className="anim-pop"
                  style={{
                    flex: 1,
                    minWidth: 210,
                    background: 'rgba(255, 255, 255, 0.95)',
                    border: `3px solid ${speaker.accentHex}`,
                    borderRadius: 20,
                    padding: '0.9rem 1.05rem',
                    boxShadow: '0 10px 26px rgba(15, 23, 42, 0.25)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <strong className="nikud-text" style={{ color: speaker.accentHex, fontSize: '0.98rem' }}>
                      {speaker.nameNikud}
                    </strong>
                    <button
                      type="button"
                      className="btn-gold"
                      style={{ padding: '0.28rem 0.7rem', fontSize: '0.82rem' }}
                      onClick={() => void playItemAudio(`${activeEpisode.id}_p${panelIdx}`, student.audioPrefs, panel.bubbleNikud)}
                    >
                      <Volume2 size={14} aria-hidden="true" />
                      הַשְׁמַע
                    </button>
                  </div>
                  <p className="nikud-text" style={{ margin: '0 0 0.5rem', fontSize: '1.15rem', lineHeight: 1.55, color: '#0F172A' }}>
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
                onClick={() => setPanelIdx((i) => Math.max(0, i - 1))}
              >
                <ArrowRight size={16} aria-hidden="true" />
                סצנה קודמת
              </button>

              {panelIdx + 1 < activeEpisode.panels.length ? (
                <button type="button" className="btn-primary" onClick={() => setPanelIdx((i) => i + 1)}>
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
          <span className="pill-badge" style={{ background: '#FEF3C7', color: '#92400E' }}>
            🪙 מטבעות: {student.effortCoins}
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
              פרקי העלילה (50 פרקים)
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

      {/* SUBTAB 1: STORY CAMPAIGNS & EPISODES */}
      {subTab === 'story' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Campaign / Parallel Arc Switcher */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {(['saga-genizah', 'saga-hoopoe'] as SagaCampaignId[])
              .filter((cid) => teacherUnlockedAll || availableCampaignIds.includes(cid))
              .map((cid) => {
                const meta = SAGA_CAMPAIGNS[cid];
                const active = selectedCampaignTab === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    className={active ? 'btn-gold' : 'btn-soft'}
                    onClick={() => {
                      setSelectedCampaignTab(cid);
                      onSelectCampaign(cid);
                    }}
                  >
                    {meta.badgeHe}
                  </button>
                );
              })}

            <button
              type="button"
              className={selectedCampaignTab === 'hero-side' ? 'btn-primary' : 'btn-soft'}
              onClick={() => setSelectedCampaignTab('hero-side')}
            >
              🃏 עלילות מקבילות לדמויות (18 פרקים)
            </button>
          </div>

          {selectedCampaignTab === 'hero-side' ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-muted)' }}>סנן לפי גיבור:</span>
              <button
                type="button"
                className={selectedHeroFilter === 'all' ? 'btn-primary' : 'btn-soft'}
                style={{ padding: '0.35rem 0.7rem', fontSize: '0.82rem' }}
                onClick={() => setSelectedHeroFilter('all')}
              >
                כל הגיבורים
              </button>
              {RASHI_HEROES.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className={selectedHeroFilter === h.id ? 'btn-primary' : 'btn-soft'}
                  style={{ padding: '0.35rem 0.7rem', fontSize: '0.82rem' }}
                  onClick={() => setSelectedHeroFilter(h.id)}
                >
                  {h.nameNikud} {!ownedHeroes.includes(h.id) && '🔒'}
                </button>
              ))}
            </div>
          ) : (
            <div className="game-card" style={{ background: '#FAF8F2', padding: '0.9rem 1rem' }}>
              <h2 className="nikud-text" style={{ fontSize: '1.18rem', color: 'var(--teal-dark)' }}>
                {SAGA_CAMPAIGNS[selectedCampaignTab].titleNikud}
              </h2>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                {SAGA_CAMPAIGNS[selectedCampaignTab].subtitleHe} • קצב נוכחי: <strong>{student.totalEffortPoints}</strong> נקודות מאמץ שצברת.
              </p>
            </div>
          )}

          {/* Collected Clues Strip */}
          {collectedClues.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', background: '#FFFBEB', padding: '0.7rem 0.9rem', borderRadius: 16, border: '1.5px solid #FDE68A' }}>
              <strong style={{ fontSize: '0.86rem', color: '#92400E' }}>תיבת הרמזים שלך:</strong>
              {collectedClues.map((clue) => (
                <span key={clue} className="pill-badge" style={{ background: '#FFFFFF', color: '#78350F', border: '1px solid #FCD34D', fontSize: '0.8rem' }}>
                  {clue}
                </span>
              ))}
            </div>
          )}

          {/* Episodes Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))', gap: '0.9rem' }}>
            {filteredEpisodes.map((ep) => {
              const unlocked = isEpisodeUnlocked(ep);
              const done = completedEpisodes.includes(ep.id);
              const hero = RASHI_HEROES.find((h) => h.id === (ep.requiredHeroId || ep.panels[0].speakerHeroId))!;
              const neededPoints = Math.max(0, ep.requiredTotalEffortPoints - student.totalEffortPoints);

              return (
                <article
                  key={ep.id}
                  className="game-card"
                  style={{
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.7rem',
                    borderColor: done ? '#16A34A' : unlocked ? hero.accentHex : 'var(--border-subtle)',
                    background: done ? '#F0FDF4' : unlocked ? '#FFFFFF' : '#F8FAFC',
                    opacity: unlocked ? 1 : 0.88,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                      <span className="pill-badge" style={{ background: hero.colorTheme, color: hero.accentHex, fontSize: '0.74rem' }}>
                        {ep.gateLabelHe}
                      </span>
                      {done ? (
                        <CheckCircle2 size={18} color="#16A34A" />
                      ) : unlocked ? (
                        <span style={{ fontSize: '1.25rem' }}>{ep.clueEmoji}</span>
                      ) : (
                        <Lock size={16} color="#64748B" />
                      )}
                    </div>

                    <h3 className="nikud-text" style={{ fontSize: '1.08rem', color: '#0F172A', marginBottom: '0.25rem' }}>
                      {ep.titleNikud}
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {ep.summaryHe}
                    </p>
                  </div>

                  {unlocked ? (
                    <button
                      type="button"
                      className={done ? 'btn-soft' : 'btn-gold'}
                      onClick={() => startEpisode(ep)}
                      style={{ width: '100%' }}
                    >
                      {done ? 'קְרָא וְשַׂחֵק שׁוּב' : 'הַפְעֵל פֶּרֶק קוֹמִיקְס 🎬'}
                    </button>
                  ) : (
                    <div style={{ background: '#E2E8F0', padding: '0.55rem 0.7rem', borderRadius: 12, fontSize: '0.8rem', fontWeight: 700, color: '#334155' }}>
                      {ep.requiredHeroId && !ownedHeroes.includes(ep.requiredHeroId)
                        ? `🔒 רכוש באלבום את קלף ${hero.nameNikud} כדי לפתוח`
                        : `🔒 ייפתח בעוד ${neededPoints} נקודות מאמץ (עוד תרגול!)`}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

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
                className={`game-card ${owned ? 'rashi-card-foil' : ''}`}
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
                          setSelectedCampaignTab('hero-side');
                          setSelectedHeroFilter(hero.id);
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
