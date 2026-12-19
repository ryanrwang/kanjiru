import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareData } from '../js/engine/data.js';

test('prepareData turns the compiled files into engine data', () => {
  const data = prepareData({
    kanji: {
      fields: ['strokes', 'jlpt', 'freq', 'meanings', 'on', 'kun', 'parts'],
      kanji: { '海': [9, 4, 200, ['sea'], ['カイ'], ['うみ'], [['水', 'left', '氵'], ['𠂉', 'right'], ['毋', 'right']]] }
    },
    answers: { epoch: '2026-11-01', answers: { 1: ['海'], 2: [] }, words: { '海外': ['かいがい', ['abroad']] } },
    parts: { tiles: [{ id: '水', strokes: 4, uses: 1 }] }
  });
  assert.deepEqual(data.kanji['海'], {
    strokes: 9, jlpt: 4, freq: 200, meanings: ['sea'], on: ['カイ'], kun: ['うみ'],
    parts: [{ el: '水', pos: 'left', form: '氵' }, { el: '𠂉', pos: 'right' }, { el: '毋', pos: 'right' }]
  });
  assert.deepEqual(data.answers, { 1: ['海'], 2: [] });
  assert.deepEqual(data.words['海外'], { reading: 'かいがい', meanings: ['abroad'] });
  assert.equal(data.epoch, '2026-11-01');
  assert.equal(data.tiles.length, 1);
});

test('prepareData copes with no answers file', () => {
  const data = prepareData({ kanji: { fields: ['strokes', 'parts'], kanji: {} }, answers: null, parts: { tiles: [] } });
  assert.deepEqual(data.answers, {});
  assert.equal(data.epoch, null);
});

// Idioms (step 10.4): a list in a file of its own, loaded when its mode opens.
const withFile = () => prepareData({
  kanji: { fields: ['strokes', 'parts'], kanji: {} },
  answers: { epoch: null, answers: { main: ['海'] }, words: {}, meanings: { ja: { 海: 'うみ' } }, files: { idiom: { file: 'idioms.json', count: 2 } } },
  parts: { tiles: [] }
});
const IDIOM_FILE = {
  list: 'idiom', answers: ['一石二鳥', '正々堂々'],
  words: { 一石二鳥: ['いっせきにちょう', ['two birds with one stone']] },
  meanings: { ja: { 一石二鳥: 'ひとつの行いでふたつの得' } }
};

test('a list in a file of its own counts before it loads, and joins the data after', async () => {
  const { listPending, listCount, addList } = await import('../js/engine/data.js');
  const data = withFile();
  assert.equal(listPending(data, 'idiom'), true);
  assert.equal(listCount(data, 'idiom'), 2);
  assert.equal(data.answers.idiom, undefined);
  assert.equal(listPending(data, 'main'), false);
  addList(data, IDIOM_FILE);
  assert.equal(listPending(data, 'idiom'), false);
  assert.deepEqual(data.answers.idiom, ['一石二鳥', '正々堂々']);
  assert.deepEqual(data.words['一石二鳥'], { reading: 'いっせきにちょう', meanings: ['two birds with one stone'] });
  assert.deepEqual(data.localMeanings.ja, { 海: 'うみ', 一石二鳥: 'ひとつの行いでふたつの得' });
});

test('loadList fetches the file once, and again after a failure', async () => {
  const { loadList } = await import('../js/engine/data.js');
  const real = globalThis.fetch;
  const calls = [];
  let fail = true;
  globalThis.fetch = async (url) => {
    calls.push(url);
    if (fail) { fail = false; return { ok: false, status: 503 }; }
    return { ok: true, json: async () => IDIOM_FILE };
  };
  try {
    const data = withFile();
    await assert.rejects(loadList(data, 'idiom'));
    const [a, b] = await Promise.all([loadList(data, 'idiom'), loadList(data, 'idiom')]);
    assert.equal(a, data);
    assert.equal(b, data);
    assert.deepEqual(calls, ['data/game/idioms.json', 'data/game/idioms.json']);
    assert.deepEqual(data.answers.idiom, IDIOM_FILE.answers);
    await loadList(data, 'idiom');
    assert.equal(calls.length, 2, 'loaded once');
  } finally {
    globalThis.fetch = real;
  }
});

test('the real files: answers.json names idioms.json, and every idiom’s kanji have data', async () => {
  const { readFile } = await import('node:fs/promises');
  const answers = JSON.parse(await readFile(new URL('../data/game/answers.json', import.meta.url), 'utf8'));
  const kanji = JSON.parse(await readFile(new URL('../data/game/kanji.json', import.meta.url), 'utf8'));
  const { MODE, RULES } = await import('../js/registry.js');
  const mode = MODE.idiom;
  const file = answers.files[mode.answers];
  assert.ok(file, 'answers.json files names the idiom list');
  assert.equal(answers.answers[mode.answers], undefined, 'not in answers.json itself');
  const list = JSON.parse(await readFile(new URL(`../data/game/${file.file}`, import.meta.url), 'utf8'));
  assert.equal(list.answers.length, file.count);
  list.answers.forEach((w) => {
    assert.equal([...w].length, mode.length, w);
    [...w].forEach((ch) => assert.ok(kanji.kanji[ch] || ch === RULES.kanjiKeys.repeat.char, `${w}: ${ch}`));
    assert.ok(list.words[w] && list.words[w][0], `${w} has a reading`);
  });
});
