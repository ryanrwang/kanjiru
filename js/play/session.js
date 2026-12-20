/*
 * Games in the save: starting, resuming and finishing them.
 *
 *   save.playing[modeId].daily     { start, log, done }   today's daily. It stays once done,
 *                                  so its result shows again until the next daily
 *   save.playing[modeId].practice  { start, log, clock }  the practice game on the go;
 *                                  clock: { row, used, at }, the seconds the
 *                                  row being entered had used (a timed game)
 *                                  at that moment (ms), so leaving or a reload
 *                                  doesn't restart it and time away counts
 *
 * A game is saved as its start and log, and engine.replay() rebuilds it, so
 * a reload or a closed tab carries on where it left off. The start holds
 * the game's level (js/config/levels.js): its mode's level when it began
 * (currentLevel()).
 * A game with no moves yet follows a level picked since. A finished game goes
 * into history (the source of truth for stats) under daily.js historyKey(),
 * and its points, streak rewards, bonus hint and achievements into the
 * ledger (js/play/rewards.js), once.
 *
 * Ending early (the flag in the game's head): giving up is a loss like any
 * other (engine.giveUp, then finish); New puzzle drops the game on the go
 * without recording it (skipPractice).
 *
 * Each function returns a game: { start, state, done, exact }
 *   done   finished and recorded
 *   exact  rebuilt from this device's own log; false when only the history
 *          entry was there (a game from another device), so points and
 *          power order are unknown
 */
import * as store from '../store.js';
import { MODES, RULES, LEVEL, DEFAULT_LEVEL, settingsLevel } from '../registry.js';
import { daily, practice, recentAnswers, historyKey, localDate } from '../engine/daily.js';
import { stats } from '../engine/stats.js';
import { rewardsOf } from '../ledger.js';
import { payGame } from './rewards.js';

// A game's name in the ledger: "modeId/historyKey".
const gameRef = (mode, key) => `${mode.id}/${key}`;

// Rebuilds a saved game, or null when it no longer replays (the data changed).
function rebuild(engine, saved) {
  if (!saved || !saved.start) return null;
  try {
    return engine.replay(saved.start, saved.log || []);
  } catch (e) {
    console.warn('[kanjiru] a saved game no longer replays, so it starts again', e);
    return null;
  }
}

// A finished game from its history entry alone: the guesses, scored again.
function fromHistory(engine, start, entry) {
  let state = engine.newGame(start);
  state = { ...state, rows: Math.max(state.rows, entry.guesses.length) };
  for (const word of entry.guesses) {
    const r = engine.guess(state, word);
    if (r.error) break;
    state = r.state;
  }
  return { ...state, status: entry.won ? 'won' : 'lost', powers: (entry.powers || []).slice(), ...(entry.gaveUp ? { gaveUp: true } : {}) };
}

// A level kept to the switches a mode's card has (modes.js switches): a
// switch the mode doesn't have is off (Guided, in Idioms), and the level
// guesses what the mode guesses (modes.js guess: Idioms' whole kanji).
export function levelFor(mode, id) {
  const level = LEVEL[id] && LEVEL[id].offered ? LEVEL[id] : LEVEL[DEFAULT_LEVEL];
  const on = (key) => !!level[key] && (mode.switches || []).includes(key);
  return settingsLevel(on('hard'), on('guided'), mode.guess || 'parts');
}

// The level a mode's new games start at: the one its card's switches
// picked (settings.levels, step 10.2), else the one level every mode
// shared before (settings.level), kept to the mode's switches.
export function currentLevel(mode) {
  const { levels, level } = store.get().settings;
  const own = levels && levels[mode.id];
  return levelFor(mode, LEVEL[own] && LEVEL[own].offered ? own : level);
}

// Whether a mode's new games are timed: its card's Timed switch, on until
// the player turns it off (settings.timed). null for a mode with no timer.
export function currentTimed(mode) {
  if (!mode.timer) return null;
  return (store.get().settings.timed || {})[mode.id] !== false;
}

// The Timed switch moved: for the mode's next game.
export function setTimed(mode, on) {
  store.update((s) => { s.settings.timed = { ...(s.settings.timed || {}), [mode.id]: !!on }; });
}

// A game's start, at the mode's level and (with a timer) Timed setting now.
const startAt = (mode, base) => ({ ...base, level: currentLevel(mode), ...(mode.timer ? { timed: currentTimed(mode) } : {}) });

// A card's switch moved: that mode's level, for its next game.
export function setLevel(mode, id) {
  store.update((s) => { s.settings.levels = { ...(s.settings.levels || {}), [mode.id]: levelFor(mode, id) }; });
}

// A saved game with no moves yet moves to the level (and Timed setting)
// picked since. One on the go at a retired level (Easy) starts again, at
// the current level.
function atLevel(mode, saved) {
  const level = currentLevel(mode);
  if (!saved || !saved.start) return saved;
  const moved = (saved.log || []).length > 0;
  const offered = LEVEL[saved.start.level] && LEVEL[saved.start.level].offered;
  if (moved && !offered) return null;
  const timed = mode.timer ? { timed: currentTimed(mode) } : {};
  if (moved || (saved.start.level === level && (!mode.timer || saved.start.timed === timed.timed))) return saved;
  const { clock, ...rest } = saved;
  return { ...rest, start: { ...saved.start, level, ...timed } };
}

// Saves a game on the go. The row's clock stays while the row does.
function keep(modeId, kind, game) {
  store.update((s) => {
    s.playing[modeId] = s.playing[modeId] || {};
    const old = s.playing[modeId][kind];
    const sameRow = old && old.clock && old.start && old.start.answer === game.start.answer
      && old.clock.row === game.state.guesses.length && !game.done;
    s.playing[modeId][kind] = {
      start: game.start, log: game.state.log, ...(game.done ? { done: true } : {}), ...(sameRow ? { clock: old.clock } : {})
    };
  });
}

// The clock of the row being entered in a timed game: { row, used, at },
// or null.
export function savedClock(mode, kind) {
  const saved = (store.get().playing[mode.id] || {})[kind];
  return (saved && saved.clock) || null;
}

// Keeps the row's clock (the game screen, now and then and on leaving).
export function keepClock(mode, kind, clock) {
  store.update((s) => {
    const saved = (s.playing[mode.id] || {})[kind];
    if (saved && !saved.done) saved.clock = clock;
  });
}

// Today's daily, or null when the mode has none (no answers yet).
export function openDaily(engine, data, mode, today = localDate()) {
  const base = daily(data, mode, today);
  if (!base) return null;
  const save = store.get();
  const entry = (save.history[mode.id] || {})[String(base.puzzle)];
  const mine = (save.playing[mode.id] || {}).daily;
  const same = mine && mine.start && mine.start.puzzle === base.puzzle && mine.start.answer === base.answer;
  const saved = same ? atLevel(mode, mine) : null;
  const start = saved ? { ...base, level: saved.start.level, ...('timed' in saved.start ? { timed: saved.start.timed } : {}) } : startAt(mode, base);
  const state = saved ? rebuild(engine, { ...saved, start }) : null;

  if (entry) {
    if (state && state.status !== 'playing') return { start, state, done: true, exact: true };
    const old = { ...base, level: entry.level || start.level };
    return { start: old, state: fromHistory(engine, old, entry), done: true, exact: false };
  }
  const game = { start, state: state || engine.newGame(start), done: false, exact: true };
  if (game.state.status !== 'playing') return finish(engine, mode, game).game;
  keep(mode.id, 'daily', game);
  return game;
}

// The practice game on the go, or a new one; null with no answers.
// skip: an answer the new one mustn't be (a puzzle just skipped).
export function openPractice(engine, data, mode, { skip = null } = {}) {
  const save = store.get();
  const saved = atLevel(mode, (save.playing[mode.id] || {}).practice);
  const state = rebuild(engine, saved);
  if (state && state.status === 'playing') {
    const game = { start: saved.start, state, done: false, exact: true };
    keep(mode.id, 'practice', game);
    return game;
  }

  // Skip recent answers and today's daily, so practice never spoils it.
  // Modes that play one list (Classic and Reverse) skip each other's
  // recent answers and the one on the go in the other.
  const siblings = MODES.filter((m) => m.answers === mode.answers);
  const avoid = siblings.flatMap((m) => recentAnswers(save.history, m, RULES.practice.avoidRecent));
  siblings.forEach((m) => {
    const other = m.id !== mode.id && (save.playing[m.id] || {}).practice;
    if (other && other.start) avoid.push(other.start.answer);
  });
  if (skip) avoid.push(skip);
  const today = daily(data, mode);
  if (today) avoid.push(today.answer);
  const base = practice(data, mode, { avoid });
  if (!base) return null;
  const start = startAt(mode, base);
  const game = { start, state: engine.newGame(start), done: false, exact: true };
  keep(mode.id, 'practice', game);
  return game;
}

// New puzzle: the game on the go is dropped, not recorded. Hints used on
// it stay used (their ledger entries stay).
export function skipPractice(mode) {
  store.update((s) => {
    if (s.playing[mode.id]) delete s.playing[mode.id].practice;
  });
}

// After every guess or power: save the game on the go.
export function progress(mode, game) {
  keep(mode.id, game.state.daily ? 'daily' : 'practice', game);
}

// The game is over: record it and pay it, once.
// Returns { game, points, paid, rewards }: rewards are the ledger entries
// it paid besides its points (streak rewards, a bonus hint, achievements).
export function finish(engine, mode, game) {
  const { start, state } = game;
  const key = historyKey(state);
  const date = state.daily ? start.date : localDate();
  const points = engine.points(state);
  let paid = false;
  let rewards = [];
  store.update((s) => {
    s.history[mode.id] = s.history[mode.id] || {};
    s.playing[mode.id] = s.playing[mode.id] || {};
    if (!s.history[mode.id][key]) {
      const streakBefore = stats(s.history, { today: date }).currentStreak;
      s.history[mode.id][key] = engine.record(state, date);
      rewards = payGame(s, { engine, state, game: gameRef(mode, key), date, points: points.total, streakBefore });
      paid = true;
    }
    if (state.daily) s.playing[mode.id].daily = { start, log: state.log, done: true };
    else delete s.playing[mode.id].practice;
  });
  // There's a game to keep now: ask the browser not to clear the save.
  if (paid) store.keepSafe();
  return { game: { ...game, done: true }, points, paid, rewards };
}

// What a finished daily paid besides its points, from the ledger, so its
// result shows them again after a reload. Practice games aren't shown again.
export function rewardsFor(mode, state) {
  return state.daily ? rewardsOf(store.get().ledger, gameRef(mode, historyKey(state))) : [];
}

// Uses up one of a held power, in the game it's used in.
export function spendPower(powerId) {
  store.update((s) => store.enter(s, 'use', { hints: { [powerId]: -1 } }));
}

// For the play page's card, in a mode without dailies: the game on the go,
// without starting one. { guesses, rows, level }: guesses made so far (0
// when there's none, or it has no moves yet), its rows (an Extra guess adds
// one) and the level it's at, or the one a new game would start at.
export function practiceStatus(engine, mode) {
  const saved = (store.get().playing[mode.id] || {}).practice;
  const state = saved && (saved.log || []).length ? rebuild(engine, saved) : null;
  const going = !!(state && state.status === 'playing' && state.guesses.length);
  return going
    ? { guesses: state.guesses.length, rows: state.rows, level: state.level }
    : { guesses: 0, rows: mode.guesses, level: currentLevel(mode) };
}

// For the start screen: today's daily in a mode, without starting it.
// { puzzle, entry, started, guesses, level } or null. level: the one it
// was played at, the one it's on the go at, or the one it would start at.
export function dailyStatus(data, mode, today = localDate()) {
  const start = daily(data, mode, today);
  if (!start) return null;
  const save = store.get();
  const entry = (save.history[mode.id] || {})[String(start.puzzle)] || null;
  const saved = (save.playing[mode.id] || {}).daily;
  const onTheGo = !entry && saved && saved.start && saved.start.puzzle === start.puzzle && !saved.done;
  const guesses = onTheGo ? (saved.log || []).filter((step) => 'guess' in step).length : 0;
  const level = entry ? entry.level : guesses ? saved.start.level : currentLevel(mode);
  return { puzzle: start.puzzle, entry, started: !!onTheGo, guesses, level: LEVEL[level] ? level : currentLevel(mode) };
}
