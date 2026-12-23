/*
 * What's new (js/config/news.js): the sheet, and the tour its Show me runs.
 *
 *   newsDue(save)          the entry a save should see now, or null
 *   openNews(news, opts)   the sheet: a hero card per item, Close and Show me
 *   tour(steps)            points at each step's target in turn
 *
 * The tour dims the page round one thing at a time, the way the shrine's
 * View in Points spotlights a look (.tour-target, a shadow as big as the
 * screen), with a tip beside it: which step, the item's line, Close and
 * Next (Done on the last). A veil over the page keeps taps for the tip.
 * Esc, Close or leaving the page ends it.
 */
import { t } from './i18n.js';
import { el, openSheet, closeSheet, dismissable, scrollToCentre } from './dom.js';
import { NEWS } from './registry.js';

export const latestNews = () => NEWS[NEWS.length - 1] || null;

// Due once, to every player, until it's seen: a returning player on their
// next visit, a new one once the first visit's tips are put away (app.js
// showNews() says when).
export function newsDue(save) {
  const news = latestNews();
  return news && save.settings.newsSeen !== news.id ? news : null;
}

let dialog = null;

// The sheet: a hero card per item, its picture big on its own ground
// (.news-card.is-<id>), its name and line under it. icon(item) draws the
// picture; onShow runs the tour, onClose hears it close either way.
export function openNews(news, { icon, onShow, onClose }) {
  if (!dialog) {
    dialog = dismissable(el('dialog', { class: 'sheet news-sheet', 'aria-labelledby': 'news-title' }));
    document.body.append(dialog);
  }
  let shown = false;
  const done = () => {
    dialog.removeEventListener('close', done);
    if (onClose) onClose(shown);
  };
  dialog.addEventListener('close', done);
  dialog.replaceChildren(el('div', { class: 'sheet-body' },
    el('h2', { class: 'sheet-title', id: 'news-title' }, t(`news.entry.${news.id}`)),
    el('ul', { class: 'news-list' }, news.items.map((item) => el('li', { class: `news-card is-${item.id}` },
      el('div', { class: 'news-hero', 'aria-hidden': 'true' }, icon(item)),
      el('div', { class: 'news-body' },
        el('h3', { class: 'news-name' }, t(`news.item.${item.id}.name`)),
        el('p', { class: 'news-desc' }, t(`news.item.${item.id}.desc`)))))),
    el('div', { class: 'btn-row news-actions' },
      el('button', { class: 'btn btn-ghost', type: 'button', 'data-id': 'news-close', onclick: () => closeSheet(dialog) },
        t('news.close')),
      el('button', {
        class: 'btn btn-primary', type: 'button', 'data-id': 'news-show',
        onclick: () => { shown = true; closeSheet(dialog); onShow(); }
      }, t('news.show')))));
  openSheet(dialog);
  // Show me takes the focus, but the sheet opens at its top, so the title
  // and the first card show on a short screen.
  dialog.querySelector('[data-id="news-show"]').focus({ preventScroll: true });
  dialog.scrollTop = 0;
}

export function closeNews() {
  if (dialog && dialog.open) closeSheet(dialog);
}

// ── The tour ─────────────────────────────────────────────────────────

let active = null;

// The page under a tour can't be used until it ends, by Tab or a screen
// reader either.
const behind = (on) => document.querySelectorAll('.app-header, .app-main, .app-footer').forEach((node) => { node.inert = on; });

// steps: [{ id, find }], find() giving the element to point at, or a list
// lit together (the first casts the dimming and the rest, later in the
// page, sit over it: .tour-also), or null: the step is skipped. It may
// instead give { target, tip, undo }: a stand-in put on the page for the
// step (the album before a first game), the text key its tip says, and
// what takes the stand-in away again. Resolves when the tour ends.
export function tour(steps) {
  endTour();
  // Which steps have something to point at (a stand-in made to count is
  // taken away again at once).
  const list = steps.filter((s) => {
    const found = s.find();
    if (found && found.undo) found.undo();
    return !!found;
  });
  if (!list.length) return Promise.resolve();
  return new Promise((resolve) => {
    const veil = el('div', { class: 'tour-veil', 'aria-hidden': 'true' });
    const tip = el('div', { class: 'tour-tip', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tour-title', 'aria-describedby': 'tour-text' });
    const arrow = el('span', { class: 'tour-arrow', 'aria-hidden': 'true' });
    let at = 0;
    let undo = null;     // takes away the step's stand-in, if it put one
    let target = null;   // the elements lit now
    let frame = 0;
    let stood = null;    // the last real element pointed at: the focus goes there at the end
    const lit = (on) => (target || []).forEach((node, i) => node.classList.toggle(i ? 'tour-also' : 'tour-target', on));
    // Everything lit, as one box.
    const bounds = () => target.map((node) => node.getBoundingClientRect()).reduce((a, b) => ({
      top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom),
      left: Math.min(a.left, b.left), right: Math.max(a.right, b.right)
    }));
    const inHeader = () => { const head = document.querySelector('.app-header'); return !!head && head.contains(target[0]); };

    const place = () => {
      frame = 0;
      if (!target || !target[0].isConnected) return;
      const head = document.querySelector('.app-header');
      const top = head && !inHeader() ? head.getBoundingClientRect().bottom : 0;
      const box = bounds();
      box.width = box.right - box.left;
      const tipBox = tip.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(tip).getPropertyValue('--tour-gap')) || 0;
      const margin = parseFloat(getComputedStyle(tip).getPropertyValue('--tour-margin')) || 0;
      // Under the target where it fits, else over it; where neither fits
      // (a tall target on a short screen), at the screen's foot, arrowless.
      const fitsBelow = box.bottom + gap + tipBox.height <= window.innerHeight - margin;
      const fitsAbove = box.top - gap - tipBox.height >= top + margin;
      const below = fitsBelow || !fitsAbove;
      const loose = !fitsBelow && !fitsAbove;
      // A phone on its side: at the screen's right edge instead, where a
      // card has the least to cover, in the middle under the header.
      const side = loose && window.innerWidth > window.innerHeight && window.innerWidth >= tipBox.width * 2;
      const y = side ? Math.max(top, top + (window.innerHeight - top - tipBox.height) / 2)
        : fitsBelow ? box.bottom + gap
          : fitsAbove ? box.top - gap - tipBox.height
            : window.innerHeight - margin - tipBox.height;
      tip.classList.toggle('is-loose', loose);
      tip.classList.toggle('is-side', side);
      const centre = box.left + box.width / 2;
      const x = Math.min(Math.max(centre - tipBox.width / 2, margin), window.innerWidth - margin - tipBox.width);
      tip.style.top = `${Math.round(y)}px`;
      tip.style.left = side ? '' : `${Math.round(x)}px`;   // at the side, styles.css .is-side
      tip.classList.toggle('is-above', !below);
      tip.style.setProperty('--arrow-x', `${Math.round(Math.min(Math.max(centre - x, margin * 2), tipBox.width - margin * 2))}px`);
    };
    const later = () => { if (!frame) frame = requestAnimationFrame(place); };

    const clear = () => {
      lit(false);
      if (undo) undo();
      undo = null;
    };
    const show = async () => {
      clear();
      const step = list[at];
      let found = step.find();
      let tipKey = `news.item.${step.id}.tip`;
      const real = !(found && found.target);
      if (!real) {
        undo = found.undo || null;
        tipKey = found.tip || tipKey;
        found = found.target;
      }
      target = found ? [].concat(found) : null;
      if (!target || !target.length) { target = null; next(); return; }
      if (real) stood = target[0];
      tip.classList.remove('is-in');
      lit(true);
      const last = at === list.length - 1;
      tip.replaceChildren(arrow,
        el('p', { class: 'tour-step' }, t('news.step', { n: at + 1, of: list.length })),
        el('p', { class: 'tour-title', id: 'tour-title' }, t(`news.item.${step.id}.name`)),
        el('p', { class: 'tour-text', id: 'tour-text' }, t(tipKey)),
        el('div', { class: 'tour-actions' },
          el('button', { class: 'btn btn-ghost btn-small', type: 'button', 'data-id': 'tour-close', onclick: () => end() },
            t('news.close')),
          el('button', { class: 'btn btn-primary btn-small', type: 'button', 'data-id': 'tour-next', onclick: next },
            t(last ? 'news.done' : 'news.next'))));
      // The header stays put; anything else glides to the middle first.
      if (!inHeader()) await scrollToCentre(target.length > 1 ? spanOf(target) : target[0]);
      if (active !== api) return;
      place();
      tip.classList.add('is-in');
      tip.querySelector('[data-id="tour-next"]').focus();
    };
    const next = () => {
      at += 1;
      if (at >= list.length) end();
      else show();
    };
    const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); end(); } };
    const end = () => {
      if (active !== api) return;
      active = null;
      if (frame) cancelAnimationFrame(frame);
      clear();
      behind(false);
      // The keyboard carries on from the thing last pointed at.
      const on = tip.contains(document.activeElement);
      veil.remove();
      tip.remove();
      if (on && stood && stood.isConnected) {
        const next = stood.matches('a, button') ? stood : stood.querySelector('a, button');
        if (next) next.focus({ preventScroll: true });
      }
      window.removeEventListener('scroll', later);
      window.removeEventListener('resize', later);
      window.removeEventListener('hashchange', end);
      document.removeEventListener('keydown', onKey);
      resolve();
    };
    const api = { end };
    active = api;
    behind(true);
    document.body.append(veil, tip);
    window.addEventListener('scroll', later, { passive: true });
    window.addEventListener('resize', later);
    window.addEventListener('hashchange', end);
    document.addEventListener('keydown', onKey);
    show();
  });
}

// Something scrollToCentre() can measure: the box round several elements.
function spanOf(nodes) {
  return {
    getBoundingClientRect: () => {
      const boxes = nodes.map((node) => node.getBoundingClientRect());
      const top = Math.min(...boxes.map((b) => b.top));
      return { top, height: Math.max(...boxes.map((b) => b.bottom)) - top };
    }
  };
}

export function endTour() {
  if (active) active.end();
}
