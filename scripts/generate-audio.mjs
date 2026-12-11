import fs from 'node:fs';
import path from 'node:path';
import { CHUMASH_VOCAB } from '../src/data/chumashVocab.ts';
import { VOCAB_BANK } from '../src/data/vocabBank.ts';
import { READING_DETECTIVE_BANK } from '../src/data/readingDetectiveBank.ts';
import { SENTENCE_BANK } from '../src/data/sentenceBank.ts';
import { PASSAGES_BANK } from '../src/data/passagesBank.ts';
import {
  ULPAN_ALEFBET,
  ULPAN_MEANING_BRIDGE,
  ULPAN_NIKKUD_SYLLABLES,
  ULPAN_SURVIVAL_SPOKEN,
} from '../src/data/ulpanBank.ts';
import { splitSentences, splitIntoTTSChunks, cleanHebrewForTTS } from '../src/utils/hebrewText.ts';
import crypto from 'node:crypto';
import { applyItemSpeechOverride } from '../src/data/pronunciationOverrides.ts';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const ITEMS_DIR = path.join(PUBLIC_DIR, 'audio', 'items');
const PASSAGES_DIR = path.join(PUBLIC_DIR, 'audio', 'passages');
const FR_DIR = path.join(PUBLIC_DIR, 'audio', 'fr');
const MANIFEST_PATH = path.join(PUBLIC_DIR, 'audio', 'manifest.json');
// Hash store: remembers which text each MP3 was generated from, so that after editing
// src/data/pronunciationOverrides.ts only the affected files are re-synthesized.
// Run `npm run audio:generate -- --seed-hashes` once to baseline existing files.
const HASHES_PATH = path.resolve(process.cwd(), 'scripts', 'tts-hashes.json');
const SEED_HASHES = process.argv.includes('--seed-hashes');
const hashes = fs.existsSync(HASHES_PATH) ? JSON.parse(fs.readFileSync(HASHES_PATH, 'utf8')) : {};
const hashOf = (lang, text) => crypto.createHash('sha1').update(`${lang}|${text}`).digest('hex');

fs.mkdirSync(ITEMS_DIR, { recursive: true });
fs.mkdirSync(PASSAGES_DIR, { recursive: true });
fs.mkdirSync(FR_DIR, { recursive: true });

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

async function synthesizeToFile(text, outPath, lang = 'he') {
  const hashKey = path.relative(PUBLIC_DIR, outPath);
  const h = hashOf(lang, text);
  const exists = fs.existsSync(outPath) && fs.statSync(outPath).size > 800;
  if (exists && (SEED_HASHES || hashes[hashKey] === undefined)) {
    hashes[hashKey] = h;
    return 'cached';
  }
  if (exists && hashes[hashKey] === h) {
    return 'cached';
  }
  const chunks = lang === 'fr' ? splitFrenchChunks(text, 170) : splitIntoTTSChunks(text, 170);
  const buffers = [];
  for (const chunk of chunks) {
    const b = await fetchGoogleTTSChunk(chunk, lang);
    buffers.push(b);
  }
  const finalBuf = Buffer.concat(buffers);
  fs.writeFileSync(outPath, finalBuf);
  hashes[hashKey] = h;
  return 'generated';
}

async function runPool(tasks, concurrency = 4) {
  let idx = 0;
  let generated = 0;
  let cached = 0;
  let failed = 0;
  const errors = [];

  async function worker() {
    while (idx < tasks.length) {
      const myIdx = idx++;
      const task = tasks[myIdx];
      try {
        const res = await synthesizeToFile(task.text, task.outPath, task.lang);
        if (res === 'generated') generated++;
        else cached++;
      } catch (err) {
        failed++;
        errors.push({ id: task.id, error: String(err) });
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return { generated, cached, failed, errors };
}

async function main() {
  const tasks = [];
  const manifest = { items: {}, passages: {}, fr: {} };

  const addItem = (id, text) => {
    const fileName = `${id}.mp3`;
    const outPath = path.join(ITEMS_DIR, fileName);
    manifest.items[id] = `/audio/items/${fileName}`;
    tasks.push({ id, text: cleanHebrewForTTS(applyItemSpeechOverride(id, text)), outPath, lang: 'he' });
  };

  const addFrench = (key, textFr) => {
    if (!textFr || !textFr.trim()) return;
    const fileName = `${key}.mp3`;
    const outPath = path.join(FR_DIR, fileName);
    manifest.fr[key] = `/audio/fr/${fileName}`;
    tasks.push({ id: `fr_${key}`, text: textFr.trim(), outPath, lang: 'fr' });
  };

  // 1. Chumash Vocab
  for (const w of CHUMASH_VOCAB) {
    addItem(w.id, w.speechText || w.textNikud);
    addItem(`${w.id}_ex`, w.exampleNikud);
    addFrench(w.id, w.meaningFr);
  }

  // 2. Core Vocab
  for (const v of VOCAB_BANK) {
    addItem(v.id, v.speechText || v.textNikud);
    addItem(`${v.id}_ex`, v.exampleNikud);
    addFrench(v.id, v.meaningFr);
  }

  // 3. Reading Detective
  for (const r of READING_DETECTIVE_BANK) {
    addItem(r.id, r.speechText || r.targetNikud);
    addItem(`${r.id}_sent`, r.sentenceNikud.replace('___', r.targetNikud));
    addFrench(r.id, r.meaningFr);
    addFrench(`${r.id}_tip`, r.tipFr);
  }

  // 4. Sentence Architect
  for (const s of SENTENCE_BANK) {
    addItem(s.id, s.speechText || s.targetSentenceNikud);
    addFrench(s.id, s.explanationFr);
  }

  // 5. Passages
  for (const p of PASSAGES_BANK) {
    addItem(`${p.id}_title`, p.titleNikud);
    const pSentences = [];
    p.paragraphsNikud.forEach((para, pIdx) => {
      const sents = splitSentences(para);
      const sentUrls = [];
      sents.forEach((sent, sIdx) => {
        const fileName = `${p.id}_p${pIdx}_s${sIdx}.mp3`;
        const outPath = path.join(PASSAGES_DIR, fileName);
        sentUrls.push(`/audio/passages/${fileName}`);
        tasks.push({ id: `${p.id}_p${pIdx}_s${sIdx}`, text: cleanHebrewForTTS(applyItemSpeechOverride(`${p.id}_p${pIdx}_s${sIdx}`, sent)), outPath, lang: 'he' });
      });
      pSentences.push(sentUrls);
    });
    manifest.passages[p.id] = pSentences;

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
    addItem(sv.id, sv.speechHe);
    addFrench(sv.id, sv.speechFr);
  }
  for (const mb of ULPAN_MEANING_BRIDGE) {
    addItem(mb.id, mb.speechHe);
    addFrench(mb.id, mb.speechFr);
  }

  // Placement spoken French check & non-spoiler question prompts + exit confirmation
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

  // Rashi Club Hero Card Intros (Hebrew + French)
  const rashiHeroTracks = [
    { id: 'rashi-dani', he: 'דָּנִי הַבַּלָּשׁ. בְּכָל מִלָּה מִסְתַּתֵּר סוֹד — בּוֹאוּ נִמְצָא אוֹתוֹ!', fr: 'Dans chaque mot se cache un secret — trouvons-le ensemble !' },
    { id: 'rashi-yosef', he: 'יוֹסֵף הַנַּגָּן. כְּשֶׁשָּׁרִים בְּשִׂמְחָה, הָעִבְרִית נִכְנֶסֶת לַלֵּב!', fr: 'Quand on chante avec joie, l’hébreu reste gravé dans le cœur !' },
    { id: 'rashi-yehuda', he: 'יְהוּדָה הַסַּיָּר. עִם מַצְפֵּן טוֹב וְעִבְרִית בְּרוּרָה לֹא הוֹלְכִים לְאִבּוּד!', fr: 'Avec une bonne boussole et un bel hébreu, on ne se perd jamais !' },
    { id: 'rashi-shmuel', he: 'שְׁמוּאֵל הַסּוֹפֵר. אוֹת אַחַת שֶׁל תּוֹרָה מְאִירָה אֶת כָּל הַיּוֹם!', fr: 'Une seule lettre de Torah illumine toute la journée !' },
    { id: 'rashi-ariel', he: 'אֲרִיאֵל הַמַּמְצִיא. כְּשֶׁמְּחַבְּרִים מִלָּה לְמִלָּה בְּדִיּוּק — הַמְּכוֹנָה עוֹבֶדֶת!', fr: 'Quand chaque mot est à sa place, toute la phrase s’allume !' },
    { id: 'rashi-eitan', he: 'אֵיתָן שׁוֹמֵר הַגְּנִיזָה. יַחַד, כָּל חֲבוּרַת רַשִׁ״י פּוֹתֶרֶת כָּל תַּעֲלוּמָה!', fr: 'Ensemble, le club Rashi résout même les plus grands mystères !' },
  ];
  for (const h of rashiHeroTracks) {
    addItem(h.id, h.he);
    addFrench(h.id, h.fr);
  }

  if (SEED_HASHES) {
    // Seed mode: only record hashes of existing files, never call the network.
    for (const t of tasks) {
      const k = path.relative(PUBLIC_DIR, t.outPath);
      if (fs.existsSync(t.outPath)) hashes[k] = hashOf(t.lang, t.text);
    }
    fs.writeFileSync(HASHES_PATH, JSON.stringify(hashes, null, 1));
    console.log(`Seeded ${Object.keys(hashes).length} hashes.`);
    return;
  }

  console.log(`Starting Hebrew + French TTS MP3 generation for ${tasks.length} tracks...`);
  const summary = await runPool(tasks, 4);
  console.log('TTS summary:', summary);

  if (summary.failed > 0) {
    console.error('Errors:', summary.errors.slice(0, 10));
    if (summary.failed / tasks.length > 0.05) {
      process.exit(1);
    }
  }

  fs.writeFileSync(HASHES_PATH, JSON.stringify(hashes, null, 1));
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  console.log(`Saved manifest to ${MANIFEST_PATH} (items: ${Object.keys(manifest.items).length}, fr: ${Object.keys(manifest.fr).length})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
