/*
 * Drawing the album's scroll (step 10.3): each item of js/album/scroll.js as
 * HTML, ported from the prototype (review/album.html), with the image
 * tool's scenery (art/scenery/<set>/, tools/ship_art.py).
 *
 * A piece of scenery is a picture with an anchor (set.json parts: w, h,
 * ax, ay, place), drawn at a scale to fit a segment's scenery box. The
 * river is drawn by the page, an SVG path through every item, painted with
 * the set's water (a seamless tile, a mask in the river's colour), so it
 * always joins up. Colours are the scroll's tokens (tokens.js color.scroll),
 * set on the page as --sc-* (styles.css "Album").
 *
 *   await loadScenery(id)            // set.json, once a set
 *   drawItem(it, ctx)                // ctx: { set, W, look, labels }
 *   waterDefs(set)                   // the water's <mask> and <pattern>
 */
import { ALBUM, MODE } from '../registry.js';
import { t } from '../i18n.js';
import { pieceFor, hash, rng, wordSize } from './scroll.js';
import { darumaSvg } from './daruma.js';

const BASE = 'art/scenery/';
const f = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// How much of the scenery box a piece fills, by where it goes.
const FIT = { ground: 1, sky: 0.8, water: 0.8 };
// The river's widths (js/config/album.js), and its texture, in page px.
const RIVER = ALBUM.sizes.river;
const WATER_TILE = 128;
// The scenery box, before its scale: 120 × 100.
const BOX = { w: 120, h: 100 };

const sets = new Map();
export function loadScenery(id) {
  if (!sets.has(id)) {
    sets.set(id, fetch(`${BASE}${id}/set.json`)
      .then((r) => { if (!r.ok) throw new Error(`set.json ${r.status}`); return r.json(); })
      .then((json) => ({ id, v: json.v, parts: json.parts || {} }))
      .catch(() => { sets.delete(id); return { id, v: '', parts: {} }; }));
  }
  return sets.get(id);
}

const part = (set, name) => (set && set.parts[name]) || null;
export const url = (set, name, file) => `${BASE}${set.id}/${name}.${file}.${set.parts[name].ext || 'webp'}?v=${set.v}`;
export const brocadeUrl = (id, set) => `${BASE}brocade-${id}.webp${set && set.v ? `?v=${set.v}` : ''}`;
export const rollerUrl = (set) => (part(set, 'roller') ? url(set, 'roller', 'obj') : null);

// A piece at (X, Y) on the page, its anchor there, k page px to its px.
function pic(set, name, X, Y, k, flip, cls = '') {
  const p = part(set, name);
  const w = p.w * k;
  const h = p.h * k;
  const ax = p.ax * k;
  const ay = p.ay * k;
  let inner = '';
  if (p.files.includes('ink')) { const u = url(set, name, 'ink'); inner += `<i class="pic-ink" style="-webkit-mask-image:url(${u});mask-image:url(${u})"></i>`; }
  if (p.files.includes('col')) inner += `<img class="pic-l" src="${url(set, name, 'col')}" alt="" decoding="async"><img class="pic-d" src="${url(set, name, 'dark')}" alt="" decoding="async">`;
  if (p.files.includes('obj')) inner += `<img src="${url(set, name, 'obj')}" alt="" decoding="async">`;
  return `<span class="pic${cls ? ` ${cls}` : ''}" style="left:${f(X - ax)}px;top:${f(Y - ay)}px;width:${f(w)}px;height:${f(h)}px${flip ? `;transform:scaleX(-1);transform-origin:${f(ax)}px ${f(ay)}px` : ''}">${inner}</span>`;
}

// ── The river ────────────────────────────────────────────────────────

// One item's piece of river: from x0 at its top, round xm at its middle,
// to x1 at its foot (shares of the width), 2 px past each end so
// neighbours overlap instead of leaving a hairline.
function riverPath(x0, xm, x1, h, W) {
  const a = x0 * W;
  const m = xm * W;
  const b = x1 * W;
  return `M${f(a)} -2 L${f(a)} 0 C${f(a)} ${f(h / 4)} ${f(m)} ${f(h / 4)} ${f(m)} ${f(h / 2)}`
    + ` C${f(m)} ${f(3 * h / 4)} ${f(b)} ${f(3 * h / 4)} ${f(b)} ${h} L${f(b)} ${h + 2}`;
}
function river(d, it, set) {
  return `<path class="river-wide" d="${d}" stroke-width="${RIVER.wide}"/><path class="river-core" d="${d}" stroke-width="${RIVER.core}"/>`
    + (part(set, 'water') ? riverTex(d, it) : '');
}
// The water over it: one texture down the whole scroll, each piece's
// pattern moved up by its place, so it runs on without a seam.
function riverTex(d, it) {
  const id = `wp-${it.k}`;
  return `<defs><pattern id="${id}" href="#water-p" patternTransform="translate(0 ${f(-(it.top % WATER_TILE))})"/></defs>`
    + `<path class="river-tex" d="${d}" stroke="url(#${id})" stroke-width="${RIVER.water}"/>`;
}
// The water's pattern, once a page: the tile is a mask painted in the
// river's colour.
export function waterDefs(set) {
  if (!part(set, 'water')) return '';
  const T = WATER_TILE;
  return `<mask id="water-m" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="${T}" height="${T}">`
    + `<image href="${url(set, 'water', 'tile')}" width="${T}" height="${T}" preserveAspectRatio="none"/></mask>`
    + `<pattern id="water-p" patternUnits="userSpaceOnUse" width="${T}" height="${T}">`
    + `<rect width="${T}" height="${T}" class="water-fill" mask="url(#water-m)"/></pattern>`;
}

// ── A segment ────────────────────────────────────────────────────────

// The paper washed with a season's colour (or plain, with none).
const wash = (season) => (season
  ? `color-mix(in srgb, var(--sc-${season.id}) var(--sc-wash), var(--sc-paper-base))`
  : 'var(--sc-paper-base)');

// A piece in the scenery box (scaled by s, centred on cx, cy).
function scenePic(set, name, cx, cy, s, flip) {
  const p = part(set, name);
  const k = Math.min(BOX.w * s / p.w, BOX.h * s / p.h) * (FIT[p.place] || 1);
  return pic(set, name, cx, p.place === 'sky' ? cy - 4 * s : cy + 46 * s, k, flip);
}
// Now and then a wisp of mist behind the scenery.
function mistPic(set, it, W) {
  const key = it.g.key || it.g.answer;
  const have = ALBUM.mists.filter((n) => part(set, n));
  if (!have.length || hash(`${key}m`) > ALBUM.mistShare) return '';
  const name = have[Math.floor(hash(`${key}n`) * have.length)];
  const p = part(set, name);
  return pic(set, name, W * (0.3 + hash(`${key}x`) * 0.4), it.h * (0.25 + hash(`${key}y`) * 0.5),
    W * (0.5 + hash(`${key}w`) * 0.3) / p.w, hash(`${key}f`) < 0.5, 'is-back');
}
// Now and then something by the river (rocks, grass, stones, ripples on
// it), on the bank away from the word.
function bankPic(set, it, bow, W, wordX) {
  const key = it.g.key || it.g.answer;
  const have = ALBUM.banks.filter((n) => part(set, n));
  if (!have.length || hash(`${key}b`) > ALBUM.bankShare) return '';
  const name = have[Math.floor(hash(`${key}c`) * have.length)];
  const p = part(set, name);
  // The river's middle three fifths of the way down its lower curve.
  let x = (0.352 * bow + 0.648 * it.bx) * W;
  const y = 0.788 * it.h;
  const away = x / W < wordX ? -1 : 1;
  if (name !== 'ripples') x += away * 24;
  return pic(set, name, x, y + 8, Math.min(64 / p.w, 40 / p.h), away < 0);
}

// What a segment says to a screen reader: the word, its mode, how it went
// and when.
function segLabel(g, dayText) {
  const mode = MODE[g.modeId] ? t(`mode.${g.modeId}.short`) : '';
  const how = g.won ? t('history.won', { n: Array.isArray(g.guesses) ? g.guesses.length : 0 }) : g.gaveUp ? t('history.gaveUp') : t('history.lost');
  return [g.answer, mode, how, dayText(g.date)].filter(Boolean).join(t('reward.sep'));
}

function drawSeg(it, ctx) {
  const { set, W } = ctx;
  const { h, g } = it;
  const piece = pieceFor(it, (name) => !!part(set, name));
  // The word in the middle, a little to one side; the scenery on the other.
  const right = it.side === 'R';
  const wordX = right ? 0.56 : 0.44;
  let artX = right ? 0.3 : 0.7;
  const bow = right ? 0.62 : 0.38;
  let s = Math.min(1.35, W / 290) * 1.25;
  let artY = h / 2;
  // A boat floats on the river.
  if (piece && piece.name === 'boat') { artX = bow; s *= 0.8; artY = h / 2 - 50 * s + 8; }
  const flip = hash(`${g.answer}f`) < 0.3;
  const rd = riverPath(it.tx, bow, it.bx, h, W);
  const pics = mistPic(set, it, W) + (piece ? scenePic(set, piece.name, artX * W, artY, s, flip) : '') + bankPic(set, it, bow, W, wordX);
  let rain = '';
  if (!g.won) {
    const r = rng(Math.floor(hash(g.key) * 1e9));
    let d = '';
    for (let i = 0; i < 26; i++) d += `M${f(r() * W)} ${f(r() * h)} l-5 14 `;
    rain = `<svg class="layer" viewBox="0 0 ${W} ${h}" aria-hidden="true"><path class="rain" d="${d}"/></svg>`;
  }
  const len = [...g.answer].length;
  const badge = MODE[g.modeId] ? MODE[g.modeId].numeral : '';
  return `<div class="item${g.won ? '' : ' is-loss'}" role="listitem" style="top:${it.top}px;height:${h}px;--sc-paper:${wash(it.season)};background:var(--sc-paper)">`
    + `<button class="seg" type="button" data-k="${it.k}" style="height:${h}px" aria-label="${esc(segLabel(g, ctx.dayText))}">`
    + `<span class="tint" style="background:radial-gradient(ellipse 42% 40% at 50% 50%, color-mix(in srgb, var(--sc-${it.season.id}) 28%, transparent), transparent)"></span>`
    + `<svg class="layer" viewBox="0 0 ${W} ${h}" aria-hidden="true">${river(rd, it, set)}</svg>${pics}${rain}`
    + `<span class="word" style="left:${f(wordX * 100)}%"><span class="v" lang="ja" style="font-size:${wordSize(len)}px">${esc(g.answer)}</span>`
    + `<span class="seal" lang="ja">${esc(badge)}</span></span>`
    + '</button></div>';
}

// ── A chapter's mark ─────────────────────────────────────────────────

// A brush stroke across the paper, its ink a mask in any colour, as tall
// as it's drawn at the paper's width (within least and most).
function maskBar(set, name, y, W, least, most, colour, op, flip) {
  const p = part(set, name);
  if (!p) return '';
  const u = url(set, name, 'ink');
  const th = Math.max(least, Math.min(most, p.h * W * 0.92 / p.w));
  return `<i class="mark-stroke" style="top:${f(y - th / 2)}px;height:${f(th)}px;background:${colour};opacity:${op}${flip}`
    + `;-webkit-mask-image:url(${u});mask-image:url(${u})"></i>`;
}
// The season's emblem, its kanji written over its plain middle: in the
// season's deep colour where that middle is light, else white.
function emblem(set, season) {
  const S = 96;
  const p = part(set, `emblem-${season.id}`);
  if (!p) return `<span class="mark-emblem is-plain"><span lang="ja">${season.kanji}</span></span>`;
  const w = p.w >= p.h ? S : S * p.w / p.h;
  const h = p.w >= p.h ? S * p.h / p.w : S;
  const tx = p.text || { x: 0.5, y: 0.5, size: 0.3, light: true };
  const colour = tx.light ? `var(--color-scroll-emblem-${season.id})` : 'var(--color-scroll-emblem-light)';
  return `<span class="mark-emblem" style="width:${f(w)}px;height:${f(h)}px;margin:${f(-60 + (S - h) / 2)}px 0 0 ${f(-w / 2)}px">`
    + `<img src="${url(set, `emblem-${season.id}`, 'obj')}" alt="" decoding="async">`
    + `<span class="em-text" lang="ja" style="left:${f(tx.x * 100)}%;top:${f(tx.y * 100)}%;font-size:${f(tx.size * Math.min(w, h))}px;color:${colour}">${season.kanji}</span></span>`;
}

function drawMark(it, ctx) {
  const { set, W } = ctx;
  const { h, season } = it;
  const y = h / 2 + 4;
  // The season above (newer) washes into the one below.
  const bg = `linear-gradient(to bottom, ${wash(season)}, ${wash(it.below)})`;
  const textPaper = `color-mix(in srgb, ${wash(season)} 25%, ${wash(it.below)})`;
  const flip = it.chapter % 2 ? ';transform:scaleX(-1)' : '';
  const text = t('album.chapterBegins', { n: it.chapter, season: t(`album.season.${season.id}`) });
  return `<div class="item" role="listitem" style="top:${it.top}px;height:${h}px;background:${bg};--sc-paper:${textPaper}">`
    + `<svg class="layer" viewBox="0 0 ${W} ${h}" aria-hidden="true">${river(riverPath(it.tx, (it.tx + it.bx) / 2, it.bx, h, W), it, set)}</svg>`
    + maskBar(set, 'stroke', y, W, 12, 36, `var(--sc-${season.id})`, 0.9, flip)
    + maskBar(set, 'stroke-thin', y + 4, W, 4, 12, 'var(--sc-ink)', 0.38, flip)
    + emblem(set, season)
    + `<span class="mark-text">${esc(text)}</span></div>`;
}

// ── The head: the Daruma on top ──────────────────────────────────────

function drawHead(it, ctx, next) {
  const { set, W, look } = ctx;
  const { h } = it;
  const feet = 214;
  const pool = part(set, 'pool');
  const hills = part(set, 'hills');
  // The pool sits under the caption, and the river flows out of its middle.
  const poolK = pool ? 112 / pool.w : 0;
  const poolTop = 288;
  const poolH = pool ? pool.h * poolK : 0;
  const y0 = pool ? poolTop + poolH / 2 : feet + 80;
  const rd = `M${f(W / 2)} ${f(y0)} C${f(W / 2)} ${f(y0 + 16)} ${f(it.bx * W)} ${h - 20} ${f(it.bx * W)} ${h}`;
  const water = (pool ? '' : `<ellipse class="river-wide" cx="${f(W / 2)}" cy="${feet + 76}" rx="22" ry="6" stroke-width="10"/>`)
    + `<path class="river-wide" d="${rd}" stroke-width="${RIVER.wide}"/><path class="river-core" d="${rd}" stroke-width="${RIVER.core}"/>`
    + (part(set, 'water') ? riverTex(rd, it) : '');
  const hill = `<ellipse class="hill" cx="${f(W / 2)}" cy="${feet}" rx="${f(W * 0.36)}" ry="22"/>`;
  const pics = (hills ? pic(set, 'hills', W / 2, feet - 40, W / hills.w, false, 'is-back') : '')
    + (pool ? pic(set, 'pool', W / 2, poolTop + poolH, poolK, false) : '');
  const season = it.season;
  const sep = esc(t('reward.sep'));
  // The season's kanji, and its name where that isn't the kanji itself.
  const name = t(`album.season.${season.id}`);
  const seasonText = `<span lang="ja">${season.kanji}</span>${name === season.kanji ? '' : ` ${esc(name)}`}`;
  const cap = it.wins
    ? `<p class="c1">${esc(t('album.chapter', { n: it.chapter }))}${sep}${seasonText}${sep}${esc(t('album.ofChapter', { n: it.inChapter, of: ALBUM.chapter }))}</p>`
      + `<p class="c2">${esc(t('album.wins', { n: it.wins }))}${it.newest ? `${sep}${esc(t('album.newest'))} <span lang="ja">${esc(it.newest.answer)}</span>` : ''}</p>`
    : `<p class="c1">${esc(t('album.noWins'))}</p>`;
  const label = t('album.daruma', { kanji: it.kanji });
  return `<div class="item is-head" role="listitem" style="top:0;height:${h}px;background:linear-gradient(to bottom, var(--sc-paper-base) 55%, ${wash(next && next.season)})">`
    + `<svg class="layer" viewBox="0 0 ${W} ${h}" aria-hidden="true">${hill}${water}</svg>${pics}`
    + `<div class="head-daruma">${darumaSvg(it.kanji, look, { season, label })}</div>`
    + `<div class="head-cap">${cap}</div>`
    + (it.total ? '' : `<p class="album-empty" style="top:${h + 24}px">${esc(t('album.empty'))}</p>`)
    + '</div>';
}

export function drawItem(it, ctx, items) {
  if (it.type === 'seg') return drawSeg(it, ctx);
  if (it.type === 'mark') return drawMark(it, ctx);
  return drawHead(it, ctx, items[1]);
}
