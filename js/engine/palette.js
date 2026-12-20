/*
 * The parts palette for one puzzle: a subset of data/parts.json's tiles.
 *
 * It holds every part of the answer, the tiles in `always` (rules.js
 * palette.always, plus palette.strokeKeys at a level with strokeKeys), and
 * random decoys up to the mode's `palette` size, never one in `never` (the
 * single strokes at a level without strokeKeys). Guesses may only use
 * its parts (rules.js guessFromPalette), so the palette also decides which
 * kanji can be guessed.
 */
import { weightedIndex } from './random.js';

// Per data set: each kanji's set of tiles, worked out once.
const tileSets = new WeakMap();
export function tilesOfKanji(data) {
  if (!tileSets.has(data)) {
    const map = new Map();
    Object.entries(data.kanji).forEach(([ch, k]) => map.set(ch, new Set(k.parts.map((p) => p.el))));
    tileSets.set(data, map);
  }
  return tileSets.get(data);
}

// Per data set: the places each tile takes in any kanji (left, inner …).
const tilePlaces = new WeakMap();
export function placesOfTiles(data) {
  if (!tilePlaces.has(data)) {
    const map = new Map();
    Object.values(data.kanji).forEach((k) => k.parts.forEach((p) => {
      if (!map.has(p.el)) map.set(p.el, new Set());
      map.get(p.el).add(p.pos);
    }));
    tilePlaces.set(data, map);
  }
  return tilePlaces.get(data);
}

// The palette's tiles that some kanji has in this place, in palette order:
// the parts offered for a cell at a level with places.
export function tilesForPlace(data, palette, pos) {
  const places = placesOfTiles(data);
  return palette.filter((id) => places.has(id) && places.get(id).has(pos));
}

// Per data set and rules: tile → the one other form its key shows small in
// the corner (亻 for 人), or null (rules.js palette.corner). It never depends
// on the puzzle, so it gives nothing away.
const keyCornerCache = new WeakMap();
export function keyCorners(data, rules) {
  if (!keyCornerCache.has(data)) keyCornerCache.set(data, new Map());
  const cache = keyCornerCache.get(data);
  if (!cache.has(rules)) {
    const { minUses = 1, skip = [] } = rules.palette.corner || {};
    // How often the answers use each form, for a tie (牜 over ⺧ on 牛).
    const answerUses = new Map();
    Object.values(data.answers || {}).flat().forEach((word) => [...word].forEach((ch) => {
      const k = data.kanji[ch];
      if (k) k.parts.forEach((p) => answerUses.set(p.form || p.el, (answerUses.get(p.form || p.el) || 0) + 1));
    }));
    const uses = (glyph) => answerUses.get(glyph) || 0;
    const map = new Map();
    data.tiles.forEach((tile) => {
      const pick = (tile.forms || [])
        .filter((f) => f.glyph !== tile.id && f.uses >= Math.max(minUses, 1) && !skip.includes(f.glyph))
        .sort((a, b) => b.uses - a.uses || uses(b.glyph) - uses(a.glyph))[0];
      map.set(tile.id, pick ? pick.glyph : null);
    });
    cache.set(rules, map);
  }
  return cache.get(rules);
}

// answerKanji: the answer's kanji, e.g. ['日', '本'].
// Returns tile ids in data.tiles order (fewest strokes first).
export function buildPalette({ data, answerKanji, size, rules, rng, always = rules.palette.always || [], never = [] }) {
  const sets = tilesOfKanji(data);
  const known = new Set(data.tiles.map((t) => t.id));
  const chosen = new Set();
  answerKanji.forEach((ch) => (sets.get(ch) || []).forEach((el) => chosen.add(el)));
  always.forEach((id) => { if (known.has(id)) chosen.add(id); });

  // Neighbours: how many kanji each tile shares with a part of the answer.
  const answerTiles = new Set(chosen);
  always.forEach((id) => {
    if (!answerKanji.some((ch) => (sets.get(ch) || new Set()).has(id))) answerTiles.delete(id);
  });
  const neighbours = new Map();
  sets.forEach((els) => {
    if (![...els].some((el) => answerTiles.has(el))) return;
    els.forEach((el) => neighbours.set(el, (neighbours.get(el) || 0) + 1));
  });

  const weight = rules.palette.decoyWeight || {};
  const pool = data.tiles.filter((t) => !chosen.has(t.id) && !never.includes(t.id));
  const weights = pool.map((t) =>
    (weight.byUses || 0) * (t.uses || 0) + (weight.byNeighbour || 0) * (neighbours.get(t.id) || 0));
  while (chosen.size < size && pool.length) {
    let i = weightedIndex(weights, rng);
    if (i < 0) i = Math.floor(rng() * pool.length);   // nothing weighted: plain random
    chosen.add(pool[i].id);
    pool.splice(i, 1);
    weights.splice(i, 1);
  }
  return data.tiles.filter((t) => chosen.has(t.id)).map((t) => t.id);
}

// A kanji's data, or for the repeat mark (々, rules.js kanjiKeys.repeat)
// and a timed-out row's empty cell (rules.js timer.blank), which aren't in
// the data, a kanji of its own with no parts; else null.
const repeats = new WeakMap();
export function kanjiInfo(data, ch, rules) {
  if (data.kanji[ch]) return data.kanji[ch];
  // An empty cell of a row that ran out of time (rules.js timer.blank).
  const blank = rules && rules.timer && rules.timer.blank;
  if (blank && ch === blank) {
    if (!repeats.has(rules.timer)) repeats.set(rules.timer, { strokes: 0, meanings: [], on: [], kun: [], parts: [] });
    return repeats.get(rules.timer);
  }
  const repeat = rules && rules.kanjiKeys && rules.kanjiKeys.repeat;
  if (!repeat || ch !== repeat.char) return null;
  if (!repeats.has(repeat)) repeats.set(repeat, { strokes: repeat.strokes, meanings: [], on: [], kun: [], parts: [] });
  return repeats.get(repeat);
}

// The keyboard of a whole-kanji game (a level with kanjiKeys: Idioms, steps
// 10.4 and 10.4c): `size` keys in all. The answer's kanji, the repeat mark
// (々, always there, so its key gives nothing away), and decoys, in this
// order until the keys are full (rules.js kanjiKeys):
//   numerals   other numerals, when the answer has one;
//   lookalikes up to `each` per answer kanji: from `groups`, else the same
//              parts in the same places but one swapped, added or taken
//              away, about as many strokes;
//   rivals     a share of the decoys: kanji of idioms in `pool` that share a
//              kanji with the answer, a whole idiom at a time;
//   shared     a share: kanji sharing a part with an answer kanji, taken in
//              turn round the answer's kanji;
//   then any idiom's kanji in `pool`, then any familiar kanji.
// Decoys are familiar kanji (a JLPT level, or as common as maxFreq), except
// rivals' and other idioms' kanji, which are fair game as they are; parts in
// `ignore` (rules.js partMark.ignore) don't make a neighbour.
// Returns kanji in stroke order (then code point), the repeat mark last.
// `why`, a Map if given, gets each key's reason (answer, numeral, lookalike,
// rival, shared, other, any), for the dev page review/keys.html.
export function buildKeys({ data, answerKanji, size, rules, rng, pool = [], why = null }) {
  const opts = rules.kanjiKeys || {};
  const repeat = opts.repeat ? opts.repeat.char : null;
  const ignore = new Set((rules.partMark && rules.partMark.ignore) || []);
  const answer = [...new Set(answerKanji.filter((ch) => ch !== repeat && data.kanji[ch]))];
  const chosen = new Set(answer);
  let reason = 'answer';
  const add = (ch) => { chosen.add(ch); if (why) why.set(ch, reason); };
  answer.forEach(add);
  const room = Math.max(0, size - answer.length - (repeat ? 1 : 0));
  const decoys = () => chosen.size - answer.length;
  const full = () => decoys() >= room;
  const familiar = (ch) => {
    const k = data.kanji[ch];
    return !!k && (!!k.jlpt || (opts.maxFreq ? (k.freq || Infinity) <= opts.maxFreq : true));
  };
  // One kanji at random from `list` (taken out of it) not chosen yet.
  const take = (list) => {
    while (list.length && !full()) {
      const i = Math.floor(rng() * list.length);
      const [ch] = list.splice(i, 1);
      if (!chosen.has(ch)) { add(ch); return true; }
    }
    return false;
  };
  const sets = tilesOfKanji(data);
  const all = Object.keys(data.kanji).sort();
  const kanjiOf = (word) => [...word].filter((ch) => ch !== repeat && data.kanji[ch]);

  // Numerals, when the answer has one.
  const num = opts.numerals;
  reason = 'numeral';
  if (num && answer.some((ch) => num.chars.includes(ch))) {
    const list = [...num.chars].filter((ch) => data.kanji[ch] && !chosen.has(ch));
    for (let n = 0; n < (num.extra || 0) && take(list); n += 1);
  }

  // Lookalikes, up to `each` per answer kanji.
  const look = opts.lookalikes;
  reason = 'lookalike';
  if (look) {
    const places = (ch) => data.kanji[ch].parts.map((p) => `${p.el}@${p.pos}`);
    const alike = (ch) => {
      const group = (look.groups || []).find((g) => g.includes(ch));
      const hand = group ? [...group].filter((o) => o !== ch && familiar(o)) : [];
      if (hand.length) return hand;
      const mine = places(ch);
      if (mine.length <= 1) return [];
      const strokes = data.kanji[ch].strokes;
      return all.filter((o) => {
        if (o === ch || !familiar(o) || Math.abs(data.kanji[o].strokes - strokes) > (look.strokes || 0)) return false;
        // One part swapped (時 持), or one added or taken away (休 体).
        const theirs = places(o);
        const set = new Set(theirs);
        const same = mine.filter((x) => set.has(x)).length;
        const big = Math.max(mine.length, theirs.length);
        return Math.abs(mine.length - theirs.length) <= 1 && same === big - 1 && same >= 1;
      });
    };
    answer.forEach((ch) => {
      const list = alike(ch);
      for (let n = 0; n < (look.each || 0) && take(list); n += 1);
    });
  }

  // Rivals: idioms sharing a kanji with the answer, whole, within their share.
  reason = 'rival';
  const answerWord = answerKanji.join('');
  const rivalRoom = Math.min(room, decoys() + Math.round(room * (opts.rivals || 0)));
  const rivals = [...new Set(pool)].filter((w) => w !== answerWord && kanjiOf(w).some((ch) => answer.includes(ch))).sort();
  while (rivals.length && decoys() < rivalRoom) {
    const [word] = rivals.splice(Math.floor(rng() * rivals.length), 1);
    const fresh = [...new Set(kanjiOf(word))].filter((ch) => !chosen.has(ch));
    if (fresh.length && decoys() + fresh.length <= rivalRoom) fresh.forEach(add);
  }

  // Kanji sharing a part with an answer kanji, in turn round the answer.
  reason = 'shared';
  const near = answer.map((ch) => {
    const mine = [...(sets.get(ch) || [])].filter((el) => !ignore.has(el));
    return all.filter((other) => other !== ch && familiar(other) && mine.some((el) => sets.get(other).has(el)));
  });
  const sharedRoom = decoys() + Math.round(room * (opts.shared || 0));
  for (let turn = 0; decoys() < sharedRoom && !full() && near.some((list) => list.length); turn += 1) {
    const list = near[turn % near.length];
    if (list.length) take(list);
  }

  // Then any idiom's kanji, then any familiar kanji.
  reason = 'other';
  const others = [...new Set(pool.flatMap(kanjiOf))].sort();
  while (!full() && others.length) take(others);
  reason = 'any';
  const rest = all.filter(familiar);
  while (!full() && rest.length) take(rest);
  const strokes = (ch) => data.kanji[ch].strokes || 0;
  const keys = [...chosen].sort((a, b) => strokes(a) - strokes(b) || (a < b ? -1 : a > b ? 1 : 0));
  return repeat ? [...keys, repeat] : keys;
}

// True when every part of the kanji is in the palette (a Set or an array).
export function buildable(data, ch, palette) {
  const set = palette instanceof Set ? palette : new Set(palette);
  const els = tilesOfKanji(data).get(ch);
  return !!els && [...els].every((el) => set.has(el));
}

// Easiest first: JLPT N5 before N1 before none, then more frequent, then fewer strokes.
export function easiestFirst(data) {
  const k = (ch) => data.kanji[ch];
  return (a, b) => ((k(b).jlpt || 0) - (k(a).jlpt || 0))
    || ((k(a).freq || Infinity) - (k(b).freq || Infinity) || 0)
    || (k(a).strokes - k(b).strokes)
    || (a < b ? -1 : a > b ? 1 : 0);
}

// For the palette picker: given the tiles picked so far, the kanji that can
// still be made (buildable and holding every picked tile), easiest first,
// and the tiles that still combine with the picks (the rest grey out).
export function narrow(data, palette, picked = []) {
  const set = new Set(palette);
  const sets = tilesOfKanji(data);
  const kanji = [];
  const tiles = new Set();
  sets.forEach((els, ch) => {
    if (![...els].every((el) => set.has(el))) return;
    if (!picked.every((el) => els.has(el))) return;
    kanji.push(ch);
    els.forEach((el) => tiles.add(el));
  });
  kanji.sort(easiestFirst(data));
  return { kanji, tiles };
}
