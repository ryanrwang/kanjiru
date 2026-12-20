#!/usr/bin/env python3
# Cut the album's scenery sheets into layers for review/album.html (step 10.3b).
# Needs Pillow only (no numpy), so it runs on the Mac and the PC alike:
#   python3 review/album-art/cut.py              every set
#   python3 review/album-art/cut.py gemini-spot  one set
# A set is a folder beside this file holding sheets made with the prompts in
# docs/SCENERY-PROMPTS.md: sheet (all the main pieces on one sheet), the same
# pieces on six sheets of six (01-landscape to 06-scroll), or the five fuller
# sheets, pictures, spring-summer, autumn-winter, river and scroll (.png, .jpg
# or .webp, names in any case; any of them; a later sheet wins a piece on
# both). Writes <set>/parts/*.webp (lossy WebP, transparency kept: a few
# hundred KB a sheet rather than MB),
# <set>/parts.json, <set>/preview-<sheet>.png (the sheet with each piece's
# box and name, to check the cut), and sets.json (every set, for the page's
# Art switch).
#
# Each ink piece becomes up to three layers, so it reads on light and dark
# paper alike: <name>.ink.webp, the ink as a mask the page paints in the
# scroll's ink colour (near black on light paper, ivory on dark); and, where
# the piece has colour, <name>.col.webp (the colour, see-through, for light
# paper) and <name>.dark.webp (the colour as painted, solid, for dark paper).
# A sheet with real transparency (a PNG whose background is see-through) is
# cut by its own alpha instead, and each piece is kept as painted,
# <name>.obj.webp, in both schemes: its white (snow, mist) stays white.
import json, os, sys
from collections import deque
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageMath, ImageStat

D = os.path.dirname(os.path.abspath(__file__))

# Each sheet, row by row, left to right, as the prompts lay it out: each
# piece's name and how it is used.
#   ground  stands on the ground: anchored at the middle of its bottom
#   water   floats on the river (the boat): anchored at its bottom
#   bank    a small thing by the river: anchored at its bottom
#   sky     hangs in the air: anchored at its middle
#   back    a wide wash behind everything: anchored at its middle
#   swatch  a square of ink texture, tiled (the water's ripples)
#   fabric  a square of cloth, tiled as it is (the mount's brocade)
#   object  a thing in its own colours, not ink on paper (the roller)
#   emblem  a season's emblem: an object, with room for its kanji
#   stroke  a brush stroke, ink only, painted in any colour by the page
SHEETS = {
    # the one-sheet prompt: 36 pieces, six rows of six
    'sheet': [
        [('mountain', 'ground'), ('reeds', 'ground'), ('pine', 'ground'), ('forest', 'ground'), ('birds', 'sky'), ('moon', 'sky')],
        [('sun', 'ground'), ('blossom', 'sky'), ('boat', 'water'), ('hut', 'ground'), ('rain', 'sky'), ('snowpine', 'ground')],
        [('spring-cherry', 'ground'), ('spring-willow', 'ground'), ('spring-lantern', 'ground'),
         ('summer-bamboo', 'ground'), ('summer-lotus', 'ground'), ('summer-hydrangea', 'ground')],
        [('autumn-maple', 'ground'), ('autumn-susuki', 'ground'), ('autumn-persimmon', 'ground'),
         ('winter-pine', 'ground'), ('winter-camellia', 'ground'), ('winter-lantern', 'ground')],
        [('water', 'swatch'), ('pool', 'ground'), ('mist', 'back'), ('rocks', 'bank'), ('grass', 'bank'), ('hills', 'back')],
        [('roller', 'object'), ('emblem-spring', 'emblem'), ('emblem-summer', 'emblem'),
         ('emblem-autumn', 'emblem'), ('emblem-winter', 'emblem'), ('brocade', 'fabric')],
    ],
    # the same 36 on six sheets of six, three by two (2026-12-20)
    '01-landscape': [
        [('mountain', 'ground'), ('reeds', 'ground'), ('pine', 'ground')],
        [('forest', 'ground'), ('birds', 'sky'), ('moon', 'sky')],
    ],
    '02-scenery': [
        [('sun', 'ground'), ('blossom', 'sky'), ('boat', 'water')],
        [('hut', 'ground'), ('rain', 'sky'), ('snowpine', 'ground')],
    ],
    '03-spring-summer': [
        [('spring-cherry', 'ground'), ('spring-willow', 'ground'), ('spring-lantern', 'ground')],
        [('summer-bamboo', 'ground'), ('summer-lotus', 'ground'), ('summer-hydrangea', 'ground')],
    ],
    '04-autumn-winter': [
        [('autumn-maple', 'ground'), ('autumn-susuki', 'ground'), ('autumn-persimmon', 'ground')],
        [('winter-pine', 'ground'), ('winter-camellia', 'ground'), ('winter-lantern', 'ground')],
    ],
    '05-river': [
        [('water', 'swatch'), ('pool', 'ground'), ('mist', 'back')],
        [('rocks', 'bank'), ('grass', 'bank'), ('hills', 'back')],
    ],
    '06-scroll': [
        [('roller', 'object'), ('emblem-spring', 'emblem'), ('emblem-summer', 'emblem')],
        [('emblem-autumn', 'emblem'), ('emblem-winter', 'emblem'), ('brocade', 'fabric')],
    ],
    # what those six leave to the page, on two more (2026-12-20)
    '07-strokes-river': [
        [('stroke', 'stroke'), ('stroke-thin', 'stroke'), ('cloud', 'back')],
        [('stones', 'bank'), ('ripples', 'bank'), ('pines', 'back')],
    ],
    '08-seasons': [
        [('spring-hut', 'ground'), ('summer-rice', 'ground')],
        [('autumn-hut', 'ground'), ('winter-hut', 'ground')],
    ],
    'pictures': [
        [('mountain', 'ground'), ('reeds', 'ground'), ('pine', 'ground'), ('forest', 'ground')],
        [('birds', 'sky'), ('moon', 'sky'), ('sun', 'ground'), ('blossom', 'sky')],
        [('boat', 'water'), ('hut', 'ground'), ('rain', 'sky'), ('snowpine', 'ground')],
    ],
    'spring-summer': [
        [('spring-cherry', 'ground'), ('spring-hut', 'ground'), ('spring-lantern', 'ground'), ('spring-willow', 'ground')],
        [('summer-bamboo', 'ground'), ('summer-rice', 'ground'), ('summer-lotus', 'ground'), ('summer-hydrangea', 'ground')],
    ],
    'autumn-winter': [
        [('autumn-maple', 'ground'), ('autumn-hut', 'ground'), ('autumn-susuki', 'ground'), ('autumn-persimmon', 'ground')],
        [('winter-pine', 'ground'), ('winter-hut', 'ground'), ('winter-lantern', 'ground'), ('winter-camellia', 'ground')],
    ],
    'river': [
        [('water', 'swatch'), ('pool', 'ground'), ('mist', 'back')],
        [('rocks', 'bank'), ('grass', 'bank'), ('stones', 'bank'), ('ripples', 'bank')],
        [('hills', 'back'), ('cloud', 'back'), ('pines', 'back')],
    ],
    'scroll': [
        [('roller', 'object')],
        [('emblem-spring', 'emblem'), ('emblem-summer', 'emblem'), ('emblem-autumn', 'emblem'), ('emblem-winter', 'emblem')],
        [('stroke', 'stroke'), ('stroke-thin', 'stroke'), ('brocade', 'fabric')],
    ],
}
# Where an emblem's kanji goes (x and y as a share of the piece) and how big
# (a share of its shorter side): the prompts ask for a plain centre there.
TEXT = {'emblem-spring': (0.5, 0.5, 0.3), 'emblem-summer': (0.5, 0.4, 0.34),
        'emblem-autumn': (0.5, 0.47, 0.3), 'emblem-winter': (0.5, 0.5, 0.3)}
INK = {'ground', 'water', 'bank', 'sky', 'back'}
MAX = 640    # a part's longest side, in px: about 3x its size on the page
WEBP = {'quality': 80, 'method': 6}   # lossy; its transparency stays lossless
TILE = 256   # a texture's side before it is mirrored into a seamless tile
LEAST = 18   # how far from the paper's colour a pixel is drawn, not paper


def load(path):
    """The sheet on white, and its alpha if it is really see-through (else None)."""
    im = Image.open(path)
    alpha = None
    if im.mode in ('RGBA', 'LA', 'P', 'PA'):
        im = im.convert('RGBA')
        a = im.getchannel('A')
        h = a.histogram()
        if sum(h[:128]) > sum(h) // 10:   # a tenth or more see-through: a real background
            alpha = a
        white = Image.new('RGBA', im.size, (255, 255, 255, 255))
        im = Image.alpha_composite(white, im)
    return im.convert('RGB'), alpha


def background(im):
    # the paper's colour: the middle value of a thin band round the edge
    w, h = im.size
    b = max(2, min(w, h) // 100)
    vals = [[], [], []]
    for s in (im.crop((0, 0, w, b)), im.crop((0, h - b, w, h)), im.crop((0, 0, b, h)), im.crop((w - b, 0, w, h))):
        for i, band in enumerate(s.split()):
            vals[i].extend(band.getdata())
    return tuple(sorted(v)[len(v) // 2] for v in vals)


def drawn(im, bg, least=LEAST):
    # 255 where the picture differs from the paper
    r, g, b = ImageChops.difference(im, Image.new('RGB', im.size, bg)).split()
    return ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v > least else 0)


def components(mask):
    # 8-connected pieces of a small 0/255 mask: labels, and each piece's box
    w, h = mask.size
    data = mask.tobytes()
    lab = [0] * (w * h)
    found = []
    for start in range(w * h):
        if not data[start] or lab[start]:
            continue
        n = len(found) + 1
        lab[start] = n
        q = deque([start])
        x0 = x1 = start % w
        y0 = y1 = start // w
        while q:
            i = q.popleft()
            x, y = i % w, i // w
            if x < x0: x0 = x
            if x > x1: x1 = x
            if y < y0: y0 = y
            if y > y1: y1 = y
            for dy in (-1, 0, 1):
                yy = y + dy
                if yy < 0 or yy >= h:
                    continue
                for dx in (-1, 0, 1):
                    xx = x + dx
                    if 0 <= xx < w:
                        j = yy * w + xx
                        if data[j] and not lab[j]:
                            lab[j] = n
                            q.append(j)
        found.append({'ids': {n}, 'box': [x0, y0, x1 + 1, y1 + 1], 'n': 0})
    return lab, found


def gap(a, b):
    # how far apart two boxes are (0 if they overlap)
    dx = max(0, max(a[0], b[0]) - min(a[2], b[2]))
    dy = max(0, max(a[1], b[1]) - min(a[3], b[3]))
    return (dx * dx + dy * dy) ** 0.5


def find_pieces(im, bg, rows, ink=None):
    """Each piece's box and region on the sheet, in reading order, or None."""
    want = sum(len(r) for r in rows)
    W, H = im.size
    f = max(1, round(W / 384))
    base = (ink if ink is not None else drawn(im, bg)).resize((W // f, H // f), Image.BOX).point(lambda v: 255 if v > 8 else 0)
    bdata = base.tobytes()
    for reach in (6, 4, 2):
        grown = base.filter(ImageFilter.MaxFilter(2 * reach + 1))
        lab, found = components(grown)
        for i, v in enumerate(bdata):
            if v:
                found[lab[i] - 1]['n'] += 1
        # specks of paper noise are not pieces (smaller on a sheet of many)
        least = max(4, len(bdata) // (150 * want))
        found = [c for c in found if c['n'] >= least]
        if len(found) < want:
            continue
        # a piece in bits (birds, rain, a forest) joins its nearest neighbour
        while len(found) > want:
            found.sort(key=lambda c: c['n'])
            small = found.pop(0)
            near = min(found, key=lambda c: gap(c['box'], small['box']))
            near['ids'] |= small['ids']
            near['n'] += small['n']
            near['box'] = [min(near['box'][0], small['box'][0]), min(near['box'][1], small['box'][1]),
                           max(near['box'][2], small['box'][2]), max(near['box'][3], small['box'][3])]
        # reading order: top to bottom by row, the prompt's count in each
        found.sort(key=lambda c: (c['box'][1] + c['box'][3]) / 2)
        ordered, at = [], 0
        for r in rows:
            ordered.append(sorted(found[at:at + len(r)], key=lambda c: (c['box'][0] + c['box'][2]) / 2))
            at += len(r)
        # rows must not overlap: each row's middles above the next row's
        ok = all(max((c['box'][1] + c['box'][3]) / 2 for c in ordered[i]) < min(c['box'][1] for c in ordered[i + 1]) + 2
                 for i in range(len(ordered) - 1))
        if not ok:
            continue
        out = []
        for row in ordered:
            for c in row:
                ids = c['ids']
                region = Image.new('L', grown.size, 0)
                region.putdata([255 if l in ids else 0 for l in lab])
                region = region.resize((W, H), Image.NEAREST)
                x0, y0, x1, y1 = c['box']
                out.append(((max(0, x0 * f - f), max(0, y0 * f - f), min(W, x1 * f + f), min(H, y1 * f + f)), region))
        return out
    return None


def grid_pieces(im, rows):
    # the fallback: each row an even band, each piece an even cell of it
    W, H = im.size
    out = []
    for i, r in enumerate(rows):
        y0, y1 = H * i // len(rows), H * (i + 1) // len(rows)
        for j in range(len(r)):
            x0, x1 = W * j // len(r), W * (j + 1) // len(r)
            region = Image.new('L', (W, H), 0)
            region.paste(255, (x0, y0, x1, y1))
            out.append(((x0, y0, x1, y1), region))
    return out


def M(fn, **imgs):
    return ImageMath.lambda_eval(lambda a: fn(a), **imgs)


def to8(img):
    # a float image of 0..1 to 0..255
    return M(lambda a: a['min'](a['max'](a['x'] * 255, 0), 255), x=img).convert('L')


def unmix(crop, bg):
    """Ink-on-paper as see-through colour: alpha, colour as painted, and
    how much of each pixel is colour rather than ink (0..1)."""
    r, g, b = [c.convert('F') for c in crop.split()]
    br, bgr, bb = [float(max(1, v)) for v in bg]
    A = M(lambda a: a['min'](a['max'](a['max'](a['max']((br - a['r']) / br, (bgr - a['g']) / bgr), (bb - a['b']) / bb), 0), 1), r=r, g=g, b=b)
    floor = M(lambda a: a['max']((a['A'] - 0.04) / 0.96, 0), A=A)
    # the colour that, laid over the paper at alpha A, gives this pixel
    cols = []
    for c, bv in ((r, br), (g, bgr), (b, bb)):
        cols.append(M(lambda a, bv=bv: a['min'](a['max'](bv - (bv - a['c']) / a['max'](a['A'], 0.004), 0), 255), c=c, A=A).convert('L'))
    chroma = M(lambda a: a['max'](a['max'](a['r'], a['g']), a['b']) - a['min'](a['min'](a['r'], a['g']), a['b']), r=r, g=g, b=b)
    w = M(lambda a: a['min'](a['max']((a['c'] - 18) / 22, 0), 1), c=chroma)
    w8 = to8(w)
    w8 = ImageChops.lighter(w8, w8.filter(ImageFilter.GaussianBlur(1.5)))
    # for dark paper: the colour as painted, but the pure colour at the soft
    # edges, where the painted colour is mostly white paper (else a pale halo)
    dark = []
    for c, F in zip((r, g, b), cols):
        dark.append(M(lambda a: a['F'] + (a['c'] - a['F']) * a['min'](a['A'] / 0.2, 1), F=F.convert('F'), c=c, A=A).convert('L'))
    return floor, cols, w8.convert('F'), dark


def trim(layers, alpha, pad=4):
    box = alpha.point(lambda v: 255 if v > 10 else 0).getbbox()
    if not box:
        return None, None
    W, H = alpha.size
    box = (max(0, box[0] - pad), max(0, box[1] - pad), min(W, box[2] + pad), min(H, box[3] + pad))
    return {k: v.crop(box) for k, v in layers.items()}, alpha.crop(box)


def shrink(layers, alpha, most=MAX):
    w, h = alpha.size
    k = min(1.0, most / max(w, h))
    if k >= 1:
        return layers, alpha
    size = (max(1, round(w * k)), max(1, round(h * k)))
    out = {}
    for name, im in layers.items():
        if im.mode == 'RGBA':
            out[name] = im.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')
        elif im.mode == 'LA':
            out[name] = im.convert('La').resize(size, Image.LANCZOS).convert('LA')
        else:
            out[name] = im.resize(size, Image.LANCZOS)
    return out, alpha.resize(size, Image.LANCZOS)


def anchor(alpha, place):
    box = alpha.point(lambda v: 255 if v > 40 else 0).getbbox() or (0, 0) + alpha.size
    x = (box[0] + box[2]) / 2
    y = box[3] if place in ('ground', 'water', 'bank') else (box[1] + box[3]) / 2
    return round(x, 1), round(y, 1)


def solid_mask(crop, bg, region):
    # an object's outline, holes filled (an emblem's plain centre stays part of it)
    m = ImageChops.multiply(drawn(crop, bg), region)
    m = m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    # close small gaps in the outline first (a snowflake ring's, a fan's
    # waves at its edge), so its middle fills; then shrink back to its edge
    k = 2 * max(1, min(m.size) // 60) + 1
    closed = m.filter(ImageFilter.MaxFilter(k))
    big = Image.new('L', (m.size[0] + 2, m.size[1] + 2), 0)
    big.paste(closed, (1, 1))
    ImageDraw.floodfill(big, (0, 0), 128, thresh=0)
    filled = big.crop((1, 1, m.size[0] + 1, m.size[1] + 1)).point(lambda v: 0 if v == 128 else 255)
    filled = ImageChops.lighter(filled.filter(ImageFilter.MinFilter(k)), m)
    return filled.filter(ImageFilter.GaussianBlur(0.8))


def text_spot(name, obj):
    # where an emblem's kanji goes, and whether the middle under it is light
    tx, ty, ts = TEXT[name]
    w, h = obj.size
    rr = max(2, round(min(w, h) * 0.08))
    spot = obj.crop((round(tx * w) - rr, round(ty * h) - rr, round(tx * w) + rr, round(ty * h) + rr))
    solid = spot.getchannel('A').point(lambda v: 255 if v > 128 else 0)
    # a see-through middle shows the paper, which the page treats as light
    lum = ImageStat.Stat(spot.convert('L'), solid).mean[0] if solid.getbbox() else 255
    return {'x': tx, 'y': ty, 'size': ts, 'light': lum > 160}


def mirror_tile(im):
    # a seamless tile: the texture beside its mirror, over its upside-down mirror
    w, h = im.size
    out = Image.new(im.mode, (w * 2, h * 2))
    out.paste(im, (0, 0))
    out.paste(im.transpose(Image.FLIP_LEFT_RIGHT), (w, 0))
    out.paste(im.transpose(Image.FLIP_TOP_BOTTOM), (0, h))
    out.paste(im.transpose(Image.ROTATE_180), (w, h))
    return out


def knob_slices(alpha):
    # how far in from each end the roller's knobs reach, for a 9-slice stretch
    w, h = alpha.size
    px = alpha.point(lambda v: 255 if v > 128 else 0).load()
    heights = [sum(1 for y in range(h) if px[x, y]) for x in range(w)]
    mid = sorted(heights[w // 4: 3 * w // 4])
    rod = mid[len(mid) // 2] or 1
    def scan(xs):
        seen = False
        for i, x in enumerate(xs):
            if heights[x] > rod * 1.12:
                seen = True
            elif seen and heights[x] <= rod * 1.12:
                return i + 2
        return None
    left, right = scan(range(w)), scan(range(w - 1, -1, -1))
    fall = round(w * 0.12)
    ok = lambda s: s if s and w * 0.02 < s < w * 0.3 else fall
    return [ok(left), ok(right)]


def cut_piece(im, bg, box, region, name, kind, outdir, alpha=None):
    crop, reg = im.crop(box), region.crop(box)
    regF = reg.point(lambda v: 1 if v else 0).convert('F')
    info = {'place': kind}
    if alpha is not None and kind not in ('swatch', 'fabric'):
        # a see-through sheet: the piece as painted, its own alpha (only this piece's)
        a8 = ImageChops.multiply(alpha.crop(box), reg)
        if kind == 'stroke':
            # a stroke is a mask the page paints: its ink is how dark it is laid
            # over white (which already counts how see-through it is)
            ink = ImageChops.multiply(ImageChops.invert(crop.convert('L')), reg)
            layers = {'ink': Image.merge('LA', (Image.new('L', crop.size, 255), ink))}
        else:
            rgba = crop.convert('RGBA')
            rgba.putalpha(a8)
            layers = {'obj': rgba}
        layers, a8 = trim(layers, a8)
        if not layers:
            return None
        layers, a8 = shrink(layers, a8)
        place = {'object': 'sky', 'emblem': 'sky', 'stroke': 'ground'}.get(kind, kind)
        info['ax'], info['ay'] = anchor(a8, place)
        if kind == 'object':
            info['slice'] = knob_slices(a8)
        if name in TEXT:
            info['text'] = text_spot(name, layers['obj'])
    elif kind in INK or kind == 'stroke':
        floor, (fr, fg, fb), w, (dr, dg, db) = unmix(crop, bg)
        alpha = M(lambda a: a['f'] * a['m'], f=floor, m=regF)
        white = Image.new('L', crop.size, 255)
        if kind == 'stroke':
            layers = {'ink': Image.merge('LA', (white, to8(alpha)))}
        else:
            ink = M(lambda a: a['al'] * (1 - a['w'] / 255), al=alpha, w=w)
            col = M(lambda a: a['al'] * a['w'] / 255, al=alpha, w=w)
            dark = M(lambda a: a['min'](a['al'] * 3, 1) * a['w'] / 255, al=alpha, w=w)
            layers = {'ink': Image.merge('LA', (white, to8(ink))),
                      'col': Image.merge('RGBA', (fr, fg, fb, to8(col))),
                      'dark': Image.merge('RGBA', (dr, dg, db, to8(dark)))}
        layers, a8 = trim(layers, to8(alpha))
        if not layers:
            return None
        layers, a8 = shrink(layers, a8)
        if 'col' in layers:
            ca = layers['col'].getchannel('A')
            if ImageStat.Stat(ca).mean[0] < 0.6 or ca.getextrema()[1] < 60:
                del layers['col'], layers['dark']   # no colour to speak of
        info['ax'], info['ay'] = anchor(a8, 'ground' if kind == 'stroke' else kind)
    elif kind in ('object', 'emblem'):
        a8 = solid_mask(crop, bg, reg)
        rgba = crop.convert('RGBA')
        rgba.putalpha(a8)
        layers, a8 = trim({'obj': rgba}, a8, pad=2)
        if not layers:
            return None
        layers, a8 = shrink(layers, a8)
        info['ax'], info['ay'] = anchor(a8, 'sky')
        if kind == 'object':
            info['slice'] = knob_slices(a8)
        if name in TEXT:
            info['text'] = text_spot(name, layers['obj'])
    else:   # swatch, fabric: the middle of the square, as a seamless tile
        tb = (alpha.crop(box).point(lambda v: 255 if v > 128 else 0) if alpha is not None else drawn(crop, bg)).getbbox() \
            or (0, 0) + crop.size
        iw, ih = tb[2] - tb[0], tb[3] - tb[1]
        inner = (tb[0] + iw // 10, tb[1] + ih // 10, tb[2] - iw // 10, tb[3] - ih // 10)
        sq = crop.crop(inner)
        if kind == 'swatch':
            floor = unmix(sq, bg)[0]
            sq = Image.merge('LA', (Image.new('L', sq.size, 255), to8(floor)))
        side = min(TILE, min(sq.size))
        sq = sq.resize((side, side), Image.LANCZOS)
        layers = {'tile': mirror_tile(sq)}
        a8 = layers['tile'].getchannel('A') if layers['tile'].mode == 'LA' else Image.new('L', layers['tile'].size, 255)
        info['ax'], info['ay'] = 0, 0
    for k, v in layers.items():
        if v.mode == 'LA':   # WebP has no grey-with-alpha: white, and the alpha as it is
            v = Image.merge('RGBA', (Image.new('L', v.size, 255),) * 3 + (v.getchannel('A'),))
        v.save(os.path.join(outdir, name + '.' + k + '.webp'), 'WEBP', **WEBP)
    info['w'], info['h'] = a8.size
    info['files'] = sorted(layers)
    info['ext'] = 'webp'
    return info


def cut_set(sid):
    folder = os.path.join(D, sid)
    outdir = os.path.join(folder, 'parts')
    os.makedirs(outdir, exist_ok=True)
    for old in os.listdir(outdir):
        if old.endswith(('.png', '.webp')):
            os.remove(os.path.join(outdir, old))
    parts, report = {}, []
    files = {os.path.splitext(f)[0].lower(): os.path.join(folder, f) for f in os.listdir(folder)
             if os.path.splitext(f)[1].lower() in ('.png', '.jpg', '.jpeg', '.webp') and not f.startswith('preview-')}
    for sheet, rows in SHEETS.items():
        path = files.get(sheet)
        if not path:
            continue
        im, alpha = load(path)
        bg = background(im)
        ink = alpha.point(lambda v: 255 if v > LEAST else 0) if alpha is not None else None
        found = find_pieces(im, bg, rows, ink)
        how = 'pieces'
        if not found:
            found, how = grid_pieces(im, rows), 'GRID (the pieces did not fall into the rows asked for: check the preview)'
        names = [p for r in rows for p in r]
        prev = im.copy()
        dr = ImageDraw.Draw(prev)
        for (name, kind), (box, region) in zip(names, found):
            info = cut_piece(im, bg, box, region, name, kind, outdir, alpha)
            dr.rectangle(box, outline=(220, 40, 40), width=3)
            dr.text((box[0] + 6, box[1] + 4), name + ('' if info else ' (empty)'), fill=(220, 40, 40))
            if info:
                info['sheet'] = sheet
                parts[name] = info
        prev.thumbnail((1200, 1200))
        prev.save(os.path.join(folder, 'preview-' + sheet + '.png'))
        report.append('%s: %d pieces, cut by %s, %s' % (sheet, len(names), how,
                                                          'see-through' if alpha is not None else 'paper %s' % (bg,)))
    with open(os.path.join(folder, 'parts.json'), 'w') as fh:
        json.dump(parts, fh, indent=1, sort_keys=True)
    print(sid + ':\n  ' + '\n  '.join(report or ['no sheets found']))
    return parts


def main(argv):
    sets = argv or sorted(d for d in os.listdir(D) if os.path.isdir(os.path.join(D, d)) and not d.startswith(('.', '_')))
    for sid in sets:
        cut_set(sid)
    every = list(dict.fromkeys(p for rows in SHEETS.values() for r in rows for p, _ in r))
    index = []
    for sid in sorted(d for d in os.listdir(D) if os.path.exists(os.path.join(D, d, 'parts.json'))):
        with open(os.path.join(D, sid, 'parts.json')) as fh:
            parts = json.load(fh)
        v = int(os.path.getmtime(os.path.join(D, sid, 'parts.json')))
        index.append({'id': sid, 'v': v, 'count': len(parts), 'missing': [p for p in every if p not in parts]})
    with open(os.path.join(D, 'sets.json'), 'w') as fh:
        json.dump(index, fh, indent=1)
    print('sets.json: ' + ', '.join('%s (%d of %d)' % (s['id'], s['count'], len(every)) for s in index))


if __name__ == '__main__':
    main(sys.argv[1:])
