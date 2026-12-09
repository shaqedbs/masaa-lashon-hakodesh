import type { PassageQuestion, ReadingPassage } from '../data/passagesBank';
import type { StationNumber } from '../types/models';
import { stripNikud } from './hebrewText';

const DISTRACTOR_HEBREW_POOL = [
  'זְמַן שֶׁקֶט לִקְרִיאָה בַּסִּפְרִיָּה',
  'מַסְלוּל טִיּוּל עַל הַר גָּבוֹהַּ',
  'אֶבֶן לְבָנָה וַחֲלָקָה לְיַד הַנַּחַל',
  'שֻׁלְחָן עָרוּךְ עִם צַלַּחַת מָרָק חַם',
  'דֶּגֶל צִבְעוֹנִי הַמִּתְנוֹפֵף בָּרוּחַ',
  'מִכְתָּב קָצָר שֶׁיֶּלֶד כּוֹתֵב לְחָבֵר',
  'מְעִיל חָם וְצָעִיף לְיֶלֶד שֶׁיּוֹצֵא הַחוּצָה',
  'חַלּוֹן גָּדוֹל הַפּוֹנֶה אֶל הֶחָצֵר',
  'קֶשֶׁר חָזָק בֵּין חֲבֵרִים טוֹבִים בַּכִּתָּה',
  'כְּלִי עֲבוֹדָה יָשָׁן שֶׁל נַגָּר בַּכְּפָר',
  'שְׁבִיל קָצָר הָעוֹבֵר בְּתוֹךְ הַגִּנָּה',
  'מְנוֹרָה הַמְּאִירָה אֶת הַחֶדֶר בָּעֶרֶב',
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildVocabContextQuestion(passage: ReadingPassage): PassageQuestion | null {
  const item = passage.glossary[0];
  if (!item) return null;

  const wordNikud = item.nikud || item.word;
  const wordPlain = stripNikud(item.word);
  const correctHe = item.he.trim();

  const distractors: string[] = [];
  for (const extra of passage.glossary.slice(1)) {
    const candidate = extra.he.trim();
    if (candidate && candidate !== correctHe && !distractors.includes(candidate)) {
      distractors.push(candidate);
    }
    if (distractors.length >= 2) break;
  }

  const startIdx = hashString(passage.id) % DISTRACTOR_HEBREW_POOL.length;
  for (let i = 0; i < DISTRACTOR_HEBREW_POOL.length && distractors.length < 2; i++) {
    const rawPool = DISTRACTOR_HEBREW_POOL[(startIdx + i) % DISTRACTOR_HEBREW_POOL.length];
    const cleanPool = stripNikud(rawPool).trim();
    if (
      cleanPool !== stripNikud(correctHe).trim() &&
      !distractors.some((d) => stripNikud(d).trim() === cleanPool)
    ) {
      distractors.push(rawPool);
    }
  }

  const totalOptions = 3;
  const correctIndex = hashString(`${passage.id}-vocab`) % totalOptions;
  const optionsNikud: string[] = [];
  let dCursor = 0;

  for (let slot = 0; slot < totalOptions; slot++) {
    if (slot === correctIndex) {
      optionsNikud.push(correctHe);
    } else {
      optionsNikud.push(distractors[dCursor] || 'מִלָּה חֲדָשָׁה שֶׁמּוֹפִיעָה בַּסִּפּוּר');
      dCursor += 1;
    }
  }

  const optionsPlain = optionsNikud.map((o) => stripNikud(o));
  const rootNote = item.root ? ` (שֹׁרֶשׁ: ${item.root})` : '';

  return {
    id: `${passage.id}-q-vocab`,
    type: 'vocab_context',
    promptNikud: `מָה פֵּרוּשׁ הַמִּלָּה "${wordNikud}" בַּקֶּטַע?`,
    promptPlain: `מה פירוש המילה "${wordPlain}" בקטע?`,
    promptFr: 'Lis le mot important du texte et choisis sa vraie signification en hébreu.',
    frKey: 'fr_q_vocab_ctx',
    optionsNikud,
    optionsPlain,
    correctIndex,
    explanationHe: `יָפֶה מְאֹד! "${wordNikud}" פֵּרוּשָׁהּ: ${correctHe}${rootNote}.`,
  };
}

/**
 * בונה משימות מותאמות לרמת התלמיד לכל קטע קריאה (ללא גילוי תשובה מראש):
 * - רמות 1–2: איתור מפורש + הוכחה צבעונית בטקסט + אוצר מילים מהקשר (3 משימות בהירות).
 * - רמות 3–4: איתור + הוכחה צבעונית + אוצר מילים + הסקה (4 משימות מאוזנות).
 * - רמות 5–6: פותח בהוכחה והסקה מעמיקות + אוצר מילים ושורש + סריקת פרטים (4 משימות).
 */
export function buildLevelAdaptedTasks(
  passage: ReadingPassage,
  studentStation: StationNumber
): PassageQuestion[] {
  const literalQs = passage.questions.filter((q) => q.type === 'literal');
  const proofQs = passage.questions.filter((q) => q.type === 'proof');
  const inferenceQs = passage.questions.filter((q) => q.type === 'inference');
  const vocabQ = buildVocabContextQuestion(passage);

  const picked: (PassageQuestion | undefined | null)[] =
    studentStation <= 2
      ? [literalQs[0], proofQs[0], vocabQ]
      : studentStation <= 4
        ? [literalQs[0], proofQs[0], vocabQ, inferenceQs[0]]
        : [proofQs[0], inferenceQs[0], vocabQ, literalQs[0]];

  const seenIds = new Set<string>();
  const result: PassageQuestion[] = [];

  for (const q of picked) {
    if (q && !seenIds.has(q.id)) {
      seenIds.add(q.id);
      result.push({
        ...q,
        promptFr:
          q.promptFr ||
          'Lis attentivement la question en hébreu et choisis ou montre la bonne réponse.',
      });
    }
  }

  const targetCount = studentStation <= 2 ? 3 : 4;
  for (const fallbackQ of passage.questions) {
    if (result.length >= targetCount) break;
    if (!seenIds.has(fallbackQ.id)) {
      seenIds.add(fallbackQ.id);
      result.push({
        ...fallbackQ,
        promptFr:
          fallbackQ.promptFr ||
          'Lis attentivement la question en hébreu et choisis ou montre la bonne réponse.',
      });
    }
  }

  return result;
}
