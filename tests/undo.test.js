/*
 * Undo (js/store.js, step 9.2): the save from before a Replace, a Merge,
 * Reset achievements or Delete all data is kept, comes back whole, and goes
 * after rules.js undo.days.
 */
import { test, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { RULES } from '../js/config/rules.js';
import { has, LANGUAGES } from '../js/i18n.js';

// A localStorage for this file's process, with room for `room` characters.
const kept = new Map();
let room = Infinity;
const size = () => [...kept.values()].reduce((n, v) => n + v.length, 0);
globalThis.localStorage = {
  getItem: (key) => (kept.has(key) ? kept.get(key) : null),
  setItem: (key, value) => {
    const text = String(value);
    if (size() - (kept.get(key) || '').length + text.length > room) throw new Error('full');
    kept.set(key, text);
  },
  removeItem: (key) => { kept.delete(key); }
};
const session = new Map();
globalThis.sessionStorage = {
  getItem: (key) => (session.has(key) ? session.get(key) : null),
  setItem: (key, value) => { session.set(key, String(value)); },
  removeItem: (key) => { session.delete(key); }
};

const store = await import('../js/store.js');
const read = () => JSON.parse(kept.get(store.SAVE_KEY));
const copyOf = (x) => JSON.parse(JSON.stringify(x));
const win = (answer) => ({ date: '2026-12-20', guesses: ['x'], won: true, powers: [], answer, level: 'normal' });
const DAY = 24 * 60 * 60 * 1000;

// A save with a game, an achievement, a bought look and some points.
function play(answer = '時間') {
  store.update((s) => {
    s.history.main = { ...(s.history.main || {}), [`p-${answer}`]: win(answer) };
    s.achievements['first-win'] = '2026-12-20';
    s.unlocked.theme = ['sakura'];
    s.settings.lang = 'ja';
    store.enter(s, 'game', { pts: 100, game: `main/p-${answer}` });
  });
  return copyOf(store.get());
}

// Another device's save, as text.
function theirs() {
  const save = store.fresh();
  save.history.main = { other: win('学校') };
  save.settings.lang = 'en';
  return JSON.stringify(save);
}

beforeEach(() => {
  kept.clear();
  session.clear();
  room = Infinity;
  store.load();
});

const CHANGES = {
  replace: () => store.importSave(theirs(), 'replace'),
  merge: () => store.importSave(theirs(), 'merge'),
  achievements: () => store.resetAchievements(),
  all: () => store.resetAll()
};

Object.entries(CHANGES).forEach(([why, change]) => {
  test(`${why}: the save from before is kept, and comes back whole`, () => {
    const before = play();
    change();
    assert.notDeepEqual(store.get(), before, 'it did change');
    assert.equal(store.undoable(), true);
    assert.equal(store.undoCopy().why, why);

    // What's written is the save from before, so other tabs take it too.
    assert.deepEqual(copyOf(store.restoreCopy()), before);
    assert.deepEqual(read(), before);
    assert.equal(store.sync(), false);
    assert.equal(store.undoCopy(), null, 'used up');
    assert.equal(store.undoable(), false);
    assert.equal(store.restoreCopy(), null);
  });

  test(`${why}: Settings can name it in every language`, () => {
    LANGUAGES.forEach((l) => assert.ok(has(l.id, `undo.what.${why}`), l.id));
  });
});

test('one copy at a time: the latest', () => {
  play();
  store.resetAchievements();
  const before = play('学生');
  store.resetAll();
  assert.equal(store.undoCopy().why, 'all');
  assert.deepEqual(copyOf(store.restoreCopy()), before);
});

test('a save with no progress isn’t kept, and leaves the copy there is', () => {
  store.resetAll();
  assert.equal(store.undoable(), false);
  assert.equal(store.undoCopy(), null);

  const before = play();
  store.resetAll();
  // Starting fresh, a save received here goes straight in.
  store.importSave(theirs(), 'replace');
  assert.equal(store.undoable(), false, 'nothing of this change to undo');
  assert.equal(store.undoCopy().why, 'all', 'the one before it still can be');
  assert.deepEqual(copyOf(store.restoreCopy()), before);
});

test('the copy goes on the first load after its days', () => {
  mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 23, 12).getTime() });
  try {
    play();
    store.resetAll();
    const { at, until } = store.undoCopy();
    assert.equal(until - at, RULES.undo.days * DAY);

    mock.timers.tick(RULES.undo.days * DAY - 1);
    store.load();
    assert.ok(kept.has(store.UNDO_KEY), 'to the last moment');

    // A page left open past it: not offered any more, though still there.
    mock.timers.tick(1);
    assert.equal(store.undoCopy(), null);
    assert.equal(store.restoreCopy(), null);
    assert.ok(kept.has(store.UNDO_KEY));
    store.load();
    assert.equal(kept.has(store.UNDO_KEY), false);
  } finally { mock.timers.reset(); }
});

test('a copy that can’t be read goes too, and the save is left alone', () => {
  const before = play();
  kept.set(store.UNDO_KEY, '{"at":');
  store.load();
  assert.equal(kept.has(store.UNDO_KEY), false);
  assert.deepEqual(copyOf(store.get()), before);
});

test('Delete for good removes the copy and nothing else', () => {
  play();
  store.resetAll();
  const now = copyOf(store.get());
  store.dropCopy();
  assert.equal(store.undoCopy(), null);
  assert.deepEqual(read(), now);
});

test('a timed game comes back with its row’s seconds', () => {
  play();
  store.setClock('idiom/practice', { seed: 's', row: 2, used: 7, at: 5 });
  store.resetAll();
  assert.equal(store.getClock('idiom/practice'), null);
  store.restoreCopy();
  assert.deepEqual(store.getClock('idiom/practice'), { seed: 's', row: 2, used: 7, at: 5 });
});

test('Delete all data reloads the page: Undo is still offered after it', () => {
  play();
  store.resetAll();
  store.markStartedOver();
  assert.equal(store.takeStartedOver(), true);
  assert.equal(store.undoable(), true);
  assert.equal(store.takeStartedOver(), false, 'said once');

  store.dropCopy();
  store.resetAll();   // nothing to keep this time
  store.markStartedOver();
  assert.equal(store.takeStartedOver(), true);
  assert.equal(store.undoable(), false);
});

test('no room for a copy beside the old save: it’s kept beside the new one', () => {
  const before = play();
  room = size() + 700;
  store.resetAll();
  assert.equal(store.undoable(), true);
  assert.deepEqual(copyOf(store.restoreCopy()), before);
});

test('no room for both: the save is written and the copy makes way', () => {
  play();
  store.resetAchievements();
  room = size() + 10;
  play('学生');
  assert.equal(kept.has(store.UNDO_KEY), false);
  assert.ok(read().history.main['p-学生'], 'the game is saved');
  assert.equal(store.isPersistent(), true);
});
