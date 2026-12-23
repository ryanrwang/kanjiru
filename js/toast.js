/*
 * Toasts: a short note at the top of the screen that goes by itself
 * (achievements, streak rewards, bonus hints, what Undo can take back), and
 * the "+50" that rises from a points total when it changes.
 *
 *   toast({ icon, title, body, action })
 *     body     a line, or a list of them
 *     action   { label, run }: a button (Undo); the toast goes when it's used
 *   dismiss(node)           // the toast it returned, now
 *   bump(node, +50)         // node: where the points show
 *
 * Each toast has an × too. While a mouse is over the toasts, or the keyboard
 * is in them, none of them times out (WCAG 2.2.1), so nothing moves under
 * the pointer either.
 *
 * The toasts sit in a popover where the browser has them, so they show over
 * an open sheet too. Under reduced motion nothing moves: they appear, stay
 * and go.
 */
import { t } from './i18n.js';
import { el } from './dom.js';

const CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>';

const ms = (key) => parseFloat(window.TOKENS.active().transition[key]) || 0;

// A timeout that can stand still: hold() stops it, go() runs what's left.
export function pausable(run, time) {
  let left = time;
  let since = 0;
  let id = null;
  const timer = {
    hold() {
      if (id === null) return;
      clearTimeout(id);
      id = null;
      left -= Date.now() - since;
    },
    go() {
      if (id !== null) return;
      since = Date.now();
      id = setTimeout(run, Math.max(0, left));
    },
    stop() { clearTimeout(id); id = null; }
  };
  timer.go();
  return timer;
}

let box = null;
const timers = new Map();   // toast → its timer
const holds = new Set();    // why the timers stand still: 'mouse', 'focus'
let cameFrom = null;        // where the focus was before it came into the toasts

function hold(why, on) {
  if (on) holds.add(why);
  else holds.delete(why);
  timers.forEach((timer) => (holds.size ? timer.hold() : timer.go()));
}

function shelf() {
  if (!box) {
    box = el('div', { class: 'toasts', role: 'status', 'aria-live': 'polite', popover: 'manual' });
    // A tap is no hover: it would hold the toasts until the next tap.
    box.addEventListener('pointerover', (event) => { if (event.pointerType !== 'touch') hold('mouse', true); });
    box.addEventListener('pointerleave', () => hold('mouse', false));
    box.addEventListener('focusin', (event) => {
      if (event.relatedTarget && !box.contains(event.relatedTarget)) cameFrom = event.relatedTarget;
      hold('focus', true);
    });
    box.addEventListener('focusout', (event) => { if (!box.contains(event.relatedTarget)) hold('focus', false); });
    document.body.append(box);
  }
  // Again on every toast, so it comes up over a sheet opened since; the
  // focus stays where it was if that's a toast.
  if (box.showPopover) {
    const focused = box.contains(document.activeElement) ? document.activeElement : null;
    try {
      if (box.matches(':popover-open')) box.hidePopover();
      box.showPopover();
    } catch (e) { /* no popovers: it's a fixed box instead */ }
    if (focused) focused.focus({ preventScroll: true });
  }
  return box;
}

export function dismiss(node) {
  if (!node.isConnected || node.classList.contains('is-leaving')) return;
  timers.get(node).stop();
  timers.delete(node);
  node.classList.add('is-leaving');
  // The focus goes back where it came from, not lost with the toast.
  if (node.contains(document.activeElement)) {
    document.activeElement.blur();
    if (cameFrom && cameFrom.isConnected) cameFrom.focus({ preventScroll: true });
  }
  setTimeout(() => {
    node.remove();
    if (box.children.length) return;
    // The last one gone from under the pointer says no goodbye.
    holds.clear();
    if (box.hidePopover) {
      try { box.hidePopover(); } catch (e) { /* already hidden */ }
    }
  }, ms('base'));
}

export function toast({ icon = '', title, body = '', action = null }) {
  const lines = (Array.isArray(body) ? body : [body]).filter(Boolean);
  const close = el('button', {
    class: 'icon-btn toast-close', type: 'button', 'aria-label': t('toast.dismiss'), title: t('toast.dismiss'),
    onclick: () => dismiss(node)
  });
  close.innerHTML = CLOSE;
  const node = el('div', { class: 'toast' },
    icon ? el('span', { class: 'toast-icon', 'aria-hidden': 'true' }, icon) : null,
    el('span', { class: 'toast-text' },
      el('span', { class: 'toast-title' }, title),
      lines.map((line) => el('span', { class: 'toast-body' }, line))),
    action ? el('button', {
      class: 'btn btn-secondary btn-small toast-action', type: 'button',
      onclick: () => { dismiss(node); action.run(); }
    }, action.label) : null,
    close);
  shelf().append(node);
  const timer = pausable(() => dismiss(node), ms('toast'));
  timers.set(node, timer);
  if (holds.size) timer.hold();
  return node;
}

// "+50" (or "−60") rising from a points total, then gone. The node gets
// position: relative from .has-bump.
export function bump(node, delta) {
  if (!node || !delta) return;
  node.classList.add('has-bump');
  const tag = el('span', { class: `points-bump${delta < 0 ? ' is-spent' : ''}`, 'aria-hidden': 'true' },
    delta > 0 ? t('reward.points', { n: delta }) : t('reward.spent', { n: -delta }));
  node.append(tag);
  setTimeout(() => tag.remove(), ms('long') * 2);
}
