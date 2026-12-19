# Cut sheet-2-gemini.png into layers for review/mascot.html ("The Daruma, drawn").
# Needs Pillow, numpy and scipy. Run: python review/mascot-art/cut.py
# Writes parts/*.png and parts/parts.json: each part's size and anchor.
import json, numpy as np
from PIL import Image
from scipy import ndimage as nd
import os
D = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/') + '/'
a = np.asarray(Image.open(D + 'sheet-2-gemini.png').convert('RGBA')).copy()
al = a[..., 3]
lab, n = nd.label(al > 8, structure=np.ones((3, 3)))
objs = nd.find_objects(lab)
def at(x0, y0, x1, y1):
    # the pieces whose middle is inside this part of the sheet
    r = []
    for i, sl in enumerate(objs):
        if sl is None: continue
        h = sl[0].stop - sl[0].start; w = sl[1].stop - sl[1].start
        cx = (sl[1].start + sl[1].stop) / 2; cy = (sl[0].start + sl[0].stop) / 2
        if h * w >= 60 and x0 <= cx < x1 and y0 <= cy < y1: r.append(i + 1)
    assert r, (x0, y0, x1, y1)
    return r
def box(ids):
    ss = [objs[i - 1] for i in ids]
    return (min(s[1].start for s in ss), min(s[0].start for s in ss), max(s[1].stop for s in ss), max(s[0].stop for s in ss))
def cut(ids, src=None, pad=2):
    src = a if src is None else src
    x0, y0, x1, y1 = box(ids); x0 -= pad; y0 -= pad; x1 += pad; y1 += pad
    c = src[y0:y1, x0:x1].copy()
    keep = np.isin(lab[y0:y1, x0:x1], ids)
    keep = nd.binary_dilation(keep, iterations=2)   # the faint edge pixels
    c[~keep, 3] = 0
    return c, (x0, y0)
def cream_of(c):
    r, g, b, A = [c[..., i].astype(int) for i in range(4)]
    m = (A > 200) & (r > 235) & (g > 205) & (b > 165)
    l, k = nd.label(m)
    big = np.argmax(nd.sum(m, l, range(1, k + 1))) + 1
    return nd.binary_fill_holes(l == big)
def bbox(m):
    ys, xs = np.nonzero(m); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
out = {}
def save(name, c, anchor, **extra):
    Image.fromarray(c).save(D + 'parts/' + name + '.png', optimize=True)
    out[name] = dict(w=c.shape[1], h=c.shape[0], ax=round(float(anchor[0]), 1), ay=round(float(anchor[1]), 1), **extra)

# Bodies: the blank one is at rest; the others get its blank patch.
blank, _ = cut(at(624,32,822,234)); bm = cream_of(blank); bx0, by0, bx1, by1 = bbox(bm)
bc = ((bx0 + bx1) / 2, (by0 + by1) / 2)
save('body-rest', blank, bc, pw=int(bx1 - bx0), ph=int(by1 - by0))
for name, i in (('body-wave', at(212,32,409,233)), ('body-cheer', at(416,32,618,234))):
    c, _ = cut(i); m = cream_of(c); x0, y0, x1, y1 = bbox(m); cc = ((x0 + x1) / 2, (y0 + y1) / 2)
    m = nd.binary_dilation(m, iterations=1)
    ys, xs = np.nonzero(m)
    sx = np.clip(np.round(xs - cc[0] + bc[0]).astype(int), 0, blank.shape[1] - 1)
    sy = np.clip(np.round(ys - cc[1] + bc[1]).astype(int), 0, blank.shape[0] - 1)
    fill = blank[sy, sx]
    ok = bm[sy, sx]
    med = np.median(blank[bm], axis=0).astype(np.uint8)
    fill[~ok] = med
    c[ys, xs] = fill
    save(name, c, cc, pw=int(x1 - x0), ph=int(y1 - y0))

# Hands: a copy of each body's held hand, drawn again over a held item so
# the hand closes over it. Where the hand is, from the face patch's middle.
HANDS = {'rest': (-84, 56), 'wave': (-84, 0), 'cheer': (-84, -1)}
for pose, (hx, hy) in HANDS.items():
    name = 'body-' + pose
    b = np.asarray(Image.open(D + 'parts/' + name + '.png')).copy()
    cx, cy = hx + out[name]['ax'], hy + out[name]['ay']
    yy, xx = np.mgrid[0:b.shape[0], 0:b.shape[1]]
    r = 17
    b[np.hypot(xx - cx, yy - cy) > r, 3] = 0
    x0, y0 = max(0, int(cx - r - 1)), max(0, int(cy - r - 1))
    c = b[y0:int(cy + r + 2), x0:int(cx + r + 2)]
    save('hand-' + pose, c, (cx - x0, cy - y0))
    out[name]['hand'] = [hx, hy]

# Faces: only the features, inside the patch.
for name, i in zip(['happy', 'joy', 'wow', 'sad', 'wish'], [at(22,338,164,437),at(183,338,325,437),at(345,338,487,437),at(506,338,648,437),at(668,338,810,437)]):
    c, _ = cut(i); m = cream_of(c)
    inner = nd.binary_erosion(m, iterations=2)
    r, g, b, A = [c[..., k].astype(int) for k in range(4)]
    creamy = (r > 235) & (g > 205) & (b > 165)
    feat = inner & ~creamy
    # the wish face's empty eye is cream inside a line: keep it, it's drawn
    feat = nd.binary_dilation(feat, iterations=1) & inner
    c2 = c.copy(); c2[~feat, 3] = 0
    x0, y0, x1, y1 = bbox(m)
    save('face-' + name, c2, ((x0 + x1) / 2, (y0 + y1) / 2), pw=int(x1 - x0), ph=int(y1 - y0))

# Hats: anchored at the middle of the bottom.
for name, i in (('kagami', at(37,560,142,690)), ('kasa', at(165,560,328,690)), ('kabuto', at(341,560,491,690)), ('knit', at(513,555,655,690)), ('sprout', at(690,590,791,680))):
    c, _ = cut(i); ys, xs = np.nonzero(c[..., 3] > 128)
    save('hat-' + name, c, ((xs.min() + xs.max()) / 2, ys.max()))

# The gold crest: brows and beard only, anchored where the face's middle would be.
# brows go above the face patch, the beard below it, so the face shows
def big(ids, least):
    return [i for i in ids if (objs[i-1][0].stop - objs[i-1][0].start) * (objs[i-1][1].stop - objs[i-1][1].start) >= least]
for name, ids in (('outfit-brows', at(40,800,180,835)), ('outfit-beard', big(at(29,870,191,925), 2000))):
    c, (ox, oy) = cut(ids)
    if name == 'outfit-brows':
        # the left brow touches an eye circle, so both brows are the right one and its mirror
        r, (rx, ry) = cut(at(110, 800, 180, 835))
        axis = 110 - rx                       # the face's middle, in the right brow's frame
        gap = int(round(-axis))               # from the axis to the right brow's left edge
        w = 2 * (gap + r.shape[1]) if gap > 0 else 2 * r.shape[1]
        c = np.zeros((r.shape[0], w, 4), np.uint8)
        c[:, w // 2 + gap:w // 2 + gap + r.shape[1]] = r
        c[:, w // 2 - gap - r.shape[1]:w // 2 - gap] = r[:, ::-1]
    ys, xs = np.nonzero(c[..., 3] > 128)
    save(name, c, ((xs.min() + xs.max()) / 2, ys.max()))
for name, i in (('scarf', at(230,831,393,955)), ('obi', at(432,865,597,938)), ('cape', at(624,837,813,940))):
    c, _ = cut(i); save('outfit-' + name, c, (c.shape[1] / 2, c.shape[0] / 2))

# Held items: anchored at the middle of the bottom (the page nudges each).
for name, i in (('mallet', at(36,1038,138,1210)), ('ema', at(165,1051,287,1183)), ('dango', at(324,1049,407,1200)), ('uchiwa', at(447,1049,563,1199)), ('brush', at(586,1042,663,1204)), ('onigiri', at(691,1071,805,1177))):
    c, _ = cut(i); ys, xs = np.nonzero(c[..., 3] > 128)
    save('item-' + name, c, ((xs.min() + xs.max()) / 2, ys.max()))

json.dump(out, open(D + 'parts/parts.json', 'w'), indent=1)
print(json.dumps({k: (v['w'], v['h'], v['ax'], v['ay']) for k, v in out.items()}))
