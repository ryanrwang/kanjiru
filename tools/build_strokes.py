"""Writes data/strokes/: each answer kanji's strokes, for the album's word
cards (step 10.3), which draw the stroke order.

One small file per kanji, data/strokes/<code point in hex>.json, so a card
loads only its word's kanji, when it opens:

  { "s": [path d, ...],        the strokes in order, KanjiVG's 109 x 109 box
    "n": [[x, y], ...] }       where KanjiVG puts each stroke's number

Every kanji of every answer list (data/game/answers.json and the lists in
files of their own, data/game/idioms.json), 々 aside. Run it after
tools/compile_game.py changes the answers; tests/strokes.test.js fails when
an answer kanji has no file. Old files no answer uses are removed.

  python3 -I -X utf8 tools/build_strokes.py

Standard library only. Reads the pinned KanjiVG release in tools/sources/
(tools/build_data.py downloads it; on the Mac, copy it from the Dropbox
checkout). KanjiVG is CC BY-SA 3.0: data/ATTRIBUTION.md.
"""
import json
import os
import re
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from build_data import KANJIVG_FILE  # noqa: E402  the pinned release

SOURCES = os.path.join(HERE, 'sources')
GAME = os.path.join(ROOT, 'data', 'game')
OUT = os.path.join(ROOT, 'data', 'strokes')

PATH = re.compile(r'<path[^>]*\sid="kvg:[0-9a-f]+-s(\d+)"[^>]*\sd="([^"]+)"')
NUMBER = re.compile(r'<text transform="matrix\(1 0 0 1 ([\d.]+) ([\d.]+)\)">(\d+)</text>')


def answer_kanji():
    """Every kanji in the answer lists, 々 aside."""
    with open(os.path.join(GAME, 'answers.json'), encoding='utf-8') as f:
        answers = json.load(f)
    words = [w for lst in answers['answers'].values() for w in lst]
    for meta in (answers.get('files') or {}).values():
        with open(os.path.join(GAME, meta['file']), encoding='utf-8') as f:
            words += json.load(f)['answers']
    return sorted({ch for w in words for ch in w if ch != '々'})


def tidy(d):
    """A path's d, shorter: no space after a comma or before a minus."""
    d = re.sub(r'\s+', ' ', d.strip())
    return d.replace(', ', ',').replace(' -', '-')


def strokes(svg):
    """KanjiVG's SVG → { s: [d, ...], n: [[x, y], ...] }, in stroke order."""
    found = sorted(((int(n), tidy(d)) for n, d in PATH.findall(svg)))
    paths = [d for _, d in found]
    numbers = {int(n): [round(float(x), 1), round(float(y), 1)] for x, y, n in NUMBER.findall(svg)}
    if [n for n, _ in found] != list(range(1, len(found) + 1)):
        raise ValueError('strokes out of order')
    return {'s': paths, 'n': [numbers.get(i + 1) for i in range(len(paths))]}


def main():
    wanted = answer_kanji()
    os.makedirs(OUT, exist_ok=True)
    z = zipfile.ZipFile(os.path.join(SOURCES, KANJIVG_FILE))
    names = set(z.namelist())
    missing, size = [], 0
    keep = set()
    for ch in wanted:
        name = 'kanji/%05x.svg' % ord(ch)
        if name not in names:
            missing.append(ch)
            continue
        data = strokes(z.read(name).decode('utf-8'))
        fn = '%05x.json' % ord(ch)
        keep.add(fn)
        text = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
        with open(os.path.join(OUT, fn), 'w', encoding='utf-8') as f:
            f.write(text)
        size += len(text)
    gone = [fn for fn in os.listdir(OUT) if fn.endswith('.json') and fn not in keep]
    for fn in gone:
        os.remove(os.path.join(OUT, fn))
    print(f'{len(keep)} kanji, {size // 1024} KB in all; {len(gone)} old files removed')
    if missing:
        raise SystemExit('Not in KanjiVG: ' + ''.join(missing))


if __name__ == '__main__':
    main()
