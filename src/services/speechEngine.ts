import type { AudioPrefs } from '../types/models';
import { cleanHebrewForTTS } from '../utils/hebrewText';
import { normalizeSpeed } from '../utils/audioSpeed';

export interface AudioManifest {
  items: Record<string, string>;
  passages: Record<string, string[][]>;
  fr?: Record<string, string>;
}

let cachedManifest: AudioManifest | null = null;
let manifestPromise: Promise<AudioManifest> | null = null;

let activeAudio: HTMLAudioElement | null = null;
let activeAbort = false;
let audioCtx: AudioContext | null = null;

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

export function stopSpeech(): void {
  activeAbort = true;
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function playSingleAudioUrl(url: string, prefs: AudioPrefs, skipWarmEq = false): Promise<void> {
  return new Promise((resolve) => {
    const resolvedUrl = resolvePublicUrl(url);
    const audio = new Audio(resolvedUrl);
    audio.playbackRate = normalizeSpeed(prefs.speed);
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

    activeAudio = audio;
    const finish = () => {
      if (activeAudio === audio) activeAudio = null;
      resolve();
    };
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
    const clean = lang === 'he-IL' ? cleanHebrewForTTS(text) : text;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = lang;
    utter.rate = normalizeSpeed(prefs.speed);
    const voices = window.speechSynthesis.getVoices();
    const prefix = lang.slice(0, 2);
    const matched = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (matched) utter.voice = matched;
    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    window.speechSynthesis.speak(utter);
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

  if (customAudioDataUrl) {
    await playSingleAudioUrl(customAudioDataUrl, prefs);
    return;
  }

  const manifest = await loadAudioManifest();
  if (activeAbort) return;

  const url = manifest.items[itemId];
  if (url) {
    await playSingleAudioUrl(url, prefs);
    return;
  }

  if (fallbackText) {
    await playBrowserFallbackTTS(fallbackText, prefs, 'he-IL');
  }
}

export async function playFrenchAudio(
  frKey: string,
  prefs: AudioPrefs,
  fallbackFrText?: string
): Promise<void> {
  stopSpeech();
  activeAbort = false;

  const manifest = await loadAudioManifest();
  if (activeAbort) return;

  const url = manifest.fr?.[frKey];
  if (url) {
    await playSingleAudioUrl(url, prefs, true);
    return;
  }

  if (fallbackFrText) {
    await playBrowserFallbackTTS(fallbackFrText, prefs, 'fr-FR');
  }
}

export async function playPassageAudio(
  passageId: string,
  prefs: AudioPrefs,
  onSentenceChange?: (pos: { pIdx: number; sIdx: number } | null) => void,
  fallbackParagraphs?: string[]
): Promise<void> {
  stopSpeech();
  activeAbort = false;

  const manifest = await loadAudioManifest();
  if (activeAbort) return;

  const paraUrls = manifest.passages[passageId];
  if (!paraUrls) {
    if (fallbackParagraphs?.length) {
      await playBrowserFallbackTTS(fallbackParagraphs.join('. '), prefs, 'he-IL');
    }
    onSentenceChange?.(null);
    return;
  }

  for (let pIdx = 0; pIdx < paraUrls.length; pIdx++) {
    for (let sIdx = 0; sIdx < paraUrls[pIdx].length; sIdx++) {
      if (activeAbort) {
        onSentenceChange?.(null);
        return;
      }
      onSentenceChange?.({ pIdx, sIdx });
      await playSingleAudioUrl(paraUrls[pIdx][sIdx], prefs);
      if (activeAbort) {
        onSentenceChange?.(null);
        return;
      }
      await new Promise((r) => setTimeout(r, 260));
    }
  }
  onSentenceChange?.(null);
}
