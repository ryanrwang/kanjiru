/*
 * Game modes, each a card in the play page's mode picker (step 10.2). The
 * main one, Kanjiru Classic: an answer of 4–6 parts, which may be 1 to 4
 * kanji (most are 2). Since 2026-11-09 it has no daily: every game is a
 * random puzzle, as many as you like (docs/DESIGN.md, "No dailies").
 *
 * Nothing else in the app hard-codes a mode or a length. A mode reads its
 * answers from one list in data/game/answers.json, which
 * tools/compile_game.py writes from the Keep words (its LISTS setting says
 * which words go in each list). To add a mode: a list there, an entry here,
 * and its name under mode.<id> in js/i18n/*.js.
 *
 * Fields
 *   id           stable key used in saves and puzzle numbers (never rename)
 *   length       kanji per answer, or null when its answers vary (each game
 *                takes its answer's length)
 *   answers      the list in data/game/answers.json it plays, or in a file
 *                of its own that answers.json `files` names, loaded only
 *                when the mode is opened (Idioms: tools/compile_game.py
 *                LISTS file; js/engine/data.js loadList())
 *   numeral      kanji shown on the mode card
 *   guesses      rows before the game is lost
 *   daily        has a daily puzzle, then more after it; without one, every
 *                game is a random puzzle (the play card's Play starts one)
 *   points       multiplier on every point earned in this mode
 *   palette      parts shown per puzzle: the answer's parts, the tiles in
 *                rules.js palette.always, and random decoys up to this many
 *                (times the level's paletteScale). In a mode that guesses
 *                whole kanji, the keys in all, 々 included (palette.js
 *                buildKeys())
 *   guess        what a guess is: 'parts' (the default, one part per cell)
 *                or 'kanji' (whole kanji from kanji keys, one cell each:
 *                Idioms). Its levels are the ones that guess the same
 *                (levels.js guess)
 *   freeMeaning  the meaning shows for free once this many guesses are used
 *                (0 = from the start, null = never), but only at a level
 *                with freeMeaning: true. No level offered now has it, so
 *                only the Meaning hint shows the meaning (levels.js)
 *   meaning      true: the meaning shows from the start, at any level, with
 *                the answer's kanji and part counts, above the board (the
 *                mode's own rule, not the level's: Reverse)
 *   noPowers     ids of hints this mode doesn't offer (js/config/powers.js):
 *                they're not in its hints modal and can't be used in it
 *   seal         its colour on its card, the same in every skin (tokens.js
 *                color.seal: shu, ai, matcha, sumi): the badge, and the
 *                mode's word in its title, so each mode looks like its own
 *   sealMove     how its badge moves when its card opens (styles.css
 *                .play-seal, app.js moveSeal()): press (stamped like a
 *                hanko), flip (a turn about its upright), count (counts up
 *                to its numeral in kanji, rules.js numerals: 一二三四)
 *   playable     the game screen can play it. It also needs answers (Keep
 *                words); until both, its card on the play page says Soon
 *   listed       a card in the play page's mode picker, in this order
 *   switches     the level switches its card shows, from levels.js (hard,
 *                guided); each mode keeps its own level (settings.levels)
 *   timer        optional: a clock per guess (step 10.4c), and a Timed
 *                switch on its card, on until the player turns it off
 *                (settings.timed). first, step, least: a row's seconds
 *                (20, then 2 fewer a row, 10 at least); pool: seconds for
 *                the whole game instead, unused ones carrying over (null:
 *                off); timeout: what a row that runs out does, 'drop' (an
 *                unfinished row is used up, nothing scored) or 'reveal' (the
 *                kanji filled in are scored, an empty cell a miss; whole-
 *                kanji modes only, else it drops); untimed: the points
 *                multiplier with Timed off. A full row is guessed as it is
 *                when time runs out
 *
 * k1–k4 were the first modes, one per answer length. They're retired (not
 * listed, not playable, no answer lists) but stay so old saves still read.
 */
export const MODES = [
  // Kanjiru Classic (the name changed 2026-12-18; the id stays).
  { id: 'main', length: null, answers: 'main', numeral: '漢', seal: 'shu', sealMove: 'press', guesses: 6, daily: false, points: 1, palette: 40, freeMeaning: 3, playable: true, listed: true, switches: ['hard', 'guided'] },
  // Kanjiru Reverse (step 10.2): Classic's answers, guessed from their
  // meaning, shown from the start with the kanji and part counts. Fewer
  // rows and fewer points, and no Meaning hint, which would show nothing.
  { id: 'reverse', length: null, answers: 'main', numeral: '逆', seal: 'ai', sealMove: 'flip', guesses: 4, daily: false, points: 0.75, palette: 40, freeMeaning: null, meaning: true, noPowers: ['meaning'], playable: true, listed: true, switches: ['hard', 'guided'] },
  // Kanjiru Idioms (四字熟語, step 10.4): four whole kanji a guess, from
  // 24 kanji keys (々 one of them), each cell green, yellow or grey with
  // the part mark; Hard only (Wordle's hard mode), since Guided would show
  // nothing. 6 rows, ×1 points (the user agreed, 2026-12-19).
  // Its timer (step 10.4c, the user agreed 2026-12-19): like speed chess,
  // a clock per row, timed by default, ×0.75 with it off.
  { id: 'idiom', length: 4, answers: 'idiom', numeral: '四', seal: 'matcha', sealMove: 'count', guesses: 6, daily: false, points: 1, palette: 24, guess: 'kanji', freeMeaning: null, playable: true, listed: true, switches: ['hard'],
    timer: { first: 20, step: 2, least: 10, pool: null, timeout: 'drop', untimed: 0.75 } },
  { id: 'k1', length: 1, answers: '1', numeral: '一', seal: 'sumi', sealMove: 'press', guesses: 6, daily: true, points: 1,   palette: 40, freeMeaning: 3, playable: false, listed: false, switches: [] },
  { id: 'k2', length: 2, answers: '2', numeral: '二', seal: 'sumi', sealMove: 'press', guesses: 6, daily: true, points: 1.5, palette: 50, freeMeaning: 3, playable: false, listed: false, switches: [] },
  { id: 'k3', length: 3, answers: '3', numeral: '三', seal: 'sumi', sealMove: 'press', guesses: 7, daily: true, points: 2,   palette: 56, freeMeaning: 3, playable: false, listed: false, switches: [] },
  { id: 'k4', length: 4, answers: '4', numeral: '四', seal: 'sumi', sealMove: 'press', guesses: 8, daily: true, points: 2.5, palette: 64, freeMeaning: 3, playable: false, listed: false, switches: [] }
];
