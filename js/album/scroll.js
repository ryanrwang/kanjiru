/*
 * The album's scroll, laid out (step 10.3): pure, so the tests can check it.
 * From history, oldest first, a list of items, newest at the top:
 *
 *   head   the Daruma, wearing the newest win's first kanji, and the caption
 *   seg    one game: a win (or, with album.js losses 'rain', a loss), its
 *          word over a scenery piece by the river
 *   mark   where a chapter starts: its season's emblem on a brush stroke
 *
 * Every item has a fixed height (top, h), so the page draws only the items
 * near the screen (js/album/page.js) and finds them by a binary search.
 * The river runs through them all: bx is where it leaves an item's foot (a
 * share of the width), tx where it comes in at its top (the item above's
 * bx), so each piece of it meets the next.
 *
 * Seasons are chapters: every album.js chapter wins the season turns (on
 * the next win: a loss stays in its chapter). A
 * segment's picture comes from its word (a picture kanji paints its own
 * object) or else from its season's pieces, which take turns by the game's
 * place in history, so a new win never changes an older segment.
 *
 *   const games = albumGames(save.history);      // oldest first
 *   const scroll = layScroll(games, { has });    // { items, total, wins }
 *   pieceFor(item, has)                          // { name, by } or null
 */
import { ALBUM } from '../config/album.js';
import { games as allGames } from '../engine/stats.js';
import { keyTime } from '../engine/daily.js';

// Item heights, in page pixels: the head (the Daruma, the pool and the
// caption), a segment at least, and a chapter's mark.
export const H = { head: 372, seg: 184, mark: 176 };

// The word's size by its length (kanji): a longer word is smaller.
export const wordSize = (len) => (len <= 1 ? 52 : len === 2 ? 44 : len === 3 ? 36 : 32);

// A number from 0 to 1 for a string, always the same (FNV-1a).
export function hash(s) {
  let h = 2166136261;
  const str = String(s);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

// Seeded randomness (mulberry32), for the rain.
export function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Every game in history with an answer, oldest first: by day, then by when
// a day's games finished.
export function albumGames(history) {
  return allGames(history).filter((g) => g && typeof g.answer === 'string' && g.answer)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || keyTime(a.key) - keyTime(b.key));
}

export const seasonOf = (chapter) => ALBUM.seasons[(chapter - 1) % ALBUM.seasons.length];

// A segment is tall enough for its word and its seal with a clear gap (at
// least 48 px above and below), so two long words never run together.
export function segHeight(word) {
  const len = [...word].length;
  const block = len * wordSize(len) * 1.22 + 8 + 24;
  return Math.max(H.seg, Math.ceil((block + 96) / 4) * 4);
}

// The newest win, or null.
export function newestWin(games) {
  for (let i = games.length - 1; i >= 0; i--) if (games[i].won) return games[i];
  return null;
}

// The Daruma's kanji: the newest win's first (the user's pick, 2026-12-19),
// or album.js firstKanji before a first win.
export function darumaKanji(games) {
  const g = newestWin(games);
  return g ? [...g.answer].find((ch) => ch !== '々') || ALBUM.firstKanji : ALBUM.firstKanji;
}

// Where the season stands: { wins, chapter, inChapter, season }.
export function chapterNow(games, chapter = ALBUM.chapter) {
  const wins = games.filter((g) => g.won).length;
  const now = wins ? Math.floor((wins - 1) / chapter) + 1 : 1;
  return { wins, chapter: now, inChapter: wins ? ((wins - 1) % chapter) + 1 : 0, season: seasonOf(now) };
}

// The items, newest first, with their places. Options: chapter (wins a
// chapter) and losses ('rain' or 'out'), album.js's by default.
export function layScroll(games, { chapter = ALBUM.chapter, losses = ALBUM.losses } = {}) {
  const shown = [];
  let winsBefore = 0;
  games.forEach((g, i) => {
    // A win starts the next chapter once the last is full; a loss stays in
    // the chapter of the win before it, so the season turns only on a win.
    const ch = g.won ? Math.floor(winsBefore / chapter) + 1 : Math.max(1, Math.ceil(winsBefore / chapter));
    if (g.won) winsBefore += 1;
    if (g.won || losses === 'rain') shown.push({ g, chapter: ch, i });
  });
  const now = chapterNow(games, chapter);
  const items = [{ type: 'head', h: H.head, newest: newestWin(games), kanji: darumaKanji(games), total: games.length, ...now }];
  let n = 0;
  for (let j = shown.length - 1; j >= 0; j--) {
    const s = shown[j];
    items.push({ type: 'seg', h: segHeight(s.g.answer), g: s.g, i: s.i, chapter: s.chapter, season: seasonOf(s.chapter), side: n % 2 ? 'L' : 'R', n });
    n += 1;
    const next = shown[j - 1];
    if (!next || next.chapter !== s.chapter) {
      items.push({ type: 'mark', h: H.mark, chapter: s.chapter, season: seasonOf(s.chapter), below: next ? seasonOf(next.chapter) : null });
    }
  }
  let top = 0;
  items.forEach((it, k) => { it.k = k; it.top = top; top += it.h; });
  // The river: where it leaves each item's foot, swinging from side to side
  // so it winds round the words, which sit in the middle.
  items.forEach((it, k) => {
    it.bx = (k % 2 ? 0.3 : 0.7) + (hash(`b${k}`) - 0.5) * 0.1;
    it.tx = k ? items[k - 1].bx : 0.5;
  });
  return { items, total: top, wins: now.wins };
}

// The first item at or above y (page px from the scroll's top).
export function itemAt(items, y) {
  let lo = 0;
  let hi = items.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (items[mid].top <= y) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

// A segment's picture: { name, by } (by: the picture kanji that chose it),
// or null when the set has none of its pieces. has(name): whether the
// scenery set has that piece.
export function pieceFor(it, has = () => true) {
  const chars = [...it.g.answer];
  for (const ch of chars) {
    const name = ALBUM.picture[ch];
    if (name && has(name)) return { name, by: ch };
  }
  const mine = it.season.pieces.filter(has);
  if (!mine.length) return null;
  // In turn by the game's place in history, so neighbours differ.
  const start = Math.floor(hash(`${it.season.id}${it.chapter}`) * mine.length);
  return { name: mine[(it.i + start) % mine.length], by: null };
}
