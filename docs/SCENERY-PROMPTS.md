# Album scenery: prompts for an image tool

Prompts for the album's ink-wash scenery (step 10.3b), for ChatGPT, Gemini or any image tool. Each block below is pasted whole, as it is: nothing to fill in. The album's decisions are in `docs/DESIGN.md`, "Shop, modes and album"; the prototype is `review/album.html`. The Daruma's prompts are in `docs/MASCOT-PROMPTS.md`.

## How to use

1. Open a **new chat** in ChatGPT or Gemini.
2. Paste **Prompt 1**, in one of its three styles. Save the picture under the name given.
3. In the **same chat**, paste Prompts 2, 3, 4 and 5, one at a time, saving each.
4. Put the five pictures in one folder, `review/album-art/<tool>-<style>/` (for example `gemini-spot`), and tell Claude.

To try another style, start a new chat with another Prompt 1, and use a new folder. Start with Prompts 1 and 2: the season pieces fill about 95% of the scroll.

If a picture comes out wrong, paste the fix in the same chat:

- Pieces touch, or the rows are wrong:

  ```
  Keep everything exactly the same, but leave much more white space between the pieces, in exactly the rows I asked for.
  ```

- Text, a signature, a red seal, a border or a frame crept in:

  ```
  Remove all text, signatures and seals, and any border or frame. Keep everything else exactly the same.
  ```

## Prompt 1: spring and summer → `spring-summer.png`

Pick one style. Its first line is the only difference.

**1A, spot colour** (folder `<tool>-spot`):

```
Make a sprite sheet of 8 small landscape pictures for a Japanese hanging-scroll album.

Style: traditional Japanese sumi-e ink-wash painting. Soft grey washes of black ink, a few confident dark brush strokes, lots of empty white space, soft edges that fade into the paper. A touch of muted, see-through colour only where the subject has its own colour (blossom, leaves, flowers, fruit, the sun); everything else is ink alone.

Layout: landscape, 1536 × 1024. Plain pure-white background: no paper texture, no border, no frame. Exactly 2 rows of 4 pictures. Each picture stands alone, seen from the front, and fades softly into the white at its base, with no ground line and no box. All at the same scale, each filling about two thirds of its space. Wide white space round every picture: nothing touches another picture or the edge. No text, letters, signatures or red seals anywhere.

Row 1 (spring), left to right: a cherry tree in full bloom; a small thatched hut beside a blossoming cherry tree; a stone garden lantern with a few falling petals; a weeping willow by a little water.

Row 2 (summer), left to right: a grove of bamboo; terraced rice fields; lotus leaves with one lotus flower on a pond; a hydrangea bush in bloom.
```

**1B, black ink only** (folder `<tool>-sumi`):

```
Make a sprite sheet of 8 small landscape pictures for a Japanese hanging-scroll album.

Style: traditional Japanese sumi-e ink-wash painting in black ink only. Soft grey washes, a few confident dark brush strokes, lots of empty white space, soft edges that fade into the paper. No colour at all.

Layout: landscape, 1536 × 1024. Plain pure-white background: no paper texture, no border, no frame. Exactly 2 rows of 4 pictures. Each picture stands alone, seen from the front, and fades softly into the white at its base, with no ground line and no box. All at the same scale, each filling about two thirds of its space. Wide white space round every picture: nothing touches another picture or the edge. No text, letters, signatures or red seals anywhere.

Row 1 (spring), left to right: a cherry tree in full bloom; a small thatched hut beside a blossoming cherry tree; a stone garden lantern with a few falling petals; a weeping willow by a little water.

Row 2 (summer), left to right: a grove of bamboo; terraced rice fields; lotus leaves with one lotus flower on a pond; a hydrangea bush in bloom.
```

**1C, watercolour** (folder `<tool>-water`):

```
Make a sprite sheet of 8 small landscape pictures for a Japanese hanging-scroll album.

Style: soft Japanese watercolour in the spirit of ink-wash painting. Light, see-through washes of muted colour (soft pinks, sage greens, pale blues, warm ochres), a few thin dark ink lines, lots of empty white space, soft edges that fade into the paper.

Layout: landscape, 1536 × 1024. Plain pure-white background: no paper texture, no border, no frame. Exactly 2 rows of 4 pictures. Each picture stands alone, seen from the front, and fades softly into the white at its base, with no ground line and no box. All at the same scale, each filling about two thirds of its space. Wide white space round every picture: nothing touches another picture or the edge. No text, letters, signatures or red seals anywhere.

Row 1 (spring), left to right: a cherry tree in full bloom; a small thatched hut beside a blossoming cherry tree; a stone garden lantern with a few falling petals; a weeping willow by a little water.

Row 2 (summer), left to right: a grove of bamboo; terraced rice fields; lotus leaves with one lotus flower on a pond; a hydrangea bush in bloom.
```

## Prompt 2: autumn and winter → `autumn-winter.png`

```
Next sheet, in exactly the same style and layout as the last one: 8 small landscape pictures, exactly 2 rows of 4, landscape 1536 × 1024, plain pure-white background, the same scale, wide white space round every picture, each fading softly into the white at its base. No text, signatures or seals.

Row 1 (autumn), left to right: a maple tree in red autumn leaves; a small thatched hut among red maples; pampas grass (susuki) swaying in the wind; a persimmon tree with orange fruit.

Row 2 (winter), left to right: a pine tree heavy with snow; a small thatched hut with snow on its roof; a stone snow-viewing lantern capped with snow; a camellia branch with red flowers and a little snow.
```

## Prompt 3: picture kanji → `pictures.png`

The objects a word paints when it has one of 山 川 木 森 林 鳥 月 日 花 船 家 雨 雪.

```
Next sheet, in exactly the same style as the last one: 12 small pictures, exactly 3 rows of 4, landscape 1536 × 1024, plain pure-white background, the same scale, wide white space round every picture, each fading softly into the white. No text, signatures or seals.

Row 1, left to right: misty mountain peaks; reeds and grasses by a river's edge; a single old pine tree; a small forest of tall trees.

Row 2, left to right: three small birds flying (no ground); a full moon with a thin wisp of cloud across it (no ground); a red sun rising over low hills; a blossoming branch reaching in from one side (no tree, no ground).

Row 3, left to right: a small wooden boat with a boatman and a pole, side on, its hull on a line of water; a small thatched hut; a dark rain cloud with slanting rain under it (no ground); a pine tree under snow.
```

## Prompt 4: the river → `river.png`

```
Next sheet, in exactly the same style as the last one: 10 separate pieces for painting a river down a hanging scroll, landscape 1536 × 1024, plain pure-white background, wide white space round every piece. No text, signatures or seals. Exactly 3 rows: 3 pieces, then 4, then 3.

Row 1, left to right: a square swatch of river water seen from above, gentle ripples and current lines filling the whole square evenly, edge to edge; a small round pool of still water seen from slightly above, with ripple rings and a few pebbles at its rim; a long, soft horizontal band of mist, a pale grey wash fading out on every side.

Row 2, small (each about a quarter the size of row 1's pieces), left to right: a few river rocks half in the water; a clump of reeds and grass at the water's edge; three flat stepping stones; a few ripple rings on still water.

Row 3, wide and pale, left to right: a range of distant mountains fading into mist at the bottom; a soft drifting cloud; a far ridge with tiny pine trees on it, fading into mist.
```

## Prompt 5: the scroll and the season emblems → `scroll.png`

```
Last sheet: 8 separate pieces for a Japanese hanging scroll, landscape 1536 × 1024, plain pure-white background, wide white space round every piece. No text, letters, kanji, signatures or seals anywhere. Exactly 3 rows: 1 piece, then 4, then 3.

Row 1: a wooden hanging-scroll roller seen from the front: a long, straight, horizontal round rod of warm brown wood, almost the full width of the picture, with a dark lacquered knob at each end, both ends the same. No cord, no paper.

Row 2, left to right, four season emblems in bold flat colour, like round Japanese family crests painted with a brush, each with a plain empty middle: a five-petal pink cherry blossom with a plain white round centre; a round indigo-blue uchiwa fan on a short wooden handle, white waves along its lower edge and its upper face plain; a red maple leaf with seven pointed lobes and a short stem, its middle plain; a pale-blue snowflake ring with a plain white round centre.

Row 3, left to right: one thick horizontal brush stroke of black ink, swelling in the middle and tapering at both ends, with dry-brush streaks, about a third of the picture wide; one thin, quick horizontal brush stroke of black ink, the same length; a square swatch of Japanese brocade fabric, a small repeating gold pattern on deep green, filling its square.
```

## Two more transparent sheets → `07-strokes-river.png`, `08-seasons.png`

The first set, `sumi-e-transparent` (2026-12-20), is six transparent sheets of six (`01-landscape` to `06-scroll`). These two add what they leave to the page. Paste them in the same chat that made those sheets, and save them beside them.

```
Next sheet, in exactly the same style as the sheets before, on a real transparent background (a transparent PNG, not a checkerboard): 6 separate pieces, exactly 2 rows of 3, landscape 1536 × 1024, wide empty space round every piece, nothing touching another piece or the edge. No text, signatures or seals.

Row 1, left to right: one thick horizontal brush stroke of black ink, swelling in the middle and tapering at both ends, with dry-brush streaks, as wide as its space; one thin, quick horizontal brush stroke of black ink, the same length; a soft drifting cloud in pale grey ink wash.

Row 2, left to right: three flat stepping stones in a shallow stream; a few ripple rings on still water, seen from slightly above; a far ridge with tiny pine trees on it, pale grey, fading into mist.
```

```
Next sheet, in exactly the same style as the season sheets before, on a real transparent background (a transparent PNG, not a checkerboard): 4 separate pictures, exactly 2 rows of 2, landscape 1536 × 1024, at the same scale as before, wide empty space round every picture, each fading softly at its base. No text, signatures or seals.

Row 1, left to right: spring, a small thatched hut beside a blossoming cherry tree; summer, terraced green rice fields with a little water.

Row 2, left to right: autumn, a small thatched hut among red maple trees; winter, a small thatched hut with snow on its roof.
```

## Shortcut: everything on one sheet → `sheet.png`

For a quick look instead of Prompts 1 to 5: one picture of 36 smaller pieces (each season gets three, and the strokes, stepping stones, ripples, cloud and far pines are left to the page). Ask for the biggest size the tool offers. Spot-colour style only.

```
A sprite sheet of 36 separate small pieces for a Japanese hanging-scroll album, in traditional Japanese sumi-e ink-wash painting: soft grey washes of black ink and a few confident dark brush strokes, soft edges that fade into the paper. A touch of muted, see-through colour only where the subject has its own colour (pink blossom, a red sun, green bamboo, blue hydrangeas, red maple leaves, orange persimmons, a red camellia); everything else is ink alone.

Layout: landscape 3:2, as large as possible, on a plain pure-white background: no paper texture, no border, no frame, no grid lines, no boxes. Exactly six rows of six pieces, evenly spaced, each piece centred in its own space and filling about two thirds of it, with wide white space round every piece: nothing touches another piece or the edge. No text, letters, kanji, numbers, signatures or red seals anywhere. The scenery is seen from the front at eye level and fades softly into the white at its base, with no hard ground line. Left to right:

Row 1: misty mountain peaks; reeds and grasses at a river's edge; a single old pine tree; a small forest of tall trees; three small birds flying (no ground); a full moon with a thin wisp of cloud across it (no ground).

Row 2: a red sun rising over low hills; a blossoming branch reaching in from one side (no tree, no ground); a small wooden boat with a boatman and a pole, side on, its hull on a line of water; a small thatched hut; a dark rain cloud with slanting rain under it (no ground); a pine tree under snow.

Row 3, spring and summer: a cherry tree in full bloom; a weeping willow by a little water; a stone garden lantern with a few falling petals; a grove of bamboo; lotus leaves with one lotus flower on a pond; a hydrangea bush in bloom.

Row 4, autumn and winter: a maple tree in red autumn leaves; pampas grass (susuki) swaying in the wind; a persimmon tree with orange fruit; a pine tree heavy with snow; a camellia branch with red flowers and a little snow; a stone snow-viewing lantern capped with snow.

Row 5, the river: a square swatch of river water seen from above, gentle ripples and current lines filling the whole square evenly, edge to edge; a small round pool of still water seen from slightly above, with ripple rings and a few pebbles at its rim; a soft horizontal band of mist, a pale grey wash fading out on every side; a few river rocks half in the water; a clump of reeds and grass at the water's edge; a pale range of distant mountains fading into mist at the bottom.

Row 6, the scroll, in bold flat colour: a wooden hanging-scroll roller seen from the front, a straight horizontal round rod of warm brown wood as wide as its space, with a dark lacquered knob at each end, no cord and no paper; then four season emblems like round Japanese family crests (kamon) painted with a brush, each with a plain empty middle: a five-petal pink cherry blossom with a plain white round centre; a round indigo-blue uchiwa fan on a short wooden handle, white waves along its lower edge and its upper face plain; a red maple leaf with seven pointed lobes and a short stem, its middle plain; a pale-blue snowflake ring (yukiwa) with a plain white round centre; last, a square swatch of Japanese brocade (kinran) fabric, a small repeating gold pattern on deep green, filling its square.
```

## For Claude: how the sheets are used and cut

The user asked to try three styles (2026-12-19) and for paste-ready blocks (2026-12-20). The scroll is built in layers, so each piece is drawn on its own:

1. **Back:** the paper (washed in the season's colour by the page), mist and far hills.
2. **The river,** drawn by the page so it joins up from one segment to the next, painted with the image tool's water.
3. **The scenery piece:** a picture kanji's object, or one of its season's pieces.
4. **Bank details** by the river: rocks, grass, stepping stones, ripples.
5. **The word,** written by the page in a brush font, and its red seal.
6. **Chapter marks:** a brush stroke across the paper and the season's emblem, the kanji (春 夏 秋 冬) written over it by the page.

Hence the prompts' rules: no text (image tools get kanji wrong, so the page writes them), a plain white background (the cutter turns it into see-through paper), every piece apart, and the exact rows (the cutter names pieces row by row, left to right). Each set is a folder with a button of its own on the prototype's Art switch.

Run `python3 review/album-art/cut.py <set>` (Pillow only; without `-I` on the Mac, where Pillow is in the user's site-packages). It finds each piece, names it by its row and place, writes `review/album-art/<set>/parts/` and `parts.json`, a `preview-<sheet>.png` with every piece boxed and named (check it), and `sets.json` for the page.

| Sheet | Pieces, in order | Anchor | Layers |
|---|---|---|---|
| `spring-summer` | `spring-cherry` `spring-hut` `spring-lantern` `spring-willow`, `summer-bamboo` `summer-rice` `summer-lotus` `summer-hydrangea` | the middle of its bottom | ink, colour |
| `autumn-winter` | `autumn-maple` `autumn-hut` `autumn-susuki` `autumn-persimmon`, `winter-pine` `winter-hut` `winter-lantern` `winter-camellia` | the middle of its bottom | ink, colour |
| `pictures` | `mountain` `reeds` `pine` `forest`, `birds` `moon` `sun` `blossom`, `boat` `hut` `rain` `snowpine` | bottom; birds, moon, blossom and rain: their middle | ink, colour |
| `river` | `water` `pool` `mist`, `rocks` `grass` `stones` `ripples`, `hills` `cloud` `pines` | bottom; mist, hills, cloud, pines: their middle | water: a seamless tile; the rest ink, colour |
| `scroll` | `roller`, `emblem-spring` `emblem-summer` `emblem-autumn` `emblem-winter`, `stroke` `stroke-thin` `brocade` | the middle | roller and emblems as painted; strokes ink only; brocade a seamless tile |
| `01-landscape` … `06-scroll` | the shortcut's 36 on six sheets of three by two, in its order: `mountain` `reeds` `pine`, `forest` `birds` `moon`; `sun` `blossom` `boat`, `hut` `rain` `snowpine`; `spring-cherry` `spring-willow` `spring-lantern`, `summer-bamboo` `summer-lotus` `summer-hydrangea`; `autumn-maple` `autumn-susuki` `autumn-persimmon`, `winter-pine` `winter-camellia` `winter-lantern`; `water` `pool` `mist`, `rocks` `grass` `hills`; `roller` `emblem-spring` `emblem-summer`, `emblem-autumn` `emblem-winter` `brocade` (the first set, `sumi-e-transparent`, 2026-12-20) | as above | as above |
| `07-strokes-river`, `08-seasons` | `stroke` `stroke-thin` `cloud`, `stones` `ripples` `pines`; `spring-hut` `summer-rice`, `autumn-hut` `winter-hut` | as above | as above; on a transparent sheet the strokes are still ink masks |
| `sheet` | the shortcut's 36, in its order (row 3: `spring-cherry` `spring-willow` `spring-lantern` `summer-bamboo` `summer-lotus` `summer-hydrangea`; row 4: `autumn-maple` `autumn-susuki` `autumn-persimmon` `winter-pine` `winter-camellia` `winter-lantern`) | as above | as above |

- **Ink** (`<name>.ink.webp`): the ink as a mask, which the page paints in the scroll's ink colour, so a piece reads on light and dark paper alike.
- **Colour** (`<name>.col.webp` for light paper, see-through; `<name>.dark.webp` for dark paper, as painted): only where a piece has colour.
- **The roller** keeps its knobs' shape and stretches the rod between them to the scroll's width (`slice` in `parts.json`).
- **The emblems** get their kanji from the page, over the plain middle: in the season's deep colour where the middle is light, white where it is dark (`text` in `parts.json`).
- **The strokes** are painted by the page: the thick one in the season's colour under the emblem, the thin one in ink.
- **A transparent PNG** (a see-through background, not a painted checkerboard) is cut by its own transparency, and each piece kept as painted, `<name>.obj.webp`, in both schemes, so its white (snow, mist) stays white. The page softens the mist and far hills on dark paper.
- Sheet names may be in any case (`01-Landscape.png`).
- **Files:** every layer is written as lossy WebP, its transparency kept (about a quarter of the PNGs' size: 2.7 MB for `sumi-e-transparent`'s 46, from 11 MB); `ext` in `parts.json` says so. The sheets and the previews stay out of Git (`.gitignore`): keep the originals in Dropbox, `archive/album-art/<tool>/<set>/`, and copy them into `review/album-art/<set>/` to cut.
- Any piece a set lacks is drawn as before, so a set can start with one sheet; a piece on two sheets takes the later one's.
