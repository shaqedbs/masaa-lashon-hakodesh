import type { AudioPrefs } from '../types/models';
import { splitSentences, stripNikud } from '../utils/hebrewText';
import {
  applyItemSpeechOverride,
  normalizeFrenchForTTS,
  normalizeHebrewForTTS,
} from '../data/pronunciationOverrides';
import { AUDIO_SPEED_EVENT, normalizeSpeed } from '../utils/audioSpeed';

export interface AudioManifest {
  items: Record<string, string>;
  passages: Record<string, string[][]>;
  fr?: Record<string, string>;
}

export interface SpeechPlaybackState {
  isPlaying: boolean;
  activeKey: string | null;
  lang: 'he' | 'fr' | null;
}

const IDLE_PLAYBACK_STATE: SpeechPlaybackState = {
  isPlaying: false,
  activeKey: null,
  lang: null,
};

let cachedManifest: AudioManifest | null = null;
let manifestPromise: Promise<AudioManifest> | null = null;

let activeAudio: HTMLAudioElement | null = null;
let activeAudioFinish: (() => void) | null = null;
let activeUtteranceSpeedRestart: (() => void) | null = null;
let activeAbort = false;
let activeRunToken = 0;
let playbackState: SpeechPlaybackState = IDLE_PLAYBACK_STATE;
const playbackListeners = new Set<(state: SpeechPlaybackState) => void>();
let audioCtx: AudioContext | null = null;
let liveSpeed: number | null = null;
let lastPassagePos: { passageId: string; pIdx: number; sIdx: number } | null = null;
let preloadedAudio: { url: string; audio: HTMLAudioElement } | null = null;

function setPlaybackState(next: SpeechPlaybackState): void {
  if (
    playbackState.isPlaying === next.isPlaying &&
    playbackState.activeKey === next.activeKey &&
    playbackState.lang === next.lang
  ) {
    return;
  }
  playbackState = next;
  for (const listener of playbackListeners) {
    try {
      listener(playbackState);
    } catch {
      // ignore listener errors
    }
  }
}

export function getSpeechPlaybackState(): SpeechPlaybackState {
  return playbackState;
}

export function subscribeSpeechPlayback(
  listener: (state: SpeechPlaybackState) => void
): () => void {
  playbackListeners.add(listener);
  return () => {
    playbackListeners.delete(listener);
  };
}

export function setLiveAudioSpeed(speed: number): void {
  const norm = normalizeSpeed(speed);
  liveSpeed = norm;
  if (activeAudio) {
    try {
      activeAudio.playbackRate = norm;
    } catch {
      // ignore
    }
  }
  if (activeUtteranceSpeedRestart) {
    activeUtteranceSpeedRestart();
  }
}

export function getLastPassagePosition(passageId: string): { pIdx: number; sIdx: number } | null {
  if (!lastPassagePos || lastPassagePos.passageId !== passageId) return null;
  return { pIdx: lastPassagePos.pIdx, sIdx: lastPassagePos.sIdx };
}

function getEffectiveSpeed(prefs: AudioPrefs): number {
  return normalizeSpeed(liveSpeed ?? prefs.speed);
}

if (typeof window !== 'undefined') {
  window.addEventListener(AUDIO_SPEED_EVENT, (e: Event) => {
    const speed = (e as CustomEvent<{ speed: number }>).detail?.speed;
    if (typeof speed === 'number') {
      setLiveAudioSpeed(speed);
    }
  });
}

export function resolvePublicUrl(
  relPath: string,
  baseUrl: string = import.meta.env.BASE_URL || './'
): string {
  if (/^(https?:|data:|blob:)/i.test(relPath)) return relPath;
  const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const cleanPath = relPath.replace(/^\/+/, '');
  return `${cleanBase}${cleanPath}`;
}

export async function loadAudioManifest(): Promise<AudioManifest> {
  if (cachedManifest) return cachedManifest;
  if (!manifestPromise) {
    manifestPromise = fetch(resolvePublicUrl('/audio/manifest.json'))
      .then(async (res) => {
        if (!res.ok) throw new Error('Audio manifest missing');
        const data = (await res.json()) as AudioManifest;
        cachedManifest = data;
        return data;
      })
      .catch(() => ({ items: {}, passages: {}, fr: {} }));
  }
  return manifestPromise;
}

function clearPreloadedAudio(): void {
  if (!preloadedAudio) return;
  try {
    preloadedAudio.audio.pause();
    preloadedAudio.audio.src = '';
    preloadedAudio.audio.load();
  } catch {
    // ignore
  }
  preloadedAudio = null;
}

function preloadAudioUrl(url: string): void {
  const resolvedUrl = resolvePublicUrl(url);
  if (preloadedAudio?.url === resolvedUrl) return;
  clearPreloadedAudio();
  if (typeof Audio === 'undefined') return;
  try {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = resolvedUrl;
    audio.load();
    preloadedAudio = { url: resolvedUrl, audio };
  } catch {
    preloadedAudio = null;
  }
}

export function stopSpeech(): void {
  activeAbort = true;
  activeRunToken += 1;
  activeUtteranceSpeedRestart = null;
  clearPreloadedAudio();
  if (activeAudio) {
    const finish = activeAudioFinish;
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
    activeAudioFinish = null;
    finish?.();
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  setPlaybackState(IDLE_PLAYBACK_STATE);
}

function playSingleAudioUrl(url: string, prefs: AudioPrefs, skipWarmEq = false): Promise<void> {
  return new Promise((resolve) => {
    const resolvedUrl = resolvePublicUrl(url);
    let audio: HTMLAudioElement;
    if (preloadedAudio && preloadedAudio.url === resolvedUrl) {
      audio = preloadedAudio.audio;
      preloadedAudio = null;
    } else {
      audio = new Audio(resolvedUrl);
    }
    audio.playbackRate = getEffectiveSpeed(prefs);
    if ('preservesPitch' in audio) {
      audio.preservesPitch = true;
    }
    if ('webkitPreservesPitch' in audio) {
      (audio as unknown as { webkitPreservesPitch: boolean }).webkitPreservesPitch = true;
    }

    if (!skipWarmEq && prefs.voiceTone === 'warm' && typeof window !== 'undefined' && 'AudioContext' in window && !resolvedUrl.startsWith('data:')) {
      try {
        if (!audioCtx) {
          audioCtx = new AudioContext();
        }
        if (audioCtx.state === 'suspended') {
          void audioCtx.resume();
        }
        const source = audioCtx.createMediaElementSource(audio);
        const lowShelf = audioCtx.createBiquadFilter();
        lowShelf.type = 'lowshelf';
        lowShelf.frequency.value = 220;
        lowShelf.gain.value = 2.4;

        const highShelf = audioCtx.createBiquadFilter();
        highShelf.type = 'highshelf';
        highShelf.frequency.value = 4200;
        highShelf.gain.value = -2.4;

        source.connect(lowShelf);
        lowShelf.connect(highShelf);
        highShelf.connect(audioCtx.destination);
      } catch {
        // Fallback seamlessly to un-filtered audio playback
      }
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (activeAudio === audio) {
        activeAudio = null;
        activeAudioFinish = null;
      }
      resolve();
    };
    activeAudio = audio;
    activeAudioFinish = finish;
    audio.onended = finish;
    audio.onerror = finish;
    audio.play().catch(finish);
  });
}

function playBrowserFallbackTTS(text: string, prefs: AudioPrefs, lang: 'he-IL' | 'fr-FR' = 'he-IL'): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    // Strip Hebrew nikud before browser speechSynthesis to prevent robotic stuttering mid-word
    const clean =
      lang === 'he-IL'
        ? stripNikud(normalizeHebrewForTTS(text))
        : normalizeFrenchForTTS(text);
    if (!clean) {
      resolve();
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      activeUtteranceSpeedRestart = null;
      resolve();
    };

    const speakNow = () => {
      if (settled || activeAbort) {
        finish();
        return;
      }
      let restartedForSpeed = false;
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = lang;
      utter.rate = getEffectiveSpeed(prefs);
      const voices = window.speechSynthesis.getVoices();
      const prefix = lang.slice(0, 2);
      const matched = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      if (matched) utter.voice = matched;

      activeUtteranceSpeedRestart = () => {
        if (settled || activeAbort) return;
        restartedForSpeed = true;
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
        setTimeout(() => {
          if (!settled && !activeAbort) {
            speakNow();
          }
        }, 30);
      };

      const done = () => {
        if (restartedForSpeed) return;
        finish();
      };
      utter.onend = done;
      utter.onerror = done;
      window.speechSynthesis.speak(utter);
    };

    speakNow();
  });
}

export async function playItemAudio(
  itemId: string,
  prefs: AudioPrefs,
  fallbackText?: string,
  customAudioDataUrl?: string
): Promise<void> {
  stopSpeech();
  activeAbort = false;
  const token = ++activeRunToken;
  const key = itemId || fallbackText || 'he-item';
  setPlaybackState({ isPlaying: true, activeKey: key, lang: 'he' });
  if (liveSpeed === null) liveSpeed = normalizeSpeed(prefs.speed);

  try {
    if (customAudioDataUrl) {
      await playSingleAudioUrl(customAudioDataUrl, prefs);
      return;
    }

    const manifest = await loadAudioManifest();
    if (activeAbort || token !== activeRunToken) return;

    const url = manifest.items[itemId];
    if (url) {
      await playSingleAudioUrl(url, prefs);
      return;
    }

    if (fallbackText) {
      await playBrowserFallbackTTS(applyItemSpeechOverride(itemId, fallbackText), prefs, 'he-IL');
    }
  } finally {
    if (token === activeRunToken) {
      setPlaybackState(IDLE_PLAYBACK_STATE);
    }
  }
}

export async function playFrenchAudio(
  frKey: string,
  prefs: AudioPrefs,
  fallbackFrText?: string
): Promise<void> {
  stopSpeech();
  activeAbort = false;
  const token = ++activeRunToken;
  const key = frKey || fallbackFrText || 'fr-audio';
  setPlaybackState({ isPlaying: true, activeKey: key, lang: 'fr' });
  if (liveSpeed === null) liveSpeed = normalizeSpeed(prefs.speed);

  try {
    const manifest = await loadAudioManifest();
    if (activeAbort || token !== activeRunToken) return;

    const url = manifest.fr?.[frKey];
    if (url) {
      await playSingleAudioUrl(url, prefs, true);
      return;
    }

    if (fallbackFrText) {
      const sentences = splitSentences(fallbackFrText);
      const list = sentences.length > 0 ? sentences : [fallbackFrText];
      for (let i = 0; i < list.length; i++) {
        if (activeAbort || token !== activeRunToken) return;
        await playBrowserFallbackTTS(list[i], prefs, 'fr-FR');
        if (activeAbort || token !== activeRunToken) return;
        if (i + 1 < list.length) {
          await new Promise((r) => setTimeout(r, 180));
        }
      }
    }
  } finally {
    if (token === activeRunToken) {
      setPlaybackState(IDLE_PLAYBACK_STATE);
    }
  }
}

export async function playPassageAudio(
  passageId: string,
  prefs: AudioPrefs,
  onSentenceChange?: (pos: { pIdx: number; sIdx: number } | null) => void,
  fallbackParagraphs?: string[],
  startPos?: { pIdx: number; sIdx: number }
): Promise<void> {
  stopSpeech();
  activeAbort = false;
  if (liveSpeed === null) liveSpeed = normalizeSpeed(prefs.speed);

  const manifest = await loadAudioManifest();
  if (activeAbort) return;

  const startP = startPos?.pIdx ?? 0;
  const startS = startPos?.sIdx ?? 0;

  const paraUrls = manifest.passages[passageId];
  if (!paraUrls) {
    if (fallbackParagraphs?.length) {
      for (let pIdx = startP; pIdx < fallbackParagraphs.length; pIdx++) {
        const sents = splitSentences(fallbackParagraphs[pIdx]);
        const initialS = pIdx === startP ? startS : 0;
        for (let sIdx = initialS; sIdx < sents.length; sIdx++) {
          if (activeAbort) {
            onSentenceChange?.(null);
            return;
          }
          lastPassagePos = { passageId, pIdx, sIdx };
          onSentenceChange?.({ pIdx, sIdx });
          await playBrowserFallbackTTS(sents[sIdx], prefs, 'he-IL');
          if (activeAbort) {
            onSentenceChange?.(null);
            return;
          }
          await new Promise((r) => setTimeout(r, 220));
        }
      }
    }
    lastPassagePos = null;
    onSentenceChange?.(null);
    return;
  }

  for (let pIdx = startP; pIdx < paraUrls.length; pIdx++) {
    const initialS = pIdx === startP ? startS : 0;
    for (let sIdx = initialS; sIdx < paraUrls[pIdx].length; sIdx++) {
      if (activeAbort) {
        clearPreloadedAudio();
        onSentenceChange?.(null);
        return;
      }
      lastPassagePos = { passageId, pIdx, sIdx };
      onSentenceChange?.({ pIdx, sIdx });

      // Preload next sentence (or first sentence of next paragraph) while current plays
      let nextUrl: string | null = null;
      if (sIdx + 1 < paraUrls[pIdx].length) {
        nextUrl = paraUrls[pIdx][sIdx + 1];
      } else {
        for (let np = pIdx + 1; np < paraUrls.length; np++) {
          if (paraUrls[np].length > 0) {
            nextUrl = paraUrls[np][0];
            break;
          }
        }
      }
      const playPromise = playSingleAudioUrl(paraUrls[pIdx][sIdx], prefs);
      if (nextUrl) {
        preloadAudioUrl(nextUrl);
      }
      await playPromise;

      if (activeAbort) {
        clearPreloadedAudio();
        onSentenceChange?.(null);
        return;
      }
      await new Promise((r) => setTimeout(r, 260));
    }
  }
  clearPreloadedAudio();
  lastPassagePos = null;
  onSentenceChange?.(null);
}
