/*
 * Skin catalogue.
 *
 * A look has independent slots, so skins mix and match:
 *   theme   colours — the palette itself lives in tokens.js THEMES (same id)
 *   tiles   how a guessed tile reveals its colour
 *   effect  what plays when you solve the puzzle
 *   icons   how hints and powers are drawn (js/play/hint-art.js)
 *   paper   the paper the game's board sits on (styles.css "Board paper",
 *           html[data-paper])
 *   keys    how the game's keys look (styles.css "Key style", html[data-keys])
 *   coin    the points' coin (js/coin.js, html[data-coin])
 *
 * Adding a skin = one entry in the right slot, its name under
 * skin.<slot>.<id> in js/i18n/*.js, plus for a theme its colours in
 * tokens.js, or for tiles/effects its CSS or animation. A whole new slot
 * (say, a board frame) = a new entry in SLOTS and a new key in SKINS.
 *
 * Fields
 *   id      stable key used in saves (never rename)
 *   tier    'basic' or 'fancy' (fancy ones get the textures and animations)
 *   unlock  { type: 'free' }
 *           { type: 'points', cost: 400 }            — buy in the shop (js/shop.js)
 *           { type: 'achievement', id: 'win-run-5' }  — see achievements.js
 *   soon    true: its look isn't built yet, so the shop doesn't sell it.
 *           An achievement still unlocks it. (None is, since 2026-11-10.)
 *   available  { from: 'MM-DD', to: 'MM-DD' }: a seasonal look, sold only
 *           from `from` to `to` (both days in), every year; a window may
 *           cross the new year ('12-20' to '01-15'). Out of season it
 *           leaves the shop and the omikuji's prizes, but those who own it
 *           keep it and can use it (js/shop.js inSeason()). Debug mode
 *           shows it all year, for testing.
 *
 * A slot's icon stands for its skins in the shop.
 */

const FREE = { type: 'free' };

export const SLOTS = [
  { id: 'theme',  icon: '🎨' },
  { id: 'tiles',  icon: '🔲' },
  { id: 'effect', icon: '✨' },
  { id: 'icons',  icon: '💡' },
  { id: 'paper',  icon: '📜' },
  { id: 'keys',   icon: '⌨️' },
  { id: 'coin',   icon: '🪙' }
];

// Eight of each (2026-11-10): the user asked for 8 colours, 8 tile reveals
// and 8 win effects. Each slot has free looks, looks to buy and looks an
// achievement unlocks. Every reveal and effect plays in the game itself:
// the reveals are styles.css "Tile reveal" ([data-tiles]), the effects
// js/play/effects.js with styles.css "Win effects".
export const SKINS = {
  theme: [
    { id: 'default', tier: 'basic', unlock: FREE },
    { id: 'ai',      tier: 'basic', unlock: FREE },
    { id: 'matcha',  tier: 'basic', unlock: FREE },
    { id: 'sakura',  tier: 'basic', unlock: FREE },
    { id: 'fuji',    tier: 'basic', unlock: FREE },
    { id: 'sumi',    tier: 'fancy', unlock: { type: 'points', cost: 500 } },
    { id: 'urushi',  tier: 'fancy', unlock: { type: 'points', cost: 800 } },
    { id: 'kinpaku', tier: 'fancy', unlock: { type: 'achievement', id: 'win-run-10' } }
  ],

  tiles: [
    { id: 'flip',  tier: 'basic', unlock: FREE },
    { id: 'fade',  tier: 'basic', unlock: FREE },
    { id: 'turn',  tier: 'basic', unlock: FREE },
    { id: 'drop',  tier: 'fancy', unlock: { type: 'points', cost: 200 } },
    { id: 'wipe',  tier: 'fancy', unlock: { type: 'points', cost: 300 } },
    { id: 'ink',   tier: 'fancy', unlock: { type: 'points', cost: 400 } },
    { id: 'shoji', tier: 'fancy', unlock: { type: 'achievement', id: 'hard-win' } },
    { id: 'stamp', tier: 'fancy', unlock: { type: 'achievement', id: 'win-run-5' } }
  ],

  effect: [
    { id: 'none',     tier: 'basic', unlock: FREE },
    { id: 'draw',     tier: 'basic', unlock: FREE },
    { id: 'wave',     tier: 'basic', unlock: FREE },
    { id: 'confetti', tier: 'fancy', unlock: { type: 'points', cost: 300 } },
    { id: 'petals',   tier: 'fancy', unlock: { type: 'points', cost: 600 } },
    { id: 'glow',     tier: 'fancy', unlock: { type: 'achievement', id: 'collector-50' } },
    { id: 'seal',     tier: 'fancy', unlock: { type: 'achievement', id: 'unaided' } },
    { id: 'hanabi',   tier: 'fancy', unlock: { type: 'achievement', id: 'sharp-eye' } }
  ],

  // Hint icons (2026-11-11): four, the user asked for an even number,
  // Emoji free and the drawn ones to earn: two to buy, one an achievement
  // unlocks. style: how js/play/hint-art.js draws them, 'emoji' (the
  // power's emoji), 'illustrated' (in the game's colours), 'seal' (white on
  // a square in the skin's accent) or 'badge' (white on a circle in the
  // hint's own colour, powers.js badge).
  icons: [
    { id: 'emoji',       tier: 'basic', unlock: FREE, style: 'emoji' },
    { id: 'badge',       tier: 'fancy', unlock: { type: 'points', cost: 200 }, style: 'badge' },
    { id: 'seal',        tier: 'fancy', unlock: { type: 'points', cost: 300 }, style: 'seal' },
    { id: 'illustrated', tier: 'fancy', unlock: { type: 'achievement', id: 'regular' }, style: 'illustrated' }
  ],

  // Three more slots (step 10.1, the user agreed the looks and prices on
  // 2026-12-18): four each, one free and three to buy, 3,700 pts in all.
  // Board paper: the paper behind the game's board. New Year is seasonal,
  // 20 December to 15 January.
  paper: [
    { id: 'plain',   tier: 'basic', unlock: FREE },
    { id: 'washi',   tier: 'fancy', unlock: { type: 'points', cost: 300 } },
    { id: 'genko',   tier: 'fancy', unlock: { type: 'points', cost: 400 } },
    { id: 'newyear', tier: 'fancy', unlock: { type: 'points', cost: 500 }, available: { from: '12-20', to: '01-15' } }
  ],

  // Key style: the game's keyboard. The marks (green, yellow, grey) stay.
  keys: [
    { id: 'flat',   tier: 'basic', unlock: FREE },
    { id: 'raised', tier: 'fancy', unlock: { type: 'points', cost: 200 } },
    { id: 'wood',   tier: 'fancy', unlock: { type: 'points', cost: 400 } },
    { id: 'tile',   tier: 'fancy', unlock: { type: 'points', cost: 600 } }
  ],

  // Coin design: the points' coin everywhere it shows (js/coin.js DESIGNS,
  // one per id).
  coin: [
    { id: 'gold',   tier: 'basic', unlock: FREE },
    { id: 'silver', tier: 'fancy', unlock: { type: 'points', cost: 300 } },
    { id: 'mon',    tier: 'fancy', unlock: { type: 'points', cost: 400 } },
    { id: 'jade',   tier: 'fancy', unlock: { type: 'points', cost: 600 } }
  ]
};

// What a brand-new player starts with.
export const DEFAULT_LOOK = { theme: 'default', tiles: 'flip', effect: 'draw', icons: 'emoji', paper: 'plain', keys: 'flat', coin: 'gold' };
