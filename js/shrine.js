/*
 * The shrine (#shrine, opened from the header's ⛩️; the header shows
 * 漢 › Omikuji, and Close, which goes back): draw a fortune for
 * points (step 10.1, docs/DESIGN.md "Shop, modes and album").
 *
 * The omikuji box sits on top. Draw asks first, like a look (it costs
 * more than a hint), then the box shakes, a numbered stick rises out of
 * it, and the slip unfolds under it: the stick's number, the fortune
 * (大吉 … 凶) and what it gave. Each move has its own token in tokens.js
 * transition (shake, stick, unfold); under reduced motion the stick and
 * slip are simply there. Under the box, the odds of every fortune, the
 * guarantee, and the last few fortunes drawn.
 *
 * The rules are js/omikuji.js, the numbers js/config/omikuji.js, and the
 * draw itself js/shop.js drawOmikuji(): one ledger entry, so a merge never
 * draws again.
 *
 *   const page = openShrine(root, { onWallet, onView });
 *   page.destroy();
 *
 *   onWallet()    the points changed: redraw the header
 *   onView(key)   View in Points, under a look won: the Points page
 *                 opens with its card in view ('skin:<slot>:<id>')
 */
import { OMIKUJI, POWER, LOOK_SLOTS, slotPage } from './registry.js';
import { t } from './i18n.js';
import { el, motion, scrollToCentre } from './dom.js';
import * as store from './store.js';
import { omikujiOffer, drawOmikuji } from './shop.js';
import { drawsOf, oddsOf, guaranteed, untilGuarantee, kanjiNumber, spanOf } from './omikuji.js';
import { amounts } from './play/rewards.js';
import { ask } from './confirm.js';
import { coin } from './coin.js';
import { hintIcon } from './play/hint-art.js';
import { bump } from './toast.js';

const sep = () => t('reward.sep');
// How many past fortunes the page lists.
const RECENT = 5;

// The box, drawn on a 96 × 176 grid (tokens.js layout: omikujiW wide,
// omikujiH + stickRise tall): the stick's room on top (to y 56, the hole's
// middle), then a six-sided box seen a little from above, its lid from y
// 48 to 64 and its foot at 168. Two side faces in shade and the front,
// brass bands near the top and foot, wood grain, the hole in the lid, and
// a soft shadow under it. Colours are tokens (tokens.js color.shrine).
const c = (name) => `var(--color-shrine-${name})`;
const stop = (at, name) => `<stop offset="${at}" style="stop-color:${c(name)}"/>`;
const band = (y) => `<polygon points="6,${y - 8} 24,${y} 24,${y + 4} 6,${y - 4}" fill="url(#omk-band-side)"/>`
  + `<rect x="24" y="${y}" width="48" height="4" fill="url(#omk-band)"/>`
  + `<polygon points="72,${y} 90,${y - 8} 90,${y - 4} 72,${y + 4}" fill="url(#omk-band-side)"/>`;
export const BOX = `<svg class="omikuji-art" viewBox="0 0 96 176" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="omk-front" x1="0" x2="1">${stop(0, 'boxLight')}${stop(0.55, 'box')}${stop(1, 'boxSide')}</linearGradient>
<linearGradient id="omk-left" x1="0" x2="1">${stop(0, 'boxDeep')}${stop(1, 'boxSide')}</linearGradient>
<linearGradient id="omk-right" x1="0" x2="1">${stop(0, 'boxSide')}${stop(1, 'boxDeep')}</linearGradient>
<linearGradient id="omk-top" x1="0" y1="0" x2="0" y2="1">${stop(0, 'stick')}${stop(1, 'boxLight')}</linearGradient>
<linearGradient id="omk-band" x1="0" y1="0" x2="0" y2="1">${stop(0, 'bandLight')}${stop(0.5, 'band')}${stop(1, 'bandDeep')}</linearGradient>
<linearGradient id="omk-band-side" x1="0" y1="0" x2="0" y2="1">${stop(0, 'band')}${stop(1, 'bandDeep')}</linearGradient>
</defs>
<ellipse cx="48" cy="170" rx="44" ry="5" style="fill:${c('hole')};opacity:var(--opacity-faint)"/>
<polygon points="6,56 24,64 24,168 6,160" fill="url(#omk-left)"/>
<polygon points="24,64 72,64 72,168 24,168" fill="url(#omk-front)"/>
<polygon points="72,64 90,56 90,160 72,168" fill="url(#omk-right)"/>
<g style="stroke:${c('boxLine')};opacity:var(--opacity-faint)" fill="none" stroke-width="1" stroke-linecap="round">
<path d="M31 68c-1 30 1 60 0 96M38 70c1 26-1 58 1 94M58 68c-1 34 1 64-1 96M65 70c1 30 0 60 1 94"/>
<path d="M14 62c-1 30 1 64 0 94M82 62c1 30-1 64 0 94"/>
</g>
${band(76)}${band(152)}
<g style="stroke:${c('boxLine')}" fill="none" stroke-width="1" stroke-linejoin="round">
<path d="M24 64v104M72 64v104" style="opacity:var(--opacity-soft)"/>
<polygon points="6,56 24,64 24,168 6,160" style="opacity:var(--opacity-disabled)"/>
<polygon points="72,64 90,56 90,160 72,168" style="opacity:var(--opacity-disabled)"/>
</g>
<polygon points="6,56 24,48 72,48 90,56 72,64 24,64" fill="url(#omk-top)" style="stroke:${c('boxLine')}" stroke-width="1.5" stroke-linejoin="round"/>
<ellipse cx="48" cy="56" rx="10" ry="3.5" style="fill:${c('hole')};stroke:${c('boxDeep')}" stroke-width="1"/>
</svg>`;

const tierName = (id) => t(`omikuji.tier.${id}.name`);
const tierReading = (id) => t(`omikuji.tier.${id}.reading`);
const stickText = (n) => t('omikuji.stick', { n, kanji: kanjiNumber(n) });
const lookName = (slot, id) => t(`skin.${slot}.${id}`);

// A tier's prizes as short chips for the odds table: an icon and a word
// or number each (a look, hints, points), or Nothing. What a look tier
// pays once every look is owned goes in the note under the table.
function prizeChips(tier) {
  const prize = tier.prize || {};
  const chip = (kind, icon, text) => el('span', { class: `odds-chip is-${kind}` },
    el('span', { class: 'odds-chip-icon', 'aria-hidden': 'true' }, icon), text);
  const chips = [];
  if (prize.look) chips.push(chip('look', t('omikuji.odds.lookIcon'), t(`omikuji.odds.look.${prize.look}`)));
  const [h1, h2] = spanOf(prize.hints);
  const [p1, p2] = spanOf(prize.pts);
  if (h2) chips.push(chip('hint', t('omikuji.odds.hintIcon'), h2 > h1 ? t('omikuji.odds.hintsRange', { min: h1, max: h2 })
    : t(h1 > 1 ? 'omikuji.odds.hints' : 'omikuji.odds.hint', { n: h1 })));
  if (p2) chips.push(chip('pts', coin(), p2 > p1 ? t('omikuji.odds.ptsRange', { min: p1, max: p2 }) : t('omikuji.odds.pts', { n: p1 })));
  return chips.length ? chips : [el('span', { class: 'odds-chip is-none' }, t('omikuji.prize.none'))];
}

// The odds as a whole percent, or with one decimal under 1%.
const percent = (share) => {
  const n = share * 100;
  return `${n < 1 && n > 0 ? n.toFixed(1) : Math.round(n)}%`;
};

// Points a draw won: its entry's, plus the price it paid (nothing for a
// debug draw, draw.free).
const wonPts = (entry) => (Number(entry.pts) || 0) + ((entry.draw || {}).free ? 0 : OMIKUJI.price);

// What turned into points, in words: a look tier with every look owned,
// a hint held at its limit.
function turnedLines(entry) {
  return ((entry.draw || {}).turned || []).map((x) => (x.kind === 'look'
    ? t('omikuji.won.turnedLook', { n: x.pts })
    : t('omikuji.won.turnedHint', { name: POWER[x.id] ? t(`power.${x.id}.name`) : x.id, n: x.pts })));
}

// What a draw gave, as lines: the look, its points and hints, and what
// turned into points.
function wonLines(entry) {
  const draw = entry.draw || {};
  const lines = [];
  if (draw.look) {
    const [slot, id] = String(draw.look).split('/');
    lines.push(t('omikuji.won.look', { name: lookName(slot, id), slot: t(`slot.${slot}`) }));
  }
  lines.push(...amounts({ pts: wonPts(entry), hints: entry.hints }));
  lines.push(...turnedLines(entry));
  // 大凶: nothing back.
  return lines.length ? lines : [t('omikuji.won.nothing')];
}

export function openShrine(root, ctx) {
  const page = el('section', { class: 'page shrine-page', 'aria-labelledby': 'shrine-heading' });
  // shown: the entry whose slip shows; busy: a draw is playing.
  const ui = { shown: null, busy: false, fresh: false };
  // hold: the save as it was before a draw, drawn until the slip shows,
  // so the points, the counts and the last fortunes don't give the
  // fortune away while the box shakes.
  ui.hold = null;
  const timers = [];
  let gone = false;   // the page was left: nothing more is drawn or timed
  const later = (fn, ms) => { if (!gone) timers.push(setTimeout(fn, ms)); };
  const live = el('p', { class: 'visually-hidden', role: 'status', 'aria-live': 'polite' });

  function render() {
    const save = ui.hold || store.get();
    const onDraw = isDraw(document.activeElement);
    page.replaceChildren(...[hero(save), stage(save), slip(), odds(), recent(save), live].filter(Boolean));
    // A redraw replaces Draw: the focus goes to the new one, for the keyboard.
    if (onDraw) page.querySelector('.shrine-draw').focus({ preventScroll: true });
  }

  const isDraw = (node) => !!node && page.contains(node) && node.classList.contains('shrine-draw');

  // ── The box, and Draw ──────────────────────────────────────────────

  // The hero, like the Points page's wallet: the points, big, what a draw
  // wins, and three counts (the user asked, 2026-12-18).
  function hero(save) {
    const draws = drawsOf(save.ledger);
    const order = OMIKUJI.tiers.map((x) => x.id);
    const best = draws.map((d) => order.indexOf(d.what)).filter((i) => i >= 0).sort((a, b) => a - b)[0];
    return el('div', { class: 'card wallet-hero shrine-hero' },
      el('h2', { class: 'wallet-label', id: 'shrine-heading' }, t('omikuji.heading')),
      el('p', { class: 'wallet-total' },
        el('span', { class: 'wallet-coin', 'aria-hidden': 'true' }, coin()),
        el('span', { class: 'wallet-number' }, String(store.points(save))),
        el('span', { class: 'wallet-unit' }, t('currency.unit'))),
      el('p', { class: 'shrine-note' }, t('omikuji.intro')),
      el('dl', { class: 'wallet-stats' },
        stat(t('omikuji.stat.price'), t('omikuji.stat.priceValue', { price: OMIKUJI.price })),
        stat(t('omikuji.stat.draws'), String(draws.length)),
        stat(t('omikuji.stat.best'), best === undefined ? t('omikuji.stat.none') : tierName(order[best]))));
  }

  function stat(label, value) {
    return el('div', { class: 'wallet-stat' }, el('dt', {}, label), el('dd', {}, value));
  }

  // The box (BOX), the label over its front, and the stick in its slot
  // above the hole, out once a stick is drawn.
  function box(stick, fresh) {
    const drawn = stick !== null;
    const node = el('div', { class: `omikuji${drawn ? ' has-stick' : ''}${drawn && fresh ? ' is-new' : ''}`, 'aria-hidden': 'true' });
    node.innerHTML = BOX;
    node.append(
      el('div', { class: 'omikuji-slot' },
        el('div', { class: 'omikuji-stick' },
          el('span', { class: 'omikuji-stick-number', lang: 'ja' }, drawn ? kanjiNumber(stick) : ''))),
      el('span', { class: 'omikuji-label', lang: 'ja' }, t('omikuji.label')));
    return node;
  }

  function stage(save) {
    const offer = omikujiOffer(save);
    const stick = ui.shown && ui.shown.draw ? ui.shown.draw.stick : null;
    const why = offer.why === 'short' ? t('omikuji.short', { n: offer.need })
      : offer.why === 'cap' ? t('omikuji.cap', { n: OMIKUJI.dailyCap })
        : offer.why === 'off' ? t('omikuji.off') : '';
    const button = el('button', {
      // While a draw plays it's only marked disabled, so it keeps the
      // keyboard's focus (confirmDraw() ignores it).
      class: 'btn btn-primary shrine-draw', type: 'button', disabled: !!offer.why && !ui.busy, 'aria-disabled': ui.busy ? 'true' : null,
      onclick: () => confirmDraw(offer)
    }, offer.free ? t(ui.shown ? 'omikuji.againFree' : 'omikuji.drawFree')
      : t(ui.shown ? 'omikuji.again' : 'omikuji.draw', { price: OMIKUJI.price }));
    const sure = guaranteed(OMIKUJI, save.ledger);
    const bar = tierName(OMIKUJI.guarantee.tier);
    return el('div', { class: 'card shrine-card' },
      box(stick, ui.fresh),
      el('div', { class: 'shrine-actions' },
        button,
        why ? el('p', { class: 'shrine-why' }, why) : null,
        el('p', { class: 'shrine-guarantee' },
          sure ? t('omikuji.guaranteeNext', { tier: bar })
            : t('omikuji.guaranteeLeft', { tier: bar, n: untilGuarantee(OMIKUJI, save.ledger) }))));
  }

  async function confirmDraw(offer) {
    if (ui.busy || offer.why) return;
    // Debug mode's draws are free: no ask, so they can be drawn one after
    // another.
    // Don't ask again turns the ask off (settings.confirmOmikuji; Settings
    // turns it back on).
    if (offer.free || store.get().settings.confirmOmikuji === false) { play(); return; }
    const pick = await ask({
      icon: '⛩️',
      title: t('omikuji.ask.title'),
      options: [{ id: 'draw', name: t('omikuji.ask.name', { price: OMIKUJI.price }), desc: t('omikuji.ask.desc', { left: offer.have - OMIKUJI.price }) }],
      check: {
        label: t('omikuji.ask.never'),
        onPick: (never) => { if (never) store.update((s) => { s.settings.confirmOmikuji = false; }); }
      },
      cancel: t('shop.cancel')
    });
    if (pick === 'draw' && !gone) play();
  }

  // The draw: written to the save at once (the ledger), then shown. The
  // box shakes, the stick rises, the slip unfolds; each waits for the move
  // before it (motion(), 0 under reduced motion). The page and the header
  // show the save from before (ui.hold) until the slip does: the points'
  // change would tell the fortune.
  function play() {
    const before = structuredClone(store.get());
    const result = drawOmikuji();
    if (!result) return;
    const entry = { ...result.entry };
    const shake = motion('shake');
    const rise = motion('stick');
    const unfold = motion('unfold');
    ui.busy = true;
    ui.shown = null;
    ui.hold = before;
    render();
    const node = page.querySelector('.omikuji');
    // Draw again, scrolled down to the last slip: the box comes back into
    // view first, so the shake is seen (the user asked, 2026-12-18).
    inView(page.querySelector('.shrine-card')).then(() => {
      if (gone) return;
      // One of the shakes, at random (js/config/omikuji.js shakes).
      const way = OMIKUJI.shakes[Math.floor(Math.random() * OMIKUJI.shakes.length)];
      if (shake) node.classList.add('is-shaking', `is-${way}`);
      later(() => {
        ui.shown = entry;
        ui.fresh = !!(rise || unfold);
        ui.hold = null;
        render();
        ctx.onWallet();
        const wallet = page.querySelector('.wallet-number');
        if (wallet) bump(wallet, result.pts);
        // Once the stick is out of the box, a smooth scroll centres the slip
        // in the room under the header; a slip taller than that room starts
        // just under the header instead (the user asked, 2026-12-18).
        later(() => toSlip(unfold), rise);
        // Done: Draw again wakes; nothing is drawn again, so a scroll on its
        // way to the slip isn't cut short.
        later(() => {
          ui.busy = false;
          ui.fresh = false;
          page.querySelectorAll('.is-new').forEach((n) => n.classList.remove('is-new'));
          const again = page.querySelector('.shrine-draw');
          const onDraw = isDraw(document.activeElement);
          again.removeAttribute('aria-disabled');
          again.disabled = !!omikujiOffer().why;
          // Too few points for another: the focus moves to the slip.
          if (again.disabled && onDraw) page.querySelector('.slip').focus({ preventScroll: true });
          live.textContent = t('omikuji.announce', {
            stick: stickText(entry.draw.stick),
            tier: `${tierName(entry.what)} ${tierReading(entry.what)}`,
            fortune: t(`omikuji.tier.${entry.what}.fortune`),
            won: wonPts(entry) > 0 || entry.draw.look || Object.keys(entry.hints || {}).length
              ? t('omikuji.won.list', { prizes: wonLines(entry).join(sep()) })
              : t('omikuji.won.nothing')
          });
        }, rise + unfold);
      }, shake);
    });
  }

  function toSlip(smooth) {
    scrollToCentre(page.querySelector('.slip'), { smooth: !!smooth });
  }

  // Brings a block into view, centred under the sticky header, when it
  // isn't all on screen; resolves once it's there.
  function inView(block) {
    const head = document.querySelector('.app-header');
    const top = head ? head.getBoundingClientRect().bottom : 0;
    const box = block ? block.getBoundingClientRect() : null;
    if (!box || (box.top >= top && box.bottom <= window.innerHeight)) return Promise.resolve();
    return scrollToCentre(block);
  }

  // ── The slip ───────────────────────────────────────────────────────

  // A paper omikuji: 御神籤 at the top with the stick's number, the
  // fortune in its red box, what it says, then each prize in a box of its
  // own, like the slip's sections (願望, 待人 …): a kanji heading, its
  // icon, what it is; under them, View in Points when a look was won.
  function slip() {
    const entry = ui.shown;
    if (!entry) return null;
    const draw = entry.draw || {};
    const notes = turnedLines(entry);
    const cells = prizeCells(entry);
    return el('article', { class: `slip${ui.fresh ? ' is-new' : ''}`, 'aria-labelledby': 'slip-tier', tabindex: '-1' },
      el('header', { class: 'slip-head' },
        el('span', { class: 'slip-title', lang: 'ja', 'aria-hidden': 'true' }, t('omikuji.slip')),
        el('span', { class: 'slip-number' }, stickText(draw.stick))),
      el('h3', { class: 'slip-tier', id: 'slip-tier' },
        el('span', { class: 'slip-kanji', lang: 'ja' }, tierName(entry.what)),
        el('span', { class: 'slip-reading' }, tierReading(entry.what))),
      el('p', { class: 'slip-fortune' }, t(`omikuji.tier.${entry.what}.fortune`)),
      cells.length
        ? el('section', { class: 'slip-prizes', 'aria-labelledby': 'slip-won' },
          el('h4', { class: 'slip-label', id: 'slip-won' }, t('omikuji.won.title')),
          el('ul', { class: 'slip-cells' }, cells),
          notes.length ? el('p', { class: 'slip-note' }, notes.join(sep())) : null,
          viewButton(draw))
        // 大凶: nothing won, so no boxes.
        : el('p', { class: 'slip-note' }, t('omikuji.won.nothing')));
  }

  // Under the prizes, when a look was won (the one prize to pick): to the
  // Points page, where its card comes into view, New, to try on (the user
  // asked, 2026-12-18). Points and hints need nothing picked, so no button.
  // An album look (step 10.3) goes to the album's shop instead.
  function viewButton(draw) {
    if (!draw.look) return null;
    const [slot, id] = String(draw.look).split('/');
    const album = slotPage(slot) === 'album';
    return el('div', { class: 'btn-row' },
      el('a', {
        class: 'btn btn-secondary btn-small', href: album ? '#album/shop' : '#points',
        onclick: () => ctx.onView(album ? `album:${slot}:${id}` : `skin:${slot}:${id}`)
      }, t(album ? 'omikuji.won.viewAlbum' : 'omikuji.won.view')));
  }

  // One box: its heading (a kanji, as on a paper slip), icon, what it is,
  // and a line or button under it.
  function cell(kind, icon, value, extra = null) {
    return el('li', { class: `slip-cell is-${kind}` },
      el('span', { class: 'slip-cell-head', lang: 'ja', 'aria-hidden': 'true' }, t(`omikuji.won.kind.${kind}`)),
      el('span', { class: 'slip-cell-icon', 'aria-hidden': 'true' }, icon),
      el('span', { class: 'slip-cell-value' }, value),
      extra);
  }

  function prizeCells(entry) {
    const draw = entry.draw || {};
    const cells = [];
    if (draw.look) {
      const [slot, id] = String(draw.look).split('/');
      // A coin shows itself; any other look, its slot's icon.
      const icon = slot === 'coin' ? coin(id) : (LOOK_SLOTS.find((x) => x.id === slot) || {}).icon || '';
      cells.push(cell('look', icon, lookName(slot, id),
        el('span', { class: 'slip-cell-detail' }, t(`slot.${slot}`))));
    }
    Object.entries(entry.hints || {}).forEach(([id, n]) => {
      if (!(n > 0) || !POWER[id]) return;
      // How many, big, like the points' +400; which hint under it.
      cells.push(cell('hint', hintIcon(POWER[id]), t(n > 1 ? 'omikuji.won.hints' : 'omikuji.won.hint', { n }),
        el('span', { class: 'slip-cell-detail' }, t(`power.${id}.name`))));
    });
    const got = wonPts(entry);
    if (got > 0) cells.push(cell('pts', coin(), t('omikuji.won.pts', { n: got })));
    return cells;
  }

  // ── The odds and past fortunes ─────────────────────────────────────

  // The odds: each fortune, its prizes as chips, and its chance as a
  // number with a bar (longest for the likeliest), easy to scan down.
  function odds() {
    const shares = oddsOf(OMIKUJI);
    const most = Math.max(...shares.map((x) => x.share));
    const looks = OMIKUJI.tiers.filter((x) => x.prize && x.prize.look);
    return el('section', { class: 'section', 'aria-labelledby': 'odds-title' },
      el('h2', { class: 'section-title', id: 'odds-title' },
        t('omikuji.odds.title'), el('span', { class: 'section-note' }, t('omikuji.guarantee', { tier: tierName(OMIKUJI.guarantee.tier), every: OMIKUJI.guarantee.every }))),
      el('div', { class: 'card odds-card' },
        el('table', { class: 'odds' },
          el('thead', {}, el('tr', {},
            el('th', { scope: 'col' }, t('omikuji.odds.tier')),
            el('th', { scope: 'col' }, t('omikuji.odds.prize')),
            el('th', { scope: 'col', class: 'odds-share' }, t('omikuji.odds.chance')))),
          el('tbody', {}, OMIKUJI.tiers.map((tier, i) => el('tr', { class: tier.prize && Object.keys(tier.prize).length ? null : 'is-blank' },
            el('th', { scope: 'row' },
              el('span', { class: 'odds-kanji', lang: 'ja' }, tierName(tier.id)),
              el('span', { class: 'odds-reading' }, tierReading(tier.id))),
            el('td', {}, el('span', { class: 'odds-chips' }, prizeChips(tier))),
            el('td', { class: 'odds-share' },
              percent(shares[i].share),
              el('span', { class: 'odds-bar', 'aria-hidden': 'true' },
                el('span', { style: { width: `${Math.round((shares[i].share / most) * 100)}%` } }))))))),
        looks.length ? el('p', { class: 'odds-note' }, t('omikuji.odds.noLook', {
          list: looks.map((x) => {
            const [a, b] = spanOf((x.prize || {}).pts);
            const n = b > a ? t('omikuji.odds.span', { min: x.noLook + a, max: x.noLook + b }) : String(x.noLook + a);
            return t('omikuji.odds.noLookEach', { tier: tierName(x.id), n });
          }).join(t('omikuji.odds.listSep'))
        })) : null));
  }

  function recent(save) {
    const draws = drawsOf(save.ledger).slice(-RECENT).reverse();
    return el('section', { class: 'section', 'aria-labelledby': 'fortunes-title' },
      el('h2', { class: 'section-title', id: 'fortunes-title' }, t('omikuji.history.title')),
      el('div', { class: 'card fortunes-card' },
        draws.length
          ? el('ul', { class: 'fortunes' }, draws.map((e) => el('li', { class: 'fortune' },
            el('span', { class: 'fortune-tier', lang: 'ja' }, tierName(e.what)),
            el('span', { class: 'fortune-body' },
              el('span', { class: 'fortune-head' }, `${stickText((e.draw || {}).stick)}${sep()}${e.at}`),
              el('span', { class: 'fortune-won' }, wonLines(e).join(sep()))))))
          : el('p', { class: 'shrine-note' }, t('omikuji.history.none'))));
  }

  root.replaceChildren(page);
  render();
  return {
    refresh: () => { if (!ui.busy) render(); },
    destroy() { gone = true; timers.forEach(clearTimeout); }
  };
}
