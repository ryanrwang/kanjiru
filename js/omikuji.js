/*
 * Omikuji's rules: the draw, the guarantee and the average return, from
 * the numbers in js/config/omikuji.js (docs/DESIGN.md, "Shop, modes and
 * album"). The shop (js/shop.js drawOmikuji()) writes a draw to the save;
 * the shrine (js/shrine.js) shows it.
 *
 * A draw is a ledger entry (js/ledger.js) with why 'omikuji':
 *   { why: 'omikuji', at, pts, hints?, what: tierId,
 *     draw: { stick, time, look?, turned? } }
 *   pts     what it won less the price (below 0 when it won less)
 *   hints   hints won
 *   draw    stick: its number; time: when (ms), which orders the draws for
 *           the guarantee; look: 'slot/id' won (also in save.unlocked);
 *           turned: what turned into points, [{ kind: 'look' | 'hint', id?, pts }]
 * So merging two devices joins their draws like any entry, and never draws
 * again.
 *
 * Pure: no storage and no page, so node --test runs it. What's on offer is
 * passed in:
 *   looks   [{ slot, id, cost }]   the looks a draw may give: on sale now
 *           and not owned (js/shop.js omikujiLooks())
 *   hints   [{ id, cost, drop, room }]   the hints on sale; room: how many
 *           more can be held
 */

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Every draw in a ledger, oldest first: { id, ...entry }.
export function drawsOf(ledger) {
  return Object.entries(isObject(ledger) ? ledger : {})
    .filter(([, e]) => isObject(e) && e.why === 'omikuji')
    .map(([id, e]) => ({ id, ...e }))
    .sort((a, b) => (timeOf(a) - timeOf(b)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

const timeOf = (e) => (isObject(e.draw) ? Number(e.draw.time) || 0 : 0);

// A tier's place, 0 the best; a tier the config doesn't know counts as the worst.
function rank(config, id) {
  const i = config.tiers.findIndex((tier) => tier.id === id);
  return i < 0 ? config.tiers.length : i;
}

// Draws since the last one of the guarantee's tier or better.
export function sinceGood(config, ledger) {
  const bar = rank(config, config.guarantee.tier);
  const draws = drawsOf(ledger);
  let n = 0;
  for (let i = draws.length - 1; i >= 0 && rank(config, draws[i].what) > bar; i -= 1) n += 1;
  return n;
}

// Whether the next draw is sure to be the guarantee's tier or better.
export function guaranteed(config, ledger) {
  return sinceGood(config, ledger) >= config.guarantee.every - 1;
}

// How many draws until the guarantee: 1 means the next.
export function untilGuarantee(config, ledger) {
  return Math.max(1, config.guarantee.every - sinceGood(config, ledger));
}

// Draws made on a day ('YYYY-MM-DD').
export function drawnOn(ledger, date) {
  return drawsOf(ledger).filter((e) => e.at === date).length;
}

// Whether a draw can be made: null, or why not: 'off', 'cap' (the day's
// draws are used up) or 'short' (need: the points still missing).
export function drawOffer(config, { points, ledger, date }) {
  if (!config.on) return { why: 'off', need: 0 };
  if (config.dailyCap !== null && drawnOn(ledger, date) >= config.dailyCap) return { why: 'cap', need: 0 };
  if (points < config.price) return { why: 'short', need: config.price - points };
  return { why: null, need: 0 };
}

// The tiers as shares of 1, for the table on the shrine.
export function oddsOf(config) {
  const total = config.tiers.reduce((a, tier) => a + tier.odds, 0) || 1;
  return config.tiers.map((tier) => ({ id: tier.id, share: tier.odds / total }));
}

function pickWeighted(list, weight, rng) {
  const total = list.reduce((a, x) => a + weight(x), 0);
  if (!(total > 0)) return list[Math.floor(rng() * list.length)] || null;
  let at = rng() * total;
  for (const x of list) {
    at -= weight(x);
    if (at < 0) return x;
  }
  return list[list.length - 1] || null;
}

// The tiers a draw picks from: all, or with the guarantee due, only those
// at its tier or better.
function tiersFor(config, forced) {
  if (!forced) return config.tiers;
  const bar = rank(config, config.guarantee.tier);
  return config.tiers.filter((tier, i) => i <= bar);
}

// A prize amount as [least, most]: a number is both; none is [0, 0].
export function spanOf(amount) {
  if (Array.isArray(amount)) return [Number(amount[0]) || 0, Number(amount[1]) || 0];
  const n = Number(amount) || 0;
  return [n, n];
}

// An amount rolled from its span, evenly, in steps (whole hints: 1).
function roll(amount, step, rng) {
  const [least, most] = spanOf(amount);
  if (most <= least) return least;
  return least + step * Math.floor(rng() * (Math.floor((most - least) / step) + 1));
}

// The middle of a span: what it pays on average (its steps are even).
const middle = (amount) => { const [a, b] = spanOf(amount); return (a + b) / 2; };

// A draw: { tier, stick, pts, won, hints, look, turned, forced }
//   pts    the ledger entry's points: won less the price
//   won    points won (the prize's, and what turned into points)
//   hints  { [powerId]: n } won; look: { slot, id } won, or null
//   turned what turned into points: [{ kind: 'look' } | { kind: 'hint', id }, pts]
// rng: a function giving numbers from 0 up to 1 (Math.random by default).
export function draw(config, { ledger, looks = [], hints = [], rng = Math.random }) {
  const forced = guaranteed(config, ledger);
  const tier = pickWeighted(tiersFor(config, forced), (x) => x.odds, rng);
  const stick = 1 + Math.floor(rng() * config.sticks);
  const prize = tier.prize || {};
  let won = roll(prize.pts, config.ptsStep || 1, rng);
  const many = roll(prize.hints, 1, rng);
  const gained = {};
  const turned = [];
  let look = null;

  if (prize.look) {
    if (!looks.length) {
      won += tier.noLook;
      turned.push({ kind: 'look', pts: tier.noLook });
    } else if (prize.look === 'dearest') {
      const top = Math.max(...looks.map((x) => x.cost));
      const dearest = looks.filter((x) => x.cost === top);
      look = dearest[Math.floor(rng() * dearest.length)];
    } else {
      look = looks[Math.floor(rng() * looks.length)];
    }
  }

  const room = Object.fromEntries(hints.map((h) => [h.id, h.room]));
  for (let i = 0; i < many && hints.length; i += 1) {
    const h = pickWeighted(hints, (x) => x.drop, rng);
    if (room[h.id] > 0) {
      gained[h.id] = (gained[h.id] || 0) + 1;
      room[h.id] -= 1;
    } else {
      const pts = Math.round(h.cost * config.fullHint);
      won += pts;
      turned.push({ kind: 'hint', id: h.id, pts });
    }
  }

  return {
    tier: tier.id, stick, forced,
    pts: won - config.price, won,
    hints: gained,
    look: look ? { slot: look.slot, id: look.id } : null,
    turned
  };
}

// What one tier's prize is worth on average, in points: a look at its
// price, a hint at its price (or what it turns into, held at its limit).
function tierValue(config, tier, { looks, hints }) {
  const prize = tier.prize || {};
  let value = middle(prize.pts);
  if (prize.look) {
    if (!looks.length) value += tier.noLook;
    else if (prize.look === 'dearest') value += Math.max(...looks.map((x) => x.cost));
    else value += looks.reduce((a, x) => a + x.cost, 0) / looks.length;
  }
  if (prize.hints && hints.length) {
    const total = hints.reduce((a, h) => a + h.drop, 0);
    const weight = (h) => (total > 0 ? h.drop / total : 1 / hints.length);
    const each = hints.reduce((a, h) => a + weight(h) * (h.room > 0 ? h.cost : Math.round(h.cost * config.fullHint)), 0);
    value += each * middle(prize.hints);
  }
  return value;
}

// The average a draw gives back, in points, over many draws with what's
// owned held as it is, the guarantee included. Draws run in cycles that
// end at a good draw (the guarantee's tier or better): each draw of a cycle
// is an ordinary one, but the last of a cycle that reaches `every` draws,
// which is forced.
export function averageReturn(config, offer) {
  const odds = oddsOf(config);
  const value = config.tiers.map((tier) => tierValue(config, tier, offer));
  const bar = rank(config, config.guarantee.tier);
  const good = odds.reduce((a, o, i) => a + (i <= bar ? o.share : 0), 0);
  const ordinary = odds.reduce((a, o, i) => a + o.share * value[i], 0);
  const forcedValue = good > 0 ? odds.reduce((a, o, i) => a + (i <= bar ? o.share * value[i] : 0), 0) / good : ordinary;
  const miss = 1 - good;
  const every = config.guarantee.every;
  let length = 0;
  for (let k = 0; k < every; k += 1) length += miss ** k;
  const forced = miss ** (every - 1);
  return ((length - forced) * ordinary + forced * forcedValue) / length;
}

// A number as kanji numerals, for the stick (1–9999): 27 → 二十七.
const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const UNITS = [['千', 1000], ['百', 100], ['十', 10]];
export function kanjiNumber(n) {
  let left = Math.floor(n);
  let out = '';
  UNITS.forEach(([unit, size]) => {
    const d = Math.floor(left / size);
    if (d) out += (d > 1 ? DIGITS[d] : '') + unit;
    left %= size;
  });
  return out + DIGITS[left] || '〇';
}
