# tools

## build_data.py

Builds `data/candidates.json` (the Kanjiru answers, with each kanji's info and parts) and `data/parts.json` (the parts palette).

1. Downloads the sources into `tools/sources/`: KANJIDIC2, KanjiVG, JMdict (common words), and Jonathan Waller's JLPT vocab and kanji lists. It also reads `fonts/fonts.css`, to see which glyphs the game's fonts have. A file that is already there is reused. Credits and versions are in `data/ATTRIBUTION.md`.
   Waller's kanji lists leave out a few common kanji (分, 無, 的), so `data/jlpt-kanji-added.json` adds their levels by hand, each with a `why`; the build stops if Waller lists one of them. See `data/ATTRIBUTION.md`, "Gaps".
2. Splits every jōyō kanji into palette tiles (see "Parts" below), using `data/parts-overrides.json` where a hand fix exists.
3. Writes `data/candidates.json`:
   - `kanji`: every jōyō kanji with strokes, grade, JLPT level, frequency, meanings, readings, `parts`, `atomic` (it is a tile itself) and `override` (its parts come from the overrides file).
   - `parts`: a list of `{el, pos}` in stroke order. `el` is the tile, `pos` is where it sits in the whole kanji, and `form` is added when the glyph shown differs from the tile (氵 for 水).
   - `words`: every N5 to N3 kanji that isn't a tile itself, plus the common JMdict words of 2 to 4 kanji that use only N5 to N3 kanji.
4. Writes `data/parts.json`: `tiles`, each with `id`, `strokes`, `uses` (jōyō kanji containing it) and `forms`. Each form has a `glyph`, its own `strokes` and `uses`, `jis: false` when it's not in JIS X 0213, and `font: false` when the game's own fonts lack it (see make_fonts.py below; none do now), with `svg`: KanjiVG's strokes to draw instead (`viewBox` and `paths`; stroke them, no fill). The game loads its fonts on every device, so only glyphs they lack are drawn (`DRAW_NON_JIS` brings back drawings for glyphs outside JIS X 0213).
5. Prints a summary: the palette, parts per kanji, positions, single strokes, atomic answers, look-alike kanji, hand overrides, the kanji flagged on the review page (from `data/review.json`, read only), counts per length, and run time.

Python 3.10 or later, standard library only. Run it from the project folder (`-X utf8` lets Windows print the kanji in the summary):

```
python -I -X utf8 tools/build_data.py
```

The first run downloads about 17 MB and takes about 15 seconds. Later runs use the saved files and take about 5 seconds.

### Parts only

KANJIDIC2 (edrdg.org) and the Internet Archive aren't reachable everywhere. To redo just the part breakdowns, after changing the palette, the rules below or `data/parts-overrides.json`:

```
python -I -X utf8 tools/build_data.py --parts-only
```

- It reads each kanji's info (strokes, grade, JLPT level, frequency, meanings, readings) and the words from the `data/candidates.json` already there, so it needs a full build to have run once.
- It downloads only KanjiVG (GitHub), or reuses it from `tools/sources/`.
- It recomputes every kanji's `parts`, `atomic` and `override`, rewrites `data/parts.json`, and rewrites `data/candidates.json` with everything else as it was. One-kanji words are listed again from the JLPT levels, so a kanji that becomes a tile leaves the answers, as in a full build.
- The summary ends with how many kanji changed parts against the file it replaced.

Then run `tools/compile_game.py` as usual. The full build works as before.

### Changing what it builds

The settings are constants at the top of the script:

- `MAX_LENGTH = 4`: the longest word, in kanji.
- `MAX_JLPT_LEVEL = 3`: the hardest JLPT level allowed. 3 means N5, N4 and N3; 2 adds N2.
- `MAX_GLOSSES = 3`: English glosses kept per word.
- `REQUIRE_COMMON = True`: keep only spellings JMdict marks common, or that Waller lists. This drops about 430 rare alternate spellings, such as 学文 for 学問.
- `PALETTE`: the tiles players tap. Adding or removing one changes every breakdown that uses it.
- `VARIANT_FORMS`: other glyphs a tile covers (氵 and 氺 for 水, 𠆢 for 人, 丷 for 八). They score as the tile.
- `DRAWN_AS`: for a KanjiVG element, the glyph its stroke types draw (八 written ㇔ ㇒ is 丷; 人 written ㇒ ㇟ is 匕). A form of the same tile only changes what is shown; a glyph of another tile makes the part that tile.
- `ROOF_WIDTH = 0.85`: 人 on top, at least this wide against what it covers, shows as the roof 𠆢.
- `CLOSED_SELF_IN`: elements whose 己 is drawn closed, so it shows as 巳 (包, 港's 巷, 選's 巽, 遷).
- `COMPONENT_SPLITS`: KanjiVG elements that aren't tiles, split into tiles by stroke counts (开 = 一 + 廾, 劵 = 𠔉 + 力).
- `LOOKALIKES`: KanjiVG element names drawn the same as a palette glyph (⻌ is 辶, 彐 is ヨ, 龹 is 𠔉).
- `STROKE_PARTS`: the single-stroke tile for each KanjiVG stroke type.
- `STROKE_PATTERNS`: loose strokes that draw a tile (㇒ + ㇐ crossing is ナ, ㇔ + ㇒ is 丷).
- `KEEP_ATOMIC_ANSWERS = False`: a one-kanji answer that is a tile itself (金) leaves the answers. True keeps it.
- `SIDE_THRESHOLD`, `INSIDE_TOLERANCE`, `INSIDE_SHARE`: the geometry tests for positions.

### Parts

The rules, in order:

1. **A kanji that is a tile** (金, 車, 雨) is one part, `whole`.
2. **Cut at the highest tile:** walk KanjiVG's component tree and stop at the first group whose glyph is a tile or one of its forms. 語 = 言 + 五 + 口.
   - A group named as a tile but holding more than twice its strokes is misnamed and looked into: KanjiVG names 望's top 亡, though it holds 亡 and 月.
   - An element in `COMPONENT_SPLITS` splits by its recipe, wherever it appears: 開 = 門 + 一 + 廾, not 門 + 干 + 干.
3. **What a part shows:** KanjiVG names parts by where they come from. The strokes decide the glyph (`DRAWN_AS`): 会's roof shows as 𠆢 (`ROOF_WIDTH`), 前's top as 丷, 物's left as 牜, 路's left as ⻊, 答's top as ⺮, 包's inside as 巳 (`CLOSED_SELF_IN`). Some shapes belong to another tile: 渇's 人 is drawn as 匕, 領's 卩 as マ, 確's 宀 as 冖. Display forms score as their tile (氵 for 水).
4. **Loose strokes:** strokes outside every tile become a tile from `STROKE_PATTERNS` (先's top is ⺧, 喜's ㇔ ㇒ is 丷), or else one single-stroke tile each (本 = 木 + 一). A pattern can start at any stroke of a run, longest first, except ナ and 𠂉, which need the run to themselves. A group KanjiVG names keeps its name: 壬's strokes run like ⺧ but stay strokes.
5. **Split elements** (KanjiVG's `kvg:part`, such as 衣 around 里 in 裏) are joined into one part. A piece whose partner went into another tile still counts if it has more than half the tile's strokes (業's 羊); otherwise it splits further (主 = 丶 + 王).
6. **Positions:** the kanji's first split decides, so 語's 五 and 口 are both `right`. An enclosure (KanjiVG's kamae, tare, nyo, or a split element with something inside) is `outer`, and a group with 75% of its outline inside it is `inner`. Otherwise KanjiVG's position is used, and where it has none, the groups' centres are compared (`none` when they overlap, as in 中).
7. **Hand fixes** in `data/parts-overrides.json` replace the result for that kanji.

The full audit of the palette and the breakdowns, with every tile's Kangxi radical, is `docs/PARTS-AUDIT.md`.

### Hand fixes: data/parts-overrides.json

For kanji the rules get wrong. Each entry lists the parts in stroke order as `[glyph, position]`, with a `why`:

```json
"万": { "parts": [["一", "top"], ["力", "bottom"]], "why": "..." }
```

- **Glyphs:** palette tiles or their forms. The build stops on anything else.
- **Positions:** left, right, top, bottom, outer, inner, whole or none.
- **Stroke numbers:** a glyph found nowhere else needs its KanjiVG stroke numbers, counting from 1, for its stroke count and, if the fonts may lack it, its drawing: `["卌", "top", [3, 4, 5, 6, 7]]`, `["乑", "bottom", [7, 8, 9, 10, 11, 12]]`.

To find what needs fixing, flag kanji on the parts check page (`review/parts.html`); the next build lists them.

## compile_game.py

Writes the slim files the game loads, into `data/game/` (they deploy; `candidates.json` doesn't):

- `kanji.json`: every jōyō kanji as a row of `fields`: strokes, JLPT level, frequency, up to 3 meanings (KANJIDIC's "radical (no. …)" labels dropped), on and kun readings, and parts as `[tile, position]` or `[tile, position, form]`. About 280 KB, 82 KB gzipped.
- `answers.json`: the daily schedule. `epoch` is the date of puzzle 1, `answers` lists each mode's answers in daily order (one list per `LISTS` entry), and `words` gives each answer of 2+ kanji its `[reading, meanings]`. One entry per line, so schedule changes diff cleanly.

```
python -I -X utf8 tools/compile_game.py
```

- **Answers are Keep words only,** from `data/review.json` (read, never written). With no Keep words every list is empty, and the summary says so. Use `--review PATH` to read another file, such as the main folder's when running from a worktree.
- **Left out:** one-kanji look-alikes (未 末 押 招: same parts in the same places as another kanji), and Keep words that are no longer candidates. The summary lists both.
- **Loose strokes:** a `LISTS` rule with `without` leaves out words with any of those tiles as a part. `main` leaves out the loose single strokes 丨 丶 丿 乙 亅 (`LOOSE_STROKES`; 一 is a real part and stays), since a cell holding one is close to guesswork. The words stay Keep, and come back on the next compile once `data/parts-overrides.json` fixes their kanji. The summary counts them, and lists any already-played day whose answer is now left out (in a list with a daily, it keeps its slot).
- **Stable order:** answers for days already played, up to tomorrow, never move. Every later day is shuffled again from a fixed seed, so newly kept words mix in evenly. A word cut after its day is listed but stays in its slot.
- **The summary** shows each list's answer count against the 365 a year of dailies needs.
- **The idiom list** (`idiom`, step 10.4a): a `LISTS` rule with `source: "idioms"` takes the idioms marked Keep on `review/idioms.html` (`data/review.json` `idioms`) from `data/idioms.json`, not the words. A word's Keep never makes an idiom, and an idiom's decision never touches `main`. A rule with no `parts` takes any number of parts (idioms have 4 to 19). The meanings come from `data/idioms-hand.json` (`--idioms-hand`): its English replaces JMdict's in `words`, its Japanese goes in `meanings.ja`. Pass `--today` the date of the last compile, so adding idioms never reshuffles `main`. Until the idiom mode plays it (step 10.4) the list has `ship: False`: it's built and counted in the summary, but left out of `answers.json`.
- **Hand data** (`HAND_FILES`, native audit 2026-11-12): `data/meanings-en.json` replaces the dictionary's English for an answer (a kanji's in `kanji.json`, a word's in `answers.json` `words`); `data/one-kanji.json` replaces a one-kanji answer's readings with the jōyō table's and gives a stem its word (選 → 選ぶ, `answers.json` `forms`). Keys starting with `_` are notes. The summary names any one-kanji answer with no readings written, and a test fails on one.

Settings at the top:

- `EPOCH = "2026-11-01"`: the date of puzzle 1. No mode has a daily now, so it's unused; if one comes back, set it to launch day, then never change it. A new epoch unlocks every day.
- `SHUFFLE_SEED`: changing it reorders every day not yet played.
- `LOCK_AHEAD_DAYS = 1`: days past today that are locked too, for time zones ahead of this computer.
- `LISTS` `daily`: whether a mode plays the list as a daily. Only then are days already played locked; `main` has none (`daily: False`), so every answer meets its rules.
- `ALLOW_LOOKALIKE_ANSWERS = False`: True keeps the look-alikes as answers.
- `MAX_KANJI_MEANINGS = 3`.

Tests, on small made-up data: `python -I -X utf8 -m unittest discover -s tools`. `test_compile_game.py` covers this script; `test_build_data.py` covers the part rules (`DRAWN_AS`, the roof, `COMPONENT_SPLITS`, misnamed groups, loose-stroke patterns) and `--parts-only`, on a made-up KanjiVG.

### Review pages

`review/` is for checking the data locally, under PHP's built-in server. It never deploys.

- `index.html`: Keep, Maybe or Cut each word, and flag kanji whose parts look wrong.
- `idioms.html`: Keep, Maybe or Cut each 四字熟語 candidate (`data/idioms.json`), beside the native reader's suggestion and meanings from `data/idioms-hand.json` (`docs/IDIOM-AUDIT.md`). It opens on the suggested keeps still pending; a button takes the suggestion for every pending idiom on the page. Saved to `data/review.json` `idioms`.
- `parts.html`: the palette, every kanji's breakdown, and filters for flagged, hand-fixed, single-stroke and look-alike kanji. It also tests which palette glyphs this device's own fonts lack, so open it on a phone to check iOS or Android.

All three save to `data/review.json` through `review.php`, which keeps the other pages' keys as they were.

### Updating a source

Source versions are pinned in the script (`KANJIVG_RELEASE`, `JMDICT_RELEASE`, `JLPT_VOCAB_RELEASE`, `WALLER_KANJI_SNAPSHOTS`). To move to a newer release, change the constant, delete the old file from `tools/sources/`, rerun, and update `data/ATTRIBUTION.md`. KANJIDIC2 has no versioned address: delete `tools/sources/kanjidic2.xml.gz` to fetch the current one.

`tools/sources/` is not committed.

## build_idioms.py

Writes `data/idioms.json`, the 四字熟語 candidates for the idiom mode (step 10.4), from the full JMdict: the common-words file has only 50 of them.

```
python -I -X utf8 tools/build_idioms.py
```

- **Source:** `jmdict-eng-<JMDICT_RELEASE>.json.zip`, the full English JMdict of the same jmdict-simplified release as `build_data.py`'s (about 12 MB, downloaded once into `tools/sources/`). Jōyō is KANJIDIC grades 1 to 8, read from `data/candidates.json`, so run `build_data.py` first.
- **An idiom** is an entry with a sense tagged `yoji` and a spelling of four jōyō kanji (々 counts as the kanji before it). Spellings tagged rare, irregular, outdated or search-only (`sK rK iK io oK`) are skipped; the first spelling left is the idiom. Ateji (`ateji`) are kept but flagged, for the review.
- **Each idiom:** `word`, `kanji` (when it has 々, written out), `reading`, up to 3 glosses (`yoji` senses first), `jmdict`, `common` (any spelling), `jlpt` (the hardest kanji's level, null when one is on no list), `parts` (from `candidates.json`), `ateji`.
- **The summary** counts entries tagged `yoji`, those with no jōyō spelling, and the idioms by hardest kanji. On the 2026-11-02 JMdict: 1,840 tagged, 426 with no jōyō spelling, 1,414 idioms.
- **The native reader's pass** is `data/idioms-hand.json`, written by hand (`docs/IDIOM-AUDIT.md`): `keep`, each suggested keep's meanings, and `cut`, each suggested cut's reason. Rebuilding `idioms.json` never touches it; the test in `test_compile_game.py` names any idiom in it that's no longer a candidate.

Tests: `test_build_idioms.py`, on a made-up JMdict, plus a check of the real file when it's there.

## make_fonts.py

Makes the game's own fonts (step 9.4): `fonts/*.woff2` and `fonts/fonts.css`, which names them.

```
pip install fonttools brotli
python -X utf8 tools/make_fonts.py
```

- **When to run it:** when `tests/fonts.test.js` names a character the fonts miss, which `compile_game.py`, `build_data.py` or new text in `js/i18n/` can bring. Commit `fonts/`. It takes about 15 seconds, and the same input always makes the same files.
- **Sources:** the variable Noto Serif CJK JP 2.003 and Noto Sans CJK JP 2.004, and Yuji Syuku 3.002, pinned and checked by their SHA-256 (`FAMILIES`), downloaded once into `tools/sources/` (about 100 MB). Versions and licences are in `data/ATTRIBUTION.md`.
- **Slices:** each font is cut to the characters the game can show, then split (Latin, kana, the parts, then kanji by how often they show), so a page downloads only the slices it uses. `HOME` is what the play page shows, in a slice of its own. Each file holds every weight, and its name has a hash of what's in it, so browsers may keep it for good.
- **Parts:** 龵 龶 㐄 业 𢆉 are cut from kanji that have them (看 青 降 並 幸; `CUT`: which outlines, and from which weight), so they match the font on the keys. No Noto has 𢆉; the full Noto's own 㐄 leans and its 龶 sits high.
- **Python:** it needs fontTools and brotli, so run it without `-I` if they're a user install. The game and the tests need neither.

## make_images.py

Draws the home-screen icons and the link-preview image into `icons/`, from the favicon's design (a vermilion seal with a white 漢):

```
python -I -X utf8 tools/make_images.py [--serif PATH] [--sans PATH]
```

It needs Pillow and the Noto Serif JP and Noto Sans JP variable fonts (Windows has both in `C:/Windows/Fonts`). Run it after changing the favicon, the brand colour or the share text, and commit the PNGs. The site keeps images for 30 days, so a changed image needs a new file name, in `manifest.webmanifest` and `index.html` too.

## ship_art.py

Copies the album's art from `review/` (dev-only, never deployed) into `art/`, which deploys (step 10.3):

- the scenery set the album ships, `review/album-art/sumi-e-transparent/parts/` → `art/scenery/sumi-e/`, with `set.json` (the pieces' anchors, and `v`, a hash the page adds to each image's URL, since the server keeps images 30 days);
- the scroll's four brocades, recoloured from the set's brocade tile (its green ground takes each brocade's colour, its gold flowers stay): `art/scenery/brocade-<id>.webp`;
- the Daruma's layers from `review/mascot-art/parts/` as WebP, with their sizes and anchors and the Tune editor's placing (`tuning.json`): `art/daruma/`, `daruma.json`.

Run it after a set is cut again or the Daruma is tuned again. Needs Pillow (where it's a user install, leave out `-I`):

```
python3 -X utf8 tools/ship_art.py
```

## build_strokes.py

Writes `data/strokes/<code point in hex>.json`: every answer kanji's strokes from the pinned KanjiVG release (in `tools/sources/`), in order, with KanjiVG's stroke numbers, for the stroke order on the album's word cards. Run it after `compile_game.py` adds answers (`tests/strokes.test.js` fails until it has). Standard library only:

```
python3 -I -X utf8 tools/build_strokes.py
```
