/*
 * Buying with points: hints and locked looks. The Points page (js/points.js)
 * sells both; the album's shop (js/album/shop.js) sells the album's looks
 * (js/config/album.js), which work as the Points page's do; in a game, the sheet of a hint you don't hold sells one too
 * (js/play/hints.js). Every purchase there takes two taps: Buy, then the
 * confirm that names the price and what's left.
 *
 * Every price, hold limit and unlock is in js/config/ (powers.js, skins.js).
 * A purchase is a ledger entry (js/ledger.js); a skin bought also goes into
 * save.unlocked.
 *
 * Omikuji (the shrine, js/shrine.js) is bought here too: a draw is one
 * ledger entry, its price less what it won (rules in js/omikuji.js,
 * numbers in js/config/omikuji.js).
 *
 *   isUnlocked(slot, item)
 *   inSeason(item, date), onShelf(slot, item)
 *   powerOffer(id), buyPower(id)
 *   skinOffer(slot, item), buySkin(slot, id)
 *   omikujiOffer(), drawOmikuji()
 */
import { POWER, OFFERED_POWERS, SKINS, LOOKS, OMIKUJI, ALBUM_LOOKS } from './registry.js';
import * as store from './store.js';
import { today } from './ledger.js';
import * as omikuji from './omikuji.js';

// Free, bought, unlocked by an achievement the save has, or (owns) by
// owning every look it names (the album's By season hat).
export function isUnlocked(slot, item, save = store.get()) {
  const u = item.unlock;
  return u.type === 'free'
    || (save.unlocked[slot] || []).includes(item.id)
    || (u.type === 'achievement' && !!save.achievements[u.id])
    || (u.type === 'owns' && u.ids.every((id) => {
      const other = (LOOKS[u.slot] || []).find((x) => x.id === id);
      return !!other && other.unlock.type !== 'owns' && isUnlocked(u.slot, other, save);
    }));
}

// Whether a seasonal look (skins.js available) is in season on a day
// ('YYYY-MM-DD', the player's own); a look with no window always is. A
// window may cross the new year: '12-20' to '01-15'.
export function inSeason(item, date = today()) {
  const w = item.available;
  if (!w) return true;
  const day = String(date).slice(5);
  return w.from <= w.to ? (day >= w.from && day <= w.to) : (day >= w.from || day <= w.to);
}

// Whether the Points page shows a look: one owned always; one out of
// season leaves the shop, unless debug mode is on (for testing).
export function onShelf(slot, item, save = store.get(), date = today()) {
  return isUnlocked(slot, item, save) || inSeason(item, date) || !!save.settings.debug;
}

// Whether a power can be bought now: { cost, held, have, why, need }.
//   why   null (it can), 'not-for-sale' (earned only), 'full' (held at its
//         limit) or 'short' (need: the points still missing)
export function powerOffer(id, save = store.get()) {
  const p = POWER[id];
  const held = store.held(save)[id] || 0;
  const have = store.points(save);
  const out = { cost: p.cost, held, have, why: null, need: 0 };
  if (p.cost === null) out.why = 'not-for-sale';
  else if (held >= p.hold) out.why = 'full';
  else if (have < p.cost) { out.why = 'short'; out.need = p.cost - have; }
  return out;
}

// Whether a skin can be bought now: { cost, owned, have, why, need }.
//   why   null, 'owned', 'achievement' (earned, not bought), 'owns' (comes
//         with other looks), 'soon' (not built yet), 'season' (out of
//         season, and debug mode off) or 'short'
export function skinOffer(slot, item, save = store.get(), date = today()) {
  const have = store.points(save);
  const out = { cost: item.unlock.cost || 0, owned: isUnlocked(slot, item, save), have, why: null, need: 0 };
  if (out.owned) out.why = 'owned';
  else if (item.unlock.type === 'owns') out.why = 'owns';
  else if (item.unlock.type !== 'points') out.why = 'achievement';
  else if (item.soon) out.why = 'soon';
  else if (!inSeason(item, date) && !save.settings.debug) out.why = 'season';
  else if (have < out.cost) { out.why = 'short'; out.need = out.cost - have; }
  return out;
}

// Buys one of a power: the ledger entry, or null when it can't be bought.
export function buyPower(id) {
  if (powerOffer(id).why) return null;
  let entry = null;
  store.update((s) => { entry = store.enter(s, 'buy', { pts: -POWER[id].cost, hints: { [id]: 1 }, what: id }); });
  return entry;
}

export function buySkin(slot, id) {
  const item = (LOOKS[slot] || []).find((x) => x.id === id);
  if (!item || skinOffer(slot, item).why) return null;
  let entry = null;
  store.update((s) => {
    entry = store.enter(s, 'buy', { pts: -item.unlock.cost, what: `${slot}/${id}` });
    s.unlocked[slot] = [...new Set([...(s.unlocked[slot] || []), id])];
  });
  return entry;
}

// ── New looks ────────────────────────────────────────────────────────

// Puts a look on, and remembers it was tried (save.tried), so it isn't New.
export function wear(slot, id) {
  store.update((s) => {
    s.settings[slot] = id;
    s.tried = s.tried && typeof s.tried === 'object' ? s.tried : {};
    s.tried[slot] = [...new Set([...(s.tried[slot] || []), id])];
  });
}

// A look is New when it's owned but never put on: bought, won at the
// shrine or earned, not a free one.
export function isNew(slot, item, save = store.get()) {
  if (item.unlock.type === 'free' || item.soon || !isUnlocked(slot, item, save)) return false;
  if (save.settings[slot] === item.id) return false;
  return !((save.tried || {})[slot] || []).includes(item.id);
}

// Whether any look is New: the Points page's (the header's points show a
// dot), or with album, the album shop's (a dot on the album's card).
export function anyNew(save = store.get(), album = false) {
  return Object.entries(album ? ALBUM_LOOKS : SKINS).some(([slot, list]) => list.some((item) => isNew(slot, item, save)));
}

// ── Omikuji ──────────────────────────────────────────────────────────

// The looks a draw may give: those the shops sell now (points to buy,
// built, in season) that the save doesn't own, the album's too (the user
// agreed, 2026-12-20). Debug mode doesn't widen it, so a test draw gives
// what a player's would.
export function omikujiLooks(save = store.get(), date = today()) {
  return Object.entries(LOOKS).flatMap(([slot, list]) => list
    .filter((item) => item.unlock.type === 'points' && !item.soon && inSeason(item, date) && !isUnlocked(slot, item, save))
    .map((item) => ({ slot, id: item.id, cost: item.unlock.cost })));
}

// The hints a draw may give: those on sale, with the room left under each
// one's hold limit.
export function omikujiHints(save = store.get()) {
  const held = store.held(save);
  return OFFERED_POWERS.filter((p) => p.cost !== null)
    .map((p) => ({ id: p.id, cost: p.cost, drop: p.drop, room: p.hold - (held[p.id] || 0) }));
}

// Whether a draw can be made now: { price, have, why, need, free }
// (js/omikuji.js drawOffer(): why null, 'off', 'cap' or 'short'). In
// debug mode draws are free and unlimited, to test (the user asked,
// 2026-12-18): the price is 0 and the daily cap doesn't count.
export function omikujiOffer(save = store.get(), date = today()) {
  const have = store.points(save);
  if (save.settings.debug && OMIKUJI.on) return { price: 0, have, why: null, need: 0, free: true };
  return { price: OMIKUJI.price, have, free: false, ...omikuji.drawOffer(OMIKUJI, { points: have, ledger: save.ledger, date }) };
}

// A draw: the ledger entry (the price less what it won), a look won into
// save.unlocked. Returns js/omikuji.js draw()'s result with the entry's
// id, or null when no draw can be made.
export function drawOmikuji({ rng = Math.random, now = Date.now() } = {}) {
  const offer = omikujiOffer();
  if (offer.why) return null;
  const config = offer.free ? { ...OMIKUJI, price: 0 } : OMIKUJI;
  let result = null;
  store.update((s) => {
    result = omikuji.draw(config, { ledger: s.ledger, looks: omikujiLooks(s), hints: omikujiHints(s), rng });
    const look = result.look ? `${result.look.slot}/${result.look.id}` : null;
    // free: a debug draw, which cost nothing (what it won is entry.pts).
    const details = { stick: result.stick, time: now };
    if (offer.free) details.free = true;
    if (look) details.look = look;
    if (result.turned.length) details.turned = result.turned;
    result.entry = store.enter(s, 'omikuji', { pts: result.pts, hints: result.hints, what: result.tier, draw: details });
    if (result.look) {
      const { slot, id } = result.look;
      s.unlocked[slot] = [...new Set([...(s.unlocked[slot] || []), id])];
    }
  });
  return result;
}
