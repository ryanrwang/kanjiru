/*
 * A word's card in the album (step 10.3), opened by tapping its segment:
 * the word with its reading and meanings, the picture its segment shows,
 * then each kanji with its stroke order (js/album/strokes.js), readings,
 * meanings, strokes and JLPT level, then every game it was in, newest
 * first, each opening to its final board with Delete, as on the play page
 * (js/history.js gameItem).
 *
 *   openCard({ it, piece, data, engine, glyph, save, onDelete, from })
 *   closeCard()
 */
import { MODE, LEVEL } from '../registry.js';
import { t, lang } from '../i18n.js';
import { el, openSheet, closeSheet, dismissable } from '../dom.js';
import { readingNodes } from '../play/hints.js';
import { gameItem, playedGames } from '../history.js';
import { strokeOrder } from './strokes.js';

let sheet = null;
let opener = null;

export function closeCard() {
  if (sheet && sheet.open) closeSheet(sheet);
}

// The word's meanings, the interface's language first (Idioms: both, as on
// the result card), then the dictionary's English.
function meanings(info, whole) {
  const english = info.meanings.length ? { text: info.meanings.slice(0, 3).join(t('game.meaningSep')), lang: 'en' } : null;
  const mine = (info.local || {})[lang()] ? { text: info.local[lang()], lang: lang() } : null;
  const ja = (info.local || {}).ja ? { text: info.local.ja, lang: 'ja' } : null;
  const list = whole ? (lang() === 'ja' ? [ja, english] : [english, ja]) : [mine, english];
  return list.filter(Boolean).map((m, i) => el('p', { class: `card-mean${i ? ' is-second' : ''}`, lang: m.lang }, m.text));
}

// One kanji: its stroke order, and what it is.
function kanjiRow(ch, data) {
  const k = data.kanji[ch];
  if (!k) return null;
  const facts = [
    t('album.card.strokes', { n: k.strokes }),
    k.jlpt ? t('album.card.jlpt', { n: k.jlpt }) : null
  ].filter(Boolean).join(t('reward.sep'));
  return el('li', { class: 'card-kanji' },
    strokeOrder(ch, { label: t('album.card.replay', { kanji: ch }) }),
    el('div', { class: 'card-kanji-info' },
      el('p', { class: 'card-kanji-head' },
        el('span', { class: 'card-kanji-char kanji', lang: 'ja' }, ch),
        el('span', { class: 'card-kanji-facts' }, facts)),
      el('p', { class: 'card-kanji-read' }, readingNodes({ on: k.on || [], kun: k.kun || [] })),
      (k.meanings || []).length ? el('p', { class: 'card-kanji-mean', lang: 'en' }, k.meanings.slice(0, 4).join(', ')) : null));
}

// What the segment's picture is, and why.
function pictureLine(it, piece) {
  if (!piece) return null;
  const name = t(`album.piece.${piece.name}`);
  return el('p', { class: 'card-picture' },
    piece.by
      ? [t('album.card.pictureBy', { name }), ' ', el('span', { class: 'kanji', lang: 'ja' }, piece.by)]
      : t('album.card.pictureSeason', { name, season: t(`album.season.${it.season.id}`), n: it.chapter }));
}

export function openCard({ it, piece, data, engine, glyph, save, onDelete, from = null }) {
  if (!sheet) {
    sheet = dismissable(el('dialog', { class: 'sheet word-card', 'aria-labelledby': 'word-card-title' }));
    sheet.addEventListener('close', () => {
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    });
    document.body.append(sheet);
  }
  opener = from;
  const g = it.g;
  const word = g.answer;
  let info = null;
  try { info = engine.answerInfo(word); } catch (e) { info = { meanings: [], reading: '', local: {} }; }
  const whole = !!(LEVEL[g.level] || {}).kanjiKeys;
  const mode = MODE[g.modeId];
  const kanji = [...new Set([...word].filter((ch) => ch !== '々'))];
  // Every game of this word, in any mode, newest first.
  const played = playedGames(save.history).filter((x) => x.answer === word);
  const close = el('button', { class: 'btn btn-ghost btn-icon card-close', type: 'button', 'aria-label': t('header.close'), onclick: () => closeSheet(sheet) }, '✕');
  sheet.replaceChildren(el('div', { class: 'sheet-body word-card-body' },
    close,
    mode ? el('p', { class: 'card-mode' },
      el('span', { class: `card-badge is-${mode.seal}`, lang: 'ja', 'aria-hidden': 'true' }, mode.numeral),
      t(`mode.${mode.id}.name`)) : null,
    el('h2', { class: `card-word kanji${kanji.length > 2 ? ' is-long' : ''}`, id: 'word-card-title', lang: 'ja' }, word),
    // A one-kanji answer that isn't a word alone: the word it's known by.
    info.form ? el('p', { class: 'card-form kanji', lang: 'ja' }, info.form) : null,
    el('p', { class: 'card-read' }, readingNodes(info.reading)),
    meanings(info, whole),
    pictureLine(it, piece),
    el('section', { class: 'card-section', 'aria-labelledby': 'word-card-kanji' },
      el('h3', { class: 'card-section-title', id: 'word-card-kanji' }, t('album.card.kanji')),
      el('ol', { class: 'card-kanji-list' }, kanji.map((ch) => kanjiRow(ch, data)))),
    played.length ? el('section', { class: 'card-section', 'aria-labelledby': 'word-card-games' },
      el('h3', { class: 'card-section-title', id: 'word-card-games' }, t('album.card.games', { n: played.length })),
      el('ol', { class: 'history-list card-games' }, played.map((x) => gameItem(x, data, engine, glyph, onDelete)))) : null));
  openSheet(sheet);
  sheet.scrollTop = 0;
  close.focus({ preventScroll: true });
}
