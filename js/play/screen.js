/*
 * The game screen for one mode's daily or "keep playing" game: the board,
 * the keyboard, the hints and, once it's over, the result card.
 *
 *   const screen = openGame(root, { data, engine, glyph, mode, kind, ...callbacks });
 *   screen.refresh();   // after a language change
 *   screen.destroy({ keep });   // when leaving; keep: for a page of its own,
 *                               // so a game just over shows again on Close
 *
 * Like Wordle (docs/DESIGN.md, "The puzzle" and "Levels"): every row shows
 * from the start, one cell per part of the answer in writing order, and the
 * parts sit below as a keyboard with Delete and Guess keys. One cell of the
 * next row is selected: a tapped part fills it and the next empty cell (or,
 * when all are full, the next cell along) is
 * selected; tapping a cell selects it. The keyboard keeps the same keys in
 * the same spots for the whole game. A part a power showed (Reveal a part,
 * Reveal a kanji) shows faintly in its empty cell on each new row, and a
 * tap on that cell once selected puts it in; at Hard it must be there
 * (engine.shownCells).
 *
 * Above the rows, the kanji guide: a frame per kanji with all that's known
 * about it (renderFrame, drawn by js/play/frame.js): solved, Guided's shape
 * and parts, Layout's places, and Stroke count's number under it, in a
 * centred row: always in Guided, otherwise once something is known. Once
 * the split is known (Guided, or the Layout hint) each kanji's cells keep
 * close together, with a wide gap between kanji (grouped()).
 *
 * The level (js/config/levels.js; the play card's switches) changes the board:
 *   Normal      one row of cells: where one kanji ends is for the player to
 *               work out. A kanji shows above its cells once it's solved.
 *   Guided      (showSplit) each kanji's cells apart, their places named, a
 *               frame per kanji built from the parts found green, and the
 *               keys that can't go in the selected cell dimmed (tilesForPlace in js/engine/palette.js).
 *   Hard        (realKanji) each row shows the kanji its parts make.
 * The site header reads 漢 › Play (漢 › the answer once the result shows),
 * with the hints held as a pill on the right (app.js asks head()). It opens the hints
 * modal (js/play/hints.js): each hint, how many you hold, and Use, which
 * asks once more. A hint used plays its animation (js/play/reveal.js), on
 * a card over the board or on the board itself, and its clue stays on
 * show above the keyboard. A hint you hold none of can be bought there
 * (js/shop.js). When the game ends, its rewards show as toasts and on the
 * result card.
 * In debug mode (Settings), each key whose part is in the answer shows the
 * answer's cells it fills as numbered dots, so the dots spell the answer.
 *
 * The board keeps the rows already drawn, so a new row's reveal plays once
 * and redrawing the keyboard never replays it.
 *
 * Idioms (a level with kanjiKeys, step 10.4): one cell per kanji, from a
 * keyboard of kanji keys (々 one of them), each scored green, yellow or
 * grey, with the part mark (a dot) on a grey or yellow kanji that shares a
 * part with the answer's kanji in its cell. The kanji guide works the same:
 * Reveal a part puts its part in the frame, not the cell.
 *
 * Keyboard play: the cells and the keys are each one tab stop. Arrows move
 * between keys (by row too) and between cells, which selects the cell;
 * Enter or Space puts a part in, Backspace or Delete takes one out, and
 * Enter away from a button guesses. A redraw puts the focus back on the
 * same key or cell, and the result takes it when the game ends. A letter
 * types the key it's on (js/play/keys.js: each key takes the physical key
 * in its place; with a mouse each key shows its letter, labelKeys()). Once
 * the result card has arrived, Enter is New game and Escape is Done.
 */
import { MODES, POWER, LEVEL, ECONOMY, RULES, ALBUM } from '../registry.js';
import { t } from '../i18n.js';
import { el, tileMark } from '../dom.js';
import * as store from '../store.js';
import { tilesForPlace, keyCorners } from '../engine/palette.js';
import { MARKS } from '../engine/score.js';
import { stats, games, modeStreak } from '../engine/stats.js';
import { localDate, answersFor } from '../engine/daily.js';
import * as session from './session.js';
import { renderClues, hintsFor, whyNot, openHints, closeHints, meaningText } from './hints.js';
import { kanjiFrame, strokesLine, frameLabel, guideShown as framesShow, knownKanji } from './frame.js';
import { showCard, playOnBoard } from './reveal.js';
import { renderResult } from './result.js';
import { describe, describeAll } from './rewards.js';
import { keyCodes, keyLabel, matchKey, readLayout } from './keys.js';
import { powerOffer, buyPower } from '../shop.js';
import { toast } from '../toast.js';
import { ask, closeAsk } from '../confirm.js';
import { celebrate, effectTime } from './effects.js';
import { startClock } from './clock.js';
import { albumGames, darumaKanji, chapterNow } from '../album/scroll.js';
import { darumaSvg, albumLook } from '../album/daruma.js';

// The ask before ending a game early: End game under the keyboard
// (endGame below) and the flag beside Continue on the play page (app.js).
// Give up, or in a game that isn't a daily, a new puzzle; an × to stay
// (2026-11-10, the user asked: no Cancel, no guesses line, short notes).
// Resolves to the option's id, or null.
export function askEnd(state) {
  return ask({
    icon: '🏳️',
    title: t('game.end.title'),
    closeX: true,
    options: [
      { id: 'give-up', name: t('game.end.giveUp'), desc: t('game.end.giveUpDesc'), danger: true },
      state.daily ? null : { id: 'new', name: t('game.end.new'), desc: t('game.end.newDesc') }
    ].filter(Boolean)
  });
}

const FLAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/></svg>';

const DELETE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 5H9l-7 7 7 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="M17 9l-6 6M11 9l6 6"/></svg>';

const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rank = (mark) => MARKS.indexOf(mark);

// A transition token's easing (cubic-bezier(x1, y1, x2, y2)) as a function
// of time, 0 to 1, for motion CSS can't do, like scrolling the page.
function easing(css) {
  const m = /cubic-bezier\(([^)]+)\)/.exec(css || '');
  if (!m) return (x) => x;
  const [x1, y1, x2, y2] = m[1].split(',').map(Number);
  const at = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  return (x) => {
    let lo = 0;
    let hi = 1;
    let s = x;
    for (let i = 0; i < 24; i += 1) {
      s = (lo + hi) / 2;
      if (at(x1, x2, s) < x) lo = s; else hi = s;
    }
    return at(y1, y2, s);
  };
}

// Calls step(p) once a frame for time ms, p going 0 to 1 by ease, and last
// with 1. Returns stop().
function tween(time, ease, step) {
  const start = performance.now();
  let frame = 0;
  const tick = (now) => {
    const x = time > 0 ? Math.min(1, Math.max(0, (now - start) / time)) : 1;
    step(x === 1 ? 1 : ease(x));
    if (x < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

// The row being typed when the screen last closed (Settings or Points opened
// from the header, which are pages of their own): back in the same game at
// the same guess, it's still there.
let draft = null;

// The game just over, kept when the screen closes for a page of its own
// (Spend them on the result opens Points; Settings, Credits), so Close
// comes back to its result instead of a new puzzle (2026-11-10, the user
// asked). The play page forgets it (forgetEnded(), app.js): Play from
// there starts afresh.
let ended = null;
export function forgetEnded() { ended = null; }

// callbacks: onHome(), onPractice() (daily → keep playing), onWallet()
// (points or hints held changed, or the game ended: the header redraws,
// asking head()), onReload() (a new day: open the route again).
export function openGame(root, ctx) {
  const { data, engine, glyph, mode, kind } = ctx;
  // options.skip: an answer a new practice game mustn't be (New puzzle).
  const open = (options = {}) => (kind === 'practice'
    ? session.openPractice(engine, data, mode, options)
    : session.openDaily(engine, data, mode));

  const back = ended && ended.mode === mode.id && ended.kind === kind ? ended : null;
  ended = null;
  let game = back ? back.game : open();
  let ui = freshUi();
  // Back at a game just over: its result as it was, without its toasts or
  // its points rising again (again), and the board where it was (held).
  if (back) Object.assign(ui, { points: back.points, rewards: back.rewards, toasted: back.toasted, again: back.toasted, held: back.held });
  const draftKey = () => `${mode.id}/${kind}/${game.start.answer}/${game.state.guesses.length}/${ui.cells.length}`;
  if (game && draft && draft.key === draftKey()) {
    ui.cells = draft.cells;
    ui.active = draft.active;
  }
  draft = null;
  let timer = null;
  let resultTimer = null;
  let frameTimer = null;
  let frameShown = null;   // keys the frame last showed, so new ones animate
  let stopFx = () => {};   // ends the win effect playing over the board
  let stopGlide = () => {};   // calls off the page's glide to the result
  let doneRows = 0;
  // Whether the rows drawn have the Arrows hint's arrows, and are grouped
  // by kanji (grouped()): a change redraws them.
  let doneArrows = false;
  let doneGrouped = false;
  let byKeyboard = false;  // the last move came from the keyboard
  let keyCols = 0;         // the keyboard's columns (fitKeys), for its letters
  // When the result card has arrived (glideToResult), so Enter and Escape
  // act on it: a quick second Enter on the last guess mustn't skip it.
  let resultReadyAt = Infinity;
  // The guess timer (a timed game, step 10.4c): the row's clock, drawn
  // behind its cells (clockFill, styles.css .row-clock) with the seconds
  // beside it, and started once the last row has revealed (clockTimer).
  let clock = null;
  let clockTimer = 0;
  let clockSaved = 0;
  let clockSaid = null;
  const clockFill = el('span', { class: 'row-clock', 'aria-hidden': 'true' });
  const clockNum = el('span', { class: 'row-clock-num', 'aria-hidden': 'true' });

  // Parts that stay put between redraws.
  let guessButton;
  let deleteButton;
  // The board: the rows in a column, with the kanji frames above them
  // (sized by fitBoard).
  const board = el('div', { class: 'board' });
  const grid = el('div', { class: 'board-grid' });
  const frames = el('div', { class: 'board-frames' });
  const shape = el('div', { class: 'board-shape' });
  const boardDone = el('div', { class: 'board-rows', role: 'list' });
  const boardNext = el('div', { class: 'board-rows' });
  const hints = el('div', { class: 'game-hints' });
  const picker = el('div', { class: 'picker' });
  // Floats above the keyboard: the message.
  const float = el('div', { class: 'picker-float' });
  const message = el('p', { class: 'status-line', role: 'status' });
  float.append(message);
  let card = null;   // the hint card over the board (js/play/reveal.js)
  const choices = el('div', { class: 'picker-choices' });
  const result = el('div', { class: 'game-result' });
  const live = el('p', { class: 'visually-hidden', 'aria-live': 'polite' });
  grid.append(frames, shape, boardDone, boardNext);
  board.append(grid);
  // Over the board in a mode that gives the meaning (Reverse): renderBrief().
  const brief = el('section', { class: 'game-brief', 'aria-label': t('game.clue.meaning') });

  function freshUi() {
    return {
      cells: game ? emptyCells() : [],   // a tile id or null per cell
      active: 0,       // the selected cell, which a tapped part fills
      keyFocus: null,  // the key that takes Tab into the keyboard
      frameFrom: null, // the state the frames show while a row reveals
      message: null,   // { kind: 'error' | 'info', text }
      rowError: null,  // why the guess can't be made, under its row (sayRow)
      newRow: -1,      // the row to reveal
      points: game && game.done ? engine.points(game.state) : null,
      // What the game paid besides its points (session.finish), and whether
      // their toasts have shown.
      rewards: null,
      toasted: false,
      again: false,    // back at a game just over (ended): its result shown before
      // The board's size when the game ended here (showResult), kept until
      // the window's width changes (fitBoard).
      held: null
    };
  }

  const state = () => game.state;
  const playing = () => state().status === 'playing';
  const level = () => LEVEL[state().level];
  // Parts guesses: every offered level. (A finished game at the retired
  // Easy guessed kanji: its rows still draw, read only.)
  const partsMode = () => level().guess === 'parts';
  // Whole kanji from kanji keys (Idioms): a cell per kanji. A declaration,
  // so freshUi() can use it (through cellCounts()) before this line runs.
  function kanjiMode() { return !!LEVEL[game.state.level].kanjiKeys; }
  // A board of cells and a keyboard: parts, or Idioms' whole kanji.
  const cellMode = () => partsMode() || kanjiMode();
  // A cell's or key's glyph: a part's (glyph.js dots 囗, and draws any the fonts lack),
  // or a whole kanji, as text.
  const cellGlyph = (text) => (kanjiMode() ? document.createTextNode(text) : glyph(text));
  const splitShown = () => partsMode() && level().showSplit;
  const madeShown = () => partsMode() && level().realKanji;
  const meaningOf = (word) => (word && [...word].length === 1 && data.kanji[word]
    ? data.kanji[word].meanings.slice(0, 3).join(t('game.meaningSep')) : '');
  const rowMeaning = (word) => (level().meanings ? meaningOf(word) : '');
  // Mark words: per kanji without places, the old way; else right or wrong spot.
  const markText = (mark) => t(`${partsMode() && !level().order && !level().places ? 'game.markParts' : 'game.mark'}.${mark}`);
  // A tile's marks, read out: its colour, and the part mark (Idioms).
  // Whether a tile shows the part mark (rules.js partMark.show).
  const marked = (tile) => !!tile.part && !!RULES.partMark.show;
  const tileText = (tile) => `${markText(tile.mark)}${marked(tile) ? t('game.listSep') + t('game.partMark') : ''}`;

  // Each kanji of the answer has as many cells as parts.
  // (Declarations, so freshUi() can use them before this line runs.)
  // Idioms: one cell per kanji.
  function cellCounts() { return [...game.state.answer].map((ch) => (kanjiMode() ? 1 : data.kanji[ch].parts.length)); }
  function emptyCells() { return Array(cellCounts().reduce((a, b) => a + b, 0)).fill(null); }
  // Whether the board shows where each kanji ends: Guided, or once the
  // Layout hint showed each kanji's shape (2026-11-10, the user asked).
  // Then each kanji's cells keep close together, with a wide gap between
  // kanji; otherwise the cells are one even row.
  const grouped = () => partsMode() && (splitShown() || !!engine.clues(state()).layout);
  // The cells' groups on the board: one per kanji when grouped, else one
  // for the whole word.
  const groupCounts = () => (grouped() ? cellCounts() : [cellCounts().reduce((a, b) => a + b, 0)]);
  // Each cell's place, per slot, when the board shows places (Guided, or an
  // old level with places); otherwise null.
  const places = () => (partsMode() && (level().showSplit || level().places)
    ? [...state().answer].map((ch) => data.kanji[ch].parts.map((p) => p.pos)) : null);
  // Cells in their groups (kept together when rows wrap), with a gap where
  // the place changes when places show.
  const laidOut = (perSlot) => {
    if (!grouped()) return el('span', { class: 'row-slot' }, perSlot.flat());
    const pl = places();
    return perSlot.map((nodes, s) => el('span', { class: 'row-slot' },
      nodes.map((node, i) => [pl && i && pl[s][i] !== pl[s][i - 1] ? el('span', { class: 'cell-gap' }) : null, node])));
  };
  const picksBySlot = () => {
    let i = 0;
    return cellCounts().map((n) => { const out = ui.cells.slice(i, i + n); i += n; return out; });
  };
  // Every cell's { slot, pos }, in order (pos is null without places).
  const cellPlaces = () => {
    const pl = places();
    return cellCounts().flatMap((n, slot) => Array.from({ length: n }, (_, i) => ({ slot, pos: pl ? pl[slot][i] : null })));
  };
  const placeName = ({ slot, pos }) => {
    const name = t(`pos.${pos}`);
    return cellCounts().length > 1 ? t('game.placeOfSlot', { n: slot + 1, place: name }) : name;
  };
  // A cell for screen readers: its number, and its place when places show.
  const cellName = (i) => {
    const where = cellPlaces()[i];
    return where.pos ? t('game.cellPlace', { n: i + 1, place: placeName(where) }) : t('game.cellNumber', { n: i + 1 });
  };

  // The cells powers showed: cell → its part (engine.shownCells). A new
  // row doesn't start with them filled in (the user found that pushy,
  // 2026-11-10): each shows faintly in its empty cell instead, and a tap on
  // that cell once it's selected puts it in.
  const shownNow = () => new Map(engine.shownCells(state()).map((c) => [c.cell, c]));

  // ── Head ───────────────────────────────────────────────────────────

  // What the site header shows during a game (app.js): while it's on, the
  // hints held, which open the hints modal. Nothing under 漢 › Play: the
  // level and kind went (2026-11-10, the user asked).
  function head() {
    const s = state();
    const save = store.get();
    const on = playing() && cellMode();
    return {
      playing: on,
      held: hintsFor(s).reduce((n, p) => n + (store.held()[p.id] || 0), 0),
      // The first game's tip: the welcome bonus buys a hint, from here.
      // Gone once closed or the hints opened (hintTipSeen), after the first
      // game, or once the bonus is spent.
      tip: on && !save.settings.hintTipSeen && games(save.history).length === 0
        && store.points(save) >= ECONOMY.startingPoints,
      // The answer, for the header's crumb in Play's place, once the game
      // is over and its result shows (not while the last row reveals; the
      // user asked, 2026-11-11).
      answer: !playing() && result.hasChildNodes() ? s.answer : null
    };
  }

  // Ends the game early, at any time (End game, under the keyboard):
  // give up (a loss, the answer shows) or, in a game that isn't a daily, a
  // new puzzle (this one isn't recorded).
  async function endGame() {
    if (!playing()) return;
    const pick = await askEnd(state());
    if (!pick || !playing()) return;
    if (card) card.dismiss();
    if (pick === 'new') {
      const skipped = state().answer;
      session.skipPractice(mode);
      playAgain({ skip: skipped });
      say('info', t('game.end.skipped'));
      return;
    }
    const r = engine.giveUp(state());
    if (r.error) return;
    game = { ...game, state: r.state };
    finish();
    live.textContent = t('game.end.gaveUp');
    byKeyboard = false;
    renderHead();
    renderBoard();
    showResult({ focus: true });
  }
  const renderHead = () => ctx.onWallet();

  // ── Board ──────────────────────────────────────────────────────────

  // A scored tile; way ('left' or 'right', the Arrows hint) adds an arrow
  // at that edge, pointing to where its part lies. Idioms: the part mark,
  // a dot, when its kanji shares a part with the answer's in its cell.
  function tileNode(tile, i, way = null) {
    const node = el('span', { class: `tile is-cell is-${tile.mark}${way ? ' has-way' : ''}${marked(tile) ? ' has-part' : ''}`, lang: 'ja' },
      cellGlyph(tile.form), way ? el('span', { class: `tile-way is-${way}`, 'aria-hidden': 'true' }) : null,
      marked(tile) ? el('span', { class: 'tile-part', 'aria-hidden': 'true' }) : null, tileMark(tile.mark));
    node.style.setProperty('--i', i);
    return node;
  }

  function rowLabel(g, i) {
    if (g.timedOut && !g.slots.length) return timedOutRow(g, i).getAttribute('aria-label');
    const ways = engine.arrows(state(), i);
    const parts = g.slots.flatMap((slot, s) => slot.tiles.map((tile, k) => {
      const way = ways && ways[s][k];
      return `${tile.form} ${tileText(tile)}${way ? t('game.listSep') + t(`${kanjiMode() ? 'game.wayKanji' : 'game.way'}.${way}`) : ''}`;
    }));
    const list = parts.join(t('game.listSep'));
    return g.word ? t('game.rowLabel', { n: i + 1, word: g.word, parts: list }) : t('game.rowLabelParts', { n: i + 1, parts: list });
  }

  // Hard: the kanji a row's parts make, hanging off its right edge. The
  // cells stay centred when there's room for it on both sides; else they
  // sit a little left (fitBoard, data-centred), once the first guess has
  // revealed (renderShift()).
  const madeColumn = (word) => (madeShown() && word ? el('span', { class: 'row-made kanji', lang: 'ja', 'aria-hidden': 'true' }, word) : null);

  function guessRow(g, i, reveal) {
    // A row that ran out of time with nothing scored ('drop'): its cells
    // as they were, faded.
    if (g.timedOut && !g.slots.length) return timedOutRow(g, i);
    let n = 0;
    const ways = engine.arrows(state(), i);
    const perSlot = g.slots.map((slot, s) => slot.tiles.map((tile, k) => tileNode(tile, n++, ways && ways[s][k])));
    const row = g.parts || kanjiMode()
      ? el('div', { class: `board-row${reveal ? ' is-new' : ''}`, role: 'listitem', 'aria-label': rowLabel(g, i) },
        el('span', { class: 'row-tiles', 'aria-hidden': 'true' }, laidOut(perSlot)),
        madeColumn(g.word))
      // A finished game at the retired Easy: its kanji, parts and meaning.
      : el('div', { class: 'board-row', role: 'listitem', 'aria-label': rowLabel(g, i) },
        el('span', { class: 'row-kanji kanji', lang: 'ja', 'aria-hidden': 'true' }, g.word || ''),
        el('span', { class: 'row-tiles', 'aria-hidden': 'true' }, perSlot.map((nodes, s) => [s ? el('span', { class: 'row-gap' }) : null, nodes])),
        el('span', { class: 'row-meaning', 'aria-hidden': 'true' }, rowMeaning(g.word)));
    if (reveal) setTimeout(() => row.classList.remove('is-new'), revealTime(g));
    return row;
  }

  function timedOutRow(g, i) {
    const chars = g.word ? [...g.word] : [];
    const blank = RULES.timer.blank;
    const perSlot = cellCounts().map((count, s) => Array.from({ length: count }, (_, k) => {
      const ch = kanjiMode() ? chars[s] : null;
      return el('span', { class: 'tile is-cell is-timeout', lang: 'ja' }, ch && ch !== blank ? cellGlyph(ch) : null);
    }));
    const typed = chars.filter((ch) => ch !== blank).join('');
    return el('div', {
      class: 'board-row is-timeout', role: 'listitem',
      'aria-label': typed ? t('game.timer.rowOutWith', { n: i + 1, parts: typed }) : t('game.timer.rowOut', { n: i + 1 })
    }, el('span', { class: 'row-tiles', 'aria-hidden': 'true' }, laidOut(perSlot)));
  }

  // The next row's cells. Each is a button that selects it; the selected
  // one takes the next tapped part. A cell holding the part a power showed
  // there is green; an empty one shows that part faintly (a ghost).
  function pendingCells() {
    let n = 0;
    const filled = ui.cells.filter(Boolean).length;
    const shown = shownNow();
    const perSlot = cellCounts().map((count) => Array.from({ length: count }, () => {
      const i = n++;
      const id = ui.cells[i];
      const known = id && shown.has(i) && shown.get(i).el === id;
      const ghost = !id && shown.has(i) ? shown.get(i) : null;
      const label = known ? 'game.cellShown' : id ? 'game.cellFilled' : ghost ? 'game.cellGhost' : 'game.cellEmpty';
      return el('button', {
        class: `tile is-cell is-pending ${known ? 'is-hit' : id ? 'is-filled' : `is-empty${ghost ? ' is-ghost' : ''}`}${i === ui.active ? ' is-active' : ''}${id && i === ui.typed ? ' is-typed' : ''}`,
        type: 'button', lang: 'ja', 'data-id': `cell-${i}`, 'data-index': i,
        tabindex: i === ui.active ? '0' : '-1',
        'aria-pressed': String(i === ui.active),
        'aria-label': t(label, { cell: cellName(i), part: id || (ghost && ghost.form) }),
        onclick: () => selectCell(i)
      }, id ? cellGlyph(known ? shown.get(i).form : id)
        : ghost ? el('span', { class: 'cell-ghost', 'aria-hidden': 'true' }, cellGlyph(ghost.form)) : null,
      known ? tileMark('hit') : null);
    }));
    const timedRow = timed();
    return el('div', {
      class: `board-row is-next${ui.rowError ? ' is-error' : ''}${timedRow ? ' is-timed' : ''}`, role: 'group', 'aria-describedby': 'game-cells-help',
      'aria-label': t('game.cells', { n: filled, cells: ui.cells.length })
    },
      el('span', { class: 'row-tiles' }, laidOut(perSlot), timedRow ? [clockFill, clockNum] : null),
      ui.rowError ? rowErrorNode(ui.rowError) : null);
  }

  // A row not reached yet.
  function blankRow() {
    const perSlot = cellCounts().map((count) => Array.from({ length: count }, () => el('span', { class: 'tile is-cell is-blank' })));
    return el('div', { class: 'board-row is-blank', 'aria-hidden': 'true' },
      el('span', { class: 'row-tiles' }, laidOut(perSlot)));
  }

  // A place's name over its run of n cells (styles.css .shape-place); the
  // short name when the run is narrower than a base cell. The run holding
  // the selected cell lights up: the keys that stay bright are for it.
  function placeLabel({ pos, n, from }) {
    const tk = window.TOKENS.active();
    const cell = parseFloat(tk.layout[board.dataset.cell ? sizeKey('cell', board.dataset.cell) : 'cell']);
    const wide = n * cell + (n - 1) * parseFloat(tk.spacing.xs) >= parseFloat(tk.layout.cell);
    const on = playing() && ui.active >= from && ui.active < from + n;
    const node = el('span', { class: `shape-place${on ? ' is-active' : ''}`, title: t(`pos.${pos}`) }, t(`${wide ? 'pos' : 'posShort'}.${pos}`));
    node.style.setProperty('--n', n);
    return node;
  }

  // Guided: each cell's place, above the board.
  function renderShape() {
    const pl = places();
    board.classList.toggle('has-shape', !!pl);
    if (!pl) { shape.replaceChildren(); return; }
    let first = 0;   // the slot's first cell
    const groups = pl.map((slot) => {
      const out = [];
      slot.forEach((pos, i) => {
        if (i && slot[i - 1] === pos) { out[out.length - 1].n += 1; return; }
        out.push({ pos, n: 1, from: first + i });
      });
      first += slot.length;
      return out;
    });
    shape.replaceChildren(
      el('span', { class: 'visually-hidden' }, t('game.shape', {
        places: pl.map((slot) => slot.map((pos) => t(`pos.${pos}`)).join(t('game.listSep'))).join(' / ')
      })),
      el('div', { class: 'board-row', 'aria-hidden': 'true' },
        el('span', { class: 'row-tiles' }, groups.map((slot) => el('span', { class: 'row-slot' },
          slot.map((g, i) => [i ? el('span', { class: 'cell-gap' }) : null, placeLabel(g)]))))));
  }

  // ── Board size ─────────────────────────────────────────────────────

  // Largest first: the board takes the biggest cells, then frames and keys,
  // that fit.
  const CELL_SIZES = [['xl', 'cellXl'], ['lg', 'cellLg'], ['md', 'cellMd'], ['base', 'cell'], ['sm', 'cellSm'], ['xs', 'cellXs']];
  const FRAME_SIZES = [['base', 'frame'], ['sm', 'frameSm']];
  const KEY_SIZES = [['base', 'key'], ['sm', 'keySm']];
  // With a mouse (a desktop; 2026-11-11, the user agreed), once the sizes
  // above are chosen, each of these goes a size up if everything still
  // fits with the kanji guide and its strokes line showing, so nothing
  // moves when they first show: the keys, then the guide's frames (a hint
  // card's size, no longer held to a cell's), then the cells.
  const DESKTOP_SIZES = { keys: ['lg', 'keyLg'], frame: ['lg', 'frameLg'], cell: ['2xl', 'cell2xl'] };
  const withMouse = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  // A size's layout token from its id (data-cell, data-frame, data-keys),
  // the desktop's included; the base size when it's unknown.
  const SIZE_LISTS = { cell: CELL_SIZES, frame: FRAME_SIZES, keys: KEY_SIZES };
  const sizeKey = (kind, id) => {
    const list = [DESKTOP_SIZES[kind], ...SIZE_LISTS[kind]];
    return (list.find(([k]) => k === id) || SIZE_LISTS[kind][0])[1];
  };
  // When the keyboard isn't up (the game is over), the rows may take this
  // share of the screen's height.
  const ROWS_HEIGHT = 0.5;

  // A phone on its side: the board left, the keyboard right (styles.css
  // --game-side, step 9.3). Sets where the board's column starts and how
  // tall it is, down to the screen's foot, and returns that height less the
  // board's own foot, and the keyboard's; null in one column.
  function sideRoom() {
    const section = board.closest('.game');
    if (!section || !cellMode() || getComputedStyle(section).getPropertyValue('--game-side').trim() !== '1') return null;
    const head = section.getBoundingClientRect().top + window.scrollY;
    const top = head + (brief.isConnected ? brief.offsetHeight : 0);
    const height = Math.max(0, window.innerHeight - top);
    section.style.setProperty('--side-head', `${head}px`);
    section.style.setProperty('--side-top', `${top}px`);
    section.style.setProperty('--side-h', `${height}px`);
    section.style.setProperty('--side-board', `${board.offsetWidth}px`);
    if (picker.offsetWidth) section.style.setProperty('--side-keys', `${picker.offsetWidth}px`);
    return { board: height - (parseFloat(getComputedStyle(board).paddingBottom) || 0), keys: window.innerHeight - head };
  }

  // The keyboard's columns: the fewest rows of keys at least keySm wide,
  // with room left at the end of the last row for Delete (one key wide) and
  // Guess (the rest, two keys or more), as in Wordle. Returns the rows.
  function fitKeys(tk, px) {
    const n = state().palette.length;
    const width = picker.clientWidth;
    const gap = px(tk.spacing.xs);
    // Kanji keys are a little bigger (Idioms; the user agreed, 2026-12-19).
    const least = px(kanjiMode() ? tk.layout.key : tk.layout.keySm);
    let cols = 1;
    for (let rows = 1; rows <= n + 3; rows += 1) {
      cols = Math.ceil((n + 3) / rows);
      if (cols * least + (cols - 1) * gap <= width) break;
    }
    const rows = Math.ceil((n + 3) / cols);
    picker.style.setProperty('--key-cols', cols);
    if (cols !== keyCols) { keyCols = cols; labelKeys(); }
    deleteButton.style.gridColumn = 'span 1';
    const span = Math.min(rows * cols - n - 1, cols);
    guessButton.style.gridColumn = `span ${span}`;
    // Its Enter badge needs four keys' room (styles.css .key-hint).
    guessButton.classList.toggle('is-wide', span >= 4);
    return rows;
  }

  // Sizes the board to the space and the answer, so it works for any number
  // of kanji and parts. Cells are the largest size whose rows fit the width
  // on one line and, with the head, frames, place names, clues found and
  // keyboard, the screen's height, as in Wordle. For those cells, frames
  // take the largest size that fits, then keys; keys drop to keySm only
  // when cells are at the base size or smaller. The frames sit in a centred
  // row, no bigger than a cell if they can be. Grouped by kanji, a wide gap
  // (spacing.lg) parts the kanji, and if even the smallest cells are too
  // wide, rows wrap between kanji (data-wrap).
  // Sizes are layout tokens; styles.css keys on the board's data-cell and
  // data-frame, and the keyboard's data-keys.
  // On a phone's side the board and the keyboard each have a column
  // (sideRoom()), so each fits the screen's height on its own, and the
  // kanji guide goes in the room over the keyboard when it fits there
  // (data-apart), so the cells can be bigger; else over the rows.
  function fitBoard() {
    const side = sideRoom();
    const keyboard = picker.isConnected && picker.classList.contains('is-keyboard');
    // A game just over keeps the board as it was played (showResult): its
    // size, its height and the rows where they were, so nothing moves as
    // the result takes the keyboard's place (styles.css .is-held); until
    // the width changes (a phone's bar coming and going changes only the
    // height).
    const held = cellMode() && !keyboard && ui.held && ui.held.width === window.innerWidth ? ui.held : null;
    board.classList.toggle('is-held', !!held);
    board.toggleAttribute('data-apart', !!(held && side && held.apart));
    if (held) board.style.setProperty('--held-h', `${held.height}px`);
    else board.style.removeProperty('--held-h');
    if (!cellMode()) {
      ['cell', 'frame', 'wrap', 'centred'].forEach((k) => board.removeAttribute(`data-${k}`));
      picker.removeAttribute('data-keys');
      return;
    }
    if (held) {
      board.dataset.cell = held.cell;
      board.dataset.frame = held.frame;
      board.toggleAttribute('data-wrap', held.wrap);
      board.toggleAttribute('data-centred', held.centred);
      picker.removeAttribute('data-keys');
      sizeResult();
      return;
    }
    const tk = window.TOKENS.active();
    const px = (v) => parseFloat(v) || 0;
    const xs = px(tk.spacing.xs);
    const sm = px(tk.spacing.sm);
    const md = px(tk.spacing.md);
    // Between kanji, when grouped (styles.css .board.is-parts .row-tiles).
    const between = px(tk.spacing.lg);
    const counts = groupCounts();
    const split = splitShown();
    const pl = split ? places() : null;
    // Per group: its place changes, each a wider gap (laidOut).
    const turns = counts.map((n, s) => (pl ? pl[s].filter((pos, i) => i && pos !== pl[s][i - 1]).length : 0));
    const slotWidth = (c, s) => counts[s] * c + (counts[s] - 1) * xs + turns[s] * sm;
    const slotWidths = (c) => counts.map((n, s) => slotWidth(c, s));
    // Hard's word hangs off the right of the rows (styles.css .row-made).
    const made = madeShown() ? sm + px(tk.spacing['2xl']) : 0;
    const rowWidth = (c) => slotWidths(c).reduce((a, b) => a + b, 0) + (counts.length - 1) * between + made;
    const width = board.clientWidth;
    const rows = state().rows;
    const sizes = (list) => list.map(([id, key]) => ({ id, px: px(tk.layout[key]) }));
    const cells = sizes(CELL_SIZES);
    const frameSizes = sizes(FRAME_SIZES);
    const keySizes = sizes(KEY_SIZES);
    // The frames, in a centred row that fits the width, each no bigger
    // than a cell if it can be.
    const kanjiCount = cellCounts().length;
    const framesFor = (c) => {
      const fit = frameSizes.filter((x) => kanjiCount * x.px + (kanjiCount - 1) * md <= width);
      const sizes = fit.length ? fit : frameSizes.slice(-1);
      const small = sizes.filter((x) => x.px <= c);
      return small.length ? small : sizes.slice(-1);
    };
    let sideKeys = null;
    let free = 0;   // on its side: the room over the keyboard, for the guide
    const keysFor = (c) => sideKeys || (keyboard && c <= px(tk.layout.cell) ? keySizes : keySizes.slice(0, 1));
    // Height: everything else on the screen while the keyboard is up (the
    // keys at a given height), plus the frames (with their count) and place
    // names; else a share of the screen. The clues count, since they stay
    // once found, in the keyboard; the message and the power bar float over
    // the board (.picker-float), so they take no room.
    let others = () => 0;
    if (keyboard) {
      const keyRows = fitKeys(tk, px);
      const keyNow = px(tk.layout[sizeKey('keys', picker.dataset.keys)]);
      // Everything above the board (the site header), the gap to the
      // keyboard, and the keyboard.
      const above = Math.max(0, board.getBoundingClientRect().top + window.scrollY);
      const fixed = above + md + picker.offsetHeight
        + (pl ? px(tk.spacing.lg) + xs : 0) - keyRows * keyNow;
      others = (k) => fixed + keyRows * k;
      if (side) {
        const rest = picker.offsetHeight - keyRows * keyNow;
        // The largest keys that leave the guide its room over them, shown
        // yet or not, so the keys don't change size when it comes (Idioms
        // seldom has one: only once it shows); else the largest that fit.
        const over = (x) => side.keys - rest - keyRows * x.px;
        const room = kanjiMode() && !guideShown(state()) ? 0 : px(tk.layout.frameSm) + xs + sm;
        sideKeys = [keySizes.find((x) => over(x) >= room) || keySizes.find((x) => over(x) >= 0) || keySizes[keySizes.length - 1]];
        free = over(sideKeys[0]);
      }
    }
    // The kanji guide, when it shows: its frames, the stroke counts under
    // them once Stroke count is used, and the room under it (its margin).
    const guide = guideShown(state());
    const strokesHeight = guide && engine.clues(state()).strokes ? md + xs : 0;
    const guideGap = guide ? parseFloat(getComputedStyle(frames).marginBottom) || 0 : 0;
    // Idioms' frames are a cell each (styles.css .board.is-kanji).
    const frameOf = (c, f) => (kanjiMode() ? c : f);
    const framesHeight = (c, f) => (guide ? frameOf(c, f) + xs + strokesHeight + guideGap : 0);
    const rowsHeight = (c, lines) => rows * lines * c + (rows * lines - 1) * xs;
    const apart = (c, f) => guide && free > 0 && framesHeight(c, f) - guideGap + sm <= free;
    const fits = (c, f, k, lines) => (side
      ? (pl ? px(tk.spacing.lg) + xs : 0) + (apart(c, f) ? 0 : framesHeight(c, f)) + rowsHeight(c, lines) <= side.board
      : keyboard
      ? others(k) + framesHeight(c, f) + rowsHeight(c, lines) <= window.innerHeight
      : rowsHeight(c, lines) <= window.innerHeight * ROWS_HEIGHT);
    // The largest frame, then keys, that fit with cells c; else null.
    const choose = (c, lines = 1) => {
      for (const k of keysFor(c.px)) {
        for (const f of framesFor(c.px)) {
          if (fits(c.px, f.px, k.px, lines)) return { cell: c.id, frame: f.id, keys: k.id };
        }
      }
      return null;
    };
    // Nothing fits the height: the smallest of everything.
    const least = (c) => ({ cell: c.id, frame: framesFor(c.px).slice(-1)[0].id, keys: keysFor(c.px).slice(-1)[0].id });

    const wide = cells.filter((c) => rowWidth(c.px) <= width);
    let pick = null;
    for (const c of wide) { pick = choose(c); if (pick) break; }
    if (!pick && wide.length) pick = least(wide[wide.length - 1]);
    if (!pick) {
      // Wrap between kanji: the largest cells whose kanji fit the width
      // and whose wrapped rows (lines × rows) fit the height.
      const lines = (c) => {
        let n = 1;
        let used = 0;
        slotWidths(c).forEach((w) => {
          if (used && used + between + w > width) { n += 1; used = w; } else used += (used ? between : 0) + w;
        });
        return n;
      };
      const narrow = cells.filter((x) => Math.max(...slotWidths(x.px)) + made <= width);
      for (const c of narrow) { pick = choose(c, lines(c.px)); if (pick) break; }
      if (!pick) pick = least(narrow.length ? narrow[narrow.length - 1] : cells[cells.length - 1]);
      pick.wrap = true;
    }
    // A desktop's sizes up (DESKTOP_SIZES), each kept only if everything
    // fits with the guide and a strokes line showing (the line is
    // spacing.lg high under the large frames, styles.css).
    if (keyboard && !side && !pick.wrap && withMouse()) {
      const lg = px(tk.spacing.lg);
      const margin = parseFloat(getComputedStyle(frames).marginBottom) || 0;
      // The guide's room as framesHeight() counts it, with a strokes line.
      const all = (c, f, k, line) => others(k) + frameOf(c, f) + xs + line + xs + margin + rowsHeight(c, 1) <= window.innerHeight;
      const c = px(tk.layout[sizeKey('cell', pick.cell)]);
      let f = px(tk.layout[sizeKey('frame', pick.frame)]);
      let k = px(tk.layout[sizeKey('keys', pick.keys)]);
      let line = md;
      const [keysId, keysKey] = DESKTOP_SIZES.keys;
      const [frameId, frameKey] = DESKTOP_SIZES.frame;
      const [cellId, cellKey] = DESKTOP_SIZES.cell;
      if (all(c, f, px(tk.layout[keysKey]), line)) { pick.keys = keysId; k = px(tk.layout[keysKey]); }
      const big = px(tk.layout[frameKey]);
      if (kanjiCount * big + (kanjiCount - 1) * lg <= width && all(c, big, k, lg)) { pick.frame = frameId; f = big; line = lg; }
      const huge = px(tk.layout[cellKey]);
      if (rowWidth(huge) <= width && all(huge, f, k, line)) pick.cell = cellId;
    }
    if (side && keyboard) {
      const c = px(tk.layout[sizeKey('cell', pick.cell)]);
      if (apart(c, px(tk.layout[sizeKey('frame', pick.frame)]))) {
        board.setAttribute('data-apart', '');
        board.style.setProperty('--side-free', `${free}px`);
        // No rows under them there, so the largest that fit.
        const big = frameSizes.find((x) => kanjiCount * x.px + (kanjiCount - 1) * md <= picker.clientWidth && apart(c, x.px));
        if (big) pick.frame = big.id;
      }
    }
    board.dataset.cell = pick.cell;
    board.dataset.frame = pick.frame;
    board.toggleAttribute('data-wrap', !!pick.wrap);
    // Hard's word column: the rows are sized with its room on the right
    // only, so the cells can be bigger (docs/DESIGN.md, 2026-11-08); when
    // the same room fits on the left too, it goes there as well and the
    // cells sit centred (2026-12-14, the user asked).
    board.toggleAttribute('data-centred', !!made && !pick.wrap
      && rowWidth(px(tk.layout[sizeKey('cell', pick.cell)])) + made <= width);
    if (keyboard) picker.dataset.keys = pick.keys;
    else picker.removeAttribute('data-keys');
    sizeResult();
  }

  // The result card's answer row (a game not solved) takes the board's
  // cell size, so its tiles match the rows' (2026-11-10, the user asked).
  function sizeResult() {
    if (board.dataset.cell) result.dataset.cell = board.dataset.cell;
    else result.removeAttribute('data-cell');
  }

  // ── Kanji guide ────────────────────────────────────────────────────

  // The kanji guide (2026-11-10): one frame per kanji of the answer, above
  // the rows, holding everything known about it from the level and the
  // hints (js/play/frame.js, the same frame the hint cards and history
  // draw), so it works with none, any or all of them:
  //   solved       the kanji itself, on green (a guess, or Reveal a kanji)
  //   parts found  each part found green (by a guess or a power:
  //                state.found) where it sits in the kanji
  //   its shape    Guided, or the Layout hint: a box per place, with a dot
  //                for each part still hidden (the same frame either way)
  //   Stroke count its strokes, on a line under the frame
  // The frames sit in a centred row over the rows (the user asked for
  // that over each frame above its kanji's cells, 2026-11-10). In Guided
  // they're always there; otherwise they show once something is known: a
  // part found green is enough (2026-11-10, the user asked).
  // Tapping a frame opens the kanji card (js/play/reveal.js). While a row
  // reveals, the guide shows the state before it (ui.frameFrom), then
  // catches up.
  // Idioms: a cell is a whole kanji, so a part is found only by Reveal a
  // part (engine.clues parts), which puts it in its frame.
  function knownOf(s) {
    const c = engine.clues(s);
    const solved = new Set(c.solved);
    const shownParts = new Set(c.parts.map((p) => `${p.slot}:${p.part}`));
    return knownKanji(s.answer, data, {
      found: (slot, i) => (kanjiMode() ? shownParts.has(`${slot}:${i}`) : s.found[`${slot}:${i}`] === 'hit'),
      solved: (slot) => solved.has(slot),
      shape: splitShown() || !!c.layout,
      strokes: !!c.strokes
    });
  }

  function guideShown(s) {
    return cellMode() && framesShow(knownOf(s), splitShown(), { whole: kanjiMode() });
  }

  function renderFrame() {
    const s = ui.frameFrom || state();
    const show = guideShown(s);
    board.classList.toggle('has-guide', show);
    // Not shown yet: whatever shows first is new, and comes in.
    if (!show) { frames.replaceChildren(); frameShown = new Set(); return; }
    const seen = new Set();
    const known = knownOf(s);
    const slots = known.map((k, slot) => {
      const isNew = (key) => {
        const id = `${slot}:${key}`;
        seen.add(id);
        return frameShown !== null && !frameShown.has(id);
      };
      return el('button', {
        class: 'frame-slot', type: 'button', 'data-id': `frame-${slot}`, title: t('game.frameOpen'),
        onclick: () => openClue('kanji')
      },
        kanjiFrame(k, { glyph, isNew, label: frameLabel(k, { slot, many: known.length > 1 }) }),
        k.strokes !== null ? strokesLine(k.strokes) : null,
        el('span', { class: 'visually-hidden' }, t('game.frameOpen')));
    });
    frames.classList.add('is-centred');
    frames.dataset.effects = 'revealStrokes revealLayout revealKanji';
    frames.replaceChildren(el('span', { class: 'frame-row' }, slots));
    frameShown = seen;
  }

  // Hard, off centre (styles.css data-wait): the rows sit centred until
  // the first guess has revealed, then slide left to make room for its
  // kanji. The cells keep their size, since fitBoard counts that room.
  let shiftTimer = null;
  function renderShift(s) {
    if (madeShown() && !s.guesses.length) {
      clearTimeout(shiftTimer);
      shiftTimer = null;
      board.setAttribute('data-wait', '');
      return;
    }
    if (!board.hasAttribute('data-wait') || shiftTimer) return;
    const go = () => { shiftTimer = null; board.removeAttribute('data-wait'); };
    if (ui.newRow === 0 && !reducedMotion()) shiftTimer = setTimeout(go, revealTime(s.guesses[0]));
    else go();
  }

  function renderBoard() {
    const s = state();
    // Idioms' cells lay out like parts' (styles.css .board.is-parts);
    // .is-kanji marks the board for its own rules (the part dot).
    board.classList.toggle('is-parts', cellMode());
    board.classList.toggle('is-kanji', kanjiMode());
    board.classList.toggle('is-flat', cellMode() && !grouped());
    board.classList.toggle('has-made', madeShown());
    renderShift(s);
    if (board.isConnected) fitBoard();
    renderFrame();
    renderShape();
    boardDone.setAttribute('aria-label', t('game.board'));
    const arrowsOn = engine.clues(s).arrows;
    const groupedOn = grouped();
    if (doneRows > s.guesses.length || arrowsOn !== doneArrows || groupedOn !== doneGrouped) {
      boardDone.replaceChildren();
      doneRows = 0;
      doneArrows = arrowsOn;
      doneGrouped = groupedOn;
    }
    s.guesses.slice(doneRows).forEach((g, j) => {
      const i = doneRows + j;
      boardDone.append(guessRow(g, i, i === ui.newRow && !reducedMotion()));
    });
    doneRows = s.guesses.length;

    // Every row, like Wordle: the next one, then blanks.
    const next = [];
    if (cellMode()) {
      if (s.status === 'playing') next.push(pendingCells());
      const blanks = s.rows - s.guesses.length - (s.status === 'playing' ? 1 : 0);
      for (let k = 0; k < blanks; k += 1) next.push(blankRow());
    }
    boardNext.replaceChildren(...next);
  }

  // ── Hints ──────────────────────────────────────────────────────────

  // What the hints found shows above the keyboard (js/play/hints.js); the
  // clue a card just showed lights up once the card has gone (reveal()),
  // and a tap on it opens its card again.
  function renderHints() {
    if (!playing()) { hints.replaceChildren(); return; }
    hints.replaceChildren(...[renderClues({ engine, state: state(), onOpen: openClue })].filter(Boolean));
  }

  // A clue's card again: the kanji (the guide's frames, bigger: solved,
  // Guided's parts, layout, strokes) or the meaning. Tapped again while it
  // shows, it closes.
  function openClue(which) {
    const c = engine.clues(state());
    if (card && card.which === which) { card.dismiss(); return; }
    if (card) card.dismiss();
    const shown = showCard({
      board, effect: which, clues: c, known: knownOf(state()), glyph,
      result: { strokes: c.strokes, layout: c.layout },
      onDone: () => { if (card === shown) card = null; }
    });
    if (shown) { shown.which = which; card = shown; }
  }

  // The hints modal (the pill in the header): Use asks once more; a hint
  // you hold none of and could use now can be bought there.
  function pickHints() {
    if (!playing() || !cellMode()) return;
    openHints({
      powers: hintsFor(state()),
      kanji: kanjiMode(),
      read: (id) => {
        const held = store.held()[id] || 0;
        const free = hintsFree();
        return {
          held,
          free,
          points: store.points(),
          why: whyNot(engine, state(), POWER[id], free ? 1 : held),
          offer: engine.canUse(state(), id) ? null : powerOffer(id)
        };
      },
      ask: () => store.get().settings.confirmHintBuy !== false,
      onBuy: (id, { never }) => {
        if (!buyPower(id)) return false;
        if (never) store.update((s) => { s.settings.confirmHintBuy = false; });
        renderHead();
        return true;
      },
      onUse: (id) => usePower(id)
    });
  }

  // Debug mode (Settings): every hint is free, held or not, and using one
  // spends nothing (2026-11-10, the user asked, for testing).
  const hintsFree = () => !!store.get().settings.debug;

  function usePower(id) {
    const free = hintsFree();
    if (!free && !(store.held()[id] > 0)) return;
    const before = state();
    const r = engine.usePower(before, id);
    if (r.error) { say('error', whyNot(engine, before, POWER[id], 1)); return; }
    if (!free) session.spendPower(id);
    game = { ...game, state: r.state };
    session.progress(mode, game);
    const { effect } = POWER[id];
    live.textContent = t('game.powers.used', { name: t(`power.${id}.name`) });
    renderHead();
    renderHints();   // before the board, which fits around the clues
    renderBoard();
    renderChoices();
    reveal(effect, r.result, before);
  }

  // The hint's animation (js/play/reveal.js): a card over the board for one
  // that tells you something, whose clue lights up when it goes; else on
  // the board: the cells it filled, the keys it swept (and a message saying
  // how many, for an eye that's on the board), the row it added.
  function reveal(effect, result, before) {
    if (card) card.dismiss();
    const shown = showCard({
      board, effect, result, clues: engine.clues(state()), known: knownOf(state()), glyph,
      onDone: () => {
        if (card === shown) card = null;
        // Its clue lights up where it now lives: the meaning above the
        // keyboard, the strokes and layout on the kanji guide's frames.
        const nodes = [...hints.querySelectorAll(`[data-effects~="${effect}"]`),
          ...(frames.dataset.effects || '').split(' ').includes(effect) ? frames.querySelectorAll('.kanji-frame') : []];
        if (reducedMotion()) return;
        nodes.forEach((node) => {
          node.classList.add('is-glow');
          node.addEventListener('animationend', () => node.classList.remove('is-glow'), { once: true });
        });
      }
    });
    card = shown;
    if (card) return;
    const shownBefore = new Set(engine.shownCells(before).map((c) => c.cell));
    const cells = engine.shownCells(state()).filter((c) => !shownBefore.has(c.cell))
      .map((c) => boardNext.querySelector(`[data-index="${c.cell}"]`));
    playOnBoard({
      effect, result, cells,
      // Idioms' keys are whole kanji: a part shown never flashes one.
      keyOf: (id) => (kanjiMode() ? null : choices.querySelector(`[data-key="${CSS.escape(id)}"]`)),
      palette: choices.querySelector('.palette'),
      addedRow: boardNext.lastElementChild,
      arrows: [...boardDone.querySelectorAll('.tile-way')]
    });
    // Idioms' words: kanji, not parts; and Reveal a part's part is in its
    // frame above the board, which plays its own arrival (frame.js isNew).
    const kind = kanjiMode() ? 'Kanji' : '';
    if (effect === 'eliminateParts' && result.eliminated) say('info', t(`game.powers.swept${kind}`, { n: result.eliminated.length }));
    if (effect === 'pointNear') say('info', result.arrows ? t(`game.powers.pointed${kind}`, { n: result.arrows }) : t(`game.powers.pointLater${kind}`));
    if (effect === 'revealParts' && kanjiMode() && result.parts && result.parts.length) {
      say('info', t('game.powers.partShown', { n: result.parts[0].slot + 1 }));
    }
  }

  // ── Keyboard ───────────────────────────────────────────────────────

  // The best mark each tile has had, like Wordle's keyboard: guesses,
  // revealed parts, swept parts.
  function knownMarks() {
    const s = state();
    const out = new Map();
    const note = (id, mark) => { if (!out.has(id) || rank(mark) > rank(out.get(id))) out.set(id, mark); };
    s.guesses.forEach((g) => g.slots.forEach((slot) => slot.tiles.forEach((tile) => note(tile.el, tile.mark))));
    engine.shownCells(s).forEach((c) => note(c.el, 'hit'));
    engine.clues(s).eliminated.forEach((id) => note(id, 'miss'));
    return out;
  }

  // With the keyboard up, a message floats over the bottom of the board for
  // a moment (.picker-float in styles.css), so it never moves the board or
  // scrolls the page.
  let messageTimer = 0;
  const messageTime = () => parseFloat(window.TOKENS.active().transition.message) || 0;
  function say(kind, text) {
    clearTimeout(messageTimer);
    clearRowError();
    ui.message = text ? { kind, text } : null;
    message.className = `status-line${ui.message && ui.message.kind === 'error' ? ' is-error' : ''}`;
    message.textContent = text || '';
    if (text) messageTimer = setTimeout(() => say(null, ''), messageTime());
  }

  // A guess that can't be made (2026-11-11, the user asked): the row being
  // entered shakes, its cells edged red, with why under it, until the next
  // key or a moment, like say().
  function sayRow(text) {
    say(null, '');
    ui.rowError = text;
    live.textContent = text;
    const row = boardNext.querySelector('.board-row.is-next');
    if (row) {
      row.classList.add('is-error');
      row.append(rowErrorNode(text));
      row.classList.remove('is-shake');
      void row.offsetWidth;
      row.classList.add('is-shake');
    }
    messageTimer = setTimeout(() => say(null, ''), messageTime());
  }

  const rowErrorNode = (text) => el('p', { class: 'row-error', 'aria-hidden': 'true' }, text);

  function clearRowError() {
    if (!ui.rowError) return;
    ui.rowError = null;
    const row = boardNext.querySelector('.board-row.is-next');
    if (!row) return;
    row.classList.remove('is-error', 'is-shake');
    row.querySelectorAll('.row-error').forEach((node) => node.remove());
  }

  function makeKeys() {
    // With a mouse, Guess names its key (styles.css .key-hint).
    guessButton = el('button', { class: 'btn btn-primary', type: 'button', 'data-id': 'guess', 'aria-keyshortcuts': 'Enter', onclick: submit },
      t('game.guess'), el('span', { class: 'key-hint', 'aria-hidden': 'true' }, t('game.key.enter')));
    deleteButton = el('button', {
      class: 'btn btn-secondary key-delete', type: 'button', 'data-id': 'delete', title: t('game.delete'), 'aria-label': t('game.delete'),
      'aria-keyshortcuts': 'Backspace', onclick: deletePart
    });
    deleteButton.innerHTML = DELETE;
  }

  // A tapped part fills the selected cell, then the next empty cell is
  // selected; when all are full, the next cell along, so a row being
  // changed moves on like one being typed (2026-12-19, the user asked; it
  // used to stay put). The last cell keeps the selection.
  function addPart(id) {
    const filled = ui.active;
    ui.cells[ui.active] = id;
    const n = ui.cells.length;
    let empty = -1;
    for (let k = 1; k < n; k += 1) {
      const i = (ui.active + k) % n;
      if (!ui.cells[i]) { empty = i; break; }
    }
    ui.active = empty >= 0 ? empty : Math.min(filled + 1, n - 1);
    say(null, '');
    live.textContent = t('game.cellFilled', { cell: cellName(filled), part: id });
    // The part pops into its cell (styles.css .is-typed), in this draw only.
    ui.typed = filled;
    keepFocus(() => { renderBoard(); renderChoices(); });
    ui.typed = null;
  }

  // Tapping the selected cell again puts in the part a hint showed there.
  function selectCell(i) {
    const ghost = shownNow().get(i);
    if (ui.active === i && !ui.cells[i] && ghost) { addPart(ghost.el); return; }
    ui.active = i;
    keepFocus(() => { renderBoard(); renderChoices(); });
  }

  // Delete empties the selected cell, or when it's already empty, the one
  // before it, which it selects (like a backspace).
  function deletePart() {
    let i = ui.active;
    if (!ui.cells[i] && i > 0) i -= 1;
    ui.cells[i] = null;
    ui.active = i;
    say(null, '');
    live.textContent = t('game.cellEmpty', { cell: cellName(i) });
    keepFocus(() => { renderBoard(); renderChoices(); });
  }

  // Redraws make new cells and keys: the focus goes to the new one in the
  // same place (on the cells, the selected one), so keyboard play keeps
  // its spot. Delete and Guess are the same buttons, moved, which loses
  // the focus too.
  function keepFocus(draw) {
    const was = document.activeElement;
    const id = was && root.contains(was) ? was.dataset.id : null;
    draw();
    if (!id || (document.activeElement === was && was.isConnected)) return;
    const target = id.startsWith('cell-') ? `cell-${ui.active}` : id;
    const now = root.querySelector(`[data-id="${CSS.escape(target)}"]`);
    if (now) now.focus({ preventScroll: true });
  }

  // ── Keyboard play ──────────────────────────────────────────────────

  // An arrow from a key: the one before or after, or the nearest in the
  // row above or below. Up from the top row goes to the selected cell.
  function moveKey(from, dir) {
    const keys = [...from.closest('.palette').querySelectorAll('button:not(:disabled)')];
    const i = keys.indexOf(from);
    let to = null;
    if (dir === 'ArrowLeft') to = keys[i - 1];
    else if (dir === 'ArrowRight') to = keys[i + 1];
    else {
      const box = from.getBoundingClientRect();
      const mid = (r) => r.left + r.width / 2;
      const away = (k) => Math.abs(mid(k.getBoundingClientRect()) - mid(box));
      const down = dir === 'ArrowDown';
      const row = keys.filter((k) => {
        const r = k.getBoundingClientRect();
        return down ? r.top >= box.bottom - 1 : r.bottom <= box.top + 1;
      });
      if (row.length) {
        const tops = row.map((k) => k.getBoundingClientRect().top);
        const edge = down ? Math.min(...tops) : Math.max(...tops);
        to = row.filter((k) => Math.abs(k.getBoundingClientRect().top - edge) < 1)
          .sort((a, b) => away(a) - away(b))[0];
      } else if (!down) to = boardNext.querySelector(`[data-index="${ui.active}"]`);
    }
    if (to) to.focus();
  }

  // An arrow on the cells (or with nothing focused): left and right pick the
  // cell; down goes to the keys.
  function moveCell(dir, focused) {
    if (dir === 'ArrowDown') {
      const key = choices.querySelector('.palette button[tabindex="0"]');
      if (key) key.focus();
      return;
    }
    if (dir === 'ArrowUp') return;
    const i = ui.active + (dir === 'ArrowLeft' ? -1 : 1);
    if (i < 0 || i >= ui.cells.length) return;
    selectCell(i);
    if (focused) {
      const cell = boardNext.querySelector(`[data-index="${i}"]`);
      if (cell) cell.focus();
    }
  }

  function onKey(event) {
    byKeyboard = true;
    if (!cellMode() || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (document.querySelector('dialog[open]')) return;   // a sheet has the keys
    const target = event.target instanceof Element ? event.target : null;
    if (target && target.closest('input, textarea, select, [contenteditable]')) return;
    const onBody = !target || target === document.body;
    if (!playing()) { onResultKey(event, target, onBody); return; }
    const key = target && target.closest('.palette button');
    const cell = target && target.closest('[data-index]');
    switch (event.key) {
      case 'Backspace':
      case 'Delete':
        event.preventDefault();
        deletePart();
        return;
      case 'Enter':
        if (!onBody && target.closest('button, a')) return;   // the button's own
        event.preventDefault();
        submit();
        return;
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'ArrowUp':
      case 'ArrowDown':
        if (key) { event.preventDefault(); moveKey(key, event.key); }
        else if (cell || onBody) { event.preventDefault(); moveCell(event.key, !!cell); }
        return;
      default: {
        // A letter types the key it's on (labelKeys).
        if (event.repeat) return;
        const typed = typedKey(event);
        if (!typed) return;
        event.preventDefault();
        addPart(typed.dataset.key);
      }
    }
  }

  // The result card, once it has arrived (resultReadyAt): Enter is New
  // game and Escape is Done, as their badges say (2026-11-11, the user
  // agreed). Not while a button, link or fold has the focus: its keys are
  // its own.
  function onResultKey(event, target, onBody) {
    if (event.repeat || performance.now() < resultReadyAt) return;
    const id = event.key === 'Enter' ? 'result-again' : event.key === 'Escape' ? 'result-done' : null;
    if (!id || (!onBody && target.closest('button, a, summary'))) return;
    const button = result.querySelector(`[data-id="${id}"]`);
    if (!button) return;
    event.preventDefault();
    button.click();
  }

  // The palette's keys, in palette order (fewest strokes first).
  //   ids      the tiles to show
  //   marks    tile → its mark (colour)
  //   pressed  id → true when it's in the selected cell
  //   usable   the tiles that can be tapped (the rest dim, keeping their
  //            spot), or null for all
  //   onTap    id → what a tap does
  //   after    nodes that close the last row (Delete and Guess)
  //   answer   debug mode: id → the cells (from 1) it fills in the answer
  function palette({ ids, marks, pressed, usable = null, onTap, label, after = [], answer = null }) {
    // Kanji keys (Idioms) have no other forms in their corners.
    const corners = kanjiMode() ? new Map() : keyCorners(data, RULES);
    const isOn = (id) => !usable || pressed(id) || usable.has(id);
    // One key takes Tab into the keyboard: the last one focused, if it can
    // still be tapped, else the first that can.
    const onIds = ids.filter(isOn);
    const roving = onIds.includes(ui.keyFocus) ? ui.keyFocus : onIds[0];
    const key = (id) => {
      const on = isOn(id);
      const mark = marks.get(id);
      // One other form shows small in the corner (亻 on 人), the same in
      // every game and at every level, so it gives nothing away.
      const corner = corners.get(id);
      const cells = answer && answer.get(id);
      return el('button', {
        class: `tile is-cell palette-tile${mark ? ` is-${mark}` : ''}${on ? '' : ' is-out'}`,
        type: 'button', lang: 'ja', 'data-id': `key-${id}`, 'data-key': id,
        tabindex: id === roving ? '0' : '-1',
        'aria-pressed': String(pressed(id)),
        disabled: !on,
        'aria-label': [mark ? `${id} ${markText(mark)}` : id, cells ? t('game.debugCells', { cells: cells.join(t('game.listSep')) }) : null].filter(Boolean).join(t('game.listSep')),
        onclick: () => onTap(id)
      },
        cellGlyph(id),
        corner ? el('span', { class: 'palette-variant', 'aria-hidden': 'true' }, glyph(corner)) : null,
        cells ? el('span', { class: 'key-dots', 'aria-hidden': 'true' },
          cells.map((n) => el('span', { class: 'key-dot' }, String(n)))) : null,
        tileMark(mark));
    };
    return el('div', {
      class: 'palette', role: 'group', 'aria-label': label, 'aria-describedby': 'game-keys-help',
      // The key focused last takes Tab next time.
      onfocusin: (event) => {
        const id = event.target.dataset.key;
        if (!id) return;
        ui.keyFocus = id;
        event.currentTarget.querySelectorAll('[data-key]').forEach((node) => {
          node.setAttribute('tabindex', node === event.target ? '0' : '-1');
        });
      }
    }, ids.map(key), after);
  }

  // The keyboard: every key of the puzzle's palette, always in the same
  // spot, with Delete and Guess at the end of the last row (fitKeys).
  // Guided dims the keys no kanji has in the selected cell's place, which
  // lights up above the board (placeLabel); tapping a cell switches place.
  function partsChoices() {
    const where = cellPlaces()[ui.active] || { slot: 0, pos: null };
    const guided = splitShown() && where.pos;
    const place = guided ? placeName(where) : null;
    return palette({
      ids: state().palette,
      marks: knownMarks(),
      pressed: (id) => ui.cells[ui.active] === id,
      usable: guided ? new Set(tilesForPlace(data, state().palette, where.pos)) : null,
      onTap: addPart,
      label: place ? t('game.palettePlace', { place }) : t(kanjiMode() ? 'game.paletteKanji' : 'game.palette'),
      after: [deleteButton, guessButton],
      answer: store.get().settings.debug ? answerCells() : null
    });
  }

  // Debug mode (Settings): each part of the answer → the cells it fills,
  // numbered from 1 in writing order, so its keys show the whole order
  // (Idioms: each kanji → its cells).
  function answerCells() {
    const out = new Map();
    const ids = kanjiMode() ? [...state().answer] : [...state().answer].flatMap((ch) => data.kanji[ch].parts.map((p) => p.el));
    ids.forEach((id, i) => {
      out.set(id, [...(out.get(id) || []), i + 1]);
    });
    return out;
  }

  function renderChoices() {
    if (!playing() || !cellMode()) { choices.replaceChildren(); return; }
    choices.replaceChildren(partsChoices());
    labelKeys();
  }

  // Letters for typing (js/play/keys.js): each key takes the physical key
  // in its place at the keyboard's columns now (fitKeys), and shows it with
  // a mouse (styles.css .key-letter). Drawn again when the columns change
  // or the browser names the player's layout.
  function labelKeys() {
    const keys = [...choices.querySelectorAll('.palette-tile')];
    const codes = keyCodes(keys.length, keyCols);
    keys.forEach((node, i) => {
      const letter = keyLabel(codes[i]);
      let badge = node.querySelector('.key-letter');
      if (!letter) {
        ['data-code', 'data-letter', 'aria-keyshortcuts'].forEach((a) => node.removeAttribute(a));
        if (badge) badge.remove();
        return;
      }
      node.dataset.code = codes[i];
      node.dataset.letter = letter;
      node.setAttribute('aria-keyshortcuts', letter);
      if (!badge) {
        badge = el('span', { class: 'key-letter', 'aria-hidden': 'true' });
        node.append(badge);
      }
      badge.textContent = letter;
    });
  }

  // The key a keypress types (matchKey), if it can be tapped now.
  function typedKey(event) {
    const keys = [...choices.querySelectorAll('.palette-tile[data-code]')];
    const i = matchKey(keys.map((node) => ({ letter: node.dataset.letter, code: node.dataset.code })), event);
    return i >= 0 && !keys[i].disabled ? keys[i] : null;
  }

  // A keyboard at the bottom, as in Wordle: floating above it any message
  // and the power bar; then the clues, and the parts with Delete and Guess.
  function renderPicker() {
    // Drawn again: no longer on its way out (showResult).
    picker.inert = false;
    picker.classList.remove('is-leaving');
    const on = playing() && cellMode();
    picker.classList.toggle('is-keyboard', on);
    picker.classList.toggle('is-kanji', kanjiMode());
    if (!on) { picker.replaceChildren(); return; }
    // Under the keys, End game: quiet, as it's rarely wanted (it was a flag
    // in the header until 2026-11-10; the user asked).
    const end = el('button', { class: 'btn btn-ghost btn-small picker-end', type: 'button', 'data-id': 'end-game', onclick: endGame });
    end.innerHTML = FLAG;
    end.append(t('game.end.open'));
    picker.replaceChildren(float, hints, choices, el('div', { class: 'picker-foot' }, end));
    renderChoices();
  }

  // ── Guessing ───────────────────────────────────────────────────────

  function submit() {
    if (!cellMode()) return;
    if (ui.cells.includes(null)) {
      sayRow(t('game.errors.slots', { cells: ui.cells.length }));
      return;
    }
    // Idioms: the kanji in order, a word. A timed game keeps its time.
    const r = engine.guess(state(), kanjiMode() ? ui.cells.join('') : picksBySlot(), clock ? tenths(clock.used()) : null);
    if (r.error) {
      const detail = r.detail || {};
      sayRow(t(`game.errors.${r.error}`, { n: [...state().answer].length, cells: ui.cells.length, part: detail.part, cell: detail.cell }));
      return;
    }
    stopClock();
    afterGuess(r);
  }

  // The row ran out of time (a timed game): what's in it is guessed if it's
  // full and can be, else it's used up (engine.timeOut), and the game goes
  // on as after a guess.
  function timeUp() {
    stopClock();
    if (!playing()) return;
    const r = engine.timeOut(state(), ui.cells.slice());
    if (r.error) return;
    afterGuess(r);
    say('error', t('game.timer.out'));
  }

  // After a guess or a row that ran out: the row reveals, the game is saved
  // or finished, and a timed game's next clock waits for the reveal.
  function afterGuess(r) {
    const before = state();
    game = { ...game, state: r.state };
    const row = r.state.guesses.length - 1;
    ui.newRow = row;
    if (card) card.dismiss();
    ui.cells = emptyCells();
    ui.active = 0;
    // The frames catch up once the row has flipped.
    clearTimeout(frameTimer);
    ui.frameFrom = !reducedMotion() ? before : null;
    if (ui.frameFrom) {
      frameTimer = setTimeout(() => { ui.frameFrom = null; renderBoard(); }, revealTime(r.state.guesses[row]));
    }
    say(null, '');
    live.textContent = rowLabel(r.state.guesses[row], row);

    if (playing()) session.progress(mode, game);
    else finish();
    const over = !playing();

    keepFocus(() => {
      renderBoard();
      ui.newRow = -1;
      // The last guess: the keyboard stays where it is, still, until the
      // result takes its place (showResult), so nothing moves while the
      // row reveals.
      if (!over) {
        renderHints();
        renderPicker();
      }
    });
    if (over) picker.inert = true;
    renderHead();
    const shown = boardDone.lastElementChild;
    if (shown) shown.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
    // The result, and on a win its effect, wait for the last row's reveal.
    if (over) {
      const wait = reducedMotion() ? 0 : revealTime(r.state.guesses[row]);
      resultTimer = setTimeout(showResult, wait);
    } else {
      startRow(reducedMotion() ? 0 : revealTime(r.state.guesses[row]));
    }
  }

  // ── The guess timer (step 10.4c) ───────────────────────────────────

  const timed = () => !!state().timed && playing();
  const tenths = (seconds) => Math.round(seconds * 10) / 10;
  // The clock stands still while a hint's card or any modal is open (the
  // hints, End game, buying). Nothing else stops it.
  const clockPaused = () => !!card || !!document.querySelector('dialog[open]');

  // Starts the row's clock after `wait` ms, from where it was if this row
  // already had time used. Time away from the game (the play page, another
  // page, the tab closed) counts, like a chess clock (2026-12-19, the user
  // asked): the saved clock has when it was saved (at).
  function startRow(wait = 0) {
    stopClock();
    if (!timed()) return;
    const row = state().guesses.length;
    const go = () => {
      if (!timed() || state().guesses.length !== row) return;
      const saved = session.savedClock(mode, kind, game.start, row);
      const away = saved && saved.at ? Math.max(0, Date.now() - saved.at) / 1000 : 0;
      const used = saved ? saved.used + away : 0;
      clockSaid = null;
      clock = startClock({ seconds: engine.rowTime(state()), used, paused: clockPaused, onTick: drawClock, onOut: timeUp });
    };
    if (wait > 0) {
      drawClock(engine.rowTime(state()), engine.rowTime(state()));
      clockTimer = setTimeout(go, wait);
    } else go();
  }

  // Keeps the row's time used and when, so leaving or a reload doesn't
  // restart it, and the time away counts.
  function saveClock() {
    if (!clock || !playing()) return;
    session.keepClock(mode, kind, game.start, { row: state().guesses.length, used: tenths(clock.used()), at: Date.now() });
  }

  function stopClock() {
    clearTimeout(clockTimer);
    if (clock) { saveClock(); clock.stop(); }
    clock = null;
  }

  // A frame of the clock: the fill grows from the left as time is used, in
  // the skin's accent, turning red through the second half; the seconds
  // beside it; the row pulses in its last seconds; screen readers hear the
  // seconds in rules.js timer.say. Under reduced motion it steps a second
  // at a time.
  function drawClock(left, seconds) {
    const shown = Math.ceil(left);
    const share = seconds ? (reducedMotion() ? shown : left) / seconds : 0;
    clockFill.style.setProperty('--left', String(Math.max(0, Math.min(1, share))));
    clockFill.style.setProperty('--late', String(Math.max(0, Math.min(1, (0.5 - share) * 2))));
    clockNum.textContent = String(shown);
    const row = clockFill.closest('.board-row');
    if (row) row.classList.toggle('is-late', shown > 0 && shown <= RULES.timer.late);
    if (clock && shown !== clockSaid && RULES.timer.say.includes(shown) && left < seconds) {
      clockSaid = shown;
      live.textContent = t('game.timer.left', { n: shown });
    }
    // Saved now and then, so a closed tab loses little.
    const now = Date.now();
    if (clock && now - clockSaved > 3000) { clockSaved = now; saveClock(); }
  }

  // The end of a game (its last row revealed, or given up): the keyboard
  // fades where it is, then goes, and the result card rises into its place.
  // The board stays as it was played (ui.held, fitBoard): same size, same
  // place (2026-11-10: the user found the old switch jumpy on desktop, the
  // board leaping up and its tiles shrinking). Anything that still moves
  // glides (settle). Then, on a win, its effect, and the page glides down
  // to the card (glideToResult). focus: the result's title takes the focus
  // (End game).
  function showResult({ focus = false } = {}) {
    clearTimeout(resultTimer);
    stopClock();
    const calm = reducedMotion();
    const swap = () => {
      const before = grid.getBoundingClientRect().top;
      ui.held = {
        cell: board.dataset.cell, frame: board.dataset.frame, wrap: board.hasAttribute('data-wrap'),
        centred: board.hasAttribute('data-centred'), apart: board.hasAttribute('data-apart'),
        height: board.getBoundingClientRect().height, width: window.innerWidth
      };
      renderHints();
      renderPicker();
      renderBoard();
      renderResultCard({ arriving: !calm });
      renderHead();   // the crumb names the answer now it's shown
      settle(grid, before);
      const won = state().status === 'won';
      if (won) playWin();
      // On a win the effect plays first, the glide ending as it does.
      const effect = won ? effectTime(store.get().settings.effect) : 0;
      glideToResult(Math.max(0, effect - (parseFloat(window.TOKENS.active().transition.long) || 0)));
      if (focus) {
        const title = result.querySelector('#result-title');
        if (title) { title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
      }
    };
    picker.inert = true;
    if (calm || !picker.classList.contains('is-keyboard')) { swap(); return; }
    picker.classList.add('is-leaving');
    resultTimer = setTimeout(swap, parseFloat(window.TOKENS.active().transition.base) || 0);
  }

  // Once the game is over, after wait ms, one eased motion brings the
  // result card into sight (2026-11-10, the user asked: it was out of sight
  // below the board, and a first try that only scrolled wasn't smooth). The
  // board lets go of the height it had with the keyboard up (ui.held), so
  // its rows and the card move up into the room the keyboard left; and if
  // the card still isn't all in sight, the page scrolls down to it at the
  // same pace (scrollGoal). Scrolling, a tap or a key calls it off where
  // it is.
  function glideToResult(wait) {
    stopGlide();
    const tr = window.TOKENS.active().transition;
    const time = reducedMotion() ? 0 : parseFloat(tr.long) || 0;
    // Its keys work once it's in place, even if the glide is called off.
    resultReadyAt = performance.now() + wait + time;
    // A bonus hint's gift bursts open once the card is in sight.
    result.style.setProperty('--gift-wait', `${wait + time}ms`);
    const events = ['wheel', 'touchstart', 'keydown'];
    const off = () => stopGlide();
    let pending = 0;
    let stopTween = () => {};
    stopGlide = () => {
      clearTimeout(pending);
      stopTween();
      events.forEach((type) => window.removeEventListener(type, off));
      stopGlide = () => {};
    };
    events.forEach((type) => window.addEventListener(type, off, { passive: true }));
    pending = setTimeout(() => {
      if (!result.isConnected || !result.firstElementChild) { stopGlide(); return; }
      // Where it all ends, measured with the board at its own height.
      const held = board.classList.contains('is-held');
      const from = board.getBoundingClientRect().height;
      if (held) board.style.removeProperty('--held-h');
      const to = board.getBoundingClientRect().height;
      const top = window.scrollY;
      const goal = scrollGoal();
      if (held) board.style.setProperty('--held-h', `${from}px`);
      stopTween = tween(time, easing(tr.glide), (p) => {
        if (held) {
          const h = from + (to - from) * p;
          board.style.setProperty('--held-h', `${h}px`);
          if (ui.held) ui.held.height = h;
        }
        if (goal !== null) window.scrollTo(0, top + (goal - top) * p);
        if (p === 1) stopGlide();
      });
    }, wait);
  }

  // How far down the page goes to show the result card under the site
  // header (which sticks): all of the card if it fits, else its top under
  // the header with a strip of the board above it (spacing.md, 16 px,
  // over the usual gap: the last row's tiles peek out; 32 was more than
  // the user wanted), as far as the page goes. The board
  // may go up out of sight: the card is what's left to read (2026-12-19,
  // the user asked; it used to stop with half the grid in sight, rows of
  // room the card needed). null when the card is in sight already.
  function scrollGoal() {
    const head = document.querySelector('.app-header');
    const under = head ? head.getBoundingClientRect().bottom : 0;
    const sp = window.TOKENS.active().spacing;
    const gap = parseFloat(sp.md) || 0;
    const peek = parseFloat(sp.md) || 0;
    const card = result.getBoundingClientRect();
    const need = Math.min(card.top - under - gap - peek, card.bottom + gap - window.innerHeight);
    const most = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
    const by = Math.min(need, most);
    return by > 0 ? window.scrollY + by : null;
  }

  // Slides a node from where it was (its top, before) to where it is now.
  function settle(node, before) {
    const dy = before - node.getBoundingClientRect().top;
    if (!dy || reducedMotion() || !node.animate) return;
    const tr = window.TOKENS.active().transition;
    node.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }],
      { duration: parseFloat(tr.slow) || 0, easing: tr.ease });
  }

  // The win effect in use (settings.effect) over the board (js/play/effects.js).
  function playWin() {
    stopFx();
    stopFx = celebrate(store.get().settings.effect, {
      board, row: boardDone.lastElementChild, answer: state().answer, numeral: mode.numeral
    });
  }

  // How long a row takes to reveal: one tile's time in the reveal in use
  // (styles.css --reveal-time on the board's [data-tiles]), then a step
  // more for each tile after the first.
  function revealTime(g) {
    const ms = (v) => parseFloat(v) || 0;
    const tr = window.TOKENS.active().transition;
    const one = ms(getComputedStyle(board).getPropertyValue('--reveal-time')) || ms(tr.reveal);
    const tiles = g.slots.reduce((n, slot) => n + slot.tiles.length, 0);
    return one + ms(tr.base) * Math.max(0, tiles - 1);
  }

  function finish() {
    const done = session.finish(engine, mode, game);
    game = done.game;
    ui.points = done.points;
    if (done.paid) {
      ui.rewards = done.rewards;
      ctx.onWallet();
    }
  }

  // ── Result ─────────────────────────────────────────────────────────

  function streak() {
    const dailyModes = MODES.filter((m) => m.daily && answersFor(data, m).length).map((m) => m.id);
    return stats(store.get().history, { today: localDate(), dailyModes }).currentStreak;
  }

  // The album's Daruma on the result card (step 10.3): in the player's
  // looks, with a win's first kanji (or, at a loss, the newest win's); a win
  // cheers, a loss droops (album.js reaction).
  function resultDaruma() {
    const s = store.get();
    const played = albumGames(s.history);
    const won = state().status === 'won';
    const kanji = won ? ([...state().answer].find((ch) => ch !== '々') || ALBUM.firstKanji) : darumaKanji(played);
    const look = { ...albumLook(s), ...ALBUM.reaction[won ? 'won' : 'lost'] };
    return darumaSvg(kanji, look, { season: chapterNow(played).season, tight: true });
  }

  // arriving: just finished, so the card rises in (styles.css .is-arriving).
  function renderResultCard({ arriving = false } = {}) {
    clearInterval(timer);
    result.classList.toggle('is-arriving', arriving);
    if (playing()) { result.replaceChildren(); resultReadyAt = Infinity; return; }
    // Shown again (not just finished): its keys work at once; drawn again
    // while it glides in (a refresh), they keep their wait.
    if (!arriving && resultReadyAt === Infinity) resultReadyAt = 0;
    // Just finished: its rewards, shown once as toasts too. A daily shown
    // again: its rewards from the ledger.
    const fresh = !!ui.rewards && !ui.again;
    const rewards = ui.rewards || session.rewardsFor(mode, state());
    const card = renderResult({
      engine, data, mode, game, glyph,
      points: ui.points || engine.points(state()),
      streak: streak(),
      modeStreak: modeStreak(store.get().history, mode.id),
      // A bonus hint gets a gift of its own on the card (2026-11-13, the
      // user asked for it to feel like a celebration); the rest list.
      rewards: rewards.filter((e) => e.why !== 'drop').map(describe),
      gifts: rewards.filter((e) => e.why === 'drop').flatMap((e) => Object.keys(e.hints || {})).filter((id) => POWER[id]).map((id) => POWER[id]),
      quick: engine.quickSolve(mode),
      balance: store.points(),
      fresh,
      // The tile reveal in use: the answer's row (a game not solved) plays
      // it as the card arrives.
      tiles: store.get().settings.tiles,
      reveal: arriving,
      daruma: resultDaruma(),
      onPractice: () => (kind === 'practice' ? playAgain() : ctx.onPractice()),
      onHome: ctx.onHome
    });
    result.replaceChildren(card.node);
    // Played from the keyboard: the result takes the focus the keys had,
    // leaving the scrolling to glideToResult.
    if (fresh && !ui.toasted && byKeyboard && (document.activeElement === document.body || !document.activeElement)) {
      const title = card.node.querySelector('#result-title');
      if (title) { title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
    }
    if (fresh && !ui.toasted) {
      ui.toasted = true;
      const note = describeAll(rewards);
      if (note) toast(note);
    }
    // At midnight a finished daily makes way for the new one.
    const day = localDate();
    timer = setInterval(() => {
      card.tick();
      if (kind === 'daily' && localDate() !== day) { clearInterval(timer); ctx.onReload(); }
    }, 1000);
  }

  function playAgain(options = {}) {
    game = open(options);
    if (!game) { ctx.onHome(); return; }
    ui = freshUi();
    build();
    // The header shows this game's: End game and the hints, not the points.
    renderHead();
    window.scrollTo(0, 0);
  }

  // ── Whole screen ───────────────────────────────────────────────────

  // A mode that gives the meaning (Reverse, modes.js meaning) heads the
  // board with it from the start, in the interface's language where the
  // answer has one, and the answer's kanji and part counts under it.
  // Returns null in any other mode.
  function renderBrief() {
    const c = engine.clues(state());
    const meaning = c.given ? meaningText(c) : null;
    if (!meaning) return null;
    brief.replaceChildren(
      el('p', { class: 'game-brief-meaning', lang: meaning.lang }, meaning.text),
      el('p', { class: 'game-brief-size' }, t('game.brief.size', { kanji: c.given.kanji, parts: c.given.parts })));
    return brief;
  }

  function build() {
    stopFx();
    stopGlide();
    clearTimeout(resultTimer);
    clearTimeout(frameTimer);
    ui.frameFrom = null;
    frameShown = null;
    // The tile reveal style (settings.tiles): styles.css keys on it.
    board.setAttribute('data-tiles', store.get().settings.tiles);
    boardDone.replaceChildren();
    doneRows = 0;
    makeKeys();
    renderBoard();
    renderHints();
    renderPicker();
    renderResultCard();
    // The clues live inside the keyboard (renderPicker). The section is
    // named by the header's crumb (app.js).
    root.replaceChildren(el('section', { class: 'game', 'aria-labelledby': 'game-title' },
      renderBrief(), board, picker, result, live,
      el('p', { class: 'visually-hidden', id: 'game-cells-help' }, t('game.cellsHelp')),
      el('p', { class: 'visually-hidden', id: 'game-keys-help' }, t(kanjiMode() ? 'game.keysHelpKanji' : 'game.keysHelp'))));
    renderBoard();   // again, sized now that the board has a width (fitBoard)
    startRow();
  }

  if (!game) {
    root.replaceChildren(el('section', { class: 'card game-soon' },
      el('p', {}, t('game.soon')),
      el('div', { class: 'btn-row' },
        el('button', { class: 'btn btn-secondary', type: 'button', onclick: ctx.onHome }, t('game.home')))));
    return { refresh() {}, destroy() {} };
  }

  build();
  // The keys' letters follow the player's layout where the browser says.
  const stopLayout = readLayout(labelKeys);
  // A turned phone or a resized window may fit other sizes.
  let resizeFrame = 0;
  const onResize = () => { cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(renderBoard); };
  window.addEventListener('resize', onResize);
  const onPointer = () => { byKeyboard = false; };
  // Closing the tab or the app: the row's time used so far is kept.
  const onHide = () => saveClock();
  window.addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', onHide);
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', onPointer);
  return {
    refresh() { ui.message = null; build(); },
    head,
    openHints: pickHints,
    // keep: closing for a page of its own (app.js), so a game just over is
    // kept to come back to (ended).
    destroy({ keep = false } = {}) {
      if (playing() && ui.cells.some(Boolean)) draft = { key: draftKey(), cells: ui.cells.slice(), active: ui.active };
      ended = keep && !playing()
        ? { mode: mode.id, kind, game, points: ui.points, rewards: ui.rewards, toasted: ui.toasted, held: ui.held }
        : null;
      stopClock();
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onHide);
      clearInterval(timer); clearTimeout(resultTimer); clearTimeout(frameTimer); closeHints(); closeAsk(); stopFx(); stopGlide();
      if (card) card.dismiss();
      cancelAnimationFrame(resizeFrame);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      stopLayout();
    }
  };
}
