/*
 * Kanjiru — Design Tokens
 *
 * Two layers:
 *   primitives → named by what they ARE   (color.gray.200, spacing.16)
 *   semantic   → named by what they DO    (color.text.primary, spacing.md)
 *
 * Skins (colour themes) sit on top of the semantic layer:
 *   - <html data-theme="ai">     picks the skin
 *   - <html data-scheme="dark">  picks light or dark within it
 *   - A skin lists only the semantic tokens it changes; everything else
 *     comes from the base light or dark set.
 *   - A skin may have one scheme only (urushi is dark-only). The other
 *     scheme then falls back to the one it has.
 *
 * Adding a skin: add its palette to primitives, its colours to THEMES
 * below, then its catalogue entry (name, tier, unlock) in
 * js/config/skins.js. The ids must match.
 *
 * NOT tokenized (intentional):
 *   - Breakpoints — @media order matters more than a token would.
 *   - z-index     — a small hand-managed stack is clearer than a token map.
 *
 * Usage:
 *   CSS:  color: var(--color-text-primary);
 *   JS:   window.TOKENS.active().color.text.primary
 */
(function () {
  'use strict';

  var SAVE_KEY = 'kanjiru';

  // ──────────────────────────────────────────────────────────────────
  // PRIMITIVES
  // ──────────────────────────────────────────────────────────────────

  var primitives = {
    color: {
      // Warm neutrals: paper at the light end, ink at the dark end.
      gray: {
        0:   '#FFFFFF',
        50:  '#FAF8F5',
        100: '#F2EFEA',
        200: '#E4DFD7',
        300: '#CBC4B8',
        400: '#A39B8E',
        500: '#7A7366',
        550: '#6B6458',  // muted text that still clears 4.5:1 on paper
        600: '#5A544A',
        700: '#3D3932',
        800: '#26231F',
        850: '#1E1C19',
        900: '#171513',
        950: '#0E0D0B'
      },
      // Brand: vermilion (朱 shu), the red of a hanko seal.
      vermilion: {
        50:  '#FDF0EC',
        100: '#FADBD2',
        200: '#F4B5A5',
        300: '#EC8A72',
        400: '#E3634A',
        500: '#D9412B',
        600: '#B8331F',  // brand on buttons: white text 5.9:1
        700: '#922818',
        800: '#6C1E13',
        900: '#48140D'
      },
      // Skin palettes, traditional Japanese colours. Every palette has the
      // same stops so accentTheme() can build a skin from any of them.
      ai: {       // 藍 indigo
        50: '#F1F4FA', 100: '#DCE3F2', 300: '#8DA2CF', 500: '#3A5BA0',
        700: '#263F75', 800: '#1C2F58', 900: '#13203D', 950: '#0B1326'
      },
      matcha: {   // 抹茶 green tea
        50: '#F4F7EC', 100: '#E4EBCF', 300: '#B3C484', 500: '#7A9140',
        700: '#4E5E27', 800: '#3A461D', 900: '#252D13', 950: '#151A0B'
      },
      sakura: {   // 桜 cherry blossom
        50: '#FDF3F6', 100: '#FBE3EA', 300: '#F0B0C2', 500: '#D9708F',
        700: '#A3425F', 800: '#7E3049', 900: '#4F1E2E', 950: '#2E111A'
      },
      fuji: {     // 藤 wisteria
        50: '#F6F3FA', 100: '#EAE3F4', 300: '#BBA8DA', 500: '#8A6CBF',
        700: '#5B4391', 800: '#45326F', 900: '#2C2047', 950: '#19122A'
      },
      sumi: {     // 墨 ink: cool greys, from the inkstone to the paper
        50: '#F4F4F2', 100: '#E5E5E2', 300: '#B0B0AB', 500: '#6F6F6A',
        700: '#383836', 800: '#292927', 900: '#1B1B1A', 950: '#101010'
      },
      kin: {      // 金 gold
        50: '#FBF6E9', 100: '#F4EBD3', 300: '#DCC383', 500: '#B8923A',
        700: '#7A5C1C', 800: '#5E4615', 900: '#3B2D0D', 950: '#221A07'
      },
      // The points' coin (js/coin.js): a bright, lemony gold, brighter than
      // kin's, near the 🪙 emoji's on Android it replaced.
      coin: {
        50: '#FFFBE0', 100: '#FFF19A', 200: '#FFE266', 300: '#FDDC55', 400: '#FCD535',
        500: '#EDB31C', 600: '#E9A818', 700: '#D49A16', 800: '#C28512', 900: '#A86E06'
      },
      // The other coin designs (step 10.1): silver, an old copper coin's
      // copper, and jade; the same stops as coin, so coinSet() reads any.
      silver: {
        50: '#FFFFFF', 100: '#F4F6F8', 200: '#E3E7EC', 300: '#D2D8DF', 400: '#BFC6CF',
        500: '#A3ACB7', 600: '#8C96A2', 700: '#727C88', 800: '#5C6570', 900: '#454C55'
      },
      copper: {
        50: '#FBE7D6', 100: '#F2C9A6', 200: '#E4AC7E', 300: '#D69563', 400: '#C47A45',
        500: '#A86234', 600: '#8E4F28', 700: '#743F20', 800: '#5C3119', 900: '#432312'
      },
      jade: {
        50: '#E9F7EE', 100: '#C8EBD5', 200: '#A2DCB9', 300: '#7DCB9D', 400: '#58B882',
        500: '#3B9E69', 600: '#2E8457', 700: '#236A46', 800: '#1A5236', 900: '#123B27'
      },
      // Wood (step 10.1): the Wood keys and the shrine's omikuji box.
      wood: {
        50: '#F7EBDB', 100: '#EFD9BC', 200: '#E2C39C', 300: '#D2A877', 400: '#BE8C57',
        500: '#A0703F', 600: '#82572F', 700: '#654324', 800: '#4A311B', 900: '#2F1F11'
      },
      // The Tile keys: an ivory face on a green back, in either scheme.
      ivory: { 50: '#FDFBF4', 100: '#F6F0DE', 300: '#DDD2B4', 700: '#2F6B4F', 900: '#1D4532' },
      urushi: {   // 漆 lacquer
        500: '#B8321F', 700: '#8E2418', 800: '#2A1210', 900: '#1F0D0B', 950: '#140807'
      },
      // Guess feedback. Glyphs on tiles are large, so 3:1 is the floor.
      feedback: {
        hit:  '#4C8B3F',  // right part, right place — white 4.1:1
        near: '#B07F12',  // right part, wrong place — white 3.6:1
        // The same two on small tiles (history, a word's card), whose glyphs
        // are too small for the floor above: 4.5:1.
        hitSmall:  '#457F39',  // white 4.8:1
        nearSmall: '#966C0E',  // white 4.7:1
        miss: '#7A7366',  // not in the answer       — white 4.7:1
        // Colour-blind mode (step 9.3): orange and blue in place of green
        // and yellow. Far apart under protanopia, deuteranopia and
        // tritanopia, in hue and in lightness (tests/colour-blind.test.js).
        blindHit:      '#DB6A00',  // white 3.5:1
        blindNear:     '#2064AE',  // white 6.0:1
        blindHitSmall: '#BF5700'   // white 4.6:1; the blue already has it
      },
      status: {
        info:    '#3A6EA5',
        success: '#4C8B3F',
        warning: '#B07F12',
        danger:  '#C0392B',
        dangerHover: '#9E2F23'   // Delete all data's hover — white 7.4:1
      },
      scrim: {
        light: 'rgba(23, 21, 19, 0.48)',
        dark:  'rgba(0, 0, 0, 0.64)'
      },
      // The gold shine that sweeps a solved row (a win effect).
      shine: 'rgba(255, 255, 255, 0.56)',
      // The Raised keys' deep edge: a shade under any key, of any colour.
      // On dark, a grey: a shade wouldn't show on the dark page.
      edge: { light: 'rgba(23, 21, 19, 0.32)', dark: '#3D3932' },
      white: '#FFFFFF',
      black: '#000000'
    },

    // 4px base grid: 0, 1, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96, 128
    spacing: {
      0: '0px', 1: '1px', 2: '2px', 4: '4px', 8: '8px', 12: '12px', 16: '16px',
      20: '20px', 24: '24px', 32: '32px', 40: '40px', 48: '48px', 56: '56px',
      64: '64px', 80: '80px', 96: '96px', 128: '128px'
    },

    // The game's own fonts, Noto and Yuji Syuku cut to its characters
    // (tools/make_fonts.py, fonts/fonts.css); the rest are fallbacks.
    fontFamily: {
      ui:    "'Kanjiru Sans', 'Noto Sans JP', system-ui, -apple-system, 'Segoe UI', sans-serif",
      kanji: "'Kanjiru Serif', 'Noto Serif JP', 'Yu Mincho', 'Hiragino Mincho ProN', serif",
      brush: "'Kanjiru Brush', 'Kanjiru Serif', 'Noto Serif JP', serif"   // the album's words
    },
    // 14 is off the 4px grid, for type only (step 9.3, the user agreed).
    fontSize: {
      12: '12px', 14: '14px', 16: '16px', 20: '20px', 24: '24px', 32: '32px',
      40: '40px', 48: '48px', 64: '64px', 96: '96px'
    },
    fontWeight: { regular: '400', medium: '500', bold: '700', black: '900' },
    lineHeight: { tight: '1.1', snug: '1.3', normal: '1.5', relaxed: '1.7' },
    letterSpacing: { '-2': '-0.02em', 0: '0', 2: '0.02em', 8: '0.08em' },

    // Larger fixed sizes (layout widths), still on the 4px grid.
    size: { 120: '120px', 160: '160px', 216: '216px', 240: '240px', 280: '280px', 400: '400px', 480: '480px', 560: '560px' },

    radius: {
      0: '0px', 4: '4px', 8: '8px', 12: '12px', 16: '16px', 24: '24px', full: '9999px'
    },

    shadow: {
      none: 'none',
      sm:   '0 1px 2px rgba(23, 21, 19, 0.08)',
      md:   '0 4px 12px rgba(23, 21, 19, 0.10)',
      lg:   '0 12px 32px rgba(23, 21, 19, 0.16)',
      smDark: '0 1px 2px rgba(0, 0, 0, 0.40)',
      mdDark: '0 4px 12px rgba(0, 0, 0, 0.48)',
      lgDark: '0 12px 32px rgba(0, 0, 0, 0.56)'
    },

    duration: { 0: '0ms', 100: '100ms', 200: '200ms', 300: '300ms', 500: '500ms', 800: '800ms', 1000: '1000ms', 2000: '2000ms', 3000: '3000ms', 5000: '5000ms' },
    easing: {
      standard:   'cubic-bezier(0.2, 0, 0, 1)',
      emphasized: 'cubic-bezier(0.3, 0, 0, 1.3)',
      ink:        'cubic-bezier(0.6, 0, 0.2, 1)',   // slow start, quick finish, like a brush
      inOut:      'cubic-bezier(0.65, 0, 0.35, 1)',   // eases in and out alike
      accelerate: 'cubic-bezier(0.3, 0, 1, 1)',      // speeds up as it goes: something leaving
      linear:     'linear'
    },

    // Sizes something takes as it moves (a pressed button, a modal coming in).
    scale: { 96: '0.96', 97: '0.97', 100: '1', 108: '1.08' },

    opacity: { 0: '0', 15: '0.15', 25: '0.25', 40: '0.4', 60: '0.6', 80: '0.8', 100: '1' }
  };

  // ──────────────────────────────────────────────────────────────────
  // SEMANTIC — base light
  // ──────────────────────────────────────────────────────────────────

  var c = primitives.color;
  var s = primitives.spacing;
  var f = primitives.fontSize;
  // Text sizes in rem, so they follow the reader's own text size.
  function rem(px) { return parseFloat(px) / 16 + 'rem'; }

  // A coin design's colours from a palette with coin's stops (js/coin.js).
  function coinSet(p) {
    return {
      faceLight: p[100], face: p[400], faceDeep: p[500],
      fieldLight: p[300], fieldDeep: p[600],
      edge: p[500], edgeDeep: p[800],
      line: p[700], ridge: p[900],
      mark: p[50], markDeep: p[200], shadow: p[900],
      dot: p[100], shine: p[50]
    };
  }

  var semanticLight = {
    color: {
      text: {
        primary:   c.gray[900],
        secondary: c.gray[600],
        muted:     c.gray[550],
        inverse:   c.gray[0],
        accent:    c.vermilion[600],
        onAccent:  c.white
      },
      bg: {
        page:    c.gray[50],
        surface: c.gray[0],
        raised:  c.gray[0],
        sunken:  c.gray[100],
        overlay: c.scrim.light
      },
      border: {
        subtle:  c.gray[200],
        default: c.gray[300],
        strong:  c.gray[500],
        focus:   c.vermilion[500]
      },
      interactive: {
        hover:    c.gray[100],
        active:   c.gray[200],
        selected: c.vermilion[50]
      },
      action: {
        primary:   { bg: c.vermilion[600], text: c.white, hover: c.vermilion[700] },
        secondary: { bg: c.gray[100], text: c.gray[900], hover: c.gray[200] },
        danger:    { bg: c.status.danger, text: c.white, hover: c.status.dangerHover }   // can't be undone: white 5.4:1
      },
      link: {
        default: c.vermilion[600],
        hover:   c.vermilion[700]
      },
      status: {
        info:    c.status.info,
        success: c.status.success,
        warning: c.status.warning,
        danger:  c.status.danger
      },
      feedback: {
        hit:  c.feedback.hit,
        near: c.feedback.near,
        // On small tiles (history, a word's card): styles.css .history-board.
        hitSmall:  c.feedback.hitSmall,
        nearSmall: c.feedback.nearSmall,
        // In another kanji of the word: yellow too, like a letter in the
        // wrong spot. Its own token, so a colour-blind mode can split it.
        other: c.feedback.near,
        miss: c.feedback.miss,
        text: c.white
      },
      tile: {
        bg:     c.gray[0],
        border: c.gray[300],
        text:   c.gray[900]
      },
      // The win effects (js/play/effects.js): petals, sparks, the shine.
      effect: {
        petal: c.sakura[300],
        spark: c.kin[300],
        shine: c.shine
      },
      // The header's hints (app.js): a lit bulb, gold in every skin, with
      // a glint on its glass.
      // badge: the Badge hint icons' circles (js/play/hint-art.js), one per
      // hint (powers.js badge), the same in every skin. White on each
      // clears 3:1; near and hit are the tiles' own yellow and green.
      // The points' coin (js/coin.js), the same in every skin, one set per
      // design (the Coin design looks): coinSet() below. Each pair is a
      // gradient, light to deep: the raised rim (face), the sunken field
      // inside it, the edge below; then the lines round the field, the
      // edge's ridges, the stamped kanji (mark, with its shadow), the dots
      // and the glint.
      coin: {
        gold:   coinSet(c.coin),
        silver: coinSet(c.silver),
        mon:    coinSet(c.copper),
        jade:   coinSet(c.jade)
      },
      // Board paper (styles.css "Board paper"): Washi's fibres, Genkō's
      // grid, New Year's gold flecks and its plum branch. Faint, so text on
      // the page keeps its contrast.
      paper: {
        fibre: c.gray[200],
        line:  c.vermilion[100],
        fleck: c.kin[300],
        plum:  c.vermilion[200]
      },
      // Key style (styles.css "Key style"): the Raised keys' edge, the
      // Wood keys and the Tile keys (an ivory face on a green back). A
      // marked key keeps its mark's colours.
      keys: {
        edge: c.edge.light,
        wood: { bg: c.wood[100], deep: c.wood[200], grain: c.wood[300], border: c.wood[400], text: c.gray[900] },
        tile: { bg: c.ivory[50], deep: c.ivory[100], border: c.ivory[300], back: c.ivory[700], text: c.gray[900] }
      },
      // The shrine (js/shrine.js): the omikuji box of wood with its red
      // label, the stick, and the paper slip with its red rules. Things
      // you hold, so the same in either scheme.
      shrine: {
        box:       c.wood[500],
        boxLight:  c.wood[400],
        boxDeep:   c.wood[700],
        boxLine:   c.wood[800],
        boxSide:   c.wood[600],
        hole:      c.wood[900],
        // The brass bands round it, and the label's gilt edge.
        band:      c.kin[500],
        bandLight: c.kin[300],
        bandDeep:  c.kin[700],
        label:     c.vermilion[600],
        labelText: c.white,
        stick:     c.wood[100],
        stickEdge: c.wood[400],
        stickText: c.gray[900],
        slip:      c.gray[0],
        slipRule:  c.vermilion[600],
        // The shrine page's hero, a torii in vermilion: its face, the deeper
        // foot it fades to, the black top beam (kasagi), gold label, text
        // and the counts' boxes (the user asked, 2026-12-18).
        hero:      c.vermilion[600],
        heroDeep:  c.vermilion[800],
        heroBeam:  c.gray[950],
        heroGold:  c.kin[100],   // 5:1 on the face (kin 300 was 3.4)
        heroText:  c.white,
        heroMuted: c.vermilion[100],
        heroStat:  c.vermilion[900],
        slipText:  c.gray[900],
        slipMuted: c.gray[600]
      },
      // The album's scroll (js/album/, step 10.3): ink-wash paper, its
      // river, the seal under each word, the gilt bands, the cord, and each
      // season's wash. wash: how much of the season's colour tints the
      // paper. The Daruma's kanji is gold with a deep red edge. Each
      // season's emblem carries its kanji in its deep colour on a light
      // middle, else in white (the emblems are pictures, the same in both
      // schemes). The text, on the paper washed in any season: ink 11:1 or
      // more, inkSoft 4.9:1 or more, inkFaded (a lost game's word, 32 px
      // or larger, black) 3.4:1 or more, past AA's 3:1 for large text.
      scroll: {
        paper:    c.ivory[50],
        ink:      c.sumi[900],
        inkSoft:  c.sumi[700],
        inkFaded: c.sumi[500],
        river:    c.ai[500],
        seal:     c.vermilion[600],
        sealText: c.white,
        wordOn:   c.vermilion[600],   // the word under the pointer or a press
        band:     c.kin[300],
        kanji:    c.kin[300],
        kanjiLine: c.vermilion[900],
        cord:     c.vermilion[700],
        wash:     '18%',
        spring:   c.sakura[300],
        summer:   c.matcha[300],
        autumn:   c.vermilion[300],
        winter:   c.ai[300],
        emblem: {
          spring: c.sakura[700],
          summer: c.ai[800],
          autumn: c.vermilion[800],
          winter: c.ai[700],
          light:  c.white
        }
      },
      // Something new waiting (a look's New tag, the header's dot): the
      // same vermilion in every skin, deep on light pages, light on dark
      // ones, so it stands out where a skin's own accent would blend in
      // (the user asked, 2026-12-18). At least 3:1 on every surface, its
      // text 4.5:1.
      notice: { bg: c.vermilion[600], text: c.white },
      // Each mode's seal on its card (modes.js seal), the same in every
      // skin so the modes always look apart; white text at least 5.9:1.
      seal: {
        // ink: the mode's word in that colour on the page (at least 4.5:1).
        shu:    { bg: c.vermilion[600], text: c.white, ink: c.vermilion[600] },
        ai:     { bg: c.ai[500],        text: c.white, ink: c.ai[500] },
        matcha: { bg: c.matcha[700],    text: c.white, ink: c.matcha[700] },
        sumi:   { bg: c.sumi[700],      text: c.white, ink: c.sumi[700] }
      },
      hint: {
        bulb:  c.kin[300],
        glint: c.white,
        badge: {
          ai:     c.ai[500],
          fuji:   c.fuji[500],
          sakura: c.sakura[700],
          near:   c.feedback.near,
          sumi:   c.sumi[500],
          hit:    c.feedback.hit,
          kin:    c.kin[700],
          shu:    c.vermilion[600]
        }
      }
    },

    spacing: {
      xs:    s[4],
      sm:    s[8],
      md:    s[16],
      lg:    s[24],
      xl:    s[32],
      '2xl': s[48],
      '3xl': s[64]
    },

    font: {
      family: { ui: primitives.fontFamily.ui, kanji: primitives.fontFamily.kanji, brush: primitives.fontFamily.brush },
      // Text. xs: tags, eyebrows and uppercase labels only; sm: notes,
      // descriptions and second lines; md: everything else.
      size: {
        xs:      rem(f[12]),
        sm:      rem(f[14]),
        md:      rem(f[16]),
        lg:      rem(f[20]),
        xl:      rem(f[24]),
        '2xl':   rem(f[32]),
        '3xl':   rem(f[48]),
        display: rem(f[64]),
        hero:    rem(f[96])
      },
      // Glyphs and marks in a box of a fixed size (tiles, keys, frames,
      // seals, icons): px, since the box doesn't grow with the text.
      glyph: {
        xs:      f[12],
        md:      f[16],
        lg:      f[20],
        xl:      f[24],
        '2xl':   f[32],
        '3xl':   f[48],
        display: f[64],
        hero:    f[96]
      },
      weight: {
        regular: primitives.fontWeight.regular,
        medium:  primitives.fontWeight.medium,
        bold:    primitives.fontWeight.bold,
        black:   primitives.fontWeight.black
      },
      lineHeight: {
        tight:   primitives.lineHeight.tight,
        snug:    primitives.lineHeight.snug,
        normal:  primitives.lineHeight.normal,
        relaxed: primitives.lineHeight.relaxed
      },
      tracking: {
        tight: primitives.letterSpacing['-2'],
        none: primitives.letterSpacing[0],
        wide: primitives.letterSpacing[2],
        caps: primitives.letterSpacing[8]
      }
    },

    // Border and outline widths.
    stroke: {
      thin:  s[1],
      thick: s[2]
    },

    // Fixed layout sizes.
    layout: {
      container: primitives.size[560],
      cardMin:   primitives.size[120],
      powerMin:  primitives.size[240],
      // The first game's tip under the hints in the header (app.js), and
      // its arrow's box (app.js TIP_ARROW is drawn to it).
      tip:       primitives.size[280],
      // How deep a badge turning in 3D looks (styles.css .play-head, the
      // Reverse badge's flip): nearer is more dramatic.
      perspective: primitives.size[400],
      tipArrowW: s[20],
      tipArrowH: s[12],
      swatch:    s[96],
      guessCol:  s[64],
      tile:      s[48],
      cell:      s[40],  // game screen: board and palette tiles
      // Board cells at Normal and Hard: the game screen picks the largest
      // that fits the screen and the answer's number of parts.
      cellXs:    s[24],
      cellSm:    s[32],
      cellMd:    s[48],
      cellLg:    s[56],
      cellXl:    s[64],
      // With a mouse, when everything still fits (a desktop's tall screen).
      cell2xl:   s[80],
      // The kanji guide's frames (js/play/frame.js): above the cells, and
      // bigger on a hint's card, and above the cells on a desktop with room.
      frameSm:   s[56],
      frame:     s[64],
      frameLg:   s[96],
      // A hidden part's dot in those bigger frames (spacing.sm in the rest).
      dotLg:     s[12],
      // The keyboard's keys: their height, and their least width. The game
      // screen drops to the small height only to keep cells at 32 px or more,
      // and takes the large one with a mouse when everything still fits.
      keySm:     s[32],
      key:       s[40],
      keyLg:     s[48],
      // The play card's hanko seal, and a switch's track (its knob is
      // spacing.md, inset by spacing.xs).
      seal:      s[56],
      switch:    s[40],
      // The header's controls (points, gear, flag, hints, Close): one height,
      // and the icon in them.
      headBtn:   s[40],
      headIcon:  s[20],
      // A hint's card over the board (js/play/reveal.js): the square a
      // kanji's layout splits, and the width of a meaning.
      hintBox:   s[80],
      // The shrine's omikuji box (js/shrine.js): its width and height, the
      // stick's width (wide enough for its number, 八十七, in xs kanji),
      // how far it rises out of the hole, and the least width of a prize's
      // box on the slip. The box's drawing (js/shrine.js BOX) is on a
      // 96 × 176 grid: the stick's room on top, the box under it.
      omikujiW:  s[96],
      omikujiH:  s[128],
      stickW:    s[16],
      stickRise: s[48],
      slipCell:  s[96],
      oddsBar:   s[48],    // the odds table's chance bar, at its longest
      // The album (js/album/, step 10.3): the scroll at its widest (a
      // desktop keeps it a phone's width, the user's pick), the Daruma on
      // its head, in the album shop's preview, and on the play page's card
      // and the result card; a kanji's stroke order on its word card.
      scroll:       primitives.size[480],
      darumaHead:   primitives.size[216],
      darumaShop:   s[128],
      daruma:       s[56],   // the play page's album card
      newsHero:     s[96],   // What's new: a hero card's picture
      // (darumaCard: the result card and the shop preview stage)
      darumaCard:   s[80],
      strokeBox:    s[96]
    },

    // Board paper (styles.css "Board paper"): Genkō's squares and the gap
    // between their columns, Washi's fibre tile, New Year's three fleck
    // tiles (different sizes, so the flecks don't line up) and its plum.
    paper: {
      cell:   s[24],
      gutter: s[8],
      fibres: s[128],
      fleckA: s[96],
      fleckB: s[64],
      fleckC: s[128],
      plum:   s[128]
    },

    radius: {
      none: primitives.radius[0],
      sm:   primitives.radius[4],
      md:   primitives.radius[8],
      lg:   primitives.radius[12],
      xl:   primitives.radius[16],
      full: primitives.radius.full
    },

    shadow: {
      none: primitives.shadow.none,
      sm:   primitives.shadow.sm,
      md:   primitives.shadow.md,
      lg:   primitives.shadow.lg
    },

    transition: {
      fast:   primitives.duration[100],
      base:   primitives.duration[200],
      slow:   primitives.duration[300],
      reveal: primitives.duration[500],
      long:   primitives.duration[800],
      message: primitives.duration[3000],   // how long a game message stays up
      // View in Points (the user asked, 2026-12-18): the page dims round a
      // look over spotlightIn, stays dimmed for spotlight, then comes back
      // over spotlight again, evenly.
      spotlightIn: primitives.duration[1000],
      spotlight: primitives.duration[2000],
      toast:  primitives.duration[5000],    // how long a toast stays up
      ease:   primitives.easing.standard,
      bounce: primitives.easing.emphasized,
      ink:    primitives.easing.ink,
      glide:  primitives.easing.inOut,   // the page and board moving to a game's result
      linear: primitives.easing.linear,  // an even pace (the sweep's broom)
      // Moving between states (2026-11-11, the user asked for smooth but
      // quick moves; nothing over 200 ms but a page's slide, and 100 ms for
      // what's done often or is leaving). One token per kind, so each tunes
      // in one place.
      hover:    primitives.duration[100],   // a hover's colour, on a mouse
      press:    primitives.duration[100],   // a button, key or cell pressed in
      toggle:   primitives.duration[200],   // a switch's knob
      fold:     primitives.duration[200],   // a fold opening or shutting
      shift:    primitives.duration[200],   // Hard's rows sliding left to make room for their kanji
      page:     primitives.duration[300],   // a page sliding in or out: it crosses the screen
      look:     primitives.duration[200],   // light/dark, a skin or the language changing
      sheetIn:  primitives.duration[200],   // a modal opening
      sheetOut: primitives.duration[100],   // a modal closing, a tip leaving
      exit:     primitives.easing.accelerate,
      // Omikuji's draw (js/shrine.js, step 10.1): a show, like a hint's
      // reveal, so longer than a move between states. The box shakes, the
      // stick slides out, the slip unfolds; under reduced motion the slip
      // is simply there.
      shake:    primitives.duration[800],
      stick:    primitives.duration[500],
      unfold:   primitives.duration[500],
      // A mode's badge when its card opens (modes.js sealMove, the user
      // asked, 2026-12-19): stamped, turned, or counting up, one numeral
      // a step.
      sealPress: primitives.duration[500],
      sealFlip:  primitives.duration[800],
      sealCount: primitives.duration[200],
      // The album (step 10.3): each stroke of a word card's stroke order,
      // the Daruma's gentle sway on the scroll (a slow idle, not a move
      // between states), and its hop or droop on the result card.
      stroke:   primitives.duration[300],
      sway:     primitives.duration[3000],
      react:    primitives.duration[800]
    },

    // How far a move scales (styles.css): a press, a modal coming in, a
    // part popping into its cell.
    scale: {
      press: primitives.scale[97],
      enter: primitives.scale[96],
      pop:   primitives.scale[108]
    },

    // Glass (the Points page's header once the page slides under it): how
    // much it blurs what's behind.
    blur: {
      glass: s[16]
    },

    opacity: {
      hidden:   primitives.opacity[0],
      // A colour's touch on a surface: the header's tips are the raised
      // surface with this much of the accent (styles.css .head-tip).
      tint:     primitives.opacity[15],
      faint:    primitives.opacity[25],
      disabled: primitives.opacity[40],
      soft:     primitives.opacity[60],
      strong:   primitives.opacity[80],
      full:     primitives.opacity[100]
    }
  };

  // ──────────────────────────────────────────────────────────────────
  // SEMANTIC — base dark (only what differs from light)
  // ──────────────────────────────────────────────────────────────────

  var darkOverrides = {
    color: {
      notice: { bg: c.vermilion[400], text: c.gray[950] },
      // The scroll on dark paper: ink turns ivory, the washes deepen.
      scroll: {
        paper:    'color-mix(in srgb, ' + c.sumi[900] + ' 88%, ' + c.kin[700] + ')',
        ink:      c.ivory[100],
        inkSoft:  c.sumi[300],
        inkFaded: c.sumi[300],
        river:    c.ai[300],
        wordOn:   c.vermilion[500],
        band:     c.kin[700],
        wash:     '22%',
        spring:   c.sakura[700],
        summer:   c.matcha[700],
        autumn:   c.vermilion[700],
        winter:   c.ai[700]
      },
      // On a dark page a mode's word takes its colour's light end.
      seal: {
        shu:    { ink: c.vermilion[300] },
        ai:     { ink: c.ai[300] },
        matcha: { ink: c.matcha[300] },
        sumi:   { ink: c.sumi[300] }
      },
      text: {
        primary:   c.gray[50],
        secondary: c.gray[300],
        muted:     c.gray[400],
        inverse:   c.gray[900],
        accent:    c.vermilion[300]
      },
      bg: {
        page:    c.gray[950],
        surface: c.gray[900],
        raised:  c.gray[850],
        sunken:  c.gray[950],
        overlay: c.scrim.dark
      },
      border: {
        subtle:  c.gray[800],
        default: c.gray[700],
        strong:  c.gray[500],
        focus:   c.vermilion[400]
      },
      interactive: {
        hover:    c.gray[800],
        active:   c.gray[700],
        selected: c.vermilion[900]
      },
      action: {
        primary:   { hover: c.vermilion[700] },
        secondary: { bg: c.gray[800], text: c.gray[50], hover: c.gray[700] }
      },
      link: {
        default: c.vermilion[300],
        hover:   c.vermilion[200]
      },
      tile: {
        bg:     c.gray[900],
        border: c.gray[700],
        text:   c.gray[50]
      },
      paper: {
        fibre: c.gray[800],
        line:  c.vermilion[900],
        fleck: c.kin[700],
        plum:  c.vermilion[800]
      },
      keys: {
        edge: c.edge.dark,
        wood: { bg: c.wood[700], deep: c.wood[800], grain: c.wood[600], border: c.wood[500], text: c.wood[50] }
      }
    },
    shadow: {
      sm: primitives.shadow.smDark,
      md: primitives.shadow.mdDark,
      lg: primitives.shadow.lgDark
    }
  };

  // ──────────────────────────────────────────────────────────────────
  // THEMES (skins) — colour overrides on top of base light / dark
  // ──────────────────────────────────────────────────────────────────

  // Builds a light + dark skin from any palette with the standard stops.
  // A plain colour skin is then one line: `ai: accentTheme(c.ai)`.
  // Contrast (WCAG): text 4.5:1 and focus rings and borders 3:1 in every
  // skin, so the focus ring is the 700 stop on light (Sakura's and Kin's
  // 500 fell under 3:1), sheets and toasts sit on the 900 stop on dark
  // (on 800, muted text fell to 3.2:1), and strong borders are gray 400.
  function accentTheme(p) {
    return {
      light: {
        color: {
          bg:          { page: p[50] },
          text:        { accent: p[700] },
          border:      { focus: p[700] },
          interactive: { selected: p[100] },
          action:      { primary: { bg: p[700], hover: p[800] } },
          link:        { default: p[700], hover: p[800] }
        }
      },
      dark: {
        color: {
          bg:          { page: p[950], surface: p[900], raised: p[900], sunken: p[950] },
          text:        { accent: p[300] },
          border:      { focus: p[300], subtle: p[800], strong: c.gray[400] },
          interactive: { selected: p[800], hover: p[800] },
          action:      { primary: { bg: p[700], hover: p[800] } },
          link:        { default: p[300], hover: p[100] },
          tile:        { bg: p[900], border: p[700] }
        }
      }
    };
  }

  var THEMES = {
    // Free basics
    'default': { light: {}, dark: {} },
    ai:        accentTheme(c.ai),
    matcha:    accentTheme(c.matcha),
    sakura:    accentTheme(c.sakura),
    fuji:      accentTheme(c.fuji),

    // Fancy (unlockable). Textures and animations come from the skin's
    // CSS class in styles.css; these are only the colours.
    urushi: {
      dark: {
        color: {
          bg:          { page: c.urushi[950], surface: c.urushi[900], raised: c.urushi[800], sunken: c.urushi[950] },
          text:        { accent: c.kin[300] },
          border:      { focus: c.kin[300], subtle: c.urushi[800], default: c.kin[800] },
          interactive: { selected: c.urushi[800], hover: c.urushi[800] },
          action:      { primary: { bg: c.urushi[700], hover: c.urushi[500] } },
          link:        { default: c.kin[300], hover: c.kin[100] },
          tile:        { bg: c.urushi[900], border: c.kin[700] }
        }
      }
    },
    kinpaku: {
      light: accentTheme(c.kin).light
    },
    sumi:      accentTheme(c.sumi)
  };

  // ──────────────────────────────────────────────────────────────────
  // Resolving and injecting
  // ──────────────────────────────────────────────────────────────────

  function isObject(v) {
    return v && typeof v === 'object' && !Array.isArray(v);
  }

  function merge(base, over) {
    var out = {};
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    Object.keys(over || {}).forEach(function (k) {
      out[k] = isObject(base[k]) && isObject(over[k]) ? merge(base[k], over[k]) : over[k];
    });
    return out;
  }

  var semanticDark = merge(semanticLight, darkOverrides);
  var BASE = { light: semanticLight, dark: semanticDark };

  // Which schemes a theme actually has (urushi → ['dark']).
  function schemesOf(themeId) {
    var t = THEMES[themeId] || THEMES['default'];
    return ['light', 'dark'].filter(function (sch) { return !!t[sch]; });
  }

  // The look on the page now (applyLook).
  var current = { theme: 'default', scheme: 'light', colourBlind: false };

  // The scheme a theme will really show for a requested scheme.
  function effectiveScheme(themeId, scheme) {
    var has = schemesOf(themeId);
    return has.indexOf(scheme) !== -1 ? scheme : has[0];
  }

  // Colour-blind mode (Settings, Appearance): the guess colours, over any
  // skin and scheme. The hint badges that match them follow.
  var COLOUR_BLIND = {
    color: {
      feedback: {
        hit:       c.feedback.blindHit,
        near:      c.feedback.blindNear,
        hitSmall:  c.feedback.blindHitSmall,
        nearSmall: c.feedback.blindNear,
        other:     c.feedback.blindNear
      },
      hint: { badge: { hit: c.feedback.blindHit, near: c.feedback.blindNear } }
    }
  };

  // Full semantic token set for a theme + scheme, with colour-blind mode's
  // colours when it's on (left out: as the page is now).
  function resolve(themeId, scheme, colourBlind) {
    var id = THEMES[themeId] ? themeId : 'default';
    var sch = effectiveScheme(id, scheme);
    var set = merge(BASE[sch], THEMES[id][sch]);
    var blind = colourBlind === undefined ? current.colourBlind : colourBlind;
    return blind ? merge(set, COLOUR_BLIND) : set;
  }

  function flattenToCssVars(obj, prefix, out) {
    Object.keys(obj).forEach(function (key) {
      var name = prefix ? prefix + '-' + key : key;
      if (isObject(obj[key])) {
        flattenToCssVars(obj[key], name, out);
      } else {
        out['--' + name] = obj[key];
      }
    });
    return out;
  }

  function buildCssBlock(selector, semantic, scheme) {
    var vars = flattenToCssVars(semantic, '', {});
    var lines = Object.keys(vars).map(function (k) {
      return '  ' + k + ': ' + vars[k] + ';';
    });
    if (scheme) lines.push('  color-scheme: ' + scheme + ';');
    return selector + ' {\n' + lines.join('\n') + '\n}\n';
  }

  function buildCss() {
    var css = buildCssBlock(':root', resolve('default', 'light', false), 'light') +
              buildCssBlock('[data-scheme="dark"]', resolve('default', 'dark', false), 'dark');
    Object.keys(THEMES).forEach(function (id) {
      if (id === 'default') return;
      ['light', 'dark'].forEach(function (sch) {
        var sel = '[data-theme="' + id + '"]' + (sch === 'dark' ? '[data-scheme="dark"]' : '');
        css += buildCssBlock(sel, resolve(id, sch, false), effectiveScheme(id, sch));
      });
    });
    // Last, and as specific as a skin's dark block, so it wins over any.
    css += buildCssBlock(':root[data-colour-blind="on"]', COLOUR_BLIND, null);
    return css;
  }

  function injectTokens() {
    var style = document.getElementById('tokens-css');
    if (!style) {
      style = document.createElement('style');
      style.id = 'tokens-css';
      document.head.appendChild(style);
    }
    style.textContent = buildCss();
  }

  // ──────────────────────────────────────────────────────────────────
  // Applying a look (theme + scheme, and colour-blind mode)
  // ──────────────────────────────────────────────────────────────────

  function systemScheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark' : 'light';
  }

  // Reads the saved look straight from the save, so the first paint is
  // already in the right colours. Any problem falls back to the defaults.
  function savedLook() {
    try {
      var save = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      return (save && save.settings) || {};
    } catch (e) {
      return {};
    }
  }

  function applyLook(theme, scheme, colourBlind) {
    var id = THEMES[theme] ? theme : 'default';
    var sch = effectiveScheme(id, scheme === 'dark' || scheme === 'light' ? scheme : systemScheme());
    var root = document.documentElement;
    root.setAttribute('data-theme', id);
    root.setAttribute('data-scheme', sch);
    if (colourBlind) root.setAttribute('data-colour-blind', 'on');
    else root.removeAttribute('data-colour-blind');
    current = { theme: id, scheme: sch, colourBlind: !!colourBlind };

    // The phone's address bar takes the page colour.
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = resolve(id, sch).color.bg.page;
    return current;
  }

  // ──────────────────────────────────────────────────────────────────
  // Public API
  // ──────────────────────────────────────────────────────────────────

  window.TOKENS = {
    primitives: primitives,
    semantic: semanticLight,        // base light layer
    themes: THEMES,
    resolve: resolve,               // (themeId, scheme, colourBlind) → semantic set
    schemesOf: schemesOf,           // themeId → ['light', 'dark']
    systemScheme: systemScheme,
    applyLook: applyLook,           // (themeId, scheme|null, colourBlind) → { theme, scheme, colourBlind }
    look: function () { return current; },
    active: function () { return resolve(current.theme, current.scheme); }
  };

  // Runs from <head> before the stylesheet applies and before first
  // paint, so the page never shows without its colours.
  injectTokens();
  var look = savedLook();
  applyLook(look.theme, look.scheme, look.colourBlind);
})();
