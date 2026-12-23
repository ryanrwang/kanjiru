/*
 * The game's data: the files tools/compile_game.py writes to data/game/,
 * plus the palette in data/parts.json, turned into the shape the engine uses:
 *
 *   kanji    { [kanji]: { strokes, jlpt, freq, meanings, on, kun, parts: [{ el, pos, form? }] } }
 *   tiles    data/parts.json's tiles: [{ id, strokes, uses, forms }]
 *   answers  { [length]: [answer, …] }   the daily order, Keep words only
 *   words    { [word]: { reading, meanings } }   for answers of 2+ kanji
 *   forms    { [kanji]: word }   the word a one-kanji answer is known by
 *            (選 → 選ぶ), for one that isn't a word alone (data/one-kanji.json)
 *   localMeanings  { [lang]: { [answer]: meaning } }   meanings in other
 *            interface languages (written by hand; English is the dictionary's)
 *   epoch    'YYYY-MM-DD', the date of puzzle 1
 *   files    { [list]: { file, count } }   lists kept in files of their own
 *            (Idioms' data/game/idioms.json), loaded only when their mode
 *            opens (loadList()); until then answers has no such list
 */

// Raw JSON in → engine data out. Pure, so tests can feed it fixtures.
export function prepareData({ kanji, answers, parts }) {
  const fields = kanji.fields;
  const out = {};
  Object.entries(kanji.kanji).forEach(([ch, row]) => {
    const k = Object.fromEntries(fields.map((name, i) => [name, row[i]]));
    k.parts = (k.parts || []).map(([el, pos, form]) => (form ? { el, pos, form } : { el, pos }));
    out[ch] = k;
  });
  const words = Object.fromEntries(Object.entries((answers && answers.words) || {})
    .map(([word, [reading, meanings]]) => [word, { reading, meanings }]));
  return {
    kanji: out,
    tiles: parts.tiles,
    answers: (answers && answers.answers) || {},
    words,
    forms: (answers && answers.forms) || {},
    localMeanings: (answers && answers.meanings) || {},
    epoch: (answers && answers.epoch) || null,
    files: (answers && answers.files) || {}
  };
}

// A list's own file (data/game/idioms.json) into the data: its answers, its
// words' readings and meanings, and its meanings in other languages. Pure.
export function addList(data, list) {
  data.answers[list.list] = list.answers || [];
  Object.entries(list.words || {}).forEach(([word, [reading, meanings]]) => { data.words[word] = { reading, meanings }; });
  Object.entries(list.meanings || {}).forEach(([lang, given]) => {
    data.localMeanings[lang] = { ...(data.localMeanings[lang] || {}), ...given };
  });
  return data;
}

// Whether a list is in a file of its own not loaded yet.
export const listPending = (data, name) => !!(data.files && data.files[name]) && !(data.answers && data.answers[name]);

// How many answers a list has, loaded or not (answers.json files counts one
// in a file of its own).
export const listCount = (data, name) => ((data.answers && data.answers[name]) || []).length
  || (listPending(data, name) ? data.files[name].count || 0 : 0);

// Loads a list kept in a file of its own, once (a second call gets the same
// promise); resolves to the data. A list already in the data needs nothing.
const loading = new WeakMap();
export function loadList(data, name, base = 'data/') {
  if (!listPending(data, name)) return Promise.resolve(data);
  if (!loading.has(data)) loading.set(data, new Map());
  const mine = loading.get(data);
  if (!mine.has(name)) {
    mine.set(name, fetch(`${base}game/${data.files[name].file}`)
      .then((response) => {
        if (!response.ok) throw new Error(`couldn't load ${data.files[name].file} (${response.status})`);
        return response.json();
      })
      .then((list) => addList(data, { ...list, list: name }))
      .catch((e) => { mine.delete(name); throw e; }));
  }
  return mine.get(name);
}

// Loads the three files (relative to the page) and prepares them. The game's
// page has them on their way already (js/data-early.js); one that isn't, or
// that failed, is fetched here.
export async function loadData(base = 'data/') {
  const early = globalThis.KANJIRU_DATA || {};
  const get = async (path) => {
    const sent = early[base + path];
    delete early[base + path];
    if (sent) {
      try { return await sent; } catch (e) { /* once more, below */ }
    }
    const response = await fetch(base + path);
    if (!response.ok) throw new Error(`couldn't load ${base}${path} (${response.status})`);
    return response.json();
  };
  const [kanji, answers, parts] = await Promise.all([get('game/kanji.json'), get('game/answers.json'), get('parts.json')]);
  return prepareData({ kanji, answers, parts });
}
