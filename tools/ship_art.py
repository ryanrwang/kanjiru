"""Copies the album's art from review/ into art/, where it deploys (step 10.3).

review/ never reaches the server, so the game keeps its own copy:

  art/scenery/<set>/   a scenery set cut by review/album-art/cut.py: its
                       pieces (WebP, as cut) and set.json: v, a hash of the
                       pieces (images are kept 30 days, so a new cut needs
                       new URLs: the page adds ?v=), and parts, the anchors
  art/scenery/brocade-<id>.webp
                       the scroll's mounting in each of the album shop's
                       brocades (js/config/album.js), recoloured from the
                       set's brocade tile: its green ground takes the
                       brocade's colour, its gold flowers stay gold
  art/daruma/          the Daruma from review/mascot-art: each layer as
                       WebP, and daruma.json: v (as above), its parts
                       (sizes, anchors, the hand) and the user's placing
                       from the Tune editor (tuning.json)

Run it again after a set is cut again or the Daruma is tuned again:

  python3 -I -X utf8 tools/ship_art.py [set]      (default: sumi-e-transparent)

Needs Pillow, like make_images.py. Writes only into art/.
"""
import colorsys
import hashlib
import json
import os
import shutil
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SETS = os.path.join(ROOT, 'review', 'album-art')
MASCOT = os.path.join(ROOT, 'review', 'mascot-art')
OUT = os.path.join(ROOT, 'art')

# The set the album ships (the user's pick, 2026-12-20), and the name it
# goes by in the game (js/config/album.js scenery: set).
SHIP = {'sumi-e-transparent': 'sumi-e'}

# Each brocade's ground: a hue (0-1), how saturated, and how light at most,
# from tokens.js primitives (matcha 700, ai 700, vermilion 700, sumi 900).
BROCADES = {
    'green': None,                    # the tile as painted
    'ai': (0.615, 0.52, 0.46),        # indigo
    'shu': (0.02, 0.72, 0.52),        # vermilion
    'sumi': (0.11, 0.06, 0.22),       # ink
}

WEBP = {'quality': 82, 'method': 6}


def version(folder):
    """A short hash of every image in a folder, for the page's ?v=."""
    h = hashlib.sha1()
    for fn in sorted(os.listdir(folder)):
        if fn.endswith('.webp'):
            with open(os.path.join(folder, fn), 'rb') as f:
                h.update(fn.encode() + f.read())
    return h.hexdigest()[:8]


def recolour(tile, ground):
    """The tile's green ground in a new colour; its gold flowers kept."""
    hue, sat, light = ground
    img = tile.convert('RGBA')
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            # Green (the ground) is about 0.25-0.45 in hue; gold is 0.1-0.17.
            # Blend across the edge so the flowers stay soft.
            share = min(1.0, max(0.0, (h - 0.19) / 0.06)) if h < 0.5 else 1.0
            if s < 0.15:
                share = 1.0 if l < 0.4 else 0.0
            if share <= 0:
                continue
            nl = min(light, l * light / 0.32)
            nr, ng, nb = colorsys.hls_to_rgb(hue, nl, sat)
            mix = lambda old, new: round(old * (1 - share) + new * 255 * share)
            px[x, y] = (mix(r, nr), mix(g, ng), mix(b, nb), a)
    return img


def ship_set(name):
    src = os.path.join(SETS, name)
    goes = SHIP.get(name, name)
    dst = os.path.join(OUT, 'scenery', goes)
    with open(os.path.join(src, 'parts.json'), encoding='utf-8') as f:
        parts = json.load(f)
    if os.path.isdir(dst):
        shutil.rmtree(dst)
    os.makedirs(dst)
    size = 0
    for piece, info in parts.items():
        if info.get('place') == 'fabric':
            continue   # the brocade: written once per colour, below
        for kind in info['files']:
            fn = f"{piece}.{kind}.{info.get('ext', 'png')}"
            shutil.copyfile(os.path.join(src, 'parts', fn), os.path.join(dst, fn))
            size += os.path.getsize(os.path.join(dst, fn))
        # Only what the game reads.
        info.pop('sheet', None)
    slim = {k: v for k, v in parts.items() if v.get('place') != 'fabric'}
    with open(os.path.join(dst, 'set.json'), 'w', encoding='utf-8') as f:
        json.dump({'v': version(dst), 'parts': slim}, f, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    print(f'{goes}: {len(slim)} pieces, {size // 1024} KB')

    tile_info = parts.get('brocade')
    if tile_info:
        tile = Image.open(os.path.join(src, 'parts', f"brocade.tile.{tile_info.get('ext', 'png')}"))
        # 256 px is plenty: it's drawn 96 px across.
        tile = tile.convert('RGBA').resize((256, 256), Image.LANCZOS)
        for bid, ground in BROCADES.items():
            out = tile if ground is None else recolour(tile, ground)
            path = os.path.join(OUT, 'scenery', f'brocade-{bid}.webp')
            out.save(path, 'WEBP', **WEBP)
            print(f'brocade {bid}: {os.path.getsize(path) // 1024} KB')


def ship_daruma():
    src = os.path.join(MASCOT, 'parts')
    dst = os.path.join(OUT, 'daruma')
    if os.path.isdir(dst):
        shutil.rmtree(dst)
    os.makedirs(dst)
    with open(os.path.join(src, 'parts.json'), encoding='utf-8') as f:
        parts = json.load(f)
    tuning_path = os.path.join(MASCOT, 'tuning.json')
    tune = {}
    if os.path.exists(tuning_path):
        with open(tuning_path, encoding='utf-8') as f:
            tune = json.load(f)
    size = 0
    for name in parts:
        img = Image.open(os.path.join(src, name + '.png')).convert('RGBA')
        path = os.path.join(dst, name + '.webp')
        img.save(path, 'WEBP', quality=88, method=6)
        size += os.path.getsize(path)
    with open(os.path.join(dst, 'daruma.json'), 'w', encoding='utf-8') as f:
        json.dump({'v': version(dst), 'parts': parts, 'tune': tune}, f, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    print(f'daruma: {len(parts)} layers, {size // 1024} KB')


if __name__ == '__main__':
    ship_set(sys.argv[1] if len(sys.argv) > 1 else 'sumi-e-transparent')
    ship_daruma()
