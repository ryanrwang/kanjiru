/*
 * The Daruma, the album's mascot (steps 10.3a and 10.3): drawn from the
 * image tool's layers in art/daruma/ (tools/ship_art.py copies them from
 * review/mascot-art), placed as the user placed them with the Tune editor
 * on review/mascot.html (daruma.json tune), the kanji written on its belly
 * as text in gold.
 *
 * Layers, back to front by z: a shadow, the body (one per pose, with a
 * blank face patch), the kanji, the face, an outfit, a hat, a held item.
 * A stick-like held item goes under a copy of the hand, which closes over
 * it; a thing held up (ema, onigiri) over the hand.
 *
 *   await loadDaruma();                      // once; later calls share it
 *   darumaSvg('山', { pose, face, hat, outfit, held }, { season, label })
 *
 * A look's hat 'season' wears the season's own hat (album.js seasons), and
 * 'none' (any slot) wears nothing there. Before the layers load, or if
 * they can't, a plain drawn daruma stands in.
 */
import { ALBUM, ALBUM_LOOKS, DEFAULT_ALBUM_LOOK } from '../config/album.js';

const BASE = 'art/daruma/';
const f = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Where each layer sits when the Tune editor didn't move it.
const Z = { face: 40, kanji: 20, hat: 50 };
const DEF = {
  face: { x: 0, y: 0, s: 1, r: 0, z: Z.face },
  kanji: { x: 0, y: 74, s: 38, r: 0, z: Z.kanji },
  'outfit.crest.brows': { x: 0, y: -39, s: 0.62, r: 0, z: 30 },
  'outfit.crest.beard': { x: 0, y: 72, s: 0.74, r: 0, z: 30 },
  'outfit.scarf': { x: 1, y: 82, s: 0.92, r: 0, z: 30 },
  'outfit.obi': { x: 0, y: 114, s: 0.8, r: 0, z: 30 },
  'outfit.cape': { x: 0, y: 66, s: 1.12, r: 0, z: 5 }
};
// How far each hat sinks onto the head.
const SINK = { kagami: 8, kasa: 26, kabuto: 24, knit: 32, sprout: 6 };
// A held item's grip (a share of its picture), its tilt, and whether it's
// held up over the hand.
const GRIP = { mallet: [0.15, -0.3, -10], ema: [0, -0.12, -6, true], dango: [-0.2, -0.05, -4], uchiwa: [-0.12, -0.05, -12], brush: [-0.3, -0.1, -14], onigiri: [0, -0.1, -6, true] };
// The drawing's box, round the body's anchor: roomy on the scroll's head
// (it sways), tight where it's small (tight: the cards and the result).
const VIEW = '-170 -190 340 340';
const TIGHT = '-150 -165 300 315';

// The album's looks a save wears (the Daruma's and the scroll's), each a
// look the catalogue has, else its default.
export function albumLook(save) {
  const out = {};
  Object.entries(DEFAULT_ALBUM_LOOK).forEach(([slot, id]) => {
    const want = save.settings[slot];
    out[slot] = (ALBUM_LOOKS[slot] || []).some((x) => x.id === want) ? want : id;
  });
  return out;
}

let art = null;       // { parts, tune }
let loading = null;

export function loadDaruma() {
  if (!loading) {
    loading = fetch(`${BASE}daruma.json`)
      .then((r) => { if (!r.ok) throw new Error(`daruma.json ${r.status}`); return r.json(); })
      .then((json) => { art = json; return art; })
      .catch(() => { loading = null; return null; });
  }
  return loading;
}

export const darumaReady = () => !!art;

function tune(key) {
  const tuned = (art && art.tune) || {};
  let d = DEF[key];
  const m = /^item\.([a-z]+)\.([a-z]+)$/.exec(key);
  if (!d && m && GRIP[m[1]] && art.parts[`item-${m[1]}`]) {
    const g = GRIP[m[1]];
    const P = art.parts[`item-${m[1]}`];
    const k = 0.55;
    d = { x: f(-g[0] * P.w * k), y: f(-g[1] * P.h * k), s: k, r: g[2] + (m[2] === 'rest' ? -24 : 0), z: 60, over: !g[3] };
  }
  if (!d) d = key.startsWith('hat.') ? { x: 0, y: -70 + (SINK[key.slice(4)] || 0), s: 1, r: 0, z: Z.hat } : { x: 0, y: 0, s: 1, r: 0, z: 30 };
  return { ...d, ...(tuned[key] || {}) };
}

function img(name, x, y, s) {
  const p = art.parts[name];
  return `<image href="${BASE}${name}.webp${art.v ? `?v=${art.v}` : ''}" x="${f(x - p.ax * s)}" y="${f(y - p.ay * s)}" width="${f(p.w * s)}" height="${f(p.h * s)}"/>`;
}
const placed = (t, inner) => `<g transform="translate(${f(t.x)} ${f(t.y)}) rotate(${f(t.r)})">${inner}</g>`;
const kanjiText = (k, size) => `<text class="daruma-kanji" x="0" y="0" font-size="${f(size)}" text-anchor="middle" dominant-baseline="central" lang="ja">${esc(k)}</text>`;

// The pieces an outfit is drawn in (album.js pieces), or just itself.
const piecesOf = (outfit) => ((ALBUM_LOOKS.outfit || []).find((x) => x.id === outfit) || {}).pieces || [null];

// The Daruma as an SVG string. look: the slots' ids; season: an album.js
// season (for the By season hat); label: what screen readers hear (none:
// hidden from them).
export function darumaSvg(kanji, look = {}, { season = ALBUM.seasons[0], label = null, tight = false } = {}) {
  const role = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
  const box = tight ? TIGHT : VIEW;
  if (!art) {
    // A plain drawn one, until (or if not) the layers load.
    return `<svg class="daruma" viewBox="${box}" ${role}><g class="daruma-bob">`
      + '<ellipse class="daruma-shadow" cx="0" cy="135" rx="72" ry="8"/>'
      + '<ellipse class="daruma-body" cx="0" cy="20" rx="110" ry="118"/>'
      + '<ellipse class="daruma-face" cx="0" cy="-20" rx="62" ry="48"/>'
      + '<circle class="daruma-eye" cx="-22" cy="-24" r="10"/><circle class="daruma-eye" cx="22" cy="-24" r="10"/>'
      + `<g transform="translate(0 74)">${kanjiText(kanji, 38)}</g></g></svg>`;
  }
  const P = art.parts;
  const pose = P[`body-${look.pose}`] ? look.pose : 'wave';
  const face = P[`face-${look.face}`] ? look.face : 'happy';
  const hat = look.hat === 'season' ? season.hat : look.hat;
  const B = P[`body-${pose}`];
  const layers = [];
  const add = (z, svg) => layers.push({ z, i: layers.length, svg });
  add(0, '<ellipse class="daruma-shadow" cx="0" cy="135" rx="72" ry="8"/>');
  add(10, img(`body-${pose}`, 0, 0, 1));
  const kt = tune('kanji');
  add(kt.z, placed(kt, kanjiText(kanji, kt.s)));
  const ft = tune('face');
  add(ft.z, placed(ft, img(`face-${face}`, 0, 0, ft.s * B.pw / P[`face-${face}`].pw)));
  if (hat && hat !== 'none' && P[`hat-${hat}`]) {
    const ht = tune(`hat.${hat}`);
    add(ht.z, placed(ht, img(`hat-${hat}`, 0, 0, ht.s)));
  }
  if (look.outfit && look.outfit !== 'none') {
    piecesOf(look.outfit).forEach((pc) => {
      const name = `outfit-${pc || look.outfit}`;
      const ot = tune(`outfit.${look.outfit}${pc ? `.${pc}` : ''}`);
      if (P[name]) add(ot.z, placed(ot, img(name, 0, 0, ot.s)));
    });
  }
  if (look.held && look.held !== 'none' && P[`item-${look.held}`]) {
    // The item turns about the hand; a handle goes under a copy of the hand.
    const it = tune(`item.${look.held}.${pose}`);
    const [hx, hy] = B.hand;
    add(it.z, `<g transform="translate(${hx} ${hy}) rotate(${f(it.r)})">${img(`item-${look.held}`, it.x, it.y, it.s)}</g>`);
    if (it.over) add(it.z + 0.5, img(`hand-${pose}`, hx, hy, 1));
  }
  layers.sort((a, b) => a.z - b.z || a.i - b.i);
  return `<svg class="daruma" viewBox="${box}" ${role}><g class="daruma-bob">${layers.map((l) => l.svg).join('')}</g></svg>`;
}
