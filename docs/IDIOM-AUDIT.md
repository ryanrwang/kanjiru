# Idiom audit

2026-12-18, step 10.4a. Branch `claude/idiom-list-cda3f3`. The 四字熟語 mode (step 10.4) needs its own answers. The common-words JMdict has only 50 idioms, 11 of them in N3 kanji, so the user agreed that idioms may use any jōyō kanji, taken from the full JMdict, and read by a native reader before the user's own Keep or Cut. This is that reading, done the way `docs/NATIVE-AUDIT.md` was.

## Where the candidates come from

`tools/build_idioms.py` reads the full English JMdict (jmdict-simplified 3.6.2+20261102210542, the same release as the common file; `data/ATTRIBUTION.md`) and keeps every entry tagged `yoji` with a four-character spelling whose kanji are all jōyō. It writes `data/idioms.json`.

- **1,840** JMdict entries are tagged `yoji`. **426** have no four-kanji spelling in jōyō kanji (一目瞭然 is in, since 瞭 is jōyō; 臥薪嘗胆, 四面楚歌 and 画竜点睛 are out).
- A spelling JMdict marks rare, irregular or search-only never stands in for the usual one: 一目了然 (rK) doesn't replace 一目瞭然.
- 々 counts as the kanji before it (正々堂々). The idiom keeps its usual spelling, and `kanji` spells it out (正正堂堂) for the game.
- **1,414 candidates** in all: 49 marked common, 41 with 々, 3 ateji.

## How

Every one of the 1,414 was read by eye, with its reading and JMdict glosses, against three questions:

1. **Is it an idiom?** A set four-character phrase with a meaning of its own, the kind a 四字熟語 book or quiz lists: classical (呉越同舟, 朝三暮四), Buddhist (諸行無常, 色即是空) or Japanese-made (一生懸命, 三日坊主). Not a plain compound or term of two words (相関関係, 正当防衛, 年功序列, 自己嫌悪), even a common one.
2. **Would most adults know it?** Known from school, the news or daily life. Many real idioms are known only to readers of Chinese classics or keen kanji learners (一衣帯水, 夜郎自大, 鼓腹撃壌); they're cut as rare, not wrong.
3. **Could it offend, or does it read oddly?** Slurs, sex, wartime slogans, and spellings people don't use.

Hand-written meanings for every suggested Keep: English glosses, and a Japanese line that never uses a kanji of its own idiom (as in `data/meanings-ja.json`; a test fails if one does). They're in `data/idioms-hand.json`, and `tools/compile_game.py` puts them in `data/game/answers.json` for the idioms the user keeps.

## Suggested

**405 Keep, 1,009 Cut.** The user's own Keep or Cut on `review/idioms.html` decides; only Keep words reach the game.

| Suggested | Count | Examples |
|---|---|---|
| Keep | 405 | 一石二鳥 十人十色 以心伝心 自業自得 一期一会 七転八倒 起承転結 温故知新 |
| Cut: rare | 743 | 一衣帯水 意馬心猿 夜郎自大 汗牛充棟 鼓腹撃壌 (real idioms most adults don't know) |
| Cut: compound | 215 | 相関関係 正当防衛 年功序列 一方通行 自己嫌悪 情状酌量 時期尚早 不可思議 |
| Cut: form | 24 | said or written another way: 九死一生 (九死に一生), 日常茶飯 (日常茶飯事), 二者選一 (二者択一), 低頭平身 (平身低頭) |
| Cut: dated | 13 | wartime or prewar slogans (七生報国 尽忠報国 五族協和 一億一心 万世一系), and the old 丁稚奉公 二六時中 |
| Cut: offensive | 11 | 男尊女卑 (names sexism: fine in a lesson, sour as a prize), 夫唱婦随, 田夫野人, 無学文盲 and kin, 精力絶倫, 朝雲暮雨, 大兵肥満 |
| Cut: ateji | 3 | 我武者羅 無茶苦茶 目茶目茶: sounds borrowed, not meanings |

Each cut's reason, with a note where it helps, is in `data/idioms-hand.json` `cut`; an idiom in neither `keep` nor `cut` is a Cut as rare.

### The kept idioms

- **Kanji:** 141 use only N3-or-easier kanji, 55 reach N2, 200 N1, and 9 have a kanji on no JLPT list (傲 and 稽 are jōyō but on none of Waller's lists). Counted after `data/jlpt-kanji-added.json` gave 8 kanji his lists miss a level (無 分 的 身 …); before it, 49 were off-list. Adults know these; learners will find many hard, which suits a mode of its own.
- **Parts:** 4 to 19 parts, 9 in the middle, far over the board's 6. Hence a guess of four whole kanji (docs/DESIGN.md, "Shop, modes and album").
- **々:** 21 keeps have it (正々堂々 興味津々 津々浦々 悠々自適 …). How a 々 plays, as its own key or as the kanji it repeats, is a step 10.4 question.
- **Near twins:** a few pairs are both in, as people use both: 沈着冷静 and 冷静沈着, 一所懸命 and 一生懸命, 一字一句 and 一言一句, 佳人薄命 and 美人薄命, 簡単明瞭 and 簡潔明瞭, 好機到来 and 時機到来. Cut one of each if a game with all four kanji yellow feels unfair.
- **Common words left out:** 21 of the 49 common-marked idioms are suggested cuts, mostly compounds (意思表示 既成事実 正当防衛 利己主義), plus 男尊女卑 and the ateji.

## Judgment calls

Several keeps are borderline on "well known", and the user may cut them: 一子相伝, 巧言令色, 鶏口牛後, 隠忍自重, 気宇壮大, 一病息災, 山川草木, 天下御免, 諸国漫遊, 大所高所, 論功行賞. Some cuts are borderline the other way: 情状酌量, 責任転嫁, 年功序列 and 試行錯誤's neighbours 時期尚早 and 時代錯誤 are known by everyone but read as compounds; 試行錯誤 itself, a staple of idiom quizzes, is kept. 酒池肉林 and 亭主関白 are kept as ordinary idioms; 良妻賢母 too, though it names an old ideal of women.

The Japanese meanings are written from knowledge, as in the native audit. Readings and glosses are JMdict's.
