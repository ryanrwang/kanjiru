/*
 * The guess timer's clock (js/play/clock.js) and where it's kept
 * (js/play/session.js, js/store.js): a row already out of time ends once
 * the caller has its clock, and keeping the time never touches the save,
 * so another tab has nothing to draw again (step 9.0's audit).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

const kept = new Map();
globalThis.localStorage = {
  getItem: (key) => (kept.has(key) ? kept.get(key) : null),
  setItem: (key, value) => { kept.set(key, String(value)); },
  removeItem: (key) => { kept.delete(key); }
};
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 4);
globalThis.cancelAnimationFrame = (id) => clearTimeout(id);

const { startClock } = await import('../js/play/clock.js');
const session = await import('../js/play/session.js');
const store = await import('../js/store.js');
const { MODE } = await import('../js/registry.js');

const mode = MODE.idiom;
const start = { modeId: 'idiom', answer: '日本木林', seed: 'practice:idiom:a' };
const settle = (ms = 0) => new Promise((done) => { setTimeout(done, ms); });

test('a row already out of time ends after its clock is in hand, and once', async () => {
  // As js/play/screen.js does: the row's end stops the clock in hand and
  // starts the next row's.
  let clock = null;
  let outs = 0;
  const next = () => {
    clock.stop();
    clock = startClock({ seconds: 60, onOut: () => { outs += 1; } });
  };
  clock = startClock({ seconds: 5, used: 99, onOut: () => { outs += 1; next(); } });
  assert.equal(outs, 0, 'not before startClock() returns');
  await settle(20);
  assert.equal(outs, 1);
  assert.ok(clock.used() < 1, 'the clock in hand is the next row’s');
  clock.stop();
});

test('a clock stopped at once never ticks', async () => {
  let ticks = 0;
  startClock({ seconds: 5, onTick: () => { ticks += 1; } }).stop();
  await settle(20);
  assert.equal(ticks, 0);
});

test('keeping the clock leaves the save as it was', () => {
  kept.clear();
  store.load();
  store.update((s) => { s.playing.idiom = { practice: { start, log: [] } }; });
  const before = kept.get(store.SAVE_KEY);
  session.keepClock(mode, 'practice', start, { row: 0, used: 4.5, at: 1000 });
  assert.equal(kept.get(store.SAVE_KEY), before);
  assert.equal(store.sync(), false, 'no other tab has a new save to take');
  assert.equal(session.savedClock(mode, 'practice', start, 0).used, 4.5);
});

test('a clock belongs to its game and row', () => {
  kept.clear();
  store.load();
  session.keepClock(mode, 'practice', start, { row: 1, used: 3, at: 1000 });
  assert.equal(session.savedClock(mode, 'practice', start, 0), null, 'another row');
  assert.equal(session.savedClock(mode, 'practice', { ...start, seed: 'practice:idiom:b' }, 1), null, 'another game');
  // A tab still on the row before doesn't write over it.
  session.keepClock(mode, 'practice', start, { row: 0, used: 9, at: 2000 });
  assert.equal(session.savedClock(mode, 'practice', start, 1).used, 3);
  // A new game's does.
  const other = { ...start, seed: 'practice:idiom:b' };
  session.keepClock(mode, 'practice', other, { row: 0, used: 1, at: 3000 });
  assert.equal(session.savedClock(mode, 'practice', other, 0).used, 1);
});

test('a clock store that can’t be read is no clock', () => {
  kept.set(store.CLOCK_KEY, '{oops');
  assert.equal(session.savedClock(mode, 'practice', start, 0), null);
});

test('Delete all data clears the clock and keeps What’s new seen', () => {
  kept.clear();
  store.load();
  store.update((s) => { s.settings.newsSeen = 'winter'; });
  session.keepClock(mode, 'practice', start, { row: 0, used: 1, at: 1 });
  store.resetAll();
  assert.equal(kept.has(store.CLOCK_KEY), false);
  assert.equal(store.get().settings.newsSeen, 'winter');
});
