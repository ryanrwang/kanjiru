/*
 * Part glyphs on the game screen: text in the game's own font, which has
 * every part (tools/make_fonts.py). One it ever lacks has KanjiVG's strokes
 * in data/parts.json (`svg`) and is drawn from those.
 *
 * The parts in rules.js `dotInside` (囗) get a dot in the middle, so they
 * never pass for a lookalike (口).
 *
 *   const glyph = glyphMaker(data.tiles);
 *   el('span', { class: 'tile', lang: 'ja' }, glyph('氵'));
 */
const SVG = 'http://www.w3.org/2000/svg';

function drawing(form) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'glyph-svg');
  svg.setAttribute('viewBox', form.svg.viewBox);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', form.glyph);
  form.svg.paths.forEach((d) => {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  });
  return svg;
}

// The glyph as text with a dot in its middle (styles.css .glyph-dot).
// Screen readers still read the glyph.
function dotted(text) {
  const span = document.createElement('span');
  span.className = 'glyph-dot';
  span.textContent = text;
  return span;
}

// tiles: data/parts.json's tiles; dotInside: the glyphs drawn with a dot
// (rules.js). Returns glyph(text) → a node.
export function glyphMaker(tiles, { dotInside = [] } = {}) {
  const forms = new Map();
  tiles.forEach((tile) => tile.forms.forEach((f) => { if (!forms.has(f.glyph)) forms.set(f.glyph, f); }));
  const dots = new Set(dotInside);
  return (text) => {
    const form = forms.get(text);
    if (form && form.svg) return drawing(form);
    return dots.has(text) ? dotted(text) : document.createTextNode(text);
  };
}
