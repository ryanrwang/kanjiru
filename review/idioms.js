/*
 * Idiom review (dev only, step 10.4a).
 *
 * Reads ../data/idioms.json (tools/build_idioms.py: the 四字熟語 candidates)
 * and ../data/idioms-hand.json (the native reader's pass: a suggested Keep
 * with hand-written meanings, or a suggested Cut with its reason), and
 * records the user's own Keep / Maybe / Cut per idiom in review.json
 * `idioms`, apart from the word review's `decisions`. Saving is in
 * common.js; tools/compile_game.py builds the idiom list from Keep only.
 *
 * Like the word review, the list is a snapshot taken when the filters
 * change, so deciding an idiom doesn't make the page jump.
 */

import { el, $, store, scheduleSave, loadReview, download, setStatus } from './common.js';

const PAGE_SIZE = 40;

const SUGGESTIONS = [['keep', 'Suggested keep'], ['cut', 'Suggested cut'], ['all', 'All']];
const STATUSES = [
  ['pending', 'Pending'], ['keep', 'Keep'], ['maybe', 'Maybe'], ['cut', 'Cut'], ['all', 'All']
];
const LEVELS = [['all', 'Any kanji'], ['3', 'N3 or easier'], ['2', 'N2'], ['1', 'N1'], ['none', 'Not on JLPT lists']];

const state = {
  idioms: [],
  hand: { keep: {}, cut: {}, _why: {} },
  filters: { suggest: 'keep', status: 'pending', level: 'all', q: '' },
  list: [],
  page: 0
};

// ── Data ─────────────────────────────────────────────────────────────

/** The suggestion for an idiom: { value: 'keep'|'cut', why, note }. */
function suggestionOf(idiom) {
  if (state.hand.keep[idiom.word]) return { value: 'keep' };
  const given = state.hand.cut[idiom.word] || 'rare';
  const [why, ...rest] = given.split(':');
  return { value: 'cut', why: why.trim(), note: rest.join(':').trim() };
}

function decisionOf(idiom) {
  return store.review.idioms[idiom.word] || 'pending';
}

function levelMatches(idiom, level) {
  if (level === 'all') return true;
  if (level === 'none') return idiom.jlpt === null || idiom.jlpt === undefined;
  if (level === '3') return idiom.jlpt >= 3;
  return idiom.jlpt === Number(level);
}

function matches(idiom, ignoreStatus) {
  const f = state.filters;
  if (f.suggest !== 'all' && suggestionOf(idiom).value !== f.suggest) return false;
  if (!levelMatches(idiom, f.level)) return false;
  if (!ignoreStatus && f.status !== 'all' && decisionOf(idiom) !== f.status) return false;
  if (f.q) {
    const q = f.q.toLowerCase();
    const mine = state.hand.keep[idiom.word] || {};
    const hay = [idiom.word, idiom.kanji || '', idiom.reading || '', (mine.en || []).join(' '), mine.ja || '',
      idiom.meanings.join(' ')].join(' ').toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function rebuild() {
  state.list = state.idioms.filter((i) => matches(i, false));
  state.page = 0;
  render();
}

// ── Rendering ────────────────────────────────────────────────────────

function chipGroup(id, options, key) {
  $(id).replaceChildren(...options.map(([value, label]) => el('button', {
    class: 'chip',
    type: 'button',
    'aria-pressed': String(state.filters[key] === value),
    onclick: () => {
      state.filters[key] = value;
      renderFilters();
      rebuild();
    }
  }, label)));
}

function renderFilters() {
  chipGroup('filter-suggest', SUGGESTIONS, 'suggest');
  chipGroup('filter-status', STATUSES, 'status');
  chipGroup('filter-level', LEVELS, 'level');
}

function renderCounts() {
  const tally = { pending: 0, keep: 0, maybe: 0, cut: 0 };
  state.idioms.forEach((i) => { if (matches(i, true)) tally[decisionOf(i)] += 1; });
  const kept = state.idioms.filter((i) => decisionOf(i) === 'keep').length;
  $('counts').textContent =
    `Pending ${tally.pending} · Keep ${tally.keep} · Maybe ${tally.maybe} · Cut ${tally.cut}` +
    `  —  showing ${state.list.length} in this list · ${kept} of ${state.idioms.length} idioms kept in all`;
}

function suggestionPill(idiom) {
  const s = suggestionOf(idiom);
  if (s.value === 'keep') return el('span', { class: 'pill' }, 'Suggested keep');
  const label = state.hand._why[s.why] || s.why;
  return el('span', { class: 'pill', title: label }, `Suggested cut: ${s.why}`);
}

function idiomCard(idiom) {
  const decision = decisionOf(idiom);
  const mine = state.hand.keep[idiom.word];
  const s = suggestionOf(idiom);
  const card = el('li', { class: `card word-card is-${decision}` });

  const setDecision = (value) => {
    if (store.review.idioms[idiom.word] === value) delete store.review.idioms[idiom.word];
    else store.review.idioms[idiom.word] = value;
    const now = decisionOf(idiom);
    card.className = `card word-card is-${now}`;
    card.querySelectorAll('.decision').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.value === now));
    });
    renderCounts();
    scheduleSave();
  };

  // DOM append() would write a null as "null", so the parts left out go first.
  card.append(...[
    el('div', { class: 'word-head' },
      el('div', {},
        el('span', { class: 'word-text', lang: 'ja' }, idiom.word),
        el('span', { class: 'word-reading', lang: 'ja' }, idiom.reading || '')
      ),
      el('div', { class: 'word-badges' },
        suggestionPill(idiom),
        el('span', { class: 'pill' }, idiom.jlpt ? `hardest kanji N${idiom.jlpt}` : 'a kanji off the JLPT lists'),
        el('span', { class: 'pill' }, `${idiom.parts} parts`),
        idiom.common ? el('span', { class: 'pill' }, 'common') : null,
        idiom.kanji ? el('span', { class: 'pill', title: `the game would need ${idiom.kanji}` }, '々') : null,
        idiom.ateji ? el('span', { class: 'pill' }, 'ateji') : null
      )
    ),
    mine ? el('p', {}, mine.en.join('; ')) : null,
    mine ? el('p', { lang: 'ja' }, mine.ja) : null,
    s.value === 'cut' && s.note ? el('p', { class: 'word-meaning' }, `Why cut: ${s.note}`) : null,
    el('p', { class: 'word-meaning' }, `JMdict: ${idiom.meanings.join('; ')}`),
    el('div', { class: 'decision-row' },
      [['keep', 'Keep'], ['maybe', 'Maybe'], ['cut', 'Cut']].map(([value, label]) => el('button', {
        class: 'decision',
        type: 'button',
        'data-value': value,
        'aria-pressed': String(decision === value),
        onclick: () => setDecision(value)
      }, label))
    )
  ].filter(Boolean));
  return card;
}

function renderPager() {
  const pages = Math.max(1, Math.ceil(state.list.length / PAGE_SIZE));
  const go = (n) => () => {
    state.page = Math.min(Math.max(n, 0), pages - 1);
    render();
    window.scrollTo({ top: 0 });
  };
  $('pager').replaceChildren(
    el('button', { class: 'chip', type: 'button', disabled: state.page === 0, onclick: go(state.page - 1) }, '‹ Prev'),
    el('span', { class: 'pill' }, `Page ${state.page + 1} of ${pages}`),
    el('button', { class: 'chip', type: 'button', disabled: state.page >= pages - 1, onclick: go(state.page + 1) }, 'Next ›'),
    el('button', { class: 'chip', type: 'button', onclick: () => { rebuild(); window.scrollTo({ top: 0 }); } }, 'Refresh list')
  );
}

function pageItems() {
  return state.list.slice(state.page * PAGE_SIZE, (state.page + 1) * PAGE_SIZE);
}

function render() {
  renderCounts();
  const items = pageItems();
  $('list').replaceChildren(...(items.length
    ? items.map(idiomCard)
    : [el('li', { class: 'review-empty' }, 'Nothing here with these filters.')]));
  renderPager();
}

// ── Start ────────────────────────────────────────────────────────────

async function getJson(path) {
  const res = await fetch(path, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

async function start() {
  try {
    const [idioms, hand] = await Promise.all([getJson('../data/idioms.json'), getJson('../data/idioms-hand.json')]);
    state.idioms = idioms.idioms;
    state.hand = { keep: hand.keep || {}, cut: hand.cut || {}, _why: hand._why || {} };
  } catch (e) {
    setStatus('No data');
    $('list').replaceChildren(el('li', { class: 'review-empty' },
      'Could not load data/idioms.json or data/idioms-hand.json. Run: python -I -X utf8 tools/build_idioms.py'));
    return;
  }
  await loadReview();

  $('search').addEventListener('input', (e) => {
    state.filters.q = e.target.value.trim();
    rebuild();
  });
  $('bulk-accept').addEventListener('click', () => {
    pageItems().forEach((i) => {
      if (decisionOf(i) === 'pending') store.review.idioms[i.word] = suggestionOf(i).value;
    });
    render();
    scheduleSave();
  });
  $('download').addEventListener('click', download);

  renderFilters();
  rebuild();
}

start();
