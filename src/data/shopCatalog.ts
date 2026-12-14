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
  /** מדף בספריית הגיבור (1, 2 או 3) */
  shelfTier?: 1 | 2 | 3;
  /** מין דקדוקי לניסוח עברי תקין בהודעות רכישה */
  grammaticalGender?: 'm' | 'f';
}

export const SHELF_TIER_META: Record<
  1 | 2 | 3,
  { title: string; badge: string; bonusClassPoints: number; subtitle: string }
> = {
  1: {
    title: 'מדף 1 • אוצרות יסוד וארץ ישראל',
    badge: 'תג אספן מתחיל',
    bonusClassPoints: 5,
    subtitle: 'השלם את כל 6 האוצרות לקבלת תג חגיגי, המלצה ל-5 נקודות כיתה ופתיחת מדף 2!',
  },
  2: {
    title: 'מדף 2 • אוצרות מקדש, שיר ושבילים',
    badge: 'תג חוקר מתמיד',
    bonusClassPoints: 8,
    subtitle: 'השלם את כל 6 האוצרות לקבלת תג חוקר, המלצה ל-8 נקודות כיתה ופתיחת מדף 3!',
  },
  3: {
    title: 'מדף 3 • אוצרות הכתר והמורשת',
    badge: 'תג אביר הספרייה',
    bonusClassPoints: 10,
    subtitle: 'המדף היוקרתי לשנת הלימודים — השלמתו מעניקה תג אביר והמלצה ל-10 נקודות כיתה!',
  },
};

export const SHOP_ITEMS: ShopItem[] = [
  // =========================================================================
  // 1. בחירת דמות בסיסית נקייה ומאוירת (חינם לבחירה חופשית — תואם במדויק לתמונות)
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
    grammaticalGender: 'f',
  },
  {
    id: 'av-base-2',
    slot: 'baseAvatar',
    value: 'base-2',
    title: 'מתולתל שמח • כיפה סרוגה לבנה',
    subtitle: 'תלתלים כהים, כיפה סרוגה לבנה וחולצה כתומה',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-2.webp',
    grammaticalGender: 'f',
  },
  {
    id: 'av-base-3',
    slot: 'baseAvatar',
    value: 'base-3',
    title: 'מראה תלמיד חכם • כיפת קטיפה שחורה',
    subtitle: 'שיער שחור, כיפת קטיפה שחורה וחולצה לבנה מכופתרת',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-3.webp',
    grammaticalGender: 'm',
  },
  {
    id: 'av-base-4',
    slot: 'baseAvatar',
    value: 'base-4',
    title: 'חוקר ארץ ישראל • כיפה סרוגה ירוקה',
    subtitle: 'שיער בלונדיני בהיר, כיפה סרוגה ירוקה וחולצת פולו ירוקה',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-4.webp',
    grammaticalGender: 'm',
  },
  {
    id: 'av-base-5',
    slot: 'baseAvatar',
    value: 'base-5',
    title: 'ג׳ינג׳י שמח • כיפה סרוגה בורדו',
    subtitle: 'שיער ג׳ינג׳י עם נמשים, כיפה סרוגה בורדו וחולצה צהובה',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-5.webp',
    grammaticalGender: 'm',
  },
  {
    id: 'av-base-6',
    slot: 'baseAvatar',
    value: 'base-6',
    title: 'סגנון חגיגי • כיפה רקומה בכחול וזהב',
    subtitle: 'תלתלים כהים, כיפה רקומה בדוגמת פרחים וחולצה מכופתרת טורקיז',
    cost: 0,
    genderTarget: 'both',
    previewImg: '/images/avatars/base-6.webp',
    grammaticalGender: 'm',
  },

  // =========================================================================
  // 2א. מדף 1 — אוצרות "ספריית הגיבור שלי" (WebP מאויר)
  // =========================================================================
  {
    id: 'sr-chumash-shelf',
    slot: 'studyRoom',
    shelfTier: 1,
    value: 'chumash-shelf',
    title: 'מדף חומשים מהודר',
    subtitle: 'מעשיר את שולחן הלימוד בפינת התורה, יציאת מצרים ורש״י',
    cost: 120,
    genderTarget: 'both',
    previewImg: '/images/shelf/chumash-shelf.webp',
    badge: 'תורה',
    accentColor: '#92400E',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַמִּלָּה "חֻמָּשׁ" בָּאָה מֵהַמִּסְפָּר חָמֵשׁ — חֲמִשָּׁה חֻמְשֵׁי תּוֹרָה! בְּפֵרוּשׁ רַשִׁ״י וּבְסִפּוּר יְצִיאַת מִצְרַיִם לוֹמְדִים לְהָבִין כָּל מִלָּה בִּלְשׁוֹן הַקֹּדֶשׁ.',
  },
  {
    id: 'sr-menorah',
    slot: 'studyRoom',
    shelfTier: 1,
    value: 'menorah',
    title: 'מנורת כסף ירושלמית',
    subtitle: 'מנורת שבעת הקנים המאירה את ספריית הגיבור',
    cost: 150,
    genderTarget: 'both',
    previewImg: '/images/shelf/menorah.webp',
    badge: 'ירושלים',
    accentColor: '#B45309',
    grammaticalGender: 'f',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: שִׂים לֵב לַהֶבְדֵּל בֵּין הַמְּנוֹרָה שֶׁל בֵּית הַמִּקְדָּשׁ עִם שִׁבְעָה קָנִים, לְבֵין הַחֲנֻכִּיָּה עִם שְׁמוֹנָה קָנִים וְשַׁמָּשׁ!',
  },
  {
    id: 'sr-telescope',
    slot: 'studyRoom',
    shelfTier: 1,
    value: 'telescope',
    title: 'טלסקופ תצפית לגליל',
    subtitle: 'מזמין ציפורים נודדות לעבור בחלון החדר',
    cost: 170,
    genderTarget: 'both',
    previewImg: '/images/shelf/telescope.webp',
    badge: 'טבע ומדע',
    accentColor: '#0369A1',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַמִּלָּה "נְדִידָה" שַׁיֶּכֶת לַשֹּׁרֶשׁ נ.ד.ד — כְּשֶׁהָעֲגוּרִים וְהַחֲסִידוֹת נוֹדְדִים מֵאֵירוֹפָּה וְעוֹבְרִים מֵעַל אֲגַם הַחוּלָה.',
  },
  {
    id: 'sr-shkediya',
    slot: 'studyRoom',
    shelfTier: 1,
    value: 'shkediya',
    title: 'עציץ שקדייה פורחת',
    subtitle: 'ענף שקדייה חגיגי בפרחי ורוד ולבן',
    cost: 180,
    genderTarget: 'both',
    previewImg: '/images/shelf/shkediya.webp',
    badge: 'אביב וארץ',
    accentColor: '#BE185D',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: מַדּוּעַ נִקְרֵאת הַשְּׁקֵדִיָּה כָּךְ? מִשֹּׁרֶשׁ ש.ק.ד — כִּי הִיא שׁוֹקֶדֶת לִפְרֹחַ רִאשׁוֹנָה בְּאֶרֶץ יִשְׂרָאֵל לִפְנֵי שְׁאָר הָעֵצִים!',
  },
  {
    id: 'sr-birdhouse',
    slot: 'studyRoom',
    shelfTier: 1,
    value: 'birdhouse',
    title: 'שובך דוכיפת מעץ ארז',
    subtitle: 'בית חם לדוכיפת המלווה את המסע שלך',
    cost: 210,
    genderTarget: 'both',
    previewImg: '/images/shelf/birdhouse.webp',
    badge: 'חיות א"י',
    accentColor: '#0F766E',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַדּוּכִיפַת הִיא הַצִּפּוֹר הַלְּאֻמִּית שֶׁל יִשְׂרָאֵל, וּמַבְטְאִים אוֹתָהּ דּוּ-כִּי-פַת! הַשּׁוֹבָךְ הוּא בַּיִת קָטָן לְצִפּוֹרִים.',
  },
  {
    id: 'sr-israel-map',
    slot: 'studyRoom',
    shelfTier: 1,
    value: 'israel-map',
    title: 'מפת ארץ ישראל העתיקה',
    subtitle: 'קישוט קיר מרהיב עם חבלי הארץ הקדושים',
    cost: 240,
    genderTarget: 'both',
    previewImg: '/images/shelf/israel-map.webp',
    badge: 'נדיר',
    accentColor: '#5B21B6',
    grammaticalGender: 'f',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: בְּאֶרֶץ יִשְׂרָאֵל חֲבָלִים שׁוֹנִים — הַגָּלִיל הַיָּרֹק בַּצָּפוֹן, הַשְּׁפֵלָה וּמִישׁוֹר הַחוֹף בַּמֶּרְכָּז, וְהַנֶּגֶב בַּדָּרוֹם.',
  },

  // =========================================================================
  // 2ב. מדף 2 — נפתח אוטומטית לאחר השלמת מדף 1 (6 אוצרות WebP מאוירים)
  // =========================================================================
  {
    id: 'sr-shofar',
    slot: 'studyRoom',
    shelfTier: 2,
    value: 'shofar',
    title: 'שופר ירושלמי מהודר',
    subtitle: 'שופר איל מלוטש בעיטור כסף מסורתי',
    cost: 220,
    genderTarget: 'both',
    previewImg: '/images/shelf/shofar.webp',
    badge: 'מדף 2',
    accentColor: '#92400E',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: לַשּׁוֹפָר שְׁלוֹשָׁה קוֹלוֹת עִקָּרִיִּים — תְּקִיעָה אֲרֻכָּה, שְׁבָרִים שֶׁל שְׁלוֹשָׁה קוֹלוֹת קְצָרִים, וּתְרוּעָה מְהִירָה!',
  },
  {
    id: 'sr-harp',
    slot: 'studyRoom',
    shelfTier: 2,
    value: 'harp',
    title: 'כינור דוד המוזהב',
    subtitle: 'נבל עתיק בעיטור זהב מבית המקדש',
    cost: 240,
    genderTarget: 'both',
    previewImg: '/images/shelf/harp.webp',
    badge: 'מדף 2',
    accentColor: '#B45309',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַמִּלָּה "מִזְמוֹר" שֶׁבְּסֵפֶר תְּהִלִּים בָּאָה מֵהַשֹּׁרֶשׁ ז.מ.ר — שִׁירָה וּנְגִינָה בְּשִׂמְחָה!',
  },
  {
    id: 'sr-pomegranate',
    slot: 'studyRoom',
    shelfTier: 2,
    value: 'pomegranate',
    title: 'רימון זהב משבעת המינים',
    subtitle: 'רימון אדום מוכתר — סמל לשפע ולמצוות',
    cost: 250,
    genderTarget: 'both',
    previewImg: '/images/shelf/pomegranate.webp',
    badge: 'מדף 2',
    accentColor: '#BE123C',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הָרִמּוֹן הוּא אֶחָד מִשִּׁבְעַת הַמִּינִים שֶׁנִּשְׁתַּבְּחָה בָּהֶם אֶרֶץ יִשְׂרָאֵל, וְעַל רֹאשׁוֹ יֵשׁ "כֶּתֶר" טִבְעִי!',
  },
  {
    id: 'sr-quill-ink',
    slot: 'studyRoom',
    shelfTier: 2,
    value: 'quill-ink',
    title: 'קסת דיו ונוצת סופר',
    subtitle: 'כלי הכתיבה המסורתי של סופרי הסת״ם',
    cost: 260,
    genderTarget: 'both',
    previewImg: '/images/shelf/quill-ink.webp',
    badge: 'מדף 2',
    accentColor: '#1D4ED8',
    grammaticalGender: 'f',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: סוֹפֵר סְתָ״ם כּוֹתֵב סִפְרֵי תּוֹרָה, תְּפִלִּין וּמְזוּזוֹת בְּנוֹצָה טְבוּלָה בִּדְיוֹ שָׁחֹר עַל גַּבֵּי קְלָף!',
  },
  {
    id: 'sr-compass',
    slot: 'studyRoom',
    shelfTier: 2,
    value: 'compass',
    title: 'מצפן שבילי ארץ ישראל',
    subtitle: 'מצפן נחושת עתיק המכוון אל ירושלים',
    cost: 280,
    genderTarget: 'both',
    previewImg: '/images/shelf/compass.webp',
    badge: 'מדף 2',
    accentColor: '#0F766E',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַמִּלָּה "מַצְפֵּן" קְשׁוּרָה לַמִּלָּה "צָפוֹן", כִּי מַחַט הַמַּצְפֵּן מַצְבִּיעָה תָּמִיד לְכִוּוּן צָפוֹן!',
  },
  {
    id: 'sr-olive-branch',
    slot: 'studyRoom',
    shelfTier: 2,
    value: 'olive-branch',
    title: 'כד שמן וענף זית',
    subtitle: 'כד חרס ישראלי וענף זית ירוק ורענן',
    cost: 300,
    genderTarget: 'both',
    previewImg: '/images/shelf/olive-branch.webp',
    badge: 'מדף 2',
    accentColor: '#047857',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: עֲנַף הַזַּיִת הוּא סֵמֶל הַשָּׁלוֹם כְּבָר מִפָּרָשַׁת נֹחַ, כְּשֶׁהַיּוֹנָה חָזְרָה אֶל הַתֵּבָה עִם עֲלֵה זַיִת בְּפִיהָ!',
  },

  // =========================================================================
  // 2ג. מדף 3 — נפתח אוטומטית לאחר השלמת מדף 2 (אוצרות הכתר והמורשת)
  // =========================================================================
  {
    id: 'sr-torah-crown',
    slot: 'studyRoom',
    shelfTier: 3,
    value: 'torah-crown',
    title: 'כתר תורה מפואר',
    subtitle: 'כתר כסף וזהב משובץ אבני ספיר לספר התורה',
    cost: 320,
    genderTarget: 'both',
    previewImg: '/images/shelf/torah-crown.webp',
    badge: 'מדף 3',
    accentColor: '#7C3AED',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: בְּפִרְקֵי אָבוֹת לָמַדְנוּ שֶׁיֵּשׁ שְׁלוֹשָׁה כְּתָרִים — כֶּתֶר תּוֹרָה, כֶּתֶר כְּהֻנָּה וְכֶתֶר מַלְכוּת, וְכֶתֶר שֵׁם טוֹב עוֹלֶה עַל גַּבֵּיהֶם!',
  },
  {
    id: 'sr-jerusalem-lantern',
    slot: 'studyRoom',
    shelfTier: 3,
    value: 'jerusalem-lantern',
    title: 'עששית אבני ירושלים',
    subtitle: 'פנס אבן ירושלמית המפיץ אור זהוב וחמים',
    cost: 340,
    genderTarget: 'both',
    previewImg: '/images/shelf/jerusalem-lantern.webp',
    badge: 'מדף 3',
    accentColor: '#D97706',
    grammaticalGender: 'f',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַמִּלָּה "עֲשָׁשִׁית" הִיא מְנוֹרַת זְכוּכִית עַתִּיקָה הַשּׁוֹמֶרֶת עַל הַלֶּהָבָה מִפְּנֵי הָרוּחַ!',
  },
  {
    id: 'sr-ancient-coin',
    slot: 'studyRoom',
    shelfTier: 3,
    value: 'ancient-coin',
    title: 'מטבע שקל עתיק',
    subtitle: 'מטבע כסף קדום מימי בית שני על מעמד קטיפה',
    cost: 360,
    genderTarget: 'both',
    previewImg: '/images/shelf/ancient-coin.webp',
    badge: 'מדף 3',
    accentColor: '#0369A1',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַמִּלָּה "שֶׁקֶל" בָּאָה מֵהַשֹּׁרֶשׁ ש.ק.ל — כִּי בִּימֵי קֶדֶם הָיוּ שׁוֹקְלִים אֶת הַכֶּסֶף בְּמֹאזְנַיִם!',
  },
  {
    id: 'sr-havdalah-set',
    slot: 'studyRoom',
    shelfTier: 3,
    value: 'havdalah-set',
    title: 'מגדל בשמים להבדלה',
    subtitle: 'מגדל כסף עדין לריח טוב במוצאי שבת',
    cost: 380,
    genderTarget: 'both',
    previewImg: '/images/shelf/havdalah-set.webp',
    badge: 'מדף 3',
    accentColor: '#0F766E',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַמִּלָּה "הַבְדָּלָה" בָּאָה מֵהַשֹּׁרֶשׁ ב.ד.ל — הַפְרָדָה בֵּין קְדֻשַּׁת הַשַּׁבָּת לְבֵין שֵׁשֶׁת יְמֵי הַמַּעֲשֶׂה!',
  },
  {
    id: 'sr-galilee-boat',
    slot: 'studyRoom',
    shelfTier: 3,
    value: 'galilee-boat',
    title: 'סירת עץ מהכנרת',
    subtitle: 'דגם סירת מפרש מעץ ארז מחופי טבריה',
    cost: 400,
    genderTarget: 'both',
    previewImg: '/images/shelf/galilee-boat.webp',
    badge: 'מדף 3',
    accentColor: '#0284C7',
    grammaticalGender: 'f',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: לָמָּה נִקְרֵאת הַכִּנֶּרֶת בְּשֵׁם זֶה? כִּי צוּרָתָהּ דּוֹמָה לְכִנּוֹר עַתִּיק, וְיֵשׁ אוֹמְרִים כִּי פֵּרוֹתֶיהָ מְתוּקִים כְּקוֹל כִּנּוֹר!',
  },
  {
    id: 'sr-scroll-case',
    slot: 'studyRoom',
    shelfTier: 3,
    value: 'scroll-case',
    title: 'תיק מגילה מעוטר',
    subtitle: 'נרתיק קטיפה כחולה וזהב לשמירת מגילות החג',
    cost: 420,
    genderTarget: 'both',
    previewImg: '/images/shelf/scroll-case.webp',
    badge: 'נדיר במיוחד',
    accentColor: '#5B21B6',
    grammaticalGender: 'm',
    learningFactHe:
      'פְּנִינַת לָשׁוֹן: הַמִּלָּה "מְגִלָּה" בָּאָה מֵהַשֹּׁרֶשׁ ג.ל.ל — כִּי גּוֹלְלִים אֶת הַקְּלָף בְּעֲדִינוּת לִשְׁמִירָה לְדוֹרוֹת!',
  },

  // =========================================================================
  // 3. מסגרות נוף לבאנר האישי + חיות לוויה חכמות עם בונוס תרגול (+2 מטבעות)
  // =========================================================================
  {
    id: 'room-jerusalem',
    slot: 'room',
    value: 'jerusalem-window',
    previewImg: '/images/rooms/room-jerusalem.webp',
    title: 'מסגרת ירושלים של זהב',
    subtitle: 'נוף אבני ירושלים וגוון חם לבאנר האישי',
    cost: 0,
    genderTarget: 'both',
    grammaticalGender: 'f',
  },
  {
    id: 'room-galilee',
    slot: 'room',
    value: 'galilee-window',
    previewImg: '/images/rooms/room-galilee.webp',
    title: 'מסגרת אגם החולה והגליל',
    subtitle: 'נוף ירוק מרענן של צפון הארץ',
    cost: 140,
    genderTarget: 'both',
    grammaticalGender: 'f',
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
    grammaticalGender: 'f',
  },
  {
    id: 'room-shkediya',
    slot: 'room',
    value: 'shkediya-spring',
    previewImg: '/images/rooms/room-shkediya.webp',
    title: 'מסגרת פריחת השקדייה',
    subtitle: 'נוף אביבי חגיגי בצבעי ט״ו בשבט',
    cost: 180,
    genderTarget: 'both',
    badge: 'חגיגי',
    grammaticalGender: 'f',
  },
  {
    id: 'room-chumash',
    slot: 'room',
    value: 'chumash-gold',
    previewImg: '/images/rooms/room-chumash.webp',
    title: 'מסגרת כתר תורה וזהב',
    subtitle: 'נוף סגול-זהב מכובד למתמידים',
    cost: 220,
    genderTarget: 'both',
    badge: 'יוקרתי',
    grammaticalGender: 'f',
  },

  {
    id: 'comp-hoopoe',
    slot: 'companion',
    value: 'hoopoe',
    previewImg: '/images/companions/hoopoe.webp',
    title: 'דוכיפת חוקרת',
    subtitle: 'סמל הדוכיפת שמלווה אותך מיום הראשון',
    cost: 0,
    genderTarget: 'both',
    grammaticalGender: 'f',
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
    badge: '+2 🪙 בתרגול',
    learningPerkHe: '+2 🪙 בונוס ליווי בכל סיום משימה!',
    grammaticalGender: 'f',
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
    badge: '+2 🪙 בתרגול',
    learningPerkHe: '+2 🪙 בונוס ליווי בכל סיום משימה!',
    grammaticalGender: 'm',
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
    badge: '+2 🪙 בתרגול',
    learningPerkHe: '+2 🪙 בונוס ליווי בכל סיום משימה!',
    grammaticalGender: 'f',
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
    badge: '+2 🪙 בתרגול',
    learningPerkHe: '+2 🪙 בונוס ליווי בכל סיום משימה!',
    grammaticalGender: 'f',
  },

  // =========================================================================
  // 4. כלי עזר שימושיים לתרגול (WebP מאויר)
  // =========================================================================
  {
    id: 'pwr-freeze',
    slot: 'powerup',
    value: 'freezeTimer',
    previewImg: '/images/tools/freeze-timer.webp',
    title: 'כרטיס "עצור רגע"',
    subtitle: 'מוסיף זמן רגוע או מבטל לחץ שעון במשימה',
    cost: 90,
    genderTarget: 'both',
    grammaticalGender: 'm',
  },
  {
    id: 'pwr-lens',
    slot: 'powerup',
    value: 'nikudLens',
    previewImg: '/images/tools/nikud-lens.webp',
    title: 'זכוכית מגדלת לניקוד',
    subtitle: 'חושפת ניקוד ושורש מילה ברמות הגבוהות',
    cost: 90,
    genderTarget: 'both',
    grammaticalGender: 'f',
  },
];

export function filterCatalogByGender(gender: Gender): ShopItem[] {
  const target = gender === 'female' ? 'girls' : 'boys';
  return SHOP_ITEMS.filter((item) => item.genderTarget === 'both' || item.genderTarget === target);
}

export function getShelfItemsByTier(tier: 1 | 2 | 3): ShopItem[] {
  return SHOP_ITEMS.filter((i) => i.slot === 'studyRoom' && (i.shelfTier || 1) === tier);
}
