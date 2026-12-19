/*
 * Omikuji おみくじ: a fortune drawn at the shrine for points (step 10.1,
 * docs/DESIGN.md "Shop, modes and album"). Shake the box, a numbered stick
 * falls out, its slip unfolds; the fortune is the prize's tier.
 *
 * Every number is here, so the draw tunes without touching code. The rules
 * that use them are js/omikuji.js; a test (tests/omikuji.test.js) fails if
 * the average return reaches the price, owning nothing or everything.
 *
 * Fields
 *   on         false: the shrine closes (its card leaves the Points page)
 *   card       true: the Points page shows the shrine's card; off for now
 *              (the user asked, 2026-12-18), the header's ⛩️ is the way in
 *   price      points a draw costs
 *   dailyCap   draws a day at most (the player's own day), or null: no cap
 *   sticks     how many numbered sticks the box holds: a draw's stick is one
 *              of them, at random (it's only for show; the tier decides)
 *   tiers      best first. Each:
 *     id       stable key, kept in the ledger (never rename);
 *              its text is omikuji.tier.<id> in js/i18n/*.js
 *     odds     its weight; the table on the shrine shows each as a share
 *     prize    what it gives, any of:
 *                pts    points: a number, or [least, most], rolled in
 *                       steps of ptsStep when drawn
 *                hints  how many hints: a number, or [least, most] (least
 *                       may be 0: sometimes none); each
 *                       one at random from the hints on sale, weighted by
 *                       their drop (powers.js)
 *                look   'dearest' (the dearest look not owned) or 'any'
 *                       (one at random): only looks on sale now, from the
 *                       shop (points to buy, in season, built)
 *              {} gives nothing: the draw's price is lost
 *     noLook   points instead of the look when every look is owned
 *   guarantee  { every, tier }: at least one draw of `tier` or better in
 *              every `every` draws. Counted from the ledger's draws, so a
 *              merge of two devices keeps it right
 *   ptsStep    a range of points rolls in steps of this many
 *   fullHint   a hint won while held at its limit turns into this share of
 *              its price in points (1: its whole price)
 *   shakes     the ways the box shakes before a stick comes out, one at
 *              random each draw; each is a keyframes in styles.css
 *              (omikuji-<id>), played by .omikuji.is-<id>
 *
 * The numbers (2026-12-18, a first try to tune after play): the average
 * draw gives back about 76% of its price, owning nothing (75%) or every
 * look and hint (78%), the guarantee included; never the price. Prizes are
 * ranges, so a draw is a surprise, and hints climb with the fortune: 末吉
 * 0–1, 吉 1–2, 小吉 2–3, and one with 大吉's and 中吉's look (the user
 * asked, 2026-12-18).
 */
export const OMIKUJI = {
  on: true,
  card: false,
  price: 500,
  dailyCap: null,
  sticks: 100,
  tiers: [
    { id: 'daikichi', odds: 5,  prize: { look: 'dearest', hints: 1, pts: [300, 500] }, noLook: 800 },
    { id: 'chukichi', odds: 10, prize: { look: 'any', hints: 1, pts: [100, 300] }, noLook: 500 },
    { id: 'shokichi', odds: 15, prize: { hints: [2, 3], pts: [50, 100] } },
    { id: 'kichi',    odds: 25, prize: { hints: [1, 2], pts: [200, 400] } },
    { id: 'suekichi', odds: 25, prize: { hints: [0, 1], pts: [100, 200] } },
    { id: 'kyo',      odds: 15, prize: { pts: [100, 200] } },
    // 大凶, the worst: nothing back (the user asked, 2026-12-18).
    { id: 'daikyo',   odds: 5,  prize: {} }
  ],
  guarantee: { every: 10, tier: 'chukichi' },
  ptsStep: 50,
  fullHint: 1,
  // Rocks on its foot, rattles side to side, hops, swirls, or is turned
  // upside down and shaken (the user asked for five, 2026-12-18).
  shakes: ['rock', 'side', 'hop', 'swirl', 'flip']
};
