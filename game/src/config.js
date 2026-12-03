// Every tuning number and colour for Ladder Rush in one place.
// The play area is a fluid page, but the layout is designed for a 1280x720
// desktop window, which is also the size of the screenshots.

export const ROUNDS = [
  { length: 4, seconds: 75, label: 'Warm-up' },
  { length: 5, seconds: 90, label: 'Stepping up' },
  { length: 5, seconds: 75, label: 'Final climb' },
];
export const TOTAL_ROUNDS = ROUNDS.length;

/** Points for one valid rung, before the combo multiplier. */
export const RUNG_POINTS = 10;
/** Bonus for a rung that uses the round's golden letter. */
export const GOLDEN_BONUS = 15;
/** Points a hint costs. The score never drops below zero. */
export const HINT_COST = 15;
/** Points for finishing a round, plus this many per second left on the clock. */
export const CLEAR_POINTS = 50;
export const CLEAR_PER_SECOND = 2;
/** Combo multiplier: streak of valid rungs in a row. */
export function comboMultiplier(streak) {
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}
/** Seconds the round-clear banner shows before it advances on its own. */
export const CLEAR_HOLD_SECONDS = 4;
/** Seconds left at which the timer bar turns red and ticks. */
export const LOW_TIME_SECONDS = 10;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'ladder-rush.best';

export const PALETTE = {
  backdrop: '#14101f',
  panel: '#221c33',
  panelEdge: '#3a2f57',
  text: '#f5efe2',
  muted: '#b3a8cc',
  gold: '#f2c94c',
  goldDeep: '#c9922e',
  green: '#58d68d',
  red: '#e5534b',
  blue: '#6ec6ff',
  tile: '#2e2742',
  tileEdge: '#4a3f6b',
  startTile: '#3d7a52',
  targetTile: '#8a6d1f',
};
