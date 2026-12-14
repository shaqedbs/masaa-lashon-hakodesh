export interface UlpanAlefBetItem {
  id: string;
  group: 1 | 2 | 3 | 4;
  letter: string;
  nameNikud: string;
  anchorWordNikud: string;
  anchorEmoji: string;
  speechHe: string;
  speechFr: string;
  writtenFr: string;
  isSofit?: boolean;
}

export interface UlpanNikkudItem {
  id: string;
  vowelFamily: 'A' | 'I' | 'E' | 'O' | 'U';
  vowelNameHe: string;
  targetSyllable: string;
  distractors: [string, string, string];
  exampleWordNikud: string;
  exampleEmoji: string;
  speechHe: string;
  speechFr: string;
  writtenFr: string;
}

export interface UlpanSurvivalItem {
  id: string;
  topic: 'classroom' | 'social' | 'needs';
  emoji: string;
  hebrewNikud: string;
  speechHe: string;
  speechFr: string;
  writtenFr: string;
}

export interface UlpanMeaningBridgeItem {
  id: string;
  mode: 'word' | 'scene';
  promptNikud: string;
  speechHe: string;
  options: { emoji: string; labelHe: string }[];
  correctIndex: number;
  speechFr: string;
  writtenFr: string;
}

// ============================================================================
// 1. אותיות האלף-בית (22 אותיות + 5 סופיות, מחולקות ל-4 קבוצות תואמות חוברות)
// ============================================================================
export const ULPAN_ALEFBET: UlpanAlefBetItem[] = [
  { id: 'ab-01', group: 1, letter: 'א', nameNikud: 'אָלֶף', anchorWordNikud: 'אַרְיֵה', anchorEmoji: '🦁', speechHe: 'אָלֶף — כְּמוֹ אַרְיֵה', speechFr: 'La lettre Alef, comme Aryé, le lion.', writtenFr: 'Alef (א) — comme Aryé (lion)' },
  { id: 'ab-02', group: 1, letter: 'ב', nameNikud: 'בֵּית', anchorWordNikud: 'בַּיִת', anchorEmoji: '🏠', speechHe: 'בֵּית — כְּמוֹ בַּיִת', speechFr: 'La lettre Bet, comme Bayit, la maison.', writtenFr: 'Bet (ב) — comme Bayit (maison)' },
  { id: 'ab-03', group: 1, letter: 'ג', nameNikud: 'גִּימֶל', anchorWordNikud: 'גָּמָל', anchorEmoji: '🐪', speechHe: 'גִּימֶל — כְּמוֹ גָּמָל', speechFr: 'La lettre Guimel, comme Gamal, le chameau.', writtenFr: 'Guimel (ג) — comme Gamal (chameau)' },
  { id: 'ab-04', group: 1, letter: 'ד', nameNikud: 'דָּלֶת', anchorWordNikud: 'דֶּלֶת', anchorEmoji: '🚪', speechHe: 'דָּלֶת — כְּמוֹ דֶּלֶת', speechFr: 'La lettre Dalet, comme Délet, la porte.', writtenFr: 'Dalet (ד) — comme Délet (porte)' },
  { id: 'ab-05', group: 1, letter: 'ה', nameNikud: 'הֵא', anchorWordNikud: 'הַר', anchorEmoji: '⛰️', speechHe: 'הֵא — כְּמוֹ הַר', speechFr: 'La lettre Hé, comme Har, la montagne.', writtenFr: 'Hé (ה) — comme Har (montagne)' },
  { id: 'ab-06', group: 1, letter: 'ו', nameNikud: 'וָו', anchorWordNikud: 'וֶרֶד', anchorEmoji: '🌹', speechHe: 'וָו — כְּמוֹ וֶרֶד', speechFr: 'La lettre Vav, comme Véred, la rose.', writtenFr: 'Vav (ו) — comme Véred (rose)' },

  { id: 'ab-07', group: 2, letter: 'ז', nameNikud: 'זַיִן', anchorWordNikud: 'זַיִת', anchorEmoji: '🫒', speechHe: 'זַיִן — כְּמוֹ זַיִת', speechFr: 'La lettre Zayin, comme Zayit, l’olive.', writtenFr: 'Zayin (ז) — comme Zayit (olive)' },
  { id: 'ab-08', group: 2, letter: 'ח', nameNikud: 'חֵית', anchorWordNikud: 'חַלָּה', anchorEmoji: '🍞', speechHe: 'חֵית — כְּמוֹ חַלָּה', speechFr: 'La lettre H’et, comme H’alla, le pain de Chabbat.', writtenFr: 'H’et (ח) — comme H’alla (pain)' },
  { id: 'ab-09', group: 2, letter: 'ט', nameNikud: 'טֵית', anchorWordNikud: 'טִפָּה', anchorEmoji: '💧', speechHe: 'טֵית — כְּמוֹ טִפָּה', speechFr: 'La lettre Tet, comme Tipa, la goutte.', writtenFr: 'Tet (ט) — comme Tipa (goutte)' },
  { id: 'ab-10', group: 2, letter: 'י', nameNikud: 'יוֹד', anchorWordNikud: 'יָד', anchorEmoji: '✋', speechHe: 'יוֹד — כְּמוֹ יָד', speechFr: 'La lettre Youd, comme Yad, la main.', writtenFr: 'Youd (י) — comme Yad (main)' },
  { id: 'ab-11', group: 2, letter: 'כ', nameNikud: 'כַּף', anchorWordNikud: 'כֶּלֶב', anchorEmoji: '🐕', speechHe: 'כַּף — כְּמוֹ כֶּלֶב', speechFr: 'La lettre Kaf, comme Kélev, le chien.', writtenFr: 'Kaf (כ) — comme Kélev (chien)' },
  { id: 'ab-12', group: 2, letter: 'ל', nameNikud: 'לָמֶד', anchorWordNikud: 'לֵב', anchorEmoji: '❤️', speechHe: 'לָמֶד — כְּמוֹ לֵב', speechFr: 'La lettre Lamed, comme Lev, le cœur.', writtenFr: 'Lamed (ל) — comme Lev (cœur)' },

  { id: 'ab-13', group: 3, letter: 'מ', nameNikud: 'מֵם', anchorWordNikud: 'מַיִם', anchorEmoji: '🚰', speechHe: 'מֵם — כְּמוֹ מַיִם', speechFr: 'La lettre Mem, comme Mayim, l’eau.', writtenFr: 'Mem (מ) — comme Mayim (eau)' },
  { id: 'ab-14', group: 3, letter: 'נ', nameNikud: 'נוּן', anchorWordNikud: 'נֵר', anchorEmoji: '🕯️', speechHe: 'נוּן — כְּמוֹ נֵר', speechFr: 'La lettre Noun, comme Ner, la bougie.', writtenFr: 'Noun (נ) — comme Ner (bougie)' },
  { id: 'ab-15', group: 3, letter: 'ס', nameNikud: 'סָמֶךְ', anchorWordNikud: 'סֵפֶר', anchorEmoji: '📖', speechHe: 'סָמֶךְ — כְּמוֹ סֵפֶר', speechFr: 'La lettre Samekh, comme Séfer, le livre.', writtenFr: 'Samekh (ס) — comme Séfer (livre)' },
  { id: 'ab-16', group: 3, letter: 'ע', nameNikud: 'עַיִן', anchorWordNikud: 'עֵץ', anchorEmoji: '🌳', speechHe: 'עַיִן — כְּמוֹ עֵץ', speechFr: 'La lettre Ayin, comme Ets, l’arbre.', writtenFr: 'Ayin (ע) — comme Ets (arbre)' },

  { id: 'ab-17', group: 4, letter: 'פ', nameNikud: 'פֵּא', anchorWordNikud: 'פֶּרַח', anchorEmoji: '🌸', speechHe: 'פֵּא — כְּמוֹ פֶּרַח', speechFr: 'La lettre Pé, comme Pérah’, la fleur.', writtenFr: 'Pé (פ) — comme Pérah’ (fleur)' },
  { id: 'ab-18', group: 4, letter: 'צ', nameNikud: 'צָדִי', anchorWordNikud: 'צִפּוֹר', anchorEmoji: '🐦', speechHe: 'צָדִי — כְּמוֹ צִפּוֹר', speechFr: 'La lettre Tsadi, comme Tsipor, l’oiseau.', writtenFr: 'Tsadi (צ) — comme Tsipor (oiseau)' },
  { id: 'ab-19', group: 4, letter: 'ק', nameNikud: 'קוֹף', anchorWordNikud: 'קוֹף', anchorEmoji: '🐒', speechHe: 'קוֹף — כְּמוֹ קוֹף', speechFr: 'La lettre Kof, comme Kof, le singe.', writtenFr: 'Kof (ק) — comme Kof (singe)' },
  { id: 'ab-20', group: 4, letter: 'ר', nameNikud: 'רֵישׁ', anchorWordNikud: 'רִמּוֹן', anchorEmoji: '🍎', speechHe: 'רֵישׁ — כְּמוֹ רִמּוֹן', speechFr: 'La lettre Rech, comme Rimon, la grenade.', writtenFr: 'Rech (ר) — comme Rimon (grenade)' },
  { id: 'ab-21', group: 4, letter: 'ש', nameNikud: 'שִׁין', anchorWordNikud: 'שֶׁמֶשׁ', anchorEmoji: '☀️', speechHe: 'שִׁין — כְּמוֹ שֶׁמֶשׁ', speechFr: 'La lettre Chin, comme Chémech, le soleil.', writtenFr: 'Chin (ש) — comme Chémech (soleil)' },
  { id: 'ab-22', group: 4, letter: 'ת', nameNikud: 'תָּו', anchorWordNikud: 'תַּפּוּחַ', anchorEmoji: '🍏', speechHe: 'תָּו — כְּמוֹ תַּפּוּחַ', speechFr: 'La lettre Tav, comme Tapouah’, la pomme.', writtenFr: 'Tav (ת) — comme Tapouah’ (pomme)' },

  // 5 אותיות סופיות (מנכפ"ץ)
  { id: 'ab-23', group: 4, letter: 'ך', nameNikud: 'כַּף סוֹפִית', anchorWordNikud: 'מֶלֶךְ', anchorEmoji: '👑', speechHe: 'כַּף סוֹפִית — בְּסוֹף מִלָּה כְּמוֹ מֶלֶךְ', speechFr: 'Kaf final en fin de mot, comme Mélekh, le roi.', writtenFr: 'Kaf final (ך) — comme Mélekh (roi)', isSofit: true },
  { id: 'ab-24', group: 4, letter: 'ם', nameNikud: 'מֵם סוֹפִית', anchorWordNikud: 'שָׁלוֹם', anchorEmoji: '🕊️', speechHe: 'מֵם סוֹפִית — בְּסוֹף מִלָּה כְּמוֹ שָׁלוֹם', speechFr: 'Mem final en fin de mot, comme Chalom, la paix.', writtenFr: 'Mem final (ם) — comme Chalom (paix)', isSofit: true },
  { id: 'ab-25', group: 4, letter: 'ן', nameNikud: 'נוּן סוֹפִית', anchorWordNikud: 'גַּן', anchorEmoji: '🌻', speechHe: 'נוּן סוֹפִית — בְּסוֹף מִלָּה כְּמוֹ גַּן', speechFr: 'Noun final en fin de mot, comme Gan, le jardin.', writtenFr: 'Noun final (ן) — comme Gan (jardin)', isSofit: true },
  { id: 'ab-26', group: 4, letter: 'ף', nameNikud: 'פֵּא סוֹפִית', anchorWordNikud: 'אַף', anchorEmoji: '👃', speechHe: 'פֵּא סוֹפִית — בְּסוֹף מִלָּה כְּמוֹ אַף', speechFr: 'Pé final en fin de mot, comme Af, le nez.', writtenFr: 'Pé final (ף) — comme Af (nez)', isSofit: true },
  { id: 'ab-27', group: 4, letter: 'ץ', nameNikud: 'צָדִי סוֹפִית', anchorWordNikud: 'אֶרֶץ', anchorEmoji: '🇮🇱', speechHe: 'צָדִי סוֹפִית — בְּסוֹף מִלָּה כְּמוֹ אֶרֶץ', speechFr: 'Tsadi final en fin de mot, comme Érets, le pays.', writtenFr: 'Tsadi final (ץ) — comme Érets (pays)', isSofit: true },
];

// ============================================================================
// 2. תנועות וניקוד בסיסי (A / I / E / O / U)
// ============================================================================
export const ULPAN_NIKKUD_SYLLABLES: UlpanNikkudItem[] = [
  { id: 'nk-01', vowelFamily: 'A', vowelNameHe: 'קָמָץ / פַּתָּח (צְלִיל אָ)', targetSyllable: 'בָּ', distractors: ['בִּ', 'בּוֹ', 'בּוּ'], exampleWordNikud: 'בַּיִת', exampleEmoji: '🏠', speechHe: 'בָּ — צְלִיל אָ, כְּמוֹ בַּיִת', speechFr: 'Le son A (Kamats / Pata’h) : BA, comme Bayit.', writtenFr: 'Voyelle A : בָּ (BA) comme בַּיִת' },
  { id: 'nk-02', vowelFamily: 'A', vowelNameHe: 'קָמָץ / פַּתָּח (צְלִיל אָ)', targetSyllable: 'מָ', distractors: ['מִ', 'מֵ', 'מוֹ'], exampleWordNikud: 'מַיִם', exampleEmoji: '💧', speechHe: 'מָ — צְלִיל אָ, כְּמוֹ מַיִם', speechFr: 'Le son A : MA, comme Mayim.', writtenFr: 'Voyelle A : מָ (MA) comme מַיִם' },
  { id: 'nk-03', vowelFamily: 'A', vowelNameHe: 'קָמָץ / פַּתָּח (צְלִיל אָ)', targetSyllable: 'שָׁ', distractors: ['שִׁ', 'שֵׁ', 'שׁוּ'], exampleWordNikud: 'שָׁלוֹם', exampleEmoji: '🕊️', speechHe: 'שָׁ — צְלִיל אָ, כְּמוֹ שָׁלוֹם', speechFr: 'Le son A : CHA, comme Chalom.', writtenFr: 'Voyelle A : שָׁ (CHA) comme שָׁלוֹם' },

  { id: 'nk-04', vowelFamily: 'I', vowelNameHe: 'חִירִיק (נְקֻדָּה לְמַטָּה — צְלִיל אִי)', targetSyllable: 'בִּ', distractors: ['בָּ', 'בֵּ', 'בּוֹ'], exampleWordNikud: 'בִּינָה', exampleEmoji: '💡', speechHe: 'בִּ — צְלִיל אִי, חִירִיק', speechFr: 'Le son I (H’irik, un point en bas) : BI.', writtenFr: 'Voyelle I : בִּ (BI) — H’irik' },
  { id: 'nk-05', vowelFamily: 'I', vowelNameHe: 'חִירִיק (צְלִיל אִי)', targetSyllable: 'לִי', distractors: ['לָ', 'לֵ', 'לוֹ'], exampleWordNikud: 'לִימוֹן', exampleEmoji: '🍋', speechHe: 'לִי — צְלִיל אִי, כְּמוֹ לִימוֹן', speechFr: 'Le son I : LI, comme Limone.', writtenFr: 'Voyelle I : לִי (LI) comme לִימוֹן' },
  { id: 'nk-06', vowelFamily: 'I', vowelNameHe: 'חִירִיק (צְלִיל אִי)', targetSyllable: 'מִי', distractors: ['מָ', 'מֶ', 'מוּ'], exampleWordNikud: 'מִיץ', exampleEmoji: '🧃', speechHe: 'מִי — צְלִיל אִי, כְּמוֹ מִיץ', speechFr: 'Le son I : MI, comme Mits.', writtenFr: 'Voyelle I : מִי (MI) comme מִיץ' },

  { id: 'nk-07', vowelFamily: 'E', vowelNameHe: 'צֵירֵי / סֶגּוֹל (צְלִיל אֶ)', targetSyllable: 'סֵ', distractors: ['סָ', 'סִ', 'סוּ'], exampleWordNikud: 'סֵפֶר', exampleEmoji: '📖', speechHe: 'סֵ — צְלִיל אֶ, כְּמוֹ סֵפֶר', speechFr: 'Le son É (Tséré / Ségol) : SÉ, comme Séfer.', writtenFr: 'Voyelle É : סֵ (SÉ) comme סֵפֶר' },
  { id: 'nk-08', vowelFamily: 'E', vowelNameHe: 'צֵירֵי / סֶגּוֹל (צְלִיל אֶ)', targetSyllable: 'לֶ', distractors: ['לָ', 'לִ', 'לוֹ'], exampleWordNikud: 'לֶחֶם', exampleEmoji: '🍞', speechHe: 'לֶ — צְלִיל אֶ, כְּמוֹ לֶחֶם', speechFr: 'Le son É : LÉ, comme Léh’em.', writtenFr: 'Voyelle É : לֶ (LÉ) comme לֶחֶם' },
  { id: 'nk-09', vowelFamily: 'E', vowelNameHe: 'צֵירֵי / סֶגּוֹל (צְלִיל אֶ)', targetSyllable: 'בֵּ', distractors: ['בָּ', 'בִּ', 'בּוּ'], exampleWordNikud: 'בֵּית', exampleEmoji: '🏫', speechHe: 'בֵּ — צְלִיל אֶ, כְּמוֹ בֵּית סֵפֶר', speechFr: 'Le son É : BÉ, comme Bet Séfer.', writtenFr: 'Voyelle É : בֵּ (BÉ) comme בֵּית' },

  { id: 'nk-10', vowelFamily: 'O', vowelNameHe: 'חוֹלָם (נְקֻדָּה לְמַעְלָה — צְלִיל אוֹ)', targetSyllable: 'בּוֹ', distractors: ['בָּ', 'בִּ', 'בֵּ'], exampleWordNikud: 'בֹּקֶר', exampleEmoji: '🌅', speechHe: 'בּוֹ — צְלִיל אוֹ, חוֹלָם, כְּמוֹ בֹּקֶר', speechFr: 'Le son O (H’olam, un point en haut) : BO, comme Boker.', writtenFr: 'Voyelle O : בּוֹ (BO) comme בֹּקֶר' },
  { id: 'nk-11', vowelFamily: 'O', vowelNameHe: 'חוֹלָם (צְלִיל אוֹ)', targetSyllable: 'לוֹ', distractors: ['לָ', 'לִ', 'לוּ'], exampleWordNikud: 'שָׁלוֹם', exampleEmoji: '🤝', speechHe: 'לוֹ — צְלִיל אוֹ, כְּמוֹ שָׁלוֹם', speechFr: 'Le son O : LO, comme Chalom.', writtenFr: 'Voyelle O : לוֹ (LO) comme שָׁלוֹם' },
  { id: 'nk-12', vowelFamily: 'O', vowelNameHe: 'חוֹלָם (צְלִיל אוֹ)', targetSyllable: 'מוֹ', distractors: ['מָ', 'מִ', 'מוּ'], exampleWordNikud: 'מוֹרֶה', exampleEmoji: '👨‍🏫', speechHe: 'מוֹ — צְלִיל אוֹ, כְּמוֹ מוֹרֶה', speechFr: 'Le son O : MO, comme Moré.', writtenFr: 'Voyelle O : מוֹ (MO) comme מוֹרֶה' },

  { id: 'nk-13', vowelFamily: 'U', vowelNameHe: 'שׁוּרוּק / קֻבּוּץ (צְלִיל אוּ)', targetSyllable: 'שׁוּ', distractors: ['שָׁ', 'שִׁ', 'שׁוֹ'], exampleWordNikud: 'שׁוּק', exampleEmoji: '🛒', speechHe: 'שׁוּ — צְלִיל אוּ, כְּמוֹ שׁוּק', speechFr: 'Le son OU (Chourouk) : CHOU, comme Chouk.', writtenFr: 'Voyelle OU : שׁוּ (CHOU) comme שׁוּק (marché)' },
  { id: 'nk-14', vowelFamily: 'U', vowelNameHe: 'שׁוּרוּק / קֻבּוּץ (צְלִיל אוּ)', targetSyllable: 'מוּ', distractors: ['מָ', 'מִ', 'מוֹ'], exampleWordNikud: 'תַּלְמוּד', exampleEmoji: '📚', speechHe: 'מוּ — צְלִיל אוּ, כְּמוֹ תַּלְמוּד תּוֹרָה', speechFr: 'Le son OU : MOU, comme Talmud.', writtenFr: 'Voyelle OU : מוּ (MOU)' },
  { id: 'nk-15', vowelFamily: 'U', vowelNameHe: 'שׁוּרוּק / קֻבּוּץ (צְלִיל אוּ)', targetSyllable: 'לוּ', distractors: ['לָ', 'לִ', 'לוֹ'], exampleWordNikud: 'לוּחַ', exampleEmoji: '🟩', speechHe: 'לוּ — צְלִיל אוּ, כְּמוֹ לוּחַ', speechFr: 'Le son OU : LOU, comme Louah’.', writtenFr: 'Voyelle OU : לוּ (LOU) comme לוּחַ' },
];

// ============================================================================
// 3. עברית ראשונה מהשמיעה (Zero Hebrew reading required — לעולים חדשים ממש)
// ============================================================================
export const ULPAN_SURVIVAL_SPOKEN: UlpanSurvivalItem[] = [
  { id: 'sv-01', topic: 'social', emoji: '👋', hebrewNikud: 'שָׁלוֹם!', speechHe: 'שָׁלוֹם', speechFr: 'Bonjour ou Au revoir — Chalom !', writtenFr: 'Bonjour / Salut (Chalom)' },
  { id: 'sv-02', topic: 'social', emoji: '🙏', hebrewNikud: 'תּוֹדָה רַבָּה!', speechHe: 'תּוֹדָה רַבָּה', speechFr: 'Merci beaucoup — Toda Raba !', writtenFr: 'Merci beaucoup (Toda Raba)' },
  { id: 'sv-03', topic: 'classroom', emoji: '💧', hebrewNikud: 'אֲנִי צָמֵא, אֶפְשָׁר מַיִם?', speechHe: 'אֲנִי צָמֵא, אֶפְשָׁר מַיִם?', speechFr: 'J’ai soif, est-ce que je peux boire de l’eau ?', writtenFr: 'J’ai soif, puis-je avoir de l’eau ?' },
  { id: 'sv-04', topic: 'classroom', emoji: '🙋', hebrewNikud: 'לֹא הֵבַנְתִּי, אֶפְשָׁר עֶזְרָה?', speechHe: 'לֹא הֵבַנְתִּי, אֶפְשָׁר עֶזְרָה?', speechFr: 'Je n’ai pas compris, est-ce que tu peux m’aider ?', writtenFr: 'Je n’ai pas compris, puis-je avoir de l’aide ?' },
  { id: 'sv-05', topic: 'needs', emoji: '🚻', hebrewNikud: 'אֶפְשָׁר לָצֵאת לַשֵּׁרוּתִים?', speechHe: 'אֶפְשָׁר לָצֵאת לַשֵּׁרוּתִים?', speechFr: 'Est-ce que je peux aller aux toilettes ?', writtenFr: 'Puis-je aller aux toilettes ?' },
  { id: 'sv-06', topic: 'classroom', emoji: '📓', hebrewNikud: 'הַמַּחְבֶּרֶת וְהָעִפָּרוֹן שֶׁלִּי', speechHe: 'הַמַּחְבֶּרֶת וְהָעִפָּרוֹן שֶׁלִּי', speechFr: 'Mon cahier et mon crayon.', writtenFr: 'Mon cahier et mon crayon' },
  { id: 'sv-07', topic: 'social', emoji: '⚽', hebrewNikud: 'בּוֹא נְשַׂחֵק בַּהַפְסָקָה!', speechHe: 'בּוֹא נְשַׂחֵק בַּהַפְסָקָה', speechFr: 'Viens jouer avec moi à la récréation !', writtenFr: 'Viens jouer à la récréation !' },
  { id: 'sv-08', topic: 'needs', emoji: '🏫', hebrewNikud: 'אֵיפֹה הַכִּתָּה שֶׁלִּי?', speechHe: 'אֵיפֹה הַכִּתָּה שֶׁלִּי?', speechFr: 'Où est ma classe ?', writtenFr: 'Où est ma classe ?' },
  { id: 'sv-09', topic: 'social', emoji: '🕯️', hebrewNikud: 'שַׁבָּת שָׁלוֹם!', speechHe: 'שַׁבָּת שָׁלוֹם', speechFr: 'Bon Chabbat — Chabbat Chalom !', writtenFr: 'Bon Chabbat !' },
  { id: 'sv-10', topic: 'needs', emoji: '🩹', hebrewNikud: 'כּוֹאֵב לִי, אֲנִי צָרִיךְ מַיִם אוֹ מְנוּחָה', speechHe: 'כּוֹאֵב לִי, אֲנִי צָרִיךְ מַיִם אוֹ מְנוּחָה', speechFr: 'J’ai mal, j’ai besoin d’eau ou de repos.', writtenFr: 'J’ai mal, j’ai besoin d’eau ou de repos' },
  { id: 'sv-11', topic: 'classroom', emoji: '🎒', hebrewNikud: 'הַיַּלְקוּט מוּכָן לְבֵית הַסֵּפֶר', speechHe: 'הַיַּלְקוּט מוּכָן לְבֵית הַסֵּפֶר', speechFr: 'Le cartable est prêt pour l’école.', writtenFr: 'Le cartable est prêt pour l’école' },
  { id: 'sv-12', topic: 'social', emoji: '😊', hebrewNikud: 'סְלִיחָה, בְּבַקָּשָׁה', speechHe: 'סְלִיחָה, בְּבַקָּשָׁה', speechFr: 'Pardon, s’il vous plaît.', writtenFr: 'Pardon, s’il vous plaît' },
];

// ============================================================================
// 4. מקריאה טכנית להבנה (למי שקורא עברית בלי להבין עדיין מה קרא!)
// ============================================================================
export const ULPAN_MEANING_BRIDGE: UlpanMeaningBridgeItem[] = [
  {
    id: 'mb-01',
    mode: 'word',
    promptNikud: 'חַלּוֹן',
    speechHe: 'חַלּוֹן',
    options: [
      { emoji: '🪟', labelHe: 'חַלּוֹן' },
      { emoji: '🚪', labelHe: 'דֶּלֶת' },
      { emoji: '🪑', labelHe: 'כִּסֵּא' },
    ],
    correctIndex: 0,
    speechFr: 'H’alone veut dire la fenêtre.',
    writtenFr: 'חַלּוֹן = la fenêtre',
  },
  {
    id: 'mb-02',
    mode: 'word',
    promptNikud: 'יַלְקוּט',
    speechHe: 'יַלְקוּט',
    options: [
      { emoji: '🍎', labelHe: 'תַּפּוּחַ' },
      { emoji: '🎒', labelHe: 'יַלְקוּט' },
      { emoji: '🌧️', labelHe: 'גֶּשֶׁם' },
    ],
    correctIndex: 1,
    speechFr: 'Yalkout veut dire le cartable.',
    writtenFr: 'יַלְקוּט = le cartable',
  },
  {
    id: 'mb-03',
    mode: 'word',
    promptNikud: 'מִטְרִיָּה',
    speechHe: 'מִטְרִיָּה',
    options: [
      { emoji: '☂️', labelHe: 'מִטְרִיָּה' },
      { emoji: '☀️', labelHe: 'שֶׁמֶשׁ' },
      { emoji: '📖', labelHe: 'סֵפֶר' },
    ],
    correctIndex: 0,
    speechFr: 'Mitriya veut dire le parapluie.',
    writtenFr: 'מִטְרִיָּה = le parapluie',
  },
  {
    id: 'mb-04',
    mode: 'word',
    promptNikud: 'שֻׁלְחָן',
    speechHe: 'שֻׁלְחָן',
    options: [
      { emoji: '🚌', labelHe: 'אוֹטוֹבּוּס' },
      { emoji: '🌲', labelHe: 'עֵץ' },
      { emoji: '🪑', labelHe: 'שֻׁלְחָן' },
    ],
    correctIndex: 2,
    speechFr: 'Choulh’an veut dire la table — et en hébreu c’est masculin !',
    writtenFr: 'שֻׁלְחָן = la table (masculin en hébreu)',
  },
  {
    id: 'mb-05',
    mode: 'word',
    promptNikud: 'אוֹטוֹבּוּס',
    speechHe: 'אוֹטוֹבּוּס',
    options: [
      { emoji: '🚌', labelHe: 'כְּלִי רֶכֶב גָּדוֹל לַדֶּרֶךְ' },
      { emoji: '🐦', labelHe: 'צִפּוֹר' },
      { emoji: '🥛', labelHe: 'כּוֹס חָלָב' },
    ],
    correctIndex: 0,
    speechFr: 'L’autobus : en hébreu, on dit monter dans le bus.',
    writtenFr: 'אוֹטוֹבּוּס = le bus',
  },
  {
    id: 'mb-06',
    mode: 'word',
    promptNikud: 'גֶּשֶׁם',
    speechHe: 'גֶּשֶׁם',
    options: [
      { emoji: '🔥', labelHe: 'אֵשׁ' },
      { emoji: '🌧️', labelHe: 'מַיִם מִן הַשָּׁמַיִם' },
      { emoji: '🍞', labelHe: 'לֶחֶם' },
    ],
    correctIndex: 1,
    speechFr: 'Guéchem veut dire la pluie.',
    writtenFr: 'גֶּשֶׁם = la pluie',
  },
  {
    id: 'mb-07',
    mode: 'scene',
    promptNikud: 'דָּוִד שָׂם אֶת הַסֵּפֶר בַּיַּלְקוּט וְיָצָא עִם מִטְרִיָּה.',
    speechHe: 'דָּוִד שָׂם אֶת הַסֵּפֶר בַּיַּלְקוּט וְיָצָא עִם מִטְרִיָּה.',
    options: [
      { emoji: '🌧️🎒', labelHe: 'יוֹרֵד גֶּשֶׁם וְהוּא הוֹלֵךְ לְבֵית הַסֵּפֶר' },
      { emoji: '🛏️🌙', labelHe: 'הוּא הוֹלֵךְ לִישֹׁן בַּלַּיְלָה' },
      { emoji: '🏊☀️', labelHe: 'הוּא שׂוֹחֶה בַּיָּם הַחַם' },
    ],
    correctIndex: 0,
    speechFr: 'David a mis le livre dans son cartable et est sorti avec un parapluie : il pleut et il va à l’école.',
    writtenFr: 'David met son livre dans le cartable et sort avec un parapluie (il pleut).',
  },
  {
    id: 'mb-08',
    mode: 'scene',
    promptNikud: 'בְּלֵיל שַׁבָּת הַמִּשְׁפָּחָה מְקַדֶּשֶׁת עַל הַכּוֹס וּמְבָרֶכֶת עַל שְׁתֵּי חַלּוֹת.',
    speechHe: 'בְּלֵיל שַׁבָּת הַמִּשְׁפָּחָה מְקַדֶּשֶׁת עַל הַכּוֹס וּמְבָרֶכֶת עַל שְׁתֵּי חַלּוֹת.',
    options: [
      { emoji: '🕯️🍷🍞', labelHe: 'סְעֻדַּת שַׁבָּת בַּבַּיִת' },
      { emoji: '🚌🏫', labelHe: 'נְסִיעָה בַּבֹּקֶר לַכִּתָּה' },
      { emoji: '⚽🏃', labelHe: 'מִשְׂחָק כַּדּוּרֶגֶל בֶּחָצֵר' },
    ],
    correctIndex: 0,
    speechFr: 'Vendredi soir, la famille fait le Kiddouch sur le vin et bénit les deux H’allot du Chabbat.',
    writtenFr: 'Le soir du Chabbat, la famille récite le Kiddouch et bénit les deux H’allot.',
  },
  {
    id: 'mb-09',
    mode: 'scene',
    promptNikud: 'הַמּוֹרָה כָּתְבָה אֶת הַמִּלָּה עַל הַלּוּחַ, וְהַתַּלְמִיד כָּתַב בַּמַּחְבֶּרֶת.',
    speechHe: 'הַמּוֹרָה כָּתְבָה אֶת הַמִּלָּה עַל הַלּוּחַ, וְהַתַּלְמִיד כָּתַב בַּמַּחְבֶּרֶת.',
    options: [
      { emoji: '🏫📓', labelHe: 'הֵם לוֹמְדִים יַחַד בַּכִּתָּה' },
      { emoji: '🛒🍅', labelHe: 'הֵם קוֹנִים יְרָקוֹת בַּשּׁוּק' },
      { emoji: '🌲🐦', labelHe: 'הֵם רוֹאִים חֲסִידוֹת בַּגָּלִיל' },
    ],
    correctIndex: 0,
    speechFr: 'La maîtresse écrit le mot au tableau et l’élève l’écrit dans son cahier : ils étudient en classe.',
    writtenFr: 'Ils étudient en classe (tableau et cahier).',
  },
  {
    id: 'mb-10',
    mode: 'scene',
    promptNikud: 'מֹשֶׁה רָעָה אֶת הַצֹּאן בַּמִּדְבָּר וְרָאָה אֶת הַסְּנֶה בּוֹעֵר בָּאֵשׁ.',
    speechHe: 'מֹשֶׁה רָעָה אֶת הַצֹּאן בַּמִּדְבָּר וְרָאָה אֶת הַסְּנֶה בּוֹעֵר בָּאֵשׁ.',
    options: [
      { emoji: '🔥🌿', labelHe: 'סִפּוּר הַסְּנֶה הַבּוֹעֵר מֵחֻמַּשׁ שְׁמוֹת' },
      { emoji: '🎁🎭', labelHe: 'מִשְׁלוֹחַ מָנוֹת בְּפוּרִים' },
      { emoji: '🍎🍯', labelHe: 'תַּפּוּחַ בִּדְבַשׁ בְּרֹאשׁ הַשָּׁנָה' },
    ],
    correctIndex: 0,
    speechFr: 'Moshé faisait paître le troupeau dans le désert et vit le buisson ardent dans Houmash Chémot.',
    writtenFr: 'L’épisode du Buisson Ardent dans Houmash Chémot.',
  },
];
