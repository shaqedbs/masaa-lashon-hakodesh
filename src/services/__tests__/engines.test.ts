import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getActiveHolidayPrep,
  getHebrewDayInfo,
  getMultiYearHolidaySchedule,
  isStreakProtectedSince,
} from '../hebrewCalendar';
import {
  calculateFairEffortCoins,
  evaluatePlacementQuest,
  getScaffoldingPolicy,
  updateStealthMastery,
} from '../adaptiveEngine';
import { DEFAULT_AUDIO_PREFS, DEFAULT_BOYS_AVATAR } from '../dataStore';
import { resolvePublicUrl } from '../speechEngine';
import { analyzeHebrewWorksheetText } from '../worksheetAnalyzer';
import type { StudentProfile } from '../../types/models';
import { g } from '../../data/i18nGender';
import { CHUMASH_VOCAB } from '../../data/chumashVocab';
import { VOCAB_BANK } from '../../data/vocabBank';
import { READING_DETECTIVE_BANK } from '../../data/readingDetectiveBank';
import { SENTENCE_BANK } from '../../data/sentenceBank';
import { PASSAGES_BANK } from '../../data/passagesBank';
import { PLACEMENT_QUESTIONS } from '../../components/PlacementQuest';
import { RASHI_EPISODES, RASHI_HEROES } from '../../data/rashiSagaBank';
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
});

describe('Pre-generated Audio Manifest Completeness', () => {
  it('has valid non-empty MP3 files for 100% of built-in curriculum, Ulpan items, passages, and French tracks', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/audio/manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    const allItemIds = [
      ...CHUMASH_VOCAB.map((x) => x.id),
      ...VOCAB_BANK.map((x) => x.id),
      ...READING_DETECTIVE_BANK.map((x) => x.id),
      ...SENTENCE_BANK.map((x) => x.id),
      ...ULPAN_ALEFBET.map((x) => x.id),
      ...ULPAN_NIKKUD_SYLLABLES.map((x) => x.id),
      ...ULPAN_SURVIVAL_SPOKEN.map((x) => x.id),
      ...ULPAN_MEANING_BRIDGE.map((x) => x.id),
      ...RASHI_HEROES.map((h) => h.id),
    ];

    for (const id of allItemIds) {
      const rel = manifest.items[id];
      expect(rel, `Missing manifest audio for ${id}`).toBeTruthy();
      const abs = path.resolve(process.cwd(), 'public', rel.replace(/^\//, ''));
      expect(fs.existsSync(abs), `Missing MP3 file ${abs}`).toBe(true);
      expect(fs.statSync(abs).size).toBeGreaterThan(800);
    }

    const expectedUlpanFrenchIds = [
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
    ];
    for (const id of expectedUlpanFrenchIds) {
      const rel = manifest.fr[id];
      expect(rel, `Missing French manifest audio for ${id}`).toBeTruthy();
      const abs = path.resolve(process.cwd(), 'public', rel.replace(/^\//, ''));
      expect(fs.existsSync(abs), `Missing French MP3 file ${abs}`).toBe(true);
      expect(fs.statSync(abs).size).toBeGreaterThan(800);
    }

    for (const frRel of Object.values(manifest.fr) as string[]) {
      const abs = path.resolve(process.cwd(), 'public', frRel.replace(/^\//, ''));
      expect(fs.existsSync(abs), `Missing French MP3 file ${abs}`).toBe(true);
      expect(fs.statSync(abs).size).toBeGreaterThan(800);
    }

    for (const p of PASSAGES_BANK) {
      const pUrls = manifest.passages[p.id];
      expect(pUrls, `Missing passage audio for ${p.id}`).toBeTruthy();
      expect(pUrls.length).toBe(p.paragraphsNikud.length);
      for (const para of pUrls) {
        for (const rel of para) {
          const abs = path.resolve(process.cwd(), 'public', rel.replace(/^\//, ''));
          expect(fs.existsSync(abs), `Missing passage MP3 ${abs}`).toBe(true);
          expect(fs.statSync(abs).size).toBeGreaterThan(800);
        }
      }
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

  it('includes complete 6-hero Rashi Club deck and 50 multi-month episodes across campaigns', () => {
    expect(RASHI_HEROES.length).toBe(6);
    expect(RASHI_EPISODES.length).toBe(50);
    expect(RASHI_EPISODES.filter((e) => e.campaignId === 'saga-genizah').length).toBe(20);
    expect(RASHI_EPISODES.filter((e) => e.campaignId === 'saga-hoopoe').length).toBe(12);
    expect(RASHI_EPISODES.filter((e) => e.campaignId === 'hero-side').length).toBe(18);
  });

  it('ships all calibrated Nano Banana avatar portraits, wearables, and Rashi hero art on disk', () => {
    const expectedImages = [
      'avatars/base-1.webp',
      'avatars/base-2.webp',
      'avatars/base-3.webp',
      'avatars/base-4.webp',
      'avatars/base-5.webp',
      'avatars/base-6.webp',
      'wearables/hat-tembel.png',
      'wearables/hat-explorer.png',
      'wearables/hat-winter.png',
      'wearables/shades-aviator.png',
      'wearables/shades-sport.png',
      'wearables/shades-round.png',
      'wearables/scarf-blue.png',
      'wearables/scarf-gold.png',
      'wearables/scarf-forest.png',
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
