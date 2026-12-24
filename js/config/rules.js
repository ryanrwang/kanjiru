/*
 * Game rules that aren't points, modes or powers. The engine (js/engine/)
 * reads them from here, so tuning the game never touches its code.
 *
 * The daily schedule (its start date and the answer order) is data, not
 * config: tools/compile_game.py writes it to data/game/answers.json.
 */
export const RULES = {
  // The parts palette for one puzzle: every part of the answer, these
  // tiles, then decoys drawn at random until the mode's `palette` size
  // (modes.js) is reached. A daily's palette comes from its puzzle number,
  // so everyone gets the same one.
  palette: {
    // Always shown: 一, a real part of many answers.
    always: ['一'],
    // Shown too at a level with `strokeKeys` (Hard): the other single
    // strokes. No answer has one (compile_game.py LOOSE_STROKES), but a Hard
    // guess must make real kanji, and some need them. Elsewhere they were
    // dead keys (native audit, 2026-11-12).
    strokeKeys: ['丨', '丶', '丿', '乙', '亅'],
    // A decoy's chance = byUses × the jōyō kanji it appears in
    //                  + byNeighbour × the kanji it shares with an answer part.
    // Neighbours make more real kanji buildable from the palette.
    decoyWeight: { byUses: 1, byNeighbour: 20 },
    // A key whose part has other forms shows one of them small in its
    // corner (亻 on 人, 忄 on 心), the same at every level and in every game,
    // so it never gives the answer away (docs/DESIGN.md, "Key forms"). It's
    // the form the most jōyō kanji use, in at least minUses of them; a tie
    // goes to the one the answers use more (牜 on 牛, for 物). Never one in
    // skip: forms a reader takes for the key's own glyph (匸 for 匚, 巳 for 己).
    corner: { minUses: 5, skip: ['匸', '巳', '㔾', '母', '毌', '⺷', '夾', '氺'] }
  },

  // Parts drawn with a dot in the middle wherever they show as a part
  // (keys, board, the guide's frames, hint cards, result, history), so they
  // never pass for a lookalike tile: 囗 for 口 (2026-12-12, the user played
  // 囗 meaning 口). The dot is the guide's dot for a hidden part: something
  // goes inside. Never in a whole kanji (国 stays 国). js/play/glyph.js.
  dotInside: ['囗'],

  // The keyboard of a whole-kanji game (Kanjiru Idioms, step 10.4; a level
  // with kanjiKeys): the mode's `palette` keys in all (modes.js), the
  // answer's kanji and decoys (js/engine/palette.js buildKeys()).
  kanjiKeys: {
    // The repeat mark: a key of its own, always there (so it gives nothing
    // away), and a cell of its own (正々堂々). Not a kanji in the data, so
    // its stroke count is here (Stroke count shows it).
    repeat: { char: '々', strokes: 3 },
    // The decoys, in this order, until the keys are full (step 10.4c: a
    // player who knows the idiom shouldn't just spot its four kanji).
    // Numerals: when the answer has one, up to `extra` other numerals, so
    // 一石二鳥 can't be told by its numbers.
    numerals: { chars: '一二三四五六七八九十百千万', extra: 3 },
    // Lookalikes: up to `each` per answer kanji. From `groups` (kanji that
    // look alike whole), else a kanji with the same parts in the same places
    // but one swapped, added or taken away, and no more than `strokes`
    // strokes more or fewer (時: 持 待; 休: 体).
    lookalikes: {
      each: 1,
      strokes: 1,
      groups: ['未末朱', '土士', '人入八', '大犬太', '日目', '千干', '刀力', '牛午', '天夫', '右石', '王玉主', '鳥島', '白自百', '九丸', '失矢', '木本', '田由甲申', '見貝', '手毛', '夕多', '万方', '上止']
    },
    // Rivals: this share of the decoys are other idioms' kanji where that
    // idiom shares a kanji with the answer, a whole idiom at a time, so a
    // wrong idiom can be built from the keys.
    rivals: 0.3,
    // This share of the decoys share a part with an answer kanji, so parts
    // still matter. The rest are kanji of other idioms.
    shared: 0.3,
    // Decoys sharing a part are familiar kanji: with a JLPT level, or at
    // least this common (KANJIDIC frequency rank).
    maxFreq: 2500
  },

  // The part mark on a whole-kanji guess (Idioms): a grey or yellow kanji
  // that shares a part with the answer's kanji in its cell shows a dot.
  // These parts don't count: single strokes are in too many kanji to say
  // anything. Off for now (show: false, the user asked, 2026-12-19: the
  // dot meant nothing to them unexplained); the decoy keys still use
  // ignore to find kanji that share a part (kanjiKeys.shared).
  partMark: { show: false, ignore: ['一', '丨', '丶', '丿', '乙', '亅'] },

  // The guess timer (step 10.4c; each mode's own numbers are its `timer`
  // in modes.js). blank: what an empty cell is in a row that ran out of
  // time (a kanji of its own with no parts, so it scores as a miss).
  // say: the seconds left that screen readers hear; late: the seconds left
  // when the row starts to pulse. photoFinish and quick: seconds, for the
  // timed achievements (a win with under photoFinish left; every guess
  // under quick).
  timer: { blank: '\u3000', say: [10, 5], late: 5, photoFinish: 3, quick: 5 },

  // A guess must be built only from the palette's parts.
  guessFromPalette: true,

  // The header: whether the overall win streak shows beside the points
  // (app.js; hidden for now, the user asked, 2026-12-19). The cards, the
  // Points page and the result card show streaks either way.
  header: { streak: false },

  // The kanji numerals a mode's badge counts through when its card opens
  // (modes.js sealMove: count; Idioms counts 一 二 三 四).
  numerals: '一二三四五六七八九十',

  // Practice answers skip the most recent ones played in that mode.
  practice: { avoidRecent: 30 },

  // The play page's tip to add Kanjiru to the home screen (js/install.js):
  // on a phone, once there's progress to lose. "Not now" puts it off this
  // many days. iOS clears an unvisited site's saves after 7.
  installTip: { laterDays: 14 },

  // Typing parts on a physical keyboard (js/play/keys.js): the keyboard's
  // rows of keys, by position (KeyboardEvent.code, so any layout works).
  // The game's keys take them row by row, in the same places: at a
  // desktop's 11 keys a row, Q to [, A to ', Z to N (2026-11-11, the user
  // agreed). A key past the end of its row has no letter.
  typing: {
    rows: [
      ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
      ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'],
      ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash']
    ]
  },

  // Undo (js/store.js, step 9.2): how many days the save from before a
  // Replace, a Merge, Reset achievements or Delete all data is kept.
  undo: { days: 7 },

  // Debug mode is hidden (2026-11-10, the user asked): tapping About's
  // title in Settings this many times within `within` ms shows its section
  // and turns it on (js/settings.js).
  debugTaps: { count: 8, within: 3000 },

  // The share text after a game: one square per part, per guess, and a
  // mark when the game used a hint or power (the free meaning doesn't count).
  // show: false hides it on the result card for now (2026-11-08).
  // marksColourBlind: the squares while colour-blind mode is on.
  share: {
    show: false,
    marks: { hit: '🟩', near: '🟨', other: '🟨', miss: '⬜' },
    marksColourBlind: { hit: '🟧', near: '🟦', other: '🟦', miss: '⬜' },
    hints: '💡'
  }
};
