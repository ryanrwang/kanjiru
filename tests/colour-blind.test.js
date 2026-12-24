/*
 * Colour-blind mode (step 9.3): orange and blue tiles in place of green and
 * yellow, with a mark of their own. The two must stay apart, and readable,
 * for every kind of colour blindness; win over every skin; be on the page
 * before it's drawn; and be named by the text while the mode is on.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { tIn, setTileWords } from '../js/i18n.js';
import en from '../js/i18n/en.js';
import ja from '../js/i18n/ja.js';
import { shareText } from '../js/play/share.js';
import { RULES } from '../js/config/rules.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

// tokens.js run on a stub page, with a save.
function page(save) {
  const attributes = {};
  const made = [];
  const node = () => ({ setAttribute() {}, getAttribute: () => null, appendChild() {}, style: { setProperty() {} } });
  const root = {
    ...node(),
    setAttribute: (name, value) => { attributes[name] = value; },
    removeAttribute: (name) => { delete attributes[name]; }
  };
  const add = (n) => made.push(n);
  const document = {
    documentElement: root, head: { appendChild: add, insertBefore: add, append: add },
    createElement: node, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener() {}
  };
  const window = { matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, document };
  const localStorage = { getItem: () => (save ? JSON.stringify(save) : null) };
  vm.runInNewContext(read('tokens.js'), { window, document, localStorage, matchMedia: window.matchMedia, console });
  return { TOKENS: window.TOKENS, attributes, css: made.map((n) => n.textContent || n.innerHTML || '').join('\n') };
}

const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const contrast = (a, b) => {
  const [hi, lo] = [luminance(linear(a)), luminance(linear(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// CIE Lab (D65), from linear RGB.
function lab([r, g, b]) {
  const xyz = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883
  ].map((v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116));
  return [116 * xyz[1] - 16, 500 * (xyz[0] - xyz[1]), 200 * (xyz[1] - xyz[2])];
}
// How each sees colours, at full strength (Machado, Oliveira, Fernandes 2009).
const SIGHT = {
  full: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]]
};
const seen = (hex, m) => m.map((row) => Math.min(1, Math.max(0, row.reduce((sum, k, i) => sum + k * linear(hex)[i], 0))));
const apart = (a, b, m) => Math.hypot(...lab(seen(a, m)).map((v, i) => v - lab(seen(b, m))[i]));

test('orange, blue and grey stay apart for every kind of colour blindness', () => {
  const { hit, near, miss, hitSmall, nearSmall } = page().TOKENS.resolve('default', 'light', true).color.feedback;
  Object.entries(SIGHT).forEach(([name, m]) => {
    [[hit, near, 60], [hitSmall, nearSmall, 60], [hit, miss, 20], [near, miss, 20]].forEach(([a, b, least]) => {
      const d = apart(a, b, m);
      assert.ok(d >= least, `${name}: ${a} and ${b} are ${d.toFixed(1)} apart, ${least} wanted`);
    });
  });
});

test('white text reads on them: 3:1 large, 4.5:1 small', () => {
  const { hit, near, hitSmall, nearSmall } = page().TOKENS.resolve('default', 'light', true).color.feedback;
  [hit, near].forEach((c) => assert.ok(contrast(c, '#FFFFFF') >= 3, c));
  [hitSmall, nearSmall].forEach((c) => assert.ok(contrast(c, '#FFFFFF') >= 4.5, c));
});

test('the same in every skin, light and dark, and off by default', () => {
  const { TOKENS } = page();
  Object.keys(TOKENS.themes).forEach((id) => TOKENS.schemesOf(id).forEach((scheme) => {
    const plain = TOKENS.resolve(id, scheme);
    const blind = TOKENS.resolve(id, scheme, true);
    assert.equal(blind.color.feedback.hit, TOKENS.primitives.color.feedback.blindHit, `${id} ${scheme}`);
    assert.equal(blind.color.feedback.near, TOKENS.primitives.color.feedback.blindNear, `${id} ${scheme}`);
    assert.notEqual(plain.color.feedback.hit, blind.color.feedback.hit);
    assert.equal(blind.color.bg.page, plain.color.bg.page, 'only the guess colours change');
  }));
  TOKENS.applyLook('ai', 'dark', true);
  assert.equal(TOKENS.active().color.feedback.hit, TOKENS.primitives.color.feedback.blindHit);
  TOKENS.applyLook('ai', 'dark', false);
  assert.notEqual(TOKENS.active().color.feedback.hit, TOKENS.primitives.color.feedback.blindHit);
});

test('its CSS comes last, as specific as a skin, so it wins', () => {
  const { css } = page();
  const at = css.indexOf(':root[data-colour-blind="on"] {');
  assert.ok(at > 0);
  assert.ok(at > css.lastIndexOf('[data-theme="'), 'after every skin');
  assert.match(css.slice(at), /--color-feedback-hit: #DB6A00/i);
});

test('the save turns it on before the page is drawn', () => {
  assert.equal(page({ settings: { colourBlind: true } }).attributes['data-colour-blind'], 'on');
  assert.equal(page({ settings: {} }).attributes['data-colour-blind'], undefined);
  assert.equal(page().attributes['data-colour-blind'], undefined);
});

// Every text, by its path; the colour words themselves left out.
function texts(node, path = '') {
  if (typeof node === 'string') return [[path, node]];
  if (!node || typeof node !== 'object') return [];
  return Object.entries(node).filter(([key]) => path || key !== 'tileWords')
    .flatMap(([key, value]) => texts(value, path ? `${path}.${key}` : key));
}

test('the text names the colours on the tiles, in both languages', () => {
  const using = [[en, 'en'], [ja, 'ja']].map(([strings, lang]) => [lang, texts(strings).filter(([, text]) => /\{(hits?|near(Of)?)\}/i.test(text))]);
  try {
    using.forEach(([lang, list]) => {
      assert.ok(list.length > 5, `${lang} has texts naming the colours`);
      const say = (blind) => { setTileWords(blind); return list.map(([key]) => String(tIn(lang, key))).join('\n'); };
      const [plain, blind] = [say(false), say(true)];
      [plain, blind].forEach((text) => assert.doesNotMatch(text, /\{(hits?|near(Of)?)\}/i, 'every word filled'));
      if (lang === 'en') {
        assert.match(plain, /green/i); assert.match(plain, /yellow/i); assert.doesNotMatch(plain, /orange|blue/i);
        assert.match(blind, /orange/i); assert.match(blind, /blue/i); assert.doesNotMatch(blind, /green|yellow/i);
      } else {
        assert.match(plain, /緑/); assert.match(plain, /黄/); assert.doesNotMatch(plain, /オレンジ|青/);
        assert.match(blind, /オレンジ/); assert.match(blind, /青/); assert.doesNotMatch(blind, /緑|黄/);
      }
    });
  } finally {
    setTileWords(false);
  }
});

test('no text names a tile colour outright, so none is wrong in the mode', () => {
  // The switch's own note says which colours it swaps; the looks and coins
  // have colours of their own.
  const fine = /^(settings\.colourBlind|skin|coin|albumLook|look)\./;
  const named = [...texts(en).filter(([, text]) => /\b(green|yellow)s?\b/i.test(text)), ...texts(ja).filter(([, text]) => /緑|黄色|黄の/.test(text))]
    .filter(([key]) => !fine.test(key));
  assert.deepEqual(named, []);
});

test('the share squares match the tiles', () => {
  const state = { guesses: [{ slots: [{ tiles: [{ mark: 'hit' }, { mark: 'near' }, { mark: 'miss' }] }] }], status: 'lost', powers: [], level: 'normal', puzzle: 1 };
  const line = (colourBlind) => shareText({ state, mode: { numeral: '一', guesses: 6 }, t: (key) => key, share: RULES.share, colourBlind }).split('\n')[1];
  assert.equal(line(false), '🟩🟨⬜');
  assert.equal(line(true), '🟧🟦⬜');
});
