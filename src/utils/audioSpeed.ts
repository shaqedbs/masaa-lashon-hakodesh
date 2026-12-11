/** מהירויות ההקראה הזמינות לתלמיד (איטי מאוד → מהיר). */
export const AUDIO_SPEED_OPTIONS = [
  { val: 0.7, label: 'איטי מאוד', short: '🐢' },
  { val: 0.85, label: 'איטי', short: '🚶' },
  { val: 0.95, label: 'רגיל', short: '🙂' },
  { val: 1.1, label: 'מהיר', short: '🐇' },
] as const;

/** מתאים ערך שמור (גם מגרסאות ישנות: 0.82 / 1.12) למהירות הקרובה ביותר ברשימה. */
export function normalizeSpeed(speed: number | undefined): number {
  const s = typeof speed === 'number' && isFinite(speed) ? speed : 0.95;
  return AUDIO_SPEED_OPTIONS.reduce((best, o) => (Math.abs(o.val - s) < Math.abs(best.val - s) ? o : best)).val;
}

export const AUDIO_SPEED_EVENT = 'masa-audio-speed-change';
