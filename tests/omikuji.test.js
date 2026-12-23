/*
 * Omikuji (js/omikuji.js, js/config/omikuji.js, js/shop.js): the average
 * return stays under the price, the guarantee comes from the ledger,
 * duplicates and full hints turn into points, a merge never draws again,
 * and seasonal looks leave the shop out of season. The numbers are the
 * real catalogue's, read here, never written out.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OMIKUJI, SKINS, LOOKS, OFFERED_POWERS, POWER } from '../js/registry.js';
import * as omikuji from '../js/omikuji.js';
import * as ledger from '../js/ledger.js';
import { fresh, mergeSaves, points, held, get, update, enter, readSave } from '../js/store.js';
import { inSeason, onShelf, skinOffer, omikujiLooks, omikujiHints, omikujiOffer, drawOmikuji, wear, isNew, anyNew } from '../js/shop.js';

const clone = (x) => JSON.parse(JSON.stringify(x));

// A seeded rng (mulberry32), so a run of draws is the same every time.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

// Every look a draw could give (on sale for points: the Points page's and
// the album's, step 10.3), and every hint on sale.
const ALL_LOOKS = Object.entries(LOOKS).flatMap(([slot, list]) => list
  .filter((item) => item.unlock.type === 'points' && !item.soon)
  .map((item) => ({ slot, id: item.id, cost: item.unlock.cost })));
const HINTS = OFFERED_POWERS.filter((p) => p.cost !== null).map((p) => ({ id: p.id, cost: p.cost, drop: p.drop, room: p.hold }));
const FULL = HINTS.map((h) => ({ ...h, room: 0 }));

const rank = (id) => OMIKUJI.tiers.findIndex((tier) => tier.id === id);
const bar = rank(OMIKUJI.guarantee.tier);

// A ledger of draws of these tiers, in this order.
function drawn(tiers, start = 1000) {
  const book = {};
  tiers.forEach((tier, i) => ledger.add(book, 'omikuji', { pts: -OMIKUJI.price, what: tier, draw: { stick: 1, time: start + i } }));
  return book;
}
const goodTier = OMIKUJI.tiers[bar].id;
const missTier = OMIKUJI.tiers[OMIKUJI.tiers.length - 1].id;

test('the average return stays under the price, owning nothing or everything', () => {
  const nothing = omikuji.averageReturn(OMIKUJI, { looks: ALL_LOOKS, hints: HINTS });
  const everything = omikuji.averageReturn(OMIKUJI, { looks: [], hints: FULL });
  assert.ok(nothing < OMIKUJI.price, `owning nothing: ${nothing}`);
  assert.ok(everything < OMIKUJI.price, `owning everything: ${everything}`);
  // And it's worth drawing: about three quarters back (docs/DESIGN.md).
  assert.ok(nothing > OMIKUJI.price / 2 && everything > OMIKUJI.price / 2);
});

test('the average return stays under the price whatever looks are owned', () => {
  const rng = seeded(7);
  for (let i = 0; i < 200; i += 1) {
    const looks = ALL_LOOKS.filter(() => rng() < 0.5);
    const hints = HINTS.map((h) => ({ ...h, room: rng() < 0.5 ? 0 : h.room }));
    assert.ok(omikuji.averageReturn(OMIKUJI, { looks, hints }) < OMIKUJI.price);
  }
});

test('many draws give back what averageReturn says, the guarantee included', () => {
  const rng = seeded(42);
  // The ledger holds only the draws since the last good one: all the
  // guarantee looks at. Sorting every draw so far, each time, took minutes.
  let book = {};
  const n = 20000;
  let won = 0;
  for (let i = 0; i < n; i += 1) {
    const r = omikuji.draw(OMIKUJI, { ledger: book, looks: [], hints: FULL, rng });
    won += r.won;
    if (rank(r.tier) <= bar) book = {};
    ledger.add(book, 'omikuji', { pts: r.pts, what: r.tier, draw: { stick: r.stick, time: i } });
  }
  const expected = omikuji.averageReturn(OMIKUJI, { looks: [], hints: FULL });
  assert.ok(Math.abs(won / n - expected) < expected * 0.03, `${won / n} vs ${expected}`);
});

test('the guarantee: after every − 1 draws below its tier, the next is that tier or better', () => {
  const misses = Array(OMIKUJI.guarantee.every - 1).fill(missTier);
  assert.equal(omikuji.guaranteed(OMIKUJI, drawn(misses.slice(1))), false);
  const due = drawn(misses);
  assert.equal(omikuji.guaranteed(OMIKUJI, due), true);
  assert.equal(omikuji.untilGuarantee(OMIKUJI, due), 1);
  // An rng that would pick the worst tier every time still can't.
  for (const r of [0, 0.5, 0.999]) {
    const result = omikuji.draw(OMIKUJI, { ledger: due, looks: ALL_LOOKS, hints: HINTS, rng: () => r });
    assert.ok(rank(result.tier) <= bar, result.tier);
    assert.equal(result.forced, true);
  }
  // A good draw starts the count again.
  assert.equal(omikuji.sinceGood(OMIKUJI, drawn([...misses, goodTier])), 0);
  assert.equal(omikuji.sinceGood(OMIKUJI, drawn([goodTier, missTier, missTier])), 2);
});

test('the guarantee counts draws in the order they were made, not the order stored', () => {
  const book = {};
  // Stored newest first: a good draw made last, misses made before it.
  ledger.add(book, 'omikuji', { what: goodTier, draw: { time: 50 } });
  for (let i = 0; i < OMIKUJI.guarantee.every; i += 1) ledger.add(book, 'omikuji', { what: missTier, draw: { time: i } });
  assert.equal(omikuji.sinceGood(OMIKUJI, book), 0);
});

test('a look tier gives a look not owned; with every look owned, points instead', () => {
  const dearest = OMIKUJI.tiers.find((tier) => tier.prize.look === 'dearest');
  const pick = () => 0;   // the first tier each time, and the first of anything
  const top = Math.max(...ALL_LOOKS.map((x) => x.cost));
  const only = { ...OMIKUJI, tiers: [dearest] };
  const r = omikuji.draw(only, { ledger: {}, looks: ALL_LOOKS, hints: HINTS, rng: pick });
  assert.equal(ALL_LOOKS.find((x) => x.slot === r.look.slot && x.id === r.look.id).cost, top);
  const least = omikuji.spanOf(dearest.prize.pts)[0];   // rng 0 rolls the least
  assert.equal(r.won, least);
  const none = omikuji.draw(only, { ledger: {}, looks: [], hints: HINTS, rng: pick });
  assert.equal(none.look, null);
  assert.equal(none.won, least + dearest.noLook);
  assert.deepEqual(none.turned, [{ kind: 'look', pts: dearest.noLook }]);
  assert.equal(none.pts, none.won - OMIKUJI.price);
});

test('a hint held at its limit turns into points', () => {
  const most = (tier) => omikuji.spanOf(tier.prize.hints)[1];
  const hintTier = OMIKUJI.tiers.reduce((a, tier) => (most(tier) > most(a) ? tier : a));
  const only = { ...OMIKUJI, tiers: [hintTier] };
  const one = [HINTS[0]];
  // rng near 1 rolls the most of every range.
  const r = omikuji.draw(only, { ledger: {}, looks: [], hints: [{ ...one[0], room: 1 }], rng: () => 0.999 });
  // One fits, the rest turn into points.
  assert.equal(r.hints[one[0].id], 1);
  const extra = omikuji.spanOf(hintTier.prize.hints)[1] - 1;
  assert.equal(r.turned.length, extra);
  assert.equal(r.won, omikuji.spanOf(hintTier.prize.pts)[1] + extra * Math.round(one[0].cost * OMIKUJI.fullHint));
});

test('a range rolls evenly in its steps, from its least to its most', () => {
  const tier = { id: 'test', odds: 1, prize: { pts: [100, 300], hints: [1, 3] } };
  const only = { ...OMIKUJI, tiers: [tier], ptsStep: 50 };
  const seen = new Set();
  const counts = new Set();
  for (let i = 0; i < 200; i += 1) {
    const r = omikuji.draw(only, { ledger: {}, looks: [], hints: HINTS.map((h) => ({ ...h, room: 99 })), rng: Math.random });
    seen.add(r.won);
    counts.add(Object.values(r.hints).reduce((a, n) => a + n, 0));
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), [100, 150, 200, 250, 300]);
  assert.deepEqual([...counts].sort(), [1, 2, 3]);
});

test('a range of hints from 0 sometimes gives none', () => {
  const tier = { id: 'test', odds: 1, prize: { hints: [0, 1] } };
  const only = { ...OMIKUJI, tiers: [tier] };
  const hints = HINTS.map((h) => ({ ...h, room: 99 }));
  const count = (rng) => Object.values(omikuji.draw(only, { ledger: {}, looks: [], hints, rng }).hints).reduce((a, n) => a + n, 0);
  assert.equal(count(() => 0), 0);
  assert.equal(count(() => 0.999), 1);
});

test('drawOffer: off, a daily cap, and short of points', () => {
  const date = '2026-12-18';
  assert.equal(omikuji.drawOffer(OMIKUJI, { points: OMIKUJI.price, ledger: {}, date }).why, null);
  assert.deepEqual(omikuji.drawOffer(OMIKUJI, { points: OMIKUJI.price - 1, ledger: {}, date }), { why: 'short', need: 1 });
  assert.equal(omikuji.drawOffer({ ...OMIKUJI, on: false }, { points: 1e6, ledger: {}, date }).why, 'off');
  const book = {};
  ledger.add(book, 'omikuji', { what: missTier, at: date, draw: { time: 1 } });
  ledger.add(book, 'omikuji', { what: missTier, at: '2026-12-17', draw: { time: 0 } });
  assert.equal(omikuji.drawOffer({ ...OMIKUJI, dailyCap: 1 }, { points: 1e6, ledger: book, date }).why, 'cap');
  assert.equal(omikuji.drawOffer({ ...OMIKUJI, dailyCap: 2 }, { points: 1e6, ledger: book, date }).why, null);
});

test('a draw through the shop: one ledger entry, the look into unlocked', () => {
  update((s) => { Object.assign(s, fresh()); enter(s, 'debug', { pts: 5000 }); });
  const before = points();
  // The first tier (a look) every time.
  const r = drawOmikuji({ rng: () => 0, now: 123 });
  const save = get();
  const entries = Object.values(save.ledger).filter((e) => e.why === 'omikuji');
  assert.equal(entries.length, 1);
  assert.equal(entries[0].what, r.tier);
  assert.equal(entries[0].draw.time, 123);
  assert.equal(entries[0].draw.look, `${r.look.slot}/${r.look.id}`);
  assert.ok(save.unlocked[r.look.slot].includes(r.look.id));
  assert.equal(points(), before + r.pts);
  // The look won is no longer a prize.
  assert.ok(!omikujiLooks().some((x) => x.slot === r.look.slot && x.id === r.look.id));
  // Short of points: no draw.
  update((s) => { Object.assign(s, fresh()); });
  assert.equal(omikujiOffer().why, 'short');
  assert.equal(drawOmikuji(), null);
});

test('omikujiHints: the room left under each hold limit', () => {
  const save = fresh();
  const p = HINTS[0];
  ledger.add(save.ledger, 'buy', { hints: { [p.id]: POWER[p.id].hold } });
  const hints = omikujiHints(save);
  assert.equal(hints.find((h) => h.id === p.id).room, 0);
  assert.equal(hints.find((h) => h.id === HINTS[1].id).room, HINTS[1].room);
  assert.deepEqual(held(save), { [p.id]: POWER[p.id].hold });
});

test('a merge keeps both devices\' draws once each, and never draws again', () => {
  const a = fresh();
  const b = fresh();
  ledger.add(a.ledger, 'debug', { pts: 2000 });
  ledger.add(b.ledger, 'debug', { pts: 2000 });
  const look = ALL_LOOKS[0];
  ledger.add(a.ledger, 'omikuji', { pts: -100, what: goodTier, draw: { stick: 3, time: 10, look: `${look.slot}/${look.id}` } });
  a.unlocked[look.slot] = [look.id];
  ledger.add(b.ledger, 'omikuji', { pts: -350, what: missTier, draw: { stick: 9, time: 20 } });
  const once = mergeSaves(a, b);
  const twice = mergeSaves(once, clone(b));
  const draws = omikuji.drawsOf(twice.ledger);
  assert.equal(draws.length, 2);
  assert.deepEqual(draws.map((d) => d.what), [goodTier, missTier]);
  assert.equal(points(twice), points(once));
  assert.equal(points(once), points(a) + points(b));
  assert.ok(twice.unlocked[look.slot].includes(look.id));
  // The guarantee counts the joined draws in time order.
  assert.equal(omikuji.sinceGood(OMIKUJI, twice.ledger), 1);
});

test('seasonal looks: in their window every year, crossing the new year', () => {
  const item = { available: { from: '12-20', to: '01-15' } };
  ['2026-12-20', '2026-12-31', '2027-01-01', '2027-01-15'].forEach((d) => assert.ok(inSeason(item, d), d));
  ['2026-12-19', '2027-01-16', '2027-07-01'].forEach((d) => assert.ok(!inSeason(item, d), d));
  const summer = { available: { from: '07-01', to: '08-31' } };
  assert.ok(inSeason(summer, '2027-07-15'));
  assert.ok(!inSeason(summer, '2027-09-01'));
  assert.ok(inSeason({}, '2027-03-03'));
});

test('a seasonal look leaves the shop out of season, but stays with its owner', () => {
  const found = Object.entries(SKINS).flatMap(([slot, list]) => list.filter((x) => x.available).map((item) => ({ slot, item })))[0];
  assert.ok(found, 'a seasonal look in skins.js');
  const { slot, item } = found;
  const off = '2027-06-01';
  const save = fresh();
  ledger.add(save.ledger, 'debug', { pts: 5000 });
  assert.equal(onShelf(slot, item, save, off), false);
  assert.equal(skinOffer(slot, item, save, off).why, 'season');
  assert.ok(!omikujiLooks(save, off).some((x) => x.id === item.id && x.slot === slot));
  // Debug mode shows it, for testing; a draw still can't give it.
  save.settings.debug = true;
  assert.equal(onShelf(slot, item, save, off), true);
  assert.equal(skinOffer(slot, item, save, off).why, null);
  assert.ok(!omikujiLooks(save, off).some((x) => x.id === item.id && x.slot === slot));
  save.settings.debug = false;
  // Owned: shown all year.
  save.unlocked[slot] = [item.id];
  assert.equal(onShelf(slot, item, save, off), true);
  // In season, on sale and a prize.
  const on = `2026-${item.available.from}`;
  const fresh2 = fresh();
  assert.equal(onShelf(slot, item, fresh2, on), true);
  assert.ok(omikujiLooks(fresh2, on).some((x) => x.id === item.id && x.slot === slot));
});

test('the stick\'s number in kanji', () => {
  assert.equal(omikuji.kanjiNumber(1), '一');
  assert.equal(omikuji.kanjiNumber(10), '十');
  assert.equal(omikuji.kanjiNumber(27), '二十七');
  assert.equal(omikuji.kanjiNumber(100), '百');
  assert.equal(omikuji.kanjiNumber(111), '百十一');
});

test('New looks: owned but never put on, until worn', () => {
  update((s) => { Object.assign(s, fresh()); enter(s, 'debug', { pts: 5000 }); });
  const look = ALL_LOOKS[0];
  const item = SKINS[look.slot].find((x) => x.id === look.id);
  assert.equal(isNew(look.slot, item), false);   // not owned
  update((s) => { s.unlocked[look.slot] = [look.id]; });
  assert.equal(isNew(look.slot, item), true);
  assert.equal(anyNew(), true);
  wear(look.slot, look.id);
  assert.equal(isNew(look.slot, item), false);
  // Back to another look: still tried, so not New again.
  wear(look.slot, SKINS[look.slot][0].id);
  assert.equal(isNew(look.slot, item), false);
  assert.equal(anyNew(), false);
  // Free looks are never New.
  assert.equal(isNew(look.slot, SKINS[look.slot][0]), false);
});

test('a save from before tried counts what it owns and wears as tried; a merge joins them', () => {
  const look = ALL_LOOKS[0];
  const old = fresh();
  delete old.tried;
  old.unlocked[look.slot] = [look.id];
  const read = readSave(JSON.stringify(old));
  assert.ok(read.tried[look.slot].includes(look.id));
  const other = ALL_LOOKS.find((x) => x.slot !== look.slot);
  const b = fresh();
  b.tried[other.slot] = [other.id];
  const merged = mergeSaves(read, b);
  assert.ok(merged.tried[look.slot].includes(look.id));
  assert.ok(merged.tried[other.slot].includes(other.id));
});

test('a save from before counts a look an achievement unlocked as tried, so it never shows New', () => {
  const slot = Object.keys(SKINS).find((k) => SKINS[k].some((x) => x.unlock.type === 'achievement'));
  const item = SKINS[slot].find((x) => x.unlock.type === 'achievement');
  const old = fresh();
  delete old.tried;
  old.achievements[item.unlock.id] = '2026-12-01';
  const read = readSave(JSON.stringify(old));
  assert.ok(read.tried[slot].includes(item.id));
  assert.equal(isNew(slot, item, read), false);
});

test('debug: Clear looks and hints empties both, keeps points and free looks', async () => {
  const store = await import('../js/store.js');
  store.update((s) => {
    store.enter(s, 'debug', { pts: 900, hints: { sweep: 3, strokes: 2 } });
    s.unlocked = { coin: ['jade'] };
    s.tried = { coin: ['jade'] };
    s.settings.coin = 'jade';
  });
  const before = store.points();
  store.clearLooksAndHints((s) => (s.unlocked.coin || []).includes(s.settings.coin) ? [] : ['coin']);
  const s = store.get();
  assert.deepEqual(Object.values(store.held(s)).filter((n) => n > 0), []);
  assert.deepEqual(s.unlocked, {});
  assert.deepEqual(s.tried, {});
  assert.notEqual(s.settings.coin, 'jade');
  assert.equal(store.points(), before);
});
