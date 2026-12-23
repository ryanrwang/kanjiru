/*
 * A kanji's stroke order, for the album's word cards (step 10.3): KanjiVG's
 * strokes (data/strokes/<code point>.json, tools/build_strokes.py), loaded
 * only when a card opens, drawn one after another with each stroke's
 * number, on a practice square. A tap draws it again. Under reduced motion
 * the kanji is simply there, numbered.
 *
 *   const node = strokeOrder('漢', { label });   // an element, filled in once loaded
 */
import { el, motion } from '../dom.js';

const loaded = new Map();
export function loadStrokes(ch) {
  const hex = ch.codePointAt(0).toString(16).padStart(5, '0');
  if (!loaded.has(ch)) {
    loaded.set(ch, fetch(`data/strokes/${hex}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => { loaded.delete(ch); return null; }));
  }
  return loaded.get(ch);
}

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (name, attrs = {}) => {
  const node = document.createElementNS(NS, name);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
};

// Starts the drawing again from the first stroke.
function play(svg) {
  svg.classList.remove('is-playing');
  void svg.getBoundingClientRect();
  if (motion('reveal')) svg.classList.add('is-playing');
}

export function strokeOrder(ch, { label = '' } = {}) {
  // KanjiVG draws on a 109 × 109 square.
  const svg = svgEl('svg', { viewBox: '0 0 109 109', class: 'strokes', 'aria-hidden': 'true' });
  svg.append(svgEl('path', { class: 'strokes-guide', d: 'M54.5 4V105M4 54.5H105' }));
  // Under reduced motion there's nothing to draw again: a picture, no button
  // (the kanji and its strokes are said beside it).
  const box = motion('reveal')
    ? el('button', { class: 'stroke-box', type: 'button', 'aria-label': label, onclick: () => play(svg) }, svg)
    : el('div', { class: 'stroke-box' }, svg);
  box.dataset.loading = 'true';
  loadStrokes(ch).then((data) => {
    delete box.dataset.loading;
    if (!data || !Array.isArray(data.s)) {
      // No strokes: the kanji itself, still.
      box.replaceChildren(el('span', { class: 'stroke-plain kanji', lang: 'ja', 'aria-hidden': 'true' }, ch));
      box.disabled = true;
      return;
    }
    data.s.forEach((d, i) => {
      svg.append(svgEl('path', { class: 'stroke', d, pathLength: '1', style: `--i:${i}` }));
    });
    data.n.forEach((at, i) => {
      if (!at) return;
      const n = svgEl('text', { class: 'stroke-n', x: at[0], y: at[1], style: `--i:${i}` });
      n.textContent = String(i + 1);
      svg.append(n);
    });
    svg.style.setProperty('--strokes', data.s.length);
    play(svg);
  });
  return box;
}
