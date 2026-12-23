/*
 * Every CSS variable used is defined somewhere (step 9.1): in tokens.js, in
 * styles.css, or set by the app's code. An undefined one fails silently in
 * a browser (the timer's seconds had no size of their own for a while).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const code = ['app.js', ...readdirSync(join(ROOT, 'js'), { recursive: true })
  .filter((f) => f.endsWith('.js')).map((f) => `js/${f.replace(/\\/g, '/')}`)];
const bare = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '');   // no comments

// The stylesheet tokens.js writes, by running it on a stub page.
function tokenCss() {
  const made = [];
  const node = () => ({ setAttribute() {}, getAttribute: () => null, removeAttribute() {}, appendChild() {}, style: { setProperty() {} }, dataset: {} });
  const document = {
    documentElement: node(), head: { appendChild: (n) => made.push(n), insertBefore: (n) => made.push(n), append: (n) => made.push(n) },
    createElement: node, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener() {}
  };
  const window = { matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, document };
  vm.runInNewContext(read('tokens.js'), { window, document, localStorage: { getItem: () => null }, matchMedia: window.matchMedia, console });
  return made.map((n) => n.textContent || n.innerHTML || '').join('\n');
}

test('every var(--x) is defined by tokens.js, styles.css or the code', () => {
  const css = bare(read('styles.css'));
  const defined = new Set();
  const declare = (text) => [...text.matchAll(/(--[\w-]+)\s*:/g)].forEach(([, name]) => defined.add(name));
  const tokens = tokenCss();
  assert.ok(tokens.includes('--color-text-primary'), 'tokens.js wrote its variables');
  declare(tokens);
  declare(css);
  const scripts = code.map((file) => [file, bare(read(file))]);
  // Set by the code: setProperty('--x', …), a style attribute, or el()'s style: { '--x': … }.
  scripts.forEach(([, text]) => {
    declare(text);
    // Reading one (getPropertyValue) doesn't define it.
    [...text.replace(/getPropertyValue\([^)]*\)/g, '').matchAll(/['"`](--[\w-]+)['"`]/g)].forEach(([, name]) => defined.add(name));
  });
  const missing = [];
  [['styles.css', css], ...scripts].forEach(([file, text]) => {
    // One with a fallback, var(--x, …), may be undefined; one whose name is
    // built, var(--x-${id}), is checked by its start.
    [...text.matchAll(/var\(\s*(--[\w-]+)(\s*,|\$\{)?/g)].forEach(([, name, after]) => {
      if (after && after.includes(',')) return;
      const ok = after ? [...defined].some((d) => d.startsWith(name)) : defined.has(name);
      if (!ok) missing.push(`${file}: ${name}`);
    });
  });
  assert.deepEqual([...new Set(missing)], []);
});
