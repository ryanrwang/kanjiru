/*
 * Type sizes (step 9.3, docs/DESIGN.md "Type"): text in rem, so it follows
 * the reader's own text size; glyphs in a box of a fixed size (tiles, keys,
 * frames) in px, so they never outgrow it; every size a token.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const css = read('styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => [selector.replace(/\s+/g, ' ').trim(), body]);

function tokens() {
  const node = () => ({ setAttribute() {}, getAttribute: () => null, removeAttribute() {}, appendChild() {} });
  const document = { documentElement: node(), head: { appendChild() {}, insertBefore() {}, append() {} }, createElement: node, querySelector: () => null, getElementById: () => null, addEventListener() {} };
  const window = { matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, document };
  vm.runInNewContext(read('tokens.js'), { window, document, localStorage: { getItem: () => null }, matchMedia: window.matchMedia, console });
  return window.TOKENS.resolve('default', 'light').font;
}

test('text sizes are rem, glyph sizes px, and a step they share is the same size', () => {
  const { size, glyph } = tokens();
  assert.equal(size.sm, '0.875rem');
  Object.entries(size).forEach(([step, value]) => {
    assert.match(value, /^[\d.]+rem$/, step);
    if (glyph[step]) assert.equal(`${parseFloat(value) * 16}px`, glyph[step], step);
  });
});

test('every font size is a token', () => {
  // A drawing's text is in the drawing's own units.
  const loose = rules.filter(([selector]) => selector !== '.strokes .stroke-n').flatMap(([selector, body]) => [...body.matchAll(/font-size:\s*([^;]+)/g)]
    .filter(([, value]) => !/^(var\(--(font-size|font-glyph|board|frame)-[\w-]+\)|inherit|0|[\d.]+em|calc\(.*var\(--.*\))$/.test(value.trim()))
    .map(([, value]) => `${selector}: ${value.trim()}`));
  assert.deepEqual(loose, []);
});

test('the glyphs on tiles, keys and frames are glyph sizes', () => {
  const sized = (selector) => /\.(tile|palette-tile|row-kanji|kanji-frame|key-letter|palette-variant)(\.[\w-]+|\[[^\]]*\])*$/.test(selector);
  const wrong = rules.filter(([selector, body]) => (selector.split(',').some((s) => sized(s.trim())) || /--(board|frame)-[\w-]+:/.test(body))
    && /font-size-/.test(body)).map(([selector]) => selector);
  assert.deepEqual(wrong, []);
});

test('12 px is for tags and labels: notes and descriptions are 14', () => {
  const small = rules.filter(([, body]) => /font-size: var\(--font-size-xs\)/.test(body)).map(([selector]) => selector);
  const notes = small.filter((selector) => /-(note|desc|line|why|source|info|status|countdown|body|detail)\b/.test(selector));
  assert.deepEqual(notes, []);
});
