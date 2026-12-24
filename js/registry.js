/*
 * One door to every catalogue, plus a check that they agree with each other.
 *
 * Everything the game can contain (modes, levels, skins, powers, achievements,
 * economy numbers) is data in js/config/. Code reads it from here and never
 * hard-codes a list, so growing the game means adding entries, not code.
 */
import { MODES } from './config/modes.js';
import { SLOTS, SKINS, DEFAULT_LOOK } from './config/skins.js';
import { POWERS } from './config/powers.js';
import { ECONOMY } from './config/economy.js';
import { ACHIEVEMENTS } from './config/achievements.js';
import { RULES } from './config/rules.js';
import { LEVELS, DEFAULT_LEVEL, settingsLevel } from './config/levels.js';
import { OMIKUJI } from './config/omikuji.js';
import { ALBUM, ALBUM_SLOTS, ALBUM_LOOKS, DEFAULT_ALBUM_LOOK } from './config/album.js';
import { NEWS } from './config/news.js';
import { has, missingStrings } from './i18n.js';
import { missingMergeRules, fresh } from './store.js';
import { COIN_DESIGNS } from './coin.js';

export { MODES, SLOTS, SKINS, DEFAULT_LOOK, POWERS, ECONOMY, ACHIEVEMENTS, RULES, LEVELS, DEFAULT_LEVEL, settingsLevel, OMIKUJI };
export { ALBUM, ALBUM_SLOTS, ALBUM_LOOKS, DEFAULT_ALBUM_LOOK, NEWS };

// Every look, the Points page's (skins.js) and the album shop's (album.js):
// one shape, bought and worn the same way (js/shop.js). page: where each
// slot's looks are sold, 'points' (#points) or 'album' (#album/shop).
export const LOOKS = { ...SKINS, ...ALBUM_LOOKS };
export const LOOK_SLOTS = [
  ...SLOTS.map((slot) => ({ ...slot, page: 'points' })),
  ...ALBUM_SLOTS.map((slot) => ({ ...slot, page: 'album' }))
];
export const DEFAULT_LOOKS = { ...DEFAULT_LOOK, ...DEFAULT_ALBUM_LOOK };

// Where each catalogue entry's text lives in js/i18n/*.js.
export const TEXT_KEYS = {
  mode: (id) => [`mode.${id}.name`, `mode.${id}.short`, `mode.${id}.desc`],
  level: (id) => [`level.${id}.name`, `level.${id}.desc`],
  slot: (id) => [`slot.${id}`],
  skin: (slot, id) => [`skin.${slot}.${id}`],
  power: (id) => [`power.${id}.name`, `power.${id}.desc`],
  achievement: (id) => [`achievement.${id}.name`, `achievement.${id}.desc`],
  omikuji: (id) => [`omikuji.tier.${id}.name`, `omikuji.tier.${id}.reading`, `omikuji.tier.${id}.fortune`],
  season: (id) => [`album.season.${id}`],
  piece: (name) => [`album.piece.${name}`],
  news: (id) => [`news.item.${id}.name`, `news.item.${id}.desc`, `news.item.${id}.tip`]
};

// Every scenery piece a segment can show: the picture kanji's and the
// seasons' (their names: album.piece.<name> in js/i18n/*.js).
export function albumPieces() {
  return [...new Set([...Object.values(ALBUM.picture), ...ALBUM.seasons.flatMap((s) => s.pieces)])];
}

const byId = (list) => Object.fromEntries(list.map((item) => [item.id, item]));

export const MODE = byId(MODES);
export const LEVEL = byId(LEVELS);
export const POWER = byId(POWERS);
export const ACHIEVEMENT = byId(ACHIEVEMENTS);

// The hints a player can see, hold, buy and use: every power but the
// retired ones (powers.js), in catalogue order.
export const OFFERED_POWERS = POWERS.filter((p) => !p.retired);

export function skin(slot, id) {
  return (LOOKS[slot] || []).find((item) => item.id === id) || null;
}

// Where a slot's looks are sold: 'points' or 'album'.
export const slotPage = (slot) => (LOOK_SLOTS.find((s) => s.id === slot) || {}).page || 'points';

// What the engine and the stats code implement. A catalogue entry that
// names anything else is a typo or needs code first.
export const KNOWN_EFFECTS = [
  'revealStrokes', 'revealLayout', 'revealMeaning', 'revealReading',
  'revealParts', 'eliminateParts', 'addGuesses', 'revealKanji', 'pointNear'
];
// The hint drawings js/play/hint-art.js has (ART), for powers.js art, and
// the ways an icons look can draw them (skins.js style).
// Mode seal colours (modes.js seal): tokens.js color.seal.
export const KNOWN_SEALS = ['shu', 'ai', 'matcha', 'sumi'];
// How a mode's badge moves when its card opens (modes.js sealMove).
export const KNOWN_SEAL_MOVES = ['press', 'flip', 'count'];
// What a What's new item can point at (app.js newsTargets).
export const NEWS_TARGETS = ['shrine', 'modes', 'album'];
export const KNOWN_ART = ['tally', 'split', 'book', 'arrows', 'broom', 'part', 'plus-one', 'kanji'];
export const ICON_STYLES = ['emoji', 'illustrated', 'seal', 'badge'];
export const KNOWN_STATS = [
  'wins', 'bestStreak', 'fastestWin', 'cleanWins', 'collected', 'hardWins', 'fullSetDays', 'modesWon',
  'timedWins', 'photoFinishes', 'quickStudies', 'timedRun'
];
// Marks a part can get that pay points (js/engine/score.js).
export const MARK_POINTS = ['hit', 'near', 'other'];
// What a guess can be (js/config/levels.js guess).
export const GUESS_KINDS = ['kanji', 'parts'];
// The level switches a mode's card can show (modes.js switches): the
// fields of the same names in levels.js.
export const LEVEL_SWITCHES = ['hard', 'guided'];
const UNLOCK_TYPES = ['free', 'points', 'achievement', 'owns'];
const WHEN = ['before', 'during'];

// Logs every problem to the console and returns the list. Runs at start-up,
// so a broken id shows up straight away instead of failing quietly in play.
export function validate() {
  const problems = [];
  const say = (msg) => problems.push(msg);

  const checkIds = (list, label) => {
    const seen = new Set();
    list.forEach((item) => {
      if (!item.id) say(`${label} without an id: ${JSON.stringify(item)}`);
      else if (seen.has(item.id)) say(`${label} "${item.id}" is listed twice`);
      seen.add(item.id);
    });
  };

  // Modes
  checkIds(MODES, 'mode');
  // Two modes may play one list (Reverse plays Classic's answers).
  MODES.forEach((m) => {
    if (m.length !== null && !(Number.isInteger(m.length) && m.length >= 1)) say(`mode "${m.id}" needs a length, or null`);
    if (typeof m.answers !== 'string' || !m.answers) say(`mode "${m.id}" needs answers: a list in data/game/answers.json`);
    if (typeof m.listed !== 'boolean') say(`mode "${m.id}" needs listed: true or false`);
    if (!Array.isArray(m.switches) || m.switches.some((k) => !LEVEL_SWITCHES.includes(k))) {
      say(`mode "${m.id}" needs switches: a list of ${LEVEL_SWITCHES.join(', ')}`);
    }
    if (!KNOWN_SEAL_MOVES.includes(m.sealMove)) say(`mode "${m.id}" needs sealMove: one of ${KNOWN_SEAL_MOVES.join(', ')}`);
    if (m.sealMove === 'count' && !RULES.numerals.includes(m.numeral)) say(`mode "${m.id}" counts up to its numeral, which rules.js numerals lacks`);
    if (!KNOWN_SEALS.includes(m.seal)) say(`mode "${m.id}" needs seal: one of ${KNOWN_SEALS.join(', ')}`);
    if ('meaning' in m && typeof m.meaning !== 'boolean') say(`mode "${m.id}" has meaning: it must be true or false`);
    (m.noPowers || []).forEach((id) => { if (!POWERS.some((p) => p.id === id)) say(`mode "${m.id}" names an unknown power in noPowers: "${id}"`); });
    if (!Number.isInteger(m.guesses) || m.guesses < 1) say(`mode "${m.id}" has a bad guess count`);
    if (!Number.isInteger(m.palette) || m.palette < 1) say(`mode "${m.id}" needs a palette size`);
    if (m.freeMeaning !== null && !(Number.isInteger(m.freeMeaning) && m.freeMeaning >= 0)) {
      say(`mode "${m.id}" needs freeMeaning: a guess count, or null for never`);
    }
    if (typeof m.playable !== 'boolean') say(`mode "${m.id}" needs playable: true or false`);
  });

  // Levels
  checkIds(LEVELS, 'level');
  LEVELS.forEach((l) => {
    if (!GUESS_KINDS.includes(l.guess)) say(`level "${l.id}" needs guess: ${GUESS_KINDS.join(' or ')}`);
    ['offered', 'hard', 'guided', 'order', 'places', 'realKanji', 'useHints', 'showSplit', 'countLeft', 'meanings', 'freeMeaning'].forEach((k) => {
      if (typeof l[k] !== 'boolean') say(`level "${l.id}" needs ${k}: true or false`);
    });
    if (!(l.points > 0)) say(`level "${l.id}" needs a points multiplier`);
    if (!(l.paletteScale > 0)) say(`level "${l.id}" needs a paletteScale above 0`);
  });
  if (!LEVEL[DEFAULT_LEVEL] || !LEVEL[DEFAULT_LEVEL].offered) say(`the default level "${DEFAULT_LEVEL}" isn't offered in levels.js`);
  // Every mix of a mode's switches needs exactly one offered level that
  // guesses what the mode guesses (modes.js guess, levels.js guess).
  MODES.filter((m) => m.listed).forEach((m) => {
    const guess = m.guess || 'parts';
    if (!GUESS_KINDS.includes(guess)) say(`mode "${m.id}" has guess "${guess}": it must be ${GUESS_KINDS.join(' or ')}`);
    const has = (k) => (m.switches || []).includes(k);
    [[false, false], [true, false], [false, true], [true, true]].filter(([hard, guided]) => (has('hard') || !hard) && (has('guided') || !guided)).forEach(([hard, guided]) => {
      const n = LEVELS.filter((l) => l.offered && l.guess === guess && l.hard === hard && l.guided === guided).length;
      if (n !== 1) say(`levels.js needs one offered ${guess} level with hard: ${hard}, guided: ${guided} for mode "${m.id}" (has ${n})`);
    });
  });

  // Points for marks the engine gives (js/engine/score.js MARKS).
  MARK_POINTS.forEach((mark) => {
    if (!(ECONOMY.perPart[mark] >= 0)) say(`economy.perPart.${mark} needs a number`);
  });
  if (!Array.isArray(RULES.palette.always)) say('rules.palette.always needs a list of tiles');
  if (!Array.isArray(RULES.palette.strokeKeys)) say('rules.palette.strokeKeys needs a list of tiles');
  ['miss', ...MARK_POINTS].forEach((mark) => {
    ['marks', 'marksColourBlind'].forEach((set) => {
      if (!(RULES.share && RULES.share[set] && RULES.share[set][mark])) say(`rules.share.${set}.${mark} needs a square`);
    });
  });

  // Looks: the skins and the album shop's
  LOOK_SLOTS.forEach((slot) => {
    if (!LOOKS[slot.id]) say(`slot "${slot.id}" has no looks`);
    else checkIds(LOOKS[slot.id], `${slot.id} look`);
  });
  checkIds(LOOK_SLOTS, 'look slot');
  Object.keys(LOOKS).forEach((key) => {
    if (!LOOK_SLOTS.some((slot) => slot.id === key)) say(`looks "${key}" aren't in SLOTS or ALBUM_SLOTS`);
  });
  Object.entries(LOOKS).forEach(([slot, list]) => list.forEach((item) => {
    const u = item.unlock || {};
    if (!UNLOCK_TYPES.includes(u.type)) say(`${slot} look "${item.id}" has an unknown unlock type`);
    if (u.type === 'points' && !(u.cost > 0)) say(`${slot} look "${item.id}" needs a cost`);
    if (u.type === 'owns' && !(Array.isArray(u.ids) && u.ids.length && u.ids.every((id) => (LOOKS[u.slot] || []).some((x) => x.id === id && x.unlock.type !== 'owns')))) {
      say(`${slot} look "${item.id}" needs owns: a slot and the ids of looks in it`);
    }
    if ('soon' in item && typeof item.soon !== 'boolean') say(`${slot} look "${item.id}" needs soon: true or false`);
    if ('available' in item) {
      const w = item.available || {};
      const day = (x) => typeof x === 'string' && /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x);
      if (!day(w.from) || !day(w.to)) say(`${slot} look "${item.id}" needs available: { from: 'MM-DD', to: 'MM-DD' }`);
      if (u.type !== 'points') say(`${slot} look "${item.id}" is seasonal, so it needs to be bought with points`);
    }
    if (u.type === 'achievement' && !ACHIEVEMENT[u.id]) {
      say(`${slot} look "${item.id}" unlocks with unknown achievement "${u.id}"`);
    } else if (u.type === 'achievement' && ACHIEVEMENT[u.id].retired) {
      say(`${slot} look "${item.id}" unlocks with retired achievement "${u.id}", which can't be earned`);
    }
  }));
  (SKINS.coin || []).forEach((item) => {
    if (!COIN_DESIGNS.includes(item.id)) say(`coin skin "${item.id}" has no design in js/coin.js DESIGNS`);
  });
  (SKINS.icons || []).forEach((item) => {
    if (!ICON_STYLES.includes(item.style)) say(`icons skin "${item.id}" needs style: ${ICON_STYLES.join(', ')}`);
  });
  Object.entries(DEFAULT_LOOKS).forEach(([slot, id]) => {
    const item = skin(slot, id);
    if (!item) say(`default ${slot} "${id}" doesn't exist`);
    else if (item.unlock.type !== 'free') say(`default ${slot} "${id}" isn't free`);
  });

  // Theme colours must exist in tokens.js, and every theme there needs an entry here.
  const themes = (window.TOKENS && window.TOKENS.themes) || {};
  (SKINS.theme || []).forEach((t) => {
    if (!themes[t.id]) say(`theme "${t.id}" has no colours in tokens.js`);
  });
  Object.keys(themes).forEach((id) => {
    if (!skin('theme', id)) say(`tokens.js theme "${id}" has no entry in skins.js`);
  });

  // The album (album.js): its numbers, and its looks in the save's
  // settings, where no other setting may take their place.
  if (!(Number.isInteger(ALBUM.chapter) && ALBUM.chapter >= 1)) say('album.chapter needs a whole number from 1');
  if (!['rain', 'out'].includes(ALBUM.losses)) say("album.losses needs 'rain' or 'out'");
  if (!(Number.isInteger(ALBUM.recent) && ALBUM.recent >= 1)) say('album.recent needs a whole number from 1');
  if (!ALBUM.seasons.length) say('album.seasons needs a season');
  ALBUM.seasons.forEach((season) => {
    if (!season.kanji) say(`album season "${season.id}" needs its kanji`);
    if (!skin('hat', season.hat)) say(`album season "${season.id}" wears an unknown hat "${season.hat}"`);
    if (!Array.isArray(season.pieces) || !season.pieces.length) say(`album season "${season.id}" needs pieces`);
  });
  ['won', 'lost'].forEach((how) => {
    const r = (ALBUM.reaction || {})[how] || {};
    if (!skin('pose', r.pose)) say(`album.reaction.${how} needs a pose from album.js`);
    if (!r.face) say(`album.reaction.${how} needs a face`);
  });
  (ALBUM_LOOKS.scenery || []).forEach((item) => { if (!item.set) say(`scenery look "${item.id}" needs its set, a folder in art/scenery/`); });
  const settings = fresh().settings;
  LOOK_SLOTS.forEach((slot) => {
    if (settings[slot.id] !== DEFAULT_LOOKS[slot.id]) say(`look slot "${slot.id}" clashes with another setting of that name (js/store.js fresh())`);
  });

  // Powers
  checkIds(POWERS, 'power');
  const semantic = window.TOKENS && window.TOKENS.semantic;
  const badges = semantic ? semantic.color.hint.badge : null;   // tests have no tokens
  POWERS.forEach((p) => {
    if (!KNOWN_EFFECTS.includes(p.effect)) say(`power "${p.id}" uses unknown effect "${p.effect}"`);
    if (!Array.isArray(p.when) || !p.when.length || p.when.some((w) => !WHEN.includes(w))) {
      say(`power "${p.id}" needs when: ["before"] and/or ["during"]`);
    }
    if (p.cost !== null && !(p.cost > 0)) say(`power "${p.id}" needs a cost or null`);
    if (!(p.hold >= 1)) say(`power "${p.id}" needs hold of 1 or more`);
    if (!(p.drop >= 0)) say(`power "${p.id}" needs a drop weight of 0 or more`);
    if ('retired' in p && typeof p.retired !== 'boolean') say(`power "${p.id}" needs retired: true or false`);
    if (p.retired && (p.drop || p.cost !== null)) say(`retired power "${p.id}" can't drop or be bought: drop 0, cost null`);
    if (p.art !== undefined && !KNOWN_ART.includes(p.art)) say(`power "${p.id}" uses unknown art "${p.art}"`);
    if (!p.retired && !p.art) say(`power "${p.id}" needs art: its drawing in js/play/hint-art.js`);
    if (p.art && (badges ? !badges[p.badge] : typeof p.badge !== 'string')) say(`power "${p.id}" needs badge: a colour in tokens.js hint.badge`);
    if (p.becomes && (!p.retired || !POWER[p.becomes.id] || POWER[p.becomes.id].retired || !(p.becomes.n >= 1))) {
      say(`power "${p.id}" becomes: only a retired power becomes n (1 or more) of a power still offered`);
    }
  });
  const retired = (id) => !!(POWER[id] && POWER[id].retired);

  // Achievements and rewards
  checkIds(ACHIEVEMENTS, 'achievement');
  ACHIEVEMENTS.forEach((a) => {
    if (!KNOWN_STATS.includes(a.test && a.test.stat)) say(`achievement "${a.id}" tests unknown stat`);
    if (a.reward && a.reward.power && !POWER[a.reward.power]) {
      say(`achievement "${a.id}" rewards unknown power "${a.reward.power}"`);
    }
    if (a.reward && retired(a.reward.power)) say(`achievement "${a.id}" rewards retired power "${a.reward.power}"`);
    if (a.reward && a.reward.points !== undefined && !(a.reward.points > 0)) say(`achievement "${a.id}" needs reward points above 0`);
    if ('retired' in a && typeof a.retired !== 'boolean') say(`achievement "${a.id}" needs retired: true or false`);
    [a.mode, ...(a.needs || [])].filter((id) => id !== undefined).forEach((id) => {
      if (!MODE[id]) say(`achievement "${a.id}" names unknown mode "${id}"`);
    });
  });
  if (!(ECONOMY.startingPoints >= 0)) say('economy.startingPoints needs a number');
  ['chanceOnPerfect', 'perfectShare'].forEach((k) => {
    if (!(ECONOMY.drops[k] >= 0 && ECONOMY.drops[k] <= 1)) say(`economy.drops.${k} needs a number from 0 to 1`);
  });
  if (typeof ECONOMY.drops.afterHints !== 'boolean') say('economy.drops.afterHints needs true or false');
  ['base', 'perUnusedGuess', 'perUnusedGuessHinted'].forEach((k) => {
    if (!(ECONOMY.solve[k] >= 0)) say(`economy.solve.${k} needs a number from 0`);
  });
  ECONOMY.streakRewards.forEach((r) => {
    if (r.power && !POWER[r.power]) say(`streak reward at ${r.wins} wins gives unknown power "${r.power}"`);
    if (retired(r.power)) say(`streak reward at ${r.wins} wins gives retired power "${r.power}"`);
  });

  // Omikuji
  checkIds(OMIKUJI.tiers, 'omikuji tier');
  if (typeof OMIKUJI.on !== 'boolean') say('omikuji.on needs true or false');
  if (!(OMIKUJI.price > 0)) say('omikuji.price needs a number above 0');
  if (OMIKUJI.dailyCap !== null && !(Number.isInteger(OMIKUJI.dailyCap) && OMIKUJI.dailyCap >= 1)) say('omikuji.dailyCap needs a whole number from 1, or null');
  if (!(Number.isInteger(OMIKUJI.sticks) && OMIKUJI.sticks >= 1)) say('omikuji.sticks needs a whole number from 1');
  if (!(OMIKUJI.fullHint >= 0)) say('omikuji.fullHint needs a number from 0');
  if (!Array.isArray(OMIKUJI.shakes) || !OMIKUJI.shakes.length) say('omikuji.shakes needs at least one shake');
  if (typeof OMIKUJI.card !== 'boolean') say('omikuji.card needs true or false');
  OMIKUJI.tiers.forEach((tier) => {
    const prize = tier.prize || {};
    if (!(tier.odds > 0)) say(`omikuji tier "${tier.id}" needs odds above 0`);
    if (prize.look && !['dearest', 'any'].includes(prize.look)) say(`omikuji tier "${tier.id}" needs look: 'dearest' or 'any'`);
    if (prize.look && !(tier.noLook >= 0)) say(`omikuji tier "${tier.id}" gives a look, so it needs noLook: points when every look is owned`);
    // An amount is a number or [least, most], least first.
    const span = (v) => (Array.isArray(v) ? v : [v, v]);
    const ordered = (v, ok, okLeast = ok) => { const [a, b] = span(v); return okLeast(a) && ok(b) && a <= b && (!Array.isArray(v) || v.length === 2); };
    // A range of hints may start at 0 (sometimes none); a single number can't.
    if ('hints' in prize && !ordered(prize.hints, (n) => Number.isInteger(n) && n >= 1,
      (n) => Number.isInteger(n) && n >= (Array.isArray(prize.hints) ? 0 : 1))) say(`omikuji tier "${tier.id}" needs hints: a whole number from 1, or [least, most] from 0`);
    if ('pts' in prize && !ordered(prize.pts, (n) => n > 0)) say(`omikuji tier "${tier.id}" needs pts above 0, or [least, most]`);
    if (Array.isArray(prize.pts) && (prize.pts[1] - prize.pts[0]) % (OMIKUJI.ptsStep || 1)) say(`omikuji tier "${tier.id}": pts range needs to step evenly by ptsStep`);
  });
  const guarantee = OMIKUJI.guarantee || {};
  if (!OMIKUJI.tiers.some((tier) => tier.id === guarantee.tier)) say(`omikuji.guarantee.tier "${guarantee.tier}" isn't a tier`);
  if (!(Number.isInteger(guarantee.every) && guarantee.every >= 1)) say('omikuji.guarantee.every needs a whole number from 1');

  // What's new: ids once each, and targets the tour knows.
  checkIds(NEWS, 'news entry');
  NEWS.forEach((news) => {
    checkIds(news.items || [], `news "${news.id}" item`);
    (news.items || []).forEach((item) => {
      if (!NEWS_TARGETS.includes(item.target)) say(`news item "${item.id}" has an unknown target "${item.target}"`);
      (item.modes || []).forEach((id) => { if (!MODES.some((m) => m.id === id)) say(`news item "${item.id}" names an unknown mode "${id}"`); });
    });
  });

  // Text: every catalogue entry needs its English text, and every other
  // language needs every English key.
  const needText = [
    ...MODES.flatMap((m) => TEXT_KEYS.mode(m.id)),
    ...LEVELS.flatMap((l) => TEXT_KEYS.level(l.id)),
    ...LOOK_SLOTS.flatMap((s) => TEXT_KEYS.slot(s.id)),
    ...Object.entries(LOOKS).flatMap(([slot, list]) => list.flatMap((item) => TEXT_KEYS.skin(slot, item.id))),
    ...ALBUM.seasons.flatMap((season) => TEXT_KEYS.season(season.id)),
    ...albumPieces().flatMap((name) => TEXT_KEYS.piece(name)),
    ...POWERS.flatMap((p) => TEXT_KEYS.power(p.id)),
    ...ACHIEVEMENTS.flatMap((a) => TEXT_KEYS.achievement(a.id)),
    ...OMIKUJI.tiers.flatMap((tier) => TEXT_KEYS.omikuji(tier.id)),
    ...NEWS.flatMap((news) => [`news.entry.${news.id}`, ...news.items.flatMap((item) => TEXT_KEYS.news(item.id))])
  ];
  needText.forEach((key) => { if (!has('en', key)) say(`no English text for ${key} in js/i18n/en.js`); });
  missingStrings().forEach((gap) => say(`missing translation ${gap}`));

  // The save: moving devices needs a merge rule for every key.
  missingMergeRules().forEach((key) => say(`save key "${key}" has no merge rule in MERGE (js/store.js)`));

  problems.forEach((msg) => console.warn('[kanjiru config]', msg));
  return problems;
}
