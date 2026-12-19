/*
 * The shrine (#shrine, opened from the omikuji card on the Points page; the
 * header shows 漢 › Omikuji, and Close, which goes back): draw a fortune for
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
 *   const page = openShrine(root, { onWallet, onLook });
 *   page.destroy();
 *
 *   onWallet()   the points changed: redraw the header
 *   onLook()     a look won was put on: apply it
 */
import { OMIKUJI, POWER, SKINS, SLOTS } from './registry.js';
import { t } from './i18n.js';
import { el, motion } from './dom.js';
import * as store from './store.js';
import { omikujiOffer, drawOmikuji, isUnlocked } from './shop.js';
import { drawsOf, oddsOf, guaranteed, untilGuarantee, kanjiNumber } from './omikuji.js';
import { amounts } from './play/rewards.js';
import { ask } from './confirm.js';
import { coin, withCoin } from './coin.js';
import { hintIcon } from './play/hint-art.js';
import { bump } from './toast.js';

const pts = (n) => t('currency.amount', { n });
const sep = () => t('reward.sep');
// How many past fortunes the page lists.
const RECENT = 5;

const tierName = (id) => t(`omikuji.tier.${id}.name`);
const tierReading = (id) => t(`omikuji.tier.${id}.reading`);
const stickText = (n) => t('omikuji.stick', { n, kanji: kanjiNumber(n) });
const lookName = (slot, id) => t(`skin.${slot}.${id}`);

// What a tier gives, in words, for the odds table.
function prizeText(tier) {
  const prize = tier.prize || {};
  const parts = [];
  if (prize.look) parts.push(t(`omikuji.prize.${prize.look}`));
  if (prize.hints) parts.push(prize.hints > 1 ? t('omikuji.prize.hints', { n: prize.hints }) : t('omikuji.prize.hint'));
  if (prize.pts) parts.push(pts(prize.pts));
  if (!parts.length) return t('omikuji.prize.none');
  const line = parts.join(t('omikuji.prize.and'));
  return prize.look ? `${line}${sep()}${t('omikuji.prize.noLook', { n: tier.noLook + (prize.pts || 0) })}` : line;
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
  const page = el('section', { class: 'page shrine-page', 'aria-labelledby': 'shrine-title' });
  // shown: the entry whose slip shows; busy: a draw is playing.
  const ui = { shown: null, busy: false, fresh: false };
  const timers = [];
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
  const live = el('p', { class: 'visually-hidden', role: 'status', 'aria-live': 'polite' });

  function render() {
    const save = store.get();
    page.replaceChildren(...[intro(save), stage(save), slip(), odds(), recent(save), live].filter(Boolean));
  }

  // ── The box, and Draw ──────────────────────────────────────────────

  function intro(save) {
    return el('div', { class: 'shrine-intro' },
      el('h2', { class: 'section-title', id: 'shrine-title' }, t('omikuji.heading')),
      el('p', { class: 'shrine-note' }, t('omikuji.intro')),
      el('p', { class: 'shrine-have' }, withCoin((icon) => t('omikuji.have', { icon, n: store.points(save) }))));
  }

  // The box: three faces of a six-sided box seen from the front, a red
  // label down the middle, the hole on top, and the stick behind it.
  function box(stick, fresh) {
    const drawn = stick !== null;
    return el('div', { class: `omikuji${drawn ? ' has-stick' : ''}${drawn && fresh ? ' is-new' : ''}`, 'aria-hidden': 'true' },
      el('div', { class: 'omikuji-stick' },
        el('span', { class: 'omikuji-stick-number', lang: 'ja' }, drawn ? kanjiNumber(stick) : '')),
      el('div', { class: 'omikuji-box' },
        el('span', { class: 'omikuji-top' }, el('span', { class: 'omikuji-hole' })),
        el('span', { class: 'omikuji-face is-side' }),
        el('span', { class: 'omikuji-face is-front' },
          el('span', { class: 'omikuji-label', lang: 'ja' }, t('omikuji.label'))),
        el('span', { class: 'omikuji-face is-side' })));
  }

  function stage(save) {
    const offer = omikujiOffer(save);
    const stick = ui.shown && ui.shown.draw ? ui.shown.draw.stick : null;
    const why = offer.why === 'short' ? t('omikuji.short', { n: offer.need })
      : offer.why === 'cap' ? t('omikuji.cap', { n: OMIKUJI.dailyCap })
        : offer.why === 'off' ? t('omikuji.off') : '';
    const button = el('button', {
      class: 'btn btn-primary shrine-draw', type: 'button', disabled: !!offer.why || ui.busy,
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
    if (offer.free) { play(); return; }
    const pick = await ask({
      icon: '⛩️',
      title: t('omikuji.ask.title'),
      options: [{ id: 'draw', name: t('omikuji.ask.name', { price: OMIKUJI.price }), desc: t('omikuji.ask.desc', { left: offer.have - OMIKUJI.price }) }],
      cancel: t('shop.cancel')
    });
    if (pick === 'draw') play();
  }

  // The draw: written to the save at once (the ledger), then shown. The
  // box shakes, the stick rises, the slip unfolds; each waits for the move
  // before it (motion(), 0 under reduced motion).
  function play() {
    const result = drawOmikuji();
    if (!result) return;
    const entry = { ...result.entry };
    ctx.onWallet();
    const shake = motion('shake');
    const rise = motion('stick');
    const unfold = motion('unfold');
    ui.busy = true;
    ui.shown = null;
    render();
    const wallet = page.querySelector('.shrine-have');
    if (wallet) bump(wallet, result.pts);
    const node = page.querySelector('.omikuji');
    if (shake) node.classList.add('is-shaking');
    later(() => {
      ui.shown = entry;
      ui.fresh = !!(rise || unfold);
      render();
      // The slip may open below the fold on a phone: bring it into view.
      const shown = page.querySelector('.slip');
      if (shown) shown.scrollIntoView({ block: 'nearest', behavior: unfold ? 'smooth' : 'auto' });
      // Done: Draw again wakes; nothing is drawn again, so a scroll on its
      // way to the slip isn't cut short.
      later(() => {
        ui.busy = false;
        ui.fresh = false;
        page.querySelectorAll('.is-new').forEach((n) => n.classList.remove('is-new'));
        const again = page.querySelector('.shrine-draw');
        if (again) again.disabled = !!omikujiOffer().why;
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
  }

  // ── The slip ───────────────────────────────────────────────────────

  // A paper omikuji: 御神籤 at the top with the stick's number, the
  // fortune in its red box, what it says, then each prize in a box of its
  // own, like the slip's sections (願望, 待人 …): a kanji heading, its
  // icon, what it is. A look won can be put on from its box.
  function slip() {
    const entry = ui.shown;
    if (!entry) return null;
    const draw = entry.draw || {};
    const notes = turnedLines(entry);
    const cells = prizeCells(entry);
    return el('article', { class: `slip${ui.fresh ? ' is-new' : ''}`, 'aria-labelledby': 'slip-tier' },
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
          notes.length ? el('p', { class: 'slip-note' }, notes.join(sep())) : null)
        // 大凶: nothing won, so no boxes.
        : el('p', { class: 'slip-note' }, t('omikuji.won.nothing')));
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
      const item = (SKINS[slot] || []).find((x) => x.id === id);
      const on = store.get().settings[slot] === id;
      const wear = item && isUnlocked(slot, item)
        ? el('button', {
          class: 'btn btn-secondary btn-small', type: 'button', disabled: on,
          onclick: () => {
            store.update((s) => { s.settings[slot] = id; });
            ctx.onLook();
            render();
          }
        }, t(on ? 'omikuji.won.wearing' : 'omikuji.won.wear'))
        : null;
      // A coin shows itself; any other look, its slot's icon.
      const icon = slot === 'coin' ? coin(id) : (SLOTS.find((x) => x.id === slot) || {}).icon || '';
      cells.push(cell('look', icon, lookName(slot, id),
        el('span', { class: 'slip-cell-detail' }, t(`slot.${slot}`), wear)));
    }
    Object.entries(entry.hints || {}).forEach(([id, n]) => {
      if (!(n > 0) || !POWER[id]) return;
      cells.push(cell('hint', hintIcon(POWER[id]), t(`power.${id}.name`),
        n > 1 ? el('span', { class: 'slip-cell-detail' }, t('omikuji.won.count', { n })) : null));
    });
    const got = wonPts(entry);
    if (got > 0) cells.push(cell('pts', coin(), t('omikuji.won.pts', { n: got })));
    return cells;
  }

  // ── The odds and past fortunes ─────────────────────────────────────

  function odds() {
    const shares = oddsOf(OMIKUJI);
    return el('section', { class: 'section', 'aria-labelledby': 'odds-title' },
      el('h2', { class: 'section-title', id: 'odds-title' },
        t('omikuji.odds.title'), el('span', { class: 'section-note' }, t('omikuji.guarantee', { tier: tierName(OMIKUJI.guarantee.tier), every: OMIKUJI.guarantee.every }))),
      el('div', { class: 'card odds-card' },
        el('table', { class: 'odds' },
          el('thead', {}, el('tr', {},
            el('th', { scope: 'col' }, t('omikuji.odds.tier')),
            el('th', { scope: 'col', class: 'odds-share' }, t('omikuji.odds.chance')),
            el('th', { scope: 'col' }, t('omikuji.odds.prize')))),
          el('tbody', {}, OMIKUJI.tiers.map((tier, i) => el('tr', {},
            el('th', { scope: 'row' },
              el('span', { class: 'odds-kanji', lang: 'ja' }, tierName(tier.id)),
              el('span', { class: 'odds-reading' }, tierReading(tier.id))),
            el('td', { class: 'odds-share' }, percent(shares[i].share)),
            el('td', { class: 'odds-prize' }, prizeText(tier))))))));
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
    destroy() { timers.forEach(clearTimeout); }
  };
}
