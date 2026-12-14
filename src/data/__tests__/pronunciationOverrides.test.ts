import { describe, expect, it } from 'vitest';
import {
  normalizeFrenchForTTS,
  normalizeHebrewForTTS,
} from '../pronunciationOverrides';

describe('Hebrew & French TTS pronunciation normalization', () => {
  it('normalizes Hebrew dates first without colliding with HaShem', () => {
    expect(normalizeHebrewForTTS('חַג ט״ו בִּשְׁבָט שָׂמֵחַ')).toBe('חַג טוּ בִּשְׁבָט שָׂמֵחַ');
    expect(normalizeHebrewForTTS('ט"ו בשבט')).toBe('טוּ בִּשְׁבָט');
    expect(normalizeHebrewForTTS('ט״ו בְּנִיסָן')).toBe('טוּ בְּנִיסָן');
    expect(normalizeHebrewForTTS('ט"ו בתשרי')).toBe('טוּ בְּתִשְׁרֵי');
    expect(normalizeHebrewForTTS('בְּי׳ בְּתִשְׁרֵי')).toBe('בְּיוּד בְּתִשְׁרֵי');
    expect(normalizeHebrewForTTS('ה׳ בְּאִיָּר')).toBe('הֵא בְּאִיָּר');
    expect(normalizeHebrewForTTS('בְּה׳ בְּאִיָּר')).toBe('בְּהֵא בְּאִיָּר');
    expect(normalizeHebrewForTTS('ו׳ בְּסִיוָן')).toBe('וָו בְּסִיוָן');
  });

  it('normalizes single letter names before HaShem', () => {
    expect(normalizeHebrewForTTS('האותיות ה׳, ע׳ וְא׳')).toBe('האותיות הֵא, עַיִן וְאָלֶף');
    expect(normalizeHebrewForTTS('מילה עם ה׳ רַכָּה')).toBe('מילה עם הֵא רַכָּה');
    expect(normalizeHebrewForTTS('האות ב׳, האות כ׳, האות נ׳')).toBe('האות בֵּית, האות כַּף, האות נוּן');
    expect(normalizeHebrewForTTS('בְּכִתָּה ד׳')).toBe('בְּכִתָּה דָּלֶת');
  });

  it('normalizes HaShem forms after dates and letter names', () => {
    expect(normalizeHebrewForTTS('הַשִּׁירָה הַזֹּאת לַה׳')).toBe('הַשִּׁירָה הַזֹּאת לַהַשֵּׁם');
    expect(normalizeHebrewForTTS('נבטח בה׳ ונקבל מה׳ ברכה')).toBe('נבטח בַּהַשֵּׁם ונקבל מֵהַשֵּׁם ברכה');
    expect(normalizeHebrewForTTS('אֲבָל ה׳ אָמַר לְמֹשֶׁה')).toBe('אֲבָל הַשֵּׁם אָמַר לְמֹשֶׁה');
    expect(normalizeHebrewForTTS('וַה׳ שׁוֹמֵר עָלֵינוּ')).toBe('וַהַשֵּׁם שׁוֹמֵר עָלֵינוּ');
  });

  it('normalizes Torah acronyms', () => {
    expect(normalizeHebrewForTTS('פֵּרוּשׁ רַשִׁ״י וְדִבְרֵי חֲזַ״ל')).toBe('פֵּרוּשׁ רָשִׁי וְדִבְרֵי חָזָל');
    expect(normalizeHebrewForTTS('אוֹתִיּוֹת בכל״ם')).toBe('אוֹתִיּוֹת בְּכַלָּם');
  });

  it('cleans emojis, cloze blanks, arrows, and syllable hyphens', () => {
    expect(normalizeHebrewForTTS('🦁 אריה 🥛 חָ-לָב 📓 סֵ-פֶר')).toBe('אריה חָלָב סֵפֶר');
    expect(normalizeHebrewForTTS('הָ-רִים, בֹּ-קֶר, דָּ-בָר, דֶּ-בֶר, עֶ-רֶב, עָ-רֵב')).toBe(
      'הָרִים, בֹּקֶר, דָּבָר, דֶּבֶר, עֶרֶב, עָרֵב'
    );
    expect(normalizeHebrewForTTS('אָלֶף ← בֵּית')).toBe('אָלֶף, וְאַחֲרָיו בֵּית');
    expect(normalizeHebrewForTTS('אֲנִי שׁוֹתֶה ___ בַּבֹּקֶר')).toBe('אֲנִי שׁוֹתֶה, בַּבֹּקֶר');
  });

  it('cleans Hebrew characters and typographic apostrophes in French TTS text', () => {
    expect(normalizeFrenchForTTS('La lettre Tav (ת), comme Tapouah’, la pomme.')).toBe(
      'La lettre Tav, comme Tapouah, la pomme.'
    );
    expect(normalizeFrenchForTTS('Le son I (H’irik) : d’abord l’hébreu.')).toBe(
      "Le son I (Hirik) : d'abord l'hébreu."
    );
  });
});
