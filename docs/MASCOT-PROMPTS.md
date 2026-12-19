# Daruma mascot: prompts for an image tool

Prompts for making the Daruma mascot's art in ChatGPT (or any image tool that takes a reference picture). The pick and the reasons are in `docs/DESIGN.md`, "Shop, modes and album"; the layout and the slots were tried on `review/mascot.html`.

## How the art will be used

The game builds the mascot from layers, so each piece is its own picture:

1. **Body**, one per pose (at rest, waving, cheering), with the face and the belly left blank.
2. **Face**, one per expression, drawn on its own to sit on the white face patch.
3. **Hats, outfits and held items**, each on its own.
4. **The kanji** is not drawn. The game writes it in gold on the belly, so the belly must stay empty.

## The quick way: one prompt, one sheet

Everything on one sheet, in a fixed grid, so Claude can cut it up. One picture keeps the look the same throughout. The cost: each piece is small (fine in the game, too small to trace), and the tool may leave pieces out. If it does, make those with the separate prompts below. Save the result as `review/mascot-art/sheet-all.png`.

> A sprite sheet for a cute original mascot of a Japanese kanji word-puzzle game: a round red daruma doll come to life. Chubby egg shape, glossy lacquer red with a soft highlight on the upper left, a white oval face patch near the top rimmed with a thin gold line, big glossy black bean-shaped eyes with white highlights, pink blush, a small open smile, short stubby rounded red arms and legs with slightly darker feet. Thick clean dark outlines, flat colours with simple cel shading, kawaii sticker style, readable at very small sizes. The belly is always smooth plain red and completely empty. Not based on any existing character or brand.
>
> Portrait, 1024 × 1536, plain white background, every piece the same scale and separate, with space around each, and no text, labels or letters anywhere. Lay it out in five rows:
> 1. Four full characters: arms at its sides; waving with the right arm raised; cheering with both arms up; and one with its white face patch completely blank (no face).
> 2. Five faces only (eyes, mouth, blush on the white oval patch): happy; joy with eyes closed in upturned arcs and a big smile; surprised with round eyes and a small round mouth; sad, looking down, with a small tear; and a wish face with only the left eye painted and the right eye an empty white circle.
> 3. Five hats only: kagami mochi (two stacked white rice cakes with a small orange and leaf on top); a conical straw kasa; a folded paper samurai helmet; a dark blue knitted beanie with a white pompom; a small green two-leaf sprout.
> 4. Four outfits only: traditional daruma gold decorations (curly gold eyebrows and gold beard curls); a red-and-white striped scarf; a dark indigo obi sash with a bow; a short lilac cape with a scalloped hem.
> 5. Six small held items only, upright: a lucky mallet with a gold barrel head and red ends; a small pentagon wooden ema wish plaque with a red cord; three-colour dango on a skewer; a round paper uchiwa fan; a calligraphy brush; a triangular onigiri with nori.

## Before you start

- Use **one chat** for everything, so it keeps the same look.
- Start every prompt after the first one with **"Using the attached character sheet as the reference,"** and attach the sheet you picked.
- Ask for a **transparent background**. If it draws a grey checkerboard instead, say "the background must be truly transparent, not a checkerboard pattern".
- Ask for a **square 1024 × 1024** picture every time.
- To change one thing, say **"Keep everything exactly the same, except …"**.
- Shrink each result to about **40 px** on your screen. If you can't tell what it is, ask for "thicker outlines and fewer details".
- Save the pictures in `review/mascot-art/` with the names given below, and tell Claude. Claude lines them up and builds the layers. They don't have to match up perfectly.

## The style (sent with the first prompt)

> A cute original mascot character for a Japanese kanji word-puzzle game: a round red daruma doll come to life. Chubby egg shape, wider at the bottom. Glossy lacquer red with a soft highlight on the upper left and gentle shading on the lower right. A white face patch in an oval near the top, rimmed with a thin gold line. Big glossy black bean-shaped eyes with two white highlights each, soft pink blush on the cheeks, a small happy open mouth. Short stubby rounded arms and legs in the same red, with slightly darker feet. Thick, clean, dark outlines, flat colours with simple cel shading, kawaii sticker style, readable at very small sizes. The belly is a smooth plain red area, completely empty: no text, no symbols, no pattern. Not based on any existing character or brand.

## 1. The character sheet

> [The style, above.] Make a character sheet on a transparent background: the character standing facing forward, arms resting at its sides, shown large in the middle. No props, no hat, no text anywhere. Square, 1024 × 1024.

Make a few. Pick the one you like and save it as **`sheet.png`**; it is the reference for everything after.

## 2. Bodies, one per pose

The face patch is left white and the belly plain red, so a face and the kanji can go on top.

> Using the attached character sheet as the reference, draw the same character in the same size, position and style, but leave the white face patch completely blank (no eyes, no mouth, no blush). Keep the belly plain red and empty. Transparent background, square 1024 × 1024. Pose: **[pose]**.

| Pose | Save as |
|---|---|
| both arms resting at its sides | `body-rest.png` |
| left arm resting, right arm raised in a wave, open hand | `body-wave.png` |
| both arms raised high in a cheer | `body-cheer.png` |

## 3. Faces

> Using the attached character sheet as the reference, draw only the face: the eyes, mouth and blush, in the same style and size as on the character, on the white oval face patch, with everything outside the patch transparent. Square, 1024 × 1024, the face patch centred. Expression: **[expression]**.

| Expression | When the game shows it | Save as |
|---|---|---|
| happy: open eyes, small smile, blush | at rest, on the album's cover | `face-happy.png` |
| joy: eyes closed in happy upturned arcs, big open smile | a win | `face-joy.png` |
| wow: round surprised eyes with small pupils, small round open mouth | a quick solve, a rare drop | `face-wow.png` |
| sad: eyes looking down, worried brows, small frown, one small tear | a game not solved | `face-sad.png` |
| wish: the left eye painted in as usual, the right eye an empty white circle with a dark outline, small smile | a daruma gets its second eye when its wish comes true | `face-wish.png` |

## 4. Hats

> Using the attached character sheet as the reference, draw only a **[hat]**, sized to sit on top of this character's head, in the same style (thick dark outlines, flat colours, simple shading). Nothing else, transparent background, square 1024 × 1024, the hat centred.

| Hat | Save as |
|---|---|
| kagami mochi: two stacked round white rice cakes with a small orange (daidai) and a green leaf on top | `hat-kagami.png` |
| a conical straw kasa hat | `hat-kasa.png` |
| a folded paper samurai helmet (kabuto), like a Children's Day origami one | `hat-kabuto.png` |
| a dark blue knitted beanie with a white pompom | `hat-knit.png` |
| a small green sprout with two leaves, growing from the top of the head | `hat-sprout.png` |

## 5. Outfits

> Using the attached character sheet as the reference, draw only a **[outfit]**, sized and placed to fit this character, in the same style. Nothing else, transparent background, square 1024 × 1024, in the position it would sit on the character.

| Outfit | Save as |
|---|---|
| gold-painted decorations like a traditional daruma: curly gold eyebrows above the face patch and gold beard curls on each side below it (only the gold decorations) | `outfit-crest.png` |
| a red-and-white striped knitted scarf wrapped around its middle, one end hanging down | `outfit-scarf.png` |
| a dark indigo obi sash around its lower middle, tied in a bow on one side | `outfit-obi.png` |
| a short lilac cape with a scalloped hem, seen from the front, hanging behind the body from its sides | `outfit-cape.png` |

## 6. Held items

The game puts an item in the raised hand, so each is drawn on its own, upright, the part it is held by at the bottom.

> Using the attached character sheet as the reference, draw only a **[item]**, sized to be held in this character's small hand, in the same style. Upright, the part it is held by at the bottom centre. Nothing else, transparent background, square 1024 × 1024.

| Item | Save as |
|---|---|
| a lucky mallet (uchide no kozuchi): a short wooden handle and a gold barrel-shaped head with red ends | `item-mallet.png` |
| an ema: a small pentagon-shaped wooden wish plaque with a red cord at its top and a few faint lines of writing (no readable letters) | `item-ema.png` |
| three-colour dango on a skewer (pink, white, green) | `item-dango.png` |
| a round paper uchiwa fan on a short handle | `item-uchiwa.png` |
| a calligraphy brush with a bamboo handle and a black tip | `item-brush.png` |
| a triangular onigiri rice ball with a strip of nori | `item-onigiri.png` |

## 7. One picture with everything (optional)

For the album's cover or a store image, not for the layers:

> Using the attached character sheet as the reference, draw the character waving, wearing the kagami mochi on its head, holding the lucky mallet, with the gold decorations, a happy face, and the kanji 字 in gold brush lettering on its belly. Transparent background, square 1024 × 1024.

Image tools often get kanji wrong, so check the 字 stroke by stroke. In the game the kanji is always written as text.
