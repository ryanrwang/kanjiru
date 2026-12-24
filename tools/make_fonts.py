"""
Makes the game's own fonts, fonts/*.woff2, and the stylesheet that names them,
fonts/fonts.css: Noto Serif and Noto Sans (the full CJK fonts, which have parts
Google's Japanese cuts lack), and Yuji Syuku for the album's words. Each is cut
to the characters the game can show, then into slices, so a page downloads only
the slices it needs (their unicode-range), as Google Fonts does.

    pip install fonttools brotli
    python -X utf8 tools/make_fonts.py

Run it after anything that can bring a new character: tools/compile_game.py,
tools/build_data.py, or new text in js/i18n/. tests/fonts.test.js names any
character the fonts miss. The same input always makes the same files, and a
file's name has a hash of what's in it, so browsers may keep it for good.

The fonts are variable (TrueType outlines): one file per slice holds every
weight. The sources are pinned and downloaded once, about 100 MB, into
tools/sources/. They're under the SIL Open Font License 1.1 (fonts/OFL.txt,
data/ATTRIBUTION.md). "Noto" is a trademark, so ours have their own names.
"""
import hashlib
import io
import json
import pathlib
import re
import sys
import unicodedata
import urllib.request
from concurrent.futures import ProcessPoolExecutor

try:
    import brotli  # noqa: F401 (fontTools needs it to write WOFF2)
    from fontTools import subset
    from fontTools.ttLib import TTFont
    from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphCoordinates
    from fontTools.ttLib.tables.ttProgram import Program
    from fontTools.varLib.hvar import add_HVAR
    from fontTools.varLib.models import normalizeLocation, piecewiseLinearMap
    from fontTools.varLib.instancer import instantiateVariableFont
except ImportError:
    sys.exit("Needs fontTools and brotli: pip install fonttools brotli")

HERE = pathlib.Path(__file__).resolve().parent.parent
SOURCES_DIR = HERE / "tools" / "sources"
FONTS_DIR = HERE / "fonts"

NOTO = "https://raw.githubusercontent.com/notofonts/noto-cjk"
GOOGLE_FONTS = "https://raw.githubusercontent.com/google/fonts/f6a4e8a8247cd8382551b8c2926fae6b650df6f0"

# Each family: its source (pinned, checked by its SHA-256), the weights the
# game uses (tokens.js fontWeight; the serif is never lighter than 500, nor
# the sans heavier than 700, as when they came from Google Fonts), and how
# many kanji go in a slice. The serif's are small: an answer needs a few
# kanji from anywhere in the list. The sans shows few kanji in English.
FAMILIES = {
    "serif": {
        "name": "Kanjiru Serif", "file": "NotoSerifCJKjp-VF-2.003.ttf", "weights": (500, 900), "slice": 32,
        "url": f"{NOTO}/Serif2.003/Serif/Variable/TTF/NotoSerifCJKjp-VF.ttf",
        "sha256": "c2ff7cffb6ef75193d4406b030eab5aa6503c48004acec6b040327e2fe1e9e51",
    },
    "sans": {
        "name": "Kanjiru Sans", "file": "NotoSansCJKjp-VF-2.004.ttf", "weights": (400, 700), "slice": 96,
        "url": f"{NOTO}/Sans2.004/Sans/Variable/TTF/NotoSansCJKjp-VF.ttf",
        "sha256": "240c9b83bf7b386edbae39995ae7e068ed4583f484d92e4a74c34158b5f27b1a",
    },
    "brush": {
        "name": "Kanjiru Brush", "file": "YujiSyuku-Regular-3.002.ttf", "weights": None, "slice": 48,
        "url": f"{GOOGLE_FONTS}/ofl/yujisyuku/YujiSyuku-Regular.ttf",
        "sha256": "82728ebafc8c97391e2dab633414a806f344b8e4e2227d307179f07b548fca61",
    },
}

# The kanji the play page shows: the brand, the modes' names and badges, How
# to play's example and the language picker. A slice of their own, so a first
# visit doesn't fetch the slices they'd be in.
HOME = {"serif": "漢逆四字熟語時間口日寸木月本遊", "sans": "言語"}

# Parts cut from a kanji that has them, so they look as they do in it (龶 is
# the top of 青): the kanji, which of its outlines are the part (numbered in
# the font's order), and the weight they're taken from at KEY_WEIGHT. No Noto
# has 𢆉. The full Noto has the other four, but drawn for other uses: its 㐄
# leans, unlike 降's, and its 龶 sits high on a key. 㐄 is small in 降, so it's
# scaled up from a lighter weight, which keeps its strokes as thick as the
# other keys'. The game never shows a part in the sans, which has all but 𢆉.
CUT = {
    "serif": {
        "龵": {"from": "看", "outlines": [0, 1, 6, 7]},
        "龶": {"from": "青", "outlines": [3, 4, 5, 6]},
        "㐄": {"from": "降", "outlines": [4, 5, 6, 7], "weight": 450},
        "业": {"from": "並", "outlines": [1, 2, 5, 6, 7]},
        "𢆉": {"from": "幸", "outlines": [0, 2, 3, 5, 7]},
    },
    "sans": {
        "𢆉": {"from": "幸", "outlines": [2, 3, 5, 6, 7]},
    },
}
# Where a cut part goes in the em (1000 units): its longer side EXTENT, no
# more than MAX_SCALE times its size in the kanji, centred on the ideographic
# centre, like the font's own parts (扌 士). KEY_WEIGHT is the keys' weight.
EXTENT, MAX_SCALE, CENTRE, KEY_WEIGHT = 900, 1.5, (500, 380), 700

# What the browser may use from the fonts' layout tables: kerning, the forms
# for vertical text, and half-width punctuation where two marks meet.
FEATURES = ["ccmp", "liga", "calt", "kern", "mark", "vert", "halt"]

# The only kana set vertically (the label on the omikuji's box), which keep
# their vertical forms: all of kana's would double the size of its slice.
VERTICAL = "おみくじ"

LATIN_END = 0x2E80   # below it: Latin, punctuation, arrows; from it: Japanese


def is_kana(c):
    """Kana and Japanese punctuation: 々 and 〇 go with the kanji."""
    return (0x3000 <= ord(c) <= 0x30FF or 0xFF00 <= ord(c) <= 0xFFEF) and c not in "々〇"


def shown(c):
    """A character a font can draw: not a space, a control or a selector."""
    return unicodedata.category(c)[0] not in "CZ" and not 0xFE00 <= ord(c) <= 0xFE0F


def read(path):
    return (HERE / path).read_text(encoding="utf-8")


def characters():
    """What the game can show: (every character, the parts' glyphs, the
    answers' kanji, how often each kanji shows, the kanji in the order the
    Japanese interface text first uses them)."""
    texts = [read("index.html"), read("app.js"), read("data/parts.json"), read("data/game/kanji.json")]
    texts += [p.read_text(encoding="utf-8") for p in sorted((HERE / "js").rglob("*.js"))]
    game = json.loads(read("data/game/answers.json"))
    lists = [game] + [json.loads(read(f"data/game/{f['file']}")) for f in game["files"].values()]
    texts += [json.dumps(x, ensure_ascii=False) for x in lists]
    answers, count = set(), {}
    for x in lists:
        words = [w for v in x["answers"].values() for w in v] if isinstance(x["answers"], dict) else x["answers"]
        meanings = "".join(m for lang in x["meanings"].values() for m in lang.values())
        for c in "".join(words) + meanings:
            count[c] = count.get(c, 0) + 1
        answers.update("".join(words))
    everything = {c for c in "".join(texts) if shown(c)}
    everything |= {chr(n) for n in (*range(0x21, 0x7F), *range(0xA1, 0x100), *range(0x3041, 0x3097), *range(0x3099, 0x3100))}
    everything |= {" ", "\u00a0", "\u3000"}
    parts = {c for t in json.loads(read("data/parts.json"))["tiles"] for f in t["forms"] for c in f["glyph"]}
    return everything, parts, answers, count, list(dict.fromkeys(read("js/i18n/ja.js")))


def slices(family, have):
    """{slice name: its characters}, of the characters the font has."""
    everything, parts, answers, count, ui = characters()
    freq = {k: v[2] or 9999 for k, v in json.loads(read("data/game/kanji.json"))["kanji"].items()}
    if family == "brush":
        # Only the album's words, so only the answers' kanji.
        kanji = sorted(answers, key=lambda c: (-count[c], freq.get(c, 9999), c))
        out = {}
    else:
        out = {"latin": {c for c in everything if ord(c) < LATIN_END and c not in parts},
               "kana": {c for c in everything if is_kana(c) and c not in parts},
               "home": set(HOME[family])}
        if family == "serif":
            # The keyboard: parts that are kanji too, which words use, apart from the rest.
            out["parts-kanji"] = {c for c in parts if c in freq} - out["home"]
            out["parts"] = parts - out["parts-kanji"] - out["home"]
        rest = everything - set().union(*out.values())
        # The sans: the interface's kanji first, those of one page together.
        place = {c: i for i, c in enumerate(ui)} if family == "sans" else {}
        # Then the kanji shown most, so common ones share slices.
        kanji = sorted(rest, key=lambda c: (place.get(c, 9999), -count.get(c, 0), freq.get(c, 9999), c))
    kanji = [c for c in kanji if ord(c) in have]
    size = FAMILIES[family]["slice"]
    for i in range(0, len(kanji), size):
        out[f"k{i // size + 1:02}"] = set(kanji[i:i + size])
    return {name: sorted(c for c in chars if ord(c) in have) for name, chars in out.items()}


def source(family):
    """The family's source font, downloaded once and checked."""
    f = FAMILIES[family]
    path = SOURCES_DIR / f["file"]
    if not path.exists():
        print(f"Downloading {f['url']}", flush=True)
        SOURCES_DIR.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(f["url"], timeout=300) as r:
            data = r.read()
        if hashlib.sha256(data).hexdigest() != f["sha256"]:
            raise SystemExit(f"{f['file']}: not the pinned file (SHA-256 {hashlib.sha256(data).hexdigest()})")
        path.write_bytes(data)
    return path


def keep(font, chars):
    """Cut the font down to these characters."""
    o = subset.Options()
    o.layout_features = FEATURES
    o.name_IDs = ["*"]
    o.notdef_outline = True
    o.hinting = False
    o.drop_tables += ["BASE", "DSIG", "STAT", "MVAR"]
    s = subset.Subsetter(o)
    s.populate(unicodes=[ord(c) for c in chars])
    s.subset(font)


def vertical_only(font, chars):
    """Keep the vertical forms of these characters only."""
    if "GSUB" not in font:
        return
    cmap, gsub = font.getBestCmap(), font["GSUB"].table
    glyphs = {cmap[ord(c)] for c in chars if ord(c) in cmap}
    for record in gsub.FeatureList.FeatureRecord:
        if record.FeatureTag != "vert":
            continue
        for i in record.Feature.LookupListIndex:
            for table in gsub.LookupList.Lookup[i].SubTable:
                table = getattr(table, "ExtSubTable", table)
                table.mapping = {a: b for a, b in table.mapping.items() if a in glyphs}


def axis_at(font, weight):
    """Where a weight is on the font's axis, 0 to 1."""
    axis = font["fvar"].axes[0]
    n = normalizeLocation({"wght": weight}, {"wght": (axis.minValue, axis.defaultValue, axis.maxValue)})["wght"]
    return piecewiseLinearMap(n, font["avar"].segments["wght"])


def add_part(font, part, spec):
    """Draw a part from some of a kanji's outlines, at every weight, in place
    of the font's own if it has one."""
    cmap, glyf, gvar = font.getBestCmap(), font["glyf"], font["gvar"]
    host = cmap[ord(spec["from"])]
    coords, ends, flags = glyf[host].getCoordinates(glyf)
    if max(spec["outlines"]) >= len(ends):
        raise SystemExit(f"{part}: {spec['from']} has only {len(ends)} outlines")
    variations = gvar.variations[host]
    if len(variations) != 1 or None in variations[0].coordinates:
        raise SystemExit(f"{part}: {spec['from']} varies in a way add_part doesn't read")
    deltas = variations[0].coordinates
    starts = [0] + [e + 1 for e in ends[:-1]]
    contours = [range(starts[i], ends[i] + 1) for i in spec["outlines"]]
    picked = [p for contour in contours for p in contour]

    def at(n):   # the picked points where the weight axis is at n (0 to 1)
        return [(coords[p][0] + n * deltas[p][0], coords[p][1] + n * deltas[p][1]) for p in picked]

    # Its size and place are the keys' (KEY_WEIGHT), from the kanji's weight
    # there. A part scaled up by s would be s times as heavy, so it follows
    # the axis at 1/s of the speed: its strokes thicken like any other's.
    here, there = axis_at(font, KEY_WEIGHT), axis_at(font, spec.get("weight", KEY_WEIGHT))
    xs, ys = zip(*at(there))
    scale = min(MAX_SCALE, EXTENT / max(max(xs) - min(xs), max(ys) - min(ys)))
    dx = CENTRE[0] - scale * (min(xs) + max(xs)) / 2
    dy = CENTRE[1] - scale * (min(ys) + max(ys)) / 2

    glyph = Glyph()
    glyph.numberOfContours = len(contours)
    glyph.coordinates = GlyphCoordinates([(round(x * scale + dx), round(y * scale + dy)) for x, y in at(there - here / scale)])
    glyph.flags = type(flags)(flags[p] for p in picked)
    glyph.endPtsOfContours = [sum(map(len, contours[:i + 1])) - 1 for i in range(len(contours))]
    glyph.program = Program()
    glyph.program.fromBytecode(b"")
    name = f"part{ord(part):X}"
    font.setGlyphOrder(font.getGlyphOrder() + [name])
    glyf.glyphs[name] = glyph
    glyf.glyphOrder = font.getGlyphOrder()
    glyph.recalcBounds(glyf)
    font["maxp"].numGlyphs = len(font.getGlyphOrder())
    font["hmtx"].metrics[name] = (font["hmtx"].metrics[host][0], glyph.xMin)
    if "vmtx" in font:
        font["vmtx"].metrics[name] = font["vmtx"].metrics[host]
    gvar.variations[name] = [type(variations[0])(dict(variations[0].axes), [deltas[p] for p in picked] + deltas[len(coords):])]
    for table in font["cmap"].tables:
        if table.format == 12 or table.format == 4 and ord(part) < 0x10000:
            table.cmap[ord(part)] = name


def rename(font, family):
    """Our own name, with the copyright and the licence kept."""
    f, names = FAMILIES[family], font["name"]
    copyright_, version = names.getDebugName(0), names.getDebugName(5)
    names.names = []
    ps = f["name"].replace(" ", "")
    for i, text in {0: copyright_, 1: f["name"], 2: "Regular", 3: f"{ps} {version}", 4: f["name"], 5: version,
                    6: ps, 14: "https://openfontlicense.org", 256: "Weight"}.items():
        names.setName(text, i, 3, 1, 0x409)
    if "fvar" in font:
        font["fvar"].instances = []
        font["fvar"].axes[0].axisNameID = 256


def base(family):
    """The family with every character it may need, its weights and its name:
    small enough to cut the slices from quickly. Returns the font's bytes."""
    font = TTFont(source(family), recalcTimestamp=False)
    vertical_only(font, VERTICAL)
    keep(font, characters()[0])
    if FAMILIES[family]["weights"]:
        low, high = FAMILIES[family]["weights"]
        for part, spec in CUT[family].items():
            add_part(font, part, spec)
        del font["HVAR"]
        add_HVAR(font)   # the widths' own table again, with the added parts
        font = instantiateVariableFont(font, {"wght": (low, low, high)})
    rename(font, family)
    out = io.BytesIO()
    font.save(out)
    return out.getvalue()


def cut_slice(job):
    data, family, name, chars = job
    font = TTFont(io.BytesIO(data), recalcTimestamp=False)
    keep(font, chars)
    font.flavor = "woff2"
    out = io.BytesIO()
    font.save(out)
    data = out.getvalue()
    return family, name, chars, f"{family}-{name}.{hashlib.sha256(data).hexdigest()[:8]}.woff2", data


def ranges(chars):
    """A unicode-range: U+41-5A, U+61."""
    runs = []
    for n in sorted(map(ord, chars)):
        if runs and runs[-1][1] == n - 1:
            runs[-1][1] = n
        else:
            runs.append([n, n])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in runs)


def face(family, chars, file):
    f = FAMILIES[family]
    weight = " ".join(map(str, f["weights"])) if f["weights"] else "400"
    return (f'@font-face{{font-family:"{f["name"]}";font-weight:{weight};font-display:swap;'
            f'src:url({file})format("woff2");unicode-range:{ranges(chars)}}}')


def main():
    with ProcessPoolExecutor(len(FAMILIES)) as pool:
        bases = dict(zip(FAMILIES, pool.map(base, FAMILIES)))
    jobs = []
    everything = characters()[0]
    for family, data in bases.items():
        have = set(TTFont(io.BytesIO(data)).getBestCmap())
        if family != "brush":
            missing = sorted(c for c in everything if ord(c) not in have)
            print(f"{family}: no glyph for {len(missing)}: {''.join(missing)}")
        jobs += [(data, family, name, chars) for name, chars in slices(family, have).items() if chars]
    with ProcessPoolExecutor(6) as pool:
        made = list(pool.map(cut_slice, jobs))

    FONTS_DIR.mkdir(exist_ok=True)
    names = {file for *_, file, _ in made}
    # Only this script's own files: <family>-<slice>.<hash>.woff2.
    for old in FONTS_DIR.glob("*.woff2"):
        if old.name not in names and re.fullmatch(rf"({'|'.join(FAMILIES)})-[\w-]+\.[0-9a-f]{{8}}\.woff2", old.name):
            old.unlink()
    for *_, file, data in made:
        path = FONTS_DIR / file
        if not path.exists() or path.read_bytes() != data:
            path.write_bytes(data)
    css = ["/* The game's fonts, written by tools/make_fonts.py: run it, don't edit this.",
           "   Noto Serif CJK JP, Noto Sans CJK JP and Yuji Syuku, cut to the game's",
           "   characters and renamed, under the SIL Open Font License 1.1 (OFL.txt). */"]
    css += [face(family, chars, file) for family, _name, chars, file, _data in made]
    (FONTS_DIR / "fonts.css").write_text("\n".join(css) + "\n", encoding="utf-8", newline="\n")
    for family in FAMILIES:
        mine = [(name, len(chars), len(data)) for fam, name, chars, _file, data in made if fam == family]
        print(f"{family}: {len(mine)} files, {sum(n for _, n, _ in mine)} characters, {sum(b for *_, b in mine):,} bytes")
        print("  " + "  ".join(f"{name} {n}/{b // 1024}K" for name, n, b in mine))


if __name__ == "__main__":
    main()
