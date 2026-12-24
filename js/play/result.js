/*
 * The result card at the end of a game: on a game not solved, the answer's
 * parts on top as the row the board never got; the answer with its meanings,
 * readings and parts; then the points, in a box of their own: what the
 * game paid, the streak (wins in a row), its rewards (streak, bonus hint,
 * achievements: js/play/rewards.js describe()) and the points you have
 * now; the share text (while rules.js share.show is on), a countdown to
 * the next daily (in a mode with dailies), and Done and New game. The
 * dictionary credit sits under the card. Just finished (fresh), the points
 * rise in. A bonus hint (gifts) has a panel of its own under the title:
 * just won, a gift wiggles and bursts open into the hint, with sparks.
 * Beside the title, the album's Daruma (daruma: its SVG) reacts: it cheers
 * a win and droops at a loss, and opens the album (step 10.3).
 *
 *   const card = renderResult({ ... });   // card.node (the card and its credit), card.tick()
 */
import { RULES, LEVEL, ECONOMY } from '../registry.js';
import { t, lang } from '../i18n.js';
import { el, tileMark } from '../dom.js';
import { bump } from '../toast.js';
import { withCoin } from '../coin.js';
import { msToNextDaily } from '../engine/daily.js';
import { kanjiInfo } from '../engine/palette.js';
import { shareText } from './share.js';
import { readingNodes, partTile } from './hints.js';
import { hintIcon } from './hint-art.js';

const pad = (n) => String(n).padStart(2, '0');

function clock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

// Copies text: the clipboard API where the page allows it (https), else
// the old select-and-copy, which also works on a plain-http test server.
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) { /* not allowed here: try the old way */ }
  const area = el('textarea', { class: 'visually-hidden', readonly: true, 'aria-hidden': 'true' });
  area.value = text;
  document.body.append(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  area.remove();
  return ok;
}

// Phones get the share sheet; computers copy.
async function shareOut(text) {
  const phone = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (phone && navigator.share) {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
    }
  }
  return (await copy(text)) ? 'copied' : 'failed';
}

// How many sparks fly from a bonus hint's gift, evenly round it.
const SPARKS = 8;

// A bonus hint, won by a quick solve (2026-11-13, the user asked for it to
// be a celebration so players notice it). fresh: just won, so the gift
// wiggles and bursts into the hint once the card has glided into sight
// (--gift-wait, set by js/play/screen.js glideToResult()). Screen readers
// hear it from the toast; here it reads as a heading and its text.
function giftPanel(power, quick, fresh) {
  const name = t(`power.${power.id}.name`);
  return el('section', { class: `result-gift${fresh ? ' is-new' : ''}`, 'aria-labelledby': `result-gift-${power.id}` },
    el('div', { class: 'gift-burst', 'aria-hidden': 'true' },
      el('span', { class: 'gift-glow' }),
      fresh ? el('span', { class: 'gift-box' }, ECONOMY.rewardIcons.drop) : null,
      el('span', { class: 'gift-hint' }, hintIcon(power, { size: 'lg' })),
      fresh ? Array.from({ length: SPARKS }, (_, i) => el('span', { class: 'gift-spark', style: { '--turn': `${i / SPARKS}turn` } })) : null),
    el('div', { class: 'gift-text' },
      el('p', { class: 'gift-title', id: `result-gift-${power.id}` }, t('result.gift.title')),
      el('p', { class: 'gift-name' }, name),
      el('p', { class: 'gift-why' }, t('result.gift.why', { n: quick }))));
}

// A game not solved: the answer atop the card, its parts as the row the
// board never got, in green (2026-11-10, the user asked). Each kanji's
// parts keep together, as on the board. reveal: just finished, so the
// row plays the tile reveal in use (tiles, settings.tiles) once the card
// is in. Screen readers have the answer from the card itself.
// Idioms (whole kanji): the answer's kanji, a tile each, as the board's
// cells are.
function solutionRow(answer, data, glyph, tiles, reveal, whole = false) {
  let i = 0;
  const tile = (child) => el('span', { class: 'tile is-cell is-hit', lang: 'ja', style: { '--i': i++ } }, child, tileMark('hit'));
  return el('div', { class: `result-solution${reveal ? ' is-new' : ''}${whole ? ' is-kanji' : ''}`, 'data-tiles': tiles, 'aria-hidden': 'true' },
    whole ? el('span', { class: 'result-solution-kanji' }, [...answer].map((ch) => tile(ch)))
      : [...answer].map((ch) => el('span', { class: 'result-solution-kanji' },
        data.kanji[ch].parts.map((p) => tile(glyph(p.form || p.el))))));
}

// The Daruma beside the result's title: just finished, it hops on a win
// or droops at a loss (styles.css .result-daruma); a tap opens the album.
function darumaLink(svg, won, fresh) {
  const link = el('a', { class: `result-daruma is-${won ? 'won' : 'lost'}${fresh ? ' is-new' : ''}`, href: '#album', 'aria-label': t('album.open') });
  link.innerHTML = svg;
  return link;
}

export function renderResult({ engine, data, mode, game, points, streak, modeStreak = 0, glyph, rewards = [], gifts = [], quick = 0, balance = null, fresh = false, tiles = null, reveal = false, daruma = null, onPractice, onHome }) {
  const { state } = game;
  const won = state.status === 'won';
  const info = engine.answerInfo(state.answer);
  const local = (info.local || {})[lang()] || null;
  const url = `${location.origin}${location.pathname}`;
  // The squares keep the kanji apart only where the board did (levels.js showSplit).
  const level = LEVEL[state.level];
  const text = shareText({ state, mode, t, share: RULES.share, url, split: !level || level.guess !== 'parts' || level.showSplit, colourBlind: window.TOKENS.look().colourBlind });

  const status = el('p', { class: 'status-line', role: 'status' });
  const preview = el('pre', { class: 'share-preview' }, text);
  const countdown = el('span', { class: 'countdown-time' });

  const shareButton = el('button', {
    class: 'btn btn-primary', type: 'button',
    onclick: async () => {
      const how = await shareOut(text);
      status.className = `status-line${how === 'failed' ? ' is-error' : ' is-ok'}`;
      status.textContent = how === 'copied' ? t('result.copied') : how === 'failed' ? t('result.copyManually') : '';
      if (how === 'failed') window.getSelection().selectAllChildren(preview);
    }
  }, t('result.share'));

  // Each kanji's parts (an idiom's 々 has none, so it's left out).
  const answerParts = [...state.answer].filter((ch) => (kanjiInfo(data, ch, RULES) || { parts: [] }).parts.length)
    .map((ch) => el('div', { class: 'answer-kanji-parts' },
      [...state.answer].length > 1 ? el('span', { class: 'kanji', lang: 'ja' }, ch) : null,
      el('span', { class: 'part-chips' }, data.kanji[ch].parts.map((p) => partTile(p, glyph)))));
  // Idioms show the meaning in both languages (the user agreed,
  // 2026-12-19), the interface's first; elsewhere the interface's, with
  // the dictionary's English under it.
  const whole = !!(level && level.kanjiKeys);
  const english = info.meanings.length ? { text: info.meanings.join(t('game.meaningSep')), lang: 'en' } : null;
  const ja = (info.local || {}).ja ? { text: info.local.ja, lang: 'ja' } : null;
  const ordered = whole
    ? (lang() === 'ja' ? [ja, english] : [english, ja])
    : [local ? { text: local, lang: lang() } : null, english];
  const meanings = ordered.filter(Boolean).map((m, i) => el('p', { class: `answer-meanings${i ? ' is-second' : ''}`, lang: m.lang }, m.text));

  const earned = game.exact ? el('div', { class: 'result-earned' },
    el('p', { class: 'result-label' }, t('result.points')),
    el('p', { class: `result-big result-points${fresh ? ' is-new' : ''}` }, t('result.pointsEarned', { n: points.total })),
    el('p', { class: 'result-why' }, t(whole ? 'result.pointsWhyKanji' : 'result.pointsWhy', { parts: points.parts, solve: points.solve, mult: points.multiplier }))) : null;

  const card = el('section', { class: 'card result', 'aria-labelledby': 'result-title' },
    won ? null : solutionRow(state.answer, data, glyph, tiles, reveal, !!(level && level.kanjiKeys)),
    el('header', { class: 'result-head' },
      daruma ? darumaLink(daruma, won, fresh) : null,
      el('h2', { class: `result-title${won ? ' is-won' : ''}`, id: 'result-title' },
        won ? t('result.won', { n: state.guesses.length }) : state.gaveUp ? t('result.gaveUp') : t('result.lost')),
      el('span', { class: 'pill' }, t(`level.${state.level}.name`))),

    ...gifts.map((power) => giftPanel(power, quick, fresh)),

    el('div', { class: `answer${whole ? ' is-kanji' : ''}` },
      el('span', { class: 'answer-kanji kanji', lang: 'ja' }, state.answer),
      el('div', { class: 'answer-info' },
        // A one-kanji answer that isn't a word alone: the word it's known by.
        info.form ? el('p', { class: 'answer-form kanji', lang: 'ja' }, info.form) : null,
        // In the interface's language where the answer has a meaning in it
        // (data/meanings-ja.json), with the dictionary's English under it;
        // an idiom, both (meanings, above).
        ...meanings,
        el('p', { class: 'answer-readings' }, readingNodes(info.reading)))),
    el('div', { class: 'answer-parts' },
      el('span', { class: 'answer-label' }, t('result.parts')), answerParts),

    // The points, a box of their own (2026-11-10): paid and the streak on
    // top, the rewards, then what you have now.
    el('section', { class: 'result-box', 'aria-label': t('result.points') },
      el('div', { class: 'result-box-top' },
        earned,
        el('div', { class: 'result-streak' },
          el('p', { class: 'result-label' }, t('result.streak')),
          el('p', { class: 'result-big' }, t('result.streakDays', { n: streak })),
          // And this mode's own (step 10.2): wins in a row here alone.
          el('p', { class: 'result-why' }, t('result.streakMode', { mode: t(`mode.${mode.id}.short`), n: modeStreak })))),
      // Laid out like the points above: a label, then each reward.
      rewards.length ? el('div', { class: 'result-rewards-part' },
        el('p', { class: 'result-label', id: 'result-rewards-label' }, t('result.rewards')),
        el('ul', { class: 'result-rewards', 'aria-labelledby': 'result-rewards-label' },
          rewards.map((r) => el('li', { class: 'result-reward' },
            el('span', { class: 'result-reward-icon', 'aria-hidden': 'true' }, r.icon),
            el('span', { class: 'result-reward-text' },
              el('span', { class: 'result-reward-title' }, r.title),
              r.body ? el('span', { class: 'result-reward-body' }, r.body) : null))))) : null,
      balance !== null ? el('p', { class: 'result-balance' },
        el('span', { class: 'result-balance-amount' }, withCoin((icon) => t('result.balance', { icon, n: balance }))),
        el('a', { class: 'result-balance-link', href: '#points' }, t('result.spend'))) : null),

    RULES.share.show ? el('div', { class: 'share' },
      preview,
      el('div', { class: 'btn-row result-actions' }, shareButton),
      status) : null,

    mode.daily ? el('p', { class: 'countdown' }, t('result.nextDaily'), ' ', countdown) : null,

    // Done on the left, New game on the right, on top when they stack. With
    // a mouse each names its key (js/play/screen.js onResultKey()).
    el('div', { class: 'btn-row result-actions' },
      el('button', { class: 'btn btn-ghost', type: 'button', 'data-id': 'result-done', 'aria-keyshortcuts': 'Escape', onclick: onHome },
        t('result.done'), el('span', { class: 'key-hint', 'aria-hidden': 'true' }, t('game.key.esc'))),
      el('button', { class: 'btn btn-primary', type: 'button', 'data-id': 'result-again', 'aria-keyshortcuts': 'Enter', onclick: onPractice },
        state.daily ? t('result.practice') : t('result.again'),
        el('span', { class: 'key-hint', 'aria-hidden': 'true' }, t('game.key.enter'))))
  );

  // EDRDG asks for its credit where its words show: under the card.
  const node = el('div', { class: 'result-wrap' }, card,
    el('p', { class: 'result-source' }, t('result.source'), ' ',
      el('a', { href: '#about' }, t('result.credits'))));

  // The points just paid rise from the total, once the card is on screen.
  if (fresh && game.exact && points.total) {
    requestAnimationFrame(() => bump(node.querySelector('.result-balance-amount'), points.total));
  }

  const tick = () => {
    const ms = msToNextDaily();
    countdown.textContent = clock(ms);
    return ms;
  };
  tick();
  return { node, tick };
}
