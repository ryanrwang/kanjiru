/*
 * Achievements. Each test is data: a stat and a threshold, checked by one
 * generic function, so adding an achievement never needs new code unless it
 * needs a new stat. Names and descriptions live under achievement.<id> in
 * js/i18n/*.js.
 *
 * Stats (worked out from the save's history):
 *   wins          puzzles solved, any mode
 *   bestStreak    most wins in a row (a loss ends a run)
 *   fastestWin    fewest guesses in a win (lower is better → use atMost)
 *   cleanWins     wins with no hints or powers used
 *   collected     different kanji solved
 *   hardWins      wins with Hard on (a level with hard: true, levels.js)
 *   fullSetDays   days with every daily mode solved (no mode has one now)
 *   modesWon      modes with at least one win
 *   timedWins     wins with Timed on (a mode with a timer, step 10.4c)
 *   photoFinishes timed wins whose last guess had under rules.js
 *                 timer.photoFinish seconds left
 *   quickStudies  timed wins with every guess under timer.quick seconds
 *   timedRun      most timed wins in a row with no row running out
 *
 * Fields
 *   id       stable key (never rename); skins.js unlocks refer to it
 *   mode     optional: a mode's id. Its stats count that mode's games alone,
 *            and it's earned and listed (in its mode's group on the Points
 *            page) only while that mode plays (modes.js playable)
 *   needs    optional: more mode ids that must play before it's earned or
 *            listed (All-rounder waits for Idioms)
 *   test     { stat, atLeast } or { stat, atMost }
 *   reward   optional { points, power }: paid once, when it's earned. A
 *            power reward may take you past the power's hold limit
 *   retired  true: no longer earned or listed; saves that have it keep it
 *
 * Checked after every game and when the page opens (js/play/rewards.js), so
 * a save from before an achievement existed earns it on its next visit.
 */
// Every mode's own four, the same kinds in each (the user agreed,
// 2026-12-19): win without hints, win with Hard on, win in 2 guesses, and
// 5 of its games won in a row. Classic's first three were overall until
// then; their ids stay, so what was earned stays earned.
export const ACHIEVEMENTS = [
  // ── Every mode ──
  { id: 'first-win',    test: { stat: 'wins', atLeast: 1 }, reward: { points: 50 } },
  // The eighth, for an even 8 at launch (2026-11-10, the user asked).
  { id: 'regular',      test: { stat: 'wins', atLeast: 25 }, reward: { points: 150 } },
  { id: 'win-run-5',    test: { stat: 'bestStreak', atLeast: 5 } },
  { id: 'win-run-10',   test: { stat: 'bestStreak', atLeast: 10 } },
  { id: 'collector-50', test: { stat: 'collected', atLeast: 50 }, reward: { power: 'reveal-part' } },
  // A win in each of the three modes; it waits for Idioms to play.
  { id: 'all-modes',    needs: ['main', 'reverse', 'idiom'], test: { stat: 'modesWon', atLeast: 3 }, reward: { points: 200 } },

  // ── Classic ──
  { id: 'unaided',      mode: 'main', test: { stat: 'cleanWins', atLeast: 1 }, reward: { points: 50 } },
  { id: 'hard-win',     mode: 'main', test: { stat: 'hardWins', atLeast: 1 }, reward: { points: 200 } },
  { id: 'sharp-eye',    mode: 'main', test: { stat: 'fastestWin', atMost: 2 }, reward: { points: 100 } },
  { id: 'classic-run-5', mode: 'main', test: { stat: 'bestStreak', atLeast: 5 }, reward: { points: 100 } },

  // ── Reverse ──
  { id: 'reverse-unaided', mode: 'reverse', test: { stat: 'cleanWins', atLeast: 1 }, reward: { points: 50 } },
  { id: 'reverse-hard',    mode: 'reverse', test: { stat: 'hardWins', atLeast: 1 }, reward: { points: 200 } },
  { id: 'reverse-quick',   mode: 'reverse', test: { stat: 'fastestWin', atMost: 2 }, reward: { points: 100 } },
  { id: 'reverse-run-5',   mode: 'reverse', test: { stat: 'bestStreak', atLeast: 5 }, reward: { points: 100 } },

  // ── Idioms (earned and listed once the mode plays, step 10.4) ──
  { id: 'idiom-unaided', mode: 'idiom', test: { stat: 'cleanWins', atLeast: 1 }, reward: { points: 50 } },
  { id: 'idiom-hard',    mode: 'idiom', test: { stat: 'hardWins', atLeast: 1 }, reward: { points: 200 } },
  { id: 'idiom-quick',   mode: 'idiom', test: { stat: 'fastestWin', atMost: 2 }, reward: { points: 100 } },
  { id: 'idiom-run-5',   mode: 'idiom', test: { stat: 'bestStreak', atLeast: 5 }, reward: { points: 100 } },
  // Its timer's (step 10.4c, the user agreed 2026-12-19).
  { id: 'idiom-timed',       mode: 'idiom', test: { stat: 'timedWins', atLeast: 1 }, reward: { points: 50 } },
  { id: 'idiom-photo',       mode: 'idiom', test: { stat: 'photoFinishes', atLeast: 1 }, reward: { points: 100 } },
  { id: 'idiom-quick-study', mode: 'idiom', test: { stat: 'quickStudies', atLeast: 1 }, reward: { points: 200 } },
  { id: 'idiom-unhurried',   mode: 'idiom', test: { stat: 'timedRun', atLeast: 5 }, reward: { points: 150 } },

  // ── Retired ──
  // Days in a row with a daily won, until dailies went (2026-11-09): wins
  // in a row took their place.
  { id: 'streak-7',     test: { stat: 'bestStreak', atLeast: 7 }, retired: true },
  { id: 'streak-30',    test: { stat: 'bestStreak', atLeast: 30 }, retired: true },
  // With one daily mode, a full set was just a daily won (step 5): Hard win
  // took its place.
  { id: 'full-set',     test: { stat: 'fullSetDays', atLeast: 1 }, reward: { points: 200 }, retired: true }
];
