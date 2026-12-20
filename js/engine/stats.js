/*
 * Stats, streaks and achievements, worked out from the save's history
 * (js/store.js). Nothing here is stored: the history is the source of truth.
 *
 * History: { [modeId]: { [key]: { date, guesses, won, powers, answer } } }
 * A daily's key is its puzzle number; a practice game's starts with "p".
 * `guesses` is the list of guessed words (a number also works).
 *
 * The rules (docs/DESIGN.md, "Dailies and stats"):
 *   - One streak across modes: wins in a row, in the order the games were
 *     played, dailies and keep-playing games alike. A loss ends it.
 *     Streak rewards pay on it alone.
 *   - And a streak per mode, the same count over that mode's games alone
 *     (streaks(), step 10.2): its card and the result card show it.
 *   - Wins, fastest win, clean wins, Hard wins and kanji collected count
 *     every game, and again per mode (stats().modes), for an achievement
 *     that names a mode (achievements.js mode).
 *   - Full-set days count dailies only.
 *   - Achievements count only games played after their last reset
 *     (save.resets.achievements, Settings): stats(history, { since }).
 */
import { ACHIEVEMENTS, ECONOMY, LEVELS, MODE, RULES } from '../registry.js';
import { isDailyKey, keyTime, localDate } from './daily.js';
import { rowSeconds } from './timer.js';

const guessCount = (g) => (Array.isArray(g.guesses) ? g.guesses.length : Number(g.guesses) || 0);
const powerCount = (g) => (Array.isArray(g.powers) ? g.powers.length : Number(g.powers) || 0);
const answerOf = (g) => g.answer || (g.won && Array.isArray(g.guesses) ? g.guesses[g.guesses.length - 1] : '');

// Every game as { modeId, key, daily, ...entry }.
export function games(history = {}) {
  return Object.entries(history).flatMap(([modeId, byKey]) =>
    Object.entries(byKey || {}).map(([key, g]) => ({ modeId, key, daily: isDailyKey(key), ...g })));
}

// Whether a game was played after a moment (ms): a keep-playing game by
// when it finished, a daily (only its date is known) when its day is later.
export function playedAfter(g, since) {
  if (!since) return true;
  const ms = keyTime(g.key);
  return ms ? ms > since : String(g.date) > localDate(new Date(since));
}

// Most and current wins in a row, over every game in the order played: by
// date, then a day's keep-playing games by when they finished (daily.js
// keyTime). A daily has only its date, so it counts as its day's first.
export function winRuns(all) {
  const ordered = all.slice().sort((a, b) =>
    String(a.date).localeCompare(String(b.date)) || keyTime(a.key) - keyTime(b.key));
  let best = 0;
  let run = 0;
  ordered.forEach((g) => {
    run = g.won ? run + 1 : 0;
    best = Math.max(best, run);
  });
  return { best, current: run };
}

// A timed game's guesses' seconds (none: an empty list), and the seconds
// its last guess had left.
const timesOf = (g) => (Array.isArray(g.times) ? g.times : []);
function lastLeft(g) {
  const mode = MODE[g.modeId];
  const times = timesOf(g);
  if (!mode || !mode.timer || !times.length || times.some((x) => typeof x !== 'number')) return null;
  const i = times.length - 1;
  const used = times.slice(0, i).reduce((n, x) => n + x, 0);
  return rowSeconds(mode.timer, i, used) - times[i];
}
const ranOut = (g) => Array.isArray(g.timedOut) && g.timedOut.length > 0;

// Most timed wins in a row with no row running out, in the order played.
function timedRuns(all) {
  const ordered = all.slice().sort((a, b) =>
    String(a.date).localeCompare(String(b.date)) || keyTime(a.key) - keyTime(b.key));
  let best = 0;
  let run = 0;
  ordered.forEach((g) => {
    run = g.timed && g.won && !ranOut(g) ? run + 1 : 0;
    best = Math.max(best, run);
  });
  return best;
}

// Wins in a row overall and per mode: { current, best, modes: { [modeId]:
// { current, best } } }. A mode with no games isn't in modes; read it as 0.
export function streaks(history = {}) {
  const all = games(history);
  const modes = {};
  Object.keys(history).forEach((id) => {
    const mine = all.filter((g) => g.modeId === id);
    if (mine.length) modes[id] = winRuns(mine);
  });
  return { ...winRuns(all), modes };
}

// One mode's wins in a row now (0 with none).
export const modeStreak = (history, modeId) => (streaks(history).modes[modeId] || { current: 0 }).current;

// options.dailyModes: the mode ids that have a daily now (with answers); a
// full-set day needs a won daily in each. options.levels: the level
// catalogue, for Hard wins (a level's `hard`). options.since: count only
// games played after this moment (ms), for achievements after a reset.
// options.today is no longer needed (streaks don't hang on dates) but
// callers may still pass it.
export function stats(history, { dailyModes = [], levels = LEVELS, since = null } = {}) {
  const all = games(history).filter((g) => playedAfter(g, since));
  const wins = all.filter((g) => g.won);
  // The same counts over each mode's games alone, and how many modes have
  // a win (All-rounder).
  const modes = {};
  [...new Set(all.map((g) => g.modeId))].forEach((id) => {
    modes[id] = counts(all.filter((g) => g.modeId === id), levels);
  });
  return {
    ...counts(all, levels),
    dailyPlayed: all.filter((g) => g.daily).length,
    dailyWins: wins.filter((g) => g.daily).length,
    fullSetDays: fullSets(wins, dailyModes),
    // Modes with a win; an achievement with needs counts those modes alone
    // (statsFor), so a mode added later can't stand in for one of them.
    modesWon: Object.values(modes).filter((m) => m.wins > 0).length,
    modes
  };
}

// Days with a won daily in each of dailyModes.
function fullSets(wins, dailyModes) {
  const dailyWins = wins.filter((g) => g.daily);
  const wonModesByDate = new Map();
  dailyWins.forEach((g) => {
    if (!wonModesByDate.has(g.date)) wonModesByDate.set(g.date, new Set());
    wonModesByDate.get(g.date).add(g.modeId);
  });
  return dailyModes.length
    ? [...wonModesByDate.values()].filter((set) => dailyModes.every((id) => set.has(id))).length
    : 0;
}

// The counts over a set of games.
function counts(all, levels) {
  const wins = all.filter((g) => g.won);
  const timed = wins.filter((g) => g.timed);
  const streak = winRuns(all);
  // Kanji collected: the repeat mark (々, an idiom's) isn't a kanji.
  const repeat = RULES.kanjiKeys && RULES.kanjiKeys.repeat ? RULES.kanjiKeys.repeat.char : null;
  const collected = new Set();
  wins.forEach((g) => [...answerOf(g)].forEach((ch) => { if (ch !== repeat) collected.add(ch); }));
  return {
    played: all.length,
    wins: wins.length,
    currentStreak: streak.current,
    bestStreak: streak.best,
    fastestWin: wins.length ? Math.min(...wins.map(guessCount)) : null,
    cleanWins: wins.filter((g) => powerCount(g) === 0).length,
    hardWins: wins.filter((g) => levels.some((l) => l.id === g.level && l.hard)).length,
    collected: collected.size,
    // The timer's (step 10.4c).
    timedWins: timed.length,
    photoFinishes: timed.filter((g) => { const left = lastLeft(g); return left !== null && left < RULES.timer.photoFinish; }).length,
    quickStudies: timed.filter((g) => !ranOut(g) && timesOf(g).length && timesOf(g).every((x) => typeof x === 'number' && x < RULES.timer.quick)).length,
    timedRun: timedRuns(all)
  };
}

// The stats an achievement reads: its mode's (achievements.js mode), or
// every game's. A mode with no games yet reads as none.
export function statsFor(a, values) {
  if (a.mode) return (values.modes || {})[a.mode] || {};
  if (!a.needs) return values;
  const modes = values.modes || {};
  return { ...values, modesWon: a.needs.filter((id) => (modes[id] || {}).wins > 0).length };
}

// Whether an achievement can be earned and is listed now: not retired, and
// every mode it names (mode, needs) plays (modes.js playable).
export const achievementLive = (a) => !a.retired
  && [a.mode, ...(a.needs || [])].filter(Boolean).every((id) => MODE[id] && MODE[id].playable);

// The achievements a save lists (the Points page's wallet and section):
// the ones that can be earned now, and any it has earned.
export const listedAchievements = (save, achievements = ACHIEVEMENTS) =>
  achievements.filter((a) => achievementLive(a) || (save.achievements || {})[a.id]);

// Whether a stat meets an achievement's test ({ stat, atLeast } or { stat, atMost }).
export function passes(test, value) {
  if (value === null || value === undefined) return false;
  if ('atLeast' in test) return value >= test.atLeast;
  if ('atMost' in test) return value <= test.atMost;
  return false;
}

// Achievements now earned that the save doesn't have yet (earned: the
// save's { achievementId: date }). Retired ones are never earned again.
export function newAchievements(statValues, earned = {}, achievements = ACHIEVEMENTS) {
  return achievements.filter((a) => achievementLive(a) && !earned[a.id] && passes(a.test, statsFor(a, statValues)[a.test.stat]));
}

// How far along an achievement is: { value, goal } for an atLeast test
// (value capped at the goal), or { value: best so far, goal } for atMost.
export function progress(test, statValues) {
  const value = statValues[test.stat];
  if ('atLeast' in test) return { value: Math.min(Number(value) || 0, test.atLeast), goal: test.atLeast };
  return { value: value === undefined ? null : value, goal: test.atMost };
}

// Streak rewards for the lengths a streak passed going from `before` to
// `after` wins in a row. Each run pays again when it reaches a length.
export function streakRewards(before, after, economy = ECONOMY) {
  return economy.streakRewards.filter((r) => before < r.wins && after >= r.wins);
}
