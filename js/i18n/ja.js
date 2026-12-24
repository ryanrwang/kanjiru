/*
 * 日本語の表示テキスト。キーは en.js と同じにすること。
 * {name} の部分は t(key, { name: … }) で置き換わる。
 */
export default {
  meta: {
    description: 'パーツからことばを当てる漢字パズル'
  },

  header: {
    home: 'プレイ',
    points: 'ポイント',
    wallet: 'ポイント {amount}。ポイント画面を開く',
    walletNew: 'ポイント {amount}。新しいきせかえがあります。ポイント画面を開く',
    streak: '連勝：{n}回連続。ポイント画面を開く',
    streakTitle: '連勝',
    shrine: 'おみくじを引く',
    game: 'プレイ',
    hints: 'ヒント {n}個。ヒントを開く',
    close: '閉じる'
  },

  // マスの色の呼び方（{hit} など、js/i18n.js）。nearOf は「黄色の○○」の形
  tileWords: {
    plain: { hit: '緑', Hit: '緑', hits: '緑', Hits: '緑', near: '黄', Near: '黄', nearOf: '黄色の' },
    colourBlind: { hit: 'オレンジ', Hit: 'オレンジ', hits: 'オレンジ', Hits: 'オレンジ', near: '青', Near: '青', nearOf: '青い' }
  },

  currency: {
    name: '小判',
    amount: '{n}pt',
    unit: 'pt'
  },

  // 遊び方（プレイページの最初）：例で説明
  howto: {
    title: '遊び方',
    lead: 'パーツからことばを当てよう',
    body: 'Wordleの文字のように、パーツを書き順どおりにマスへ入れます。漢字の切れ目も考えよう',
    hit: '位置も正解',
    near: '位置ちがい',
    miss: '答えにない',
    keys: 'キーボードなら、キーに書かれた文字を押してもパーツを入力できます',
    // ミニゲームの下の説明（一段階ずつ）
    step: {
      type: 'パーツをタップして、書き順どおりに入れます',
      colours: '{hit}は位置も正解、{near}は位置ちがい、灰は答えにないパーツ',
      use: '色を手がかりに、次の回答を考えます',
      closer: '3つ正解。残りの2つは位置がちがうだけ',
      split: '漢字の切れ目も考えよう',
      solved: '{answer}で正解！　チャンスは6回です'
    }
  },

  // 遊んだゲームの一覧（プレイカードの下）
  history: {
    title: '漢じた',
    count: '{n}回プレイ・{won}回クリア',
    won: '{n}回でクリア',
    lost: 'クリアならず',
    gaveUp: 'ギブアップ',
    more: 'あと{n}件を表示',
    delete: '削除',
    deleteLabel: '{answer}を削除',
    deleteTitle: 'このゲームを削除しますか？',
    deleteBody: '{answer}が記録と成績から消えます。元には戻せません',
    deleteYes: 'ゲームを削除',
    deleteDesc: 'もらったポイント・ヒント・実績はそのまま残ります',
    deleted: '{answer}を削除しました'
  },

  // プレイカード：ゲーム（デイリーのあるモードでは今日のデイリー）、むずかしい・ガイドのスイッチ、遊ぶ
  play: {
    gaveUp: 'あきらめました。答えは「{answer}」です',
    modes: 'モード',
    soon: '近日公開',
    soonTag: '近日公開',
    loading: '読み込み中…',
    loadFailed: 'ゲームを読み込めませんでした。通信状況を確認して、再読み込みしてください',
    practiceOnly: 'デイリーはまだありません。もっと遊んでポイントを貯めよう',
    daily: 'デイリー #{n}',
    ready: '今日のことばをパーツから当てよう。チャンスは{rows}回',
    going: '回答 {n}/{rows}・{level}',
    row: '{n}回目（{rows}回中）',
    rowLevel: '{n}回目（{rows}回中）・{level}',
    won: '{n}回でクリア ✓・{level}',
    lost: '今日はクリアならず・{level}',
    level: 'レベル',
    mult: 'ポイント×{mult}',
    hard: {
      name: 'むずかしい',
      body: '実在する漢字だけで回答。見つけたパーツは必ず使う',
      bodyKanji: '{hit}の漢字はそのまま。見つけた漢字は必ず使う'
    },
    guided: {
      name: 'ガイド',
      body: '漢字の切れ目と、どこに何が入るかを表示'
    },
    timed: {
      name: 'タイマー',
      body: '1回ごとに制限時間。最初は{first}秒、1行ごとに{step}秒ずつ短く',
      tag: 'オフでポイント×{mult}'
    },
    start: 'プレイ',
    continue: '続ける',
    startMode: '{mode}をプレイ',
    continueMode: '{mode}を続ける',
    newGame: '新しいゲーム',
    brand: '漢じる',
    streak: '連勝：{n}回連続',
    result: '結果を見る',
    more: 'もう一度遊ぶ',
    nextDaily: '次のデイリーまで'
  },

  game: {
    timer: {
      left: '残り{n}秒',
      out: '時間切れ',
      rowOut: '{n}行目：時間切れ',
      rowOutWith: '{n}行目：時間切れ、{parts}'
    },
    home: 'トップに戻る',
    brief: { size: '漢字{kanji}字・パーツ{parts}個' },
    listSep: '、',
    // 意味は辞書の英語なので、英語の区切り
    meaningSep: ', ',
    layoutSep: '・',
    board: 'あなたの回答',
    rowLabel: '{n}回目：{word}。{parts}',
    rowLabelParts: '{n}回目：{parts}',
    cells: '次の回答：{cells}マス中{n}マス入力済み',
    cellEmpty: '{cell}（空）',
    cellFilled: '{cell}：{part}',
    cellShown: '{cell}：{part}（ヒントで表示）',
    cellGhost: '{cell}（空）：ヒントで{part}が出ています。タップすると入ります',
    cellNumber: '{n}マス目',
    cellPlace: '{n}マス目（{place}）',
    shape: 'マス：{places}',
    placeOfSlot: '{n}字目の{place}',
    palettePlace: '{place}のパーツ',
    frameLabel: 'ここまでの漢字：{parts}',
    framePart: '{place}に{part}',
    frameEmpty: 'まだパーツなし',
    frameUnknown: 'まだ手がかりなし',
    frameSolved: '正解：{kanji}',
    guess: '回答',
    delete: '消す',
    palette: 'パーツ',
    paletteKanji: '漢字',
    keysHelpKanji: '矢印キーで漢字を選び、EnterかSpaceでマスに入れます。Backspaceで消せます。キーの文字を押しても入力できます',
    partMark: 'このマスの答えの漢字と共通のパーツあり',
    keysHelp: '矢印キーでパーツを選び、EnterかSpaceでマスに入れます。Backspaceで消せます。キーの文字を押しても入力できます',
    key: {
      enter: 'Enter',
      esc: 'Esc'
    },
    frameOpen: '漢字カードを開く',
    cellsHelp: '左右の矢印キーでマスを選びます',
    debugCells: '答えの{cells}マス目',
    soon: 'このモードは近日公開です（単語の確認待ち）',
    on: '音',
    kun: '訓',
    mark: {
      hit: '位置も正解',
      near: '位置がちがう',
      other: '別の字にある',
      miss: '答えにない'
    },
    way: {
      left: 'もっと左',
      right: 'もっと右'
    },
    wayKanji: {
      left: 'もっと左',
      right: 'もっと右'
    },
    markParts: {
      hit: 'この字にある',
      other: '別の字にある',
      miss: '答えにない'
    },
    clue: {
      meaning: '意味',
      free: '無料',
      meaningSoon: '{n}回目の回答のあと、意味が無料で表示されます',
      reading: '読み',
      strokes: '画数',
      strokesN: '{n}画',
      again: 'タップでもう一度見る',
      guide: '漢字',
      layout: '構成'
    },
    powers: {
      title: 'ヒント',
      use: '使う',
      back: '戻る',
      close: '閉じる',
      count: '×{n}',
      free: '無料',
      freeLabel: 'デバッグモードでは無料',
      freeNote: 'デバッグモードでは無料。ヒントは減りません',
      held: '所持数 {n}',
      confirmUse: '{name}を使いますか？',
      confirmUseYes: '使う',
      left: '所持{n}個。使うと残り{left}個になります',
      used: '{name}を使いました',
      swept: '答えにないパーツを{n}個おそうじしました',
      pointed: '{nearOf}マス{n}個に、パーツのある方向の矢印を出しました',
      pointLater: 'これからは{nearOf}マスに、パーツのある方向の矢印が出ます',
      sweptKanji: '答えにない漢字を{n}個おそうじしました',
      pointedKanji: '{nearOf}漢字{n}個に、入るマスの方向の矢印を出しました',
      pointLaterKanji: 'これからは{nearOf}漢字に、入るマスの方向の矢印が出ます',
      partShown: '{n}字目の漢字のパーツを1つ、上の枠に出しました',
      bought: '買いました（所持 {n}個）',
      why: {
        none: '持っていません。ここで買えるほか、クリアのボーナスでもらえることもあります',
        before: '最初の回答の前だけ使えます',
        during: '最初の回答のあとだけ使えます',
        useless: '使っても新しい手がかりはありません',
        over: 'ゲームは終了しました',
        mode: '{n}字以上の答えだけで使えます',
        off: 'このモードでは使えないヒントです',
        unknown: 'このモードでは使えません'
      }
    },
    // ヒントを使ったときの表示（js/play/reveal.js）
    reveal: {
      kanji: '{n}字目',
      done: 'OK'
    },
    // 途中で終える：ゲーム中のヘッダーの旗
    end: {
      open: 'ゲームを終える',
      title: 'このゲームを終えますか？',
      giveUp: 'あきらめる',
      giveUpDesc: '答えを見ます。負けとして記録されます',
      new: '新しい問題',
      newDesc: 'この問題をとばします。記録には残りません',
      skipped: '新しい問題です。前の問題は記録に残りません',
      gaveUp: 'あきらめました。答えはこちら'
    },
    errors: {
      slots: '{cells}マスすべてを埋めてください',
      'not-real': 'この並びでは実在する漢字になりません。別の組み合わせを試してください',
      'keep-shown': '{part}は{cell}マス目に入れてください（ヒントで表示済み）',
      'keep-hit': '{part}は{cell}マス目で正解しているので、動かせません',
      'use-near': '{part}は答えにあるので、必ず使ってください',
      level: 'このレベルではその回答はできません',
      over: 'ゲームは終了しました',
      length: '答えは{n}字です',
      'not-kanji': '常用漢字で回答してください',
      'not-in-palette': 'このパズルにないパーツを含む漢字です',
      repeat: 'その回答はもう試しました',
      'not-a-word': '辞書にないことばです'
    }
  },

  pos: {
    left: '左',
    right: '右',
    top: '上',
    bottom: '下',
    outer: '外',
    inner: '内',
    whole: '全体',
    none: '交差'
  },

  // 狭いマスの上の場所名（日本語は一字なので同じ）
  posShort: {
    left: '左',
    right: '右',
    top: '上',
    bottom: '下',
    outer: '外',
    inner: '内',
    whole: '全体',
    none: '交差'
  },

  result: {
    gift: {
      title: 'ボーナスヒント！',
      why: '{n}回以内で解いたごほうびです。どのゲームでも使えます'
    },
    won: '{n}回でクリア！',
    lost: 'チャンスを使い切りました',
    gaveUp: 'ギブアップ',
    parts: 'パーツ',
    points: 'ポイント',
    pointsEarned: '+{n}pt',
    pointsWhy: 'パーツ {parts} + クリア {solve}、×{mult}',
    pointsWhyKanji: '漢字 {parts} + クリア {solve}、×{mult}',
    rewards: 'ごほうび',
    balance: '所持 {icon} {n}pt',
    spend: 'ポイントを使う',
    streak: '連勝',
    streakDays: '{n}回連続',
    streakMode: '{mode}：{n}回連続',
    share: 'シェア',
    copied: 'コピーしました。好きな場所に貼り付けてください',
    copyManually: '上のテキストを選んで、コピーしてください',
    nextDaily: '次のデイリーまで',
    practice: 'もう一度遊ぶ',
    again: '新しいゲーム',
    done: '閉じる',
    source: '意味と読みはJMdictとKANJIDIC（EDRDG）より',
    credits: 'クレジット'
  },

  share: {
    daily: '漢じる {numeral} #{puzzle} {level} {score}{hints}',
    practice: '漢じる {numeral} {level} {score}{hints}'
  },

  // ポイントページ：上に所持ポイント
  points: {
    title: 'ポイント',
    wallet: '所持ポイント',
    hints: '所持ヒント',
    streak: '連勝',
    modeStreak: '{mode}：{n}回連続',
    achievements: '実績',
    of: '{total}個中{n}個'
  },

  looks: {
    title: 'きせかえ',
    note: '好きに組み合わせよう',
    lockPoints: '{cost}pt',
    lockAchievement: '{name}',
    lockOwns: '帽子4つで',
    locked: 'ロック中',
    inUse: '使用中',
    new: 'NEW',
    season: '期間限定・{from}〜{to}',
    albumShop: 'だるまの衣装と巻物の錦は、アルバムショップにあります。'
  },

  powers: {
    title: 'ヒントとアイテム',
    note: 'ゲーム中に使えます',
    earnedOnly: '報酬でのみ入手',
    whenBoth: 'ゲーム前・ゲーム中に使える',
    whenBefore: '最初の回答の前に使える',
    whenDuring: 'ゲーム中に使える',
    minLength: '{n}字以上の答え',
    have: '所持数 {n}'
  },

  // 購入（ポイントページと、ゲーム中のヒントシート）
  shop: {
    buyFor: '{cost}ptで買う',
    // ヒントの購入ボタンは値段だけ。読み上げではこう呼ぶ
    buyLabel: '{name}を{cost}ptで買う',
    confirm: '{name}に{cost}ptを使いますか？　所持{have}pt、残りは{left}ptになります',
    confirmTitle: '{name}を買いますか？',
    confirmYes: '{cost}ptで買う',
    cancel: 'キャンセル',
    dontAsk: '次からヒントを買うときに確認しない',
    have: '所持 {n}/{hold}',
    full: '{hold}個まで持てます',
    short: 'あと{n}pt必要',
    soon: '近日公開',
    season: '販売期間外',
    seasonal: '毎年{from}〜{to}だけの販売です。買えば一年中使えます',
    owned: '入手済み',
    ownedSoon: '入手済み・近日公開',
    byAchievement: '実績',
    earn: '「{name}」：{desc}',
    bought: '{name}を買いました（所持 {n}）。残り{left}pt',
    boughtSkin: '{name}を手に入れ、使用中にしました。残り{left}pt'
  },

  reward: {
    points: '+{n}pt',
    spent: '−{n}pt',
    hint: '{icon} {name}',
    hints: '{icon} {name} ×{n}',
    sep: '・',
    names: '／',   // 実績の名前に「・」があるので
    and: '、',
    streak: '{n}連勝！',
    drop: 'ボーナスヒント',
    achievement: '実績：{name}',
    achievements: '実績を{n}個獲得',
    several: 'ごほうび{n}個',
    unlocks: '{name}を解放'
  },

  achievements: {
    title: '実績',
    note: '{total}個中{n}個獲得',
    earned: '{date}に獲得',
    progress: '{n}／{goal}',
    best: 'これまでの最高：{n}'
  },

  // 元に戻す（js/undo.js）：セーブを置き換えた後のトーストと、設定の「やり直す」
  undo: {
    button: '元に戻す',
    done: '元に戻しました。進行状況は前のとおりです',
    gone: '元に戻せるものはもうありません',
    promise: '{days}日間は元に戻せます',
    title: '元に戻す：{what}',
    note: '{date}時点の進行状況を、{until}まで残しています',
    forget: '完全に削除',
    forgotten: '残していた進行状況を削除しました',
    what: {
      replace: 'この端末を上書き',
      merge: '両方をまとめる',
      achievements: '実績をリセット',
      all: 'すべてのデータを削除'
    },
    ask: {
      title: '「{what}」を元に戻しますか？',
      body: '進行状況が{date}の時点に戻ります。それ以降に遊んだゲーム、獲得したもの、購入したものはなくなります',
      yes: '元に戻す',
      desc: 'この操作は取り消せません'
    },
    forgetAsk: {
      title: '残している進行状況を削除しますか？',
      body: '削除すると「{what}」は元に戻せなくなります。今の進行状況はそのままです',
      desc: '削除したデータは戻せません'
    }
  },

  // 大事な操作の前の確認
  confirm: {
    cancel: 'キャンセル',
    close: '閉じる',
    step: 'ステップ {n}/{of}'
  },

  toast: {
    dismiss: '閉じる'
  },

  settings: {
    open: '設定',
    title: '設定',
    language: '言語',
    scheme: {
      title: '外観',
      auto: '自動',
      light: 'ライト',
      dark: 'ダーク',
      fixed: '{name}は配色が1つだけです'
    },
    colourBlind: {
      name: '色覚サポート',
      note: 'マスの緑と黄を、オレンジと青に変えて、それぞれに印を付けます'
    },
    hints: {
      title: 'ヒント',
      name: '買う前に確認する',
      body: 'ヒントを買うとき、値段と残りのポイントを表示して確認します'
    },
    omikuji: {
      title: 'おみくじ',
      name: '引く前に確認する',
      body: 'おみくじを引くとき、値段と残りのポイントを表示して確認します'
    },
    debug: {
      title: 'デバッグ',
      name: 'デバッグモード',
      body: 'テスト用。キーに番号付きの点で答えを書き順に示し、ゲーム中のヒントをすべて無料にします',
      clear: 'きせかえとヒントを消す',
      clearTitle: 'きせかえとヒントを消しますか？',
      clearBody: '買ったきせかえと当たったきせかえはすべて未所持に戻り、持っているヒントもなくなります',
      clearKeep: 'ゲーム・ポイント・実績と、実績で手に入れたきせかえは残ります',
      clearConfirm: '消す',
      clearDesc: 'テスト用です。元に戻せません',
      cleared: 'きせかえとヒントを消しました',
      unlocked: 'デバッグモードをオンにしました',
      locked: 'デバッグモードをオフにしました',
      pointsLabel: '追加するポイント',
      placeholder: 'ポイント',
      add: 'ポイントを追加',
      added: '{n}ptを追加しました。合計{total}pt',
      badPoints: '1以上の整数を入力してください'
    }
  },

  welcome: {
    lang: {
      title: 'Language · 言語',
      play: '日本語で遊ぶ',
      later: 'あとで'
    },
    langTip: {
      body: '言語は設定からいつでも変えられます',
      close: '案内を閉じる'
    },
    tip: {
      title: 'ウェルカムボーナス',
      button: 'ヒントを買う',
      later: 'あとで'
    }
  },

  // ホーム画面に追加（js/install.js）：プレイページのヒントと設定の項目
  // やり直す（設定）：実績のリセット、すべてのデータの削除（3段階の確認、最後は入力）
  reset: {
    title: 'やり直す',
    achievements: {
      name: '実績をリセット',
      note: '実績をゼロから取り直します。ゲーム、ポイント、ヒント、購入したきせかえはそのままです',
      button: '実績をリセット',
      title: '実績をリセットしますか？',
      body: 'すべての実績が未達成に戻り、これから遊ぶゲームだけを数えます',
      keep: 'ゲーム、ポイント、ヒント、購入したきせかえはそのままです。受け取ったごほうびは、もう一度はもらえません。実績で解放したきせかえは、もう一度達成するまでロックされます',
      confirm: '実績をリセット',
      confirmDesc: 'ゼロからやり直します',
      done: '実績をリセットしました'
    },
    all: {
      name: 'すべてのデータを削除',
      note: 'この端末のゲーム、ポイント、ヒント、きせかえ、実績をすべて削除します。3段階で確認します',
      button: 'すべてのデータを削除',
      title1: 'すべての進行状況を削除しますか？',
      body1: 'この端末に保存された漢じるのデータをすべて削除します：',
      counts: '遊んだゲーム{games}回、{points}pt、ヒント{hints}個、実績{achievements}個、購入したきせかえすべて',
      stays: '言語とライト・ダークの設定はそのままです',
      next: '続ける',
      nextDesc: '削除の前に、あと2段階あります',
      title2: '本当によろしいですか？',
      body2: '{days}日間は、設定の「やり直す」から元に戻せます。それを過ぎると、コピーがなければ進行状況は戻せません',
      backup: 'もっと長くコピーを残すには、キャンセルして「進行状況を移す」のセーブテキストをコピーしてください',
      sure: 'はい、削除します',
      sureDesc: '最後に{word}と入力します',
      title3: '{word} と入力して削除',
      word: '削除',
      typeLabel: '確認のことば',
      typeHint: '下に {word} と入力',
      delete: 'すべて削除して最初から',
      deleteDesc: 'ページを読み込み直し、トップから新しく始めます',
      done: 'すべて削除しました。最初からスタートです'
    }
  },

  install: {
    title: 'ホーム画面に漢じるを追加',
    why: {
      ios: 'Safariは、7日間アクセスのないサイトの保存データを消去します。ホーム画面から開けば消えません',
      android: 'アプリのように全画面で開き、進行状況もそのまま使えます',
      other: 'スマホではアプリのように開けます。iPhoneのSafariは7日間アクセスのないサイトのデータを消すので、追加しておくと安心です'
    },
    ios: {
      name: 'iPhone・iPad',
      share: 'Safariで共有ボタンをタップします（iOS 26では「⋯」の中）',
      add: '「ホーム画面に追加」をタップし、「追加」をタップします',
      move: 'ホーム画面から開いた漢じるは、データが空の状態で始まります。進行状況を移すには、この画面の設定で「コードを発行」をタップし、ホーム画面の漢じるの設定でコードを入力します'
    },
    android: {
      name: 'Android',
      menu: 'Chromeで「⋮」をタップし、「ホーム画面に追加」または「アプリをインストール」を選びます',
      keeps: '進行状況はそのまま引き継がれます'
    },
    button: 'インストール',
    later: '今はしない',
    backup: 'どこで遊ぶ場合も、下のセーブテキストがバックアップになります',
    tipBackup: '設定のセーブテキストもバックアップになります'
  },

  // このアプリについて（js/about.js、設定から #about）：EDRDGは専用の画面での表記を求めている
  // 新機能 (js/news.js, js/config/news.js)
  news: {
    title: '新機能',
    entry: {
      'shrine-modes-album': '冬のアップデート'
    },
    close: '閉じる',
    show: '見てみる',
    open: '新機能を見る',
    step: '{n} / {of}',
    next: '次へ',
    done: '完了',
    item: {
      omikuji: {
        name: 'おみくじ',
        desc: '神社でおみくじを引いて、ポイント・ヒント・きせかえを当てよう。',
        tip: '⛩️ をタップしておみくじを引こう。1回ごとにポイントを使い、ポイント・ヒント・きせかえが当たります。'
      },
      modes: {
        name: '2つの新モード',
        desc: 'リバースは意味から当てるモード。四字熟語は四字熟語を漢字ごとに当てます。',
        tip: 'カードを開いて遊ぼう。リバースは意味から、四字熟語は漢字4つを時間内に当てます。'
      },
      album: {
        name: 'アルバム',
        desc: '遊んだゲームが絵巻物に描かれます。だるまの着せ替えも。',
        tip: '遊んだゲームが巻物の絵になります。言葉をタップすると書き順が見られ、アルバムショップでだるまを着せ替えられます。',
        ghost: '最初のゲームのあとに現れます',
        tipEmpty: 'ゲームを1回終えると、ここにアルバムが現れます。'
      }
    }
  },

  about: {
    title: 'アプリ情報',
    open: 'アプリ情報・クレジット',
    lead: 'パーツからことばを当てる、Wordle風の漢字パズル',
    name: '名前は「感じる」の「感」を「漢」に変えたものです',
    by: '制作：Ryan Wang',
    privacy: {
      title: '進行状況',
      body: 'アカウントは不要です。進行状況はこのブラウザにだけ保存されます。引き継ぎコードを発行すると、使われるまで（最長15分）サーバーにコピーが残ります'
    },
    credits: {
      title: 'クレジット',
      note: 'ありがとうございます',
      edrdg: '漢じるは、JMdictとKANJIDICの辞書ファイルを使用しています。これらのファイルはElectronic Dictionary Research and Development Group（EDRDG）の所有物であり、同グループのライセンスに従って使用しています',
      data: '漢じるのことばとパーツのデータはこれらを改変したものなので、ソースコードとともにCC BY-SA 4.0で公開しています'
    },
    source: {
      jmdict: { name: 'JMdict', by: 'EDRDG。JSON化：Dmitry Shpika（jmdict-simplified）', use: 'ことばの表記・読み・英語の意味' },
      kanjidic: { name: 'KANJIDIC2', by: 'EDRDG', use: '各漢字の意味・読み・画数・使用頻度' },
      kanjivg: { name: 'KanjiVG', by: 'Ulrich Apelと協力者のみなさん', use: '各漢字のパーツと位置・書き順、一部のフォントにないパーツの字形、アルバムのカードの書き順' },
      waller: { name: 'JLPTリスト', by: 'Jonathan Waller（JLPT Resources）。JMdictとの対応：Stephen Kraus（yomitan-jlpt-vocab）', use: 'N5〜N3の漢字とことば。答えを学びやすい範囲にするため' },
      noto: { name: 'Noto Sans CJK JP・Noto Serif CJK JP', by: 'Adobe、Google', use: 'フォント（ゲームで使う文字だけにして改名）と、ポイントのコインの「金」の字形' },
      yuji: { name: 'Yuji Syuku', by: 'The Yuji Project Authors（砧書体制作所）', use: 'アルバムのことばの筆文字（使う文字だけにして改名）' }
    },
    link: {
      project: 'プロジェクトページ',
      edrdg: 'EDRDG',
      licence: 'EDRDGライセンス',
      json: 'jmdict-simplified',
      site: 'tanos.co.uk（アーカイブ）',
      lists: 'yomitan-jlpt-vocab',
      noto: 'noto-cjk',
      yuji: 'Yuji',
      code: 'ソースコード'
    }
  },

  transfer: {
    title: '進行状況を移す',
    intro: '進行状況はこのブラウザに保存されています。別の端末でも続きを遊べます',
    notSaving: 'このブラウザは進行状況を保存していません（プライベートブラウズ？）。受け取ったデータは、ページを閉じるまでしか残りません',
    send: {
      title: '別の端末へ送る',
      body: '1回だけ使える引き継ぎコードを発行して、別の端末で入力してください',
      button: 'コードを発行',
      again: '新しいコードを発行',
      busy: '発行中…',
      codeLabel: '引き継ぎコード：{code}',
      expires: '1回限り・残り {time}',
      expired: 'コードの有効期限が切れました。新しいコードを発行してください'
    },
    receive: {
      title: '別の端末から受け取る',
      body: '別の端末で設定を開いて「コードを発行」をタップし、表示されたコードをここに入力してください',
      label: '引き継ぎコード',
      placeholder: 'コード',
      button: '受け取る',
      busy: '受け取り中…'
    },
    ask: {
      title: 'この端末にも進行状況があります。どうしますか？',
      merge: '両方をまとめる',
      mergeDesc: '両方の端末のプレイ記録を残し、連勝を数え直します。ポイントとヒントは両方の分を合計します。{days}日間は元に戻せます',
      replace: 'この端末を上書き',
      replaceDesc: 'この端末の進行状況は置き換わります。{days}日間は元に戻せます',
      cancel: 'キャンセル'
    },
    done: {
      received: '進行状況を受け取りました',
      merged: '両方の端末の進行状況をまとめました'
    },
    text: {
      title: 'セーブテキスト（バックアップ）',
      body: 'セーブデータ全体をテキストにします。安全な場所に保存しておけば、貼り付けて読み込めます。コードは不要です',
      copy: 'セーブテキストをコピー',
      paste: 'セーブテキストを貼り付け',
      load: '読み込む',
      copied: 'コピーしました。安全な場所に貼り付けて保存してください',
      copyManually: '上のテキストを選んで、コピーしてください',
      copyLabel: 'あなたのセーブテキスト',
      pasteLabel: 'ここにセーブテキストを貼り付け'
    },
    errors: {
      offline: 'サーバーに接続できませんでした。通信状況を確認して、もう一度お試しください',
      server: 'サーバーでエラーが発生しました。少し待ってから、もう一度お試しください',
      method: 'エラーが発生しました。もう一度お試しください',
      'bad-request': 'エラーが発生しました。もう一度お試しください',
      'too-large': 'セーブデータが大きすぎて、コードでは送れません。セーブテキストを使ってください',
      'bad-save': 'セーブデータを読み取れませんでした。セーブテキストを使ってください',
      'bad-code': '別の端末に表示されたコードを入力してください',
      'not-found': 'このコードは見つかりません。確認するか、新しいコードを発行してください（コードは1回限りです）',
      expired: 'コードの有効期限が切れています。別の端末で新しいコードを発行してください',
      'rate-limited': '試行回数が多すぎます。しばらく待ってから、もう一度お試しください',
      'not-a-save': '漢じるのセーブデータではありません',
      'newer-version': '新しいバージョンの漢じるのセーブデータです。このページを再読み込みしてから、もう一度送ってください'
    }
  },

  mode: {
    main: { name: '漢じる クラシック', short: 'クラシック', desc: 'パーツからことばを当てよう' },
    reverse: { name: '漢じる リバース', short: 'リバース', desc: '意味からことばを当てよう' },
    idiom: { name: '漢じる 四字熟語', short: '四字熟語', desc: '四字熟語を当てよう' },
    k1: { name: '漢字一字', short: '漢字一字', desc: '' },
    k2: { name: '二字熟語', short: '二字熟語', desc: '' },
    k3: { name: '三字熟語', short: '三字熟語', desc: '' },
    k4: { name: '四字熟語', short: '四字熟語', desc: '' }
  },

  level: {
    easy: { name: 'かんたん', desc: 'パーツで作れる漢字の一覧から、漢字で答えます。（終了）' },
    normal: { name: 'ふつう', desc: 'ことばのパーツを書き順どおりにマスへ。漢字の切れ目も考えます' },
    hard: { name: 'むずかしい', desc: '実在する漢字だけで回答。{hit}のパーツはそのまま、見つけたパーツは必ず使います' },
    guided: { name: 'ガイド', desc: '漢字ごとのマスと位置、見つけたパーツの入った漢字の枠を表示し、そのマスに入らないパーツを薄くします' },
    'guided-hard': { name: 'ガイド・むずかしい', desc: 'ガイドとむずかしいの両方' },
    kanji: { name: 'ふつう', desc: '漢字のキーから4字を選んで回答します' },
    'kanji-hard': { name: 'むずかしい', desc: '{hit}の漢字はそのまま、見つけた漢字は必ず使います' }
  },

  slot: {
    theme: 'カラー',
    tiles: 'タイルの演出',
    effect: 'クリア演出',
    icons: 'ヒントのアイコン',
    paper: '盤の紙',
    keys: 'キーの形',
    coin: 'コインの柄',
    hat: '帽子',
    outfit: '衣装',
    held: '持ち物',
    face: '顔',
    pose: 'ポーズ',
    brocade: '巻物の錦',
    scenery: '景色'
  },

  skin: {
    theme: {
      default: 'クラシック',
      ai: '藍',
      matcha: '抹茶',
      sakura: '桜',
      fuji: '藤',
      sumi: '墨',
      urushi: '漆',
      kinpaku: '金箔'
    },
    tiles: {
      flip: 'めくり',
      fade: 'ふわり',
      turn: 'くるり',
      drop: 'ストン',
      wipe: '筆はらい',
      ink: 'にじみ墨',
      shoji: '障子',
      stamp: 'はんこ'
    },
    effect: {
      none: 'なし',
      draw: '筆書き',
      wave: 'なみ',
      confetti: '紙吹雪',
      petals: '花びら',
      glow: '金の光',
      seal: '印',
      hanabi: '花火'
    },
    icons: {
      emoji: '絵文字',
      badge: 'バッジ',
      seal: '角印',
      illustrated: 'イラスト'
    },
    paper: {
      plain: '無地',
      washi: '和紙',
      genko: '原稿用紙',
      newyear: '正月'
    },
    keys: {
      flat: 'フラット',
      raised: '立体',
      wood: '木札',
      tile: '牌'
    },
    coin: {
      gold: '金',
      silver: '銀',
      mon: '文銭',
      jade: '翡翠'
    },
    hat: {
      none: '帽子なし',
      sprout: '新芽',
      kasa: '笠',
      knit: 'ニット帽',
      kabuto: '紙の兜',
      kagami: '鏡餅',
      season: '季節ごと'
    },
    outfit: {
      none: 'なし',
      scarf: 'マフラー',
      obi: '帯',
      cape: 'マント',
      crest: '金の眉とひげ'
    },
    held: {
      none: 'なし',
      brush: '筆',
      dango: '団子',
      onigiri: 'おにぎり',
      uchiwa: 'うちわ',
      ema: '絵馬',
      mallet: '打ち出の小槌'
    },
    face: {
      happy: 'にっこり',
      joy: '大喜び',
      wow: 'びっくり',
      wish: '願いがかなった'
    },
    pose: {
      wave: '手を振る',
      rest: 'ひと休み',
      cheer: 'ばんざい'
    },
    brocade: {
      green: '緑',
      ai: '藍',
      shu: '朱',
      sumi: '墨'
    },
    scenery: {
      'sumi-e': '墨絵'
    }
  },

  // アルバム（ステップ10.3、js/album/）
  album: {
    title: 'アルバム',
    list: '遊んだことば（新しい順）',
    top: '上へ',
    open: 'アルバムを開く',
    chapter: '第{n}章',
    ofChapter: '{n}/{of}',
    wins: '解いたことば {n}',
    newest: '最新',
    noWins: 'まだ勝ちはありません',
    empty: 'ゲームに勝つと、ここから巻物が始まります。',
    daruma: 'お腹に「{kanji}」のだるま',
    chapterBegins: '第{n}章・{season}のはじまり',
    cardLine: '{n}語・第{chapter}章 {season}',
    cardEmpty: '初めて勝つと、巻物が始まります。',
    cardNew: '、ショップに新しい見た目',
    season: {
      spring: '春',
      summer: '夏',
      autumn: '秋',
      winter: '冬'
    },
    piece: {
      mountain: '山々',
      reeds: '川辺の葦',
      pine: '松',
      forest: '森',
      birds: '鳥',
      moon: '月',
      sun: '日',
      blossom: '花',
      boat: '舟',
      hut: '庵',
      rain: '雨',
      snowpine: '雪の松',
      'spring-cherry': '桜',
      'spring-hut': '花の中の庵',
      'spring-lantern': '石灯籠',
      'spring-willow': '柳',
      'summer-bamboo': '竹',
      'summer-rice': '田んぼ',
      'summer-lotus': '蓮',
      'summer-hydrangea': '紫陽花',
      'autumn-maple': '紅葉',
      'autumn-hut': '紅葉の中の庵',
      'autumn-susuki': 'すすき',
      'autumn-persimmon': '柿の木',
      'winter-pine': '雪の松',
      'winter-hut': '雪の中の庵',
      'winter-lantern': '雪見灯籠',
      'winter-camellia': '椿'
    },
    card: {
      kanji: '漢字',
      games: '遊んだゲーム（{n}）',
      strokes: '{n}画',
      jlpt: 'JLPT N{n}',
      replay: '「{kanji}」の書き順。もう一度書く',
      pictureBy: '絵：{name}、この字から：',
      pictureSeason: '絵：{name}・{season}、第{n}章'
    },
    shop: {
      title: 'アルバムショップ',
      open: 'ショップ',
      openNew: 'ショップ（新しい見た目あり）',
      note: 'だるまと巻物を着せ替え',
      owns: 'これを全部持つと無料：',
      free: '無料'
    }
  },

  // 神社（js/shrine.js、#shrine）と、ポイント画面のその入口
  omikuji: {
    title: 'おみくじ',
    heading: 'おみくじ',
    intro: 'ポイント・ヒント・きせかえが当たる',
    slip: '御神籤',
    stat: { price: '1回', priceValue: '{price}pt', draws: '引いた数', best: '一番の運勢', none: 'まだなし' },
    label: 'おみくじ',
    draw: '引く・{price}pt',
    again: 'もう一度引く・{price}pt',
    drawFree: '引く・無料（デバッグ）',
    againFree: 'もう一度引く・無料（デバッグ）',
    short: 'あと{n}pt必要',
    cap: '今日の{n}回はおしまい。また明日どうぞ',
    off: '神社はいまお休みです',
    guarantee: '{every}回に1回は{tier}以上',
    guaranteeNext: '次は必ず{tier}以上が出ます',
    guaranteeLeft: 'あと{n}回以内に必ず{tier}以上が出ます',
    stick: '第{kanji}番',
    announce: '{stick}、{tier}。{fortune}。{won}',
    card: {
      title: 'おみくじ',
      body: 'ポイント・ヒント・きせかえが当たる',
      visit: '神社へ行く'
    },
    ask: {
      title: 'おみくじを引きますか？',
      name: '{price}ptで引く',
      desc: '残りは{left}ptになります',
      never: '次から引くときに確認しない'
    },
    odds: {
      title: '出る確率',
      tier: '運勢',
      chance: '確率',
      prize: '当たり',
      lookIcon: '🎨',
      hintIcon: '💡',
      look: { dearest: '一番高いきせかえ', any: 'きせかえ' },
      hint: 'ヒント1個',
      hints: 'ヒント{n}個',
      pts: '+{n}',
      ptsRange: '+{min}〜{max}',
      hintsRange: 'ヒント{min}〜{max}個',
      span: '{min}〜{max}',
      noLook: 'きせかえを全部持っていれば、{list}',
      noLookEach: '{tier}は{n}pt',
      listSep: '、'
    },
    prize: {
      none: 'なし'
    },
    won: {
      title: '当たり',
      kind: { pts: '金運', hint: '学問', look: '新装' },
      pts: '+{n}pt',
      hint: 'ヒント+1個',
      hints: 'ヒント+{n}個',
      nothing: '今回の当たりはなし',
      list: '当たり：{prizes}',
      look: '新しいきせかえ：{name}（{slot}）',
      view: 'ポイント画面で見る',
      viewAlbum: 'アルバムショップで見る',
      turnedLook: 'きせかえは全部持っているので、代わりに+{n}pt',
      turnedHint: '{name}はいっぱいなので、代わりに+{n}pt'
    },
    history: {
      title: 'これまでのおみくじ',
      none: 'まだ引いていません'
    },
    tier: {
      daikichi: { name: '大吉', reading: 'だいきち', fortune: '願いごとは、すべて叶うでしょう' },
      chukichi: { name: '中吉', reading: 'ちゅうきち', fortune: 'よいことが近づいています。この調子で' },
      shokichi: { name: '小吉', reading: 'しょうきち', fortune: '小さな喜びが積み重なります' },
      kichi:    { name: '吉', reading: 'きち', fortune: '穏やかで、着実な一日になるでしょう' },
      suekichi: { name: '末吉', reading: 'すえきち', fortune: '運は遅れても、必ずやって来ます' },
      kyo:      { name: '凶', reading: 'きょう', fortune: 'おみくじを結んで、悪い運を置いていきましょう' },
      daikyo:   { name: '大凶', reading: 'だいきょう', fortune: 'これ以上悪くはなりません。あとは上がるだけ' }
    }
  },

  power: {
    strokes: {
      name: '画数',
      desc: '漢字ごとの画数がわかります'
    },
    layout: {
      name: '構成',
      desc: '漢字の形（左右・上下・囲み）がわかります'
    },
    meaning: {
      name: '意味',
      desc: '答えの意味がわかります'
    },
    reading: {
      name: '読み',
      desc: '読み方がわかります'
    },
    arrows: {
      name: '矢印',
      desc: '{nearOf}マスに、パーツが左右どちらにあるかの矢印が出ます。ゲームの終わりまで有効です'
    },
    sweep: {
      name: 'おそうじ',
      desc: '答えにないパーツを10個消します',
      descKanji: '答えにない漢字のキーを{count}個消します'
    },
    'reveal-part': {
      name: 'パーツ公開',
      desc: '答えのパーツを1つ、そのマスに{hit}で入れます。いつでも使えます',
      descKanji: 'まだ見つけていない漢字のパーツを1つ、マスの上の枠に出します。いつでも使えます'
    },
    'head-start': {
      name: 'スタートダッシュ',
      desc: '最初の回答の前に、パーツを2つそのマスに{hit}で入れます'
    },
    'extra-guess': {
      name: 'もう一回',
      desc: '回答できる回数を1回増やします'
    },
    'reveal-kanji': {
      name: '漢字公開',
      desc: '熟語の漢字を1字まるごと{hit}で入れます'
    }
  },

  achievement: {
    'first-win': { name: 'はじめの一字', desc: 'はじめてパズルを解く' },
    regular: { name: '常連', desc: '25問解く' },
    'streak-7': { name: '一週間', desc: 'デイリーを7日連続で解く' },
    'streak-30': { name: '一か月', desc: 'デイリーを30日連続で解く' },
    'win-run-5': { name: '好調', desc: '5問続けて解く' },
    'win-run-10': { name: '快進撃', desc: '10問続けて解く' },
    'sharp-eye': { name: '慧眼', desc: 'クラシックを2回以内で解く' },
    unaided: { name: '独力', desc: 'ヒントなしでクラシックを解く' },
    'hard-win': { name: '難関突破', desc: '「むずかしい」をオンにしてクラシックを解く' },
    'classic-run-5': { name: 'クラシック・連勝', desc: 'クラシックを5問続けて解く' },
    'reverse-unaided': { name: 'リバース・独力', desc: 'ヒントなしでリバースを解く' },
    'reverse-hard': { name: 'リバース・難関突破', desc: '「むずかしい」をオンにしてリバースを解く' },
    'reverse-quick': { name: '速読', desc: 'リバースを2回以内で解く' },
    'reverse-run-5': { name: 'リバース・連勝', desc: 'リバースを5問続けて解く' },
    'idiom-unaided': { name: '四字熟語・独力', desc: 'ヒントなしで四字熟語を解く' },
    'idiom-hard': { name: '四字熟語・難関突破', desc: '「むずかしい」をオンにして四字熟語を解く' },
    'idiom-quick': { name: '一目瞭然', desc: '四字熟語を2回以内で解く' },
    'idiom-run-5': { name: '四字熟語・連勝', desc: '四字熟語を5問続けて解く' },
    'idiom-timed': { name: '時間との勝負', desc: 'タイマーありで四字熟語を解く' },
    'idiom-photo': { name: '間一髪', desc: '残り3秒を切ってから四字熟語を解く' },
    'idiom-quick-study': { name: '電光石火', desc: 'どの回答も5秒未満で四字熟語を解く' },
    'idiom-unhurried': { name: '泰然自若', desc: 'タイマーありで、時間切れなしに5問続けて解く' },
    'all-modes': { name: 'オールラウンダー', desc: 'すべてのモードで1回ずつ解く' },
    'collector-50': { name: 'コレクター', desc: '50種類の漢字を解く' },
    'full-set': { name: '全制覇', desc: '1日ですべての長さのデイリーを解く' }
  }
};
