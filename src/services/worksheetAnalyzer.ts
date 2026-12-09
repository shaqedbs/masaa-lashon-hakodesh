import type { WorksheetVocabEntry } from '../types/models';
import { CHUMASH_VOCAB } from '../data/chumashVocab';
import { VOCAB_BANK } from '../data/vocabBank';
import { READING_DETECTIVE_BANK } from '../data/readingDetectiveBank';
import { stripNikud } from '../utils/hebrewText';

const COMMON_ULPAN_DICT: Record<
  string,
  { nikud: string; meaningHe: string; meaningFr: string; emoji: string; similar: string[] }
> = {
  שלום: { nikud: 'שָׁלוֹם', meaningHe: 'ברכת פגישה ופרידה / שקט ושלווה', meaningFr: 'Bonjour / Paix', emoji: '👋', similar: ['שֻׁלְחָן', 'שָׁמַיִם', 'חֲלוֹם'] },
  בוקר: { nikud: 'בֹּקֶר', meaningHe: 'השעות הראשונות של היום', meaningFr: 'Matin', emoji: '🌅', similar: ['בַּיִת', 'בָּחוּר', 'קֹר'] },
  לילה: { nikud: 'לַיְלָה', meaningHe: 'זמן החושך והשינה', meaningFr: 'Nuit', emoji: '🌙', similar: ['לֶחֶם', 'לִמּוּד', 'עַלְיָה'] },
  בית: { nikud: 'בַּיִת', meaningHe: 'המקום שבו גרים עם המשפחה', meaningFr: 'Maison', emoji: '🏠', similar: ['בֹּקֶר', 'זַיִת', 'כִּתָּה'] },
  ספר: { nikud: 'סֵפֶר', meaningHe: 'ספר לקריאה וללימוד', meaningFr: 'Livre', emoji: '📖', similar: ['סַפָּר', 'סִפּוּר', 'מִסְפָּר'] },
  מחברת: { nikud: 'מַחְבֶּרֶת', meaningHe: 'דפים כרוכים לכתיבה בכיתה', meaningFr: 'Cahier', emoji: '📓', similar: ['מִלָּה', 'מַכְתָּב', 'חָבֵר'] },
  עפרון: { nikud: 'עִפָּרוֹן', meaningHe: 'כלי לכתיבה ולציור שאפשר למחוק', meaningFr: 'Crayon', emoji: '✏️', similar: ['עָנָן', 'אֲרוֹן', 'כִּסֵּא'] },
  עיפרון: { nikud: 'עִפָּרוֹן', meaningHe: 'כלי לכתיבה ולציור שאפשר למחוק', meaningFr: 'Crayon', emoji: '✏️', similar: ['עָנָן', 'אֲרוֹן', 'כִּסֵּא'] },
  כיתה: { nikud: 'כִּתָּה', meaningHe: 'החדר בבית הספר שבו לומדים', meaningFr: 'Classe', emoji: '🏫', similar: ['כִּסֵּא', 'מִטָּה', 'תּוֹרָה'] },
  תלמיד: { nikud: 'תַּלְמִיד', meaningHe: 'ילד שלומד בבית הספר', meaningFr: 'Élève', emoji: '🎒', similar: ['תּוֹרָה', 'לִמּוּד', 'לְמַעְלָה'] },
  מורה: { nikud: 'מוֹרֶה', meaningHe: 'מי שמלמד את התלמידים בכיתה', meaningFr: 'Enseignant(e)', emoji: '👨‍🏫', similar: ['תּוֹרָה', 'אוֹר', 'מוֹרָה'] },
  חבר: { nikud: 'חָבֵר', meaningHe: 'ילד או ילדה שאוהבים לשחק ולעזור יחד', meaningFr: 'Ami', emoji: '🤝', similar: ['חֶדֶר', 'חָלָב', 'כְּבָר'] },
  שולחן: { nikud: 'שֻׁלְחָן', meaningHe: 'רהיט שלומדים ואוכלים עליו', meaningFr: 'Table', emoji: '🪵', similar: ['שָׁלוֹם', 'חַלּוֹן', 'שֶׁמֶשׁ'] },
  כיסא: { nikud: 'כִּסֵּא', meaningHe: 'רהיט שיושבים עליו בכיתה', meaningFr: 'Chaise', emoji: '🪑', similar: ['כִּתָּה', 'סֵפֶר', 'כּוֹס'] },
  חלון: { nikud: 'חַלּוֹן', meaningHe: 'פתח בקיר שמכניס אור ואוויר', meaningFr: 'Fenêtre', emoji: '🪟', similar: ['חֲלוֹם', 'שֻׁלְחָן', 'וִילוֹן'] },
  דלת: { nikud: 'דֶּלֶת', meaningHe: 'הפתח שדרכו נכנסים לחדר', meaningFr: 'Porte', emoji: '🚪', similar: ['דְּלִי', 'תֵּל', 'שֶׁלֶט'] },
  תיק: { nikud: 'תִּיק', meaningHe: 'ילקוט לשאת בו ספרים ומחברות', meaningFr: 'Cartable', emoji: '🎒', similar: ['תַּלְמִיד', 'שִׁיר', 'קִיר'] },
  מים: { nikud: 'מַיִם', meaningHe: 'משקה טבעי ששותים כל יום', meaningFr: 'Eau', emoji: '💧', similar: ['שָׁמַיִם', 'יָם', 'יוֹם'] },
  לחם: { nikud: 'לֶחֶם', meaningHe: 'מאפה יומיומי שמברכים עליו המוציא', meaningFr: 'Pain', emoji: '🍞', similar: ['לַיְלָה', 'חָם', 'חֲלוֹם'] },
  חלב: { nikud: 'חָלָב', meaningHe: 'משקה לבן שיוצרים ממנו גבינה', meaningFr: 'Lait', emoji: '🥛', similar: ['כֶּלֶב', 'חֵלֶב', 'לֵב'] },
  תפוח: { nikud: 'תַּפּוּחַ', meaningHe: 'פרי עץ מתוק ופריך', meaningFr: 'Pomme', emoji: '🍎', similar: ['תָּמָר', 'רוּחַ', 'פָּתוּחַ'] },
  גשם: { nikud: 'גֶּשֶׁם', meaningHe: 'טיפות מים היורדות מהעננים בחורף', meaningFr: 'Pluie', emoji: '🌧️', similar: ['שֶׁמֶשׁ', 'שֵׁם', 'עֵץ'] },
  שמש: { nikud: 'שֶׁמֶשׁ', meaningHe: 'הכוכב המאיר ומחמם אותנו ביום', meaningFr: 'Soleil', emoji: '☀️', similar: ['שָׁמַיִם', 'גֶּשֶׁם', 'אֵשׁ'] },
  חג: { nikud: 'חַג', meaningHe: 'יום טוב ושמח בשנה היהודית', meaningFr: 'Fête', emoji: '🎉', similar: ['חֹרֶף', 'מִנְהָג', 'נֵר'] },
  שבת: { nikud: 'שַׁבָּת', meaningHe: 'יום המנוחה והקדושה השביעי בשבוע', meaningFr: 'Chabbat', emoji: '🕯️', similar: ['בַּיִת', 'חַג', 'טוֹב'] },
  ציפור: { nikud: 'צִפּוֹר', meaningHe: 'חיה בעלת כנפיים שעפה בשמיים', meaningFr: 'Oiseau', emoji: '🐦', similar: ['סִפּוּר', 'פְּרִי', 'אוֹר'] },
  פרח: { nikud: 'פֶּרַח', meaningHe: 'צמח צבעוני בעל ריח נעים', meaningFr: 'Fleur', emoji: '🌸', similar: ['פְּרִי', 'רוּחַ', 'שָׂמֵחַ'] },
  עץ: { nikud: 'עֵץ', meaningHe: 'צמח גבוה בעל גזע, ענפים ועלים', meaningFr: 'Arbre', emoji: '🌳', similar: ['עָלֶה', 'אֶרֶץ', 'קַיִץ'] },
  משפחה: { nikud: 'מִשְׁפָּחָה', meaningHe: 'הורים, אחים, סבא וסבתא', meaningFr: 'Famille', emoji: '👨‍👩‍👧‍👦', similar: ['שִׂמְחָה', 'בְּרָכָה', 'שָׁלוֹם'] },
  תודה: { nikud: 'תּוֹדָה', meaningHe: 'מילת הכרת הטוב והודיה', meaningFr: 'Merci', emoji: '🙏', similar: ['תּוֹרָה', 'טוֹבָה', 'מִדָּה'] },
};

const STOP_WORDS = new Set([
  'את', 'של', 'על', 'אל', 'מן', 'עם', 'או', 'גם', 'כי', 'אם', 'לא', 'כן', 'זה', 'זו', 'זאת',
  'אלה', 'הוא', 'היא', 'הם', 'אני', 'אתה', 'אנחנו', 'יש', 'אין', 'כל', 'רק', 'עוד', 'לפי',
  'דף', 'עבודה', 'שם', 'תאריך', 'כיתה', 'משימה', 'שאלה', 'הקף', 'כתוב', 'קרא', 'מלא', 'בחר',
]);

function normalizeKey(w: string): string {
  return stripNikud(w).replace(/["'״׳]/g, '').trim();
}

export function analyzeHebrewWorksheetText(
  rawText: string,
  titleHint = 'דף עבודה'
): { detectedLetters: string[]; items: WorksheetVocabEntry[] } {
  // Build fast lookup from Chumash + Core Vocab + Reading Detective + Dictionary
  const lookup = new Map<
    string,
    { nikud: string; meaningHe: string; meaningFr?: string; emoji: string; similar: string[] }
  >();

  for (const [k, v] of Object.entries(COMMON_ULPAN_DICT)) {
    lookup.set(k, v);
  }
  for (const w of CHUMASH_VOCAB) {
    const plain = normalizeKey(w.textPlain || w.textNikud);
    if (!lookup.has(plain)) {
      lookup.set(plain, {
        nikud: w.textNikud,
        meaningHe: w.meaningHe,
        meaningFr: w.meaningFr,
        emoji: '📜',
        similar: [],
      });
    }
  }
  for (const v of VOCAB_BANK) {
    const plain = normalizeKey(v.textPlain || v.textNikud);
    if (!lookup.has(plain)) {
      lookup.set(plain, {
        nikud: v.textNikud,
        meaningHe: v.meaningHe,
        meaningFr: v.meaningFr,
        emoji: '📘',
        similar: [],
      });
    }
  }
  for (const r of READING_DETECTIVE_BANK) {
    const plain = normalizeKey(r.targetPlain || r.targetNikud);
    if (!lookup.has(plain)) {
      lookup.set(plain, {
        nikud: r.targetNikud,
        meaningHe: r.meaningHe,
        meaningFr: r.meaningFr,
        emoji: '🔎',
        similar: r.distractorsNikud.filter((o) => o !== r.targetNikud).slice(0, 3),
      });
    }
  }

  // Extract Hebrew tokens from text (preserving niqqud if teacher wrote vocalized text)
  const rawTokens = rawText.match(/[\u0590-\u05FF]+/g) || [];
  const tokenMap = new Map<string, { display: string; count: number }>();

  for (const tok of rawTokens) {
    const plain = normalizeKey(tok);
    if (plain.length < 2 || STOP_WORDS.has(plain)) continue;
    const prev = tokenMap.get(plain);
    const hasNikud = /[\u0591-\u05C7]/.test(tok);
    if (!prev) {
      tokenMap.set(plain, { display: tok, count: 1 });
    } else {
      tokenMap.set(plain, {
        display: hasNikud ? tok : prev.display,
        count: prev.count + 1,
      });
    }
  }

  // Letter frequency count for focus letters
  const letterCounts = new Map<string, number>();
  for (const ch of stripNikud(rawText)) {
    if (ch >= 'א' && ch <= 'ת') {
      letterCounts.set(ch, (letterCounts.get(ch) || 0) + 1);
    }
  }
  const detectedLetters = Array.from(letterCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([ch]) => ch);

  const allPlainKeys = Array.from(lookup.keys());

  const items: WorksheetVocabEntry[] = Array.from(tokenMap.entries())
    .sort((a, b) => {
      // Prioritize words found in curriculum/dictionary first, then higher frequency
      const aKnown = lookup.has(a[0]) ? 1 : 0;
      const bKnown = lookup.has(b[0]) ? 1 : 0;
      if (aKnown !== bKnown) return bKnown - aKnown;
      return b[1].count - a[1].count;
    })
    .slice(0, 12)
    .map(([plain, info], idx) => {
      const known = lookup.get(plain);
      const nikudWord = known?.nikud || info.display;

      // Auto-discover similar practice words (by initial letter / shared letters)
      const baseSimilar = known?.similar?.length
        ? known.similar
        : allPlainKeys
            .filter((k) => k !== plain && (k[0] === plain[0] || k[k.length - 1] === plain[plain.length - 1]))
            .slice(0, 3)
            .map((k) => lookup.get(k)!.nikud);

      return {
        id: `ws-item-${Date.now()}-${idx}`,
        wordNikud: nikudWord,
        wordPlain: plain,
        meaningHe:
          known?.meaningHe ||
          `מילה חשובה מדף העבודה "${titleHint}" (אות פותחת: ${plain[0]})`,
        meaningFr: known?.meaningFr,
        emoji: known?.emoji || ['🌟', '📘', '✏️', '💡', '🎯'][idx % 5],
        similarWords: baseSimilar.length > 0 ? baseSimilar : ['שָׁלוֹם', 'סֵפֶר', 'בַּיִת'],
        sampleSentenceHe: `בַּדַּף לָמַדְנוּ אֶת הַמִּלָּה "___".`,
      };
    });

  return { detectedLetters, items };
}

function readUint16LE(view: DataView, offset: number): number {
  return view.getUint16(offset, true);
}

function readUint32LE(view: DataView, offset: number): number {
  return view.getUint32(offset, true);
}

/**
 * Pure browser ZIP + DecompressionStream reader to extract word/document.xml text from .docx files
 */
export async function extractTextFromDocx(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);

  let offset = 0;
  let xmlBytes: Uint8Array | null = null;

  while (offset + 30 <= bytes.length) {
    const sig = readUint32LE(view, offset);
    if (sig !== 0x04034b50) break;

    const flags = readUint16LE(view, offset + 6);
    const method = readUint16LE(view, offset + 8);
    let compSize = readUint32LE(view, offset + 18);
    const nameLen = readUint16LE(view, offset + 26);
    const extraLen = readUint16LE(view, offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const fileName = new TextDecoder().decode(bytes.subarray(nameStart, nameStart + nameLen));

    // Handle streaming data descriptor if compSize is 0
    if ((flags & 0x08) !== 0 && compSize === 0) {
      let scan = dataStart;
      while (scan + 16 < bytes.length) {
        if (readUint32LE(view, scan) === 0x08074b50) {
          compSize = readUint32LE(view, scan + 8);
          break;
        }
        scan++;
      }
    }

    const compressed = bytes.subarray(dataStart, dataStart + compSize);
    if (fileName === 'word/document.xml') {
      if (method === 0) {
        xmlBytes = compressed;
      } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const stream = new Blob([compressed]).stream().pipeThrough(ds);
        const decompressed = await new Response(stream).arrayBuffer();
        xmlBytes = new Uint8Array(decompressed);
      }
      break;
    }

    offset = dataStart + compSize + ((flags & 0x08) !== 0 ? 16 : 0);
  }

  if (!xmlBytes) {
    throw new Error('לא נמצא תוכן טקסט בתוך קובץ ה-Word (.docx).');
  }

  const xmlStr = new TextDecoder('utf-8').decode(xmlBytes);
  return xmlStr
    .replace(/<\/w:p>/g, '\n')
    .replace(/<\/w:tr>/g, '\n')
    .replace(/<w:tab\/>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function fileToPreviewDataUrl(file: File, maxDim = 760): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => resolve(url);
      img.src = url;
    };
    reader.onerror = () => reject(new Error('שגיאה בקריאת הקובץ'));
    reader.readAsDataURL(file);
  });
}

interface TesseractGlobal {
  recognize: (
    image: File | string,
    langs: string,
    opts?: { logger?: (m: { status: string; progress: number }) => void }
  ) => Promise<{ data: { text: string } }>;
}

let tesseractLoadPromise: Promise<TesseractGlobal> | null = null;

function loadTesseractFromCDN(): Promise<TesseractGlobal> {
  const win = window as unknown as { Tesseract?: TesseractGlobal };
  if (win.Tesseract) return Promise.resolve(win.Tesseract);
  if (!tesseractLoadPromise) {
    tesseractLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      script.async = true;
      script.onload = () => {
        const t = (window as unknown as { Tesseract?: TesseractGlobal }).Tesseract;
        if (t) resolve(t);
        else reject(new Error('Tesseract failed to initialize'));
      };
      script.onerror = () => reject(new Error('אין גישה לשרת ה-OCR או שהקובץ חסום ברשת'));
      document.head.appendChild(script);
    });
  }
  return tesseractLoadPromise;
}

export async function extractTextFromImageLocalOCR(
  file: File,
  onProgress?: (pct: number) => void
): Promise<string> {
  const tess = await loadTesseractFromCDN();
  const res = await tess.recognize(file, 'heb', {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    },
  });
  return res.data.text.trim();
}

export async function analyzeWorksheetWithGemini(
  file: File,
  apiKey: string
): Promise<{ title?: string; rawText: string; words: WorksheetVocabEntry[] }> {
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      resolve(res.split(',')[1] || '');
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });

  const mimeType = file.type || 'image/jpeg';
  const prompt =
    'את מורה מומחית לאולפן עברית לילדים דוברי צרפתית. חלצי מתוך דף העבודה את הטקסט העברי ואת 6-10 מילות המפתח המנוקדות. החזירי JSON בלבד בפורמט:\n' +
    '{"title":"כותרת קצרה","rawText":"הטקסט המלא מהדף","words":[{"wordNikud":"מילה מנוקדת","meaningHe":"הסבר קצר לילד בעברית","meaningFr":"traduction courte","emoji":"📘","similarWords":["מילה דומה 1","מילה דומה 2"],"sampleSentenceHe":"משפט תרגול עם ___"}]}';

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: base64 } },
          ],
        },
      ],
      generationConfig: { response_mime_type: 'application/json' },
    }),
  });

  if (!res.ok) {
    throw new Error(`שגיאה מ-Gemini (${res.status}) — בדוק את מפתח ה-API.`);
  }

  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  const parsed = JSON.parse(text) as {
    title?: string;
    rawText?: string;
    words?: {
      wordNikud: string;
      meaningHe: string;
      meaningFr?: string;
      emoji?: string;
      similarWords?: string[];
      sampleSentenceHe?: string;
    }[];
  };

  const words: WorksheetVocabEntry[] = (parsed.words || []).map((w, idx) => ({
    id: `ws-gem-${Date.now()}-${idx}`,
    wordNikud: w.wordNikud,
    wordPlain: stripNikud(w.wordNikud),
    meaningHe: w.meaningHe,
    meaningFr: w.meaningFr,
    emoji: w.emoji || '🌟',
    similarWords: w.similarWords?.length ? w.similarWords : ['שָׁלוֹם', 'סֵפֶר'],
    sampleSentenceHe: w.sampleSentenceHe || `הַתַּלְמִיד לוֹמֵד אֶת הַמִּלָּה "___".`,
  }));

  return {
    title: parsed.title,
    rawText: parsed.rawText || words.map((w) => w.wordNikud).join(' '),
    words,
  };
}
