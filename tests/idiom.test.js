// Kanjiru Idioms (step 10.4): whole-kanji guesses, the part mark, 々 and
// Hard (Wordle's hard mode). Fixture kanji only, made-up "idioms".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../js/engine/game.js';
import { scoreKanji, nearKanjiWays } from '../js/engine/score.js';
import { buildKeys } from '../js/engine/palette.js';
import { seeded } from '../js/engine/random.js';
import { settingsLevel, LEVEL } from '../js/registry.js';
import { fixtureData, testConfig, slots } from './helpers.js';
import { KANJI } from './fixture-kanji.js';

const REPEAT = '々';
const ignore = testConfig().rules.partMark.ignore;
// 々 has no parts; the engine adds it, here the scorer gets it by hand.
const cells = (word) => [...word].map((kanji) => (kanji === REPEAT ? { kanji, parts: [] } : slots(kanji)[0]));
const marksOf = (scored) => scored.map((slot) => slot.tiles[0].mark);
const partsOf = (scored) => scored.map((slot) => slot.tiles[0].part);

const IDIOMS = ['日本木林', '木々人口', '時間言語', '森林水中'];
const setup = (config = testConfig()) => createEngine(fixtureData({ answers: { idiom: IDIOMS }, words: { 日本木林: { reading: 'にほんきりん', meanings: ['made up'] } } }), config);
const start = (answer, level = 'kanji', seed = 'idiom-test') => ({ modeId: 'idiom', answer, seed, daily: false, puzzle: null, level });
function play(engine, state, ...steps) {
  return steps.reduce((s, step) => {
    const r = step.startsWith('!') ? engine.usePower(s, step.slice(1)) : engine.guess(s, step);
    assert.equal(r.error, undefined, `${step}: ${r.error}`);
    return r.state;
  }, state);
}

test('a kanji is green in its cell, yellow elsewhere, grey when absent', () => {
  const scored = scoreKanji(cells('本日人林'), cells('日本木林'), ignore);
  assert.deepEqual(marksOf(scored), ['near', 'near', 'miss', 'hit']);
  assert.deepEqual(scored.map((s) => s.solved), [false, false, false, true]);
  assert.deepEqual(scored[0].tiles[0].of, { slot: 1, part: 0 });
});

test('a kanji repeated in a guess is yellow only as often as the answer has it', () => {
  assert.deepEqual(marksOf(scoreKanji(cells('木木木人'), cells('日本木林'), ignore)), ['miss', 'miss', 'hit', 'miss']);
  assert.deepEqual(marksOf(scoreKanji(cells('木口木口'), cells('口人木口'), ignore)), ['miss', 'near', 'hit', 'hit']);
});

test('the part mark: a grey or yellow kanji sharing a part with the answer kanji in its cell', () => {
  // 休 and 体 share 人 and 木; 森 and 林 share 木; 口 and 日 share nothing.
  const scored = scoreKanji(cells('休森口日'), cells('体林日門'), ignore);
  assert.deepEqual(marksOf(scored), ['miss', 'miss', 'miss', 'near']);
  assert.deepEqual(partsOf(scored), [true, true, false, false]);
  // 時 is yellow and shares 日 with 明 in its cell: both show.
  const near = scoreKanji(cells('時明一一'), cells('明時日月'), ignore);
  assert.deepEqual(marksOf(near), ['near', 'near', 'miss', 'miss']);
  assert.deepEqual(partsOf(near), [true, true, false, false]);
  // Never on a green.
  assert.equal(scoreKanji(cells('林'), cells('林'), ignore)[0].tiles[0].part, false);
});

test('single strokes don’t make the part mark (rules.js partMark.ignore)', () => {
  // 本 and 未 share 木 and 一; 一 and 本 share only 一.
  assert.deepEqual(partsOf(scoreKanji(cells('一未'), cells('本本'), ignore)), [false, true]);
  assert.deepEqual(partsOf(scoreKanji(cells('一'), cells('本'), [])), [true], 'counts without the ignore list');
});

test('々 fills its own cell and matches only 々', () => {
  const answer = cells('木々人口');
  assert.deepEqual(marksOf(scoreKanji(cells('々木人口'), answer, ignore)), ['near', 'near', 'hit', 'hit']);
  // 木 in 々's cell is yellow (木 is in cell 1), never green, and 々 shares no part.
  const scored = scoreKanji(cells('林木口人'), answer, ignore);
  assert.deepEqual(marksOf(scored), ['miss', 'near', 'near', 'near']);
  assert.deepEqual(partsOf(scored), [true, false, false, false]);
  assert.ok(scoreKanji(cells('木々人口'), answer, ignore).every((slot) => slot.solved));
});

test('Arrows: a yellow kanji points to its cell', () => {
  const scored = scoreKanji(cells('本日人林'), cells('日本木林'), ignore);
  assert.deepEqual(nearKanjiWays(scored), [['right'], ['left'], [null], [null]]);
});

test('the keys: the answer’s kanji, 々 last, decoys up to the size, the same for a seed', () => {
  const data = fixtureData();
  const rules = testConfig().rules;
  const keys = buildKeys({ data, answerKanji: [...'木々人口'], size: 12, rules, rng: seeded('k'), pool: IDIOMS });
  assert.equal(keys.length, 12);
  assert.equal(keys[keys.length - 1], REPEAT);
  ['木', '人', '口'].forEach((ch) => assert.ok(keys.includes(ch), ch));
  assert.equal(new Set(keys).size, keys.length, 'no key twice');
  assert.deepEqual(buildKeys({ data, answerKanji: [...'木々人口'], size: 12, rules, rng: seeded('k'), pool: IDIOMS }), keys);
  // In stroke order before 々.
  const strokes = keys.slice(0, -1).map((ch) => KANJI[ch].strokes);
  assert.deepEqual(strokes, strokes.slice().sort((a, b) => a - b));
  // Most decoys share a part with an answer kanji (rules.js kanjiKeys.shared).
  const answerParts = new Set(['木', '人', '口'].flatMap((ch) => KANJI[ch].parts.map((p) => p.el)));
  const decoys = keys.slice(0, -1).filter((ch) => !'木人口'.includes(ch));
  const sharing = decoys.filter((ch) => KANJI[ch].parts.some((p) => answerParts.has(p.el) && !rules.partMark.ignore.includes(p.el)));
  assert.ok(sharing.length >= Math.round(decoys.length * rules.kanjiKeys.shared), `${sharing.length} of ${decoys.length}`);
});

test('harder keys: other numerals when the answer has one', () => {
  const data = fixtureData();
  const rules = testConfig().rules;
  const keys = buildKeys({ data, answerKanji: [...'一人口木'], size: 12, rules, rng: seeded('n'), pool: IDIOMS });
  // The fixture's numerals are 一 五 十: both others come in.
  assert.ok(keys.includes('五') && keys.includes('十'), keys.join(''));
  const none = { ...rules, kanjiKeys: { ...rules.kanjiKeys, numerals: { ...rules.kanjiKeys.numerals, extra: 0 } } };
  const without = buildKeys({ data, answerKanji: [...'林人口木'], size: 8, rules: none, rng: seeded('n'), pool: [] });
  assert.ok(!without.includes('五') || !without.includes('十'), 'no numerals pulled in without one in the answer');
});

test('harder keys: a lookalike for each answer kanji', () => {
  const data = fixtureData();
  const rules = testConfig().rules;
  // From the hand groups: 未 and 末, 右 and 石.
  const hand = buildKeys({ data, answerKanji: [...'未右口人'], size: 10, rules, rng: seeded('l'), pool: [] });
  assert.ok(hand.includes('末') && hand.includes('石'), hand.join(''));
  // Worked out: 休 (人 left, 木 right) and 体 (人 left, 本 right) differ by one part.
  const auto = buildKeys({ data, answerKanji: [...'休口日月'], size: 10, rules, rng: seeded('l'), pool: [] });
  assert.ok(auto.includes('体'), auto.join(''));
});

test('harder keys: a rival idiom sharing a kanji comes in whole', () => {
  const data = fixtureData();
  const rules = testConfig().rules;
  const pool = ['木々人口', '人生大学', '海水中国'];
  const keys = buildKeys({ data, answerKanji: [...'木々人口'], size: 16, rules, rng: seeded('r'), pool });
  // 人生大学 shares 人 with the answer: all of it is on the keys.
  [...'人生大学'].forEach((ch) => assert.ok(keys.includes(ch), `${ch} in ${keys.join('')}`));
});

test('Idioms’ levels guess whole kanji; its card’s switches pick them', () => {
  assert.equal(settingsLevel(false, false, 'kanji'), 'kanji');
  assert.equal(settingsLevel(true, false, 'kanji'), 'kanji-hard');
  assert.equal(settingsLevel(true, true, 'kanji'), 'kanji-hard', 'Guided isn’t a kanji switch');
  assert.equal(settingsLevel(true, false), 'hard', 'parts by default');
  assert.ok(LEVEL.kanji.kanjiKeys && LEVEL['kanji-hard'].useHints);
});

test('an idiom game: guesses are words, any keys, won by the answer', () => {
  const engine = setup();
  let game = engine.newGame(start('日本木林'));
  assert.equal(game.rows, 6);
  assert.ok(game.palette.includes(REPEAT));
  ['日', '本', '木', '林'].forEach((ch) => assert.ok(game.palette.includes(ch)));
  assert.equal(engine.guess(game, '日本木').error, 'length');
  assert.equal(engine.guess(game, '日本木ア').error, 'not-kanji');
  game = play(engine, game, '林木本日');
  assert.equal(engine.guess(game, '林木本日').error, 'repeat');
  game = play(engine, game, '日本木林');
  assert.equal(game.status, 'won');
  // Each cell pays what a part pays (economy.perPart): 4 yellows, then 4 greens.
  const { perPart } = testConfig().economy;
  assert.equal(game.partPoints, 4 * perPart.near + 4 * (perPart.hit - perPart.near));
  // It replays, and its history entry holds the words.
  assert.deepEqual(engine.replay(start('日本木林'), game.log).guesses.map((g) => g.word), ['林木本日', '日本木林']);
  assert.deepEqual(engine.record(game, '2026-12-19').guesses, ['林木本日', '日本木林']);
});

test('an idiom with 々 plays, and Stroke count counts 々 (rules.js kanjiKeys.repeat)', () => {
  const engine = setup();
  let game = play(engine, engine.newGame(start('木々人口')), '!strokes');
  assert.deepEqual(engine.clues(game).strokes, [4, testConfig().rules.kanjiKeys.repeat.strokes, 2, 3]);
  game = play(engine, game, '木々人口');
  assert.equal(game.status, 'won');
});

test('Hard: greens stay, kanji found are used again, a revealed kanji stays', () => {
  const engine = setup();
  let game = play(engine, engine.newGame(start('日本木林', 'kanji-hard')), '本人木口');
  // 木 green in cell 3, 本 yellow.
  assert.equal(engine.guess(game, '本人口木').error, 'keep-hit');
  assert.deepEqual(engine.guess(game, '本人口木').detail, { part: '木', cell: 3 });
  assert.equal(engine.guess(game, '日人木口').error, 'use-near');
  assert.deepEqual(engine.guess(game, '日人木口').detail, { part: '本', cell: null });
  game = play(engine, game, '本日木口');
  game = play(engine, game, '!reveal-kanji');
  const [shown] = engine.shownCells(game);
  const guess = [...'日本木林'].map((ch, i) => (i === shown.cell ? '人' : ch)).join('');
  assert.equal(engine.guess(game, guess).error, 'keep-shown');
  // Normal has no such rule.
  const normal = play(engine, engine.newGame(start('日本木林')), '本人木口');
  assert.equal(engine.guess(normal, '口人口人').error, undefined);
});

test('hints on whole kanji', () => {
  const engine = setup();
  const fresh = () => engine.newGame(start('日本木林'));
  // Sweep greys out kanjiCount decoy keys, never an answer kanji or 々 in the answer.
  let game = play(engine, fresh(), '!sweep');
  const swept = engine.clues(game).eliminated;
  const sweep = testConfig().powers.find((p) => p.id === 'sweep');
  assert.equal(swept.length, Math.min(sweep.params.kanjiCount, game.palette.length - 4));
  swept.forEach((ch) => assert.ok(!'日本木林'.includes(ch), ch));
  // Reveal a part shows a part of a hidden kanji, and doesn't find its cell.
  game = play(engine, fresh(), '!reveal-part');
  const [part] = engine.clues(game).parts;
  assert.ok(KANJI['日本木林'[part.slot]].parts.some((p) => p.el === part.el));
  assert.deepEqual(game.found, {});
  assert.deepEqual(engine.shownCells(game), [], 'a part doesn’t fill a cell');
  // Reveal a kanji fills a cell, never the last one.
  game = play(engine, fresh(), '!reveal-kanji', '!reveal-kanji', '!reveal-kanji');
  assert.equal(engine.canUse(game, 'reveal-kanji'), 'useless');
  assert.equal(engine.shownCells(game).length, 3);
  // Arrows, Layout, Meaning and Extra guess work too.
  game = play(engine, fresh(), '本日人林', '!arrows', '!layout', '!meaning', '!extra-guess');
  assert.deepEqual(engine.arrows(game, 0), [['right'], ['left'], [null], [null]]);
  assert.equal(engine.clues(game).layout.length, 4);
  assert.deepEqual(engine.clues(game).meaning, ['made up']);
  assert.equal(game.rows, 7);
});

test('a win in 3 guesses or fewer can drop a bonus hint, as in Classic', () => {
  const engine = setup();
  assert.equal(engine.quickSolve('idiom'), engine.quickSolve('main'));
});

test('kanji collected don’t count 々', async () => {
  const { stats } = await import('../js/engine/stats.js');
  const history = { idiom: { p1: { date: '2026-12-19', guesses: ['木々人口'], won: true, powers: [], answer: '木々人口', level: 'kanji' } } };
  assert.equal(stats(history).collected, 3);
  assert.equal(stats(history).modes.idiom.wins, 1);
});

test('Idioms has no guide until a hint fills it; a kanji solved alone shows none', async () => {
  const { guideShown } = await import('../js/play/frame.js');
  const k = (o = {}) => ({ kanji: '日', solved: false, parts: [{ part: '日', pos: 'whole' }], found: () => false, shape: false, strokes: null, ...o });
  // Solved: Classic shows it in the guide, Idioms has it green in its column.
  assert.equal(guideShown([k({ solved: true }), k()], false), true);
  assert.equal(guideShown([k({ solved: true }), k()], false, { whole: true }), false);
  // A hint's news shows the guide in Idioms too.
  assert.equal(guideShown([k({ strokes: 4 }), k()], false, { whole: true }), true);
  assert.equal(guideShown([k({ shape: true }), k()], false, { whole: true }), true);
  assert.equal(guideShown([k({ found: () => true }), k()], false, { whole: true }), true);
});
