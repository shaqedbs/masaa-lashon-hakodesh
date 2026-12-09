import React, { useState } from 'react';
import { Volume2, Sparkles, ArrowLeft } from 'lucide-react';
import type { FrenchLiteracy, MasteryAxes, StationNumber, StudentProfile, UlpanStage } from '../types/models';
import { evaluatePlacementQuest } from '../services/adaptiveEngine';
import { playFrenchAudio, playItemAudio } from '../services/speechEngine';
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

interface PlacementQuestion {
  id: string;
  axis: keyof MasteryAxes;
  level: number;
  audioItemId?: string;
  frKey?: string;
  promptNikud: string;
  helperFr?: string;
  options: string[];
  correctIdx: number;
}

const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'pq-1',
    axis: 'decoding',
    level: 1,
    audioItemId: 'rd-01',
    frKey: 'rd-01',
    promptNikud: 'הַקְשֵׁב לַמִּלָּה וּבְחַר אֶת הַמִּלָּה הַנְּכוֹנָה:',
    helperFr: 'du lait',
    options: ['חָלָב', 'כֶּלֶב', 'חֵלֶב', 'כָּלָב'],
    correctIdx: 0,
  },
  {
    id: 'pq-2',
    axis: 'decoding',
    level: 3,
    audioItemId: 'rd-11',
    frKey: 'rd-11',
    promptNikud: 'הַקְשֵׁב טוֹב: אֵיזוֹ מִלָּה פֵּרוּשָׁהּ "מִתּוֹךְ הַכִּתָּה"?',
    helperFr: 'de la classe',
    options: ['מֵהַכִּתָּה', 'בַּכִּתָּה', 'לַכִּתָּה', 'כְּכִתָּה'],
    correctIdx: 0,
  },
  {
    id: 'pq-3',
    axis: 'vocabulary',
    level: 1,
    audioItemId: 'voc-01',
    frKey: 'voc-01',
    promptNikud: 'בַּמֶּה כּוֹתְבִים הַתַּלְמִידִים בַּכִּתָּה?',
    helperFr: 'un cahier',
    options: ['מַחְבֶּרֶת', 'מִטְרִיָּה', 'סֻכָּה', 'תֵּבָה'],
    correctIdx: 0,
  },
  {
    id: 'pq-4',
    axis: 'vocabulary',
    level: 3,
    audioItemId: 'fg-02',
    frKey: 'fg-02',
    promptNikud: 'בְּחַר אֶת הַמִּשְׁפָּט הַנָּכוֹן לַמִּלָּה "שֶׁמֶשׁ":',
    helperFr: 'le soleil (féminin en hébreu)',
    options: ['הַשֶּׁמֶשׁ הַחַמָּה זוֹרַחַת', 'הַשֶּׁמֶשׁ הַחַם זוֹרֵחַ', 'הַשֶּׁמֶשׁ גְּדוֹלִים'],
    correctIdx: 0,
  },
  {
    id: 'pq-5',
    axis: 'comprehension',
    level: 2,
    promptNikud: 'קְרָא: "בַּחֹרֶף יוֹרֵד גֶּשֶׁם, וּבְנֵי יִשְׂרָאֵל מוֹדִים לַה׳ שֶׁמַּשְׁקֶה אֶת הַשָּׂדוֹת." מַדּוּעַ מוֹדִים עַל הַגֶּשֶׁם?',
    options: ['כִּי הוּא מַשְׁקֶה אֶת הַשָּׂדוֹת', 'כִּי אֵין שֶׁמֶשׁ', 'כִּי הַגֶּשֶׁם חַם'],
    correctIdx: 0,
  },
  {
    id: 'pq-6',
    axis: 'comprehension',
    level: 4,
    promptNikud: 'קְרָא: "החסידות מנצלות זרמי אוויר חם כדי לדאות לגובה בלי להתעייף." מה היתרון של הדאייה?',
    options: ['הן חוסכות כוח ומתקדמות בלי להתעייף', 'הן ישנות באוויר', 'הן מחפשות שלג'],
    correctIdx: 0,
  },
  {
    id: 'pq-7',
    axis: 'expression',
    level: 2,
    audioItemId: 'sent-01',
    frKey: 'sent-01',
    promptNikud: 'אֵיזֶה מִשְׁפָּט כָּתוּב בְּעִבְרִית נְכוֹנָה?',
    helperFr: 'J’ouvre le Houmash (avec את)',
    options: ['אֲנִי פּוֹתֵחַ אֶת הַחֻמָּשׁ', 'אֲנִי פּוֹתֵחַ לַחֻמָּשׁ', 'אֲנִי יֵשׁ לִי חֻמָּשׁ'],
    correctIdx: 0,
  },
  {
    id: 'pq-8',
    axis: 'expression',
    level: 4,
    audioItemId: 'sent-08',
    promptNikud: 'איך ישראלי אומר בבוקר שהוא נוסע באוטובוס?',
    options: ['אני עולה על האוטובוס לבית הספר', 'אני לוקח את האוטובוס לבית הספר', 'אני פותח את האוטובוס'],
    correctIdx: 0,
  },
];

export const PlacementQuest: React.FC<PlacementQuestProps> = ({ student, onComplete }) => {
  const [phase, setPhase] = useState<'french_check' | 'hebrew_basic' | 'adaptive_quiz' | 'summary'>('french_check');
  const [frenchLiteracy, setFrenchLiteracy] = useState<FrenchLiteracy>('spoken_only');
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<{ axis: keyof MasteryAxes; level: number; correct: boolean }[]>([]);
  const [finishedResult, setFinishedResult] = useState<ReturnType<typeof evaluatePlacementQuest> | null>(null);

  // Phase 0: Check whether student READS French or only understands SPOKEN French
  if (phase === 'french_check') {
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
              onClick={() => void playFrenchAudio('pq_intro_fr', student.audioPrefs)}
            >
              <Volume2 size={16} /> 🇫🇷 שמע שאלה בצרפתית
            </button>
          </div>

          {/* Written French prompt WITHOUT TTS so it tests real French reading */}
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

  // Phase 1: Check whether student knows basic Hebrew reading or is Pre-Reader (Olim)
  if (phase === 'hebrew_basic') {
    return (
      <div style={{ maxWidth: 700, marginInline: 'auto', padding: '1.5rem 1rem' }}>
        <div className="game-card" style={{ marginBottom: '1rem' }}>
          <HoopoeMascot
            mood="encouraging"
            size={74}
            message="מְצֻיָּן! עַכְשָׁו נִבְדֹּק בְּכֵיף אֶת הַקְּרִיאָה בְּעִבְרִית:"
          />
        </div>

        <div className="game-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.9rem' }}>
            <h2 className="nikud-text" style={{ fontSize: '1.25rem', color: 'var(--teal-dark)' }}>
              הַקְשֵׁב לַמִּלָּה וּבְחַר אֵיזוֹ מִלָּה כְּתוּבָה "שָׁלוֹם":
            </h2>
            <button type="button" className="btn-gold" onClick={() => void playItemAudio('sv-01', student.audioPrefs, 'שָׁלוֹם')}>
              <Volume2 size={17} /> הַשְׁמַע
            </button>
          </div>

          <div className="options-grid" style={{ marginBottom: '1rem' }}>
            {[
              { word: 'שָׁלוֹם', ok: true },
              { word: 'בֹּקֶר', ok: false },
              { word: 'מַיִם', ok: false },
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h2 className="nikud-text" style={{ fontSize: '1.35rem', color: 'var(--text-ink)' }}>
              {q.promptNikud}
            </h2>
            {q.frKey && (
              <div style={{ marginTop: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                {frenchLiteracy === 'reads_french' && q.helperFr && (
                  <span dir="ltr" style={{ fontSize: '0.88rem', color: '#0369A1', fontWeight: 600 }}>
                    🇫🇷 {q.helperFr}
                  </span>
                )}
                <button
                  type="button"
                  className="btn-soft"
                  style={{ padding: '0.25rem 0.6rem', fontSize: '0.82rem' }}
                  onClick={() => void playFrenchAudio(q.frKey!, student.audioPrefs, q.helperFr)}
                >
                  <Volume2 size={14} /> 🇫🇷 שמע בצרפתית
                </button>
              </div>
            )}
          </div>
          {q.audioItemId && (
            <button
              type="button"
              className="btn-gold"
              onClick={() => void playItemAudio(q.audioItemId!, student.audioPrefs)}
              aria-label="האזן להקראה"
              style={{ flexShrink: 0 }}
            >
              <Volume2 size={18} aria-hidden="true" />
              הַשְׁמַע
            </button>
          )}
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
