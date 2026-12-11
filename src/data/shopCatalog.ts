import type { Gender } from '../types/models';

export interface ShopItem {
  id: string;
  slot:
    | 'baseAvatar'
    | 'room'
    | 'companion'
    | 'studyRoom'
    | 'powerup'
    | 'hat'
    | 'sunglasses'
    | 'scarf'
    | 'kippah'
    | 'hair'
    | 'peyot'
    | 'shirt'
    | 'tzitzit'
    | 'glasses'
    | 'accessory';
  value: string;
  title: string;
  subtitle: string;
  cost: number;
  genderTarget: 'boys' | 'girls' | 'both';
  previewImg?: string;
  badge?: string;
  iconEmoji?: string;
  learningFactHe?: string;
  learningPerkHe?: string;
  accentColor?: string;
}

export const SHOP_ITEMS: ShopItem[] = [
  // =========================================================================
  // 1. בחירת דמות בסיסית נקייה ומאוירת (חינם לבחירה חופשית)
  // =========================================================================
  {
    id: 'av-base-1',
    slot: 'baseAvatar',
    value: 'base-1',
    title: 'דמות קלאסית • כיפה סרוגה כחולה',
    subtitle: 'שיער חום מסודר, כיפה סרוגה כחולה וחולצת תכלת',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-1.webp',
  },
  {
    id: 'av-base-2',
    slot: 'baseAvatar',
    value: 'base-2',
    title: 'מתולתל שמח • כיפת ירושלים זהב',
    subtitle: 'תלתלים כהים, כיפה סרוגה בדוגמת ירושלים וחולצת טורקיז',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-2.webp',
  },
  {
    id: 'av-base-3',
    slot: 'baseAvatar',
    value: 'base-3',
    title: 'מראה תלמיד חכם • כיפת קטיפה שחורה',
    subtitle: 'כיפת קטיפה מהודרת וחולצה מכופתרת בהירה',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-3.webp',
  },
  {
    id: 'av-base-4',
    slot: 'baseAvatar',
    value: 'base-4',
    title: 'כיפת נחמן סרוגה לבנה • חולצת זית',
    subtitle: 'כיפת נחמן סרוגה לבנה עם פונפון קטן ומראה שמח',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-4.webp',
  },
  {
    id: 'av-base-5',
    slot: 'baseAvatar',
    value: 'base-5',
    title: 'סגנון מטיילים • כיפה ירוקה וחולצת נייבי',
    subtitle: 'כיפה סרוגה ירוקה בגוון ארץ ישראל וחולצה כהה',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-5.webp',
  },
  {
    id: 'av-base-6',
    slot: 'baseAvatar',
    value: 'base-6',
    title: 'ספורט וצבע • כיפת פסים טורקיז',
    subtitle: 'שיער בהיר, כיפת פסים ספורט וחולצת פולו לבנה-כחולה',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-6.webp',
  },

  // =========================================================================
  // 2. אוצרות "ספריית הגיבור שלי" — קישוטי חדר לימוד עם פניני לשון מושמעות!
  // =========================================================================
  {
    id: 'sr-chumash-shelf',
    slot: 'studyRoom',
    value: 'chumash-shelf',
    title: 'מדף חומשים מהודר',
    subtitle: 'מעשיר את שולחן הלימוד בפינת שמות ודברים',
    cost: 120,
    genderTarget: 'both',
    iconEmoji: '📚',
    badge: 'תורה',
    accentColor: '#92400E',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַמִּלָּה "חֹמֶשׁ" בָּאָה מֵהַמִּסְפָּר חָמֵשׁ — חֲמִשָּׁה חֻמְשֵׁי תּוֹרָה! בְּכִתָּה ב׳ לוֹמְדִים שְׁמוֹת וּבְכִתָּה ד׳ לוֹמְדִים דְּבָרִים.',
  },
  {
    id: 'sr-menorah',
    slot: 'studyRoom',
    value: 'menorah',
    title: 'מנורת כסף ירושלמית',
    subtitle: 'מנורת שבעת הקנים המאירה את ספריית הגיבור',
    cost: 150,
    genderTarget: 'both',
    iconEmoji: '🕎',
    badge: 'ירושלים',
    accentColor: '#B45309',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: שִׂים לֵב לַהֶבְדֵּל בֵּין הַמְּנוֹרָה שֶׁל בֵּית הַמִּקְדָּשׁ עִם שִׁבְעָה קָנִים, לְבֵין הַחֲנֻכִּיָּה עִם שְׁמוֹנָה קָנִים וְשַׁמָּשׁ!',
  },
  {
    id: 'sr-telescope',
    slot: 'studyRoom',
    value: 'telescope',
    title: 'טלסקופ תצפית לגליל',
    subtitle: 'מזמין ציפורים נודדות לעבור בחלון החדר',
    cost: 170,
    genderTarget: 'both',
    iconEmoji: '🔭',
    badge: 'טבע ומדע',
    accentColor: '#0369A1',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַמִּלָּה "נְדִידָה" שַׁיֶּכֶת לַשֹּׁרֶשׁ נ.ד.ד — כְּשֶׁהָעֲגוּרִים וְהַחֲסִידוֹת נוֹדְדִים מֵאֵירוֹפָּה וְעוֹבְרִים מֵעַל אֲגַם הַחוּלָה.',
  },
  {
    id: 'sr-shkediya',
    slot: 'studyRoom',
    value: 'shkediya',
    title: 'עציץ שקדייה פורחת',
    subtitle: 'ענף שקדייה חגיגי בפרחי ורוד ולבן',
    cost: 180,
    genderTarget: 'both',
    iconEmoji: '🌸',
    badge: 'אביב וארץ',
    accentColor: '#BE185D',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: מַדּוּעַ נִקְרֵאת הַשְּׁקֵדִיָּה כָּךְ? מִשֹּׁרֶשׁ ש.ק.ד — כִּי הִיא שׁוֹקֶדֶת לִפְרֹחַ רִאשׁוֹנָה בְּאֶרֶץ יִשְׂרָאֵל לִפְנֵי שְׁאָר הָעֵצִים!',
  },
  {
    id: 'sr-birdhouse',
    slot: 'studyRoom',
    value: 'birdhouse',
    title: 'שובך דוכיפת מעץ ארז',
    subtitle: 'בית חם לדוכיפת המלווה את המסע שלך',
    cost: 210,
    genderTarget: 'both',
    iconEmoji: '🏡',
    badge: 'חיות א"י',
    accentColor: '#0F766E',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַדּוּכִיפַת הִיא הַצִּפּוֹר הַלְּאֻמִּית שֶׁל יִשְׂרָאֵל, וּמַבְטְאִים אוֹתָהּ דּוּ-כִּי-פַת! הַשּׁוֹבָךְ הוּא בַּיִת קָטָן לְצִפּוֹרִים.',
  },
  {
    id: 'sr-israel-map',
    slot: 'studyRoom',
    value: 'israel-map',
    title: 'מפת ארץ ישראל העתיקה',
    subtitle: 'קישוט קיר מרהיב עם חבלי הארץ הקדושים',
    cost: 240,
    genderTarget: 'both',
    iconEmoji: '🗺️',
    badge: 'נדיר',
    accentColor: '#5B21B6',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: בְּאֶרֶץ יִשְׂרָאֵל חֲבָלִים שׁוֹנִים — הַגָּלִיל הַיָּרֹק בַּצָּפוֹן, הַשְּׁפֵלָה וּמִישׁוֹר הַחוֹף בַּמֶּרְכָּז, וְהַנֶּגֶב בַּדָּרוֹם.',
  },

  // =========================================================================
  // 3. מסגרות נוף לאווטאר + חיות לוויה חכמות עם בונוס תרגול (+2 מטבעות)
  // =========================================================================
  {
    id: 'room-jerusalem',
    slot: 'room',
    value: 'jerusalem-window',
    previewImg: '/images/rooms/room-jerusalem.webp',
    title: 'מסגרת ירושלים של זהב',
    subtitle: 'מסגרת אבני ירושלים וגוון חם',
    cost: 0,
    genderTarget: 'both',
    iconEmoji: '🕌',
  },
  {
    id: 'room-galilee',
    slot: 'room',
    value: 'galilee-window',
    previewImg: '/images/rooms/room-galilee.webp',
    title: 'מסגרת אגם החולה והגליל',
    subtitle: 'גוון ירוק מרענן של צפון הארץ',
    cost: 140,
    genderTarget: 'both',
    iconEmoji: '🌿',
  },
  {
    id: 'room-sea',
    slot: 'room',
    value: 'mediterranean-window',
    previewImg: '/images/rooms/room-sea.webp',
    title: 'מסגרת חוף הים התיכון',
    subtitle: 'כחול צלול של חופי ישראל',
    cost: 160,
    genderTarget: 'both',
    iconEmoji: '🌊',
  },
  {
    id: 'room-shkediya',
    slot: 'room',
    value: 'shkediya-spring',
    previewImg: '/images/rooms/room-shkediya.webp',
    title: 'מסגרת פריחת השקדייה',
    subtitle: 'מסגרת חגיגית בצבעי ט״ו בשבט',
    cost: 180,
    genderTarget: 'both',
    iconEmoji: '🌸',
    badge: 'חגיגי',
  },
  {
    id: 'room-chumash',
    slot: 'room',
    value: 'chumash-gold',
    previewImg: '/images/rooms/room-chumash.webp',
    title: 'מסגרת כתר תורה וזהב',
    subtitle: 'מסגרת סגול-זהב מכובדת למתמידים',
    cost: 220,
    genderTarget: 'both',
    iconEmoji: '👑',
    badge: 'יוקרתי',
  },

  {
    id: 'comp-hoopoe',
    slot: 'companion',
    value: 'hoopoe',
    previewImg: '/images/companions/hoopoe.webp',
    title: 'דוכיפת חוקר (בסיסי)',
    subtitle: 'סמל הדוכיפת שמלווה אותך מיום הראשון',
    cost: 0,
    genderTarget: 'both',
    iconEmoji: '🐦',
  },
  {
    id: 'comp-dove',
    slot: 'companion',
    value: 'dove',
    previewImg: '/images/companions/dove.webp',
    title: 'יונת ירושלים',
    subtitle: 'שותף נאמן לפינת הדמות שלך',
    cost: 160,
    genderTarget: 'both',
    iconEmoji: '🕊️',
    badge: '+2 🪙 בתרגול',
    learningPerkHe: '+2 🪙 בונוס ליווי בכל סיום משימה!',
  },
  {
    id: 'comp-gazelle',
    slot: 'companion',
    value: 'gazelle',
    previewImg: '/images/companions/gazelle.webp',
    title: 'יעל עין גדי',
    subtitle: 'מטפס הרים זריז שאוהב שורשים ומילים',
    cost: 190,
    genderTarget: 'both',
    iconEmoji: '🦌',
    badge: '+2 🪙 בתרגול',
    learningPerkHe: '+2 🪙 בונוס ליווי בכל סיום משימה!',
  },
  {
    id: 'comp-hoopoe-winter',
    slot: 'companion',
    value: 'hoopoe-winter',
    previewImg: '/images/companions/hoopoe-winter.webp',
    title: 'דוכיפת החורף',
    subtitle: 'מלווה חם לימי הגשם והנדידה',
    cost: 210,
    genderTarget: 'both',
    iconEmoji: '🧣',
    badge: '+2 🪙 בתרגול',
    learningPerkHe: '+2 🪙 בונוס ליווי בכל סיום משימה!',
  },
  {
    id: 'comp-hoopoe-scholar',
    slot: 'companion',
    value: 'hoopoe-scholar',
    previewImg: '/images/companions/hoopoe-scholar.webp',
    title: 'דוכיפת תלמיד חכם',
    subtitle: 'הדוכיפת המהודרת של אלופי ההתמדה',
    cost: 260,
    genderTarget: 'both',
    iconEmoji: '📜',
    badge: '+2 🪙 בתרגול',
    learningPerkHe: '+2 🪙 בונוס ליווי בכל סיום משימה!',
  },

  // =========================================================================
  // 4. כלי עזר שימושיים לתרגול
  // =========================================================================
  {
    id: 'pwr-freeze',
    slot: 'powerup',
    value: 'freezeTimer',
    title: 'כרטיס "עצור רגע"',
    subtitle: 'מוסיף זמן רגוע או מבטל לחץ שעון במשימה',
    cost: 90,
    genderTarget: 'both',
    iconEmoji: '⏱️',
  },
  {
    id: 'pwr-lens',
    slot: 'powerup',
    value: 'nikudLens',
    title: 'זכוכית מגדלת לניקוד',
    subtitle: 'חושפת ניקוד ושורש מילה ברמות הגבוהות',
    cost: 90,
    genderTarget: 'both',
    iconEmoji: '🔍',
  },
];

export function filterCatalogByGender(gender: Gender): ShopItem[] {
  const target = gender === 'female' ? 'girls' : 'boys';
  return SHOP_ITEMS.filter((item) => item.genderTarget === 'both' || item.genderTarget === target);
}
