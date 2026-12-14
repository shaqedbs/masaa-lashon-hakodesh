import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Volume2, Square, Sparkles, ArrowLeft } from 'lucide-react';
import type { FrenchLiteracy, MasteryAxes, StationNumber, StudentProfile, UlpanStage } from '../types/models';
import { evaluatePlacementQuest } from '../services/adaptiveEngine';
import {
  getSpeechPlaybackState,
  playFrenchAudio,
  stopSpeech,
  subscribeSpeechPlayback,
} from '../services/speechEngine';
import { STATION_META } from '../data/i18nGender';
import { HoopoeMascot } from './HoopoeMascot';

interface PlacementQuestProps {
  student: StudentProfile;
  onComplete: (result: {
    mastery: MasteryAxes;
    station: StationNumber;
    frenchLiteracy: FrenchLiteracy;
    ulpanStage: UlpanStage;
    inUlpan: boolean;
  }) => void;
}

export interface PlacementQuestion {
  id: string;
  axis: keyof MasteryAxes;
  level: number;
  frQuestionKey: string;
  promptNikud: string;
  questionFr: string;
  options: string[];
  correctIdx: number;
}

/**
 * שאלון הגילוי: ללא שום הכוונה בשמע בעברית שעלולה לחשוף את התשובה!
 * התלמיד קורא בעברית ויכול לשמוע אך ורק את הנחיית השאלה בצרפתית.
 */
export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'pq-1',
    axis: 'decoding',
    level: 1,
    frQuestionKey: 'pq_q1_fr',
    promptNikud: 'קְרָא וּבְחַר אֵיזוֹ מִלָּה הִיא הַמַּשְׁקֶה הַלָּבָן שֶׁשּׁוֹתִים בַּבֹּקֶר 🥛:',
    questionFr: 'Choisis le mot hébreu écrit qui désigne la boisson blanche du matin.',
    options: ['כֶּלֶב', 'חָלָב', 'חֵלֶב', 'כָּלָב'],
    correctIdx: 1,
  },
  {
    id: 'pq-2',
    axis: 'decoding',
    level: 3,
    frQuestionKey: 'pq_q2_fr',
    promptNikud: 'קְרָא וּבְחַר: אֵיזוֹ מִלָּה פֵּרוּשָׁהּ "מִתּוֹךְ הַכִּתָּה"?',
    questionFr: 'Lequel de ces mots écrits en hébreu signifie « de l’intérieur de la classe » ?',
    options: ['בַּכִּתָּה', 'לַכִּתָּה', 'מֵהַכִּתָּה', 'כַּכִּתָּה'],
    correctIdx: 2,
  },
  {
    id: 'pq-3',
    axis: 'vocabulary',
    level: 1,
    frQuestionKey: 'pq_q3_fr',
    promptNikud: 'בַּמֶּה כּוֹתְבִים הַתַּלְמִידִים בַּכִּתָּה? 📓',
    questionFr: 'Dans quoi écrivent les élèves en classe ? Lis et choisis le bon mot.',
    options: ['מַחְבֶּרֶת', 'מִטְרִיָּה', 'סֻכָּה', 'תֵּבָה'],
    correctIdx: 0,
  },
  {
    id: 'pq-4',
    axis: 'vocabulary',
    level: 3,
    frQuestionKey: 'pq_q4_fr',
    promptNikud: 'בְּחַר אֶת הַמִּשְׁפָּט הַנָּכוֹן לַמִּלָּה "כּוֹס" 🥤:',
    questionFr: 'Choisis la phrase écrite avec le bon accord pour le mot verre en hébreu.',
    options: ['הַכּוֹס הַגָּדוֹל מָלֵא', 'הַכּוֹס גְּדוֹלִים', 'הַכּוֹס הַגְּדוֹלָה מְלֵאָה'],
    correctIdx: 2,
  },
  {
    id: 'pq-5',
    axis: 'comprehension',
    level: 2,
    frQuestionKey: 'pq_q5_fr',
    promptNikud: 'קְרָא: "בַּחֹרֶף יוֹרֵד גֶּשֶׁם, וּבְנֵי יִשְׂרָאֵל מוֹדִים לַה׳ שֶׁמַּשְׁקֶה אֶת הַשָּׂדוֹת." מַדּוּעַ מוֹדִים עַל הַגֶּשֶׁם?',
    questionFr: 'Lis le court texte hébreu et indique pourquoi on remercie pour la pluie.',
    options: ['כִּי אֵין שֶׁמֶשׁ', 'כִּי הוּא מַשְׁקֶה אֶת הַשָּׂדוֹת', 'כִּי הַגֶּשֶׁם חַם'],
    correctIdx: 1,
  },
  {
    id: 'pq-6',
    axis: 'comprehension',
    level: 4,
    frQuestionKey: 'pq_q6_fr',
    promptNikud: 'קרא: "החסידות מנצלות זרמי אוויר חם כדי לדאות לגובה בלי להתעייף." מה היתרון של הדאייה?',
    questionFr: 'Lis la phrase sur les cigognes et choisis l’avantage du vol plané.',
    options: ['הן חוסכות כוח ומתקדמות בלי להתעייף', 'הן ישנות באוויר', 'הן מחפשות שלג'],
    correctIdx: 0,
  },
  {
    id: 'pq-7',
    axis: 'expression',
    level: 2,
    frQuestionKey: 'pq_q7_fr',
    promptNikud: 'אֵיזֶה מִשְׁפָּט כָּתוּב בְּעִבְרִית נְכוֹנָה?',
    questionFr: 'Laquelle de ces phrases écrites en hébreu est correctement formulée ?',
    options: ['אֲנִי פּוֹתֵחַ לַחֻמָּשׁ', 'אֲנִי יֵשׁ לִי חֻמָּשׁ', 'אֲנִי פּוֹתֵחַ אֶת הַחֻמָּשׁ'],
    correctIdx: 2,
  },
  {
    id: 'pq-8',
    axis: 'expression',
    level: 4,
    frQuestionKey: 'pq_q8_fr',
    promptNikud: 'איך ישראלי אומר בבוקר שהוא נוסע באוטובוס?',
    questionFr: 'Comment dit-on naturellement en hébreu qu’on prend le bus le matin ?',
    options: ['אני פותח את האוטובוס לבית הספר', 'אני עולה על האוטובוס לבית הספר', 'אני לוקח את האוטובוס לבית הספר'],
    correctIdx: 1,
  },
];

export const PlacementQuest: React.FC<PlacementQuestProps> = ({ student, onComplete }) => {
  const [phase, setPhase] = useState<'french_check' | 'hebrew_basic' | 'adaptive_quiz' | 'summary'>('french_check');
  const [frenchLiteracy, setFrenchLiteracy] = useState<FrenchLiteracy>('spoken_only');
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<{ axis: keyof MasteryAxes; level: number; correct: boolean }[]>([]);
  const [finishedResult, setFinishedResult] = useState<ReturnType<typeof evaluatePlacementQuest> | null>(null);

  const speechPlayback = useSyncExternalStore(
    subscribeSpeechPlayback,
    getSpeechPlaybackState,
    getSpeechPlaybackState
  );

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [phase, step]);

  const isFrKeyPlaying = (key: string) =>
    speechPlayback.isPlaying && speechPlayback.lang === 'fr' && speechPlayback.activeKey === key;

  const toggleFrenchKey = (key: string, fallbackText?: string) => {
    if (isFrKeyPlaying(key)) {
      stopSpeech();
    } else {
      void playFrenchAudio(key, student.audioPrefs, fallbackText);
    }
  };

  // Phase 0: Check whether student READS French or only understands SPOKEN French
  if (phase === 'french_check') {
    const playingIntro = isFrKeyPlaying('pq_intro_fr');
    return (
      <div style={{ maxWidth: 700, marginInline: 'auto', padding: '1.5rem 1rem' }}>
        <div className="game-card" style={{ marginBottom: '1rem' }}>
          <HoopoeMascot
            mood="idle"
            size={74}
            message={`שָׁלוֹם ${student.name}! לִפְנֵי שֶׁנַּתְחִיל, בְּדִיקָה קְטַנָּה: אֵיךְ נוֹחַ לְךָ יוֹתֵר לְקַבֵּל עֶזְרָה בְּצָרְפָתִית?`}
          />
        </div>

        <div className="game-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
            <h2 style={{ fontSize: '1.2rem', color: 'var(--teal-dark)' }}>
              הַאִם אַתָּה יוֹדֵעַ לִקְרֹא אֶת הַמִּשְׁפָּט הַבָּא בְּצָרְפָתִית?
            </h2>
            <button
              type="button"
              className="btn-soft"
              style={{
                background: playingIntro ? '#FEE2E2' : undefined,
                borderColor: playingIntro ? '#F87171' : undefined,
                color: playingIntro ? '#991B1B' : undefined,
              }}
              onClick={() => toggleFrenchKey('pq_intro_fr')}
            >
              {playingIntro ? <Square size={14} /> : <Volume2 size={16} />}
              {playingIntro ? 'מנגן — לחץ לעצירה ⏹' : '🇫🇷 שמע שאלה בצרפתית 🔊'}
            </button>
          </div>

          <div dir="ltr" style={{ background: '#F0F9FF', border: '2px solid #BAE6FD', borderRadius: 16, padding: '1rem', textAlign: 'center', fontSize: '1.45rem', fontWeight: 800, color: '#0369A1', marginBottom: '1rem' }}>
            « Le soleil brille »
          </div>

          <div className="options-grid" style={{ marginBottom: '1rem' }}>
            <button
              type="button"
              className="btn-soft"
              style={{ padding: '0.85rem', fontSize: '1.1rem' }}
              onClick={() => {
                setFrenchLiteracy('reads_french');
                setPhase('hebrew_basic');
              }}
            >
              ☀️ קָרָאתִי: השמש זורחת!
            </button>
            <button
              type="button"
              className="btn-soft"
              style={{ padding: '0.85rem', fontSize: '1.1rem' }}
              onClick={() => {
                setFrenchLiteracy('spoken_only');
                setPhase('hebrew_basic');
              }}
            >
              🌧️ יורד גשם / לא בטוח
            </button>
          </div>

          <button
            type="button"
            className="btn-gold"
            style={{ width: '100%' }}
            onClick={() => {
              setFrenchLiteracy('spoken_only');
              setPhase('hebrew_basic');
            }}
          >
            🗣️ אֲנִי מֵבִין צָרְפָתִית בִּשְׁמִיעָה, עוֹד לֹא לָמַדְתִּי לִקְרֹא בְּצָרְפָתִית
          </button>
        </div>
      </div>
    );
  }

  // Phase 1: Check basic Hebrew reading WITHOUT reading the answer aloud!
  if (phase === 'hebrew_basic') {
    const basicQuestionFr = 'Lis les trois mots écrits en hébreu et choisis celui qui correspond à l’image de la maison.';
    const playingBasic = isFrKeyPlaying('pq_basic_fr');
    return (
      <div style={{ maxWidth: 700, marginInline: 'auto', padding: '1.5rem 1rem' }}>
        <div className="game-card" style={{ marginBottom: '1rem' }}>
          <HoopoeMascot
            mood="encouraging"
            size={74}
            message="מְצֻיָּן! עַכְשָׁו נִבְדֹּק קְרִיאָה עַצְמָאִית (הַמַּחְשֵׁב לֹא יַקְרִיא אֶת הַתְּשׁוּבָה):"
          />
        </div>

        <div className="game-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.9rem' }}>
            <h2 className="nikud-text" style={{ fontSize: '1.3rem', color: 'var(--teal-dark)' }}>
              קְרָא וּבְחַר אֶת הַמִּלָּה הַמַּתְאִימָה לַתְּמוּנָה 🏠:
            </h2>
            <button
              type="button"
              className="btn-soft"
              style={{
                background: playingBasic ? '#FEE2E2' : undefined,
                borderColor: playingBasic ? '#F87171' : undefined,
                color: playingBasic ? '#991B1B' : undefined,
              }}
              onClick={() => toggleFrenchKey('pq_basic_fr', basicQuestionFr)}
            >
              {playingBasic ? <Square size={14} /> : <Volume2 size={16} />}
              {playingBasic ? 'מנגן — לחץ לעצירה ⏹' : '🇫🇷 שמע הסבר לשאלה בצרפתית 🔊'}
            </button>
          </div>

          {frenchLiteracy === 'reads_french' && (
            <p dir="ltr" style={{ margin: '0 0 0.85rem', fontSize: '0.92rem', color: '#0369A1', fontWeight: 600 }}>
              🇫🇷 {basicQuestionFr}
            </p>
          )}

          <div className="options-grid" style={{ marginBottom: '1rem' }}>
            {[
              { word: 'מַיִם', ok: false },
              { word: 'בַּיִת', ok: true },
              { word: 'סֵפֶר', ok: false },
            ].map((opt) => (
              <button
                key={opt.word}
                type="button"
                className="btn-soft nikud-word-big"
                onClick={() => {
                  if (opt.ok) {
                    setPhase('adaptive_quiz');
                  } else {
                    const res = evaluatePlacementQuest({
                      answers: [],
                      frenchLiteracy,
                      canReadHebrewBasic: false,
                    });
                    setFinishedResult(res);
                    setPhase('summary');
                  }
                }}
              >
                {opt.word}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%' }}
            onClick={() => {
              const res = evaluatePlacementQuest({
                answers: [],
                frenchLiteracy,
                canReadHebrewBasic: false,
              });
              setFinishedResult(res);
              setPhase('summary');
            }}
          >
            🌱 אֲנִי עוֹד לוֹמֵד אֶת הָאוֹתִיּוֹת וְהַקְּרִיאָה הָרִאשׁוֹנָה (מַתְחִיל מֵהָאָלֶף-בֵּית)
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'summary' && finishedResult) {
    const stationInfo = STATION_META.find((s) => s.station === finishedResult.station)!;
    return (
      <div style={{ maxWidth: 680, marginInline: 'auto', padding: '2rem 1rem' }}>
        <div className="game-card anim-pop" style={{ textAlign: 'center', padding: '2rem 1.5rem' }}>
          <HoopoeMascot
            mood="happy"
            size={108}
            message={
              finishedResult.ulpanStage === 'pre_reader'
                ? `כָּל הַכָּבוֹד ${student.name}! נַתְחִיל יַחַד מֵהָאָלֶף-בֵּית וְהַשְּׁמִיעָה בְּפִנַּת הָאוּלְפָּן, צַעַד אַחַר צַעַד!`
                : finishedResult.ulpanStage === 'technical_reader'
                  ? `יוֹפִי ${student.name}! אַתָּה כְּבָר מְפַעְנֵחַ קְרִיאָה — וְיַחַד נְחַבֵּר כָּל מִלָּה לַמַּשְׁמָעוּת שֶׁלָּהּ!`
                  : `כָּל הַכָּבוֹד ${student.name}! נַתְחִיל מִתַּחֲנָה ${finishedResult.station}: ${stationInfo.name}!`
            }
          />
          <div style={{ margin: '1rem 0', background: 'var(--teal-soft)', padding: '0.9rem', borderRadius: 16 }}>
            <div style={{ fontWeight: 800, color: 'var(--teal-dark)' }}>
              {finishedResult.frenchLiteracy === 'reads_french'
                ? '🇫🇷 תמיכה בצרפתית: כתובה + שמע קולי'
                : '🔊 תמיכה בצרפתית: שמע קולי בלבד (מותאם אליך!)'}
            </div>
            <div style={{ color: 'var(--teal-ink)', marginTop: '0.25rem' }}>
              {finishedResult.ulpanStage === 'pre_reader'
                ? 'מסלול אולפן צעד ראשון — אותיות ודיבור יומיומי'
                : finishedResult.ulpanStage === 'technical_reader'
                  ? 'מסלול אולפן — קישור קריאה להבנה'
                  : `${stationInfo.name} — ${stationInfo.subtitle}`}
            </div>
          </div>
          <button type="button" className="btn-gold" onClick={() => onComplete(finishedResult)} style={{ fontSize: '1.1rem' }}>
            <Sparkles size={19} aria-hidden="true" />
            יַאלְלָה! אֶל מַפַּת הַמַּסָּע
          </button>
        </div>
      </div>
    );
  }

  const q = PLACEMENT_QUESTIONS[step];

  const handlePick = (idx: number) => {
    const nextAnswers = [...answers, { axis: q.axis, level: q.level, correct: idx === q.correctIdx }];
    setAnswers(nextAnswers);
    if (step + 1 < PLACEMENT_QUESTIONS.length) {
      setStep(step + 1);
    } else {
      const res = evaluatePlacementQuest({
        answers: nextAnswers,
        frenchLiteracy,
        canReadHebrewBasic: true,
      });
      setFinishedResult(res);
      setPhase('summary');
    }
  };

  const pct = Math.round((step / PLACEMENT_QUESTIONS.length) * 100);

  return (
    <div style={{ maxWidth: 720, marginInline: 'auto', padding: '1.5rem 1rem' }}>
      <div className="game-card" style={{ marginBottom: '1rem' }}>
        <HoopoeMascot
          mood="encouraging"
          size={72}
          message={`מְשִׂימַת הַגִּלּוּי שֶׁל ${student.name} — זֶה לֹא מִבְחָן! (${step + 1} מִתּוֹךְ ${PLACEMENT_QUESTIONS.length})`}
        />
        <div style={{ height: 10, background: '#E2E8F0', borderRadius: 999, marginTop: '0.9rem', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: 'var(--teal-primary)', transition: 'width 0.3s ease' }} />
        </div>
      </div>

      <div className="game-card">
        <div style={{ marginBottom: '1rem' }}>
          <h2 className="nikud-text" style={{ fontSize: '1.35rem', color: 'var(--text-ink)' }}>
            {q.promptNikud}
          </h2>
          <div style={{ marginTop: '0.55rem', display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {frenchLiteracy === 'reads_french' && (
              <span dir="ltr" style={{ fontSize: '0.9rem', color: '#0369A1', fontWeight: 600 }}>
                🇫🇷 {q.questionFr}
              </span>
            )}
            <button
              type="button"
              className="btn-soft"
              style={{
                padding: '0.3rem 0.7rem',
                fontSize: '0.84rem',
                background: isFrKeyPlaying(q.frQuestionKey) ? '#FEE2E2' : undefined,
                borderColor: isFrKeyPlaying(q.frQuestionKey) ? '#F87171' : undefined,
                color: isFrKeyPlaying(q.frQuestionKey) ? '#991B1B' : undefined,
              }}
              onClick={() => toggleFrenchKey(q.frQuestionKey, q.questionFr)}
            >
              {isFrKeyPlaying(q.frQuestionKey) ? <Square size={14} /> : <Volume2 size={15} />}
              {isFrKeyPlaying(q.frQuestionKey)
                ? 'מנגן — לחץ לעצירה ⏹'
                : '🇫🇷 שמע הסבר לשאלה בצרפתית 🔊'}
            </button>
          </div>
        </div>

        <div className="options-grid">
          {q.options.map((opt, idx) => (
            <button
              key={opt}
              type="button"
              className="btn-soft nikud-text"
              onClick={() => handlePick(idx)}
              style={{
                justifyContent: 'space-between',
                padding: '0.9rem 1.1rem',
                fontSize: '1.18rem',
                textAlign: 'right',
              }}
            >
              <span>{opt}</span>
              <ArrowLeft size={17} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
