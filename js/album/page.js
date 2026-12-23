/*
 * The album (#album, step 10.3): every game played as an endless picture
 * scroll, newest at the top under the Daruma, older games down the page
 * (docs/DESIGN.md, "Shop, modes and album"). Opened from its card on the
 * play page (app.js); the header reads 漢 › Album, with Close.
 *
 * The scroll is laid out from history (js/album/scroll.js) and drawn item by
 * item (js/album/draw.js); only the items near the screen are in the page,
 * so a scroll of hundreds of games scrolls as smoothly as one of ten. A
 * segment opens its word's card (js/album/card.js). The Daruma wears the
 * newest win's first kanji and the player's looks from the album's shop
 * (#album/shop, js/album/shop.js), whose button sits on the scroll's head.
 *
 *   const page = openAlbum(root, ctx);   page.destroy();
 *
 * ctx: ready (a promise: the game's data), game() ({ data, engine, glyph }),
 * listReady(mode) (a list in a file of its own, loaded), onDeleted() (a game
 * was deleted: the header's streak).
 */
import { ALBUM, LOOKS, MODE } from '../registry.js';
import { t } from '../i18n.js';
import { el, motion } from '../dom.js';
import * as store from '../store.js';
import { anyNew } from '../shop.js';
import { ask } from '../confirm.js';
import { toast } from '../toast.js';
import { listPending } from '../engine/data.js';
import { dayText } from '../history.js';
import { albumGames, layScroll, itemAt, pieceFor } from './scroll.js';
import { loadScenery, drawItem, waterDefs, brocadeUrl, rollerUrl } from './draw.js';
import { loadDaruma, albumLook } from './daruma.js';
import { openCard, closeCard } from './card.js';

// The word's brush font, from Google Fonts, the first time the album opens.
let fontAsked = false;
export function loadBrushFont() {
  if (fontAsked || !ALBUM.font) return;
  fontAsked = true;
  const family = encodeURIComponent(ALBUM.font).replace(/%20/g, '+');
  document.head.append(el('link', { rel: 'stylesheet', crossorigin: '', href: `https://fonts.googleapis.com/css2?family=${family}&display=swap` }));
}

const ROLLER_H = ALBUM.sizes.roller;   // its knobs keep their shape

export function openAlbum(root, ctx) {
  let save = store.get();
  let look = albumLook(save);
  const scenery = (LOOKS.scenery || []).find((x) => x.id === look.scenery) || LOOKS.scenery[0];
  loadBrushFont();

  const paper = el('div', { class: 'scroll-paper', role: 'list', 'aria-label': t('album.list') });
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defs.setAttribute('class', 'scroll-defs');
  defs.setAttribute('aria-hidden', 'true');
  const roller = (bottom) => el('div', { class: `scroll-roller${bottom ? ' is-bottom' : ''}`, 'aria-hidden': 'true' });
  const cord = el('span', { class: 'scroll-cord', 'aria-hidden': 'true' });
  cord.innerHTML = '<svg viewBox="0 0 96 40"><path d="M8 40 L48 6 L88 40"/><path d="M44 6 a4 4 0 1 1 8 0"/></svg>';
  const mount = el('div', { class: 'scroll-mount' },
    el('div', { class: 'scroll-band', 'aria-hidden': 'true' }), paper, el('div', { class: 'scroll-band', 'aria-hidden': 'true' }));
  const shopLink = el('a', { class: 'btn btn-secondary btn-small album-shop-link', href: '#album/shop' });
  const scroll = el('div', { class: `scroll${scenery.ink ? ' is-ink' : ''}`, 'data-brocade': look.brocade }, shopLink, cord, roller(false), mount, roller(true));
  const topBtn = el('button', {
    class: 'btn btn-secondary album-top', type: 'button', hidden: true,
    onclick: () => window.scrollTo({ top: 0, behavior: motion('page') ? 'smooth' : 'auto' })
  }, el('span', { 'aria-hidden': 'true' }, `${ALBUM.icons.top} `), t('album.top'));
  const page = el('section', { class: 'page album-page', 'aria-labelledby': 'album-heading' },
    el('h2', { class: 'visually-hidden', id: 'album-heading' }, t('album.title')),
    defs, scroll, topBtn);
  root.replaceChildren(page);

  let set = { id: scenery.set, v: '', parts: {} };
  let layout = { items: [], total: 0 };
  let W = 0;
  let mounted = new Map();   // item index → its node

  function shopLabel() {
    const fresh = anyNew(save, true);
    shopLink.replaceChildren(...[el('span', { 'aria-hidden': 'true' }, `${ALBUM.icons.shop} `), t('album.shop.open'),
      fresh ? el('span', { class: 'head-dot', 'aria-hidden': 'true' }) : null].filter(Boolean));
    shopLink.setAttribute('aria-label', t(fresh ? 'album.shop.openNew' : 'album.shop.open'));
  }

  function build() {
    save = store.get();
    look = albumLook(save);
    layout = layScroll(albumGames(save.history));
    // Room under the head for the line that says it's empty.
    paper.style.height = `${layout.total + (layout.items.length > 1 ? 0 : 96)}px`;
  }

  function paperTop() { return paper.getBoundingClientRect().top + window.scrollY; }

  const drawCtx = () => ({ set, W, look, dayText });
  function render() {
    const { items } = layout;
    if (!items.length) return;
    const vh = window.innerHeight;
    const y0 = window.scrollY - paperTop() - vh * 0.75;
    const from = itemAt(items, Math.max(0, y0));
    const to = itemAt(items, Math.max(0, y0 + vh * 2.5));
    mounted.forEach((node, k) => { if (k < from || k > to) { node.remove(); mounted.delete(k); } });
    const ctxNow = drawCtx();
    // From the last up, each new one goes in before the one after it, so
    // Tab and screen readers follow the scroll whichever way it was scrolled.
    let after = null;
    for (let k = to; k >= from; k--) {
      let node = mounted.get(k);
      if (!node) {
        const tpl = document.createElement('template');
        tpl.innerHTML = drawItem(items[k], ctxNow, items);
        node = tpl.content.firstElementChild;
        mounted.set(k, node);
        paper.insertBefore(node, after);
      }
      after = node;
    }
    topBtn.hidden = window.scrollY < vh;
  }

  function redraw() {
    // The word with the keyboard's focus keeps it; one deleted passes it on
    // to the next word down, else the last, else Close.
    const on = paper.contains(document.activeElement) ? document.activeElement.closest('.seg') : null;
    mounted.forEach((node) => node.remove());
    mounted = new Map();
    W = paper.clientWidth || 360;
    render();
    if (!on) return;
    const words = [...paper.querySelectorAll('.seg')];
    const next = words.find((node) => Number(node.dataset.k) >= Number(on.dataset.k)) || words[words.length - 1]
      || document.getElementById('page-close');
    next.focus({ preventScroll: true });
  }

  // The scroll's mounting: its brocade, and the set's roller, whose knobs
  // keep their shape while the rod between them stretches.
  function dress() {
    scroll.style.setProperty('--brocade', `url(${brocadeUrl(look.brocade, set)})`);
    const r = set.parts.roller;
    const src = rollerUrl(set);
    scroll.classList.toggle('has-roller', !!src);
    if (src) {
      const k = ROLLER_H / r.h;
      const sl = r.slice || [Math.round(r.w * 0.12), Math.round(r.w * 0.12)];
      scroll.style.setProperty('--roller-img', `url(${src})`);
      scroll.style.setProperty('--roller-ls', sl[0]);
      scroll.style.setProperty('--roller-rs', sl[1]);
      scroll.style.setProperty('--roller-l', `${Math.round(sl[0] * k)}px`);
      scroll.style.setProperty('--roller-r', `${Math.round(sl[1] * k)}px`);
    }
    defs.innerHTML = `<defs>${waterDefs(set)}</defs>`;
  }

  // One render a frame at most while scrolling.
  let frame = 0;
  const onScroll = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; render(); }); };
  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if ((paper.clientWidth || 360) !== W) redraw(); else render(); }, 120);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);

  // Deleting a game from its card: one ask, as on the play page; it leaves
  // the scroll, and the card shows the word's other games, if any.
  async function deleteGame(g, it) {
    const pick = await ask({
      icon: '🗑️',
      title: t('history.deleteTitle'),
      body: t('history.deleteBody', { answer: g.answer }),
      options: [{ id: 'delete', name: t('history.deleteYes'), desc: t('history.deleteDesc'), danger: true }]
    });
    if (pick !== 'delete' || !page.isConnected) return;
    store.deleteGame(g.modeId, g.key);
    toast({ icon: '🗑️', title: t('history.deleted', { answer: g.answer }) });
    closeCard();
    build();
    redraw();
    if (ctx.onDeleted) ctx.onDeleted();
    // Its word's card again, at the newest game it still has.
    const again = layout.items.find((x) => x.type === 'seg' && x.g.answer === it.g.answer);
    if (again) show(again, paper.querySelector(`.seg[data-k="${layout.items.indexOf(again)}"]`));
  }

  async function show(it, from) {
    await ctx.ready;
    const game = ctx.game();
    if (!game || !game.data || !page.isConnected) return;
    const mode = MODE[it.g.modeId];
    if (mode && listPending(game.data, mode.answers)) {
      const ok = await ctx.listReady(mode);
      if (!ok || !page.isConnected) return;
    }
    openCard({
      it, piece: pieceFor(it, (name) => !!set.parts[name]),
      data: game.data, engine: game.engine, glyph: game.glyph, save: store.get(),
      onDelete: (g) => deleteGame(g, it), from
    });
  }

  paper.addEventListener('click', (event) => {
    const button = event.target.closest('.seg');
    if (!button) return;
    const it = layout.items[Number(button.dataset.k)];
    if (it) show(it, button);
  });

  build();
  shopLabel();
  dress();
  redraw();
  // The art: the scenery's set and the Daruma's layers, then drawn again.
  Promise.all([loadScenery(scenery.set), loadDaruma()]).then(([loaded]) => {
    if (!page.isConnected) return;
    set = loaded;
    dress();
    redraw();
  });

  return {
    refresh() { build(); shopLabel(); redraw(); },
    destroy() {
      closeCard();
      cancelAnimationFrame(frame);
      clearTimeout(resizeTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    }
  };
}
