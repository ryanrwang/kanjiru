// The guess timer (step 10.4c): a row's seconds, guesses keeping their
// time, a row running out, ×untimed with Timed off, and the timed stats.
// Fixture kanji only, made-up "idioms".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../js/engine/game.js';
import { rowSeconds, usedSeconds } from '../js/engine/timer.js';
import { stats } from '../js/engine/stats.js';
import { MODE, RULES } from '../js/registry.js';
import { fixtureData, testConfig } from './helpers.js';

const IDIOMS = ['日本木林', '木々人口', '時間言語', '森林水中'];
const TIMER = { first: 20, step: 2, least: 10, pool: null, timeout: 'drop', untimed: 0.75 };
const BLANK = RULES.timer.blank;
const configWith = (timer) => {
  const config = testConfig();
  config.modes = config.modes.map((m) => (m.id === 'idiom' ? { ...m, timer } : m));
  return config;
};
const setup = (timer = TIMER) => createEngine(fixtureData({ answers: { idiom: IDIOMS } }), configWith(timer));
const start = (answer, timed) => ({ modeId: 'idiom', answer, seed: 'timer-test', daily: false, puzzle: null, level: 'kanji', timed });

test('Idioms has a timer: 20 seconds, 2 fewer a row, 10 at least, timed out rows dropped, ×0.75 off', () => {
  assert.deepEqual(MODE.idiom.timer, TIMER);
});

test('a row’s seconds: fewer each row down to the least; a pool is what’s left', () => {
  assert.deepEqual([0, 1, 2, 5, 6, 9].map((row) => rowSeconds(TIMER, row)), [20, 18, 16, 10, 10, 10]);
  assert.equal(rowSeconds(null, 0), null);
  const pool = { ...TIMER, pool: 90 };
  assert.equal(rowSeconds(pool, 3, 70), 20);
  assert.equal(rowSeconds(pool, 3, 95), 0);
  assert.equal(usedSeconds([{ time: 4.5 }, {}, { time: 2 }]), 6.5);
});

test('a timed game keeps each guess’s seconds, in its log and history entry', () => {
  const engine = setup();
  let game = engine.newGame(start('日本木林', true));
  assert.equal(game.timed, true);
  assert.equal(engine.rowTime(game), 20);
  game = engine.guess(game, '林木本日', 7.2).state;
  assert.equal(engine.rowTime(game), 18);
  game = engine.guess(game, '日本木林', 3).state;
  assert.equal(game.status, 'won');
  assert.deepEqual(game.guesses.map((g) => g.time), [7.2, 3]);
  const again = engine.replay(start('日本木林', true), game.log);
  assert.deepEqual(again.guesses.map((g) => g.time), [7.2, 3]);
  const entry = engine.record(game, '2026-12-19');
  assert.equal(entry.timed, true);
  assert.deepEqual(entry.times, [7.2, 3]);
  assert.deepEqual(entry.timedOut, []);
});

test('an untimed game keeps no time; a game from before the timer pays in full', () => {
  const engine = setup();
  const off = engine.guess(engine.newGame(start('日本木林', false)), '日本木林', 5).state;
  assert.equal(off.guesses[0].time, undefined);
  assert.equal(engine.rowTime(off), null);
  assert.equal(engine.record(off, '2026-12-19').untimed, true);
  const before = engine.guess(engine.newGame(start('日本木林', undefined)), '日本木林').state;
  const on = engine.guess(engine.newGame(start('日本木林', true)), '日本木林', 5).state;
  assert.equal(engine.points(before).total, engine.points(on).total);
  // Timed off: ×0.75 on the whole game.
  assert.equal(engine.points(off).multiplier, engine.points(on).multiplier * TIMER.untimed);
});

test('time runs out: an unfinished row is used up, nothing scored, and replays', () => {
  const engine = setup();
  let game = engine.newGame(start('日本木林', true));
  assert.equal(engine.timeOut(engine.newGame(start('日本木林', false)), [null, null, null, null]).error, 'untimed');
  const r = engine.timeOut(game, ['日', null, '木', null]);
  assert.equal(r.error, undefined);
  game = r.state;
  assert.equal(game.status, 'playing');
  assert.deepEqual(game.guesses[0], { word: `日${BLANK}木${BLANK}`, slots: [], time: 20, timedOut: true });
  assert.equal(game.partPoints, 0);
  assert.equal(engine.rowTime(game), 18);
  game = engine.guess(game, '日本木林', 4).state;
  assert.equal(game.status, 'won');
  assert.deepEqual(engine.replay(start('日本木林', true), game.log).guesses.map((g) => !!g.timedOut), [true, false]);
  assert.deepEqual(engine.record(game, '2026-12-19').timedOut, [0]);
});

test('time runs out on a full row: it’s guessed as it is', () => {
  const engine = setup();
  const r = engine.timeOut(engine.newGame(start('日本木林', true)), ['林', '木', '本', '日']);
  assert.equal(r.state.guesses[0].word, '林木本日');
  assert.equal(r.state.guesses[0].time, 20);
  assert.ok(!r.state.guesses[0].timedOut);
  assert.ok(r.state.partPoints > 0);
});

test('timeout reveal: the kanji filled in are scored, an empty cell a miss', () => {
  const engine = setup({ ...TIMER, timeout: 'reveal' });
  const { state } = engine.timeOut(engine.newGame(start('日本木林', true)), ['本', null, '木', null]);
  const g = state.guesses[0];
  assert.equal(g.timedOut, true);
  assert.deepEqual(g.slots.map((slot) => slot.tiles[0].mark), ['near', 'miss', 'hit', 'miss']);
});

test('running out on the last row loses the game', () => {
  const engine = setup();
  let game = engine.newGame(start('日本木林', true));
  for (let i = 0; i < game.rows; i += 1) game = engine.timeOut(game, [null, null, null, null]).state;
  assert.equal(game.status, 'lost');
  assert.equal(engine.timeOut(game, [null, null, null, null]).error, 'over');
});

test('the timed stats: wins, photo finishes, quick studies, a run without running out', () => {
  const win = (times, extra = {}) => ({ date: '2026-12-19', won: true, guesses: times.map(() => '日本木林'), level: 'kanji', timed: true, times, timedOut: [], ...extra });
  const history = {
    idiom: {
      [`p${(1).toString(36)}`]: win([8, 18.5]),           // 18 s on row 2, 18.5 used: none left
      [`p${(2).toString(36)}`]: win([3, 4.5]),            // every guess under 5 s
      [`p${(3).toString(36)}`]: win([20, 6], { timedOut: [0] }),
      [`p${(4).toString(36)}`]: win([6], { timed: undefined, times: undefined, timedOut: undefined })
    }
  };
  const s = stats(history);
  assert.equal(s.timedWins, 3);
  assert.equal(s.photoFinishes, 1);
  assert.equal(s.quickStudies, 1);
  assert.equal(s.timedRun, 2);
});
