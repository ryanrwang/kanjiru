/*
 * Undo for whatever replaced the save (step 9.2): Replace, Merge, Reset
 * achievements and Delete all data. js/store.js keeps the save from before
 * for rules.js undo.days; this offers it back.
 *
 *   offerUndo({ icon, title })   the toast that says it's done, with Undo
 *                                when a copy was kept
 *   undo()                       puts the copy back and says so
 *   forgetCopy()                 Delete for good (js/settings.js)
 *   onUndone(run)                app.js: draws the page from the save again
 */
import { t } from './i18n.js';
import { toast, dismiss } from './toast.js';
import * as store from './store.js';

let redraw = () => {};
let offer = null;   // the toast offering Undo now

export function onUndone(run) { redraw = run; }

// Only the latest change can be undone, so an older offer goes.
function withdraw() {
  if (offer) dismiss(offer);
  offer = null;
}

export function offerUndo({ icon, title }) {
  withdraw();
  const on = store.undoable();
  const node = toast({ icon, title, action: on ? { label: t('undo.button'), run: undo } : null });
  if (on) offer = node;
}

export function undo() {
  withdraw();
  const back = store.restoreCopy();
  redraw();
  toast({ icon: '↩️', title: t(back ? 'undo.done' : 'undo.gone') });
}

export function forgetCopy() {
  withdraw();
  store.dropCopy();
}
