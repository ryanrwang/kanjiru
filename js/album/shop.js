/*
 * The album's shop (#album/shop, step 10.3): the Daruma's hats, outfits,
 * held items, faces and poses, and the scroll's brocade (js/config/album.js),
 * bought and worn like the Points page's looks (js/shop.js), with the same
 * cards (styles.css .swatch). Opened from the scroll's head; the header
 * reads 漢 › Album shop, with Close.
 *
 * On top, sticky under the header, the Daruma on the scroll's mounting,
 * wearing what's picked: a locked look whose details are open (to try it
 * on before buying), else what's worn. Each look's card shows the Daruma
 * wearing it, or for a brocade, the brocade. A look's details: its price
 * and Buy (asked first, as on the Points page), how to earn it, or which
 * looks it comes with (By season).
 *
 *   const page = openAlbumShop(root, { onWallet, focus });
 *   page.reveal();    // the shrine's View: the look's card, spotlit
 */
import { ALBUM_SLOTS, ALBUM_LOOKS, ACHIEVEMENT, LOOKS } from '../registry.js';
import { t } from '../i18n.js';
import { el, growIn, shrinkOut } from '../dom.js';
import * as store from '../store.js';
import { isUnlocked, skinOffer, buySkin, onShelf, wear, isNew } from '../shop.js';
import { progress, statsFor } from '../engine/stats.js';
import { achievementStats } from '../play/rewards.js';
import { bump } from '../toast.js';
import { coin } from '../coin.js';
import { confirmBuy, spotlight, LOCK, CHECK, icon, lockText, seasonText, day, meter } from '../points.js';
import { albumGames, darumaKanji, chapterNow } from './scroll.js';
import { darumaSvg, loadDaruma, albumLook } from './daruma.js';
import { brocadeUrl, loadScenery } from './draw.js';

const pts = (n) => t('currency.amount', { n });

// The slots the shop lists: those with a look to choose between.
const SHOWN = ALBUM_SLOTS.filter((slot) => (ALBUM_LOOKS[slot.id] || []).length > 1);
// The Daruma's slots (the brocade dresses the scroll).
const DARUMA = ['hat', 'outfit', 'held', 'face', 'pose'];

export function openAlbumShop(root, ctx) {
  // offer: the locked look whose details show; done: a purchase's line.
  const ui = { offer: null, done: null, picked: null };
  const page = el('section', { class: 'page album-shop', 'aria-labelledby': 'album-shop-title' });
  root.replaceChildren(page);
  let set = null;

  // What the Daruma wears in the preview: a locked look whose details are
  // open, over what's worn.
  function previewLook(save) {
    const look = albumLook(save);
    const [, slot, id] = /^album:([a-z]+):(.+)$/.exec(ui.offer || '') || [];
    if (slot) look[slot] = id;
    return look;
  }

  function preview(save, kanji, season) {
    const look = previewLook(save);
    const stage = el('div', { class: 'shop-stage', style: { '--brocade': `url(${brocadeUrl(look.brocade, set)})` } },
      el('div', { class: 'shop-paper' }));
    stage.firstChild.innerHTML = darumaSvg(kanji, look, { season, label: t('album.daruma', { kanji }) });
    return el('div', { class: 'shop-preview' }, stage,
      el('div', { class: 'shop-side' },
        el('p', { class: 'shop-wallet' },
          el('span', { class: 'wallet-icon', 'aria-hidden': 'true' }, coin()),
          el('span', { class: 'shop-wallet-number' }, String(store.points(save))),
          el('span', { class: 'visually-hidden' }, t('currency.unit'))),
        el('p', { class: 'shop-note' }, t('album.shop.note'))));
  }

  // A look's example: the Daruma wearing it (with what's worn otherwise),
  // or a brocade's cloth.
  function example(slot, item, save, kanji, season) {
    if (slot === 'brocade') {
      return el('span', { class: 'swatch-preview brocade-stage', 'aria-hidden': 'true', style: { '--brocade': `url(${brocadeUrl(item.id, set)})` } },
        el('span', { class: 'brocade-paper' }));
    }
    const look = { ...albumLook(save), [slot]: item.id };
    const node = el('span', { class: 'swatch-preview daruma-stage', 'aria-hidden': 'true' });
    node.innerHTML = darumaSvg(kanji, look, { season, tight: true });
    return node;
  }

  function use(slot, item) {
    wear(slot, item.id);
    ui.offer = null;
    ui.done = null;
    ui.picked = `album:${slot}:${item.id}`;
    render(ui.picked);
  }

  function toggle(key) {
    const was = ui.offer;
    ui.offer = ui.offer === key ? null : key;
    ui.done = null;
    const open = was && page.querySelector(`.offer[data-key="${was}"]`);
    if (open && !ui.offer) {
      shrinkOut(open).then(() => { if (!ui.offer) render(key); });
      return;
    }
    render(key);
    const panel = !was && ui.offer && page.querySelector(`.offer[data-key="${ui.offer}"]`);
    if (panel) growIn(panel);
  }

  function lookCard(slot, item, save, kanji, season) {
    const key = `album:${slot}:${item.id}`;
    const unlocked = isUnlocked(slot, item, save);
    const on = save.settings[slot] === item.id;
    const name = t(`skin.${slot}.${item.id}`);
    const state = on ? t('looks.inUse') : !unlocked ? lockText(item.unlock) : '';
    const season2 = item.available && !unlocked ? el('span', { class: 'swatch-season' }, seasonText(item.available)) : null;
    const fresh = isNew(slot, item, save);
    const badge = on ? icon(CHECK, `swatch-badge is-on${ui.picked === key ? ' is-new' : ''}`)
      : !unlocked ? icon(LOCK, 'swatch-badge')
        : fresh ? el('span', { class: 'swatch-new' }, t('looks.new')) : null;
    const sep = t('reward.sep');
    return el('button', {
      class: `swatch${unlocked ? '' : ' is-locked'}${ui.offer === key ? ' is-open' : ''}`,
      type: 'button', 'data-key': key, 'aria-pressed': String(on),
      'aria-expanded': unlocked ? null : String(ui.offer === key),
      onclick: () => (unlocked ? use(slot, item) : toggle(key))
    },
      example(slot, item, save, kanji, season),
      badge,
      el('span', { class: 'swatch-name' }, name),
      season2,
      el('span', { class: `swatch-state${on ? ' is-on' : ''}` },
        !unlocked ? el('span', { class: 'visually-hidden' }, `${sep}${t('looks.locked')}${sep}`) : state ? el('span', { class: 'visually-hidden' }, sep) : null,
        fresh ? el('span', { class: 'visually-hidden' }, `${sep}${t('looks.new')}`) : null,
        el('span', { class: 'swatch-state-text' }, state)));
  }

  // The open locked look of a slot: how to get it, and Buy when it's for sale.
  function offerPanel(slot, save, earning) {
    const item = (ALBUM_LOOKS[slot.id] || []).find((x) => ui.offer === `album:${slot.id}:${x.id}`);
    if (!item) return null;
    const key = `album:${slot.id}:${item.id}`;
    const offer = skinOffer(slot.id, item, save);
    const name = t(`skin.${slot.id}.${item.id}`);
    const unlock = item.unlock;
    const lines = [];
    let action = null;
    const pay = () => {
      if (!buySkin(slot.id, item.id)) return;
      wear(slot.id, item.id);
      ui.offer = null;
      ui.picked = key;
      ui.done = { key: `slot:${slot.id}`, text: t('shop.boughtSkin', { name, left: store.points() }) };
      render(key);
      bump(page.querySelector('.shop-wallet-number'), -unlock.cost);
      ctx.onWallet();
    };
    if (item.available && !offer.owned) lines.push(t('shop.seasonal', { from: day(item.available.from), to: day(item.available.to) }));
    if (offer.owned) lines.push(t('shop.owned'));
    else if (unlock.type === 'owns') {
      // The looks it comes with, each ticked once owned.
      lines.push(t('album.shop.owns'));
      lines.push(el('span', { class: 'offer-owns' }, unlock.ids.map((id) => {
        const other = (LOOKS[unlock.slot] || []).find((x) => x.id === id);
        const have = other && isUnlocked(unlock.slot, other, save);
        return el('span', { class: `offer-own${have ? ' is-owned' : ''}` },
          have ? icon(CHECK, 'offer-own-tick') : null, t(`skin.${unlock.slot}.${id}`),
          el('span', { class: 'visually-hidden' }, have ? ` (${t('shop.owned')})` : ''));
      })));
    } else if (unlock.type === 'achievement' && ACHIEVEMENT[unlock.id]) {
      const a = ACHIEVEMENT[unlock.id];
      const now = progress(a.test, statsFor(a, earning));
      lines.push(t('shop.earn', { name: t(`achievement.${a.id}.name`), desc: t(`achievement.${a.id}.desc`) }));
      if ('atLeast' in a.test) lines.push(el('span', { class: 'offer-progress' }, meter(now), t('achievements.progress', { n: now.value, goal: now.goal })));
    } else {
      if (offer.why === 'short') lines.push(t('shop.short', { n: offer.need }));
      if (offer.why === 'season') lines.push(t('shop.season'));
      if (offer.why !== 'season') {
        action = el('button', {
          class: 'btn btn-secondary btn-small', type: 'button', disabled: !!offer.why,
          onclick: () => confirmBuy({ icon: slot.icon, name, cost: unlock.cost, have: offer.have, onYes: pay })
        }, t('shop.buyFor', { cost: unlock.cost }));
      }
    }
    // The name on the left, and on the right Buy (it names the price), or
    // the price or how it's had when it can't be bought here.
    return el('div', { class: 'offer', 'data-key': key },
      el('div', { class: `offer-name${action ? ' has-action' : ''}` },
        el('span', {}, name),
        action || el('span', { class: 'offer-price' }, unlock.type === 'points' ? pts(unlock.cost) : unlock.type === 'owns' ? t('album.shop.free') : t('shop.byAchievement'))),
      lines.map((line) => el('p', { class: 'offer-line' }, line)));
  }

  let doneShown = null;
  const doneLine = (key) => {
    if (!ui.done || ui.done.key !== key) return null;
    const fresh = ui.done !== doneShown;
    doneShown = ui.done;
    return el('p', { class: `status-line is-ok${fresh ? ' is-new' : ''}`, role: 'status' }, ui.done.text);
  };

  function lookSlot(slot, save, earning, kanji, season) {
    return el('div', { class: `look-slot${DARUMA.includes(slot.id) ? ' is-daruma' : ''}`, role: 'group', 'aria-labelledby': `slot-${slot.id}` },
      el('h3', { class: 'look-slot-name', id: `slot-${slot.id}` }, t(`slot.${slot.id}`)),
      el('div', { class: 'swatch-grid' }, ALBUM_LOOKS[slot.id].filter((item) => onShelf(slot.id, item, save)).map((item) => lookCard(slot.id, item, save, kanji, season))),
      offerPanel(slot, save, earning),
      doneLine(`slot:${slot.id}`));
  }

  function render(focusKey = null) {
    const save = store.get();
    const games = albumGames(save.history);
    const kanji = darumaKanji(games);
    const { season } = chapterNow(games);
    const earning = achievementStats(save);
    page.replaceChildren(
      el('h2', { class: 'visually-hidden', id: 'album-shop-title' }, t('album.shop.title')),
      preview(save, kanji, season),
      el('div', { class: 'card looks-card' }, SHOWN.map((slot) => lookSlot(slot, save, earning, kanji, season))));
    ui.picked = null;
    if (focusKey) {
      const target = page.querySelector(`[data-key="${focusKey}"] button:not(:disabled)`) || page.querySelector(`button[data-key="${focusKey}"]`);
      if (target) target.focus({ preventScroll: true });
    }
  }

  // The preview sticks under the header, however tall it is.
  const header = document.querySelector('.app-header');
  const fit = () => { if (header) page.style.setProperty('--head-h', `${header.offsetHeight}px`); };
  window.addEventListener('resize', fit);
  render();
  fit();
  // The Daruma's layers and the brocades' version, then drawn again.
  Promise.all([loadDaruma(), loadScenery((LOOKS.scenery || [])[0].set)]).then(([, loaded]) => {
    set = loaded;
    if (page.isConnected) render();
  });

  let target = ctx.focus || null;
  let stopSpot = () => {};
  return {
    reveal() {
      const key = target;
      target = null;
      if (key) stopSpot = spotlight(() => page.querySelector(`.swatch[data-key="${key}"]`));
    },
    refresh: () => render(),
    destroy() {
      stopSpot();
      window.removeEventListener('resize', fit);
    }
  };
}
