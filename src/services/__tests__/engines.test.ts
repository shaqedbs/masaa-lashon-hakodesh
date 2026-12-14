import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getActiveHolidayPrep,
  getHebrewDayInfo,
  getHolidayMeta,
  getMultiYearHolidaySchedule,
  isStreakProtectedSince,
} from '../hebrewCalendar';
import {
  applyRepeatMultiplier,
  calculateFairEffortCoins,
  countCompletedMissionsAtStation,
  evaluateGateChallengeResult,
  evaluatePlacementQuest,
  GATE_CHALLENGE_PARTICIPATION_COINS,
  GATE_CHALLENGE_PASS_COINS,
  getScaffoldingPolicy,
  isPassageUnlockedForStudent,
  isReadyForGateChallenge,
  updateStealthMastery,
} from '../adaptiveEngine';
import {
  completeStoryEpisode,
  DEFAULT_AUDIO_PREFS,
  DEFAULT_BOYS_AVATAR,
  hydrateDatabase,
  loadDatabase,
  recordGateChallengeOutcome,
  recordPracticeResult,
} from '../dataStore';
import { resolvePublicUrl } from '../speechEngine';
import { analyzeHebrewWorksheetText } from '../worksheetAnalyzer';
import type { HolidayKey, StationNumber, StudentProfile } from '../../types/models';
import { g } from '../../data/i18nGender';
import { CHUMASH_VOCAB } from '../../data/chumashVocab';
import { VOCAB_BANK } from '../../data/vocabBank';
import { READING_DETECTIVE_BANK } from '../../data/readingDetectiveBank';
import { SENTENCE_BANK } from '../../data/sentenceBank';
import { PASSAGES_BANK } from '../../data/passagesBank';
import { SHOP_ITEMS } from '../../data/shopCatalog';
import { PLACEMENT_QUESTIONS } from '../../components/PlacementQuest';
import { buildStationGateQuestions } from '../../components/StationGateChallenge';
import { RASHI_EPISODES, RASHI_HEROES } from '../../data/rashiSagaBank';
import { splitSentences, stripNikud } from '../../utils/hebrewText';
import { buildLevelAdaptedTasks } from '../../utils/passageTasks';
import { getEncouragingRetryMessage, getSuccessMessage } from '../../utils/retryFeedback';
import {
  ULPAN_ALEFBET,
  ULPAN_MEANING_BRIDGE,
  ULPAN_NIKKUD_SYLLABLES,
  ULPAN_SURVIVAL_SPOKEN,
} from '../../data/ulpanBank';

function makeTestStudent(overrides: Partial<StudentProfile> = {}): StudentProfile {
  return {
    id: 'test-stu',
    classId: 'class-b1',
    name: 'תלמיד בדיקה',
    gender: 'male',
    pinHash: 'pin_test',
    pinType: 'digits',
    ageSkin: 'young',
    frenchLiteracy: 'spoken_only',
    ulpanStage: 'none',
    timeInIsrael: 'born_in_israel',
    inUlpan: false,
    avatar: DEFAULT_BOYS_AVATAR,
    ownedItemIds: [],
    powerUps: { freezeTimer: 1, nikudLens: 1 },
    effortCoins: 0,
    totalEffortPoints: 0,
    streakDays: 1,
    lastPracticeDate: '2026-12-08',
    placementCompleted: true,
    mastery: { decoding: 1.5, vocabulary: 1.5, comprehension: 1.5, expression: 1.5 },
    currentStation: 1,
    gateClearedStations: [],
    errorLog: [],
    completedPassages: [],
    completedQuests: [],
    completedHolidays: [],
    audioPrefs: DEFAULT_AUDIO_PREFS,
    vouchersRedeemed: [],
    recentActivityDates: [],
    ...overrides,
  };
}

describe('Multi-Year Israeli Hebrew Calendar Engine (2026-2032)', () => {
  it('computes 6-year holiday schedule cleanly with all major holidays', () => {
    const schedule = getMultiYearHolidaySchedule(2026, 6);
    expect(schedule.length).toBe(6);
    for (const yr of schedule) {
      const keys = yr.items.map((i) => i.holidayKey);
      expect(keys).toContain('rosh_hashanah');
      expect(keys).toContain('chanukah');
      expect(keys).toContain('purim');
      expect(keys).toContain('pesach');
      expect(keys).toContain('shavuot');
    }
  });

  it('activates holiday prep 14 days before Rosh Hashanah and chains Tishrei holidays sequentially', () => {
    // 10 days before RH 5787 (RH 5787 is Sept 12, 2026 -> Sept 2 is 10 days before)
    const beforeRH = getActiveHolidayPrep(new Date(2026, 8, 2), []);
    expect(beforeRH?.holidayKey).toBe('rosh_hashanah');

    // Once Rosh Hashanah is completed during Tishrei window, advances to Yom Kippur -> Sukkot
    const afterRH = getActiveHolidayPrep(new Date(2026, 8, 14), ['rosh_hashanah']);
    expect(afterRH?.holidayKey).toBe('yom_kippur');

    const afterYK = getActiveHolidayPrep(new Date(2026, 8, 22), ['rosh_hashanah', 'yom_kippur']);
    expect(afterYK?.holidayKey).toBe('sukkot');
  });

  it('protects student streak automatically across Shabbat & Yom Tov', () => {
    // Friday Dec 4, 2026 -> Shabbat Dec 5 -> Sunday Dec 6
    const shabbatInfo = getHebrewDayInfo(new Date(2026, 11, 5));
    expect(shabbatInfo.isShabbat).toBe(true);
    expect(shabbatInfo.isStreakFrozenDay).toBe(true);

    // Practiced Friday Dec 4, skipped Shabbat Dec 5, returned Sunday Dec 6 -> streak preserved!
    expect(isStreakProtectedSince('2026-12-04', new Date(2026, 11, 6))).toBe(true);

    // Skipped Tuesday Dec 1 (non-holiday weekday) -> streak NOT protected
    expect(isStreakProtectedSince('2026-11-30', new Date(2026, 11, 2))).toBe(false);
  });
});

describe('Fair Effort Coins, Stealth Mastery, French Literacy & Ulpan Placement', () => {
  it('awards equal effort coins regardless of student level', () => {
    const level1 = calculateFairEffortCoins({ baseCompleted: true, accuracyPercent: 85, isFirstToday: true });
    const level5 = calculateFairEffortCoins({ baseCompleted: true, accuracyPercent: 85, isFirstToday: true });
    expect(level1.coins).toBe(level5.coins);
    expect(level1.coins).toBe(38);
  });

  it('updates stealth mastery axes within [1.0, 6.0] and classifies regular, pre_reader, and technical_reader placement', () => {
    const start = { decoding: 1.5, vocabulary: 1.5, comprehension: 1.5, expression: 1.5 };
    const next = updateStealthMastery(start, 'decoding', true, 2);
    expect(next.decoding).toBeGreaterThan(1.5);
    expect(next.vocabulary).toBe(1.5);

    const placedRegular = evaluatePlacementQuest({
      answers: [
        { axis: 'decoding', level: 3, correct: true },
        { axis: 'vocabulary', level: 3, correct: true },
        { axis: 'comprehension', level: 2, correct: true },
        { axis: 'expression', level: 2, correct: true },
      ],
      frenchLiteracy: 'spoken_only',
      canReadHebrewBasic: true,
    });
    expect(placedRegular.station).toBeGreaterThanOrEqual(2);
    expect(placedRegular.station).toBeLessThanOrEqual(6);
    expect(placedRegular.frenchLiteracy).toBe('spoken_only');
    expect(placedRegular.ulpanStage).toBe('none');
    expect(placedRegular.inUlpan).toBe(false);

    const preReader = evaluatePlacementQuest({
      answers: [],
      frenchLiteracy: 'spoken_only',
      canReadHebrewBasic: false,
    });
    expect(preReader.ulpanStage).toBe('pre_reader');
    expect(preReader.inUlpan).toBe(true);
    expect(preReader.station).toBe(1);

    const techReader = evaluatePlacementQuest({
      answers: [
        { axis: 'decoding', level: 3, correct: true },
        { axis: 'vocabulary', level: 1, correct: false },
        { axis: 'comprehension', level: 1, correct: false },
        { axis: 'expression', level: 1, correct: false },
      ],
      frenchLiteracy: 'reads_french',
      canReadHebrewBasic: true,
    });
    expect(techReader.ulpanStage).toBe('technical_reader');
    expect(techReader.inUlpan).toBe(true);
    expect(techReader.frenchLiteracy).toBe('reads_french');
  });

  it('enforces spoken-only vs written French scaffolding policy and quiz lock', () => {
    const spokenOnlyStu = makeTestStudent({ frenchLiteracy: 'spoken_only', currentStation: 1, inUlpan: true });
    const spokenPolicy = getScaffoldingPolicy(spokenOnlyStu, false);
    expect(spokenPolicy.showWrittenFrenchByDefault).toBe(false);
    expect(spokenPolicy.allowWrittenFrenchLifeline).toBe(false);
    expect(spokenPolicy.allowFrenchAudioHint).toBe(true);

    const readsFrenchStu = makeTestStudent({ frenchLiteracy: 'reads_french', currentStation: 1, inUlpan: true });
    const readsPolicy = getScaffoldingPolicy(readsFrenchStu, false);
    expect(readsPolicy.showWrittenFrenchByDefault).toBe(true);
    expect(readsPolicy.allowWrittenFrenchLifeline).toBe(true);
    expect(readsPolicy.allowFrenchAudioHint).toBe(true);

    const quizPolicy = getScaffoldingPolicy(readsFrenchStu, true);
    expect(quizPolicy.showWrittenFrenchByDefault).toBe(false);
    expect(quizPolicy.allowWrittenFrenchLifeline).toBe(false);
    expect(quizPolicy.allowFrenchAudioHint).toBe(false);
  });

  it('supports male and female Hebrew phrasing cleanly', () => {
    expect(g('בחר משימה', 'בחרי משימה', 'male')).toBe('בחר משימה');
    expect(g('בחר משימה', 'בחרי משימה', 'female')).toBe('בחרי משימה');
  });
  it('enforces level-gated story locking for regular students and unlocks all for teacher/test mode', () => {
    const level1Passage = PASSAGES_BANK.find((p) => p.level === 1)!;
    const level4Passage = PASSAGES_BANK.find((p) => p.level === 4)!;

    expect(
      isPassageUnlockedForStudent({
        passageId: level1Passage.id,
        passageLevel: level1Passage.level,
        studentStation: 1,
      })
    ).toBe(true);

    expect(
      isPassageUnlockedForStudent({
        passageId: level4Passage.id,
        passageLevel: level4Passage.level,
        studentStation: 1,
      })
    ).toBe(false);

    expect(
      isPassageUnlockedForStudent({
        passageId: level4Passage.id,
        passageLevel: level4Passage.level,
        studentStation: 4,
      })
    ).toBe(true);

    expect(
      isPassageUnlockedForStudent({
        passageId: level4Passage.id,
        passageLevel: level4Passage.level,
        studentStation: 1,
        unlockAll: true,
      })
    ).toBe(true);
  });

  it('maps placement conservatively: level-1 decoding miss routes to Ulpan station 1, low comprehension never jumps to stations 4-6', () => {
    const missedL1 = evaluatePlacementQuest({
      answers: [
        { axis: 'decoding', level: 1, correct: false },
        { axis: 'decoding', level: 3, correct: true },
        { axis: 'vocabulary', level: 1, correct: true },
        { axis: 'comprehension', level: 2, correct: true },
        { axis: 'expression', level: 2, correct: true },
      ],
      frenchLiteracy: 'spoken_only',
      canReadHebrewBasic: true,
    });
    expect(missedL1.station).toBe(1);
    expect(missedL1.inUlpan).toBe(true);

    const lowComp = evaluatePlacementQuest({
      answers: [
        { axis: 'decoding', level: 1, correct: true },
        { axis: 'decoding', level: 3, correct: true },
        { axis: 'vocabulary', level: 1, correct: true },
        { axis: 'vocabulary', level: 3, correct: true },
        { axis: 'comprehension', level: 2, correct: false },
        { axis: 'comprehension', level: 4, correct: false },
        { axis: 'expression', level: 2, correct: true },
        { axis: 'expression', level: 4, correct: true },
      ],
      frenchLiteracy: 'reads_french',
      canReadHebrewBasic: true,
    });
    expect(lowComp.station).toBeLessThanOrEqual(2);
  });
});

describe('Pre-generated Audio Manifest Completeness', () => {
  it('has valid (>1KB) MP3 files on disk for 100% of manifest entries: Hebrew in Ulpan only, French everywhere including all story glossaries', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/audio/manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    const expectedUlpanHebrewIds = [
      ...ULPAN_ALEFBET.map((x) => x.id),
      ...ULPAN_NIKKUD_SYLLABLES.map((x) => x.id),
      ...ULPAN_SURVIVAL_SPOKEN.map((x) => x.id),
      ...ULPAN_MEANING_BRIDGE.map((x) => x.id),
    ];

    // Hebrew audio is strictly restricted to Ulpan items only (no passages, no non-Ulpan games/comics)
    expect(Object.keys(manifest.passages)).toHaveLength(0);
    expect(Object.keys(manifest.items).sort()).toEqual([...expectedUlpanHebrewIds].sort());

    for (const [id, rel] of Object.entries(manifest.items) as [string, string][]) {
      expect(rel, `Missing manifest audio for ${id}`).toBeTruthy();
      const abs = path.resolve(process.cwd(), 'public', rel.replace(/^\//, ''));
      expect(fs.existsSync(abs), `Missing MP3 file ${abs}`).toBe(true);
      expect(fs.statSync(abs).size, `MP3 too small (${abs})`).toBeGreaterThan(1024);
    }

    const expectedFrenchIds = [
      ...CHUMASH_VOCAB.map((x) => x.id),
      ...VOCAB_BANK.map((x) => x.id),
      ...READING_DETECTIVE_BANK.map((x) => x.id),
      ...SENTENCE_BANK.map((x) => x.id),
      ...SENTENCE_BANK.map((x) => `${x.id}_prompt`),
      ...ULPAN_ALEFBET.map((x) => x.id),
      ...ULPAN_NIKKUD_SYLLABLES.map((x) => x.id),
      ...ULPAN_SURVIVAL_SPOKEN.map((x) => x.id),
      ...ULPAN_MEANING_BRIDGE.map((x) => x.id),
      ...RASHI_HEROES.map((h) => h.id),
      'pq_intro_fr',
      'pq_basic_fr',
      'pq_q1_fr',
      'pq_q2_fr',
      'pq_q3_fr',
      'pq_q4_fr',
      'pq_q5_fr',
      'pq_q6_fr',
      'pq_q7_fr',
      'pq_q8_fr',
      'exit_confirm_fr',
      'fr_try_first_prompt',
    ];
    for (const id of expectedFrenchIds) {
      const rel = manifest.fr[id];
      expect(rel, `Missing French manifest audio for ${id}`).toBeTruthy();
    }

    // Every passage glossary word must have clean French (no Hebrew letters) and a valid French MP3
    for (const p of PASSAGES_BANK) {
      expect(manifest.fr[`${p.id}_full`], `Missing French full story for ${p.id}`).toBeTruthy();
      expect(p.glossary.length, `Missing glossary entries on ${p.id}`).toBeGreaterThanOrEqual(3);
      p.glossary.forEach((g, gi) => {
        expect(g.fr && g.fr.trim().length > 1, `Missing glossary French on ${p.id}_g${gi}`).toBe(true);
        expect(/[\u0590-\u05FF]/.test(g.fr), `Hebrew chars leaked into French glossary ${p.id}_g${gi}`).toBe(false);
        expect(manifest.fr[`${p.id}_g${gi}`], `Missing French glossary MP3 for ${p.id}_g${gi}`).toBeTruthy();
      });
    }

    // Every single entry in manifest.fr must exist on disk and be > 1KB
    for (const [id, frRel] of Object.entries(manifest.fr) as [string, string][]) {
      const abs = path.resolve(process.cwd(), 'public', frRel.replace(/^\//, ''));
      expect(fs.existsSync(abs), `Missing French MP3 file ${abs} (${id})`).toBe(true);
      expect(fs.statSync(abs).size, `French MP3 too small (${abs})`).toBeGreaterThan(1024);
    }
  });

  it('resolves relative and subpath audio URLs safely for GitHub Pages and Firebase Hosting', () => {
    expect(resolvePublicUrl('/audio/manifest.json', './')).toBe('./audio/manifest.json');
    expect(resolvePublicUrl('/audio/items/rd-01.mp3', '/masaa-lashon-hakodesh/')).toBe(
      '/masaa-lashon-hakodesh/audio/items/rd-01.mp3'
    );
    expect(resolvePublicUrl('data:audio/webm;base64,abc', './')).toBe('data:audio/webm;base64,abc');
    expect(resolvePublicUrl('https://example.com/a.mp3', '/masaa-lashon-hakodesh/')).toBe(
      'https://example.com/a.mp3'
    );
  });

  it('ensures Placement Quest exposes zero Hebrew answer spoilers and varies correct option slots', () => {
    expect(PLACEMENT_QUESTIONS.length).toBe(8);
    for (const q of PLACEMENT_QUESTIONS) {
      expect('audioItemId' in q).toBe(false);
      expect(typeof q.frQuestionKey).toBe('string');
      expect(q.frQuestionKey.length).toBeGreaterThan(0);
    }
    expect(new Set(PLACEMENT_QUESTIONS.map((q) => q.correctIdx)).size).toBeGreaterThan(1);
  });

  it('includes complete 6-hero Rashi Club deck and 12 calibrated universal episodes in saga-genizah', () => {
    expect(RASHI_HEROES.length).toBe(6);
    expect(RASHI_EPISODES.length).toBe(12);
    expect(RASHI_EPISODES.every((e) => e.campaignId === 'saga-genizah')).toBe(true);
    expect(RASHI_EPISODES.map((e) => e.episodeNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    for (let i = 1; i < RASHI_EPISODES.length; i++) {
      expect(RASHI_EPISODES[i].requiredTotalEffortPoints).toBeGreaterThan(
        RASHI_EPISODES[i - 1].requiredTotalEffortPoints
      );
    }
    expect(CHUMASH_VOCAB.length).toBe(12);
    expect(CHUMASH_VOCAB.every((w) => w.chumash === 'שמות')).toBe(true);
    expect(VOCAB_BANK.length).toBe(33);
    expect(READING_DETECTIVE_BANK.length).toBe(16);
    expect(SENTENCE_BANK.length).toBe(9);
  });

  it('ships all clean Nano Banana avatar portraits and Rashi hero art on disk', () => {
    const expectedImages = [
      'avatars/base-1.webp',
      'avatars/base-2.webp',
      'avatars/base-3.webp',
      'avatars/base-4.webp',
      'avatars/base-5.webp',
      'avatars/base-6.webp',
      'rashi/hero-dani.webp',
      'rashi/hero-yosef.webp',
      'rashi/hero-yehuda.webp',
      'rashi/hero-shmuel.webp',
      'rashi/hero-ariel.webp',
      'rashi/hero-eitan.webp',
    ];
    for (const rel of expectedImages) {
      const abs = path.resolve(process.cwd(), 'public/images', rel);
      expect(fs.existsSync(abs), `Missing image asset ${abs}`).toBe(true);
      expect(fs.statSync(abs).size).toBeGreaterThan(1000);
    }
  });

  it('analyzes Hebrew worksheet text into focus letters, explanations, and similar-pattern words', () => {
    const res = analyzeHebrewWorksheetText('שולחן כיסא ספר מחברת חלון', 'בדיקה');
    expect(res.detectedLetters.length).toBeGreaterThanOrEqual(3);
    expect(res.items.length).toBeGreaterThanOrEqual(4);
    for (const item of res.items) {
      expect(item.meaningHe.trim().length).toBeGreaterThan(0);
      expect(item.similarWords.length).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('Golden Core Passages, Level-Adapted Tasks, Retry Feedback, and Option A Shop', () => {
  it('provides 17 universal passages (covering all 6 levels & all 9 holidays) with valid French translations, sentence parity, and proof bounds', () => {
    expect(PASSAGES_BANK.length).toBe(17);

    for (const level of [1, 2, 3, 4, 5, 6] as StationNumber[]) {
      const count = PASSAGES_BANK.filter((p) => p.level === level).length;
      expect(count, `Level ${level} passage count`).toBeGreaterThanOrEqual(2);
    }

    const allHolidays: HolidayKey[] = [
      'rosh_hashanah',
      'yom_kippur',
      'sukkot',
      'chanukah',
      'tu_bishvat',
      'purim',
      'pesach',
      'yom_haatzmaut',
      'shavuot',
    ];
    for (const hk of allHolidays) {
      const meta = getHolidayMeta(hk);
      expect(
        PASSAGES_BANK.some((p) => p.id === meta.passageId),
        `Missing active holiday passage ${meta.passageId} for ${hk}`
      ).toBe(true);
    }

    for (const p of PASSAGES_BANK) {
      expect(p.translationFr && p.translationFr.trim().length > 10, `Missing translationFr on ${p.id}`).toBe(true);
      expect(p.speechText.trim().length).toBeGreaterThan(10);
      expect(p.paragraphsNikud.length).toBe(p.paragraphsPlain.length);

      for (let i = 0; i < p.paragraphsNikud.length; i++) {
        const nikudSents = splitSentences(p.paragraphsNikud[i]);
        const plainSents = splitSentences(p.paragraphsPlain[i]);
        expect(nikudSents.length, `Sentence count parity failed on ${p.id} para ${i}`).toBe(plainSents.length);
      }

      for (const q of p.questions) {
        expect(q.promptFr && q.promptFr.trim().length > 4, `Missing promptFr on ${p.id}:${q.id}`).toBe(true);
        if (q.type === 'proof') {
          expect(q.proofParagraphIndex).toBeGreaterThanOrEqual(0);
          expect(q.proofParagraphIndex!).toBeLessThan(p.paragraphsNikud.length);
          const sents = splitSentences(p.paragraphsNikud[q.proofParagraphIndex!]);
          expect(q.proofSentenceIndex, `Invalid proofSentenceIndex on ${p.id}:${q.id}`).toBeGreaterThanOrEqual(0);
          expect(q.proofSentenceIndex!, `Out-of-bounds proofSentenceIndex on ${p.id}:${q.id}`).toBeLessThan(sents.length);
        } else {
          expect(q.optionsNikud?.length).toBeGreaterThanOrEqual(2);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex!).toBeLessThan(q.optionsNikud!.length);
        }
      }
    }
  });

  it('safely sanitizes archived episode, passage, clue, campaign, and assignment IDs from legacy localStorage', () => {
    const legacyStu = makeTestStudent({
      completedPassages: ['pas-life-1', 'pas-winter-1', 'pas-y-l6-devarim-shoftim'],
      storyProgress: {
        ownedHeroIds: ['rashi-dani'],
        completedEpisodeIds: ['ep-gen-01', 'ep-hoo-01', 'ep-side-dani-1', 'ep-gen-14'],
        collectedClues: ['🗝️ מפתח הפליז של ספריית רש״י', '❄️ פתית שלג מההר הגבוה'],
        activeCampaignId: 'saga-hoopoe',
      },
      savedCheckpoint: {
        view: 'comprehension',
        detail: { passageId: 'pas-winter-4' },
        savedAt: '2026-12-01T00:00:00.000Z',
        labelHe: 'סיפור מאורכב',
      },
    });
    const hydrated = hydrateDatabase({
      storyConfig: {
        activeCampaigns: ['saga-hoopoe'],
        pacingMode: 'multi_month',
        seasonNumber: 2,
      },
      students: [legacyStu],
      assignments: [
        {
          id: 'asg-old',
          classId: 'class-d1',
          teacherId: 'teacher-1',
          title: 'משימה ישנה',
          description: '',
          createdAt: '2026-12-01',
          targetType: 'class',
          isQuiz: false,
          kind: 'builtin_pack',
          builtInPackId: 'pas-winter-3',
          results: {},
        },
      ],
    });

    expect(hydrated.storyConfig.activeCampaigns).toEqual(['saga-genizah']);
    expect(hydrated.students[0].completedPassages).toEqual(['pas-life-1']);
    expect(hydrated.students[0].storyProgress.completedEpisodeIds).toEqual(['ep-gen-01']);
    expect(hydrated.students[0].storyProgress.collectedClues).toEqual(['🗝️ מפתח הפליז של ספריית רש״י']);
    expect(hydrated.students[0].storyProgress.activeCampaignId).toBe('saga-genizah');
    expect(hydrated.students[0].savedCheckpoint).toBeUndefined();
    expect(PASSAGES_BANK.some((p) => p.id === hydrated.assignments[0].builtInPackId)).toBe(true);
  });

  it('builds level-adapted tasks cleanly for stations 1, 3, and 6', () => {
    const sample = PASSAGES_BANK[0];
    const t1 = buildLevelAdaptedTasks(sample, 1);
    const t3 = buildLevelAdaptedTasks(sample, 3);
    const t6 = buildLevelAdaptedTasks(sample, 6);

    expect(t1.length).toBe(3);
    expect(t1.some((q) => q.type === 'vocab_context')).toBe(true);
    expect(t3.length).toBe(4);
    expect(t3.some((q) => q.type === 'vocab_context')).toBe(true);
    expect(t6.length).toBe(4);
    expect(t6[0].type === 'proof' || t6[0].type === 'inference').toBe(true);
  });

  it('formats warm retry & success messages properly for male and female', () => {
    const mRetry = getEncouragingRetryMessage(1, 'male', 'choice');
    const fRetry = getEncouragingRetryMessage(1, 'female', 'choice');
    expect(mRetry).not.toBe(fRetry);
    expect(getEncouragingRetryMessage(2, 'male', 'highlight').length).toBeGreaterThan(10);
    expect(getEncouragingRetryMessage(1, 'female', 'sentence').length).toBeGreaterThan(10);
    expect(stripNikud(getSuccessMessage('male', true))).toContain('צדקת');
    expect(stripNikud(getSuccessMessage('female', true))).toContain('צדקת');
  });

  it('implements clean Option A shop items with 18 Study Room treasures (3 shelves × 6), 5 frames, 5 companions, and zero sticker slots', () => {
    const stickerSlots = SHOP_ITEMS.filter(
      (i) => i.slot === 'hat' || i.slot === 'sunglasses' || i.slot === 'scarf'
    );
    expect(stickerSlots.length).toBe(0);
    expect(SHOP_ITEMS.filter((i) => i.slot === 'baseAvatar').length).toBe(6);
    expect(SHOP_ITEMS.filter((i) => i.slot === 'room').length).toBe(5);
    expect(SHOP_ITEMS.filter((i) => i.slot === 'companion').length).toBe(5);
    const studyItems = SHOP_ITEMS.filter((i) => i.slot === 'studyRoom');
    expect(studyItems.length).toBe(18);
    expect(studyItems.filter((i) => i.shelfTier === 1).length).toBe(6);
    expect(studyItems.filter((i) => i.shelfTier === 2).length).toBe(6);
    expect(studyItems.filter((i) => i.shelfTier === 3).length).toBe(6);
    for (const sItem of studyItems) {
      expect(sItem.learningFactHe && sItem.learningFactHe.length > 10).toBe(true);
      expect(sItem.previewImg).toMatch(/^\/images\/shelf\/.+\.webp$/);
    }
    expect(SHOP_ITEMS.filter((i) => i.slot === 'powerup').length).toBe(2);
  });

  it('keeps public seed database free of real personal teacher names', () => {
    const seed = loadDatabase();
    for (const t of seed.teachers) {
      expect(t.name).not.toContain('שקד');
    }
    for (const s of seed.students) {
      expect(s.name).not.toContain('שקד');
    }
  });
});

describe('Golden Core Economy Calibration, Repeat Diminishing Returns, and Station Gate Challenge', () => {
  it('balances 1-pass Golden Core income within 105%–125% of Episode 12 points (1,440) and full shop cost', () => {
    const passageReward = calculateFairEffortCoins({
      baseCompleted: true,
      accuracyPercent: 85,
      activityKind: 'passage',
    }).coins;
    const gameRoundReward = calculateFairEffortCoins({
      baseCompleted: true,
      accuracyPercent: 85,
    }).coins;

    const totalPassagesIncome = PASSAGES_BANK.length * passageReward; // 17 * 40 = 680
    const totalComicsIncome = RASHI_EPISODES.reduce((sum, ep) => sum + ep.rewardCoins, 0); // 12 * 30 = 360
    const vocabRounds = Math.ceil((CHUMASH_VOCAB.length + VOCAB_BANK.length) / 6); // ceil(45/6) = 8
    const detectiveRounds = Math.ceil(READING_DETECTIVE_BANK.length / 6); // ceil(16/6) = 3
    const sentenceRounds = Math.ceil(SENTENCE_BANK.length / 5); // ceil(9/5) = 2
    const gateCount = 5; // Stations 1->2, 2->3, 3->4, 4->5, 5->6

    const totalGoldenCoreEarned =
      totalPassagesIncome +
      totalComicsIncome +
      vocabRounds * gameRoundReward +
      detectiveRounds * gameRoundReward +
      sentenceRounds * gameRoundReward +
      gateCount * GATE_CHALLENGE_PASS_COINS;

    const ep12RequiredPoints = RASHI_EPISODES[RASHI_EPISODES.length - 1].requiredTotalEffortPoints;
    expect(ep12RequiredPoints).toBe(1440);

    const permanentShopCost = SHOP_ITEMS.filter((i) => i.slot !== 'powerup').reduce(
      (sum, item) => sum + item.cost,
      0
    );
    const allShopCost = SHOP_ITEMS.reduce((sum, item) => sum + item.cost, 0);

    const pointsRatio = totalGoldenCoreEarned / ep12RequiredPoints;
    const permanentShopRatio = totalGoldenCoreEarned / permanentShopCost;
    const allShopRatio = totalGoldenCoreEarned / allShopCost;

    expect(pointsRatio).toBeGreaterThanOrEqual(1.05);
    expect(pointsRatio).toBeLessThanOrEqual(1.25);
    expect(permanentShopRatio).toBeGreaterThanOrEqual(1.05);
    expect(permanentShopRatio).toBeLessThanOrEqual(1.25);
    expect(allShopRatio).toBeGreaterThanOrEqual(1.05);
    expect(allShopRatio).toBeLessThanOrEqual(1.25);

    // 3 stories alone should never buy more than 20% of the shop
    expect(3 * passageReward).toBeLessThan(permanentShopCost * 0.2);
  });

  it('awards 100% for new content and 25% diminishing returns for repeat content across passages, games, and comics', () => {
    const newPassage = calculateFairEffortCoins({
      baseCompleted: true,
      accuracyPercent: 85,
      activityKind: 'passage',
      isRepeat: false,
    });
    const repeatPassage = calculateFairEffortCoins({
      baseCompleted: true,
      accuracyPercent: 85,
      activityKind: 'passage',
      isRepeat: true,
    });
    expect(newPassage.coins).toBe(40);
    expect(repeatPassage.coins).toBe(10);
    expect(repeatPassage.isRepeat).toBe(true);

    const newGame = calculateFairEffortCoins({
      baseCompleted: true,
      accuracyPercent: 85,
      isRepeat: false,
    });
    const repeatGame = calculateFairEffortCoins({
      baseCompleted: true,
      accuracyPercent: 85,
      isRepeat: true,
    });
    expect(newGame.coins).toBe(28);
    expect(repeatGame.coins).toBe(7);
    expect(applyRepeatMultiplier(8, true)).toBe(3); // respects positive minimum floor

    // Integration through dataStore: first completion vs repeat completion
    const baseDb = loadDatabase();
    const stu = makeTestStudent({
      id: 'stu-econ-test',
      lastPracticeDate: new Date().toISOString().slice(0, 10),
      completedPassages: [],
      completedQuests: [],
      storyProgress: {
        ownedHeroIds: ['rashi-dani'],
        completedEpisodeIds: [],
        collectedClues: [],
        activeCampaignId: 'saga-genizah',
      },
    });
    const dbWithStu = { ...baseDb, students: [stu] };

    const firstStory = recordPracticeResult(dbWithStu, stu.id, {
      axis: 'comprehension',
      accuracyPercent: 90,
      itemLevel: 1,
      completedPassageId: PASSAGES_BANK[0].id,
    });
    expect(firstStory.isRepeat).toBe(false);
    expect(firstStory.coinsEarned).toBe(40);

    const secondStorySame = recordPracticeResult(firstStory.db, stu.id, {
      axis: 'comprehension',
      accuracyPercent: 90,
      itemLevel: 1,
      completedPassageId: PASSAGES_BANK[0].id,
    });
    expect(secondStorySame.isRepeat).toBe(true);
    expect(secondStorySame.coinsEarned).toBe(10);

    const firstEp = completeStoryEpisode(secondStorySame.db, stu.id, {
      episodeId: RASHI_EPISODES[0].id,
      clueTitleHe: RASHI_EPISODES[0].clueTitleHe,
      rewardCoins: RASHI_EPISODES[0].rewardCoins,
    });
    expect(firstEp.isRepeat).toBe(false);
    expect(firstEp.coinsEarned).toBe(30);

    const repeatEp = completeStoryEpisode(firstEp.db, stu.id, {
      episodeId: RASHI_EPISODES[0].id,
      clueTitleHe: RASHI_EPISODES[0].clueTitleHe,
      rewardCoins: RASHI_EPISODES[0].rewardCoins,
    });
    expect(repeatEp.isRepeat).toBe(true);
    expect(repeatEp.coinsEarned).toBe(8);
  });

  it('unlocks Station Gate Challenge after 2 new missions, advances station on 4/5+, and never demotes below 4/5', () => {
    const level1Passages = PASSAGES_BANK.filter((p) => p.level === 1);
    const stuStart = makeTestStudent({
      id: 'stu-gate-test',
      currentStation: 1,
      mastery: { decoding: 1.2, vocabulary: 1.2, comprehension: 1.2, expression: 1.2 },
      completedPassages: [level1Passages[0].id],
      completedQuests: [],
    });
    expect(countCompletedMissionsAtStation(stuStart, PASSAGES_BANK)).toBe(1);
    expect(isReadyForGateChallenge(stuStart, 1)).toBe(false);

    const stuReady = {
      ...stuStart,
      completedQuests: ['mission:st1:detective'],
    };
    const missionsCount = countCompletedMissionsAtStation(stuReady, PASSAGES_BANK);
    expect(missionsCount).toBe(2);
    expect(isReadyForGateChallenge(stuReady, missionsCount)).toBe(true);

    // Every station 1..5 builds 5 dynamic questions across all 4 categories with valid French support
    for (const st of [1, 2, 3, 4, 5] as StationNumber[]) {
      const qs = buildStationGateQuestions(st);
      expect(qs.length).toBe(5);
      expect(qs.filter((q) => q.kind === 'vocab').length).toBe(2);
      expect(qs.filter((q) => q.kind === 'detective').length).toBe(1);
      expect(qs.filter((q) => q.kind === 'sentence').length).toBe(1);
      expect(qs.filter((q) => q.kind === 'comprehension').length).toBe(1);
      for (const q of qs) {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.frKey.length).toBeGreaterThan(0);
        expect(q.writtenFr.length).toBeGreaterThan(0);
      }
    }

    // Fewer than 4/5: never demotes, grants participation coins, keeps gate uncleared
    const failEval = evaluateGateChallengeResult({
      currentStation: 2,
      correctCount: 3,
      alreadyCleared: false,
    });
    expect(failEval.passed).toBe(false);
    expect(failEval.nextStation).toBe(2);
    expect(failEval.coinsEarned).toBe(GATE_CHALLENGE_PARTICIPATION_COINS);

    const baseDb = loadDatabase();
    const dbGate = {
      ...baseDb,
      students: [makeTestStudent({ id: 'stu-gate-2', currentStation: 2, effortCoins: 100, totalEffortPoints: 100 })],
    };
    const afterFail = recordGateChallengeOutcome(dbGate, 'stu-gate-2', 3);
    expect(afterFail.passed).toBe(false);
    expect(afterFail.nextStation).toBe(2);
    expect(afterFail.db.students[0].currentStation).toBe(2);
    expect(afterFail.db.students[0].gateClearedStations).toEqual([]);
    expect(afterFail.db.students[0].effortCoins).toBe(100 + GATE_CHALLENGE_PARTICIPATION_COINS);

    // 4/5 passes: advances to station 3 and awards one-time bonus
    const afterPass = recordGateChallengeOutcome(afterFail.db, 'stu-gate-2', 4);
    expect(afterPass.passed).toBe(true);
    expect(afterPass.nextStation).toBe(3);
    expect(afterPass.coinsEarned).toBe(GATE_CHALLENGE_PASS_COINS);
    expect(afterPass.db.students[0].currentStation).toBe(3);
    expect(afterPass.db.students[0].gateClearedStations).toContain(2);
    expect(afterPass.db.students[0].effortCoins).toBe(
      100 + GATE_CHALLENGE_PARTICIPATION_COINS + GATE_CHALLENGE_PASS_COINS
    );
  });
});
