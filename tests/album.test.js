/*
 * The album (step 10.3): the scroll laid out from history (js/album/scroll.js)
 * and its shop's looks (js/config/album.js, bought through js/shop.js).
 * The numbers are the real catalogue's, read here, never written out.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALBUM, ALBUM_LOOKS, LOOKS, DEFAULT_ALBUM_LOOK, slotPage } from '../js/registry.js';
import { albumGames, layScroll, pieceFor, darumaKanji, chapterNow, itemAt, segHeight, H } from '../js/album/scroll.js';
import { albumLook } from '../js/album/daruma.js';
import { fresh, update, enter, get } from '../js/store.js';
import { isUnlocked, skinOffer, buySkin, omikujiLooks, anyNew, isNew, wear } from '../js/shop.js';

// A history of games, oldest first: each [answer, won], a game a day.
function history(list, mode = 'main') {
  const out = { [mode]: {} };
  list.forEach(([answer, won], i) => {
    const day = new Date(2026, 0, 1 + i);
    const date = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    out[mode][`p${(day.getTime() + 3600e3).toString(36)}`] = { date, won, answer, guesses: [], powers: [], level: 'normal' };
  });
  return out;
}
const words = (n, won = true) => Array.from({ length: n }, (_, i) => [`語${String.fromCodePoint(0x4e00 + i)}`, won]);

test('albumGames lists every game with an answer, oldest first', () => {
  const h = history([['時間', true], ['学校', false], ['電車', true]]);
  h.main.broken = { date: '2026-01-09', won: true };
  const games = albumGames(h);
  assert.deepEqual(games.map((g) => g.answer), ['時間', '学校', '電車']);
});

test('a chapter turns every album.js chapter wins, on a win; a loss stays in its chapter', () => {
  const n = ALBUM.chapter;
  const list = [...words(n), ['負け', false], ...words(2).map(([w]) => [`${w}x`, true])];
  const { items, wins } = layScroll(albumGames(history(list)));
  assert.equal(wins, n + 2);
  assert.equal(items[0].type, 'head');
  const segs = items.filter((it) => it.type === 'seg');
  // Newest first: the two wins of chapter 2, then the loss, still chapter 1's.
  assert.deepEqual(segs.slice(0, 3).map((s) => s.chapter), [2, 2, 1]);
  assert.equal(segs[2].g.answer, '負け');
  // A mark under the last segment of each chapter, its season's.
  const marks = items.filter((it) => it.type === 'mark');
  assert.deepEqual(marks.map((m) => m.chapter), [2, 1]);
  assert.equal(marks[0].season.id, ALBUM.seasons[1].id);
  assert.equal(marks[0].below.id, ALBUM.seasons[0].id);
  assert.equal(marks[1].below, null);
  // The head says where the season stands.
  assert.equal(items[0].chapter, 2);
  assert.equal(items[0].inChapter, 2);
  // A loss after a full chapter, before the next win, starts no chapter.
  const after = layScroll(albumGames(history([...words(n), ['負け', false]]))).items;
  assert.equal(after.filter((it) => it.type === 'mark').length, 1);
  assert.equal(after[0].chapter, 1);
  // Losses before any win are chapter 1's.
  assert.equal(layScroll(albumGames(history([['負け', false]]))).items[1].chapter, 1);
});

test('losses can be left out', () => {
  const games = albumGames(history([['時間', true], ['学校', false]]));
  assert.equal(layScroll(games, { losses: 'out' }).items.filter((it) => it.type === 'seg').length, 1);
  assert.equal(layScroll(games, { losses: 'rain' }).items.filter((it) => it.type === 'seg').length, 2);
});

test('the items stack without gaps, and itemAt finds the one at a height', () => {
  const { items, total } = layScroll(albumGames(history(words(20))));
  items.forEach((it, k) => assert.equal(it.top, k ? items[k - 1].top + items[k - 1].h : 0));
  assert.equal(total, items[items.length - 1].top + items[items.length - 1].h);
  assert.equal(itemAt(items, 0), 0);
  assert.equal(itemAt(items, H.head), 1);
  assert.equal(itemAt(items, total + 999), items.length - 1);
  // The river meets itself: each item starts where the one above ends.
  items.slice(1).forEach((it, k) => assert.equal(it.tx, items[k].bx));
  // A long word gets a taller segment.
  assert.ok(segHeight('一石二鳥') > segHeight('木'));
});

test('a picture kanji paints its own object; other words take turns at their season\'s pieces', () => {
  const [ch, piece] = Object.entries(ALBUM.picture)[0];
  const list = [[`${ch}道`, true], ...words(ALBUM.chapter - 1)];
  const { items } = layScroll(albumGames(history(list)));
  const segs = items.filter((it) => it.type === 'seg');
  const pic = segs.find((s) => s.g.answer === `${ch}道`);
  assert.deepEqual(pieceFor(pic), { name: piece, by: ch });
  const season = ALBUM.seasons[0];
  segs.filter((s) => s !== pic).forEach((s) => assert.ok(season.pieces.includes(pieceFor(s).name)));
  // Neighbours differ.
  const names = segs.filter((s) => s !== pic).map((s) => pieceFor(s).name);
  names.slice(1).forEach((name, i) => assert.notEqual(name, names[i]));
  // A set without the picture kanji's piece falls back to the season's.
  assert.ok(season.pieces.includes(pieceFor(pic, (name) => name !== piece).name));
  // And with none of them: no picture.
  assert.equal(pieceFor(segs[0], () => false), null);
});

test('a new win never changes an older segment\'s picture', () => {
  const before = layScroll(albumGames(history(words(9)))).items.filter((it) => it.type === 'seg');
  const after = layScroll(albumGames(history(words(10)))).items.filter((it) => it.type === 'seg');
  before.forEach((s) => {
    const same = after.find((x) => x.g.answer === s.g.answer);
    assert.deepEqual(pieceFor(same), pieceFor(s));
  });
});

test('the Daruma wears the newest win\'s first kanji (々 aside), or album.js firstKanji', () => {
  assert.equal(darumaKanji([]), ALBUM.firstKanji);
  assert.equal(darumaKanji(albumGames(history([['時間', true], ['学校', false]]))), '時');
  assert.equal(chapterNow([]).wins, 0);
});

test('every look the album sells has its art; the album\'s looks are worn from the save', () => {
  const daruma = JSON.parse(fs.readFileSync(new URL('../art/daruma/daruma.json', import.meta.url)));
  const has = (name) => !!daruma.parts[name];
  ALBUM_LOOKS.hat.filter((x) => !['none', 'season'].includes(x.id)).forEach((x) => assert.ok(has(`hat-${x.id}`), x.id));
  ALBUM_LOOKS.outfit.filter((x) => x.id !== 'none').forEach((x) => (x.pieces || [x.id]).forEach((p) => assert.ok(has(`outfit-${p}`), p)));
  ALBUM_LOOKS.held.filter((x) => x.id !== 'none').forEach((x) => assert.ok(has(`item-${x.id}`), x.id));
  ALBUM_LOOKS.face.forEach((x) => assert.ok(has(`face-${x.id}`), x.id));
  ALBUM_LOOKS.pose.forEach((x) => assert.ok(has(`body-${x.id}`) && has(`hand-${x.id}`), x.id));
  ['won', 'lost'].forEach((how) => assert.ok(has(`face-${ALBUM.reaction[how].face}`)));
  ALBUM_LOOKS.brocade.forEach((x) => assert.ok(fs.existsSync(new URL(`../art/scenery/brocade-${x.id}.webp`, import.meta.url)), x.id));
  ALBUM_LOOKS.scenery.forEach((x) => {
    const set = JSON.parse(fs.readFileSync(new URL(`../art/scenery/${x.set}/set.json`, import.meta.url)));
    ALBUM.seasons.forEach((s) => s.pieces.forEach((p) => assert.ok(set.parts[p], `${x.set} ${p}`)));
  });
  const save = fresh();
  assert.deepEqual(albumLook(save), DEFAULT_ALBUM_LOOK);
  save.settings.hat = 'gone';   // a look the catalogue no longer has
  assert.equal(albumLook(save).hat, DEFAULT_ALBUM_LOOK.hat);
  assert.equal(slotPage('hat'), 'album');
  assert.equal(slotPage('theme'), 'points');
});

test('By season comes free with the four seasons\' hats', () => {
  update((s) => { Object.assign(s, fresh()); enter(s, 'debug', { pts: 5000 }); });
  const season = LOOKS.hat.find((x) => x.unlock.type === 'owns');
  assert.ok(season, 'album.js has an owns look');
  assert.equal(isUnlocked('hat', season), false);
  assert.equal(skinOffer('hat', season).why, 'owns');
  season.unlock.ids.forEach((id) => {
    const item = LOOKS.hat.find((x) => x.id === id);
    if (item.unlock.type === 'points') assert.ok(buySkin('hat', id), id);
  });
  assert.equal(isUnlocked('hat', season), true);
  // Earned, never worn: New, on the album's card (not the header's points).
  assert.equal(isNew('hat', season), true);
  assert.equal(anyNew(get(), true), true);
  wear('hat', season.id);
  assert.equal(isNew('hat', season), false);
});

test('the album\'s looks are bought like any look, and join the omikuji\'s prizes', () => {
  update((s) => { Object.assign(s, fresh()); enter(s, 'debug', { pts: 5000 }); });
  const look = Object.entries(ALBUM_LOOKS).flatMap(([slot, list]) => list.filter((x) => x.unlock.type === 'points' && !x.available).map((item) => ({ slot, item })))[0];
  assert.ok(omikujiLooks().some((x) => x.slot === look.slot && x.id === look.item.id));
  const entries = Object.keys(get().ledger).length;
  assert.ok(buySkin(look.slot, look.item.id));
  assert.ok(get().unlocked[look.slot].includes(look.item.id));
  assert.equal(Object.keys(get().ledger).length, entries + 1);
  assert.ok(!omikujiLooks().some((x) => x.slot === look.slot && x.id === look.item.id));
  // Bought, not yet worn: the album's dot, not the header's.
  assert.equal(anyNew(get(), true), true);
  assert.equal(anyNew(get()), false);
});
