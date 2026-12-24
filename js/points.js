/*
 * The Points page (#points, opened by the points in the header; the header
 * shows 漢 › Points, and Close, which goes back): the wallet, the looks with
 * examples, the hints and powers (one per row: what it does, how many you
 * hold, its price), and the achievements. Buying takes two taps: the price
 * (or a look's Buy), then a modal that names the price and what's left
 * (rules in js/shop.js). A hint's modal has Don't ask again
 * (settings.confirmHintBuy; Settings turns it back on).
 *
 * As the page scrolls, the header sticks with a glass look (app.js glass(),
 * on every page) and the wallet's total moves into it (dock():
 * --dock, 0 to 1, follows the scroll), so the points stay in sight.
 *
 *   const page = openPoints(root, { onLook, onWallet });
 *   page.refresh();   // the scheme changed
 *   page.destroy();
 *
 *   onLook()     a look changed: apply it
 *   onWallet()   the points changed: redraw the header
 *
 * Every look has an example, locked or not: colours as three tiles in the
 * skin's own colours, a tile reveal as three tiles revealing, a win effect
 * playing over a solved row, a board paper under three tiles, a key style
 * on three keys, a coin design as its coin. A reveal or effect plays when
 * it first comes into view, when it's tapped or hovered, and when it's
 * picked. A seasonal look shows only in season, unless it's owned
 * (js/shop.js onShelf()).
 *
 * Under the wallet, the shrine's card: omikuji, a fortune drawn for points
 * (js/shrine.js, #shrine), while js/config/omikuji.js has it on.
 */
import { OFFERED_POWERS, SLOTS, SKINS, ECONOMY, ACHIEVEMENT, MODES, OMIKUJI } from './registry.js';
import { t, lang } from './i18n.js';
import { el, tileMark, openSheet, closeSheet, dismissable, growIn, shrinkOut, crossfade, motion, scrollToCentre } from './dom.js';
import * as store from './store.js';
import { isUnlocked, powerOffer, skinOffer, buyPower, buySkin, onShelf, wear, isNew } from './shop.js';
import { stats, progress, modeStreak, statsFor, listedAchievements } from './engine/stats.js';
import { localDate } from './engine/daily.js';
import { amounts, skinsFor, achievementStats } from './play/rewards.js';
import { bump } from './toast.js';
import { coin } from './coin.js';
import { hintRow, priceButton } from './play/hints.js';
import { hintIcon } from './play/hint-art.js';
import { example as effectExample } from './play/effects.js';

const pts = (n) => t('currency.amount', { n });
const sep = () => t('reward.sep');

// How a guess reads in a look: the preview at the top of Looks, and three
// tiles in each look's example.
const PREVIEW = [['口', 'miss'], ['日', 'near'], ['寸', 'hit'], ['門', 'near'], ['日', 'hit']];
// The preview's solved row, which its win effect plays over (時間).
const PREVIEW_WON = [['日', 'hit'], ['土', 'hit'], ['寸', 'hit'], ['門', 'hit'], ['日', 'hit']];
const PREVIEW_DRAWN = '時間';
const SWATCH = [['日', 'hit'], ['土', 'near'], ['寸', 'miss']];
const SOLVED = [['日', 'hit'], ['土', 'hit'], ['寸', 'hit']];
const DRAWN = '時';   // the answer Brush draw writes out
// The seal stamped by the Seal effect: the game's own (modes.js numeral).
const SEAL = (MODES.find((m) => m.listed) || MODES[0]).numeral;
// The last slot the Looks preview sticks through: the win effects'.
const stickyEnd = SLOTS.findIndex((slot) => slot.id === 'effect');
// How many hints an icons look's example draws: two fit a card at 32px.
const ICON_EXAMPLES = 2;
// A key style's example: a key, a found one and one crossed off.
const KEYS = [['日', null], ['土', 'hit'], ['寸', 'miss']];

// A seasonal window's days ('MM-DD') in the interface's language: 20 Dec.
export function day(md) {
  const [m, d] = md.split('-').map(Number);
  return new Intl.DateTimeFormat(lang(), { month: 'short', day: 'numeric' }).format(new Date(2000, m - 1, d));
}
export const seasonText = (w) => t('looks.season', { from: day(w.from), to: day(w.to) });

const hoverable = () => window.matchMedia && window.matchMedia('(hover: hover)').matches;

// A look's corner: a lock (locked) or a tick (in use), 2026-11-11, the
// user asked.
export const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
export const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';

export function icon(svg, cls) {
  const node = el('span', { class: cls, 'aria-hidden': 'true' });
  node.innerHTML = svg;
  return node;
}

function whenText(when) {
  if (when.includes('before') && when.includes('during')) return t('powers.whenBoth');
  return when.includes('before') ? t('powers.whenBefore') : t('powers.whenDuring');
}

export function lockText(unlock) {
  if (unlock.type === 'points') return t('looks.lockPoints', { cost: unlock.cost });
  if (unlock.type === 'owns') return t('looks.lockOwns');
  if (unlock.type === 'achievement') return t('looks.lockAchievement', { name: t(`achievement.${unlock.id}.name`) });
  return '';
}

// A bar for how far along an achievement is.
export function meter(now) {
  const share = now.goal ? Math.min(1, (Number(now.value) || 0) / now.goal) : 0;
  return el('span', { class: 'meter', 'aria-hidden': 'true' },
    el('span', { class: 'meter-fill', style: { width: `${Math.round(share * 100)}%` } }));
}

// Starts an example's animation again from the top.
function play(stage) {
  stage.classList.remove('is-playing');
  void stage.offsetWidth;
  stage.classList.add('is-playing');
}

const miniTiles = (tiles) => tiles.map(([part, mark], i) => {
  const tile = el('span', { class: `tile is-${mark}`, lang: 'ja' }, part, tileMark(mark));
  tile.style.setProperty('--i', i);
  return tile;
});

// The confirm before buying, in a modal: the price, and what's left after.
// never: offer Don't ask again (hints); onYes(ticked) gets whether it was.
let confirmSheet = null;
export function confirmBuy({ icon, name, cost, have, onYes, never = false }) {
  if (!confirmSheet) {
    confirmSheet = dismissable(el('dialog', { class: 'sheet confirm-sheet', 'aria-labelledby': 'confirm-title' }));
    document.body.append(confirmSheet);
  }
  const box = never ? el('input', { type: 'checkbox', id: 'confirm-never', 'data-id': 'never' }) : null;
  const yes = el('button', {
    class: 'btn btn-primary', type: 'button',
    onclick: () => { closeSheet(confirmSheet); onYes(!!(box && box.checked)); }
  }, t('shop.confirmYes', { cost }));
  confirmSheet.replaceChildren(el('div', { class: 'sheet-body' },
    el('header', { class: 'power-sheet-head' },
      el('span', { class: 'power-icon', 'aria-hidden': 'true' }, icon),
      el('h2', { class: 'sheet-title', id: 'confirm-title' }, t('shop.confirmTitle', { name }))),
    el('p', {}, t('shop.confirm', { cost, have, left: have - cost, name })),
    box ? el('label', { class: 'check-row', for: 'confirm-never' }, box, el('span', {}, t('shop.dontAsk'))) : null,
    el('div', { class: 'btn-row' }, yes,
      el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => closeSheet(confirmSheet) }, t('shop.cancel')))));
  openSheet(confirmSheet);
  yes.focus();
}

// Closes a buy that's open (leaving a page), as cancelled.
export function closeBuy() {
  if (confirmSheet && confirmSheet.open) closeSheet(confirmSheet);
}

// A look's card in the spotlight (the shrine's View in Points, or in the
// album's shop): after the page's slide, a smooth scroll brings it to the
// middle, then the rest of the page dims round it for a while and comes
// back as slowly (.is-spotlight, tokens.js transition.spotlight; the user
// asked, 2026-12-18). Under reduced motion it's there at once, ringed.
// find() → the card, found again each time (the page may redraw). Returns
// a function that stops it.
export function spotlight(find) {
  let timer = setTimeout(() => {
    if (!find()) return;
    scrollToCentre(find()).then(() => {
      const card = find();
      if (!card) return;
      card.classList.add('is-spotlight');
      // Any touch, click, key or wheel ends it at once, with a quick
      // fade (.is-leaving; the user asked, 2026-12-18). Not scroll
      // itself: the glide that brought the card here may still send
      // some, and a player's own scroll starts with one of these.
      const NUDGES = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
      const leave = () => {
        NUDGES.forEach((n) => window.removeEventListener(n, leave, true));
        if (card.classList.contains('is-spotlight')) card.classList.add('is-leaving');
        if (!motion('look')) done();
      };
      // Its own fade's end only: a tile reveal or effect example in the
      // card ends its animations sooner, and their ends bubble up here.
      const done = (event) => {
        if (event && !['swatch-dim-out', 'swatch-dim-quick'].includes(event.animationName)) return;
        card.classList.remove('is-spotlight', 'is-leaving');
        card.removeEventListener('animationend', done);
        NUDGES.forEach((n) => window.removeEventListener(n, leave, true));
      };
      card.addEventListener('animationend', done);
      NUDGES.forEach((n) => window.addEventListener(n, leave, { capture: true, passive: true }));
      // Under reduced motion nothing plays, so the ring goes after the
      // same time.
      if (!motion('spotlight')) {
        const tr = window.TOKENS.active().transition;
        timer = setTimeout(done, parseFloat(tr.spotlightIn) + parseFloat(tr.spotlight) * 2);
      }
    });
  }, motion('page'));
  return () => clearTimeout(timer);
}

export function openPoints(root, ctx) {
  // offer: the locked look whose details show; done: { key, text } after
  // a purchase or a change; playing: the look whose example plays on the
  // next draw.
  const ui = { offer: null, done: null, playing: null, picked: null };
  const page = el('section', { class: 'page points-page', 'aria-labelledby': 'points-title' });
  // The preview over the colours, reveals and effects: one node for the
  // page's life, so a redraw doesn't restart its loop (previewLoop()).
  const previewRow = el('div', { class: 'look-preview', 'aria-hidden': 'true' });
  let previewTimer = 0;
  let previewLook = '';
  // What the loop plays: 'tiles' (the guess's reveal), 'effect' (a solved
  // row and its win effect) or 'all' (one, then the other), by the slot
  // last tapped.
  let previewFocus = 'all';

  // Each example plays once by itself, the first time it's on screen.
  const seen = new Set();
  const watcher = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      watcher.unobserve(entry.target);
      seen.add(entry.target.dataset.play);
      play(entry.target);
    });
  }, { threshold: 1 }) : null;

  // The points dock in the header as the page scrolls (2026-11-10): the
  // header sticks to the top on glass (app.js glass()), and as the wallet's
  // total goes under it, the total fades and the header's own (app.js,
  // beside Close) comes in. It follows the scroll (--dock, 0 to 1, in
  // styles.css), so it moves only as you do.
  const header = document.querySelector('.app-header');
  let dockFrame = 0;
  function dock() {
    dockFrame = 0;
    const total = page.querySelector('.wallet-total');
    if (!header || !total) return;
    const lead = parseFloat(window.TOKENS.active().spacing.lg) || 1;
    const edge = header.getBoundingClientRect().bottom;
    // The sticky preview sits under the header (styles.css .look-preview).
    page.style.setProperty('--head-h', `${header.offsetHeight}px`);
    const box = total.getBoundingClientRect();
    // From when the total's foot is `lead` below the header to when it's
    // a total's height further up.
    const docked = Math.min(1, Math.max(0, (edge + lead - box.bottom) / (box.height || 1)));
    header.style.setProperty('--dock', docked.toFixed(3));
    total.style.setProperty('--dock', docked.toFixed(3));
  }
  const onScroll = () => { if (!dockFrame) dockFrame = requestAnimationFrame(dock); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  function render(focusKey = null) {
    const save = store.get();
    const values = stats(save.history, { today: localDate() });
    // Achievements count the games since their last reset (Settings).
    const earning = achievementStats(save);
    page.replaceChildren(...[wallet(save, values), shrineCard(), looks(save, earning), powers(save), achievements(save, earning)].filter(Boolean));
    dock();
    ui.playing = null;
    ui.picked = null;
    if (watcher) {
      watcher.disconnect();
      page.querySelectorAll('[data-play]').forEach((stage) => {
        if (!seen.has(stage.dataset.play)) watcher.observe(stage);
      });
    }
    if (focusKey) {
      const target = page.querySelector(`[data-key="${focusKey}"] [data-focus]`)
        || page.querySelector(`[data-key="${focusKey}"] button:not(:disabled)`)
        || page.querySelector(`button[data-key="${focusKey}"]`);
      if (target) target.focus({ preventScroll: true });
    }
  }

  // ── Wallet ─────────────────────────────────────────────────────────

  function stat(label, value) {
    return el('div', { class: 'wallet-stat' }, el('dt', {}, label), el('dd', {}, value));
  }

  function wallet(save, values) {
    const held = Object.values(store.held(save)).reduce((a, n) => a + n, 0);
    const shown = listedAchievements(save);
    const earned = shown.filter((a) => save.achievements[a.id]).length;
    return el('section', { class: 'card wallet-hero', 'aria-labelledby': 'wallet-title' },
      el('p', { class: 'wallet-label', id: 'wallet-title' }, t('points.wallet')),
      el('p', { class: 'wallet-total' },
        el('span', { class: 'wallet-coin', 'aria-hidden': 'true' }, coin()),
        el('span', { class: 'wallet-number' }, String(store.points(save))),
        el('span', { class: 'wallet-unit' }, t('currency.unit'))),
      el('dl', { class: 'wallet-stats' },
        stat(t('points.hints'), String(held)),
        stat(t('points.streak'), t('result.streakDays', { n: values.currentStreak })),
        stat(t('points.achievements'), t('points.of', { n: earned, total: shown.length }))),
      // Each mode's own streak under them (step 10.2), the modes that play.
      el('p', { class: 'wallet-modes' },
        MODES.filter((m) => m.listed && m.playable).map((m, i) => [
          i ? el('span', { class: 'credit-sep', 'aria-hidden': 'true' }, ' · ') : null,
          t('points.modeStreak', { mode: t(`mode.${m.id}.short`), n: modeStreak(save.history, m.id) })])));
  }

  // The shrine's card: what omikuji is, and the way there (#shrine).
  function shrineCard() {
    if (!OMIKUJI.on || !OMIKUJI.card) return null;
    return el('section', { class: 'card shrine-link', 'aria-labelledby': 'shrine-link-title' },
      el('span', { class: 'shrine-link-icon', 'aria-hidden': 'true' }, '⛩️'),
      el('div', { class: 'shrine-link-body' },
        el('h2', { class: 'shrine-link-title', id: 'shrine-link-title' }, t('omikuji.card.title')),
        el('p', { class: 'shrine-link-note' }, t('omikuji.card.body', { price: OMIKUJI.price }))),
      el('a', { class: 'btn btn-secondary btn-small', href: '#shrine' }, t('omikuji.card.visit')));
  }

  // After a purchase: the wallet's points go down, and the header's.
  function paid(cost) {
    bump(page.querySelector('.wallet-number'), -cost);
    ctx.onWallet();
  }

  function buyButton(cost, why, onBuy) {
    return el('button', {
      class: 'btn btn-secondary btn-small', type: 'button', disabled: !!why, onclick: onBuy
    }, t('shop.buyFor', { cost }));
  }

  function whyText(offer, hold) {
    if (offer.why === 'full') return t('shop.full', { hold });
    if (offer.why === 'short') return t('shop.short', { n: offer.need });
    if (offer.why === 'soon') return t('shop.soon');
    if (offer.why === 'season') return t('shop.season');
    return '';
  }

  // A purchase done, under its section; it fades in when it's news.
  let doneShown = null;
  const doneLine = (key) => {
    if (!ui.done || ui.done.key !== key) return null;
    const fresh = ui.done !== doneShown;
    doneShown = ui.done;
    return el('p', { class: `status-line is-ok${fresh ? ' is-new' : ''}`, role: 'status' }, ui.done.text);
  };

  // ── Looks ──────────────────────────────────────────────────────────

  // A colour crossfades to the next (js/dom.js crossfade()); its tick pops
  // in (ui.picked).
  function use(slot, item) {
    const key = `skin:${slot}:${item.id}`;
    const change = () => {
      wear(slot, item.id);
      ui.offer = null;
      ui.done = null;
      ui.picked = key;
      ctx.onLook();
      render(key);
    };
    if (slot === 'theme') crossfade(change);
    else change();
  }

  // A locked look: its details open under its row (offer), or close. They
  // ease open where none were open, and ease shut before they go.
  function toggle(key) {
    const was = ui.offer;
    ui.offer = ui.offer === key ? null : key;
    ui.done = null;
    const open = was && page.querySelector(`.offer[data-key="${was}"]`);
    if (open && !ui.offer) {
      // Drawn after, unless another look opened meanwhile (and drew).
      shrinkOut(open).then(() => { if (!ui.offer) render(key); });
      return;
    }
    render(key);
    const panel = !was && ui.offer && page.querySelector(`.offer[data-key="${ui.offer}"]`);
    if (panel) growIn(panel);
  }

  // The selected look on a row of tiles, sticky under the header through
  // the colours, reveals and effects (2026-12-19, the user asked), over and
  // over, slowly. A tile reveal tapped: a guess in it, again and again; a
  // win effect tapped: a solved row and the effect, again and again (no
  // reveal first); before either, one then the other. Selected: a locked
  // look whose details are open (so it can be seen before it's bought),
  // else the one in use. A tap on a reveal or effect starts it again from
  // the top. Under reduced motion, the row, still.
  function preview(save) {
    const tapped = /^skin:(tiles|effect|theme):/.exec(ui.playing || '');
    if (tapped) previewFocus = tapped[1] === 'theme' ? previewFocus : tapped[1];
    const chosen = (slot) => {
      const pre = `skin:${slot}:`;
      return ui.offer && ui.offer.startsWith(pre) ? ui.offer.slice(pre.length) : save.settings[slot];
    };
    const tiles = chosen('tiles');
    const effect = chosen('effect');
    previewRow.dataset.tiles = tiles;
    previewRow.dataset.effect = effect;
    previewColours(chosen('theme'), save.settings.theme);
    const look = `${previewFocus}/${tiles}/${effect}`;
    if (previewLook !== look || (tapped && tapped[1] !== 'theme')) {
      previewLook = look;
      previewLoop();
    }
    return previewRow;
  }

  // A colour not in use: the preview wears its colours (every --color-*
  // token, set on the row itself); the one in use: the page's own.
  let previewVars = [];
  function previewColours(theme, worn) {
    previewVars.forEach((name) => previewRow.style.removeProperty(name));
    previewVars = [];
    if (theme === worn) return;
    const flat = (obj, name) => Object.entries(obj).forEach(([k, v]) => {
      if (v && typeof v === 'object') flat(v, `${name}-${k}`);
      else { previewRow.style.setProperty(`${name}-${k}`, v); previewVars.push(`${name}-${k}`); }
    });
    flat(window.TOKENS.resolve(theme, window.TOKENS.look().scheme).color, '--color');
  }

  const previewTiles = (list) => list.map(([part, mark], i) => {
    const tile = el('span', { class: `tile is-cell is-${mark}`, lang: 'ja' }, part, tileMark(mark));
    tile.style.setProperty('--i', i);
    return tile;
  });

  function previewLoop() {
    clearTimeout(previewTimer);
    const row = previewRow;
    const focus = previewFocus;
    row.classList.remove('is-new', 'is-playing');
    row.replaceChildren(...previewTiles(focus === 'effect' ? PREVIEW_WON : PREVIEW));
    if (!motion('reveal')) return;
    const tr = window.TOKENS.active().transition;
    const ms = (key) => parseFloat(tr[key]) || 0;
    // A row's reveal: each tile's wait, then the last tile's own time
    // (styles.css [data-tiles] --reveal-stagger, --reveal-time).
    const css = (name) => {
      const v = getComputedStyle(row).getPropertyValue(name).trim();
      return v.endsWith('ms') ? parseFloat(v) : (parseFloat(v) || 0) * 1000;
    };
    const revealed = () => (PREVIEW.length - 1) * css('--reveal-stagger') + css('--reveal-time');
    // How long each still holds: long enough to look at.
    const hold = ms('spotlight');
    const next = (fn, wait) => { previewTimer = setTimeout(fn, wait); };
    const reveal = (list) => {
      row.classList.remove('is-new', 'is-playing');
      row.replaceChildren(...previewTiles(list));
      void row.offsetWidth;
      row.classList.add('is-new');
    };
    // The solved row as it stands, no reveal (a win effect's own loop).
    const solved = () => {
      row.classList.remove('is-new', 'is-playing');
      row.replaceChildren(...previewTiles(PREVIEW_WON));
      next(celebrate, ms('base'));
    };
    const guess = () => { reveal(PREVIEW); next(focus === 'tiles' ? guess : won, revealed() + hold); };
    const won = () => { reveal(PREVIEW_WON); next(celebrate, revealed() + ms('base')); };
    // Each round starts here: a win effect's own loop skips the guess.
    const first = focus === 'effect' ? solved : guess;
    const celebrate = () => {
      const id = row.dataset.effect;
      if (!id || id === 'none') { next(first, hold); return; }
      const tilesNow = [...row.children];
      row.classList.remove('is-new');
      row.replaceChildren(...effectExample(id, { tiles: tilesNow, drawn: PREVIEW_DRAWN, numeral: SEAL }));
      void row.offsetWidth;
      row.classList.add('is-playing');
      // Its pieces play over three long beats (effects.js effectTime()).
      next(first, ms('long') * 3 + hold);
    };
    // The first round once the row is on the page.
    next(first, 0);
  }

  // A look's example. Colours: three tiles in the skin's own colours, on
  // its own page colour. A reveal or effect: the current colours, moving.
  // Hint icons: the first hints, drawn that way.
  function example(slot, item, key) {
    // Board paper: the paper itself, three tiles on it (styles.css "Board paper").
    if (slot === 'paper') {
      return el('span', { class: 'swatch-preview paper-stage', 'data-paper': item.id, 'aria-hidden': 'true' },
        SWATCH.map(([part, mark]) => el('span', { class: `swatch-tile is-${mark}-bg`, lang: 'ja' }, part, tileMark(mark))));
    }
    // Key style: three keys drawn the game's way (styles.css "Key style").
    if (slot === 'keys') {
      return el('span', { class: 'swatch-preview keys-stage', 'data-keys': item.id, 'aria-hidden': 'true' },
        el('span', { class: 'palette' }, KEYS.map(([part, mark]) => el('span', {
          class: `tile palette-tile${mark ? ` is-${mark}` : ''}`, lang: 'ja'
        }, part, tileMark(mark)))));
    }
    if (slot === 'coin') {
      return el('span', { class: 'swatch-preview coin-stage', 'aria-hidden': 'true' }, coin(item.id));
    }
    if (slot === 'icons') {
      return el('span', { class: 'swatch-preview icons-preview', 'aria-hidden': 'true' },
        OFFERED_POWERS.filter((p) => p.art).slice(0, ICON_EXAMPLES).map((p) => hintIcon(p, { look: item.id })));
    }
    if (slot === 'theme') {
      const c = window.TOKENS.resolve(item.id, window.TOKENS.look().scheme).color;
      return el('span', { class: 'swatch-preview', 'aria-hidden': 'true', style: { background: c.bg.page, borderColor: c.border.subtle } },
        SWATCH.map(([part, mark]) => el('span', {
          class: 'swatch-tile', lang: 'ja', style: { background: c.feedback[mark], color: c.feedback.text }
        }, part, tileMark(mark))));
    }
    // The same pieces a game plays (js/play/effects.js).
    const stage = slot === 'tiles'
      ? el('span', { class: 'swatch-preview reveal-stage', 'data-tiles': item.id }, miniTiles(SWATCH))
      : el('span', { class: 'swatch-preview fx-stage', 'data-effect': item.id },
        effectExample(item.id, { tiles: miniTiles(SOLVED), drawn: DRAWN, numeral: SEAL }));
    stage.setAttribute('aria-hidden', 'true');
    stage.dataset.play = key;
    if (ui.playing === key) stage.classList.add('is-playing');
    return stage;
  }

  // A look: its example, its name, and whether it's in use or how to get it.
  // Every card has the state line, empty or not, so picking a look never
  // changes a card's height (2026-11-11, the user asked). On its corner, a
  // lock when it's locked, a tick when it's in use.
  function lookCard(slot, item, save) {
    const key = `skin:${slot}:${item.id}`;
    const unlocked = isUnlocked(slot, item, save);
    const usable = unlocked && !item.soon;
    const on = save.settings[slot] === item.id;
    const name = t(`skin.${slot}.${item.id}`);
    const state = on ? t('looks.inUse') : !unlocked ? lockText(item.unlock) : item.soon ? t('shop.soon') : '';
    // A seasonal look not owned yet: its window, on a line of its own.
    const season = item.available && !unlocked ? el('span', { class: 'swatch-season' }, seasonText(item.available)) : null;
    // Owned but never put on: New, until it's tried (save.tried).
    const fresh = isNew(slot, item, save);
    const badge = on ? icon(CHECK, `swatch-badge is-on${ui.picked === key ? ' is-new' : ''}`)
      : !unlocked ? icon(LOCK, 'swatch-badge')
        : fresh ? el('span', { class: 'swatch-new' }, t('looks.new')) : null;
    const shown = example(slot, item, key);
    // Named by what it shows: its name and its state, so what's seen is
    // what's said (and what a voice command can ask for). The lock is a
    // picture, so a locked look says so in words read but not shown.
    const card = el('button', {
      class: `swatch${usable ? '' : ' is-locked'}${ui.offer === key ? ' is-open' : ''}`,
      type: 'button', 'data-key': key,
      'aria-pressed': String(on),
      'aria-expanded': usable ? null : String(ui.offer === key),
      onclick: () => {
        ui.playing = key;
        return usable ? use(slot, item) : toggle(key);
      }
    },
      shown,
      badge,
      el('span', { class: 'swatch-name' }, name),
      season,
      el('span', { class: `swatch-state${on ? ' is-on' : ''}` },
        !unlocked ? el('span', { class: 'visually-hidden' }, `${sep()}${t('looks.locked')}${sep()}`) : state ? el('span', { class: 'visually-hidden' }, sep()) : null,
        fresh ? el('span', { class: 'visually-hidden' }, `${sep()}${t('looks.new')}`) : null,
        el('span', { class: 'swatch-state-text' }, state)));
    if ((slot === 'tiles' || slot === 'effect') && hoverable()) card.addEventListener('mouseenter', () => play(shown));
    return card;
  }

  // The open locked look of a slot: how to get it, and Buy when it's for sale.
  function offerPanel(slot, save, values) {
    const item = (SKINS[slot.id] || []).find((x) => ui.offer === `skin:${slot.id}:${x.id}`);
    if (!item) return null;
    const key = `skin:${slot.id}:${item.id}`;
    const offer = skinOffer(slot.id, item, save);
    const name = t(`skin.${slot.id}.${item.id}`);
    const unlock = item.unlock;
    const lines = [];
    let action = null;
    const pay = () => {
      if (!buySkin(slot.id, item.id)) return;
      const change = () => {
        wear(slot.id, item.id);
        ui.offer = null;
        ui.playing = key;
        ui.picked = key;
        ui.done = { key: `slot:${slot.id}`, text: t('shop.boughtSkin', { name, left: store.points() }) };
        ctx.onLook();
        render(key);
        paid(unlock.cost);
      };
      if (slot.id === 'theme') crossfade(change);
      else change();
    };
    if (item.available && !offer.owned) lines.push(t('shop.seasonal', { from: day(item.available.from), to: day(item.available.to) }));
    if (offer.owned) lines.push(item.soon ? t('shop.ownedSoon') : t('shop.owned'));
    else if (unlock.type === 'achievement' && ACHIEVEMENT[unlock.id]) {
      const a = ACHIEVEMENT[unlock.id];
      const now = progress(a.test, statsFor(a, values));
      lines.push(t('shop.earn', { name: t(`achievement.${a.id}.name`), desc: t(`achievement.${a.id}.desc`) }));
      if ('atLeast' in a.test) {
        lines.push(el('span', { class: 'offer-progress' }, meter(now), t('achievements.progress', { n: now.value, goal: now.goal })));
      }
    } else {
      if (offer.why) lines.push(whyText(offer));
      if (!item.soon && offer.why !== 'season') {
        action = buyButton(unlock.cost, offer.why, () => confirmBuy({
          icon: slot.icon, name, cost: unlock.cost, have: offer.have, onYes: pay
        }));
      }
    }
    // The name on the left, and on the right Buy (it names the price), or
    // the price or how it's earned when it can't be bought here.
    return el('div', { class: 'offer', 'data-key': key },
      el('div', { class: `offer-name${action ? ' has-action' : ''}` },
        el('span', {}, name),
        action || el('span', { class: 'offer-price' }, unlock.type === 'points' ? pts(unlock.cost) : t('shop.byAchievement'))),
      lines.map((line) => el('p', { class: 'offer-line' }, line)));
  }

  function looks(save, values) {
    return el('section', { class: 'section', 'aria-labelledby': 'looks-title' },
      el('h2', { class: 'section-title', id: 'looks-title' },
        t('looks.title'), el('span', { class: 'section-note' }, t('looks.note'))),
      el('div', { class: 'card looks-card' },
        // The preview sticks through the slots up to the win effects', its
        // last subject, then scrolls away with them.
        el('div', { class: 'look-sticky' }, preview(save), SLOTS.slice(0, stickyEnd + 1).map(slot => lookSlot(slot, save, values))),
        SLOTS.slice(stickyEnd + 1).map((slot) => lookSlot(slot, save, values))),
      // The album's looks are sold in its own shop (step 10.3).
      el('p', { class: 'album-shop-row' },
        el('span', {}, t('looks.albumShop')),
        el('a', { class: 'btn btn-secondary btn-small', href: '#album/shop' }, t('album.shop.title'))));
  }

  // One slot of looks: its name, a card per look, a locked look's details.
  function lookSlot(slot, save, values) {
    return el('div', { class: 'look-slot', role: 'group', 'aria-labelledby': `slot-${slot.id}` },
      el('h3', { class: 'look-slot-name', id: `slot-${slot.id}` }, t(`slot.${slot.id}`)),
      el('div', { class: 'swatch-grid' }, SKINS[slot.id].filter((item) => onShelf(slot.id, item, save)).map((item) => lookCard(slot.id, item, save))),
      offerPanel(slot, save, values),
      doneLine(`slot:${slot.id}`));
  }

  // ── Hints and powers ───────────────────────────────────────────────

  // One hint per row (js/play/hints.js hintRow): what it does, how many
  // you hold, and Buy on the right, which asks first unless Don't ask
  // again was ticked. Under it: when it can be used if that's not always,
  // why it can't be bought, or what was just bought.
  function powerRow(p, save) {
    const key = `power:${p.id}`;
    const offer = powerOffer(p.id, save);
    const name = t(`power.${p.id}.name`);
    const pay = (never) => {
      if (!buyPower(p.id)) return;
      if (never) store.update((s) => { s.settings.confirmHintBuy = false; });
      ui.done = { key, text: t('shop.bought', { name, n: store.held()[p.id] || 0, left: store.points() }) };
      render(key);
      paid(p.cost);
    };
    const ask = save.settings.confirmHintBuy !== false;
    const why = offer.why === 'not-for-sale' ? t('powers.earnedOnly') : whyText(offer, p.hold);
    const when = [
      p.when.length < 2 ? whenText(p.when) : null,
      p.minLength > 1 ? t('powers.minLength', { n: p.minLength }) : null
    ].filter(Boolean).join(sep());
    const done = ui.done && ui.done.key === key ? el('p', { class: 'hint-note', role: 'status' }, ui.done.text) : null;
    const line = done || ((why || when) ? el('p', { class: 'hint-why' }, [why, when].filter(Boolean).join(sep())) : null);
    return hintRow({
      power: p, held: offer.held, key,
      action: p.cost === null ? null : priceButton({
        power: p, disabled: !!offer.why,
        onclick: () => (ask
          ? confirmBuy({ icon: hintIcon(p, { size: 'lg' }), name, cost: p.cost, have: offer.have, onYes: pay, never: true })
          : pay(false))
      }),
      line
    });
  }

  function powers(save) {
    return el('section', { class: 'section', 'aria-labelledby': 'powers-title' },
      el('h2', { class: 'section-title', id: 'powers-title' },
        t('powers.title'), el('span', { class: 'section-note' }, t('powers.note'))),
      el('div', { class: 'card power-rows' },
        el('ul', { class: 'hint-list' }, OFFERED_POWERS.map((p) => powerRow(p, save)))));
  }

  // ── Achievements ───────────────────────────────────────────────────

  // Each with its reward and the looks it unlocks; earned ones show when,
  // the rest how far along you are.
  function achievementCard(a, save, values) {
    const date = save.achievements[a.id];
    const now = progress(a.test, statsFor(a, values));
    const reward = [
      ...amounts({ pts: (a.reward || {}).points || 0, hints: (a.reward || {}).power ? { [a.reward.power]: 1 } : {} }),
      ...skinsFor(a.id).map(({ slot, item }) => t('reward.unlocks', { name: t(`skin.${slot}.${item.id}`) }))
    ];
    let state = null;
    if (date) state = t('achievements.earned', { date });
    else if ('atLeast' in a.test) state = el('span', { class: 'offer-progress' }, meter(now), t('achievements.progress', { n: now.value, goal: now.goal }));
    else if (now.value !== null) state = t('achievements.best', { n: now.value });
    return el('div', { class: `card achievement${date ? ' is-earned' : ''}` },
      // Not earned yet: the same icon as a silhouette (styles.css).
      el('span', { class: 'achievement-icon', 'aria-hidden': 'true' }, ECONOMY.rewardIcons.achievement),
      el('div', { class: 'achievement-body' },
        el('p', { class: 'achievement-name' }, t(`achievement.${a.id}.name`)),
        el('p', { class: 'achievement-desc' }, t(`achievement.${a.id}.desc`)),
        reward.length ? el('p', { class: 'achievement-reward' }, reward.join(sep())) : null,
        state ? el('p', { class: 'achievement-state' }, state) : null));
  }

  // Grouped: every mode's first, untitled (the user asked, 2026-12-19),
  // then each listed mode's own, under its badge and name in its colour (achievements.js mode; the user agreed,
  // 2026-12-19). One that can't be earned yet (its mode doesn't play) isn't
  // listed; a retired one only once earned.
  function achievements(save, values) {
    const shown = listedAchievements(save);
    const earned = shown.filter((a) => save.achievements[a.id]).length;
    const groups = [{ id: null, list: shown.filter((a) => !a.mode) }]
      .concat(MODES.filter((m) => m.listed).map((m) => ({ mode: m, list: shown.filter((a) => a.mode === m.id) })))
      .filter((g) => g.list.length);
    const heading = (g) => {
      if (!g.mode) return null;
      const m = g.mode;
      return el('h3', { class: 'achievement-group', style: { '--seal-bg': `var(--color-seal-${m.seal}-bg)`, '--seal-text': `var(--color-seal-${m.seal}-text)`, '--seal-ink': `var(--color-seal-${m.seal}-ink)` } },
        el('span', { class: 'achievement-seal kanji', lang: 'ja', 'aria-hidden': 'true' }, m.numeral),
        el('span', { class: 'achievement-mode' }, t(`mode.${m.id}.name`)));
    };
    return el('section', { class: 'section', 'aria-labelledby': 'achievements-title' },
      el('h2', { class: 'section-title', id: 'achievements-title' },
        t('achievements.title'), el('span', { class: 'section-note' }, t('achievements.note', { n: earned, total: shown.length }))),
      groups.map((g) => el('div', { class: 'achievement-set' },
        heading(g),
        el('div', { class: 'achievement-list' }, g.list.map((a) => achievementCard(a, save, values))))));
  }

  root.replaceChildren(page);
  render();
  // Opened for one look (the shrine's View in Points). app.js calls
  // reveal() once a page move has put the page at its top: after the
  // slide, a smooth scroll brings the look's card to the middle, then the
  // rest of the page dims round it for a while and comes back as slowly
  // (.is-spotlight, tokens.js transition.spotlight; the user asked,
  // 2026-12-18). Under reduced motion it's there at once, ringed.
  let target = ctx.focus;
  ctx.focus = null;
  let stopSpot = () => {};
  return {
    reveal() {
      const key = target;
      target = null;
      if (!key) return;
      // The page may draw again meanwhile, so the card is found by its key
      // each time.
      stopSpot = spotlight(() => page.querySelector(`.swatch[data-key="${key}"]`));
    },
    refresh: () => render(),
    destroy() {
      stopSpot();
      clearTimeout(previewTimer);
      if (watcher) watcher.disconnect();
      closeBuy();
      cancelAnimationFrame(dockFrame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (header) header.style.removeProperty('--dock');
    }
  };
}
