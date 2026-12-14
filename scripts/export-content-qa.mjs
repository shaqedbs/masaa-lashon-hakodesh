#!/usr/bin/env node
/**
 * Clean plain-text QA exporter for "מסע בארץ לשון הקודש" — Active Golden Core ("גרעין הזהב").
 *
 * Usage:
 *   node scripts/export-content-qa.mjs        # Export all active Golden Core content directly from src/data/ (+ PlacementQuest)
 *
 * Reads src/data/*.ts directly (Node 22 native TypeScript support) without modifying any file in src/.
 * Outputs clean plain-text batches (25-30 items/questions per file) into qa-export/ with automatic QA warning flags.
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

import { RASHI_EPISODES, RASHI_HEROES } from '../src/data/rashiSagaBank.ts';
import { PASSAGES_BANK } from '../src/data/passagesBank.ts';
import { EXISTING_PASSAGES_FR } from '../src/data/passagesFrenchMap.ts';
import { VOCAB_BANK } from '../src/data/vocabBank.ts';
import { CHUMASH_VOCAB } from '../src/data/chumashVocab.ts';
import { READING_DETECTIVE_BANK } from '../src/data/readingDetectiveBank.ts';
import { SENTENCE_BANK } from '../src/data/sentenceBank.ts';
import {
  ULPAN_ALEFBET,
  ULPAN_NIKKUD_SYLLABLES,
  ULPAN_SURVIVAL_SPOKEN,
  ULPAN_MEANING_BRIDGE,
} from '../src/data/ulpanBank.ts';
import { splitSentences } from '../src/utils/hebrewText.ts';

const ROOT_DIR = process.cwd();
const OUT_DIR = path.join(ROOT_DIR, 'qa-export');
const MAX_PER_BATCH = 28; // Targets 25-30 items/questions per file

// ============================================================================
// Text & QA Flag Helpers
// ============================================================================
const NIKUD_RE = /[\u0591-\u05C7]/;
const HEBREW_RE = /[\u05D0-\u05EA]/;
const LATIN_WORD_RE = /[A-Za-zÀ-ÖØ-öø-ÿ]{2,}/g;
const HEBREW_WORD_RE = /[\u05D0-\u05EA]{2,}/g;
const SUSPECT_CURRICULUM_RE = /(?:^|[^\u05D0-\u05EA])([בהוכלש]?דברים|[בהוכלמש]?(?:פרשת|משנה|כיתה|כתה))(?=$|[^\u05D0-\u05EA])/g;

function stripNikud(str = '') {
  return String(str).replace(/[\u0591-\u05C7]/g, '');
}

function levelTierHe(level) {
  if (level <= 2) return `בסיסית (רמה ${level})`;
  if (level <= 4) return `בינונית (רמה ${level})`;
  return `מתקדמת (רמה ${level})`;
}

function episodeLevelHe(ep) {
  if (ep.episodeNumber <= 4) return 'בסיסית';
  if (ep.episodeNumber <= 8) return 'בינונית';
  return 'מתקדמת';
}

function categoryHe(cat) {
  const map = {
    school: 'בית ספר',
    everyday: 'יומיום',
    false_gender: 'מלכודות זכר/נקבה',
    israeli_phrases: 'ניסוח ישראלי',
    winter_nature: 'טבע וחורף',
    holidays: 'חגים',
    holiday: 'חגים',
    israeli_life: 'חיי יומיום בישראל',
    kodesh_values: 'ערכים ומורשת',
    science_general: 'מדע וטבע',
    gutturals: 'אותיות גרוניות',
    nikkud: 'ניקוד ופענוח',
    prefixes: 'אותיות שימוש',
    et_connector: 'מילת הקישור את / תחביר',
    comprehension: 'הבנת הנקרא',
    decoding: 'פענוח וקריאה',
    vocabulary: 'אוצר מילים',
    expression: 'הבעה וניסוח',
    social: 'שיח חברתי',
    classroom: 'כיתה ולימודים',
    needs: 'צרכים יומיומיים',
    word: 'זיהוי מילה',
    scene: 'הבנת משפט בתמונה',
  };
  return map[cat] || String(cat || 'כללי');
}

function detectCurriculumSuspects(texts) {
  const found = new Set();
  for (const t of texts) {
    if (!t) continue;
    const plain = stripNikud(t);
    for (const m of plain.matchAll(SUSPECT_CURRICULUM_RE)) {
      found.add(m[1]);
    }
  }
  return [...found];
}

function checkHebrewField(fieldName, value, { expectNikud = false, minLen = 0 } = {}) {
  const warnings = [];
  const text = String(value ?? '').trim();
  if (!text) return warnings;

  if (minLen > 0 && stripNikud(text).length < minLen) {
    warnings.push(`שדה "${fieldName}" קצר/קטוע באופן חריג (${stripNikud(text).length} תווים)`);
  }

  // Detect Latin leakage in Hebrew fields (ignore single-letter V shape or standard acronyms if any)
  const latinMatches = text.match(LATIN_WORD_RE);
  if (latinMatches && latinMatches.length > 0) {
    warnings.push(`זליגת אותיות לועזיות/צרפתית לשדה עברי (${fieldName}): ${latinMatches.slice(0, 3).join(', ')}`);
  }

  // Detect missing nikud in fields expected to carry nikud
  if (expectNikud && HEBREW_RE.test(text) && !NIKUD_RE.test(text)) {
    warnings.push(`חוסר ניקוד בשדה מיועד לניקוד (${fieldName})`);
  }

  return warnings;
}

function checkFrenchField(fieldName, value) {
  const warnings = [];
  const text = String(value ?? '').trim();
  if (!text) return warnings;

  const hebMatches = text.match(HEBREW_WORD_RE);
  if (hebMatches && hebMatches.length > 0) {
    warnings.push(`זליגת מילים עבריות לשדה צרפתי (${fieldName}): ${hebMatches.slice(0, 3).join(', ')}`);
  }
  return warnings;
}

function checkOptions(options, correctIndex, { expectNikud = false, allowPlainDuplicates = false } = {}) {
  const warnings = [];
  if (!Array.isArray(options) || options.length < 2) {
    warnings.push(`פחות מ-2 אפשרויות תשובה (${Array.isArray(options) ? options.length : 0})`);
    return warnings;
  }

  if (
    typeof correctIndex !== 'number' ||
    !Number.isInteger(correctIndex) ||
    correctIndex < 0 ||
    correctIndex >= options.length
  ) {
    warnings.push(`אינדקס תשובה נכונה חסר או מחוץ לטווח (${String(correctIndex)} מתוך ${options.length})`);
  } else if (!String(options[correctIndex] ?? '').trim()) {
    warnings.push(`התשובה המסומנת כנכונה (#${correctIndex + 1}) ריקה`);
  }

  const seenRaw = new Set();
  const seenPlain = new Set();
  let hasEmpty = false;
  let hasDupRaw = false;
  let hasDupPlain = false;
  let missingNikudCount = 0;

  for (const opt of options) {
    const raw = String(opt ?? '').trim();
    if (!raw) {
      hasEmpty = true;
      continue;
    }
    if (seenRaw.has(raw)) hasDupRaw = true;
    seenRaw.add(raw);

    const plain = stripNikud(raw).replace(/\s+/g, ' ');
    if (seenPlain.has(plain)) hasDupPlain = true;
    seenPlain.add(plain);

    if (expectNikud && HEBREW_RE.test(raw) && !NIKUD_RE.test(raw)) {
      missingNikudCount++;
    }

    const latin = raw.match(LATIN_WORD_RE);
    if (latin) {
      warnings.push(`זליגת לועזית/צרפתית באפשרות תשובה: ${latin.slice(0, 2).join(', ')}`);
    }
  }

  if (hasEmpty) warnings.push('קיימת אפשרות תשובה ריקה');
  if (hasDupRaw) warnings.push('קיימות אפשרויות תשובה כפולות');
  else if (hasDupPlain && !allowPlainDuplicates) {
    warnings.push('קיימות אפשרויות תשובה זהות בכתיב חסר-ניקוד (בדוק הבחנת ניקוד)');
  }
  if (expectNikud && missingNikudCount > 0) {
    warnings.push(`חוסר ניקוד ב-${missingNikudCount} אפשרויות תשובה`);
  }

  return warnings;
}

function dedupeWarnings(list) {
  return [...new Set(list)];
}

// ============================================================================
// Extract PLACEMENT_QUESTIONS safely from src/components/PlacementQuest.tsx
// ============================================================================
function loadPlacementQuestions() {
  const filePath = path.join(ROOT_DIR, 'src', 'components', 'PlacementQuest.tsx');
  const src = fs.readFileSync(filePath, 'utf8');
  const marker = 'export const PLACEMENT_QUESTIONS: PlacementQuestion[] = ';
  const startIdx = src.indexOf(marker);
  if (startIdx === -1) return [];
  const arrStart = src.indexOf('[', startIdx + marker.length);
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let escaped = false;
  let arrEnd = -1;

  for (let i = arrStart; i < src.length; i++) {
    const ch = src[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (!inDouble && !inTemplate && ch === "'") inSingle = !inSingle;
    else if (!inSingle && !inTemplate && ch === '"') inDouble = !inDouble;
    else if (!inSingle && !inDouble && ch === '`') inTemplate = !inTemplate;
    else if (!inSingle && !inDouble && !inTemplate) {
      if (ch === '[') depth++;
      else if (ch === ']') {
        depth--;
        if (depth === 0) {
          arrEnd = i;
          break;
        }
      }
    }
  }
  if (arrEnd === -1) return [];
  const literal = src.slice(arrStart, arrEnd + 1);
  return vm.runInNewContext(`(${literal})`);
}

// ============================================================================
// Formatters producing structured QA Entry Units (kept intact across batches)
// ============================================================================
const heroById = new Map(RASHI_HEROES.map((h) => [h.id, h]));

function buildComicUnits() {
  const selected = RASHI_EPISODES;

  return selected.map((ep) => {
    const level = episodeLevelHe(ep);
    const topic = ep.gateLabelHe || ep.campaignId;
    const epWarnings = [];

    epWarnings.push(...checkHebrewField('כותרת פרק', ep.titleNikud, { expectNikud: true, minLen: 4 }));
    epWarnings.push(...checkHebrewField('תקציר', ep.summaryHe, { expectNikud: false, minLen: 10 }));

    const panelLines = [];
    const panelTextsForSuspect = [ep.titleNikud, ep.summaryHe, ep.clueTitleHe];
    ep.panels.forEach((p, idx) => {
      const hero = heroById.get(p.speakerHeroId);
      const speaker = hero ? stripNikud(hero.nameNikud) : p.speakerHeroId;
      panelLines.push(`  בועה ${idx + 1} (${speaker}): ${p.bubbleNikud}`);
      if (p.hintFr) panelLines.push(`    רמז בצרפתית: ${p.hintFr}`);
      epWarnings.push(...checkHebrewField(`בועה ${idx + 1}`, p.bubbleNikud, { expectNikud: true, minLen: 8 }));
      epWarnings.push(...checkFrenchField(`רמז צרפתית בועה ${idx + 1}`, p.hintFr));
      panelTextsForSuspect.push(p.bubbleNikud);
    });

    const epSuspects = detectCurriculumSuspects(panelTextsForSuspect);
    if (epSuspects.length) {
      epWarnings.push(`חשד לתוכן כיתתי/חומש דברים בטקסט הפרק: ${epSuspects.join(', ')}`);
    }

    const challengeBlocks = ep.challenges.map((ch, cIdx) => {
      const qId = `${ep.id}-q${cIdx + 1}`;
      const qWarnings = [];
      qWarnings.push(...checkHebrewField('שאלה', ch.questionNikud, { expectNikud: true, minLen: 8 }));
      qWarnings.push(...checkOptions(ch.options, ch.correctIndex, { expectNikud: true }));
      qWarnings.push(...checkHebrewField('הסבר עברי', ch.explanationHe, { expectNikud: false, minLen: 6 }));
      qWarnings.push(...checkFrenchField('הסבר צרפתי', ch.explanationFr));

      const qSuspects = detectCurriculumSuspects([ch.questionNikud, ...(ch.options || []), ch.explanationHe]);
      if (qSuspects.length) {
        qWarnings.push(`חשד לתוכן כיתתי/חומש דברים בשאלה: ${qSuspects.join(', ')}`);
      }

      const uniqueWarnings = dedupeWarnings(qWarnings);
      const lines = [
        `[${qId}] | שאלת קומיקס | רמה: ${level} | נושא: ${topic}`,
        `שאלה: ${ch.questionNikud}`,
        `אפשרויות תשובה:`,
        ...(ch.options || []).map(
          (opt, oIdx) => `  ${oIdx + 1}. ${opt}${oIdx === ch.correctIndex ? ' [נכון]' : ''}`
        ),
      ];
      if (ch.explanationHe) lines.push(`הסבר / משוב: ${ch.explanationHe}`);
      if (ch.explanationFr) lines.push(`הסבר בצרפתית: ${ch.explanationFr}`);
      if (uniqueWarnings.length) {
        lines.push(`⚠️ אזהרה: ${uniqueWarnings.join(' ; ')}`);
      }
      return { id: qId, text: lines.join('\n'), warnings: uniqueWarnings };
    });

    const headerLines = [
      `========================================================================`,
      `[${ep.id}] | פרק קומיקס (${ep.campaignId}, פרק ${ep.episodeNumber}) | רמה: ${level} | נושא: ${topic}`,
      `כותרת: ${ep.titleNikud}`,
      `תקציר: ${ep.summaryHe}`,
      `רמז שנאסף: ${ep.clueTitleHe || '-'}`,
      `בועות קומיקס:`,
      ...panelLines,
    ];
    const uniqueEpWarnings = dedupeWarnings(epWarnings);
    if (uniqueEpWarnings.length) {
      headerLines.push(`⚠️ אזהרה (רמת פרק): ${uniqueEpWarnings.join(' ; ')}`);
    }

    return {
      count: challengeBlocks.length,
      unitId: ep.id,
      warnings: [
        ...uniqueEpWarnings.map((w) => ({ id: ep.id, warning: w })),
        ...challengeBlocks.flatMap((cb) => cb.warnings.map((w) => ({ id: cb.id, warning: w }))),
      ],
      render: (startNum) => {
        const out = [headerLines.join('\n')];
        challengeBlocks.forEach((cb, i) => {
          out.push(`--- שאלה ${startNum + i} ---\n${cb.text}`);
        });
        return out.join('\n\n');
      },
    };
  });
}

function buildStoryUnits() {
  const selected = PASSAGES_BANK;

  return selected.map((p) => {
    const level = levelTierHe(p.level);
    const topic = p.holidayKey ? `חגים (${p.holidayKey})` : categoryHe(p.category);
    const frBundle = EXISTING_PASSAGES_FR[p.id];
    const translationFr = (p.translationFr || frBundle?.translationFr || '').trim();
    const pWarnings = [];

    pWarnings.push(...checkHebrewField('כותרת סיפור', p.titleNikud, { expectNikud: true, minLen: 4 }));
    p.paragraphsNikud.forEach((para, idx) => {
      pWarnings.push(...checkHebrewField(`פסקה ${idx + 1}`, para, { expectNikud: true, minLen: 15 }));
    });
    if (!translationFr) {
      pWarnings.push('חסר תרגום צרפתי לסיפור (translationFr / EXISTING_PASSAGES_FR)');
    } else {
      pWarnings.push(...checkFrenchField('תרגום צרפתי', translationFr));
    }

    const pSuspects = detectCurriculumSuspects([
      p.titleNikud,
      p.subtitleHe,
      ...p.paragraphsNikud,
    ]);
    if (pSuspects.length) {
      pWarnings.push(`חשד לתוכן כיתתי/חומש דברים בטקסט הסיפור: ${pSuspects.join(', ')}`);
    }

    const questionBlocks = p.questions.map((q, qIdx) => {
      const qId = q.id || `${p.id}-q${qIdx + 1}`;
      const qWarnings = [];
      const promptFr = (q.promptFr || frBundle?.questionFr?.[q.id] || '').trim();

      qWarnings.push(...checkHebrewField('שאלה', q.promptNikud, { expectNikud: true, minLen: 8 }));
      qWarnings.push(...checkHebrewField('הסבר עברי', q.explanationHe, { expectNikud: false, minLen: 6 }));
      if (!promptFr) {
        qWarnings.push('חסר תרגום/רמז צרפתי לשאלה (promptFr)');
      } else {
        qWarnings.push(...checkFrenchField('רמז צרפתי לשאלה', promptFr));
      }

      const lines = [
        `[${qId}] | שאלת הבנת הנקרא (${q.type === 'proof' ? 'איתור משפט הוכחה בקטע' : q.type}) | רמה: ${level} | נושא: ${topic}`,
        `שאלה: ${q.promptNikud}`,
      ];
      if (promptFr) lines.push(`תרגום / רמז בצרפתית: ${promptFr}`);

      if (q.type === 'proof') {
        const pIdx = q.proofParagraphIndex;
        const sIdx = q.proofSentenceIndex;
        const para = typeof pIdx === 'number' ? p.paragraphsNikud[pIdx] : undefined;
        const sents = para ? splitSentences(para) : [];
        const targetSent = typeof sIdx === 'number' ? sents[sIdx] : undefined;
        if (!para || !targetSent) {
          qWarnings.push(`אינדקס משפט הוכחה חסר או מחוץ לטווח (פסקה ${String(pIdx)}, משפט ${String(sIdx)})`);
          lines.push(`משפט הוכחה בקטע: [לא נמצא — אינדקס לא תקין]`);
        } else {
          lines.push(`משפט הוכחה בקטע (פסקה ${pIdx + 1}, משפט ${sIdx + 1}):`);
          lines.push(`  1. ${targetSent} [נכון]`);
        }
        const qSuspects = detectCurriculumSuspects([q.promptNikud, q.explanationHe]);
        if (qSuspects.length) {
          qWarnings.push(`חשד לתוכן כיתתי/חומש דברים בשאלה: ${qSuspects.join(', ')}`);
        }
      } else {
        const opts = q.optionsNikud || q.optionsPlain || [];
        qWarnings.push(...checkOptions(opts, q.correctIndex, { expectNikud: true }));
        lines.push(
          `אפשרויות תשובה:`,
          ...opts.map((opt, oIdx) => `  ${oIdx + 1}. ${opt}${oIdx === q.correctIndex ? ' [נכון]' : ''}`)
        );
        const qSuspects = detectCurriculumSuspects([q.promptNikud, ...opts, q.explanationHe]);
        if (qSuspects.length) {
          qWarnings.push(`חשד לתוכן כיתתי/חומש דברים בשאלה: ${qSuspects.join(', ')}`);
        }
      }

      if (q.explanationHe) lines.push(`הסבר / משוב: ${q.explanationHe}`);
      const uniqueWarnings = dedupeWarnings(qWarnings);
      if (uniqueWarnings.length) {
        lines.push(`⚠️ אזהרה: ${uniqueWarnings.join(' ; ')}`);
      }
      return { id: qId, text: lines.join('\n'), warnings: uniqueWarnings };
    });

    const headerLines = [
      `========================================================================`,
      `[${p.id}] | סיפור הבנת הנקרא | רמה: ${level} | נושא: ${topic}`,
      `כותרת: ${p.titleNikud}`,
      `כותרת משנה: ${p.subtitleHe}`,
      `קטע קריאה:`,
      ...p.paragraphsNikud.map((para, i) => `  (${i + 1}) ${para}`),
    ];
    if (translationFr) {
      headerLines.push(`תרגום בצרפתית: ${translationFr}`);
    }
    if (p.glossary && p.glossary.length > 0) {
      headerLines.push(
        `מילון מילים בקטע:`,
        ...p.glossary.map((g) => `  • ${g.nikud || g.word} — ${g.he}${g.fr ? ` (${g.fr})` : ''}`)
      );
    }
    const uniquePWarnings = dedupeWarnings(pWarnings);
    if (uniquePWarnings.length) {
      headerLines.push(`⚠️ אזהרה (רמת סיפור): ${uniquePWarnings.join(' ; ')}`);
    }

    return {
      count: questionBlocks.length,
      unitId: p.id,
      warnings: [
        ...uniquePWarnings.map((w) => ({ id: p.id, warning: w })),
        ...questionBlocks.flatMap((qb) => qb.warnings.map((w) => ({ id: qb.id, warning: w }))),
      ],
      render: (startNum) => {
        const out = [headerLines.join('\n')];
        questionBlocks.forEach((qb, i) => {
          out.push(`--- שאלה ${startNum + i} ---\n${qb.text}`);
        });
        return out.join('\n\n');
      },
    };
  });
}

function buildVocabUnits() {
  const selectedVocab = VOCAB_BANK;
  const selectedChumash = CHUMASH_VOCAB;

  const units = [];

  for (const v of selectedVocab) {
    const level = levelTierHe(v.level);
    const topic = categoryHe(v.category);
    const warnings = [];
    warnings.push(...checkHebrewField('מילה מנוקדת', v.textNikud, { expectNikud: true, minLen: 2 }));
    warnings.push(...checkHebrewField('פירוש עברי', v.meaningHe, { expectNikud: true, minLen: 4 }));
    warnings.push(...checkHebrewField('משפט דוגמה', v.exampleNikud, { expectNikud: true, minLen: 8 }));
    warnings.push(...checkFrenchField('תרגום צרפתי', v.meaningFr));
    const suspects = detectCurriculumSuspects([v.textNikud, v.meaningHe, v.exampleNikud]);
    if (suspects.length) warnings.push(`חשד לתוכן כיתתי/חומש דברים: ${suspects.join(', ')}`);
    const uniqueWarnings = dedupeWarnings(warnings);

    units.push({
      count: 1,
      unitId: v.id,
      warnings: uniqueWarnings.map((w) => ({ id: v.id, warning: w })),
      render: (num) => {
        const lines = [
          `--- פריט ${num} ---`,
          `[${v.id}] | אוצר מילים | רמה: ${level} | נושא: ${topic}`,
          `מילה / ביטוי: ${v.textNikud}`,
          `משפט דוגמה: ${v.exampleNikud}`,
          `תרגום בצרפתית: ${v.meaningFr || '-'}`,
          `שאלה: מה פירוש המילה/הביטוי "${v.textNikud}"?`,
          `אפשרויות תשובה (במשחק נשלפים 3 מסיחים נוספים ממאגר המילים):`,
          `  1. ${v.meaningHe} [נכון]`,
        ];
        if (v.root) lines.push(`הסבר / שורש: שורש ${v.root}`);
        if (uniqueWarnings.length) lines.push(`⚠️ אזהרה: ${uniqueWarnings.join(' ; ')}`);
        return lines.join('\n');
      },
    });
  }

  for (const w of selectedChumash) {
    const level = levelTierHe(w.level);
    const topic = `יציאת מצרים / חומש ${w.chumash} (${w.parasha})`;
    const warnings = [];
    warnings.push(...checkHebrewField('מילה מנוקדת', w.textNikud, { expectNikud: true, minLen: 2 }));
    warnings.push(...checkHebrewField('פירוש עברי', w.meaningHe, { expectNikud: true, minLen: 4 }));
    warnings.push(...checkHebrewField('משפט דוגמה', w.exampleNikud, { expectNikud: true, minLen: 8 }));
    warnings.push(...checkFrenchField('תרגום צרפתי', w.meaningFr));
    const suspects = detectCurriculumSuspects([w.chumash, w.parasha, w.textNikud, w.meaningHe, w.exampleNikud]);
    if (suspects.length) warnings.push(`חשד לתוכן כיתתי/חומש דברים: ${suspects.join(', ')}`);
    const uniqueWarnings = dedupeWarnings(warnings);

    units.push({
      count: 1,
      unitId: w.id,
      warnings: uniqueWarnings.map((wr) => ({ id: w.id, warning: wr })),
      render: (num) => {
        const lines = [
          `--- פריט ${num} ---`,
          `[${w.id}] | אוצר מילים (סיפור יציאת מצרים) | רמה: ${level} | נושא: ${topic}`,
          `מילה / ביטוי: ${w.textNikud} (${w.citation})`,
          `משפט דוגמה: ${w.exampleNikud}`,
          `תרגום בצרפתית: ${w.meaningFr || '-'}`,
          `שאלה: מה פירוש הביטוי "${w.textNikud}"?`,
          `אפשרויות תשובה (במשחק נשלפים 3 מסיחים נוספים ממאגר המילים):`,
          `  1. ${w.meaningHe} [נכון]`,
        ];
        if (w.root) lines.push(`הסבר / שורש: שורש ${w.root}`);
        if (uniqueWarnings.length) lines.push(`⚠️ אזהרה: ${uniqueWarnings.join(' ; ')}`);
        return lines.join('\n');
      },
    });
  }

  return units;
}

function buildDetectiveAndSentenceUnits() {
  const selectedRd = READING_DETECTIVE_BANK;
  const selectedSent = SENTENCE_BANK;

  const units = [];

  for (const r of selectedRd) {
    const level = levelTierHe(r.level);
    const topic = categoryHe(r.errorCategory);
    const allOptions = [r.targetNikud, ...(r.distractorsNikud || [])];
    const warnings = [];
    warnings.push(...checkHebrewField('מילת יעד', r.targetNikud, { expectNikud: true, minLen: 2 }));
    warnings.push(...checkHebrewField('משפט הקשר', r.sentenceNikud, { expectNikud: true, minLen: 8 }));
    warnings.push(...checkOptions(allOptions, 0, { expectNikud: true, allowPlainDuplicates: true }));
    warnings.push(...checkFrenchField('פירוש צרפתי', r.meaningFr));
    warnings.push(...checkFrenchField('טיפ צרפתי', r.tipFr));
    const suspects = detectCurriculumSuspects([r.targetNikud, r.sentenceNikud, r.meaningHe, r.tipHe]);
    if (suspects.length) warnings.push(`חשד לתוכן כיתתי/חומש דברים: ${suspects.join(', ')}`);
    const uniqueWarnings = dedupeWarnings(warnings);

    units.push({
      count: 1,
      unitId: r.id,
      warnings: uniqueWarnings.map((w) => ({ id: r.id, warning: w })),
      render: (num) => {
        const lines = [
          `--- פריט ${num} ---`,
          `[${r.id}] | בלש קריאה | רמה: ${level} | נושא: ${topic}`,
          `משפט הקשר: ${r.sentenceNikud}`,
          `פירוש עברי: ${r.meaningHe}`,
          `תרגום / רמז בצרפתית: ${r.meaningFr}${r.tipFr ? ` | טיפ: ${r.tipFr}` : ''}`,
          `שאלה: האזן/קרא ובחר את המילה המדויקת להשלמת המשפט:`,
          `אפשרויות תשובה:`,
          ...allOptions.map((opt, idx) => `  ${idx + 1}. ${opt}${idx === 0 ? ' [נכון]' : ''}`),
          `הסבר / משוב: ${r.tipHe}`,
        ];
        if (uniqueWarnings.length) lines.push(`⚠️ אזהרה: ${uniqueWarnings.join(' ; ')}`);
        return lines.join('\n');
      },
    });
  }

  for (const s of selectedSent) {
    const level = levelTierHe(s.level);
    const topic = categoryHe(s.errorCategory);
    const warnings = [];
    warnings.push(...checkHebrewField('הוראה', s.promptHe, { expectNikud: false, minLen: 8 }));
    warnings.push(...checkHebrewField('משפט מטרה מנוקד', s.targetSentenceNikud, { expectNikud: true, minLen: 8 }));
    warnings.push(...checkHebrewField('הסבר עברי', s.explanationHe, { expectNikud: false, minLen: 8 }));
    warnings.push(...checkFrenchField('הוראה צרפתית', s.promptFr));
    warnings.push(...checkFrenchField('הסבר צרפתי', s.explanationFr));

    // Verify tiles reconstruct target sentence
    const joinedTiles = stripNikud((s.wordTilesNikud || []).join(' ')).replace(/\s+/g, ' ').trim();
    const targetClean = stripNikud(s.targetSentenceNikud || '').replace(/\s+/g, ' ').trim();
    if (joinedTiles !== targetClean) {
      warnings.push(`אי-התאמה בין אריחי המילים ("${joinedTiles}") למשפט המטרה ("${targetClean}")`);
    }
    const distractorOverlap = (s.distractorTilesNikud || []).filter((d) =>
      (s.wordTilesNikud || []).includes(d)
    );
    if (distractorOverlap.length > 0) {
      warnings.push(`אריח מסיח זהה לאריח נכון: ${distractorOverlap.join(', ')}`);
    }

    const suspects = detectCurriculumSuspects([s.promptHe, s.targetSentenceNikud, s.explanationHe]);
    if (suspects.length) warnings.push(`חשד לתוכן כיתתי/חומש דברים: ${suspects.join(', ')}`);
    const uniqueWarnings = dedupeWarnings(warnings);

    units.push({
      count: 1,
      unitId: s.id,
      warnings: uniqueWarnings.map((w) => ({ id: s.id, warning: w })),
      render: (num) => {
        const lines = [
          `--- פריט ${num} ---`,
          `[${s.id}] | בונה משפטים (דקדוק) | רמה: ${level} | נושא: ${topic}`,
          `אריחי מילים נכונים: ${(s.wordTilesNikud || []).join(' | ')}`,
          `אריחים מסיחים: ${(s.distractorTilesNikud || []).join(' | ') || 'אין'}`,
          `רמז בצרפתית: ${s.promptFr}`,
          `שאלה: ${s.promptHe}`,
          `אפשרויות תשובה (סדר בנייה):`,
          `  1. ${s.targetSentenceNikud} [נכון]`,
          `הסבר / משוב: ${s.explanationHe}`,
        ];
        if (s.explanationFr) lines.push(`הסבר בצרפתית: ${s.explanationFr}`);
        if (uniqueWarnings.length) lines.push(`⚠️ אזהרה: ${uniqueWarnings.join(' ; ')}`);
        return lines.join('\n');
      },
    });
  }

  return units;
}

function buildPlacementUnits() {
  const selected = loadPlacementQuestions();

  return selected.map((q) => {
    const level = levelTierHe(q.level);
    const topic = categoryHe(q.axis);
    const warnings = [];
    warnings.push(...checkHebrewField('שאלת מבדק', q.promptNikud, { expectNikud: q.level <= 3, minLen: 8 }));
    warnings.push(
      ...checkOptions(q.options, q.correctIdx, {
        expectNikud: q.level <= 3,
        allowPlainDuplicates: q.axis === 'decoding',
      })
    );
    warnings.push(...checkFrenchField('הנחיה בצרפתית', q.questionFr));
    const suspects = detectCurriculumSuspects([q.promptNikud, ...(q.options || [])]);
    if (suspects.length) warnings.push(`חשד לתוכן כיתתי/חומש דברים: ${suspects.join(', ')}`);
    const uniqueWarnings = dedupeWarnings(warnings);

    return {
      count: 1,
      unitId: q.id,
      warnings: uniqueWarnings.map((w) => ({ id: q.id, warning: w })),
      render: (num) => {
        const lines = [
          `--- שאלה ${num} ---`,
          `[${q.id}] | מבדק פתיחה | רמה: ${level} | נושא: ${topic}`,
          `הנחיה בצרפתית (ללא גילוי תשובה): ${q.questionFr}`,
          `שאלה: ${q.promptNikud}`,
          `אפשרויות תשובה:`,
          ...(q.options || []).map(
            (opt, oIdx) => `  ${oIdx + 1}. ${opt}${oIdx === q.correctIdx ? ' [נכון]' : ''}`
          ),
        ];
        if (uniqueWarnings.length) lines.push(`⚠️ אזהרה: ${uniqueWarnings.join(' ; ')}`);
        return lines.join('\n');
      },
    };
  });
}

function buildUlpanUnits() {
  const units = [];

  for (const ab of ULPAN_ALEFBET) {
    const warnings = [];
    warnings.push(...checkHebrewField('שם אות', ab.nameNikud, { expectNikud: true, minLen: 2 }));
    warnings.push(...checkHebrewField('מילת עוגן', ab.anchorWordNikud, { expectNikud: true, minLen: 2 }));
    warnings.push(...checkFrenchField('שמע צרפתי', ab.speechFr));
    const suspects = detectCurriculumSuspects([ab.nameNikud, ab.anchorWordNikud, ab.speechHe]);
    if (suspects.length) warnings.push(`חשד לתוכן כיתתי/חומש דברים: ${suspects.join(', ')}`);
    const uniqueWarnings = dedupeWarnings(warnings);

    units.push({
      count: 1,
      unitId: ab.id,
      warnings: uniqueWarnings.map((w) => ({ id: ab.id, warning: w })),
      render: (num) => {
        const lines = [
          `--- פריט ${num} ---`,
          `[${ab.id}] | אולפן — היכרות אלף-בית | רמה: בסיסית (קדם-קריאה, קבוצה ${ab.group}) | נושא: אותיות`,
          `אות ומילת עוגן: ${ab.letter} — ${ab.nameNikud} | ${ab.anchorWordNikud} ${ab.anchorEmoji}`,
          `קריינות עברית: ${ab.speechHe}`,
          `תרגום / הסבר בצרפתית: ${ab.writtenFr}`,
        ];
        if (uniqueWarnings.length) lines.push(`⚠️ אזהרה: ${uniqueWarnings.join(' ; ')}`);
        return lines.join('\n');
      },
    });
  }

  for (const nk of ULPAN_NIKKUD_SYLLABLES) {
    const opts = [nk.targetSyllable, ...(nk.distractors || [])];
    const warnings = [];
    warnings.push(...checkHebrewField('הברה מנוקדת', nk.targetSyllable, { expectNikud: true, minLen: 1 }));
    warnings.push(...checkHebrewField('מילת דוגמה', nk.exampleWordNikud, { expectNikud: true, minLen: 2 }));
    warnings.push(...checkOptions(opts, 0, { expectNikud: true, allowPlainDuplicates: true }));
    warnings.push(...checkFrenchField('שמע צרפתי', nk.speechFr));
    const uniqueWarnings = dedupeWarnings(warnings);

    units.push({
      count: 1,
      unitId: nk.id,
      warnings: uniqueWarnings.map((w) => ({ id: nk.id, warning: w })),
      render: (num) => {
        const lines = [
          `--- פריט ${num} ---`,
          `[${nk.id}] | אולפן — הברות וניקוד | רמה: בסיסית (תנועה ${nk.vowelFamily}) | נושא: ${nk.vowelNameHe}`,
          `מילת דוגמה: ${nk.exampleWordNikud} ${nk.exampleEmoji} | קריינות: ${nk.speechHe}`,
          `תרגום / רמז בצרפתית: ${nk.writtenFr}`,
          `שאלה: זהה את ההברה המושמעת (${nk.vowelNameHe}):`,
          `אפשרויות תשובה:`,
          ...opts.map((o, idx) => `  ${idx + 1}. ${o}${idx === 0 ? ' [נכון]' : ''}`),
        ];
        if (uniqueWarnings.length) lines.push(`⚠️ אזהרה: ${uniqueWarnings.join(' ; ')}`);
        return lines.join('\n');
      },
    });
  }

  for (const sv of ULPAN_SURVIVAL_SPOKEN) {
    const warnings = [];
    warnings.push(...checkHebrewField('משפט הישרדות', sv.hebrewNikud, { expectNikud: true, minLen: 4 }));
    warnings.push(...checkFrenchField('שמע צרפתי', sv.speechFr));
    const suspects = detectCurriculumSuspects([sv.hebrewNikud, sv.speechHe]);
    if (suspects.length) warnings.push(`חשד לתוכן כיתתי/חומש דברים: ${suspects.join(', ')}`);
    const uniqueWarnings = dedupeWarnings(warnings);

    units.push({
      count: 1,
      unitId: sv.id,
      warnings: uniqueWarnings.map((w) => ({ id: sv.id, warning: w })),
      render: (num) => {
        const lines = [
          `--- פריט ${num} ---`,
          `[${sv.id}] | אולפן — שיח הישרדות | רמה: בסיסית | נושא: ${categoryHe(sv.topic)}`,
          `ביטוי עברי: ${sv.hebrewNikud} ${sv.emoji}`,
          `תרגום בצרפתית: ${sv.writtenFr}`,
        ];
        if (uniqueWarnings.length) lines.push(`⚠️ אזהרה: ${uniqueWarnings.join(' ; ')}`);
        return lines.join('\n');
      },
    });
  }

  for (const mb of ULPAN_MEANING_BRIDGE) {
    const optLabels = (mb.options || []).map((opt) =>
      typeof opt === 'string' ? opt : `${opt.emoji || ''} ${opt.labelHe || ''}`.trim()
    );
    const warnings = [];
    warnings.push(...checkHebrewField('שאלה/משפט', mb.promptNikud, { expectNikud: true, minLen: 3 }));
    warnings.push(...checkOptions(optLabels, mb.correctIndex, { expectNikud: false }));
    warnings.push(...checkFrenchField('שמע צרפתי', mb.speechFr));
    const suspects = detectCurriculumSuspects([mb.promptNikud, mb.speechHe, ...optLabels]);
    if (suspects.length) warnings.push(`חשד לתוכן כיתתי/חומש דברים: ${suspects.join(', ')}`);
    const uniqueWarnings = dedupeWarnings(warnings);

    units.push({
      count: 1,
      unitId: mb.id,
      warnings: uniqueWarnings.map((w) => ({ id: mb.id, warning: w })),
      render: (num) => {
        const lines = [
          `--- פריט ${num} ---`,
          `[${mb.id}] | אולפן — גשר משמעות | רמה: בסיסית | נושא: ${categoryHe(mb.mode)}`,
          `טקסט מקור: ${mb.promptNikud}`,
          `רמז בצרפתית: ${mb.writtenFr}`,
          `שאלה: בחר את המשמעות/הסצנה המתאימה ל-"${mb.promptNikud}":`,
          `אפשרויות תשובה:`,
          ...optLabels.map(
            (opt, oIdx) => `  ${oIdx + 1}. ${opt}${oIdx === mb.correctIndex ? ' [נכון]' : ''}`
          ),
        ];
        if (uniqueWarnings.length) lines.push(`⚠️ אזהרה: ${uniqueWarnings.join(' ; ')}`);
        return lines.join('\n');
      },
    });
  }

  return units;
}

// ============================================================================
// Batch Writer (keeps multi-question stories/episodes intact, max 25-30/file)
// ============================================================================
function chunkUnits(units, maxCount = MAX_PER_BATCH) {
  const batches = [];
  let current = [];
  let count = 0;

  for (const u of units) {
    if (current.length > 0 && count + u.count > maxCount) {
      batches.push({ units: current, count });
      current = [];
      count = 0;
    }
    current.push(u);
    count += u.count;
  }
  if (current.length > 0) {
    batches.push({ units: current, count });
  }
  return batches;
}

function writeSectionBatches(prefix, sectionTitleHe, units, reportFiles, allWarnings) {
  const batches = chunkUnits(units, MAX_PER_BATCH);
  batches.forEach((batch, bIdx) => {
    const batchNum = String(bIdx + 1).padStart(2, '0');
    const fileName = `${prefix}-batch-${batchNum}.txt`;
    const filePath = path.join(OUT_DIR, fileName);

    let runningNum = 1;
    const bodyParts = [];
    const batchWarnings = [];

    for (const u of batch.units) {
      bodyParts.push(u.render(runningNum));
      runningNum += u.count;
      for (const w of u.warnings) {
        batchWarnings.push(w);
        allWarnings.push({ file: fileName, ...w });
      }
    }

    const modeLabel = 'גרעין הזהב הפעיל (ישירות מתוך src/data/)';
    const header = [
      `########################################################################`,
      `בקרת איכות מילה-במילה — מסע בארץ לשון הקודש`,
      `מדור: ${sectionTitleHe} | מנה ${bIdx + 1} מתוך ${batches.length}`,
      `מצב ייצוא: ${modeLabel}`,
      `מספר שאלות/פריטים במנה: ${batch.count} | מספר אזהרות אוטומטיות: ${batchWarnings.length}`,
      `########################################################################`,
      ``,
    ].join('\n');

    fs.writeFileSync(filePath, header + bodyParts.join('\n\n') + '\n', 'utf8');
    reportFiles.push({
      fileName,
      section: sectionTitleHe,
      count: batch.count,
      warnings: batchWarnings.length,
    });
  });
}

function main() {
  // Clean previous export directory before generating fresh batches
  if (fs.existsSync(OUT_DIR)) {
    for (const f of fs.readdirSync(OUT_DIR)) {
      if (f.endsWith('.txt') || f.endsWith('.md')) {
        fs.unlinkSync(path.join(OUT_DIR, f));
      }
    }
  } else {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  const reportFiles = [];
  const allWarnings = [];

  writeSectionBatches('01-comics', 'פרקי קומיקס (חבורת רש״י)', buildComicUnits(), reportFiles, allWarnings);
  writeSectionBatches('02-stories', 'סיפורי הבנת הנקרא', buildStoryUnits(), reportFiles, allWarnings);
  writeSectionBatches('03-vocab', 'אוצר מילים (יומיום, מלכודות צרפתית ויציאת מצרים)', buildVocabUnits(), reportFiles, allWarnings);
  writeSectionBatches('04-detective-grammar', 'בלש קריאה ובונה משפטים (דקדוק)', buildDetectiveAndSentenceUnits(), reportFiles, allWarnings);
  writeSectionBatches('05-placement', 'מבדק פתיחה', buildPlacementUnits(), reportFiles, allWarnings);
  writeSectionBatches('06-ulpan', 'אולפן יסוד לעולים חדשים', buildUlpanUnits(), reportFiles, allWarnings);

  const totalItems = reportFiles.reduce((sum, f) => sum + f.count, 0);
  console.log(`\n=== QA EXPORT COMPLETE (Active Golden Core in src/data/) ===`);
  console.log(`Output directory: ${OUT_DIR}`);
  console.log(`Total files: ${reportFiles.length} | Total questions/items: ${totalItems} | Total warnings: ${allWarnings.length}\n`);
  console.log('Files created:');
  for (const f of reportFiles) {
    console.log(`  - ${f.fileName} | ${f.count} שאלות/פריטים | ${f.warnings} אזהרות (${f.section})`);
  }
  console.log('\nWarnings breakdown:');
  if (allWarnings.length === 0) {
    console.log('  None');
  } else {
    for (const w of allWarnings) {
      console.log(`  [${w.file}] [${w.id}] ${w.warning}`);
    }
  }
}

main();
