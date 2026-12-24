/*
 * English interface text. This file is the reference: every key here must
 * exist in every other language file (validate() warns when one is missing).
 * {name} placeholders are filled in by t(key, { name: … }).
 * Catalogue text is keyed by the catalogue id: mode.<id>, level.<id>,
 * skin.<slot>.<id>, power.<id>, achievement.<id>.
 */
export default {
  meta: {
    description: 'A kanji word puzzle: guess the word from its parts.'
  },

  header: {
    home: 'Play',
    points: 'Points',
    wallet: 'Your points: {amount}. Open Points',
    walletNew: 'Your points: {amount}, and a new look. Open Points',
    shrine: 'Omikuji: draw a fortune',
    // The overall streak, beside the points while one is going.
    streak: 'Win streak: {n} in a row. Open Points',
    streakTitle: 'Win streak',
    game: 'Play',
    hints: 'Hints: you have {n}. Open hints',
    // Points, Settings and About: back where you came from.
    close: 'Close'
  },

  // What the tiles' colours are called, for {hit}, {near} … in any text
  // (js/i18n.js): plain, and while colour-blind mode is on.
  tileWords: {
    plain: { hit: 'green', Hit: 'Green', hits: 'greens', Hits: 'Greens', near: 'yellow', Near: 'Yellow' },
    colourBlind: { hit: 'orange', Hit: 'Orange', hits: 'orange tiles', Hits: 'Orange tiles', near: 'blue', Near: 'Blue' }
  },

  currency: {
    name: 'Koban',
    amount: '{n} pts',
    unit: 'pts'
  },

  // How to play, the play page's intro: a worked example.
  howto: {
    title: 'How to play',
    lead: 'Guess the word from its parts.',
    body: 'Fill in the word’s parts in writing order, like letters in Wordle. Where one kanji ends and the next begins is part of the puzzle.',
    hit: 'Right part, right spot',
    near: 'Right part, wrong spot',
    miss: 'Not in the answer',
    // Under the little game, with a mouse only (2026-11-11).
    keys: 'On a keyboard, press the letter on a key to type its part.',
    // The lines under the little game, one per step (js/howto.js).
    step: {
      type: 'Tap parts to fill a row, in writing order.',
      colours: '{Hit}: right spot. {Near}: wrong spot. Grey: not in the word.',
      use: 'Use the colours for the next guess.',
      closer: 'Three right. Two parts are in the word, in other cells.',
      split: 'Where one kanji ends is up to you to work out.',
      solved: 'Solved: {answer}. You get 6 tries.'
    }
  },

  // Every game played, under the play card (js/history.js).
  history: {
    // Kanjita: kanjiru in the past tense (2026-11-10, the user's name for it).
    title: 'Kanjita',
    count: '{n} played · {won} solved',
    won: 'Solved in {n}',
    lost: 'Not solved',
    gaveUp: 'Gave up',
    more: 'Show {n} more',
    delete: 'Delete',
    deleteLabel: 'Delete {answer}',
    deleteTitle: 'Delete this game?',
    deleteBody: '{answer} leaves your games and your stats, for good.',
    deleteYes: 'Delete game',
    deleteDesc: 'Points, hints and achievements it earned stay yours.',
    deleted: 'Deleted {answer}.'
  },

  // The mode picker (step 10.2): a card per mode, one open at a time, with
  // its switches, then its main button naming the mode, and New game for a
  // game on the go. (Or today's daily, in a mode with one.)
  play: {
    modes: 'Modes',
    soon: 'Coming soon',
    soonTag: 'Soon',
    loading: 'Loading…',
    loadFailed: 'The game didn’t load. Check your connection and reload.',
    practiceOnly: 'No daily yet. Keep playing for points.',
    daily: 'Daily #{n}',
    ready: 'Guess today’s word from its parts in {rows} tries.',
    going: '{n} of {rows} guesses used · {level}',
    // A game on the go, on its card: the row it's on.
    row: 'Row {n} of {rows}',
    rowLevel: 'Row {n} of {rows} · {level}',
    // The flag beside Continue, after giving up (app.js endFromCard).
    gaveUp: 'You gave up. The answer was {answer}.',
    won: 'Solved in {n} ✓ · {level}',
    lost: 'Not solved today · {level}',
    level: 'Level',
    mult: '×{mult} pts',
    hard: {
      name: 'Hard',
      body: 'Guesses must make real kanji and keep what you’ve found.',
      // Idioms' Hard (whole kanji): Wordle's hard mode.
      bodyKanji: '{Hits} stay put, and kanji you’ve found are used again.'
    },
    guided: {
      name: 'Guided',
      body: 'Shows where each kanji starts and what goes where.'
    },
    // A mode with a timer (step 10.4c): its card's Timed switch. The tag
    // is what turning it off pays.
    timed: {
      name: 'Timed',
      body: 'A clock on each guess: {first} seconds, then {step} fewer each row.',
      tag: 'Off ×{mult} pts'
    },
    start: 'Play',
    continue: 'Continue',
    // The open card's main button names its mode (mode.<id>.short).
    startMode: 'Play {mode}',
    continueMode: 'Continue {mode}',
    newGame: 'New game',
    // Small over each mode's name on its card.
    brand: 'Kanjiru',
    // A card's streak, read out (it shows as 🔥 and the number).
    streak: 'Win streak: {n} in a row',
    result: 'See result',
    more: 'Play again',
    nextDaily: 'Next daily in'
  },

  game: {
    // The guess timer (step 10.4c).
    timer: {
      left: '{n} seconds left',
      out: 'Time’s up',
      rowOut: 'Row {n}: time ran out',
      rowOutWith: 'Row {n}: time ran out, {parts}'
    },
    home: 'Back to start',
    // Reverse: under the meaning over the board, the answer's size.
    brief: { size: '{kanji} kanji · {parts} parts' },
    listSep: ', ',
    meaningSep: ', ',
    layoutSep: ' · ',
    board: 'Your guesses',
    rowLabel: 'Guess {n}: {word}. {parts}',
    rowLabelParts: 'Guess {n}: {parts}',
    cells: 'Next guess: {n} of {cells} cells filled',
    cellEmpty: '{cell}, empty',
    cellFilled: '{cell}: {part}',
    cellShown: '{cell}: {part}, shown by a hint',
    cellGhost: '{cell}, empty: a hint showed {part} here. Tap again to put it in',
    cellNumber: 'Cell {n}',
    cellPlace: 'Cell {n}, {place}',
    shape: 'Cells: {places}',
    placeOfSlot: '{n}: {place}',
    palettePlace: 'Parts for {place}',
    frameLabel: 'The kanji so far: {parts}',
    framePart: '{part} {place}',
    frameEmpty: 'no parts found yet',
    frameUnknown: 'nothing known yet',
    frameSolved: 'Solved: {kanji}',
    guess: 'Guess',
    delete: 'Delete',
    palette: 'Parts',
    // Idioms' keyboard: whole kanji (step 10.4).
    paletteKanji: 'Kanji',
    keysHelpKanji: 'Arrow keys move between kanji. Enter or Space puts one in the selected cell; Backspace takes it out. On a keyboard, a key\'s letter types its kanji.',
    // Idioms: the dot on a grey or yellow kanji, read out after its mark.
    partMark: 'shares a part with the answer’s kanji here',
    keysHelp: 'Arrow keys move between parts. Enter or Space puts one in the selected cell; Backspace takes it out. On a keyboard, a key\'s letter types its part.',
    // A key's name on a button, with a mouse (2026-11-11).
    key: {
      enter: 'Enter',
      esc: 'Esc'
    },
    // A kanji guide frame's tooltip: it opens the kanji card.
    frameOpen: 'Open the kanji card',
    cellsHelp: 'Left and right arrows pick a cell.',
    debugCells: 'answer cell {cells}',
    soon: 'This mode is coming soon: its words need reviewing first.',
    on: 'On',
    kun: 'Kun',
    mark: {
      hit: 'right spot',
      near: 'wrong spot',
      other: 'in another kanji',
      miss: 'not in the answer'
    },
    // The Arrows hint, after a yellow tile's mark: which way its part lies.
    way: {
      left: 'its part is to the left',
      right: 'its part is to the right'
    },
    // The same for a yellow kanji (Idioms).
    wayKanji: {
      left: 'its cell is to the left',
      right: 'its cell is to the right'
    },
    markParts: {
      hit: 'in this kanji',
      other: 'in another kanji',
      miss: 'not in the answer'
    },
    clue: {
      meaning: 'Meaning',
      free: 'free',
      meaningSoon: 'The meaning shows for free after guess {n}.',
      reading: 'Reading',
      strokes: 'Strokes',
      strokesN: '{n} strokes',
      again: 'Tap to see it again',
      guide: 'Kanji',
      layout: 'Layout'
    },
    powers: {
      title: 'Hints',
      use: 'Use',
      back: 'Back',
      close: 'Close',
      count: '×{n}',
      // Debug mode: every hint free.
      free: 'Free',
      freeLabel: 'Free in debug mode',
      freeNote: 'Free in debug mode: none are used up.',
      held: 'You have {n}',
      confirmUse: 'Use {name}?',
      confirmUseYes: 'Use it',
      left: 'You have {n}. {left} left after this.',
      used: '{name} used.',
      swept: 'Swept away {n} parts that aren’t in the answer.',
      pointed: '{n} {near} tiles now point the way to their part.',
      pointLater: 'From now on, {near} tiles point the way to their part.',
      // Idioms (whole kanji).
      sweptKanji: 'Swept away {n} kanji that aren’t in the answer.',
      pointedKanji: '{n} {near} kanji now point the way to their cell.',
      pointLaterKanji: 'From now on, {near} kanji point the way to their cell.',
      partShown: 'A part of kanji {n} is in its frame above the board.',
      bought: 'Bought. You have {n}.',
      why: {
        none: 'You have none. Buy one, or win for a chance at a bonus hint.',
        before: 'Only before your first guess.',
        during: 'Only after your first guess.',
        useless: 'It wouldn’t show anything new.',
        over: 'The game is over.',
        mode: 'Only for answers of {n} or more kanji.',
        off: 'This mode doesn’t offer it.',
        unknown: 'Not in this mode.'
      }
    },
    // What a hint shows when it's used (js/play/reveal.js).
    reveal: {
      kanji: 'Kanji {n}',
      done: 'Done'
    },
    // Ending early: the flag in the header during a game (js/play/screen.js endGame).
    end: {
      open: 'End game',
      title: 'End this game?',
      giveUp: 'Give up',
      giveUpDesc: 'See the answer. Counts as a loss.',
      new: 'New puzzle',
      newDesc: 'Skip this one. It isn’t counted.',
      skipped: 'A new puzzle. The last one wasn’t counted.',
      gaveUp: 'You gave up. Here’s the answer.'
    },
    errors: {
      slots: 'Fill all {cells} cells first.',
      'not-real': 'Those parts don’t make real kanji in that order. Try another mix.',
      'keep-shown': '{part} goes in cell {cell}: a hint showed it there.',
      'keep-hit': '{part} stays in cell {cell}: you found it there.',
      'use-near': 'Use {part}: you found it in the word.',
      level: 'That kind of guess isn’t used at this level.',
      over: 'The game is over.',
      length: 'The answer is {n} kanji long.',
      'not-kanji': 'Guess a jōyō kanji.',
      'not-in-palette': 'That kanji has a part that isn’t in this puzzle.',
      repeat: 'You already guessed that.',
      'not-a-word': 'That isn’t a word.'
    }
  },

  pos: {
    left: 'left',
    right: 'right',
    top: 'top',
    bottom: 'bottom',
    outer: 'outside',
    inner: 'inside',
    whole: 'whole',
    none: 'across'
  },

  // Place names over narrow cells on the board.
  posShort: {
    left: 'L',
    right: 'R',
    top: 'top',
    bottom: 'btm',
    outer: 'out',
    inner: 'in',
    whole: 'all',
    none: '—'
  },

  result: {
    gift: {
      title: 'Bonus hint!',
      why: 'For solving in {n} guesses or fewer. Use it in any game.'
    },
    won: 'Solved in {n}!',
    lost: 'Out of guesses',
    gaveUp: 'You gave up',
    parts: 'Parts',
    points: 'Points',
    pointsEarned: '+{n} pts',
    pointsWhy: 'parts {parts} + solve {solve}, ×{mult}',
    pointsWhyKanji: 'kanji {parts} + solve {solve}, ×{mult}',
    rewards: 'Rewards',
    balance: 'You have {icon} {n} pts',
    spend: 'Spend them',
    streak: 'Win streak',
    streakDays: '{n} in a row',
    // Under the overall streak: this mode's own.
    streakMode: '{mode}: {n} in a row',
    share: 'Share',
    copied: 'Copied. Paste it anywhere.',
    copyManually: 'Select the text above and copy it.',
    nextDaily: 'Next daily in',
    practice: 'Play again',
    again: 'New game',
    done: 'Done',
    source: 'Meanings and readings from JMdict and KANJIDIC (EDRDG).',
    credits: 'Credits'
  },

  share: {
    daily: 'Kanjiru {numeral} #{puzzle} {level} {score}{hints}',
    practice: 'Kanjiru {numeral} {level} {score}{hints}'
  },

  // The Points page: the wallet at the top.
  points: {
    title: 'Points',
    wallet: 'Your points',
    hints: 'Hints held',
    streak: 'Win streak',
    // Under the wallet: each mode's own streak.
    modeStreak: '{mode}: {n} in a row',
    achievements: 'Achievements',
    of: '{n} of {total}'
  },

  looks: {
    title: 'Looks',
    note: 'Mix and match every slot',
    lockPoints: '{cost} pts',
    lockAchievement: '{name}',
    // The By season hat: free with the four seasons' hats.
    lockOwns: 'With 4 hats',
    locked: 'Locked',
    inUse: 'In use',
    // A look owned but never put on (bought, won or earned).
    new: 'New',
    // A seasonal look's window (skins.js available), under its name.
    season: 'Seasonal · {from}–{to}',
    albumShop: 'The Daruma’s clothes and the scroll’s brocade are in the album’s shop.'
  },

  powers: {
    title: 'Hints & powers',
    note: 'Use them in a game',
    earnedOnly: 'Earned only',
    whenBoth: 'Before or during a game',
    whenBefore: 'Before your first guess',
    whenDuring: 'During a game',
    minLength: 'Answers of {n}+ kanji',
    have: 'You have {n}'
  },

  // Buying, on the Points page and in a game's hint sheet.
  shop: {
    buyFor: 'Buy · {cost} pts',
    // A hint's Buy button shows its price alone; this is what it's called.
    buyLabel: 'Buy {name} for {cost} pts',
    confirm: 'Spend {cost} of your {have} pts on {name}? You’ll have {left} left.',
    confirmTitle: 'Buy {name}?',
    confirmYes: 'Buy for {cost} pts',
    cancel: 'Cancel',
    dontAsk: 'Don’t ask again before buying hints',
    have: 'Held {n}/{hold}',
    full: 'The most you can hold is {hold}',
    short: '{n} more pts needed',
    soon: 'Coming soon',
    season: 'Out of season',
    seasonal: 'Sold only in its season, {from} to {to}, every year. Once bought, it’s yours all year.',
    owned: 'Yours',
    ownedSoon: 'Yours · coming soon',
    byAchievement: 'Achievement',
    earn: '“{name}”: {desc}',
    bought: '{name} bought: you have {n}. {left} pts left.',
    boughtSkin: '{name} is yours and on. {left} pts left.'
  },

  reward: {
    points: '+{n} pts',
    spent: '−{n} pts',
    hint: '{icon} {name}',
    hints: '{icon} {name} ×{n}',
    sep: '\u00a0· ',   // the dot ends a line, never starts one
    names: '\u00a0· ',   // between rewards' names
    and: ', ',
    streak: '{n} wins in a row!',
    drop: 'Bonus hint',
    achievement: 'Achievement: {name}',
    achievements: '{n} achievements earned',
    several: '{n} rewards',
    unlocks: 'Unlocks {name}'
  },

  achievements: {
    title: 'Achievements',
    note: '{n} of {total} earned',
    earned: 'Earned {date}',
    progress: '{n} of {goal}',
    best: 'Best so far: {n}'
  },

  toast: {
    dismiss: 'Dismiss'
  },

  // Undo (js/undo.js): in the toast after something replaced the save, and
  // in Settings, Start over, while the save from before it is kept.
  undo: {
    button: 'Undo',
    done: 'Undone. Your progress is back as it was.',
    gone: 'There’s nothing left to undo.',
    promise: 'You can undo this for {days} days.',
    title: 'Undo: {what}',
    note: 'Your progress as it was on {date} is kept until {until}.',
    forget: 'Delete for good',
    forgotten: 'The kept progress is deleted.',
    what: {
      replace: 'Replace this device',
      merge: 'Merge both',
      achievements: 'Reset achievements',
      all: 'Delete all data'
    },
    ask: {
      title: 'Undo “{what}”?',
      body: 'Your progress goes back to how it was on {date}. Anything you’ve played, earned or bought since then goes.',
      yes: 'Undo it',
      desc: 'This can’t be undone itself.'
    },
    forgetAsk: {
      title: 'Delete the kept progress?',
      body: 'After this, “{what}” can’t be undone. Your progress now stays as it is.',
      desc: 'It can’t be brought back.'
    }
  },

  // The ask before something big (js/confirm.js).
  confirm: {
    cancel: 'Cancel',
    close: 'Close',
    step: 'Step {n} of {of}'
  },

  settings: {
    open: 'Settings',
    title: 'Settings',
    language: 'Language',
    scheme: {
      title: 'Appearance',
      auto: 'Auto',
      light: 'Light',
      dark: 'Dark',
      fixed: '{name} has one colour scheme only.'
    },
    colourBlind: {
      name: 'Colour-blind mode',
      note: 'Orange and blue tiles in place of green and yellow, each with its own mark.'
    },
    hints: {
      title: 'Hints',
      name: 'Ask before buying',
      body: 'Buying a hint asks first, with its price and the points left.'
    },
    // Omikuji's draw asks first; its Don't ask again turns this off.
    omikuji: {
      title: 'Omikuji',
      name: 'Ask before drawing',
      body: 'A draw asks first, with its price and the points left.'
    },
    debug: {
      title: 'Debug',
      name: 'Debug mode',
      body: 'For testing: numbered dots on the game’s keys show the answer in writing order, and every hint in a game is free.',
      clear: 'Clear looks and hints',
      clearTitle: 'Clear looks and hints?',
      clearBody: 'Every look you bought or won goes back on the shelf, and every hint you hold goes.',
      clearKeep: 'Games, points and achievements stay, and so do looks an achievement unlocked.',
      clearConfirm: 'Clear them',
      clearDesc: 'For testing. It can’t be undone.',
      cleared: 'Looks and hints cleared.',
      unlocked: 'Debug mode is on.',
      locked: 'Debug mode is off.',
      pointsLabel: 'Points to add',
      placeholder: 'Points',
      add: 'Add points',
      added: 'Added {n} points. You have {total}.',
      badPoints: 'Type a whole number above 0.'
    }
  },

  // The first visit: the language picker (each language's own words, so
  // title is the same in both), then a tip at the gear; and the first
  // game's welcome bonus card at the hints button.
  welcome: {
    lang: {
      title: 'Language · 言語',
      play: 'Play in English',
      later: 'Not now'
    },
    langTip: {
      body: 'Change the language any time in Settings.',
      close: 'Close the tip'
    },
    tip: {
      title: 'Welcome bonus',
      button: 'Buy a hint',
      later: 'Maybe later'
    }
  },

  // Starting over, in Settings: reset achievements, or delete everything
  // (three asks, the last one typed).
  reset: {
    title: 'Start over',
    achievements: {
      name: 'Reset achievements',
      note: 'Earn them again from zero. Your games, points, hints and looks bought stay.',
      button: 'Reset achievements',
      title: 'Reset achievements?',
      body: 'Every achievement goes back to unearned, and only games you play from now on count toward them.',
      keep: 'Your games, points, hints and looks bought stay. Rewards already paid aren’t paid again, and looks an achievement unlocked lock until you earn it again.',
      confirm: 'Reset achievements',
      confirmDesc: 'Start them again from zero.',
      done: 'Achievements reset.'
    },
    all: {
      name: 'Delete all data',
      note: 'Every game, point, hint, look and achievement on this device. Three steps to confirm.',
      button: 'Delete all data',
      title1: 'Delete all your progress?',
      body1: 'This deletes everything Kanjiru has saved on this device:',
      counts: '{games} games played, {points} pts, {hints} hints, {achievements} achievements, and every look you bought.',
      stays: 'Your language and light or dark setting stay.',
      next: 'Continue',
      nextDesc: 'Two more steps before anything is deleted.',
      title2: 'Are you sure?',
      body2: 'You can undo this for {days} days, in Settings under Start over. After that, your progress can’t be brought back unless you have a copy.',
      backup: 'To keep a copy for longer, cancel and use Copy save text in Move your progress first.',
      sure: 'Yes, I’m sure',
      sureDesc: 'Last step: type {word}.',
      title3: 'Type {word} to delete',
      word: 'DELETE',
      typeLabel: 'Confirmation word',
      typeHint: 'Type {word} below',
      delete: 'Delete everything and restart',
      deleteDesc: 'Kanjiru reloads, and you start fresh on the home page.',
      done: 'Everything is deleted. You’re starting fresh.'
    }
  },

  // Adding Kanjiru to the home screen (js/install.js): a tip on the play
  // page, and a section in Settings.
  install: {
    title: 'Add Kanjiru to your home screen',
    why: {
      ios: 'Safari clears a site’s saved progress after 7 days without a visit. From your home screen, it’s kept.',
      android: 'It opens full screen, like an app, with your progress.',
      other: 'On a phone it opens like an app. On iPhone it also keeps your progress, which Safari clears after 7 days without a visit.'
    },
    ios: {
      name: 'iPhone and iPad',
      share: 'In Safari, tap Share (on iOS 26, it’s under ⋯).',
      add: 'Tap Add to Home Screen, then Add.',
      move: 'Kanjiru on your home screen starts empty. To bring your progress, tap Get a code in Settings here, then enter it in the app’s Settings.'
    },
    android: {
      name: 'Android',
      menu: 'In Chrome, tap ⋮, then Add to Home screen or Install app.',
      keeps: 'Your progress comes with it.'
    },
    button: 'Install',
    later: 'Not now',
    backup: 'The save text below is a backup too, wherever you play.',
    tipBackup: 'Your save text in Settings is a backup too.'
  },

  // The About page (js/about.js, #about from Settings): the game, your
  // progress and the credits. EDRDG asks for its credit on a screen of its own.
  // What's new (js/news.js, js/config/news.js): the sheet a returning
  // player sees once, and the tour its Show me runs.
  news: {
    // The Settings row; each entry's own title is its sheet's.
    title: 'What’s new',
    entry: {
      'shrine-modes-album': 'Winter Update'
    },
    close: 'Close',
    show: 'Show me',
    open: 'Show what’s new',
    step: '{n} of {of}',
    next: 'Next',
    done: 'Done',
    item: {
      omikuji: {
        name: 'Omikuji',
        desc: 'Draw a fortune at the shrine for points, hints and looks.',
        tip: 'Tap ⛩️ to draw a fortune. A draw costs points, and can win points, hints or a look.'
      },
      modes: {
        name: 'Two new modes',
        desc: 'Reverse gives you the meaning first. Idioms: guess a four-kanji idiom, a whole kanji at a time.',
        tip: 'Open a card to play it: Reverse starts from the meaning, and Idioms is four whole kanji against the clock.'
      },
      album: {
        name: 'The album',
        desc: 'Every game you play, painted on a scroll, with a Daruma to dress up.',
        tip: 'Your games, painted on a scroll. Tap a word for its stroke order, and dress the Daruma in the album’s shop.',
        // Before a first game: a stand-in where the album's card will be.
        ghost: 'Appears after your first game',
        tipEmpty: 'Your album appears here once you finish a game.'
      }
    }
  },

  about: {
    title: 'About',
    open: 'About and credits',
    lead: 'A kanji word puzzle: guess the word from its parts, like Wordle.',
    name: 'The name is 感じる (kanjiru, “to sense”), with the 漢 of 漢字 (kanji).',
    by: 'Made by Ryan Wang',
    privacy: {
      title: 'Your progress',
      body: 'No account needed. Your progress is saved in this browser only. A transfer code keeps a copy on the server until it’s used, 15 minutes at most.'
    },
    credits: {
      title: 'Credits',
      note: 'Thank you',
      edrdg: 'Kanjiru uses the JMdict and KANJIDIC dictionary files. These files are the property of the Electronic Dictionary Research and Development Group, and are used in conformance with the Group’s licence.',
      data: 'Kanjiru’s word and parts data adapt these sources, so they’re shared under CC BY-SA 4.0, with the source code.'
    },
    source: {
      jmdict: { name: 'JMdict', by: 'EDRDG. JSON by Dmitry Shpika (jmdict-simplified)', use: 'The words: spelling, reading and English meanings.' },
      kanjidic: { name: 'KANJIDIC2', by: 'EDRDG', use: 'Each kanji’s meanings, readings, stroke count and frequency.' },
      kanjivg: { name: 'KanjiVG', by: 'Ulrich Apel and contributors', use: 'Each kanji’s parts, their places and writing order, drawings of parts some fonts lack, and the stroke order on the album’s cards.' },
      waller: { name: 'JLPT lists', by: 'Jonathan Waller (JLPT Resources). JMdict links by Stephen Kraus (yomitan-jlpt-vocab)', use: 'Which kanji and words are N5 to N3, so answers stay learnable.' },
      noto: { name: 'Noto Sans CJK JP and Noto Serif CJK JP', by: 'Adobe and Google', use: 'The fonts, cut to the game’s characters and renamed, and the 金 on the points’ coin.' },
      yuji: { name: 'Yuji Syuku', by: 'The Yuji Project Authors (Kinuta Font Factory)', use: 'The brush font of the album’s words, cut to them and renamed.' }
    },
    link: {
      project: 'Project page',
      edrdg: 'EDRDG',
      licence: 'EDRDG licence',
      json: 'jmdict-simplified',
      site: 'tanos.co.uk (archived)',
      lists: 'yomitan-jlpt-vocab',
      noto: 'noto-cjk',
      yuji: 'Yuji',
      code: 'Source code'
    }
  },

  transfer: {
    title: 'Move your progress',
    intro: 'Your progress is saved in this browser. To play on another device, move it there.',
    notSaving: 'This browser isn’t saving progress (private browsing?), so anything you receive lasts only until you close the page.',
    send: {
      title: 'Send to another device',
      body: 'Get a one-time code, then enter it on your other device.',
      button: 'Get a code',
      again: 'Get a new code',
      busy: 'Getting a code…',
      codeLabel: 'Your code: {code}',
      expires: 'Works once · expires in {time}',
      expired: 'That code has expired. Get a new one.'
    },
    receive: {
      title: 'Receive from another device',
      body: 'On your other device, open Settings and tap “Get a code”. Then enter the code here.',
      label: 'Transfer code',
      placeholder: 'Code',
      button: 'Receive',
      busy: 'Receiving…'
    },
    ask: {
      title: 'This device has progress of its own. What should happen to it?',
      merge: 'Merge both',
      mergeDesc: 'Keeps the games from both devices and recounts streaks. Points and hints from both add up. You can undo it for {days} days.',
      replace: 'Replace this device',
      replaceDesc: 'This device’s own progress makes way. You can undo it for {days} days.',
      cancel: 'Cancel'
    },
    done: {
      received: 'Progress received.',
      merged: 'Progress from both devices merged.'
    },
    text: {
      title: 'Save text (backup)',
      body: 'Your whole save as text. Keep a copy somewhere safe, or paste one in. No code needed.',
      copy: 'Copy save text',
      paste: 'Paste save text',
      load: 'Load',
      copied: 'Copied. Paste it somewhere safe.',
      copyManually: 'Select the text above and copy it.',
      copyLabel: 'Your save text',
      pasteLabel: 'Paste a save text here'
    },
    errors: {
      offline: 'Couldn’t reach the server. Check your connection and try again.',
      server: 'Something went wrong on the server. Try again in a moment.',
      method: 'Something went wrong. Try again.',
      'bad-request': 'Something went wrong. Try again.',
      'too-large': 'This save is too big to send by code. Use the save text instead.',
      'bad-save': 'This save couldn’t be read. Use the save text instead.',
      'bad-code': 'Enter the code shown on your other device.',
      'not-found': 'No transfer has that code. Check it, or get a new one: each code works once.',
      expired: 'That code has expired. Get a new one on the other device.',
      'rate-limited': 'Too many tries. Wait a few minutes, then try again.',
      'not-a-save': 'That isn’t a Kanjiru save.',
      'newer-version': 'That save is from a newer version of Kanjiru. Reload this page, then send it again.'
    }
  },

  // Each mode: its card's name, the short name its buttons use ("Play
  // Classic"), and a line on how it plays (2026-12-18, the user's names).
  mode: {
    main: { name: 'Kanjiru Classic', short: 'Classic', desc: 'Guess the word from its parts.' },
    reverse: { name: 'Kanjiru Reverse', short: 'Reverse', desc: 'Guess the word from its meaning.' },
    idiom: { name: 'Kanjiru Idioms', short: 'Idioms', desc: 'Guess the four-kanji idiom.' },
    k1: { name: 'One kanji', short: 'One kanji', desc: '' },
    k2: { name: 'Two kanji', short: 'Two kanji', desc: '' },
    k3: { name: 'Three kanji', short: 'Three kanji', desc: '' },
    k4: { name: 'Four kanji', short: 'Four kanji', desc: '' }
  },

  level: {
    easy: { name: 'Easy', desc: 'Guess kanji from a list the parts make, with meanings. (Retired.)' },
    normal: { name: 'Normal', desc: 'The word’s parts in writing order, one per cell. You work out where each kanji starts.' },
    hard: { name: 'Hard', desc: 'Every guess must make real kanji, and use what you’ve found: {hits} stay put, and parts found are used again.' },
    guided: { name: 'Guided', desc: 'Shows each kanji’s cells and places, a frame per kanji with the parts found, and dims the parts that can’t go in the cell.' },
    'guided-hard': { name: 'Guided · Hard', desc: 'Guided and Hard together.' },
    kanji: { name: 'Normal', desc: 'Four whole kanji a guess, from the kanji keys.' },
    'kanji-hard': { name: 'Hard', desc: 'Use what you’ve found: {hits} stay put, and kanji found are used again.' }
  },

  slot: {
    theme: 'Colours',
    tiles: 'Tile reveal',
    effect: 'Win effect',
    icons: 'Hint icons',
    paper: 'Board paper',
    keys: 'Key style',
    coin: 'Coin design',
    // The album's shop (js/config/album.js).
    hat: 'Hat',
    outfit: 'Outfit',
    held: 'Held item',
    face: 'Face',
    pose: 'Pose',
    brocade: 'Scroll brocade',
    scenery: 'Scenery'
  },

  skin: {
    theme: {
      default: 'Classic',
      ai: 'Ai 藍',
      matcha: 'Matcha 抹茶',
      sakura: 'Sakura 桜',
      fuji: 'Fuji 藤',
      sumi: 'Sumi 墨',
      urushi: 'Urushi 漆',
      kinpaku: 'Kinpaku 金箔'
    },
    tiles: {
      flip: 'Flip',
      fade: 'Fade',
      turn: 'Turn',
      drop: 'Drop',
      wipe: 'Brush wipe',
      ink: 'Ink bleed',
      shoji: 'Shoji 障子',
      stamp: 'Hanko stamp'
    },
    effect: {
      none: 'None',
      draw: 'Brush draw',
      wave: 'Wave',
      confetti: 'Confetti',
      petals: 'Petal fall',
      glow: 'Gold shine',
      seal: 'Seal 印',
      hanabi: 'Hanabi 花火'
    },
    icons: {
      emoji: 'Emoji',
      badge: 'Badge',
      seal: 'Seal',
      illustrated: 'Illustrated'
    },
    paper: {
      plain: 'Plain 無地',
      washi: 'Washi 和紙',
      genko: 'Genko 原稿用紙',
      newyear: 'New Year 正月'
    },
    keys: {
      flat: 'Flat',
      raised: 'Raised',
      wood: 'Wood 木札',
      tile: 'Tile 牌'
    },
    coin: {
      gold: 'Gold 金',
      silver: 'Silver 銀',
      mon: 'Mon 文',
      jade: 'Jade 翡翠'
    },
    // The album's shop (js/config/album.js): the Daruma's clothes and the
    // scroll's brocade.
    hat: {
      none: 'No hat',
      sprout: 'Sprout',
      kasa: 'Straw kasa',
      knit: 'Knit cap',
      kabuto: 'Paper kabuto',
      kagami: 'Kagami mochi',
      season: 'By season'
    },
    outfit: {
      none: 'Nothing',
      scarf: 'Scarf',
      obi: 'Obi sash',
      cape: 'Cape',
      crest: 'Gold crest'
    },
    held: {
      none: 'Nothing',
      brush: 'Brush',
      dango: 'Dango',
      onigiri: 'Onigiri',
      uchiwa: 'Uchiwa fan',
      ema: 'Ema',
      mallet: 'Lucky mallet'
    },
    face: {
      happy: 'Happy',
      joy: 'Joy',
      wow: 'Wow',
      wish: 'Wish come true'
    },
    pose: {
      wave: 'Wave',
      rest: 'At rest',
      cheer: 'Cheer'
    },
    brocade: {
      green: 'Green 緑',
      ai: 'Ai 藍',
      shu: 'Shu 朱',
      sumi: 'Sumi 墨'
    },
    scenery: {
      'sumi-e': 'Sumi-e 墨絵'
    }
  },

  // The album (step 10.3, js/album/): every game as a picture scroll, its
  // word cards and its shop.
  album: {
    title: 'Album',
    list: 'Your games, newest first',
    top: 'Top',
    open: 'Open the album',
    chapter: 'Chapter {n}',
    ofChapter: '{n} of {of}',
    wins: 'Words won: {n}',
    newest: 'newest',
    noWins: 'No wins yet',
    empty: 'Win a game and your scroll begins here.',
    daruma: 'The Daruma, with {kanji} on its belly',
    chapterBegins: 'Chapter {n} · {season} begins',
    // Its card on the play page.
    cardLine: '{n} words · Chapter {chapter}, {season}',
    cardEmpty: 'Your scroll starts with your first win.',
    cardNew: ', a new look in its shop',
    season: {
      spring: 'Spring',
      summer: 'Summer',
      autumn: 'Autumn',
      winter: 'Winter'
    },
    // What a segment's picture is (the word card says).
    piece: {
      mountain: 'mountains',
      reeds: 'reeds by the river',
      pine: 'a pine',
      forest: 'a forest',
      birds: 'birds',
      moon: 'the moon',
      sun: 'the sun',
      blossom: 'blossom',
      boat: 'a boat',
      hut: 'a hut',
      rain: 'rain',
      snowpine: 'a snowy pine',
      'spring-cherry': 'cherry trees',
      'spring-hut': 'a hut in blossom',
      'spring-lantern': 'a stone lantern',
      'spring-willow': 'a willow',
      'summer-bamboo': 'bamboo',
      'summer-rice': 'rice fields',
      'summer-lotus': 'lotus',
      'summer-hydrangea': 'hydrangeas',
      'autumn-maple': 'a maple',
      'autumn-hut': 'a hut among maples',
      'autumn-susuki': 'pampas grass',
      'autumn-persimmon': 'a persimmon tree',
      'winter-pine': 'a snowy pine',
      'winter-hut': 'a hut in snow',
      'winter-lantern': 'a snowy lantern',
      'winter-camellia': 'camellias'
    },
    // A word's card.
    card: {
      kanji: 'Its kanji',
      games: 'Games played ({n})',
      strokes: '{n} strokes',
      jlpt: 'JLPT N{n}',
      replay: 'Stroke order of {kanji}. Draw it again',
      pictureBy: 'Painted: {name}, for',
      pictureSeason: 'Painted: {name} · {season}, chapter {n}'
    },
    // The album's shop (#album/shop).
    shop: {
      title: 'Album shop',
      open: 'Shop',
      openNew: 'Shop, with a new look',
      note: 'Dress the Daruma and the scroll',
      owns: 'Free once you own these:',
      free: 'Free'
    }
  },

  // The shrine (js/shrine.js, #shrine) and its card on the Points page.
  // A tier's name is its kanji in every language; reading is how it's
  // said (English: what it means).
  omikuji: {
    title: 'Omikuji',
    heading: 'Omikuji おみくじ',
    intro: 'Win points, hints or a new look.',
    // The slip's heading, in kanji in every language (a paper omikuji's).
    slip: '御神籤',
    stat: { price: 'Each draw', priceValue: '{price} pts', draws: 'Drawn', best: 'Best fortune', none: 'None yet' },
    label: 'おみくじ',
    draw: 'Draw · {price} pts',
    again: 'Draw again · {price} pts',
    // Debug mode: draws are free and unlimited.
    drawFree: 'Draw · free (debug)',
    againFree: 'Draw again · free (debug)',
    short: '{n} more pts needed',
    cap: 'That’s today’s {n} draws. Come back tomorrow.',
    off: 'The shrine is closed for now.',
    guarantee: '{tier} or better at least once in every {every} draws',
    guaranteeNext: 'Your next draw is sure to be {tier} or better.',
    guaranteeLeft: '{tier} or better within {n} draws.',
    stick: 'No. {n}',
    announce: '{stick}: {tier}. {fortune} {won}',
    card: {
      title: 'Omikuji おみくじ',
      body: 'Draw a fortune: points, hints or a new look.',
      visit: 'Visit the shrine'
    },
    ask: {
      title: 'Draw a fortune?',
      name: 'Draw for {price} pts',
      desc: 'You’ll have {left} pts left.',
      never: 'Don’t ask again before drawing'
    },
    odds: {
      title: 'The odds',
      tier: 'Fortune',
      chance: 'Chance',
      prize: 'Prize',
      lookIcon: '🎨',
      hintIcon: '💡',
      look: { dearest: 'Best new look', any: 'New look' },
      hint: '1 hint',
      hints: '{n} hints',
      pts: '+{n}',
      ptsRange: '+{min}–{max}',
      hintsRange: '{min}–{max} hints',
      span: '{min}–{max}',
      noLook: 'Own every look? Then {list}.',
      noLookEach: '{tier} pays {n} pts',
      listSep: ' and '
    },
    prize: {
      none: 'Nothing'
    },
    won: {
      title: 'You won',
      // Each prize's box on the slip is headed in kanji, like a paper
      // omikuji's sections: money luck, study, a new look.
      kind: { pts: '金運', hint: '学問', look: '新装' },
      pts: '+{n} pts',
      hint: '+1 hint',
      hints: '+{n} hints',
      nothing: 'Nothing this time.',
      list: 'You won {prizes}.',
      look: 'New look: {name} ({slot})',
      view: 'View in Points',
      viewAlbum: 'View in the album shop',
      turnedLook: 'Every look is yours: +{n} pts instead',
      turnedHint: '{name} is full: +{n} pts instead'
    },
    history: {
      title: 'Your fortunes',
      none: 'No fortunes drawn yet.'
    },
    tier: {
      daikichi: { name: '大吉', reading: 'Great blessing', fortune: 'Everything you hope for comes your way.' },
      chukichi: { name: '中吉', reading: 'Middle blessing', fortune: 'Good things are close. Keep going.' },
      shokichi: { name: '小吉', reading: 'Small blessing', fortune: 'Small joys add up.' },
      kichi:    { name: '吉', reading: 'Blessing', fortune: 'A calm, steady day.' },
      suekichi: { name: '末吉', reading: 'Future blessing', fortune: 'Luck comes late, but it comes.' },
      kyo:      { name: '凶', reading: 'Bad luck', fortune: 'Tie this slip at the shrine and leave the bad luck behind.' },
      daikyo:   { name: '大凶', reading: 'Great bad luck', fortune: 'The worst there is. From here, the only way is up.' }
    }
  },

  power: {
    strokes: {
      name: 'Stroke count',
      desc: 'Shows how many strokes each kanji has.'
    },
    layout: {
      name: 'Layout',
      desc: 'Shows the shape: side by side, stacked or enclosed.'
    },
    meaning: {
      name: 'Meaning',
      desc: 'Shows what the answer means.'
    },
    reading: {
      name: 'Reading',
      desc: 'Shows how it is read.'
    },
    arrows: {
      name: 'Arrows',
      desc: 'Each {near} tile shows an arrow: move it left or right. Lasts the whole game.'
    },
    sweep: {
      name: 'Sweep',
      desc: 'Greys out 10 parts that aren’t in the answer.',
      descKanji: 'Greys out {count} kanji keys that aren’t in the answer.'
    },
    'reveal-part': {
      name: 'Reveal a part',
      desc: 'Puts one part of the answer in its cell, {hit}. Use it any time.',
      descKanji: 'Shows one part of a kanji you haven’t found, in the frame over its cell. Use it any time.'
    },
    'head-start': {
      name: 'Head start',
      desc: 'Puts 2 parts in their cells, {hit}, before your first guess.'
    },
    'extra-guess': {
      name: 'Extra guess',
      desc: 'Adds one more row.'
    },
    'reveal-kanji': {
      name: 'Reveal a kanji',
      desc: 'Fills in one whole kanji of the word, {hit}.'
    }
  },

  achievement: {
    'first-win': { name: 'First kanji', desc: 'Solve your first puzzle.' },
    regular: { name: 'Regular', desc: 'Solve 25 puzzles.' },
    'streak-7': { name: 'One week', desc: 'Solve 7 dailies in a row.' },
    'streak-30': { name: 'One month', desc: 'Solve 30 dailies in a row.' },
    'win-run-5': { name: 'On a roll', desc: 'Solve 5 puzzles in a row.' },
    'win-run-10': { name: 'Unstoppable', desc: 'Solve 10 puzzles in a row.' },
    'sharp-eye': { name: 'Sharp eye', desc: 'Solve a Classic puzzle in 2 guesses.' },
    unaided: { name: 'Unaided', desc: 'Win a Classic game without any hints.' },
    'hard-win': { name: 'Hard win', desc: 'Solve a Classic puzzle with Hard on.' },
    'classic-run-5': { name: 'Classic run', desc: 'Solve 5 Classic puzzles in a row.' },
    'reverse-unaided': { name: 'Reverse unaided', desc: 'Win a Reverse game without any hints.' },
    'reverse-hard': { name: 'Reverse hard win', desc: 'Solve a Reverse puzzle with Hard on.' },
    'reverse-quick': { name: 'Quick read', desc: 'Solve a Reverse puzzle in 2 guesses.' },
    'reverse-run-5': { name: 'Reverse run', desc: 'Solve 5 Reverse puzzles in a row.' },
    'idiom-unaided': { name: 'Idioms unaided', desc: 'Win an Idioms game without any hints.' },
    'idiom-hard': { name: 'Idioms hard win', desc: 'Solve an idiom with Hard on.' },
    'idiom-quick': { name: 'At a glance', desc: 'Solve an idiom in 2 guesses.' },
    'idiom-run-5': { name: 'Idioms run', desc: 'Solve 5 idioms in a row.' },
    'idiom-timed': { name: 'Against the clock', desc: 'Solve an idiom with Timed on.' },
    'idiom-photo': { name: 'Photo finish', desc: 'Solve an idiom with under 3 seconds left.' },
    'idiom-quick-study': { name: 'Quick study', desc: 'Solve an idiom with every guess under 5 seconds.' },
    'idiom-unhurried': { name: 'Unhurried', desc: 'Solve 5 timed idioms in a row without running out of time.' },
    'all-modes': { name: 'All-rounder', desc: 'Win in every mode.' },
    'collector-50': { name: 'Collector', desc: 'Solve 50 different kanji.' },
    'full-set': { name: 'Full set', desc: 'Solve every daily length in one day.' }
  }
};
