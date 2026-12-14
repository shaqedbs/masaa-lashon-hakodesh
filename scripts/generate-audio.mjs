import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { CHUMASH_VOCAB } from '../src/data/chumashVocab.ts';
import { VOCAB_BANK } from '../src/data/vocabBank.ts';
import { READING_DETECTIVE_BANK } from '../src/data/readingDetectiveBank.ts';
import { SENTENCE_BANK } from '../src/data/sentenceBank.ts';
import { PASSAGES_BANK } from '../src/data/passagesBank.ts';
import { RASHI_EPISODES } from '../src/data/rashiSagaBank.ts';
import {
  ULPAN_ALEFBET,
  ULPAN_MEANING_BRIDGE,
  ULPAN_NIKKUD_SYLLABLES,
  ULPAN_SURVIVAL_SPOKEN,
} from '../src/data/ulpanBank.ts';
import { splitSentences, splitIntoTTSChunks } from '../src/utils/hebrewText.ts';
import {
  applyItemSpeechOverride,
  normalizeFrenchForTTS,
  normalizeHebrewForTTS,
} from '../src/data/pronunciationOverrides.ts';

const execFileAsync = promisify(execFile);

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const ITEMS_DIR = path.join(PUBLIC_DIR, 'audio', 'items');
const PASSAGES_DIR = path.join(PUBLIC_DIR, 'audio', 'passages');
const FR_DIR = path.join(PUBLIC_DIR, 'audio', 'fr');
const MANIFEST_PATH = path.join(PUBLIC_DIR, 'audio', 'manifest.json');
// Hash store: remembers provider + voice + normalized text for each MP3, so only changed items re-synthesize.
const HASHES_PATH = path.resolve(process.cwd(), 'scripts', 'tts-hashes.json');
const SEED_HASHES = process.argv.includes('--seed-hashes');
const DRY_RUN = process.argv.includes('--dry-run');
const hashes = fs.existsSync(HASHES_PATH) ? JSON.parse(fs.readFileSync(HASHES_PATH, 'utf8')) : {};

// TTS Provider selection: Azure Neural TTS > Google Cloud TTS > edge-tts (default free Neural) > translate
const AZURE_KEY = process.env.AZURE_SPEECH_KEY?.trim() || '';
const AZURE_REGION = process.env.AZURE_SPEECH_REGION?.trim() || '';
const AZURE_HE_VOICE = process.env.AZURE_HE_VOICE?.trim() || 'he-IL-HilaNeural';
const AZURE_HE_MALE_VOICE = process.env.AZURE_HE_MALE_VOICE?.trim() || 'he-IL-AvriNeural';
const AZURE_FR_VOICE = process.env.AZURE_FR_VOICE?.trim() || 'fr-FR-DeniseNeural';

const GOOGLE_TTS_KEY = process.env.GOOGLE_TTS_API_KEY?.trim() || '';
const GOOGLE_HE_VOICE = process.env.GOOGLE_HE_VOICE?.trim() || 'he-IL-Wavenet-A';
const GOOGLE_FR_VOICE = process.env.GOOGLE_FR_VOICE?.trim() || 'fr-FR-Neural2-A';

const EDGE_HE_VOICE = process.env.EDGE_HE_VOICE?.trim() || 'he-IL-HilaNeural';
const EDGE_HE_MALE_VOICE = process.env.EDGE_HE_MALE_VOICE?.trim() || 'he-IL-AvriNeural';
const EDGE_FR_VOICE = process.env.EDGE_FR_VOICE?.trim() || 'fr-FR-DeniseNeural';
const EDGE_PYTHON = process.env.EDGE_TTS_PYTHON?.trim() || 'python3';

const TTS_PROVIDER =
  process.env.TTS_PROVIDER?.trim() ||
  (AZURE_KEY && AZURE_REGION ? 'azure' : GOOGLE_TTS_KEY ? 'google' : 'edge');

function resolveVoice(lang, voiceGender = 'female') {
  if (TTS_PROVIDER === 'edge') {
    if (lang === 'fr') return EDGE_FR_VOICE;
    return voiceGender === 'male' ? EDGE_HE_MALE_VOICE : EDGE_HE_VOICE;
  }
  if (TTS_PROVIDER === 'azure') {
    if (lang === 'fr') return AZURE_FR_VOICE;
    return voiceGender === 'male' ? AZURE_HE_MALE_VOICE : AZURE_HE_VOICE;
  }
  if (TTS_PROVIDER === 'google') {
    return lang === 'fr' ? GOOGLE_FR_VOICE : GOOGLE_HE_VOICE;
  }
  return 'translate';
}

function getProviderVoiceTag(lang, voiceGender = 'female') {
  if (TTS_PROVIDER === 'translate') return '';
  return `${TTS_PROVIDER}:${resolveVoice(lang, voiceGender)}`;
}

const hashOf = (lang, text, voiceGender = 'female') => {
  const tag = getProviderVoiceTag(lang, voiceGender);
  const payload = tag ? `${tag}|${lang}|${text}` : `${lang}|${text}`;
  return crypto.createHash('sha1').update(payload).digest('hex');
};

fs.mkdirSync(ITEMS_DIR, { recursive: true });
fs.mkdirSync(PASSAGES_DIR, { recursive: true });
fs.mkdirSync(FR_DIR, { recursive: true });

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function stripId3v2(buf) {
  if (buf.length >= 10 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    const size =
      ((buf[6] & 0x7f) << 21) |
      ((buf[7] & 0x7f) << 14) |
      ((buf[8] & 0x7f) << 7) |
      (buf[9] & 0x7f);
    return buf.subarray(10 + size);
  }
  return buf;
}

function splitFrenchChunks(text, maxLen = 170) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return [clean];
  const chunks = [];
  let rem = clean;
  while (rem.length > maxLen) {
    let idx = rem.lastIndexOf(',', maxLen);
    if (idx < maxLen * 0.4) idx = rem.lastIndexOf(' ', maxLen);
    if (idx <= 0) idx = maxLen;
    chunks.push(rem.slice(0, idx + 1).trim());
    rem = rem.slice(idx + 1).trim();
  }
  if (rem) chunks.push(rem);
  return chunks;
}

async function fetchEdgeNeuralTTS(text, lang = 'he', voiceGender = 'female', attempt = 1) {
  const voice = resolveVoice(lang, voiceGender);
  const tmpFile = path.join(
    os.tmpdir(),
    `edge-tts-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`
  );
  try {
    await execFileAsync(
      EDGE_PYTHON,
      ['-m', 'edge_tts', '--voice', voice, '--text', text, '--write-media', tmpFile],
      { timeout: 35_000, maxBuffer: 1024 * 1024 }
    );
    const buf = fs.readFileSync(tmpFile);
    if (buf.length < 1024) {
      throw new Error(`edge-tts too small (${buf.length} bytes) for "${text.slice(0, 30)}"`);
    }
    return buf;
  } catch (err) {
    if (attempt < 4) {
      await new Promise((r) => setTimeout(r, 800 * attempt));
      return fetchEdgeNeuralTTS(text, lang, voiceGender, attempt + 1);
    }
    throw err;
  } finally {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // ignore temp cleanup errors
    }
  }
}

async function fetchAzureNeuralTTS(text, lang = 'he', voiceGender = 'female', attempt = 1) {
  const voice = resolveVoice(lang, voiceGender);
  const xmlLang = lang === 'fr' ? 'fr-FR' : 'he-IL';
  const ssml = `<speak version="1.0" xml:lang="${xmlLang}"><voice name="${voice}">${escapeXml(text)}</voice></speak>`;
  const url = `https://${AZURE_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': AZURE_KEY,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
        'User-Agent': 'masaa-lashon-hakodesh-tts',
      },
      body: ssml,
    });
    if (!res.ok) {
      throw new Error(`Azure TTS HTTP ${res.status} (${lang}) for "${text.slice(0, 30)}"`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1024) {
      throw new Error(`Azure TTS too small (${buf.length} bytes)`);
    }
    return buf;
  } catch (err) {
    if (attempt < 4) {
      await new Promise((r) => setTimeout(r, 500 * attempt));
      return fetchAzureNeuralTTS(text, lang, voiceGender, attempt + 1);
    }
    throw err;
  }
}

async function fetchGoogleCloudTTS(text, lang = 'he', attempt = 1) {
  const voiceName = lang === 'fr' ? GOOGLE_FR_VOICE : GOOGLE_HE_VOICE;
  const languageCode = lang === 'fr' ? 'fr-FR' : 'he-IL';
  const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(GOOGLE_TTS_KEY)}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode, name: voiceName },
        audioConfig: { audioEncoding: 'MP3' },
      }),
    });
    if (!res.ok) {
      throw new Error(`Google Cloud TTS HTTP ${res.status} (${lang}) for "${text.slice(0, 30)}"`);
    }
    const data = await res.json();
    if (!data.audioContent) {
      throw new Error('Google Cloud TTS missing audioContent');
    }
    return Buffer.from(data.audioContent, 'base64');
  } catch (err) {
    if (attempt < 4) {
      await new Promise((r) => setTimeout(r, 500 * attempt));
      return fetchGoogleCloudTTS(text, lang, attempt + 1);
    }
    throw err;
  }
}

async function fetchGoogleTTSChunk(text, lang = 'he', attempt = 1) {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encodeURIComponent(text)}`;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Referer': 'https://translate.google.com/',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} (${lang}) for "${text.slice(0, 30)}"`);
    }
    const arr = await res.arrayBuffer();
    const buf = Buffer.from(arr);
    if (buf.length < 400) {
      throw new Error(`Too small MP3 (${buf.length} bytes) for "${text.slice(0, 30)}"`);
    }
    return stripId3v2(buf);
  } catch (err) {
    if (attempt < 4) {
      await new Promise((r) => setTimeout(r, 400 * attempt));
      return fetchGoogleTTSChunk(text, lang, attempt + 1);
    }
    throw err;
  }
}

async function synthesizeToFile(text, outPath, lang = 'he', voiceGender = 'female') {
  const hashKey = path.relative(PUBLIC_DIR, outPath);
  const h = hashOf(lang, text, voiceGender);
  const exists = fs.existsSync(outPath) && fs.statSync(outPath).size > 1024;
  if (exists && (SEED_HASHES || (TTS_PROVIDER === 'translate' && hashes[hashKey] === undefined))) {
    hashes[hashKey] = h;
    return 'cached';
  }
  if (exists && hashes[hashKey] === h) {
    return 'cached';
  }
  if (DRY_RUN) {
    return 'pending';
  }

  let finalBuf;
  if (TTS_PROVIDER === 'edge') {
    finalBuf = await fetchEdgeNeuralTTS(text, lang, voiceGender);
  } else if (TTS_PROVIDER === 'azure') {
    finalBuf = await fetchAzureNeuralTTS(text, lang, voiceGender);
  } else if (TTS_PROVIDER === 'google') {
    finalBuf = await fetchGoogleCloudTTS(text, lang);
  } else {
    const chunks = lang === 'fr' ? splitFrenchChunks(text, 170) : splitIntoTTSChunks(text, 170);
    const buffers = [];
    for (const chunk of chunks) {
      const b = await fetchGoogleTTSChunk(chunk, lang);
      buffers.push(b);
    }
    finalBuf = Buffer.concat(buffers);
  }
  fs.writeFileSync(outPath, finalBuf);
  hashes[hashKey] = h;
  return 'generated';
}

async function runEdgeBatch(pendingTasks, concurrency = 4) {
  const pyCode = `
import asyncio, json, os, sys, tempfile
import edge_tts

async def synth_one(sem, task):
    text = task["text"]
    voice = task["voice"]
    out_path = task["outPath"]
    tid = task["id"]
    hash_key = task["hashKey"]
    h = task["hash"]
    for attempt in range(1, 5):
        tmp_path = None
        try:
            async with sem:
                fd, tmp_path = tempfile.mkstemp(prefix=".edge_tts_", suffix=".mp3", dir=os.path.dirname(out_path))
                os.close(fd)
                comm = edge_tts.Communicate(text, voice)
                await comm.save(tmp_path)
            size = os.path.getsize(tmp_path)
            if size < 1024:
                raise RuntimeError(f"edge-tts too small ({size} bytes)")
            os.replace(tmp_path, out_path)
            tmp_path = None
            return {"ok": True, "id": tid, "hashKey": hash_key, "hash": h}
        except Exception as e:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.unlink(tmp_path)
                except OSError:
                    pass
            if attempt < 4:
                await asyncio.sleep(0.8 * attempt)
            else:
                return {"ok": False, "id": tid, "error": str(e)}

async def main():
    payload = json.loads(sys.stdin.read())
    tasks = payload["tasks"]
    conc = payload.get("concurrency", 4)
    sem = asyncio.Semaphore(conc)
    coros = [synth_one(sem, t) for t in tasks]
    for fut in asyncio.as_completed(coros):
        res = await fut
        print(json.dumps(res, ensure_ascii=False), flush=True)

asyncio.run(main())
`;

  const { spawn } = await import('node:child_process');
  return new Promise((resolve, reject) => {
    const child = spawn(EDGE_PYTHON, ['-c', pyCode], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let generated = 0;
    let failed = 0;
    let completed = 0;
    const errors = [];
    let stdoutBuf = '';
    let stderrBuf = '';

    child.stdout.on('data', (chunk) => {
      stdoutBuf += chunk.toString('utf8');
      let nl;
      while ((nl = stdoutBuf.indexOf('\n')) !== -1) {
        const line = stdoutBuf.slice(0, nl).trim();
        stdoutBuf = stdoutBuf.slice(nl + 1);
        if (!line) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.ok) {
            generated++;
            hashes[msg.hashKey] = msg.hash;
          } else {
            failed++;
            errors.push({ id: msg.id, error: msg.error });
          }
          completed++;
          if (completed % 50 === 0) {
            fs.writeFileSync(HASHES_PATH, JSON.stringify(hashes, null, 1));
            console.log(
              `[audio:generate] edge batch ${completed}/${pendingTasks.length} (generated=${generated}, failed=${failed})`
            );
          }
        } catch {
          // ignore non-json stdout
        }
      }
    });

    child.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8');
    });

    child.on('error', reject);
    child.on('close', (code) => {
      fs.writeFileSync(HASHES_PATH, JSON.stringify(hashes, null, 1));
      if (code !== 0 && generated === 0) {
        reject(new Error(`edge-tts batch exited with code ${code}: ${stderrBuf.slice(0, 400)}`));
        return;
      }
      resolve({ generated, failed, errors });
    });

    child.stdin.write(JSON.stringify({ tasks: pendingTasks, concurrency }));
    child.stdin.end();
  });
}

async function runPool(tasks, concurrency = 4) {
  if (TTS_PROVIDER === 'edge' && !DRY_RUN && !SEED_HASHES) {
    let cached = 0;
    const pendingTasks = [];
    for (const task of tasks) {
      const hashKey = path.relative(PUBLIC_DIR, task.outPath);
      const h = hashOf(task.lang, task.text, task.voiceGender);
      const exists = fs.existsSync(task.outPath) && fs.statSync(task.outPath).size > 1024;
      if (exists && hashes[hashKey] === h) {
        cached++;
      } else {
        pendingTasks.push({
          id: task.id,
          text: task.text,
          voice: resolveVoice(task.lang, task.voiceGender),
          outPath: task.outPath,
          hashKey,
          hash: h,
        });
      }
    }
    if (pendingTasks.length === 0) {
      return { generated: 0, cached, pending: 0, failed: 0, errors: [] };
    }
    const batchRes = await runEdgeBatch(pendingTasks, concurrency);
    return {
      generated: batchRes.generated,
      cached,
      pending: 0,
      failed: batchRes.failed,
      errors: batchRes.errors,
    };
  }

  let idx = 0;
  let completed = 0;
  let generated = 0;
  let cached = 0;
  let pending = 0;
  let failed = 0;
  const errors = [];

  async function worker() {
    while (idx < tasks.length) {
      const myIdx = idx++;
      const task = tasks[myIdx];
      try {
        const res = await synthesizeToFile(task.text, task.outPath, task.lang, task.voiceGender);
        if (res === 'generated') generated++;
        else if (res === 'pending') pending++;
        else cached++;
      } catch (err) {
        failed++;
        errors.push({ id: task.id, error: String(err) });
      }
      completed++;
      if (!DRY_RUN && completed % 100 === 0) {
        fs.writeFileSync(HASHES_PATH, JSON.stringify(hashes, null, 1));
        console.log(
          `[audio:generate] progress ${completed}/${tasks.length} (generated=${generated}, cached=${cached}, failed=${failed})`
        );
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return { generated, cached, pending, failed, errors };
}

function cleanOrphanFiles(manifest) {
  const validRelPaths = new Set();
  for (const url of Object.values(manifest.items)) {
    validRelPaths.add(url.replace(/^\/+/, ''));
  }
  for (const url of Object.values(manifest.fr)) {
    validRelPaths.add(url.replace(/^\/+/, ''));
  }
  for (const paras of Object.values(manifest.passages)) {
    for (const sentList of paras) {
      for (const url of sentList) {
        validRelPaths.add(url.replace(/^\/+/, ''));
      }
    }
  }

  let removed = 0;
  for (const dir of [ITEMS_DIR, PASSAGES_DIR, FR_DIR]) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      if (!entry.endsWith('.mp3')) continue;
      const fullPath = path.join(dir, entry);
      const relPath = path.relative(PUBLIC_DIR, fullPath).replace(/\\/g, '/');
      if (!validRelPaths.has(relPath)) {
        fs.unlinkSync(fullPath);
        removed++;
      }
    }
  }

  for (const k of Object.keys(hashes)) {
    if (!validRelPaths.has(k.replace(/\\/g, '/'))) {
      delete hashes[k];
    }
  }

  return removed;
}

const DEFECTIVE_TO_FULL = {
  שלחן: 'שולחן',
  השלחן: 'השולחן',
  בשלחן: 'בשולחן',
  לשלחן: 'לשולחן',
  מדיק: 'מדויק',
  מדיקת: 'מדויקת',
  מלה: 'מילה',
  המלה: 'המילה',
  במלה: 'במילה',
  למלה: 'למילה',
  מלים: 'מילים',
  המלים: 'המילים',
  במלים: 'במילים',
  למלים: 'למילים',
  כתה: 'כיתה',
  הכתה: 'הכיתה',
  בכתה: 'בכיתה',
  לכתה: 'לכיתה',
  ספור: 'סיפור',
  הספור: 'הסיפור',
  בספור: 'בסיפור',
  ספורים: 'סיפורים',
  צפור: 'ציפור',
  הצפור: 'הציפור',
  נקוד: 'ניקוד',
  הנקוד: 'הניקוד',
  בנקוד: 'בניקוד',
  סדור: 'סידור',
  הסדור: 'הסידור',
  בסדור: 'בסידור',
  שעור: 'שיעור',
  השעור: 'השיעור',
  בשעור: 'בשיעור',
  לשעור: 'לשיעור',
  שעורים: 'שיעורים',
  דבור: 'דיבור',
  למוד: 'לימוד',
  הלמוד: 'הלימוד',
  זכרון: 'זיכרון',
  סמן: 'סימן',
  הסמן: 'הסימן',
  סמנים: 'סימנים',
  אפלו: 'אפילו',
  כלם: 'כולם',
  כלנו: 'כולנו',
  סכה: 'סוכה',
  הסכה: 'הסוכה',
  בסכה: 'בסוכה',
  סכות: 'סוכות',
  בסכות: 'בסוכות',
  חנכה: 'חנוכה',
  בחנכה: 'בחנוכה',
  לחנכה: 'לחנוכה',
  דכיפת: 'דוכיפת',
  הדכיפת: 'הדוכיפת',
  נקדה: 'נקודה',
  נקדות: 'נקודות',
};

function toPlainFullHebrew(text) {
  if (!text) return '';
  // 1. Convert kubutz (\u05BB) on a consonant to vav (ktiv male) before stripping nikud
  let out = text.replace(/([\u05D0-\u05EA][\u0591-\u05BA\u05BC-\u05C7]*)\u05BB([\u0591-\u05C7]*)(?!ו)/g, '$1ו$2');
  // 2. Strip all Hebrew cantillation & nikud marks
  out = out.replace(/[\u0591-\u05C7]/g, '');
  // 3. Convert remaining common defective spellings to full spelling
  out = out.replace(/(?<![\u05D0-\u05EA])([\u05D0-\u05EA]+)(?![\u05D0-\u05EA])/g, (word) => {
    return DEFECTIVE_TO_FULL[word] ?? word;
  });
  return out;
}

async function main() {
  const tasks = [];
  const manifest = { items: {}, passages: {}, fr: {} };

  const addItem = (id, text, voiceGender = 'female', { plain = false } = {}) => {
    const overridden = applyItemSpeechOverride(id, text);
    const prepared = plain ? toPlainFullHebrew(overridden) : overridden;
    const clean = normalizeHebrewForTTS(prepared);
    if (!clean) return;
    const fileName = `${id}.mp3`;
    const outPath = path.join(ITEMS_DIR, fileName);
    manifest.items[id] = `/audio/items/${fileName}`;
    tasks.push({ id, text: clean, outPath, lang: 'he', voiceGender });
  };

  const addFrench = (key, textFr) => {
    if (!textFr) return;
    const clean = normalizeFrenchForTTS(textFr);
    if (!clean) return;
    const fileName = `${key}.mp3`;
    const outPath = path.join(FR_DIR, fileName);
    manifest.fr[key] = `/audio/fr/${fileName}`;
    tasks.push({ id: `fr_${key}`, text: clean, outPath, lang: 'fr', voiceGender: 'female' });
  };

  // 1. Chumash Vocab
  for (const w of CHUMASH_VOCAB) {
    addItem(w.id, w.speechText || w.textNikud);
    addItem(`${w.id}_ex`, w.examplePlain || w.exampleNikud, 'female', { plain: true });
    addFrench(w.id, w.meaningFr);
  }

  // 2. Core Vocab
  for (const v of VOCAB_BANK) {
    addItem(v.id, v.speechText || v.textNikud);
    addItem(`${v.id}_ex`, v.examplePlain || v.exampleNikud, 'female', { plain: true });
    addFrench(v.id, v.meaningFr);
  }

  // 3. Reading Detective
  for (const r of READING_DETECTIVE_BANK) {
    addItem(r.id, r.speechText || r.targetNikud);
    const detSent = (r.sentencePlain || r.sentenceNikud).replace('___', r.targetPlain || r.targetNikud);
    addItem(`${r.id}_sent`, detSent, 'female', { plain: true });
    addFrench(r.id, r.meaningFr);
    addFrench(`${r.id}_tip`, r.tipFr);
  }

  // 4. Sentence Architect
  for (const s of SENTENCE_BANK) {
    addItem(s.id, s.targetSentencePlain || s.speechText || s.targetSentenceNikud, 'female', { plain: true });
    addFrench(s.id, s.explanationFr);
  }

  // 5. All Active Passages (CORE_PASSAGES + YEAR_LONG_PASSAGES)
  for (const p of PASSAGES_BANK) {
    addItem(`${p.id}_title`, p.titlePlain || p.titleNikud, 'female', { plain: true });
    const pSentences = [];
    p.paragraphsNikud.forEach((para, pIdx) => {
      const sentsNikud = splitSentences(para);
      const sentsPlain = p.paragraphsPlain?.[pIdx] ? splitSentences(p.paragraphsPlain[pIdx]) : [];
      const usePlainSents = sentsPlain.length === sentsNikud.length;
      const sentUrls = [];
      sentsNikud.forEach((sent, sIdx) => {
        const sentId = `${p.id}_p${pIdx}_s${sIdx}`;
        const fileName = `${sentId}.mp3`;
        const outPath = path.join(PASSAGES_DIR, fileName);
        sentUrls.push(`/audio/passages/${fileName}`);
        const rawSent = usePlainSents ? sentsPlain[sIdx] : sent;
        const overridden = applyItemSpeechOverride(sentId, rawSent);
        tasks.push({
          id: sentId,
          text: normalizeHebrewForTTS(toPlainFullHebrew(overridden)),
          outPath,
          lang: 'he',
          voiceGender: 'female',
        });
      });
      pSentences.push(sentUrls);
    });
    manifest.passages[p.id] = pSentences;

    if (p.translationFr) {
      addFrench(`${p.id}_full`, p.translationFr);
    }

    for (const q of p.questions) {
      if (q.promptFr) {
        addFrench(q.frKey || `${p.id}_${q.id}`, q.promptFr);
      }
    }

    for (let gi = 0; gi < p.glossary.length; gi++) {
      const g = p.glossary[gi];
      addItem(`${p.id}_g${gi}`, g.nikud || g.word);
      addFrench(`${p.id}_g${gi}`, g.fr);
    }
  }

  // 6. Ulpan Bonus Curriculum (Hebrew + French spoken audio)
  for (const ab of ULPAN_ALEFBET) {
    addItem(ab.id, ab.speechHe);
    addFrench(ab.id, ab.speechFr);
  }
  for (const nk of ULPAN_NIKKUD_SYLLABLES) {
    addItem(nk.id, nk.speechHe);
    addFrench(nk.id, nk.speechFr);
  }
  for (const sv of ULPAN_SURVIVAL_SPOKEN) {
    addItem(sv.id, sv.speechHe, 'female', { plain: true });
    addFrench(sv.id, sv.speechFr);
  }
  for (const mb of ULPAN_MEANING_BRIDGE) {
    addItem(mb.id, mb.speechHe, 'female', { plain: mb.mode === 'scene' });
    addFrench(mb.id, mb.speechFr);
  }

  // Placement spoken French check & non-spoiler question prompts + UI French prompts
  addFrench('pq_intro_fr', 'Est-ce que tu sais lire le français, ou est-ce que tu le comprends surtout à l’oral ?');
  addFrench('pq_basic_fr', 'Lis les trois mots écrits en hébreu et choisis celui qui correspond à l’image de la maison.');
  addFrench('pq_q1_fr', 'Choisis le mot hébreu écrit qui désigne la boisson blanche du matin.');
  addFrench('pq_q2_fr', 'Lequel de ces mots écrits en hébreu signifie de l’intérieur de la classe ?');
  addFrench('pq_q3_fr', 'Dans quoi écrivent les élèves en classe ? Lis et choisis le bon mot.');
  addFrench('pq_q4_fr', 'Choisis la phrase écrite avec le bon accord pour le mot soleil en hébreu.');
  addFrench('pq_q5_fr', 'Lis le court texte hébreu et indique pourquoi on remercie pour la pluie.');
  addFrench('pq_q6_fr', 'Lis la phrase sur les cigognes et choisis l’avantage du vol plané.');
  addFrench('pq_q7_fr', 'Laquelle de ces phrases écrites en hébreu est correctement formulée ?');
  addFrench('pq_q8_fr', 'Comment dit-on naturellement en hébreu qu’on prend le bus le matin ?');
  addFrench(
    'exit_confirm_fr',
    'Veux-tu vraiment quitter l’application ? Ne t’inquiète pas, tout ton travail est enregistré automatiquement et tu reprendras exactement au même endroit.'
  );
  addFrench(
    'fr_try_first_prompt',
    'Est-ce que tu as d’abord essayé de lire tout seul en hébreu sans comprendre ?'
  );

  // Rashi Club Hero Card Intros (male voice for the boys of Rashi Club)
  const rashiHeroTracks = [
    { id: 'rashi-dani', he: 'דָּנִי הַבַּלָּשׁ. בְּכָל מִלָּה מִסְתַּתֵּר סוֹד — בּוֹאוּ נִמְצָא אוֹתוֹ!', fr: 'Dans chaque mot se cache un secret — trouvons-le ensemble !' },
    { id: 'rashi-yosef', he: 'יוֹסֵף הַנַּגָּן. כְּשֶׁשָּׁרִים בְּשִׂמְחָה, הָעִבְרִית נִכְנֶסֶת לַלֵּב!', fr: 'Quand on chante avec joie, l’hébreu reste gravé dans le cœur !' },
    { id: 'rashi-yehuda', he: 'יְהוּדָה הַסַּיָּר. עִם מַצְפֵּן טוֹב וְעִבְרִית בְּרוּרָה לֹא הוֹלְכִים לְאִבּוּד!', fr: 'Avec une bonne boussole et un bel hébreu, on ne se perd jamais !' },
    { id: 'rashi-shmuel', he: 'שְׁמוּאֵל הַסּוֹפֵר. אוֹת אַחַת שֶׁל תּוֹרָה מְאִירָה אֶת כָּל הַיּוֹם!', fr: 'Une seule lettre de Torah illumine toute la journée !' },
    { id: 'rashi-ariel', he: 'אֲרִיאֵל הַמַּמְצִיא. כְּשֶׁמְּחַבְּרִים מִלָּה לְמִלָּה בְּדִיּוּק — הַמְּכוֹנָה עוֹבֶדֶת!', fr: 'Quand chaque mot est à sa place, toute la phrase s’allume !' },
    { id: 'rashi-eitan', he: 'אֵיתָן שׁוֹמֵר הַגְּנִיזָה. יַחַד, כָּל חֲבוּרַת רַשִׁ״י פּוֹתֶרֶת כָּל תַּעֲלוּמָה!', fr: 'Ensemble, le club Rashi résout même les plus grands mystères !' },
  ];
  for (const h of rashiHeroTracks) {
    addItem(h.id, h.he, 'male', { plain: true });
    addFrench(h.id, h.fr);
  }

  // 7. Rashi Club Comic Panels (all active episodes × 3 panels, male Hebrew voice for boys' club)
  for (const ep of RASHI_EPISODES) {
    ep.panels.forEach((panel, pIdx) => {
      addItem(`${ep.id}_p${pIdx}`, panel.bubbleNikud, 'male', { plain: true });
      if (panel.hintFr) {
        addFrench(`${ep.id}_p${pIdx}`, panel.hintFr);
      }
    });
  }

  if (SEED_HASHES) {
    for (const t of tasks) {
      const k = path.relative(PUBLIC_DIR, t.outPath);
      if (fs.existsSync(t.outPath)) hashes[k] = hashOf(t.lang, t.text, t.voiceGender);
    }
    fs.writeFileSync(HASHES_PATH, JSON.stringify(hashes, null, 1));
    console.log(`Seeded ${Object.keys(hashes).length} hashes (provider: ${TTS_PROVIDER}).`);
    return;
  }

  const concurrency = 4;
  console.log(
    `[audio:generate] provider=${TTS_PROVIDER} (he=${resolveVoice('he', 'female')}, he-male=${resolveVoice('he', 'male')}, fr=${resolveVoice('fr')})${DRY_RUN ? ' (DRY RUN)' : ''} | total tasks=${tasks.length} | passages=${Object.keys(manifest.passages).length} | items=${Object.keys(manifest.items).length} | fr=${Object.keys(manifest.fr).length}`
  );
  const summary = await runPool(tasks, concurrency);
  console.log('TTS summary:', summary);

  if (DRY_RUN) {
    return;
  }

  if (summary.failed > 0) {
    console.error('Errors:', summary.errors.slice(0, 10));
    if (summary.failed / tasks.length > 0.05) {
      process.exit(1);
    }
  }

  const orphansRemoved = cleanOrphanFiles(manifest);
  fs.writeFileSync(HASHES_PATH, JSON.stringify(hashes, null, 1));
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  console.log(
    `Saved manifest to ${MANIFEST_PATH} (passages: ${Object.keys(manifest.passages).length}, items: ${Object.keys(manifest.items).length}, fr: ${Object.keys(manifest.fr).length}, orphansRemoved: ${orphansRemoved})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
