/*
 * The game's own fonts (step 9.4, tools/make_fonts.py) and the page's
 * content security policy: the fonts have every character the game can
 * show, fonts/fonts.css names exactly the files there are, and nothing the
 * page needs breaks the policy.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const code = ['app.js', 'sw.js', 'tokens.js', ...readdirSync(join(ROOT, 'js'), { recursive: true })
  .filter((f) => f.endsWith('.js')).map((f) => `js/${f.replace(/\\/g, '/')}`)];
const RERUN = 'run tools/make_fonts.py';

// fonts.css: [{ family, file, points: [code point, …] }]
const faces = [...read('fonts/fonts.css').matchAll(/@font-face\{([^}]*)\}/g)].map(([, rule]) => ({
  family: rule.match(/font-family:"([^"]+)"/)[1],
  file: rule.match(/url\(([^)]+)\)/)[1],
  points: rule.match(/unicode-range:([^;}]+)/)[1].split(',').flatMap((r) => {
    const [a, b = a] = r.replace('U+', '').split('-').map((x) => parseInt(x, 16));
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  })
}));
const covered = (family) => new Set(faces.filter((f) => f.family === family).flatMap((f) => f.points));
const lacking = (family, text) => {
  const has = covered(family);
  return [...new Set(text)].filter((c) => !has.has(c.codePointAt(0))).join('');
};
// Not the fonts' to draw: emoji and signs Noto has none of, joiners, spaces.
const SIGNS = /[\p{Extended_Pictographic}\p{C}\p{Z}\u{FE00}-\u{FE0F}⬜✕⋮]/gu;

const lists = () => {
  const main = json('data/game/answers.json');
  return [main, ...Object.values(main.files).map((f) => json(`data/game/${f.file}`))];
};

test('the sans and the serif have every character the game shows', () => {
  const text = [
    read('index.html'), read('js/i18n/en.js'), read('js/i18n/ja.js'), read('data/game/kanji.json'),
    JSON.stringify(lists()), ...json('data/parts.json').tiles.flatMap((t) => t.forms.map((f) => f.glyph))
  ].join('').replace(SIGNS, '');
  assert.equal(lacking('Kanjiru Sans', text), '', RERUN);
  assert.equal(lacking('Kanjiru Serif', text), '', RERUN);
});

test('the brush has every kanji an album word can have', () => {
  const words = lists().flatMap((l) => (Array.isArray(l.answers) ? l.answers : Object.values(l.answers).flat()));
  assert.ok(words.length > 700);
  assert.equal(lacking('Kanjiru Brush', words.join('')), '', RERUN);
});

test('fonts.css names every font file, each once, by its hash', () => {
  const files = readdirSync(join(ROOT, 'fonts')).filter((f) => f.endsWith('.woff2'));
  assert.deepEqual(faces.map((f) => f.file).sort(), files.sort());
  files.forEach((f) => {
    const hash = createHash('sha256').update(readFileSync(join(ROOT, 'fonts', f))).digest('hex').slice(0, 8);
    assert.equal(f.split('.')[1], hash, `${f} was changed by hand`);
  });
  // A character in two slices would download both.
  for (const family of new Set(faces.map((f) => f.family))) {
    const points = faces.filter((f) => f.family === family).flatMap((f) => f.points);
    assert.equal(new Set(points).size, points.length, family);
  }
});

test('tokens.js and fonts.css agree on the fonts’ names', () => {
  const stacks = read('tokens.js').match(/fontFamily: \{([\s\S]*?)\n    \}/)[1];
  assert.deepEqual([...new Set([...stacks.matchAll(/'(Kanjiru \w+)'/g)].map(([, n]) => n))].sort(),
    [...new Set(faces.map((f) => f.family))].sort());
});

const html = read('index.html');
const policy = Object.fromEntries((html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/) || ['', ''])[1]
  .split(';').map((d) => d.trim().split(/\s+/)).map(([name, ...sources]) => [name, sources.join(' ')]));

test('the content security policy allows only this site', () => {
  assert.equal(policy['default-src'], "'self'");
  assert.equal(policy['script-src'], "'self'", 'no inline scripts, no eval');
  assert.equal(policy['object-src'], "'none'");
  Object.entries(policy).forEach(([name, sources]) => assert.doesNotMatch(sources, /\*|https?:|unsafe-eval/, name));
  // Only what comes after the tag is covered.
  const at = html.indexOf('Content-Security-Policy');
  assert.ok(at > 0 && at < html.search(/<(script|link)\b/), 'before every script and link');
});

test('nothing in the page breaks the policy', () => {
  assert.deepEqual([...html.matchAll(/<script\b([^>]*)>/g)].filter(([, a]) => !/\bsrc="(?!https?:|\/\/)/.test(a)), [], 'no inline or outside scripts');
  assert.doesNotMatch(html, /<[a-z][^>]*\son\w+=/i, 'no inline handlers');
  [...html.matchAll(/<link\b[^>]*>/g)].map(([tag]) => tag).filter((tag) => !tag.includes('rel="canonical"'))
    .forEach((tag) => assert.doesNotMatch(tag, /href="(https?:)?\/\//, tag));
  assert.doesNotMatch(read('styles.css'), /url\(\s*['"]?(https?:|\/\/)|@import/);
  code.forEach((file) => assert.doesNotMatch(read(file), /googleapis|gstatic|\beval\(|new Function\(/, file));
});
