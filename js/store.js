/*
 * The save: one JSON object in localStorage under "kanjiru".
 * tokens.js also reads settings.theme, scheme and colourBlind from it before
 * first paint, so keep those names.
 *
 * Shape (v3: v2's shape, every save started afresh at the launch)
 *   v             schema version
 *   settings      { theme, tiles, effect, scheme, colourBlind, lang, level, levels, timed, mode, debug,
 *                 hat, outfit, held, face, pose, brocade, scenery,
 *                 installLater, confirmHintBuy, confirmOmikuji, langAsked,
 *                 langTipSeen, hintTipSeen }
 *                 the looks: the skins' (js/config/skins.js) and the
 *                 album's (js/config/album.js, step 10.3: the Daruma's
 *                 hat, outfit, held item, face and pose, the scroll's
 *                 brocade and scenery), each the id of the look worn;
 *                 scheme and lang null = follow the device; levels: each
 *                 mode's level for its new games, { [modeId]: levelId }, set
 *                 by its card's switches (js/config/levels.js, step 10.2);
 *                 level: the one level every mode shared before that, still
 *                 the start for a mode not in levels; timed: { [modeId]:
 *                 false } for a mode with a timer its card's Timed switch
 *                 turned off (on when missing, step 10.4c); mode: the mode card
 *                 open on the play page (null: the first listed); debug:
 *                 the answer on the game's keys and free hints (Settings,
 *                 hidden until About's title there is tapped 8 times);
 *                 installLater: the date the home-screen tip was put off
 *                 (js/install.js), or null; confirmHintBuy: buying a hint
 *                 asks first (false: Don't ask again was ticked); langAsked:
 *                 the first visit's language picker was answered;
 *                 langTipSeen: the tip at the gear after it went;
 *                 hintTipSeen: the first game's welcome bonus card went
 *   ledger        { [id]: { why, at, pts?, hints?, game?, what? } }   every
 *                 change to points and hints held (js/ledger.js); points()
 *                 and held() sum it. v1 kept wallet { points } and
 *                 inventory { [powerId]: count } instead
 *   unlocked      { [slotId]: [skinId, …] }           looks bought or won, the
 *                 album's too; free looks and those an achievement unlocks
 *                 aren't listed
 *   tried         { [slotId]: [skinId, …] }   looks put on at least once, so
 *                 the Points page can mark the rest New (js/shop.js isNew).
 *                 A save from before it (2026-12-18) counts every look it
 *                 owns and wears as tried, so nothing old shows New
 *   achievements  { [achievementId]: 'YYYY-MM-DD' }
 *   history       { [modeId]: { [key]: { date, guesses, won, powers, answer, level } } }
 *                 key: the puzzle number for a daily, "p" + a timestamp for
 *                 practice (js/engine/daily.js historyKey), or
 *                 "<epoch>#<number>" for a daily from an earlier epoch,
 *                 kept as a keep-playing game (settleDailies). guesses: the words
 *                 guessed, or for parts guesses the tile ids per kanji;
 *                 powers: power ids used (js/engine/game.js record)
 *   deleted       { [modeId]: { [key]: ms } }   games deleted from history
 *                 (the play page), and when, so merging a save that still
 *                 has one doesn't bring it back
 *   resets        { achievements }   when achievements were last reset (ms,
 *                 Settings): only games after it count toward them
 *   playing       { [modeId]: { daily, practice } }   games on the go, each
 *                 { start, log, done }: engine.replay(start, log) rebuilds it.
 *                 A finished daily stays (done) until the next one, so its
 *                 result can be shown again (js/play/session.js)
 *
 * History and the ledger are the source of truth: streaks and stats are
 * worked out from history, points and hints from the ledger, which also
 * makes merging two devices simple (MERGE, below).
 *
 * Changing the shape: bump VERSION and add a step to MIGRATIONS that turns
 * the old shape into the new one. Adding a key needs no migration, because
 * missing keys are filled in from fresh() on every load.
 */
import { DEFAULT_LOOK, SKINS } from './config/skins.js';
import { DEFAULT_ALBUM_LOOK } from './config/album.js';
import { ECONOMY } from './config/economy.js';
import { DEFAULT_LEVEL } from './config/levels.js';
import { RULES } from './config/rules.js';
import { POWERS } from './config/powers.js';
import { puzzleNumber, addDays, isDailyKey } from './engine/daily.js';
import * as ledger from './ledger.js';

export const SAVE_KEY = 'kanjiru';
export const VERSION = 3;

// MIGRATIONS[n] turns a version-n save into version n + 1.
const MIGRATIONS = {
  // v1 → v2: the wallet and hints held become one ledger entry.
  1: (save) => {
    save.ledger = { ...ledger.fromV1(save.wallet, save.inventory), ...(isObject(save.ledger) ? save.ledger : {}) };
    delete save.wallet;
    delete save.inventory;
    return save;
  },
  // v2 → v3, the launch (2026-11-10, the user asked): every save from
  // before it starts afresh, so nobody starts with test or debug points,
  // or games played on the parts from before the parts audit. Only the
  // language and light or dark stay; a language picked counts as asked.
  // A v2 save received from another device starts afresh too.
  2: (save) => {
    const was = isObject(save.settings) ? save.settings : {};
    const next = fresh();
    if (typeof was.lang === 'string') { next.settings.lang = was.lang; next.settings.langAsked = true; }
    if (typeof was.scheme === 'string') next.settings.scheme = was.scheme;
    return next;
  }
};

export function fresh() {
  const start = {};
  ledger.add(start, 'start', { pts: ECONOMY.startingPoints });
  return {
    v: VERSION,
    // langAsked: the first visit's language picker has had its answer
    // (app.js); langTipSeen: the tip at the gear after it was closed or
    // the gear tapped. hintTipSeen: the first game's welcome bonus card,
    // pointing at the hints button, has been used or closed (app.js,
    // js/play/screen.js).
    settings: { ...DEFAULT_LOOK, ...DEFAULT_ALBUM_LOOK, scheme: null, colourBlind: false, lang: null, level: DEFAULT_LEVEL, levels: {}, timed: {}, mode: null, debug: false, installLater: null, confirmHintBuy: true, confirmOmikuji: true, langAsked: false, langTipSeen: false, hintTipSeen: false, newsSeen: null },
    ledger: start,
    unlocked: {},
    tried: {},
    achievements: {},
    history: {},
    deleted: {},
    resets: {},
    playing: {}
  };
}

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Every look's default, the skins' and the album's.
const LOOK_DEFAULTS = { ...DEFAULT_LOOK, ...DEFAULT_ALBUM_LOOK };

// Adds keys that are missing; never overwrites what the save has. Only the
// settings are filled inside: the other keys hold the player's own records
// (a new save's starting points must never join an old ledger).
function fillDefaults(target, defaults) {
  Object.keys(defaults).forEach((key) => {
    if (!(key in target)) target[key] = defaults[key];
    else if (key === 'settings' && isObject(target[key])) {
      Object.keys(defaults[key]).forEach((k) => { if (!(k in target[key])) target[key][k] = defaults[key][k]; });
    }
  });
  return target;
}

function migrate(save) {
  let v = Number(save.v) || 1;
  while (v < VERSION) {
    if (MIGRATIONS[v]) save = MIGRATIONS[v](save);
    v += 1;
  }
  save.v = VERSION;
  // Looks tried on came later (2026-12-18), without a version: a save
  // from before counts what it owns (bought, or earned by an achievement)
  // and wears as tried, so nothing old shows New.
  if (!isObject(save.tried)) {
    save.tried = {};
    const owned = isObject(save.unlocked) ? save.unlocked : {};
    Object.entries(owned).forEach(([slot, ids]) => { if (Array.isArray(ids)) save.tried[slot] = [...ids]; });
    const earned = isObject(save.achievements) ? save.achievements : {};
    Object.entries(SKINS).forEach(([slot, items]) => items.forEach((item) => {
      const u = item.unlock || {};
      if (u.type === 'achievement' && earned[u.id]) save.tried[slot] = [...new Set([...(save.tried[slot] || []), item.id])];
    }));
    const worn = isObject(save.settings) ? save.settings : {};
    Object.keys(DEFAULT_LOOK).forEach((slot) => {
      if (typeof worn[slot] === 'string') save.tried[slot] = [...new Set([...(save.tried[slot] || []), worn[slot]])];
    });
  }
  return save;
}

let state = null;
let memoryOnly = false;   // storage blocked (private mode etc.): play on, save nothing
let epoch = null;         // the date of puzzle 1, once the game data says (useEpoch)
let stored = null;        // the save's text as last read from or written to storage (sync)

export function load() {
  dropOldCopy();
  let raw = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch (e) {
    memoryOnly = true;
  }
  stored = raw;
  let save = null;
  if (raw) {
    try { save = JSON.parse(raw); } catch (e) { save = null; }
  }
  if (raw && !isObject(save)) keepBroken(raw);
  if (!isObject(save)) save = fresh();
  state = fillDefaults(migrate(save), fresh());
  settleDailies(state, epoch);
  return state;
}

// A save that can't be read (cut short, or not a save at all) is about to
// be replaced by a new one: its text is kept aside first, under its own
// key, so it isn't lost for good. Only the latest one is kept.
export const BROKEN_KEY = 'kanjiru-unreadable';
function keepBroken(raw) {
  try { localStorage.setItem(BROKEN_KEY, raw); } catch (e) { /* no room: nothing to be done */ }
}

// Another tab wrote the save since this one last read or wrote it (the
// home-screen app counts too: on Android it shares Chrome's storage): take
// theirs, so this tab's next change doesn't write over it with what it
// held. Every change here is written at once (update), so there's nothing
// of this tab's to lose. True when the save changed; app.js then redraws.
export function sync() {
  if (memoryOnly || !state) return false;
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  if (raw === stored) return false;
  load();
  return true;
}

// ── Dailies and the epoch ────────────────────────────────────────────
//
// A daily is saved under its puzzle number, counted from the epoch (the date
// of puzzle 1, data/game/answers.json). When the epoch moves (launch day, or
// any reset later), numbers from the old epoch would mark new puzzles as
// played. A daily's own date says which epoch it was played under (its date
// less its number, plus one), so one that doesn't fit the epoch now becomes
// a keep-playing game: its win, kanji and points still count, but it is no
// longer that number's daily and no longer counts toward the streak.
//
//   history  '7' played 2026-11-07, epoch then 2026-11-01  →  '2026-11-01#7'
//   ledger   its entries' game 'main/7'  →  'main/2026-11-01#7', so the new
//            puzzle 7's result card doesn't list the old game's rewards
//   playing  a daily on the go from another epoch is dropped
//
// Every device does the same with the same game, and doing it again changes
// nothing, so saves merge as before. Returns how many things it changed.

const isDate = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const fitsEpoch = (now, date, n) => isDate(date) && puzzleNumber(now, date) === Number(n);

// The history key for daily n played on `date`, once its epoch has passed.
export function pastKey(date, n) {
  return `${isDate(date) ? addDays(date, 1 - Number(n)) : 'old'}#${n}`;
}

export function settleDailies(save, now) {
  if (!isDate(now) || !isObject(save)) return 0;
  let changed = 0;
  const renamed = {};
  Object.entries(isObject(save.history) ? save.history : {}).forEach(([modeId, games]) => {
    if (!isObject(games)) return;
    Object.keys(games).filter(isDailyKey).forEach((key) => {
      const game = games[key];
      const date = isObject(game) ? game.date : null;
      if (fitsEpoch(now, date, key)) return;
      const to = pastKey(date, key);
      games[to] = isObject(games[to]) && isObject(game) ? betterGame(games[to], game) : game;
      delete games[key];
      renamed[`${modeId}/${key}`] = `${modeId}/${to}`;
      changed += 1;
    });
  });
  if (changed) {
    Object.values(isObject(save.ledger) ? save.ledger : {}).forEach((entry) => {
      if (isObject(entry) && renamed[entry.game]) entry.game = renamed[entry.game];
    });
  }
  Object.values(isObject(save.playing) ? save.playing : {}).forEach((kinds) => {
    const start = isObject(kinds) && isObject(kinds.daily) ? kinds.daily.start : null;
    if (isObject(start) && !fitsEpoch(now, start.date, start.puzzle)) {
      delete kinds.daily;
      changed += 1;
    }
  });
  return changed;
}

// The game data has loaded: its epoch settles this save now, and any save
// received from another device later (readSave). Returns settleDailies()'s count.
export function useEpoch(date) {
  epoch = isDate(date) ? date : null;
  const changed = settleDailies(get(), epoch);
  if (changed) persist();
  return changed;
}

// ── The guess timer's clock ──────────────────────────────────────────
//
// The seconds used on the row being entered in each timed game, under a key
// of its own: it's written every few seconds, and inside the save each
// write would make the other tabs draw again, and they'd write theirs in
// turn (step 9.0's audit). It stays on this device: it isn't in an export.
//
//   { [modeId/kind]: { seed, row, used, at } }   seed: which game it is

export const CLOCK_KEY = `${SAVE_KEY}-clock`;

function readClocks() {
  try {
    const all = JSON.parse(localStorage.getItem(CLOCK_KEY));
    return isObject(all) ? all : {};
  } catch (e) {
    return {};
  }
}

export const getClock = (name) => readClocks()[name] || null;

export function setClock(name, clock) {
  try { localStorage.setItem(CLOCK_KEY, JSON.stringify({ ...readClocks(), [name]: clock })); } catch (e) { /* no storage: the row's time restarts on a reload */ }
}

export function get() {
  return state || load();
}

// Change the save and write it: store.update((s) => { s.settings.lang = 'ja'; })
export function update(change) {
  const s = get();
  change(s);
  persist();
  return s;
}

// Deletes a game from history (the play page's Your games). Its stats go
// with it; what it paid stays in the ledger, and achievements stay earned.
// Remembered in `deleted`, so a merge doesn't bring it back.
export function deleteGame(modeId, key) {
  update((s) => {
    if (isObject(s.history[modeId])) delete s.history[modeId][key];
    s.deleted[modeId] = isObject(s.deleted[modeId]) ? s.deleted[modeId] : {};
    s.deleted[modeId][key] = Date.now();
  });
}

// Points and hints held, summed from the ledger (js/ledger.js).
export function points(save = get()) {
  return ledger.balance(save.ledger).points;
}

// Hints of a retired power count as the one it became (powers.js becomes).
const BECOMES = ledger.becomesOf(POWERS);

export function held(save = get()) {
  return ledger.balance(save.ledger, BECOMES).hints;
}

// Adds a ledger entry to a save, inside update():
//   store.update((s) => store.enter(s, 'buy', { pts: -60, hints: { sweep: 1 } }))
export function enter(save, why, fields) {
  return ledger.add(save.ledger, why, fields);
}

function persist() {
  if (memoryOnly) return;
  const text = JSON.stringify(state);
  const write = () => { localStorage.setItem(SAVE_KEY, text); stored = text; };
  try {
    write();
  } catch (e) {
    // No room: the copy kept for Undo gives up its place to the save.
    dropCopy();
    try { write(); } catch (again) { memoryOnly = true; }
  }
}

export function isPersistent() {
  return !memoryOnly;
}

// Asks the browser not to clear the save when space runs low. Browsers may
// say no; nothing depends on the answer. Firefox asks the player, so this
// waits until there's a game to keep (js/play/session.js finish()) instead
// of asking a first-time visitor on arrival, asks once a visit, and not at
// all once it's granted.
let askedToKeep = false;
export async function keepSafe() {
  if (askedToKeep || memoryOnly) return;
  askedToKeep = true;
  try {
    const storage = typeof navigator !== 'undefined' ? navigator.storage : null;
    if (!storage || !storage.persist) return;
    if (storage.persisted && await storage.persisted()) return;
    await storage.persist();
  } catch (e) { /* not supported, or refused */ }
}

// ── Undo ─────────────────────────────────────────────────────────────
//
// Before anything replaces the save (Replace, Merge, Reset achievements,
// Delete all data) the whole of it is kept under a key of its own, for
// rules.js undo.days (step 9.2). One copy at a time, the latest. A save
// with no progress isn't worth one, so it never pushes out a copy that is.
// It stays on this device: it isn't in an export.
//
//   { at, why, save, clock }   why: 'replace', 'merge', 'achievements' or
//                              'all'; clock: the guess timer's (CLOCK_KEY)

export const UNDO_KEY = `${SAVE_KEY}-undo`;
const DAY = 24 * 60 * 60 * 1000;
let canUndo = false;   // the last replacing change kept its copy

function readCopy(now = Date.now()) {
  try {
    const copy = JSON.parse(localStorage.getItem(UNDO_KEY));
    if (!isObject(copy) || !isObject(copy.save) || !Number.isFinite(copy.at)) return null;
    return now < copy.at + RULES.undo.days * DAY ? copy : null;
  } catch (e) {
    return null;
  }
}

// Removes the copy at once (Delete for good, and once it's restored).
export function dropCopy() {
  try { localStorage.removeItem(UNDO_KEY); } catch (e) { /* no storage: none kept */ }
}

// A copy past its days, or one that can't be read, goes as the save loads.
function dropOldCopy() {
  try {
    if (localStorage.getItem(UNDO_KEY) !== null && !readCopy()) dropCopy();
  } catch (e) { /* no storage: none kept */ }
}

// The copy waiting, for Settings: { at, why, until }, or null.
export function undoCopy(now = Date.now()) {
  const copy = readCopy(now);
  return copy ? { at: copy.at, why: copy.why, until: copy.at + RULES.undo.days * DAY } : null;
}

// Whether the last change that replaced the save can be undone.
export const undoable = () => canUndo;

// Runs a change that replaces the save, keeping a copy from before it. With
// no room beside the old save, it tries again beside the new one.
function withCopy(why, change) {
  const copy = !memoryOnly && hasProgress()
    ? JSON.stringify({ at: Date.now(), why, save: get(), clock: readClocks() }) : null;
  const keep = () => {
    try { localStorage.setItem(UNDO_KEY, copy); return true; } catch (e) { return false; }
  };
  if (copy) keep();
  const out = change();
  // Asked of the storage itself: writing the save may have pushed it out.
  const kept = () => { try { return localStorage.getItem(UNDO_KEY) === copy; } catch (e) { return false; } };
  canUndo = !!copy && (kept() || keep());
  return out;
}

// Puts the copy back in the save's place, and uses it up. Returns the save,
// or null when there's no copy to put back (expired, or another tab did).
export function restoreCopy() {
  const copy = readCopy();
  if (!copy) return null;
  let save = null;
  try { save = readSave(JSON.stringify(copy.save)); } catch (e) { return null; }
  state = save;
  persist();
  try { localStorage.setItem(CLOCK_KEY, JSON.stringify(isObject(copy.clock) ? copy.clock : {})); } catch (e) { /* the row's time restarts */ }
  dropCopy();
  canUndo = false;
  return state;
}

// ── Starting over (Settings) ─────────────────────────────────────────

// Achievements earned before a reset: dropped. Their dates are days, so one
// earned on the reset's own day stays.
function dropReset(save) {
  const at = isObject(save.resets) ? Number(save.resets.achievements) || 0 : 0;
  if (!at || !isObject(save.achievements)) return save;
  const day = localDay(at);
  Object.keys(save.achievements).forEach((id) => {
    if (String(save.achievements[id]) < day) delete save.achievements[id];
  });
  return save;
}

const pad2 = (n) => String(n).padStart(2, '0');
function localDay(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

// Achievements start again: every one is unearned, and only games played
// from now count toward them. Games, points, hints and looks bought stay;
// a reward already paid isn't paid again (js/play/rewards.js). Looks an
// achievement unlocked lock again, so any in use go back to the default.
// lockedNow(save) → the slots whose look is now locked.
export function resetAchievements(lockedNow = () => [], now = Date.now()) {
  return withCopy('achievements', () => update((s) => {
    s.resets = { ...(isObject(s.resets) ? s.resets : {}), achievements: now };
    s.achievements = {};
    lockedNow(s).forEach((slot) => { s.settings[slot] = LOOK_DEFAULTS[slot]; });
  }));
}

// Debug mode's Clear looks and hints (the user asked, 2026-12-18, to test
// buying and the omikuji again): every look bought or won is gone, so is
// every hint held (one 'debug' ledger entry takes them all back), and New
// starts again. Games, points and achievements stay, and so do looks an
// achievement unlocks. lockedNow(save) → the slots whose look is now
// locked, which go back to the default.
export function clearLooksAndHints(lockedNow = () => []) {
  return update((s) => {
    const back = {};
    Object.entries(held(s)).forEach(([id, n]) => { if (n > 0) back[id] = -n; });
    if (Object.keys(back).length) enter(s, 'debug', { hints: back });
    s.unlocked = {};
    s.tried = {};
    lockedNow(s).forEach((slot) => { s.settings[slot] = LOOK_DEFAULTS[slot]; });
  });
}

// Everything goes: games, points, hints, looks, achievements. The language
// (its first-visit answer, and its tip at the gear), light or dark and
// colour-blind mode stay, since they belong to the device; so does What's
// new, once seen. The welcome bonus comes again, and its tip with it.
export function resetAll() {
  return withCopy('all', () => {
    const before = get().settings;
    state = fresh();
    state.settings.lang = before.lang;
    state.settings.langAsked = !!before.langAsked;
    state.settings.langTipSeen = !!before.langTipSeen;
    state.settings.newsSeen = before.newsSeen || null;
    state.settings.scheme = before.scheme;
    state.settings.colourBlind = !!before.colourBlind;
    persist();
    try { localStorage.removeItem(CLOCK_KEY); } catch (e) { /* no storage: none kept */ }
    return state;
  });
}

// Delete all data then reloads the page on home (js/settings.js); this
// marks it for that one load, so app.js says it's done (2026-11-11, the
// user asked). In sessionStorage: it's for this tab only, and never synced.
const STARTED_OVER_KEY = 'kanjiru-started-over';
export function markStartedOver() {
  try { sessionStorage.setItem(STARTED_OVER_KEY, canUndo ? 'undo' : 'done'); } catch (e) { /* no storage: no message */ }
}
// Whether this load follows Delete all data; true once only. undoable()
// then answers for that change, as it did before the reload.
export function takeStartedOver() {
  try {
    const was = sessionStorage.getItem(STARTED_OVER_KEY);
    sessionStorage.removeItem(STARTED_OVER_KEY);
    if (was) canUndo = was === 'undo' && !!undoCopy();
    return !!was;
  } catch (e) {
    return false;
  }
}

// ── Moving devices ───────────────────────────────────────────────────
//
// A received save either replaces this device's save or merges with it.
// A device with no progress just takes the received save as it is; one with
// progress asks the player first (js/settings.js).

// The whole save as text, for the transfer code or the copy/paste backup.
export function exportSave() {
  return JSON.stringify(get());
}

// Problems are thrown as errors with a code, which the panel turns into
// text: transfer.errors.<code> in js/i18n/*.js.
function saveError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

// Text → a checked, migrated save, without touching this device's save.
export function readSave(text) {
  let save = null;
  try { save = JSON.parse(String(text).trim()); } catch (e) { throw saveError('not-a-save'); }
  if (!isObject(save) || !Number.isInteger(save.v) || save.v < 1) throw saveError('not-a-save');
  if (save.v > VERSION) throw saveError('newer-version');
  save = fillDefaults(migrate(save), fresh());
  const base = fresh();
  const broken = Object.keys(base).some((key) => isObject(base[key]) && !isObject(save[key]));
  if (broken) throw saveError('not-a-save');
  // A device not opened since the epoch moved: settle its dailies first, so
  // they can't land on this epoch's puzzle numbers in a merge.
  settleDailies(save, epoch);
  return save;
}

// True once anything but the looks and language differs from a new save:
// games played, points earned or spent, hints, unlocks, achievements.
export function hasProgress(save = get()) {
  const base = fresh();
  return Object.keys(save).some((key) => {
    if (key === 'v' || key === 'settings') return false;
    if (key === 'ledger') return ledger.hasProgress(save.ledger);
    return JSON.stringify(save[key]) !== JSON.stringify(base[key]);
  });
}

// how: 'replace' (this device's save makes way) or 'merge'. Either can be
// undone (withCopy()).
export function importSave(text, how = 'replace') {
  const theirs = readSave(text);
  return withCopy(how, () => {
    state = how === 'merge' ? mergeSaves(get(), theirs) : theirs;
    persist();
    return state;
  });
}

// ── Merging ──────────────────────────────────────────────────────────
//
// One rule per top-level key of the save. Every rule is safe to repeat:
// merging the same save twice, or sending saves back and forth, never
// creates points, hints or games. A new key in fresh() needs a rule here;
// validate() in js/registry.js warns when one is missing.

const count = (x) => {
  if (Array.isArray(x)) return x.length;
  if (isObject(x)) return Object.values(x).reduce((n, v) => n + (Number(v) || 0), 0);
  return Number(x) || 0;
};

// The same puzzle played on both devices: keep the better result.
function betterGame(a, b) {
  if (!!a.won !== !!b.won) return a.won ? a : b;
  if (count(a.guesses) !== count(b.guesses)) return count(a.guesses) < count(b.guesses) ? a : b;
  return count(a.powers) <= count(b.powers) ? a : b;
}

// Applies pick(mine, theirs) to every key found in either object.
function eachKey(pick) {
  return (mine = {}, theirs = {}) => {
    const out = {};
    new Set([...Object.keys(mine), ...Object.keys(theirs)]).forEach((key) => {
      if (!(key in theirs)) out[key] = mine[key];
      else if (!(key in mine)) out[key] = theirs[key];
      else out[key] = pick(mine[key], theirs[key]);
    });
    return out;
  };
}

const list = (x) => (Array.isArray(x) ? x : []);

export const MERGE = {
  // Looks and language belong to the device in your hand.
  settings: (mine) => mine,
  // Every entry from both, once each, so points and hints add up
  // (js/ledger.js mergeLedgers).
  ledger: ledger.mergeLedgers,
  // Skins bought on either device, in the order they were bought here.
  unlocked: eachKey((a, b) => [...new Set([...list(a), ...list(b)])]),
  // Looks tried on either device.
  tried: eachKey((a, b) => [...new Set([...list(a), ...list(b)])]),
  // Achievements from both, with the earlier date.
  achievements: eachKey((a, b) => (String(b) < String(a) ? b : a)),
  // Games from both; streaks and stats are worked out again from these.
  history: eachKey((mineMode, theirMode) => eachKey(betterGame)(mineMode, theirMode)),
  // Games deleted on either device stay deleted (dropDeleted, below).
  deleted: eachKey((mineMode, theirMode) => eachKey((a, b) => Math.max(Number(a) || 0, Number(b) || 0))(mineMode, theirMode)),
  // The later reset wins, and achievements from before it go (mergeSaves).
  resets: eachKey((a, b) => Math.max(Number(a) || 0, Number(b) || 0)),
  // Games on the go belong to the device in your hand. A daily the other
  // device finished is in history, which wins over one on the go here.
  playing: (mine) => mine
};

export function mergeSaves(mine, theirs) {
  const merged = JSON.parse(JSON.stringify(mine));
  Object.entries(MERGE).forEach(([key, rule]) => {
    merged[key] = JSON.parse(JSON.stringify(rule(mine[key], theirs[key])));
  });
  merged.v = VERSION;
  return dropDeleted(dropReset(fillDefaults(merged, fresh())));
}

// Games deleted on either device leave the merged history.
function dropDeleted(save) {
  Object.entries(isObject(save.deleted) ? save.deleted : {}).forEach(([modeId, keys]) => {
    if (!isObject(keys) || !isObject(save.history[modeId])) return;
    Object.keys(keys).forEach((key) => { delete save.history[modeId][key]; });
  });
  return save;
}

// Keys of the save that MERGE has no rule for (validate() reports them).
export function missingMergeRules() {
  return Object.keys(fresh()).filter((key) => key !== 'v' && !(key in MERGE));
}
