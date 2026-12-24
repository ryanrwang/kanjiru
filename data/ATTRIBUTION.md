# Data sources and licences

`data/candidates.json` and `data/parts.json` are built by `tools/build_data.py` from the sources below, and `data/idioms.json` by `tools/build_idioms.py` from the full JMdict. Each one is credited here with the exact version used. The script also writes this list into `meta.sources` of `candidates.json`.

Because they adapt CC BY-SA material, both files are shared under **CC BY-SA 4.0** (<https://creativecommons.org/licenses/by-sa/4.0/>). KanjiVG's CC BY-SA 3.0 lets adaptations use a later version of the same licence.

## KANJIDIC2

- **By:** Electronic Dictionary Research and Development Group (EDRDG), Monash University
- **URL:** <https://www.edrdg.org/kanjidic/kanjidic2.xml.gz> (project page: <https://www.edrdg.org/wiki/index.php/KANJIDIC_Project>)
- **Version:** database version 2026-311, file created 2026-11-07 (KANJIDIC2 has no numbered releases; the file is rebuilt daily)
- **Licence:** Creative Commons Attribution-ShareAlike 4.0, under the EDRDG licence terms: <https://www.edrdg.org/edrdg/licence.html>
- **Used for:** the list of jōyō kanji (grades 1 to 8), and each kanji's stroke count, grade, frequency rank, English meanings, on readings and kun readings.

## KanjiVG

- **By:** Ulrich Apel and the KanjiVG contributors
- **URL:** <https://github.com/KanjiVG/kanjivg/releases/download/r20260714/kanjivg-20260714-main.zip> (project: <https://kanjivg.tagaini.net>)
- **Version:** release r20260714 (14 July 2026), the `main` zip (non-variant SVG files only)
- **Licence:** Creative Commons Attribution-ShareAlike 3.0: <https://creativecommons.org/licenses/by-sa/3.0/>
- **Used for:** each kanji's component tree (`kvg:element`, `kvg:position`, `kvg:part`, `kvg:number`) and its strokes (`kvg:type` and the paths), which give the `parts` and their positions. The stroke paths are also copied into `data/parts.json` as `svg`, to draw any part the game's fonts lack (none now), and, for every answer kanji, into `data/strokes/` with KanjiVG's stroke numbers (`tools/build_strokes.py`, step 10.3), for the stroke order on the album's word cards. `data/strokes/` is shared under CC BY-SA 4.0 too.

## JMdict (via jmdict-simplified)

- **By:** JMdict is by EDRDG. The JSON conversion is by Dmitry Shpika (scriptin) in jmdict-simplified.
- **URL:** <https://github.com/scriptin/jmdict-simplified/releases/download/3.6.2%2B20261102210542/jmdict-eng-common-3.6.2%2B20261102210542.json.zip> (JMdict project page: <https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project>)
- **Version:** jmdict-simplified 3.6.2+20261102210542, built from JMdict dated 2026-11-02. File `jmdict-eng-common`: English glosses, only entries with a common form.
- **Licence:** Creative Commons Attribution-ShareAlike 4.0, under the EDRDG licence terms: <https://www.edrdg.org/edrdg/licence.html>
- **Used for:** the 2 to 4 kanji words: spelling, whether that spelling is common, kana reading, up to 3 English glosses and the JMdict entry number.

### The full JMdict, for the idioms

- **URL:** <https://github.com/scriptin/jmdict-simplified/releases/download/3.6.2%2B20261102210542/jmdict-eng-3.6.2%2B20261102210542.json.zip>
- **Version:** the same release as above, jmdict-simplified 3.6.2+20261102210542 (JMdict dated 2026-11-02). File `jmdict-eng`: English glosses, every entry (about 219,000; 11.5 MB zipped), since the common file has only 50 四字熟語.
- **Licence:** Creative Commons Attribution-ShareAlike 4.0, under the EDRDG licence terms, as above.
- **Used for:** `data/idioms.json` (step 10.4a): every entry tagged `yoji` (四字熟語) with a four-kanji spelling in jōyō kanji, with its spelling, kana reading, up to 3 English glosses, whether a spelling is common and the JMdict entry number. The game's idiom list in `data/game/answers.json` carries the reading and the glosses where no hand-written meaning replaces them.

## JLPT vocabulary levels: Jonathan Waller's lists, via yomitan-jlpt-vocab

- **By:** lists by Jonathan Waller (JLPT Resources, tanos.co.uk). JMdict entry numbers added by Stephen Kraus (stephenmk) in yomitan-jlpt-vocab.
- **URL:** `https://raw.githubusercontent.com/stephenmk/yomitan-jlpt-vocab/2025.08.01.0/original_data/n5.csv`, and the same for `n4.csv` and `n3.csv` (repository: <https://github.com/stephenmk/yomitan-jlpt-vocab>)
- **Version:** release 2025.08.01.0 (the CSVs at that tag)
- **Licence:** the repository is CC BY-SA 4.0 (Stephen Kraus). Waller's lists are Creative Commons Attribution ("CC BY"), as above.
- **Used for:** a word's `jlpt` level, set only when that JMdict entry and that spelling are on Waller's N5, N4 or N3 list.

## JLPT kanji levels: Jonathan Waller's lists, via the Internet Archive

- **By:** Jonathan Waller, JLPT Resources (<http://www.tanos.co.uk/jlpt/>)
- **URL:** tanos.co.uk is offline (as of November 2026 its domain has no web address), so the script reads the Internet Archive's copies of the kanji list pages:
  - N5: <https://web.archive.org/web/20200806005029/http://www.tanos.co.uk/jlpt/jlpt5/kanji/>
  - N4: <https://web.archive.org/web/20200716184232/http://www.tanos.co.uk/jlpt/jlpt4/kanji/>
  - N3: <https://web.archive.org/web/20200724122309/http://www.tanos.co.uk/jlpt/jlpt3/kanji/>
  - N2: <https://web.archive.org/web/20200726143733/http://www.tanos.co.uk/jlpt/jlpt2/kanji/>
  - N1: <https://web.archive.org/web/20200731061258/http://www.tanos.co.uk/jlpt/jlpt1/kanji/>
- **Version:** the pages say "Updated: November 21, 2010". The snapshots are from July and August 2020, the last ones the archive holds (later captures are server errors). Counts: N5 79, N4 166, N3 367, N2 367, N1 1232.
- **Licence:** Creative Commons Attribution ("CC BY", no version given). Waller's "Use my data!" page says that everything on the site that isn't for sale is CC BY, with credit to the site: <https://web.archive.org/web/20251114165345/http://www.tanos.co.uk/jlpt/sharing/>
- **Used for:** each kanji's `jlpt` level, and so which kanji can be answers (N5 to N3) and which kanji a word may use.
- **Gaps:** 14 grade 1–6 kanji are on none of his lists: 分 可 孝 無 畑 的 身 里 and the prefecture kanji 岡 埼 栃 茨 阜 阪. This is his data, not the snapshot or the parsing: every capture of the N5 page from 2012 to 2020, his `KanjiList.N5.pdf` and his Mnemosyne deck have the same 79 kanji without 分, and kanji-data (<https://github.com/davidluzgouveia/kanji-data>), which copies his levels, has the same counts and the same gaps. Eight of them get a level by hand (see "Hand edits" below).

## Fonts

The game's fonts (`fonts/`) are made from these by `tools/make_fonts.py`: cut to the characters the game can show, split into slices, and renamed, because "Noto" is a trademark of Google Inc. All are under the SIL Open Font License 1.1; the notices and the licence are in `fonts/OFL.txt`, and the copies are under the same licence.

| Ours | Made from | By | Version |
|---|---|---|---|
| Kanjiru Serif | Noto Serif CJK JP, variable: <https://github.com/notofonts/noto-cjk> | Adobe | 2.003 (tag `Serif2.003`) |
| Kanjiru Sans | Noto Sans CJK JP, variable: <https://github.com/notofonts/noto-cjk> | Adobe | 2.004 (tag `Sans2.004`) |
| Kanjiru Brush | Yuji Syuku: <https://github.com/Kinutafontfactory/Yuji>, from <https://github.com/google/fonts> at commit f6a4e8a | The Yuji Project Authors | 3.002 |

- **Used for:** all the text, and (Kanjiru Brush) the words on the album's scroll. `tools/build_data.py` also reads `fonts/fonts.css`, to know which palette glyphs the fonts can draw.
- **Parts cut from kanji:** 龵 龶 㐄 业 𢆉 in our fonts are outlines of 看 青 降 並 幸 (㐄 from a lighter weight, scaled up), so they match the font on the keys.
- **The coin:** the points' coin (`js/coin.js`) carries the outline of 金 from Noto Serif JP Black (weight 900, Google Fonts' v34), under the same licence, so it looks the same before the fonts load.

## Hand edits

Some dictionary data is replaced by hand (2026-11-12, the native audit), and `tools/compile_game.py` puts it into `data/game/`:

- `data/meanings-en.json`: English meanings for 57 one-kanji answers and 17 words, where KANJIDIC's keywords ("work, (kokuji)" for 働) or JMdict's rarer senses ("financial situation" for 台所) misled. Adapted from KANJIDIC and JMdict, under the same CC BY-SA 4.0.
- `data/jlpt-kanji-added.json` (2026-12-18, read by `tools/build_data.py`): JLPT levels for 8 kanji Waller's kanji lists leave out, each set from the easiest of his vocabulary lists (yomitan-jlpt-vocab 2025.08.01.0, above) with a word written with it: 分 N5 (自分), 無 N4 (無理), 可 N3 (可能), 的 N3 (目的), 身 N3 (出身), 畑 N3 (畑), 孝 N2 (孝行), 里 N1 (郷里). The prefecture kanji 岡 埼 栃 茨 阜 阪 are in no word of his and stay without a level. The build stops if Waller's lists ever include one of the 8.
- `data/one-kanji.json`: the one-kanji answers' readings as the jōyō table (2010) lists them, a subset of KANJIDIC's, and the word each stem is known by (選ぶ).
- `data/idioms-hand.json` (2026-12-18, `docs/IDIOM-AUDIT.md`): the native reader's Keep or Cut for each idiom, and English and Japanese meanings for the 405 suggested keeps. The English is adapted from JMdict, under the same CC BY-SA 4.0.

## Crediting in the app

EDRDG asks apps to credit JMdict and KANJIDIC on a screen of their own, such as an About screen, with links to the project pages above. KanjiVG asks for a credit and a link to <https://kanjivg.tagaini.net>. Waller asks for credit and a link to his site.
