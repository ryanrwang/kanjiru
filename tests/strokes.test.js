/*
 * The album's stroke order (step 10.3): every kanji of every answer list has
 * its strokes in data/strokes/ (tools/build_strokes.py), so a word card
 * never opens on a blank square. Run the tool after a compile adds answers.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => JSON.parse(fs.readFileSync(new URL(`../${path}`, import.meta.url)));

test('every answer kanji has its stroke order, numbered', () => {
  const answers = read('data/game/answers.json');
  const words = Object.values(answers.answers).flat();
  Object.values(answers.files || {}).forEach((meta) => words.push(...read(`data/game/${meta.file}`).answers));
  const kanji = [...new Set(words.flatMap((w) => [...w]))].filter((ch) => ch !== '々');
  assert.ok(kanji.length > 100);
  const missing = kanji.filter((ch) => {
    const path = `data/strokes/${ch.codePointAt(0).toString(16).padStart(5, '0')}.json`;
    if (!fs.existsSync(new URL(`../${path}`, import.meta.url))) return true;
    const data = read(path);
    return !data.s.length || data.n.length !== data.s.length;
  });
  assert.deepEqual(missing, [], 'run tools/build_strokes.py');
});
