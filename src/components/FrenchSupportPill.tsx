import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { BookOpen, CheckCircle2, Square, Volume2 } from 'lucide-react';
import type { StudentProfile } from '../types/models';
import {
  getSpeechPlaybackState,
  playFrenchAudio,
  stopSpeech,
  subscribeSpeechPlayback,
} from '../services/speechEngine';
import { HoopoeMascot } from './HoopoeMascot';

interface FrenchSupportPillProps {
  student: StudentProfile;
  frKey?: string;
  writtenFr?: string;
  isQuiz?: boolean;
  label?: string;
  compact?: boolean;
  /** Default true: asks the student in French if they tried reading Hebrew first before revealing translation */
  requireTryFirst?: boolean;
  alwaysAvailable?: boolean;
}

const TRY_FIRST_PROMPT_FR =
  'Est-ce que tu as d’abord essayé de lire tout seul en hébreu sans comprendre ?';

/**
 * כפתור עזר בצרפתית המגן על הקריאה העצמאית:
 * 1. תחילה התלמיד רואה רק כפתור לבקשת תרגום (בלי שהתשובה מופיעה מראש).
 * 2. בלחיצה קופצת שאלה בצרפתית (בדיבור, ובכתב רק לקורא צרפתית): "האם ניסית לקרוא לבד ולא הבנת?"
 * 3. רק לאחר אישור שהתלמיד ניסה לקרוא לבד — מושמע (ומוצג לקורא צרפתית) התרגום המלא בצרפתית.
 */
export const FrenchSupportPill: React.FC<FrenchSupportPillProps> = ({
  student,
  frKey = '',
  writtenFr,
  isQuiz = false,
  label = 'שמע תרגום לצרפתית',
  compact = false,
  requireTryFirst = true,
  alwaysAvailable = true,
}) => {
  const [unlocked, setUnlocked] = useState(!requireTryFirst);
  const [tryAloneNudge, setTryAloneNudge] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const playback = useSyncExternalStore(
    subscribeSpeechPlayback,
    getSpeechPlaybackState,
    getSpeechPlaybackState
  );
  const playbackKey = frKey || writtenFr || 'fr-audio';
  const isPlaying =
    playback.isPlaying && playback.lang === 'fr' && playback.activeKey === playbackKey;
  const isPromptPlaying =
    playback.isPlaying && playback.lang === 'fr' && playback.activeKey === 'fr_try_first_prompt';

  useEffect(() => {
    setUnlocked(!requireTryFirst);
    setTryAloneNudge(false);
    return () => {
      const current = getSpeechPlaybackState();
      if (
        current.isPlaying &&
        (current.activeKey === playbackKey || current.activeKey === 'fr_try_first_prompt')
      ) {
        stopSpeech();
      }
    };
  }, [playbackKey, requireTryFirst]);

  if (isQuiz || (!alwaysAvailable && student.currentStation >= 5 && !student.inUlpan)) {
    return null;
  }

  if (!writtenFr && !frKey) {
    return null;
  }

  const isReadsFrench = student.frenchLiteracy === 'reads_french';

  const startFrenchPlayback = () => {
    void playFrenchAudio(frKey, student.audioPrefs, writtenFr);
  };

  const stopFrenchPlayback = () => {
    stopSpeech();
  };

  const handleToggleFrenchPlayback = () => {
    if (isPlaying) {
      stopFrenchPlayback();
    } else {
      startFrenchPlayback();
    }
  };

  // Immediate mode (used for Ulpan flashcards & glossary items)
  if (!requireTryFirst) {
    if (!isReadsFrench) {
      return (
        <button
          type="button"
          className="btn-soft"
          onClick={handleToggleFrenchPlayback}
          style={{
            background: isPlaying ? '#FEE2E2' : '#F0F9FF',
            borderColor: isPlaying ? '#F87171' : '#BAE6FD',
            color: isPlaying ? '#991B1B' : '#0369A1',
            padding: compact ? '0.35rem 0.7rem' : '0.45rem 0.9rem',
            fontSize: compact ? '0.84rem' : '0.9rem',
          }}
        >
          {isPlaying ? <Square size={14} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
          <span>{isPlaying ? 'מנגן — לחץ לעצירה ⏹' : `🇫🇷 ${label} 🔊`}</span>
        </button>
      );
    }
    return (
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap',
          background: '#F0F9FF',
          border: '1.5px solid #BAE6FD',
          borderRadius: 12,
          padding: compact ? '0.35rem 0.7rem' : '0.5rem 0.85rem',
          fontSize: '0.9rem',
          color: '#0369A1',
        }}
      >
        {writtenFr && (
          <span dir="ltr" style={{ fontWeight: 600 }}>
            🇫🇷 {writtenFr}
          </span>
        )}
        <button
          type="button"
          onClick={handleToggleFrenchPlayback}
          aria-label={isPlaying ? 'עצור הקראה בצרפתית' : 'האזן להסבר בצרפתית'}
          style={{
            minBlockSize: 30,
            minInlineSize: 30,
            borderRadius: 8,
            border: isPlaying ? '1px solid #DC2626' : '1px solid #7DD3FC',
            background: isPlaying ? '#FEE2E2' : '#FFFFFF',
            color: isPlaying ? '#991B1B' : '#0369A1',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
            padding: '0.2rem 0.5rem',
            fontWeight: 700,
            fontSize: '0.8rem',
          }}
        >
          {isPlaying ? <Square size={13} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
          {isPlaying ? 'עצור' : 'שמע'}
        </button>
      </div>
    );
  }

  const handleOpenGate = () => {
    setTryAloneNudge(false);
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
    void playFrenchAudio('fr_try_first_prompt', student.audioPrefs, TRY_FIRST_PROMPT_FR);
  };

  const handleConfirmTried = () => {
    dialogRef.current?.close();
    setUnlocked(true);
    setTryAloneNudge(false);
    startFrenchPlayback();
  };

  const handleTryAloneFirst = () => {
    stopFrenchPlayback();
    dialogRef.current?.close();
    setTryAloneNudge(true);
  };

  if (unlocked) {
    if (!isReadsFrench) {
      return (
        <button
          type="button"
          className="btn-soft"
          onClick={handleToggleFrenchPlayback}
          style={{
            background: isPlaying ? '#FEE2E2' : '#F0F9FF',
            borderColor: isPlaying ? '#F87171' : '#7DD3FC',
            color: isPlaying ? '#991B1B' : '#0369A1',
            padding: compact ? '0.35rem 0.75rem' : '0.45rem 0.95rem',
            fontSize: compact ? '0.84rem' : '0.9rem',
          }}
        >
          {isPlaying ? <Square size={14} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
          <span>{isPlaying ? 'מנגן — לחץ לעצירה ⏹' : '🇫🇷 שמע שוב בצרפתית 🔊'}</span>
        </button>
      );
    }

    return (
      <div
        className="anim-pop"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap',
          background: '#F0F9FF',
          border: '1.5px solid #7DD3FC',
          borderRadius: 12,
          padding: compact ? '0.4rem 0.75rem' : '0.55rem 0.9rem',
          fontSize: '0.9rem',
          color: '#0369A1',
          maxWidth: '100%',
        }}
      >
        {writtenFr && (
          <span dir="ltr" style={{ fontWeight: 600, lineHeight: 1.45 }}>
            🇫🇷 {writtenFr}
          </span>
        )}
        <button
          type="button"
          onClick={handleToggleFrenchPlayback}
          aria-label={isPlaying ? 'עצור הקראה בצרפתית' : 'האזן שוב לתרגום בצרפתית'}
          style={{
            minBlockSize: 32,
            minInlineSize: 32,
            borderRadius: 8,
            border: isPlaying ? '1px solid #DC2626' : '1px solid #0284C7',
            background: isPlaying ? '#FEE2E2' : '#FFFFFF',
            color: isPlaying ? '#991B1B' : '#0369A1',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
            padding: '0.2rem 0.55rem',
            fontWeight: 700,
            fontSize: '0.8rem',
          }}
        >
          {isPlaying ? <Square size={13} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
          {isPlaying ? 'עצור ⏹' : 'שמע שוב 🔊'}
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
      <button
        type="button"
        className="btn-soft"
        onClick={handleOpenGate}
        style={{
          background: '#F0F9FF',
          borderColor: '#BAE6FD',
          color: '#0369A1',
          padding: compact ? '0.35rem 0.75rem' : '0.45rem 0.9rem',
          fontSize: compact ? '0.83rem' : '0.88rem',
        }}
      >
        <Volume2 size={15} aria-hidden="true" />
        <span>🇫🇷 {label} 🔊</span>
      </button>

      {tryAloneNudge && (
        <span
          className="pill-badge anim-pop"
          style={{ background: '#DCFCE7', color: '#166534', fontSize: '0.8rem' }}
        >
          💪 כָּל הַכָּבוֹד! נַסֵּה לִקְרֹא בְּעִבְרִית קֹדֶם!
        </span>
      )}

      <dialog ref={dialogRef} closedby="any" aria-labelledby={titleId}>
        <div style={{ padding: '1.35rem', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '0.85rem', alignItems: 'center' }}>
          <HoopoeMascot size={64} mood="encouraging" />
          <h1 id={titleId} className="nikud-text" style={{ fontSize: '1.3rem', color: 'var(--teal-dark)', margin: 0 }}>
            רֶגַע לִפְנֵי הַתַּרְגּוּם לְצָרְפָתִית!
          </h1>

          <p className="nikud-text" style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.96rem', lineHeight: 1.55 }}>
            הַאִם נִסִּיתָ קֹדֶם לִקְרֹא לְבַד בְּעִבְרִית וְלֹא הֵבַנְתָּ?
          </p>

          {isReadsFrench && (
            <p
              dir="ltr"
              style={{
                margin: 0,
                padding: '0.6rem 0.85rem',
                borderRadius: 12,
                background: '#F0F9FF',
                border: '1.5px solid #BAE6FD',
                color: '#0369A1',
                fontWeight: 700,
                fontSize: '0.95rem',
              }}
            >
              🇫🇷 {TRY_FIRST_PROMPT_FR}
            </p>
          )}

          <button
            type="button"
            className="btn-soft"
            style={{
              fontSize: '0.86rem',
              padding: '0.35rem 0.85rem',
              background: isPromptPlaying ? '#FEE2E2' : undefined,
              borderColor: isPromptPlaying ? '#F87171' : undefined,
              color: isPromptPlaying ? '#991B1B' : undefined,
            }}
            onClick={() => {
              if (isPromptPlaying) {
                stopSpeech();
              } else {
                void playFrenchAudio('fr_try_first_prompt', student.audioPrefs, TRY_FIRST_PROMPT_FR);
              }
            }}
          >
            {isPromptPlaying ? <Square size={14} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
            {isPromptPlaying ? 'עצור ⏹' : 'הַקְשֵׁב שׁוּב לַשְּׁאֵלָה בְּצָרְפָתִית 🔊'}
          </button>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center', width: '100%', marginTop: '0.2rem' }}>
            <button
              type="button"
              autoFocus
              className="btn-soft"
              onClick={handleTryAloneFirst}
              style={{ flex: '1 1 180px' }}
            >
              <BookOpen size={16} aria-hidden="true" />
              {isReadsFrench ? 'אֲנַסֶּה קֹדֶם לְבַד (Je réessaie seul)' : 'אֲנַסֶּה קֹדֶם לִקְרֹא לְבַד'}
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={handleConfirmTried}
              style={{ flex: '1 1 200px' }}
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              {isReadsFrench ? 'כֵּן, נִסִּיתִי וְלֹא הֵבַנְתִּי — תַּרְגֵּם' : 'כֵּן, נִסִּיתִי וְלֹא הֵבַנְתִּי — הַשְׁמַע'}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
};
