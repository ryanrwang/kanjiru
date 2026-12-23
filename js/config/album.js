/*
 * The album (step 10.3, docs/DESIGN.md "Shop, modes and album"): an
 * endless picture scroll, a segment per game, newest at the top under the
 * Daruma, and its shop, the Daruma's clothes and the scroll's mounting.
 *
 * ALBUM holds how the scroll is laid out: the code (js/album/) reads every
 * number here. ALBUM_SLOTS and ALBUM_LOOKS are looks like js/config/skins.js
 * ones, with the same fields (unlock, available), bought and worn the same
 * way (js/shop.js): what's bought goes into save.unlocked[slot], what's
 * worn into save.settings[slot], what's been worn into save.tried[slot].
 * Their text is skin.<slot>.<id> and slot.<slot> in js/i18n/*.js, like the
 * looks'. Slot ids must differ from the skins' and from every other
 * settings key.
 *
 * One more unlock than the looks have:
 *   { type: 'owns', slot, ids }   free once every look named is owned
 *                                 (By season: the four seasons' hats)
 *
 * The album sells only what an image tool has drawn: new seasons, say,
 * need new art first.
 */

const FREE = { type: 'free' };
const buy = (cost) => ({ type: 'points', cost });

export const ALBUM = {
  // A chapter: how many wins before the season turns (the user's pick on
  // the prototype, 2026-12-19; 20 was the first plan).
  chapter: 6,
  // Losses: 'rain' (a rainy, faded segment) or 'out' (left out).
  losses: 'rain',
  // The play page lists this many games; the rest are in the album
  // (the user asked, 2026-12-19).
  recent: 12,
  // Sizes on the page, px: the head (the Daruma, the pool and the caption),
  // a segment at least and a chapter's mark; the word by its length (1, 2,
  // 3, then 4 kanji or more: a longer word is smaller); the river's widths
  // (its wash, its middle and the water's texture); and a roller, which
  // styles.css .scroll-roller matches.
  sizes: { head: 372, seg: 184, mark: 176, word: [52, 44, 36, 32], river: { wide: 28, core: 10, water: 26 }, roller: 28 },
  // The signs on the album's Shop and Top buttons.
  icons: { shop: '🧵', top: '↑' },
  // The word's brush font (Google Fonts), loaded when the album opens.
  font: 'Yuji Syuku',
  // The seasons, in turn, a chapter each: its kanji, the hat By season
  // wears, and its scenery pieces, which take turns down the scroll.
  seasons: [
    { id: 'spring', kanji: '春', hat: 'sprout', pieces: ['spring-cherry', 'spring-hut', 'spring-lantern', 'spring-willow'] },
    { id: 'summer', kanji: '夏', hat: 'kasa',   pieces: ['summer-bamboo', 'summer-rice', 'summer-lotus', 'summer-hydrangea'] },
    { id: 'autumn', kanji: '秋', hat: 'kabuto', pieces: ['autumn-maple', 'autumn-hut', 'autumn-susuki', 'autumn-persimmon'] },
    { id: 'winter', kanji: '冬', hat: 'knit',   pieces: ['winter-pine', 'winter-hut', 'winter-lantern', 'winter-camellia'] }
  ],
  // Picture kanji: a word with one paints its object (the first in the
  // word that has one); every other word takes its season's piece.
  picture: {
    '山': 'mountain', '川': 'reeds', '木': 'pine', '森': 'forest', '林': 'forest', '鳥': 'birds',
    '月': 'moon', '日': 'sun', '花': 'blossom', '船': 'boat', '家': 'hut', '雨': 'rain', '雪': 'snowpine'
  },
  // Now and then behind a segment (mist) or by its river (bank).
  mists: ['mist', 'cloud', 'pines'],
  banks: ['rocks', 'grass', 'stones', 'ripples'],
  // How often: the share of segments with each.
  mistShare: 0.4,
  bankShare: 0.5,
  // The Daruma's kanji before a first win.
  firstKanji: '漢',
  // The Daruma on the result card: a win cheers, a loss droops.
  reaction: { won: { pose: 'cheer', face: 'joy' }, lost: { pose: 'rest', face: 'sad' } }
};

// The album shop's slots, in the order it lists them. icon: for the
// confirm before buying and the omikuji's slip.
export const ALBUM_SLOTS = [
  { id: 'hat',     icon: '👒' },
  { id: 'outfit',  icon: '🧣' },
  { id: 'held',    icon: '🪭' },
  { id: 'face',    icon: '😊' },
  { id: 'pose',    icon: '🙌' },
  { id: 'brocade', icon: '🧵' },
  { id: 'scenery', icon: '🏞️' }
];

// The looks (the user agreed the list and prices on 2026-12-20): one of
// each free, the rest 100-500, about 5,000 points in all.
export const ALBUM_LOOKS = {
  hat: [
    { id: 'none',   unlock: FREE },
    { id: 'sprout', unlock: FREE },
    { id: 'kasa',   unlock: buy(200) },
    { id: 'knit',   unlock: buy(200) },
    { id: 'kabuto', unlock: buy(300) },
    // Kagami mochi, the New Year's, sold in its season (like New Year paper).
    { id: 'kagami', unlock: buy(400), available: { from: '12-20', to: '01-15' } },
    // By season: each chapter's own hat, once the four are owned.
    { id: 'season', unlock: { type: 'owns', slot: 'hat', ids: ['sprout', 'kasa', 'kabuto', 'knit'] } }
  ],
  // pieces: an outfit drawn in more than one layer.
  outfit: [
    { id: 'none',  unlock: FREE },
    { id: 'scarf', unlock: buy(200) },
    { id: 'obi',   unlock: buy(300) },
    { id: 'cape',  unlock: buy(400) },
    { id: 'crest', unlock: buy(500), pieces: ['brows', 'beard'] }
  ],
  held: [
    { id: 'none',    unlock: FREE },
    { id: 'brush',   unlock: FREE },
    { id: 'dango',   unlock: buy(200) },
    { id: 'onigiri', unlock: buy(200) },
    { id: 'uchiwa',  unlock: buy(300) },
    { id: 'ema',     unlock: buy(300) },
    { id: 'mallet',  unlock: buy(500) }
  ],
  // The sad face isn't sold: it's the result card's, on a loss.
  face: [
    { id: 'happy', unlock: FREE },
    { id: 'joy',   unlock: buy(100) },
    { id: 'wow',   unlock: buy(200) },
    // A daruma gets its second eye when the wish comes true.
    { id: 'wish',  unlock: { type: 'achievement', id: 'win-run-10' } }
  ],
  pose: [
    { id: 'wave',  unlock: FREE },
    { id: 'rest',  unlock: FREE },
    { id: 'cheer', unlock: FREE }
  ],
  // The scroll's mounting: art/scenery/brocade-<id>.webp (tools/ship_art.py).
  brocade: [
    { id: 'green', unlock: FREE },
    { id: 'ai',    unlock: buy(300) },
    { id: 'shu',   unlock: buy(300) },
    { id: 'sumi',  unlock: buy(400) }
  ],
  // The scenery: a set in art/scenery/<set>/. ink: true greys the colour
  // pieces, all sumi (a look the user may want later, 2026-12-20). With one
  // look the shop doesn't list the slot.
  scenery: [
    { id: 'sumi-e', unlock: FREE, set: 'sumi-e' }
  ]
};

// What a new player's Daruma and scroll wear.
export const DEFAULT_ALBUM_LOOK = { hat: 'none', outfit: 'none', held: 'none', face: 'happy', pose: 'wave', brocade: 'green', scenery: 'sumi-e' };
