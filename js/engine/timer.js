/*
 * The guess timer (step 10.4c): how long a row has. Pure; the game screen
 * runs the clock (js/play/clock.js) and the engine records each guess's
 * time (js/engine/game.js guess(), timeOut()).
 *
 * timer: a mode's `timer` (js/config/modes.js). Times are in seconds.
 */

// The seconds row `row` (counted from 0) has: the first row's, fewer each
// row down to the least; or, with a pool, what's left of it after `used`
// seconds. null when the mode has no timer.
export function rowSeconds(timer, row, used = 0) {
  if (!timer) return null;
  if (timer.pool) return Math.max(0, timer.pool - used);
  return Math.max(timer.least, timer.first - timer.step * row);
}

// The seconds a game's guesses used so far: [{ time }] (no time counts 0).
export const usedSeconds = (guesses) => guesses.reduce((n, g) => n + (Number(g.time) || 0), 0);
