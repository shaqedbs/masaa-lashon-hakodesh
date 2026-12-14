import type { RashiHeroId, SagaCampaignId } from '../types/models';
import type { AmbientEffect, CameraMotion, RashiSceneId } from '../components/RashiSceneStage';

export interface RashiHeroCard {
  id: RashiHeroId;
  cardNumber: string;
  nameNikud: string;
  roleTitleHe: string;
  cost: number;
  rarity: 'רגיל' | 'נדיר' | 'אגדי';
  stars: 3 | 4 | 5;
  portraitPath: string;
  superpowerHe: string;
  skillFocusHe: string;
  mottoNikud: string;
  mottoFr: string;
  colorTheme: string;
  accentHex: string;
}

export interface ComicPanel {
  sceneId: RashiSceneId;
  speakerHeroId: RashiHeroId;
  cameraMotion: CameraMotion;
  ambientEffect: AmbientEffect;
  bubbleNikud: string;
  hintFr: string;
}

export interface EpisodeChallenge {
  questionNikud: string;
  options: string[];
  correctIndex: number;
  explanationHe: string;
  explanationFr: string;
}

export interface RashiEpisode {
  id: string;
  campaignId: SagaCampaignId | 'hero-side';
  episodeNumber: number;
  requiredHeroId?: RashiHeroId;
  requiredTotalEffortPoints: number;
  gateLabelHe: string;
  titleNikud: string;
  summaryHe: string;
  panels: ComicPanel[];
  challenges: EpisodeChallenge[];
  clueTitleHe: string;
  clueEmoji: string;
  rewardCoins: number;
}

export const RASHI_HEROES: RashiHeroCard[] = [
  {
    id: 'rashi-dani',
    cardNumber: '01',
    nameNikud: 'דָּנִי הַבַּלָּשׁ',
    roleTitleHe: 'חוקר השורשים וזכוכית המגדלת',
    cost: 0,
    rarity: 'רגיל',
    stars: 3,
    portraitPath: '/images/rashi/hero-dani.webp',
    superpowerHe: 'מאתר שורשים של 3 אותיות ומבדיל בין ח/כ/ה/א בשניות',
    skillFocusHe: 'דיוק קריאה ובלשות ניקוד',
    mottoNikud: 'בְּכָל מִלָּה מִסְתַּתֵּר סוֹד — בּוֹאוּ נִמְצָא אוֹתוֹ!',
    mottoFr: 'Dans chaque mot se cache un secret — trouvons-le ensemble !',
    colorTheme: '#E0F2FE',
    accentHex: '#0369A1',
  },
  {
    id: 'rashi-yosef',
    cardNumber: '02',
    nameNikud: 'יוֹסֵף הַנַּגָּן',
    roleTitleHe: 'בעל המנגינה והמילים המתוקות',
    cost: 250,
    rarity: 'נדיר',
    stars: 4,
    portraitPath: '/images/rashi/hero-yosef.webp',
    superpowerHe: 'מלחין פזמונים שמזכירים לזכור כל זכר ונקבה בעברית',
    skillFocusHe: 'אוצר מילים ומניעת טעויות זכר/נקבה מצרפתית',
    mottoNikud: 'כְּשֶׁשָּׁרִים בְּשִׂמְחָה, הָעִבְרִית נִכְנֶסֶת לַלֵּב!',
    mottoFr: 'Quand on chante avec joie, l’hébreu reste gravé dans le cœur !',
    colorTheme: '#FEF3C7',
    accentHex: '#B45309',
  },
  {
    id: 'rashi-yehuda',
    cardNumber: '03',
    nameNikud: 'יְהוּדָה הַסַּיָּר',
    roleTitleHe: 'מדריך השבילים והציפורים הנודדות',
    cost: 340,
    rarity: 'נדיר',
    stars: 4,
    portraitPath: '/images/rashi/hero-yehuda.webp',
    superpowerHe: 'מנווט בשבילי ארץ ישראל ומכיר כל ציפור ועונה בשמה',
    skillFocusHe: 'טבע הארץ, ציפורים והבנת הנקרא',
    mottoNikud: 'עִם מַצְפֵּן טוֹב וְעִבְרִית בְּרוּרָה לֹא הוֹלְכִים לְאִבּוּד!',
    mottoFr: 'Avec une bonne boussole et un bel hébreu, on ne se perd jamais !',
    colorTheme: '#DCFCE7',
    accentHex: '#15803D',
  },
  {
    id: 'rashi-shmuel',
    cardNumber: '04',
    nameNikud: 'שְׁמוּאֵל הַסּוֹפֵר',
    roleTitleHe: 'שומר המגילות ופרשות השבוע',
    cost: 420,
    rarity: 'אגדי',
    stars: 5,
    portraitPath: '/images/rashi/hero-shmuel.webp',
    superpowerHe: 'מפענח מילים קשות מפרשות שמות ודברים ומחבר סיפורים',
    skillFocusHe: 'אוצר מילים מהחומש וכתיבת משפטים',
    mottoNikud: 'אוֹת אַחַת שֶׁל תּוֹרָה מְאִירָה אֶת כָּל הַיּוֹם!',
    mottoFr: 'Une seule lettre de Torah illumine toute la journée !',
    colorTheme: '#FFF7ED',
    accentHex: '#C2410C',
  },
  {
    id: 'rashi-ariel',
    cardNumber: '05',
    nameNikud: 'אֲרִיאֵל הַמַּמְצִיא',
    roleTitleHe: 'מהנדס החידות והתחביר הנכון',
    cost: 490,
    rarity: 'אגדי',
    stars: 5,
    portraitPath: '/images/rashi/hero-ariel.webp',
    superpowerHe: 'בונה מכונות משפטים חכמות שיודעות איפה לשים "אֶת" ו"שֶׁל"',
    skillFocusHe: 'בניית משפטים ישראליים תקינים',
    mottoNikud: 'כְּשֶׁמְּחַבְּרִים מִלָּה לְמִלָּה בְּדִיּוּק — הַמְּכוֹנָה עוֹבֶדֶת!',
    mottoFr: 'Quand chaque mot est à sa place, toute la phrase s’allume !',
    colorTheme: '#CCFBF1',
    accentHex: '#0F766E',
  },
  {
    id: 'rashi-eitan',
    cardNumber: '06',
    nameNikud: 'אֵיתָן שׁוֹמֵר הַגְּנִיזָה',
    roleTitleHe: 'מנהיג החבורה ומפענח החותמות',
    cost: 560,
    rarity: 'אגדי',
    stars: 5,
    portraitPath: '/images/rashi/hero-eitan.webp',
    superpowerHe: 'מאחד את כוחות כל חמשת החברים מול החידות הקשות ביותר',
    skillFocusHe: 'שליטה מלאה ללא ניקוד והבנה עמוקה',
    mottoNikud: 'יַחַד, כָּל חֲבוּרַת רַשִׁ״י פּוֹתֶרֶת כָּל תַּעֲלוּמָה!',
    mottoFr: 'Ensemble, le club Rashi résout même les plus grands mystères !',
    colorTheme: '#EDE9FE',
    accentHex: '#5B21B6',
  },
];

export interface SagaCampaignMeta {
  id: SagaCampaignId;
  titleNikud: string;
  subtitleHe: string;
  badgeHe: string;
  totalWeeksNote: string;
}

export const ACTIVE_SAGA_CAMPAIGNS: SagaCampaignId[] = ['saga-genizah'];

export const SAGA_CAMPAIGNS: Partial<Record<SagaCampaignId, SagaCampaignMeta>> & {
  'saga-genizah': SagaCampaignMeta;
} = {
  'saga-genizah': {
    id: 'saga-genizah',
    titleNikud: 'תַּעֲלוּמַת הַמְּגִלָּה הָאֲבוּדָה בִּגְנִיזַת רַשִׁ״י',
    subtitleHe: '12 פרקים בהמשכים לרוחב 4 שערים — מסע עלילתי שלם בעקבות רמזים נסתרים בירושלים ובארץ ישראל.',
    badgeHe: 'העלילה הראשית (12 פרקים)',
    totalWeeksNote: 'מלווה את מסע הלמידה בקצב המאמץ האישי',
  },
};

export function getSagaCampaignMeta(id?: SagaCampaignId): SagaCampaignMeta {
  return (id && SAGA_CAMPAIGNS[id]) || SAGA_CAMPAIGNS['saga-genizah'];
}

interface SeedEpSpec {
  id: string;
  campaignId: SagaCampaignId | 'hero-side';
  episodeNumber: number;
  requiredHeroId?: RashiHeroId;
  requiredTotalEffortPoints: number;
  gateLabelHe: string;
  titleNikud: string;
  summaryHe: string;
  sceneA: RashiSceneId;
  sceneB: RashiSceneId;
  heroA: RashiHeroId;
  heroB: RashiHeroId;
  effect: AmbientEffect;
  p1He: string;
  p1Fr: string;
  p2He: string;
  p2Fr: string;
  p3He: string;
  p3Fr: string;
  c1Q: string;
  c1Opts: string[];
  c1Idx: number;
  c1ExpHe: string;
  c1ExpFr: string;
  c2Q: string;
  c2Opts: string[];
  c2Idx: number;
  c2ExpHe: string;
  c2ExpFr: string;
  clueTitleHe: string;
  clueEmoji: string;
}

const PANEL_MOTION_SETS: [CameraMotion, CameraMotion, CameraMotion][] = [
  ['zoom-in', 'pan-left', 'zoom-out'],
  ['pan-right', 'zoom-in', 'pan-up'],
  ['zoom-out', 'pan-right', 'zoom-in'],
  ['pan-up', 'pan-left', 'pan-right'],
];

function buildEp(s: SeedEpSpec): RashiEpisode {
  const [m0, m1, m2] = PANEL_MOTION_SETS[(s.episodeNumber - 1) % PANEL_MOTION_SETS.length];
  return {
    id: s.id,
    campaignId: s.campaignId,
    episodeNumber: s.episodeNumber,
    requiredHeroId: s.requiredHeroId,
    requiredTotalEffortPoints: s.requiredTotalEffortPoints,
    gateLabelHe: s.gateLabelHe,
    titleNikud: s.titleNikud,
    summaryHe: s.summaryHe,
    panels: [
      {
        sceneId: s.sceneA,
        speakerHeroId: s.heroA,
        cameraMotion: m0,
        ambientEffect: s.effect,
        bubbleNikud: s.p1He,
        hintFr: s.p1Fr,
      },
      {
        sceneId: s.sceneA,
        speakerHeroId: s.heroB,
        cameraMotion: m1,
        ambientEffect: s.effect,
        bubbleNikud: s.p2He,
        hintFr: s.p2Fr,
      },
      {
        sceneId: s.sceneB,
        speakerHeroId: s.heroA,
        cameraMotion: m2,
        ambientEffect: 'sparkles',
        bubbleNikud: s.p3He,
        hintFr: s.p3Fr,
      },
    ],
    challenges: [
      {
        questionNikud: s.c1Q,
        options: s.c1Opts,
        correctIndex: s.c1Idx,
        explanationHe: s.c1ExpHe,
        explanationFr: s.c1ExpFr,
      },
      {
        questionNikud: s.c2Q,
        options: s.c2Opts,
        correctIndex: s.c2Idx,
        explanationHe: s.c2ExpHe,
        explanationFr: s.c2ExpFr,
      },
    ],
    clueTitleHe: s.clueTitleHe,
    clueEmoji: s.clueEmoji,
    rewardCoins: 30,
  };
}

const GENIZAH_SPECS: SeedEpSpec[] = [
  {
    id: 'ep-gen-01',
    campaignId: 'saga-genizah',
    episodeNumber: 1,
    requiredTotalEffortPoints: 0,
    gateLabelHe: 'שער א׳ — התגלית בחצר רש״י',
    titleNikud: 'פֶּרֶק 1: הַמַּפְתֵּחַ הַיָּשָׁן שֶׁל תַּלְמוּד הַתּוֹרָה',
    summaryHe: 'דני מוצא פתק ישן וחתום מתחת לספסל העץ בבית המדרש.',
    sceneA: 'scene-beitmidrash',
    sceneB: 'scene-library',
    heroA: 'rashi-dani',
    heroB: 'rashi-shmuel',
    effect: 'sparkles',
    p1He: 'תִּרְאוּ מָה מָצָאתִי מִתַּחַת לַסַּפְסָל! מַפְתֵּחַ עַתִּיק וּפֶתֶק עִם צִיּוּר שֶׁל דּוּכִיפַת!',
    p1Fr: 'Regardez ce que j’ai trouvé sous le banc : une vieille clé et un billet avec une huppe !',
    p2He: 'דָּנִי, זֶה סֵמֶל הַגְּנִיזָה הַיְּשָׁנָה! אֲבָל הַמִּלָּה הָרִאשׁוֹנָה בַּפֶּתֶק מְטֻשְׁטֶשֶׁת — הַאִם כָּתוּב סֵפֶר אוֹ סַפָּר?',
    p2Fr: 'C’est le symbole de la vieille Guenizah ! Mais le mot est flou : Séfer (livre) ou Sapar (coiffeur) ?',
    p3He: 'שַׂמְנוּ אֶת הַזְּכוּכִית הַמַּגְדֶּלֶת — וְהַנִּקּוּד נֶחְשַׂף! בּוֹאוּ נִבְדֹּק אֶת פֵּרוּשׁ הָרֶמֶז כְּדֵי לִפְתֹּחַ אֶת הַדֶּלֶת.',
    p3Fr: 'La loupe révèle les voyelles ! Vérifions le sens de l’indice pour ouvrir la porte.',
    c1Q: 'מָה פֵּרוּשׁ הַמִּלָּה "סֵפֶר" בַּפֶּתֶק שֶׁל דָּנִי?',
    c1Opts: ['סַפָּר שֶׁגּוֹזֵר שֵׂעָר', 'סֵפֶר שֶׁקּוֹרְאִים בּוֹ', 'סִפּוּר קָצָר'],
    c1Idx: 1,
    c1ExpHe: 'סֵפֶר (בצירה-סגול) הוא ספר קריאה או חומש!',
    c1ExpFr: 'Séfer signifie un livre, tandis que Sapar est un coiffeur.',
    c2Q: 'אֵיזֶה מִשְׁפָּט מַתְאִים לְתֵאוּר הַמִּלָּה "הַמַּפְתֵּחַ"?',
    c2Opts: ['הַמַּפְתֵּחַ הַיָּשָׁן פּוֹתֵחַ אֶת הַשַּׁעַר', 'הַמַּפְתֵּחַ הַיְּשָׁנָה פּוֹתַחַת אֶת הַשַּׁעַר', 'הַמַּפְתֵּחַ גְּדוֹלוֹת'],
    c2Idx: 0,
    c2ExpHe: 'למרות שבצרפתית אומרים מפתח בלשון נקבה, בעברית מַפְתֵּחַ הוא זכר!',
    c2ExpFr: 'Piège du français : même si "clé" est féminin, Maftéaḥ est masculin en hébreu !',
    clueTitleHe: 'מפתח הפליז של ספריית רש״י',
    clueEmoji: '🗝️',
  },
  {
    id: 'ep-gen-02',
    campaignId: 'saga-genizah',
    episodeNumber: 2,
    requiredTotalEffortPoints: 80,
    gateLabelHe: 'שער א׳ — התגלית בחצר רש״י',
    titleNikud: 'פֶּרֶק 2: דֶּלֶת הַסְּפָרִים הַנִּסְתֶּרֶת',
    summaryHe: 'החבורה פותחת ארון עתיק ומגלה כתב חידה על האות ה׳ בתחילת מילה.',
    sceneA: 'scene-library',
    sceneB: 'scene-library',
    heroA: 'rashi-shmuel',
    heroB: 'rashi-dani',
    effect: 'sparkles',
    p1He: 'הַמַּפְתֵּחַ פָּתַח אֶת הָאָרוֹן! עַל הַמַּדָּף יֵשׁ מְגִלָּה וְעָלֶיהָ חוֹתָם בְּצֶבַע זָהָב.',
    p1Fr: 'La clé a ouvert l’armoire ! Sur l’étagère se trouve un parchemin scellé d’or.',
    p2He: 'כָּתוּב פֹּה רֶמֶז עַל אוֹתִיּוֹת שֶׁנִּשְׁמָעוֹת דּוֹמוֹת: ה׳, ע׳ וְא׳! אַל תִּתְבַּלְבְּלוּ בַּגְּרוֹנִיּוֹת!',
    p2Fr: 'Attention aux lettres gutturales qui se ressemblent à l’oreille !',
    p3He: 'אִם נִקְרָא אֶת שְׁתֵּי הַחִידוֹת בְּדִיּוּק, נְקַבֵּל אֶת כִּוּוּן הַנְּסִיעָה הַבָּא.',
    p3Fr: 'Si on lit les deux énigmes avec précision, on aura la prochaine direction.',
    c1Q: 'אֵיזוֹ מִלָּה פֵּרוּשָׁהּ "מְקוֹמוֹת גְּבוֹהִים מְאֹד בַּטֶּבַע, כְּמוֹ הַחֶרְמוֹן"?',
    c1Opts: ['עָרִים', 'הָרִים', 'אֲוִיר'],
    c1Idx: 1,
    c1ExpHe: 'הָרִים (עם ה׳) = הרים גבוהים, עָרִים (עם ע׳) = ערים גדולות.',
    c1ExpFr: 'Harim avec Hé = montagnes ; Arim avec Ayin = villes.',
    c2Q: 'הַשְׁלֵם אֶת הַמִּשְׁפָּט: אֲנַחְנוּ פּוֹתְחִים ___ הָאָרוֹן בַּסִּפְרִיָּה.',
    c2Opts: ['שֶׁל', 'אֶת', 'אֵצֶל'],
    c2Idx: 1,
    c2ExpHe: 'כאשר הארון מיודע ("הָאָרוֹן") ואנחנו פותחים אותו — מוסיפים "אֶת"!',
    c2ExpFr: 'Avec un nom défini ("ha-aron"), on ajoute "èt" après le verbe.',
    clueTitleHe: 'פנקס החידות של הספרייה',
    clueEmoji: '📓',
  },
  {
    id: 'ep-gen-03',
    campaignId: 'saga-genizah',
    episodeNumber: 3,
    requiredTotalEffortPoints: 170,
    gateLabelHe: 'שער א׳ — התגלית בחצר רש״י',
    titleNikud: 'פֶּרֶק 3: הַשִּׁיר הַסּוֹדִי בְּחֲצַר הָעִיר הָעַתִּיקָה',
    summaryHe: 'יוסף המנגן מפענח תווים חבויים המוסתרים בין שורות חומש שמות.',
    sceneA: 'scene-oldcity',
    sceneB: 'scene-beitmidrash',
    heroA: 'rashi-yosef',
    heroB: 'rashi-dani',
    effect: 'notes',
    p1He: 'הַתָּוִים עַל הַפֶּתֶק הֵם מַנְגִּינָה עַתִּיקָה! אֲבָל אֲנִי צָרִיךְ שֶׁתַּעַזְרוּ לִי לִמְצֹא מִלִּים מֵחֻמַּשׁ שְׁמוֹת!',
    p1Fr: 'Les notes sur le papier forment une mélodie ancienne ! Aidez-moi avec les mots de Chemot !',
    p2He: 'בְּסֵפֶר שְׁמוֹת כָּתוּב שֶׁהַסְּנֶה בּוֹעֵר בָּאֵשׁ וְאֵינֶנּוּ אֻכָּל — אֵיזֶה נֵס גָּדוֹל!',
    p2Fr: 'Dans le livre de Chemot, le buisson brûlait mais ne se consumait pas !',
    p3He: 'הִזָּהֲרוּ! לַמִּלִּים "שֻׁלְחָן" וְ"רוּחַ" יֵשׁ מִין שׁוֹנֶה בְּעִבְרִית וּבְצָרְפָתִית.',
    p3Fr: 'Attention au genre de "choulḥan" (table) et "rouaḥ" (vent) !',
    c1Q: 'מָה פֵּרוּשׁ הַבִּטּוּי מֵחֻמַּשׁ שְׁמוֹת "וְהַסְּנֶה אֵינֶנּוּ אֻכָּל"?',
    c1Opts: ['הַשִּׂיחַ לֹא נִשְׂרָף וְלֹא נֶעֱלָם', 'הַמַּיִם הָיוּ קָרִים', 'הַשֶּׁמֶשׁ זָרְחָה בַּלַּיְלָה'],
    c1Idx: 0,
    c1ExpHe: 'אֵינֶנּוּ אֻכָּל — האש בערה בתוך הסנה, והשיח נשאר שלם ולא נשרף.',
    c1ExpFr: 'Le buisson brûlait dans le feu sans jamais être consumé.',
    c2Q: 'בְּחַר אֶת הַמִּשְׁפָּט הַנָּכוֹן בְּעִבְרִית:',
    c2Opts: ['הַשֻּׁלְחָן בַּכִּתָּה גְּדוֹלָה', 'הַשֻּׁלְחָן בַּכִּתָּה גָּדוֹל', 'הַשֻּׁלְחָן שֶׁלָּנוּ יָפוֹת'],
    c2Idx: 1,
    c2ExpHe: 'בעברית שֻׁלְחָן הוא זָכָר יחיד — הַשֻּׁלְחָן הַגָּדוֹל!',
    c2ExpFr: 'Même si "une table" est féminin en français, Choulḥan est masculin !',
    clueTitleHe: 'תו הנגינה של החומש',
    clueEmoji: '🎵',
  },
  {
    id: 'ep-gen-06',
    campaignId: 'saga-genizah',
    episodeNumber: 4,
    requiredTotalEffortPoints: 270,
    gateLabelHe: 'שער ב׳ — מסע אל אגם החולה',
    titleNikud: 'פֶּרֶק 4: מִבְחַן הָרוּחַ וְהַשֶּׁמֶשׁ בַּצָּפוֹן',
    summaryHe: 'רוח חזקה נושבת בחולה ומבלבלת שלטי הכוונה בשמורה.',
    sceneA: 'scene-hula',
    sceneB: 'scene-galilee',
    heroA: 'rashi-yehuda',
    heroB: 'rashi-ariel',
    effect: 'birds',
    p1He: 'הָרוּחַ מֵהַחֶרְמוֹן נוֹשֶׁבֶת חָזָק וְהֵעִיפָה אֶת שִׁלְטֵי הַכִּוּוּן שֶׁל הַשְּׁמוּרָה!',
    p1Fr: 'Le vent fort du Hermon a fait voler les panneaux de direction de la réserve !',
    p2He: 'נִזְכֹּר תָּמִיד: גַּם "אֶרֶץ" וְגַם "צִפּוֹר" הֵן נְקֵבָה בְּעִבְרִית — הָאֶרֶץ הַיָּפָה וְהַצִּפּוֹר הַקְּטַנָּה!',
    p2Fr: 'Souvenons-nous : ha-Érets (le pays) et ha-Tsipor (l’oiseau) sont féminins en hébreu !',
    p3He: 'נִשְׁמֹר הֵיטֵב עַל הַהֶבְדֵּל בֵּין זָכָר וּנְקֵבָה — וְהַמַּסָּע מַמְשִׁיךְ!',
    p3Fr: 'En maîtrisant ces accords, la suite du voyage s’éclaircit.',
    c1Q: 'בְּחַר אֶת הַצֵּרוּף הַמְּדֻיָּק בְּעִבְרִית:',
    c1Opts: ['הָאֶרֶץ הַיָּפֶה וְהַצִּפּוֹר הַקָּטָן', 'הָאֶרֶץ הַיָּפָה וְהַצִּפּוֹר הַקְּטַנָּה', 'הָאֶרֶץ יָפִים וְהַצִּפּוֹר קְטַנָּה'],
    c1Idx: 1,
    c1ExpHe: 'אֶרֶץ = נקבה (יָפָה), צִפּוֹר = נקבה (קְטַנָּה) — להבדיל מצרפתית שבה שתיהן זכר!',
    c1ExpFr: 'En hébreu, Érets et Tsipor sont au féminin : ha-Érets ha-yafah, ha-Tsipor ha-qetanah !',
    c2Q: 'מָה הָעוֹנָה שֶׁבָּהּ יוֹרְדִים רֹב הַגְּשָׁמִים בְּיִשְׂרָאֵל וּמַזְכִּירִים בַּתְּפִלָּה "מַשִּׁיב הָרוּחַ"?',
    c2Opts: ['הַקַּיִץ', 'הַחֹרֶף', 'חֹדֶשׁ אָב'],
    c2Idx: 1,
    c2ExpHe: 'בחורף אנו אומרים משיב הרוח ומוריד הגשם בהודיה לה׳!',
    c2ExpFr: 'C’est en hiver (ha-Ḥorèf) qu’on récite Machiv ha-rouaḥ.',
    clueTitleHe: 'מצפן הרוחות של עמק החולה',
    clueEmoji: '🧭',
  },
  {
    id: 'ep-gen-07',
    campaignId: 'saga-genizah',
    episodeNumber: 5,
    requiredTotalEffortPoints: 380,
    gateLabelHe: 'שער ב׳ — מסע אל אגם החולה',
    titleNikud: 'פֶּרֶק 5: תֵּיבַת הַגֹּמֶא שֶׁעַל הַמַּיִם',
    summaryHe: 'ממצא מפתיע על שפת האגם מזכיר מילים חשובות מסיפור יציאת מצרים.',
    sceneA: 'scene-hula',
    sceneB: 'scene-library',
    heroA: 'rashi-shmuel',
    heroB: 'rashi-yehuda',
    effect: 'birds',
    p1He: 'רְאוּ אֶת צִמְחֵי הַגֹּמֶא לְיַד הַמַּיִם! כָּל הַמָּקוֹם הַזֶּה מַזְכִּיר אֶת תֵּיבַת מֹשֶׁה בְּסֵפֶר שְׁמוֹת!',
    p1Fr: 'Regardez ces roseaux au bord de l’eau ! Comme le berceau de Moché dans Chemot !',
    p2He: 'נָכוֹן, וּמַה פֵּרוּשׁ הַמִּלָּה "תֵּבָה" בַּפָּסוּק? לֹא מִלָּה בִּכְתִיבָה — אֶלָּא קֻפְסָה קְטַנָּה וּסְגוּרָה הַשָּׁטָה עַל הַיְּאֹר!',
    p2Fr: 'Oui, Téva ici veut dire un petit coffre flottant sur le fleuve !',
    p3He: 'בּוֹאוּ נְחַבֵּר אֶת אוֹצַר הַמִּלִּים שֶׁל הַתּוֹרָה עִם עִבְרִית הַיּוֹמְיוֹם.',
    p3Fr: 'Relions ce vocabulaire du Ḥoumach à l’hébreu moderne.',
    c1Q: 'בְּסֵפֶר שְׁמוֹת "וַתִּקַּח לוֹ תֵּבַת גֹּמֶא" — מָה הַחֹמֶר שֶׁמִּמֶּנּוּ הֵכִינוּ אֶת הַתֵּבָה?',
    c1Opts: ['בַּרְזֶל וּנְחֹשֶׁת', 'צֶמַח הַגֹּמֶא שֶׁגָּדֵל עַל שְׂפַת הַנָּהָר', 'אֶבֶן יְרוּשַׁלְמִית'],
    c1Idx: 1,
    c1ExpHe: 'גֹּמֶא הוא צמח גמיש שגדל על שפת המים ויכול לצוף היטב.',
    c1ExpFr: 'Gomé désigne une plante aquatique souple (le papyrus/roseau).',
    c2Q: 'מָה פֵּרוּשׁ הַמִּלָּה "תֵּבָה" בְּסִפּוּר מֹשֶׁה עַל הַיְּאֹר?',
    c2Opts: ['מִלָּה כְּתוּבָה בַּסֵּפֶר', 'בַּיִת גָּבוֹהַּ מֵאֶבֶן', 'קֻפְסָה קְטַנָּה וּסְגוּרָה הַשָּׁטָה עַל הַיְּאֹר'],
    c2Idx: 2,
    c2ExpHe: 'בְּסִפּוּר מֹשֶׁה, "תֵּבָה" הִיא קֻפְסָה סְגוּרָה וַעֲטוּפָה הַשָּׁטָה עַל הַמַּיִם!',
    c2ExpFr: 'Dans l’histoire de Moché, « Téva » signifie un petit coffre fermé qui flotte sur le fleuve.',
    clueTitleHe: 'דגם תיבת הגומא הזעירה',
    clueEmoji: '⛵',
  },
  {
    id: 'ep-gen-08',
    campaignId: 'saga-genizah',
    episodeNumber: 6,
    requiredTotalEffortPoints: 500,
    gateLabelHe: 'שער ב׳ — מסע אל אגם החולה',
    titleNikud: 'פֶּרֶק 6: שִׁירַת הָעֲגָלוֹת וְאוֹתִיּוֹת הַשִּׁמּוּשׁ',
    summaryHe: 'במחסן החקלאי בגליל ממתינים שקים עם תוויות ב-מ, ל, כ, ב.',
    sceneA: 'scene-galilee',
    sceneB: 'scene-hula',
    heroA: 'rashi-ariel',
    heroB: 'rashi-dani',
    effect: 'sparkles',
    p1He: 'עַל כָּל שַׂק מֻדְבֶּקֶת פִּתְקִית: בַּשָּׂדֶה, מֵהַשָּׂדֶה, לַשָּׂדֶה, כַּשָּׂדֶה!',
    p1Fr: 'Chaque sac porte un préfixe : dans (Bet), depuis (Mem), vers (Lamed), comme (Kaf) !',
    p2He: 'חָשׁוּב לָדַעַת מָה מוֹסִיפָה כָּל אוֹת שִׁמּוּשׁ כְּדֵי לֹא לְהַחְלִיף בֵּין "בְּיָד" לְ"מִיָּד"!',
    p2Fr: 'Il est essentiel de distinguer chaque préfixe !',
    p3He: 'אִם נְמַיֵּן אֶת הַפְּתָקִיּוֹת נָכוֹן, הַמַּעֲבָר אֶל גֶּשֶׁר הַכִּנֶּרֶת יִפָּתַח!',
    p3Fr: 'En classant bien ces étiquettes, la suite vers le Kinneret s’ouvrira.',
    c1Q: 'אֵיזֶה בִּטּוּי פֵּרוּשׁוֹ "בְּתוֹךְ הַכִּתָּה"?',
    c1Opts: ['מֵהַכִּתָּה', 'בַּכִּתָּה', 'כַּכִּתָּה'],
    c1Idx: 1,
    c1ExpHe: 'האות ב׳ מציינת "בתוך" — בַּכִּתָּה.',
    c1ExpFr: 'La lettre Bet indique le lieu "dans" : ba-kita.',
    c2Q: 'מָתַי מִשְׁתַּמְּשִׁים בְּ"כְּמוֹ" אוֹ בְּ"כְּפִי" בְּמִשְׁפָּט?',
    c2Opts: ['כְּשֶׁרוֹצִים לְהַשְׁווֹת בֵּין שְׁנֵי דְּבָרִים', 'כְּשֶׁרוֹצִים לְסַפֵּר מָתַי הָיְתָה שַׁבָּת', 'כְּשֶׁשּׁוֹאֲלִים אֵיפֹה'],
    c2Idx: 0,
    c2ExpHe: 'המילים "כמו" ו"כפי" והאות כ׳ משמשות להשוואה ודמיון.',
    c2ExpFr: 'Kemo / Kefi servent à comparer deux éléments.',
    clueTitleHe: 'חותם ארבע אותיות השימוש (בכל״ם)',
    clueEmoji: '🔖',
  },
  {
    id: 'ep-gen-09',
    campaignId: 'saga-genizah',
    episodeNumber: 7,
    requiredTotalEffortPoints: 630,
    gateLabelHe: 'שער ב׳ — מסע אל אגם החולה',
    titleNikud: 'פֶּרֶק 7: צְרוֹר הַמִּצְווֹת לִקְרַאת שַׁבָּת וְחַג',
    summaryHe: 'יום שישי אחר הצהריים בגליל — החבורה מתארגנת לכבוד שבת ולומדת מונחים מפניני הלכה.',
    sceneA: 'scene-beitmidrash',
    sceneB: 'scene-galilee',
    heroA: 'rashi-shmuel',
    heroB: 'rashi-yosef',
    effect: 'notes',
    p1He: 'הַשֶּׁמֶשׁ כְּבָר מִתְקָרֶבֶת לְהָרֵי הַגָּלִיל! מַמָּשׁ מַרְגִּישִׁים אֶת כְּנִיסַת הַשַּׁבָּת הַמַּלְכָּה.',
    p1Fr: 'Le soleil descend vers les montagnes de Galilée, on sent l’arrivée du Chabbat !',
    p2He: 'בִּזְמַן הַכָּנַת הַנֵּרוֹת וְסִדּוּר הַשֻּׁלְחָן, בּוֹאוּ נִבְדֹּק מֻשָּׂג מֵהַהֲלָכָה וּבִטּוּי זְמַן חָשׁוּב.',
    p2Fr: 'Vérifions deux beaux mots de la Halakha pour Chabbat et les fêtes.',
    p3He: 'בְּשַׁבָּת הָרֶצֶף שֶׁלָּכֶם שָׁמוּר וּמֻגָּן — תָּנוּחוּ וְתִשְׂמְחוּ עִם הַמִּשְׁפָּחָה!',
    p3Fr: 'Pendant Chabbat votre série est protégée — profitez de Chabbat en famille !',
    c1Q: 'מַדּוּעַ מַדְלִיקִים נֵרוֹת שַׁבָּת עַל פִּי הַהֲלָכָה?',
    c1Opts: ['לִכְבוֹד שַׁבָּת, לְאוֹרָה וּלְשָׁלוֹם בַּבַּיִת', 'כְּדֵי לְקָרֵר אֶת הַחֶדֶר', 'רַק בַּחֹרֶף'],
    c1Idx: 0,
    c1ExpHe: 'נרות שבת מביאים כבוד שבת, עונג שבת ושלום בית.',
    c1ExpFr: 'Les bougies de Chabbat apportent honneur, joie et paix dans la maison.',
    c2Q: 'אֵיזֶה בִּטּוּי מַרְאֶה שֶׁפְּעֻלָּה קָרְתָה מֻקְדָּם יוֹתֵר, כְּמוֹ הַדְלָקַת נֵרוֹת קֹדֶם לִכְנִיסַת הַשַּׁבָּת?',
    c2Opts: ['לְאַחַר מִכֵּן', 'לִפְנֵי שֶׁ...', 'לְמָחֳרָת'],
    c2Idx: 1,
    c2ExpHe: '"לִפְנֵי שֶׁ..." מראה שהפעולה נעשתה מוקדם יותר — לפני כניסת השבת.',
    c2ExpFr: '"Lifné ché..." signifie "avant que..." et indique l’ordre dans le temps.',
    clueTitleHe: 'פמוט השבת הנוצץ',
    clueEmoji: '🕯️',
  },
  {
    id: 'ep-gen-12',
    campaignId: 'saga-genizah',
    episodeNumber: 8,
    requiredTotalEffortPoints: 770,
    gateLabelHe: 'שער ג׳ — תעלומת מערת יהודה',
    titleNikud: 'פֶּרֶק 8: כּוֹס הַכֶּסֶף וּמַלְכֹּדוֹת הַמִּין',
    summaryHe: 'תיבת מתכת במערה מכילה כלי כסף שעליהם חרוטות מילים מתעתעות לדוברי צרפתית.',
    sceneA: 'scene-cave',
    sceneB: 'scene-library',
    heroA: 'rashi-yosef',
    heroB: 'rashi-ariel',
    effect: 'lantern',
    p1He: 'הַבִּיטוּ! כּוֹס כֶּסֶף עַתִּיקָה עַל מַדָּף הָאֶבֶן — אֲבָל הַתִּיבָה שׁוֹאֶלֶת: "כּוֹס גָּדוֹל אוֹ כּוֹס גְּדוֹלָה?"',
    p1Fr: 'Une coupe en argent ! Mais attention : "Koss" est-elle masculin ou féminin en hébreu ?',
    p2He: 'הִזָּהֲרוּ! בְּצָרְפָתִית אוֹמְרִים כּוֹס בִּלְשׁוֹן זָכָר, אֲבָל בְּעִבְרִית הַמִּלָּה "כּוֹס" הִיא נְקֵבָה — כּוֹס מְלֵאָה!',
    p2Fr: 'Piège inverse ! En français "un verre" est masculin, mais "Koss" est féminin !',
    p3He: 'אֲנִי כְּבָר מַמְצִיא שִׁיר עַל כָּל הַכֵּלִים בַּבַּיִת!',
    p3Fr: 'Yosef prépare déjà une chanson sur ces genres piégeux !',
    c1Q: 'בְּחַר אֶת הַמִּשְׁפָּט הַנָּכוֹן בְּעִבְרִית:',
    c1Opts: ['אֲנִי שׁוֹתֶה מִכּוֹס נְקִיָּה וּמְלֵאָה', 'אֲנִי שׁוֹתֶה מִכּוֹס נָקִי וּמָלֵא', 'הַכּוֹס שֶׁלִּי חַם'],
    c1Idx: 0,
    c1ExpHe: 'כּוֹס בעברית היא נקבה יחידה — כּוֹס נְקִיָּה וּמְלֵאָה!',
    c1ExpFr: 'Koss est féminin en hébreu : koss neqiyah ou-melé’ah.',
    c2Q: 'מָה נָכוֹן לְגַבֵּי הַמִּלִּים "צַלַּחַת" וְ"עִיר"?',
    c2Opts: ['שְׁתֵּיהֶן נְקֵבָה', 'שְׁתֵּיהֶן זָכָר', 'צַלַּחַת זָכָר וְעִיר נְקֵבָה'],
    c2Idx: 0,
    c2ExpHe: 'צַלַּחַת גדולה ועִיר יפה — שתיהן נקבה בעברית!',
    c2ExpFr: 'Tsalaḥat (assiette) et Ir (ville) sont toutes les deux féminines.',
    clueTitleHe: 'טבעת האיזון של כוס הכסף',
    clueEmoji: '🥛',
  },
  {
    id: 'ep-gen-13',
    campaignId: 'saga-genizah',
    episodeNumber: 9,
    requiredTotalEffortPoints: 920,
    gateLabelHe: 'שער ג׳ — תעלומת מערת יהודה',
    titleNikud: 'פֶּרֶק 9: מְכוֹנַת הַגַּלְגַּלִּים שֶׁל אֲרִיאֵל',
    summaryHe: 'מנגנון אבנים מסתובב דורש להשלים תיקוני ניסוח ישראלי מדויק.',
    sceneA: 'scene-cave',
    sceneB: 'scene-beitmidrash',
    heroA: 'rashi-ariel',
    heroB: 'rashi-eitan',
    effect: 'sparkles',
    p1He: 'הִנֵּה מַנְגָּנוֹן שֶׁל שְׁלֹשָׁה גַּלְגַּלֵּי שִׁנַּיִם! כְּדֵי לְסוֹבֵב אוֹתָם צָרִיךְ דִּקְדּוּק עִבְרִי מְדֻיָּק.',
    p1Fr: 'Trois engrenages attendent notre précision en syntaxe hébraïque !',
    p2He: 'תָּמִיד נִבְדֹּק: אֵיךְ אוֹמְרִים גִּיל שֶׁל יֶלֶד? "אֲנִי בֶּן שְׁמוֹנֶה", לֹא "יֵשׁ לִי שְׁמוֹנֶה שָׁנִים"!',
    p2Fr: 'En hébreu on dit "Ani ben chemoneh", jamais "j’ai 8 ans" mot à mot !',
    p3He: 'עוֹד רֶגַע וְכָל מַנְגָּנוֹן הַמְּעָרָה מְאַפְשֵׁר כְּנִיסָה לַכַּסֶּפֶת!',
    p3Fr: 'Plus qu’un instant et le mécanisme nous laisse passer !',
    c1Q: 'אֵיךְ מַצִּיגִים גִּיל בְּעִבְרִית תַּקִּינָה?',
    c1Opts: ['יֵשׁ לִי תֵּשַׁע שָׁנִים', 'אֲנִי בֶּן תֵּשַׁע', 'אֲנִי שׁוֹמֵר תֵּשַׁע'],
    c1Idx: 1,
    c1ExpHe: 'אומרים "אֲנִי בֶּן תֵּשַׁע" (או "בַּת תֵּשַׁע" לבנות).',
    c1ExpFr: 'Pour dire son âge : Ani ben / bat + le nombre.',
    c2Q: 'אֵיזֶה מִשְׁפָּט מִשְׁתַּמֵּשׁ נָכוֹן בְּמִלַּת הַיַּחַס "אֵצֶל"?',
    c2Opts: ['אֲנִי מִתְאָרֵחַ אֵצֶל סַבָּא וְסָבְתָא בְּשַׁבָּת', 'אֲנִי אוֹכֵל אֵצֶל הַמַּחְבֶּרֶת', 'הַסֵּפֶר אֵצֶל הַשָּׁמַיִם'],
    c2Idx: 0,
    c2ExpHe: '"אֵצֶל" משמשת לציון מיקום בבית של אדם (אצל סבא וסבתא, אצל המורה).',
    c2ExpFr: '"Étsel" équivaut à "chez" quelqu’un !',
    clueTitleHe: 'גלגל השיניים הזוהר',
    clueEmoji: '⚙️',
  },
  {
    id: 'ep-gen-15',
    campaignId: 'saga-genizah',
    episodeNumber: 10,
    requiredTotalEffortPoints: 1080,
    gateLabelHe: 'שער ג׳ — תעלומת מערת יהודה',
    titleNikud: 'פֶּרֶק 10: הַחֲזָרָה אֶל חוֹמוֹת יְרוּשָׁלַיִם',
    summaryHe: 'בדרך חזרה לירושלים מסכמים את רמזי המדבר ועולים אל השער הרביעי.',
    sceneA: 'scene-oldcity',
    sceneB: 'scene-oldcity',
    heroA: 'rashi-eitan',
    heroB: 'rashi-yehuda',
    effect: 'birds',
    p1He: 'אֵיזֶה מַרְאֶה מַרְהִיב! אֲנַחְנוּ חוֹזְרִים אֶל חוֹמוֹת יְרוּשָׁלַיִם עִם כָּל הָרְמָזִים.',
    p1Fr: 'Quel spectacle magnifique ! Nous voici de retour vers les murailles de Jérusalem.',
    p2He: 'זֶה הַזְּמַן לִבְדֹּק אִם אֲנַחְנוּ מְזַהִים כָּל פְּרָט בַּמַּסָּע שֶׁלָּנוּ כְּמוֹ בּוֹגְרֵי שַׁעַר ג׳.',
    p2Fr: 'Testons notre compréhension fine pour passer à la dernière porte.',
    p3He: 'שַׁעַר ד׳ הוּא שַׁעַר הַשִּׂיא — בּוֹ נַגִּיעַ לִשְׁלִיטָה אֲמִתִּית בַּשָּׂפָה!',
    p3Fr: 'La Porte 4 est l’étape finale vers la maîtrise de l’hébreu !',
    c1Q: 'קְרָא: "אֵיתָן הִבִּיט בָּעִיר הַזְּהֻבָּה וְחִיֵּךְ, כִּי יָדַע שֶׁהַחֲבוּרָה קְרוֹבָה לַפִּתָּרוֹן." מָה הִרְגִּישׁ אֵיתָן?',
    c1Opts: ['בִּטָּחוֹן וְשִׂמְחָה', 'פַּחַד וְעֶצֶב', 'שִׁעֲמוּם'],
    c1Idx: 0,
    c1ExpHe: 'איתן חייך מתוך ביטחון ושמחה שהם קרובים לפתרון.',
    c1ExpFr: 'Eitan souriait avec joie et confiance.',
    c2Q: 'אֵיזֶה פֹּעַל מַרְאֶה שֶׁהַדָּבָר יִקְרֶה בֶּעָתִיד?',
    c2Opts: ['לָמַדְנוּ', 'נִלְמַד', 'לוֹמְדִים'],
    c2Idx: 1,
    c2ExpHe: 'הפועל "נִלְמַד" (עם נ׳ בהתחלה לגוף מדברים) מציין זמן עתיד.',
    c2ExpFr: '"Nilmad" indique le futur ("nous apprendrons").',
    clueTitleHe: 'מגן הזהב של שער ג׳',
    clueEmoji: '🛡️',
  },
  {
    id: 'ep-gen-18',
    campaignId: 'saga-genizah',
    episodeNumber: 11,
    requiredTotalEffortPoints: 1250,
    gateLabelHe: 'שער ד׳ — פסגת לשון הקודש',
    titleNikud: 'פֶּרֶק 11: סֵדֶר הַשָּׁנָה הָעִבְרִית וְחַגֵּי יִשְׂרָאֵל',
    summaryHe: 'לוח אבן עגול בחצר הגניזה מסדר את מעגל החגים של השנה היהודית.',
    sceneA: 'scene-beitmidrash',
    sceneB: 'scene-oldcity',
    heroA: 'rashi-yosef',
    heroB: 'rashi-eitan',
    effect: 'notes',
    p1He: 'הִנֵּה הַלּוּחַ הָעִבְרִי הָעַתִּיק! בּוֹ נִזְכֹּר אֶת מַעֲגַל הַשָּׁנָה שֶׁלָּנוּ מֵרֹאשׁ הַשָּׁנָה וְעַד שָׁבוּעוֹת.',
    p1Fr: 'Voici le calendrier hébraïque ! Révisons l’enchaînement de nos fêtes.',
    p2He: 'כָּל חַג הוּא עוֹלָם שָׁלֵם שֶׁל מִצְווֹת, הוֹדָיָה וּסְפָרִים קְדוֹשִׁים!',
    p2Fr: 'Chaque fête apporte sa lumière, ses mitsvot et son vocabulaire !',
    p3He: 'בִּסְיוּם שְׁתֵּי הַשְּׁאֵלוֹת נַחְזֹר הַבַּיְתָה אֶל טֶקֶס הַסִּיּוּם!',
    p3Fr: 'Plus que deux questions avant le chapitre final !',
    c1Q: 'אֵיזֶה סֵדֶר חַגִּים הוּא הַסֵּדֶר הַנָּכוֹן בְּחֹדֶשׁ תִּשְׁרֵי?',
    c1Opts: ['סֻכּוֹת ← רֹאשׁ הַשָּׁנָה ← יוֹם כִּפּוּר', 'רֹאשׁ הַשָּׁנָה ← יוֹם הַכִּפּוּרִים ← סֻכּוֹת', 'פּוּרִים ← שָׁבוּעוֹת ← פֶּסַח'],
    c1Idx: 1,
    c1ExpHe: 'בתשרי מתקדמים מראש השנה ליום הכיפורים ומשם לשמחת סוכות ושמחת תורה.',
    c1ExpFr: 'Dans l’ordre : Roch Hachana, Yom Kippour, puis Soukkot.',
    c2Q: 'מָה מְצַיְּנִים בְּחַג הַחֲנֻכָּה?',
    c2Opts: ['פִּרְסוּם הַנֵּס, הַלֵּל וְהוֹדָאָה עַל נֵס פַּךְ הַשֶּׁמֶן וְנִצְחוֹן הַמַּכַּבִּים', 'קְצִיר הַחִטִּים', 'נְטִיעַת אִילָנוֹת'],
    c2Idx: 0,
    c2ExpHe: 'חנוכה נקבע לפרסום הנס בהדלקת הנרות, בהלל ובהודאה!',
    c2ExpFr: 'À ‘Hanoukkah on publie le miracle (Pirsoumé Nissa) avec les lumières et le Hallel.',
    clueTitleHe: 'לוּחַ מַעֲגַל הַשָּׁנָה',
    clueEmoji: '📆',
  },
  {
    id: 'ep-gen-20',
    campaignId: 'saga-genizah',
    episodeNumber: 12,
    requiredTotalEffortPoints: 1440,
    gateLabelHe: 'שער ד׳ — פסגת לשון הקודש',
    titleNikud: 'פֶּרֶק 12 (סִיּוּם הַמַּסָּע!): הָאוֹצָר בִּגְנִיזַת רַשִׁ״י',
    summaryHe: 'המגילה נפתחת ומתברר שהאוצר האמיתי הוא השליטה בלשון הקודש וחיבור הלבבות.',
    sceneA: 'scene-library',
    sceneB: 'scene-beitmidrash',
    heroA: 'rashi-eitan',
    heroB: 'rashi-dani',
    effect: 'sparkles',
    p1He: 'הַמְּגִלָּה נִפְתְּחָה! וּמָה כָּתוּב בָּהּ? "שְׂפַת אֱמֶת תִּכּוֹן לָעַד" — כָּל מִי שֶׁמִּתְאַמֵּץ קוֹנֶה חָכְמָה!',
    p1Fr: 'Le parchemin révèle son secret : la langue de vérité et l’effort quotidien bâtissent la sagesse !',
    p2He: 'חָבֵר שֶׁעָלָה מִצָּרְפַת אוֹ שֶׁגָּדַל בְּבַיִת דּוֹבֵר צָרְפָתִית — עַכְשָׁו הָעִבְרִית שֶׁלּוֹ בְּטוּחָה וְגֵאָה!',
    p2Fr: 'Maintenant votre hébreu est solide, confiant et plein de fierté !',
    p3He: 'כָּל הַכָּבוֹד לְךָ! סִיַּמְתָּ אֶת מַסַּע גְּנִיזַת רַשִׁ״י — תָּמִיד תּוּכַל לַחֲזֹר לְתַרְגֵּל וּלְחַזֵּק אֶת הָעִבְרִית שֶׁלְּךָ!',
    p3Fr: 'Félicitations ! Tu as terminé le voyage de la Guenizah de Rachi — tu peux toujours continuer à progresser en hébreu !',
    c1Q: 'מָה הַמֶּסֶר הַמֶּרְכָּזִי שֶׁל סִפּוּר הַמְּגִלָּה שֶׁל חֲבוּרַת רַשִׁ״י?',
    c1Opts: ['שֶׁכָּל אֶחָד יָכוֹל לְהַגִּיעַ לִשְׁלִיטָה בְּעִבְרִית בִּזְכוּת הַתְמָדָה וְסַקְרָנוּת', 'שֶׁרַק מִי שֶׁמְּמַהֵר מְנַצֵּחַ', 'שֶׁלֹּא צָרִיךְ לִלְמֹד'],
    c1Idx: 0,
    c1ExpHe: 'מאמץ קבוע, סקרנות ועזרה הדדית הופכים כל אחד לאלוף לשון הקודש!',
    c1ExpFr: 'Persévérance, curiosité et entraide font de chacun un champion en hébreu !',
    c2Q: 'מִי הַדְּמוּת שֶׁתַּפְקִידָהּ לִשְׁמֹר וּלְאַחֵד אֶת כָּל חַבְרֵי הַחֲבוּרָה?',
    c2Opts: ['יְהוּדָה הַסַּיָּר', 'אֵיתָן שׁוֹמֵר הַגְּנִיזָה', 'יוֹסֵף הַנַּגָּן'],
    c2Idx: 1,
    c2ExpHe: 'איתן שומר הגניזה איחד את כולם לאורך כל הדרך!',
    c2ExpFr: 'C’est Eitan, gardien de la Guenizah, qui réunit l’équipe !',
    clueTitleHe: 'כתר שלם — גיבור לשון הקודש',
    clueEmoji: '🏆',
  },
];

export const RASHI_EPISODES: RashiEpisode[] = GENIZAH_SPECS.map(buildEp);
