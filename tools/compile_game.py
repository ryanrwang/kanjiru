"""Compile the slim data files the game loads, into data/game/.

  * kanji.json: every joyo kanji (every kanji a player may guess) with its
    strokes, JLPT level, frequency, meanings, readings and parts.
  * answers.json: the daily schedule. `epoch` is the date of puzzle 1, and
    each list in LISTS (one per mode: js/config/modes.js `answers`) has its
    answers in a fixed shuffled order; `words` has the reading and meanings
    of each answer of 2+ kanji, and `meanings` each answer's meaning in the
    other interface languages (MEANING_FILES), for the Meaning hint, and
    `forms` the word a one-kanji answer is known by (選 → 選ぶ).

The `idiom` list (四字熟語, step 10.4) comes from data/idioms.json
(tools/build_idioms.py) and the review page's own Keep or Cut for idioms
(data/review.json `idioms`), with the hand-written meanings in
data/idioms-hand.json. It never touches the main list. It's written to a
file of its own, data/game/idioms.json (LISTS `file`), loaded only when
Idioms is opened.

Hand-written data goes in on the way (HAND_FILES): English meanings where
the dictionary's mislead, and the one-kanji answers' jōyō readings and words.

Answers are only the words marked Keep on the review page (data/review.json,
read only). With no Keep words, the answer lists are empty and the summary
says so: this script never makes up answers.

The order is stable: answers for days already played (up to tomorrow, for
time zones ahead of this computer) never move. Everything after them is
shuffled again from a fixed seed, so newly kept words mix in evenly.

Run it from the project folder after build_data.py or after reviewing words:

    python -I -X utf8 tools/compile_game.py [--review PATH] [--today YYYY-MM-DD]

Standard library only.
"""

from __future__ import annotations

import argparse
import datetime
import gzip
import json
import random
import sys
from collections import defaultdict
from pathlib import Path

# --------------------------------------------------------------------------
# Settings
# --------------------------------------------------------------------------

# The date of daily puzzle 1. Every puzzle number, and so every daily answer,
# hangs on it, so after launch never change it.
#
# No mode has a daily now (2026-11-09), so it's unused. If one comes back:
# set it to its launch day, run this script, commit
# data/game/ and deploy that day (before the epoch there is no daily). The
# whole schedule is shuffled afresh, and on their next visit testers' earlier
# dailies become keep-playing games (settleDailies() in js/store.js), so
# puzzle 1 is new for everyone.
EPOCH = "2026-11-01"

# Seed for the answer shuffle. Changing it reorders every day not yet played.
SHUFFLE_SEED = "kanjiru"

# Days after today whose answers are locked too (time zones ahead of this
# computer may already be on tomorrow). Only lists with a daily lock days.
LOCK_AHEAD_DAYS = 1

# The answer lists, one per mode (js/config/modes.js `answers`). A Keep word
# goes in each list whose rules it meets: how many kanji it has (`lengths`),
# how many parts (palette tiles) they have in all (`parts`), and, if the
# rule has `without`, none of its parts is one of those tiles. "main" is the
# daily: 4-6 parts, like Wordle's five letters, in 1 to 4 kanji.
#
# Loose strokes: a cell holding a stray single stroke (丨 丶 丿 乙 亅) is
# close to guesswork, so those words leave the daily until their breakdowns
# are fixed in data/parts-overrides.json. They stay Keep, and come back on
# the next compile once fixed. 一 is a real part, so it stays.
LOOSE_STROKES = ("丨", "丶", "丿", "乙", "亅")

# `daily`: whether a mode plays this list as a daily. Days already played
# then keep their answer, even one that no longer fits the rules. Without a
# daily (main since 2026-11-09) nothing is locked, so every answer fits:
# 勝, an early daily, left when the parts audit gave it 3 parts.
#
# `source`: where the list's words and decisions come from (SOURCES).
# "words" (the default) is data/candidates.json with the review page's
# `decisions`; "idioms" is data/idioms.json with its `idioms`. A rule with
# no `parts` takes any number of parts: an idiom's guess is four whole
# kanji (docs/DESIGN.md, "Shop, modes and album").
#
# `ship`: False builds and counts the list but leaves it out of answers.json,
# so players don't download a list no mode plays yet (the idiom list did,
# until its mode played, step 10.4).
#
# `file`: the list goes in a file of its own in data/game/, with its words'
# readings and meanings, and answers.json `files` names it and counts its
# answers. The game loads it only when its mode is opened, so players who
# never play Idioms don't download it (js/engine/data.js loadList()).
LISTS = {
    "main": {"lengths": (1, 2, 3, 4), "parts": (4, 6), "without": LOOSE_STROKES, "daily": False},
    "idiom": {"source": "idioms", "lengths": (4,), "daily": False, "file": "idioms.json"},
}

# Each source's decisions in data/review.json.
SOURCES = {"words": "decisions", "idioms": "idioms"}

# Kanji with the same parts in the same places as another joyo kanji (未/末)
# can't be told apart by scoring, so they leave the one-kanji answers.
ALLOW_LOOKALIKE_ANSWERS = False

MAX_KANJI_MEANINGS = 3   # meanings kept per kanji
DAYS_IN_A_YEAR = 365     # for the summary

PROJECT_DIR = Path(__file__).resolve().parent.parent
CANDIDATES_FILE = PROJECT_DIR / "data" / "candidates.json"
IDIOMS_FILE = PROJECT_DIR / "data" / "idioms.json"            # tools/build_idioms.py
IDIOMS_HAND_FILE = PROJECT_DIR / "data" / "idioms-hand.json"  # the native pass: keep holds meanings
REVIEW_FILE = PROJECT_DIR / "data" / "review.json"   # the review page's; only read
OUT_DIR = PROJECT_DIR / "data" / "game"

KANJI_FIELDS = ["strokes", "jlpt", "freq", "meanings", "on", "kun", "parts"]

# The answers' meanings in languages the dictionaries don't have, written by
# hand: { answer: meaning }. The Meaning hint shows them in that language and
# falls back to English. A meaning holding a kanji of its own answer would
# give the answer away, so it's left out (and the summary names it).
MEANING_FILES = {
    "ja": PROJECT_DIR / "data" / "meanings-ja.json",
}

# Written by hand in the native audit (2026-11-12), in place of the
# dictionaries' (keys starting with _ are notes):
#   en:  { answer: [glosses] }: English meanings where KANJIDIC's keywords
#        (働 "work, (kokuji)") or JMdict's rarer senses first (台所
#        "financial situation") mislead. A kanji's go in kanji.json, a
#        longer word's in answers.json words.
#   one: { kanji: { word?, on, kun } }: the one-kanji answers' readings as
#        the jōyō table lists them (KANJIDIC adds others: 愛 かな.しい), and
#        for a kanji that isn't a word alone, the word it's known by (選ぶ).
HAND_FILES = {
    "en": PROJECT_DIR / "data" / "meanings-en.json",
    "one": PROJECT_DIR / "data" / "one-kanji.json",
}


# --------------------------------------------------------------------------
# Kanji
# --------------------------------------------------------------------------

def clean_meanings(meanings: list[str]) -> list[str]:
    """Drops KANJIDIC's radical labels ('one radical (no.1)') and keeps the first few."""
    kept = [m for m in meanings if "radical (no" not in m]
    return (kept or meanings)[:MAX_KANJI_MEANINGS]


def hand(data: dict | None) -> dict:
    """A hand-written file's entries, without its notes (keys starting with _)."""
    return {k: v for k, v in (data or {}).items() if not k.startswith("_")}


def compile_kanji(candidates: dict, en: dict | None = None, one: dict | None = None) -> dict:
    """Every joyo kanji as a row of KANJI_FIELDS. Parts are [tile, position]
    or [tile, position, form] when the glyph shown differs (氵 for 水).
    en and one (HAND_FILES) replace a kanji's meanings and readings."""
    en, one = hand(en), hand(one)
    rows = {}
    for ch, k in candidates["kanji"].items():
        parts = [[p["el"], p["pos"]] + ([p["form"]] if p.get("form") else []) for p in k["parts"]]
        meanings = en[ch][:MAX_KANJI_MEANINGS] if ch in en else clean_meanings(k.get("meanings") or [])
        on = one[ch]["on"] if ch in one else k.get("on") or []
        kun = one[ch]["kun"] if ch in one else k.get("kun") or []
        rows[ch] = [k["strokes"], k.get("jlpt"), k.get("freq"), meanings, on, kun, parts]
    return {
        "about": "Every joyo kanji a player may guess, as rows of `fields`. Parts are "
                 "[tile, position] or [tile, position, form]; tiles are data/parts.json's. "
                 "Written by tools/compile_game.py from data/candidates.json.",
        "fields": KANJI_FIELDS,
        "kanji": rows,
    }


def lookalikes(candidates: dict) -> set[str]:
    """Kanji whose parts and positions match another joyo kanji's exactly."""
    groups = defaultdict(list)
    for ch, k in candidates["kanji"].items():
        groups[tuple(sorted((p["el"], p["pos"]) for p in k["parts"]))].append(ch)
    return {ch for group in groups.values() if len(group) > 1 for ch in group}


# --------------------------------------------------------------------------
# Answers
# --------------------------------------------------------------------------

def puzzle_number(epoch: str, day: datetime.date) -> int:
    return (day - datetime.date.fromisoformat(epoch)).days + 1


def part_count(candidates: dict, word: str) -> int | None:
    """How many parts (palette tiles) a word's kanji have in all, or None
    when a kanji has no breakdown."""
    kanji = candidates["kanji"]
    if any(ch not in kanji for ch in word):
        return None
    return sum(len(kanji[ch]["parts"]) for ch in word)


def word_tiles(candidates: dict, word: str) -> list[str]:
    """Every part (palette tile) of a word's kanji, in order."""
    kanji = candidates["kanji"]
    return [part["el"] for ch in word if ch in kanji for part in kanji[ch]["parts"]]


def keep_words(review: dict | None, source: str = "words") -> set[str]:
    """The words a source's decisions in the review file mark Keep."""
    decisions = (review or {}).get(SOURCES[source]) or {}
    return {word for word, decision in decisions.items() if decision == "keep"}


def idiom_words(idioms: dict | None) -> dict:
    """data/idioms.json's idioms by spelling, each with its length."""
    return {i["word"]: {**i, "length": len(i["word"])} for i in (idioms or {}).get("idioms", [])}


def compile_answers(candidates: dict, review: dict | None, previous: dict | None,
                    today: datetime.date, epoch: str = EPOCH, lists: dict = LISTS,
                    idioms: dict | None = None) -> tuple[dict, dict]:
    """Returns (answers.json content, report for the summary). idioms is
    data/idioms.json, for lists whose source is "idioms"."""
    keeps = {"words": keep_words(review, "words"), "idioms": keep_words(review, "idioms")}
    infos = {"words": {w["word"]: w for w in candidates["words"]}, "idioms": idiom_words(idioms)}
    keep, by_word = keeps["words"], infos["words"]
    twins = set() if ALLOW_LOOKALIKE_ANSWERS else lookalikes(candidates)

    prev_answers = (previous or {}).get("answers") or {}
    prev_words = (previous or {}).get("words") or {}
    same_epoch = (previous or {}).get("epoch") == epoch
    locked_count = max(0, puzzle_number(epoch, today) + LOCK_AHEAD_DAYS)

    def fits(word: str, rule: dict) -> bool:
        """The rule's length and part count (`without` is checked apart, to count it)."""
        info = infos[rule.get("source", "words")][word]
        if info["length"] not in rule["lengths"] or (info["length"] == 1 and word in twins):
            return False
        if "parts" not in rule:
            return True
        parts = part_count(candidates, word)
        low, high = rule["parts"]
        return parts is not None and low <= parts <= high

    def has_unwanted(word: str, rule: dict) -> bool:
        unwanted = set(rule.get("without", ()))
        return any(tile in unwanted for tile in word_tiles(candidates, word))

    report = {
        "keep": len(keep),
        "not_candidates": sorted(w for w in keep if w not in by_word),
        "lookalikes": sorted(w for w in keep if w in by_word and by_word[w]["length"] == 1 and w in twins),
        "lists": {},
        "idioms": {
            "keep": len(keeps["idioms"]),
            "not_candidates": sorted(w for w in keeps["idioms"] if w not in infos["idioms"]),
        },
    }
    answers, words = {}, {}
    for name, rule in lists.items():
        source = rule.get("source", "words")
        fitting = {w for w in keeps[source] if w in infos[source] and fits(w, rule)}
        left_out = {w for w in fitting if has_unwanted(w, rule)}
        wanted = fitting - left_out
        previous_list = prev_answers.get(name, []) if same_epoch and rule.get("daily", True) else []
        locked = previous_list[:min(locked_count, len(previous_list))]
        rest = sorted(wanted - set(locked))
        random.Random(f"{SHUFFLE_SEED}:{name}").shuffle(rest)
        answers[name] = locked + rest
        lengths = defaultdict(int)
        for word in answers[name]:
            lengths[len(word)] += 1
        report["lists"][name] = {
            "answers": len(locked) + len(rest),
            "locked": len(locked),
            "locked_left_out": sorted(w for w in locked if w not in wanted),
            "without": sorted(left_out),
            "without_tiles": list(rule.get("without", ())),
            "by_length": dict(sorted(lengths.items())),
            "shipped": rule.get("ship", True),
        }
        if not rule.get("ship", True):
            del answers[name]
            continue
        for word in answers[name]:
            if len(word) > 1 and word not in words:
                info = infos[source].get(word)
                words[word] = [info.get("reading", ""), info.get("meanings", [])] if info else prev_words.get(word, ["", []])

    doc = {
        "about": "The daily schedule: puzzle n (n = days since epoch + 1) plays answer n of its "
                 "mode's list, wrapping round. Only words marked Keep on the review page. Written by "
                 "tools/compile_game.py; words gives each 2+ kanji answer's [reading, meanings].",
        "epoch": epoch,
        "answers": answers,
        "words": words,
    }
    return doc, report


# --------------------------------------------------------------------------
# Meanings in other languages
# --------------------------------------------------------------------------

def shows_answer(word: str, meaning: str) -> bool:
    """Whether a meaning holds any kanji of its own answer (時間: no 時, no 間)."""
    return any(ch in meaning for ch in word)


def compile_meanings(answers: dict, by_lang: dict) -> tuple[dict, dict]:
    """Each language's meaning of every answer in the lists, in answer order.
    Returns ({ lang: { answer: meaning } }, report): per language, the answers
    with none (`missing`) and those whose meaning shows the answer (`shows`)."""
    words = list(dict.fromkeys(w for items in answers.values() for w in items))
    out, report = {}, {}
    for lang, given in by_lang.items():
        given = given or {}
        kept = {}
        missing, shows = [], []
        for word in words:
            text = str(given.get(word) or "").strip()
            if not text:
                missing.append(word)
            elif shows_answer(word, text):
                shows.append(word)
            else:
                kept[word] = text
        out[lang] = kept
        report[lang] = {"missing": missing, "shows": shows, "kept": len(kept)}
    return out, report


def idiom_meanings(hand_file: dict | None) -> tuple[dict, dict]:
    """The idioms' hand-written meanings (data/idioms-hand.json `keep`), as
    ({ idiom: [English glosses] }, { idiom: Japanese }) for apply_hand()
    and compile_meanings()."""
    keep = (hand_file or {}).get("keep") or {}
    return ({w: m["en"] for w, m in keep.items() if m.get("en")},
            {w: m["ja"] for w, m in keep.items() if m.get("ja")})


def apply_hand(doc: dict, en: dict | None, one: dict | None) -> dict:
    """Puts the hand-written data (HAND_FILES) into answers.json: English
    meanings for longer words, and `forms`, the word each one-kanji answer
    is known by. Returns the report: one-kanji answers with no readings
    written (`unread`)."""
    en, one = hand(en), hand(one)
    for word, info in doc["words"].items():
        if word in en:
            info[1] = en[word]
    singles = list(dict.fromkeys(w for items in doc["answers"].values() for w in items if len(w) == 1))
    doc["forms"] = {k: one[k]["word"] for k in singles if k in one and one[k].get("word")}
    return {"unread": [k for k in singles if k not in one]}


# --------------------------------------------------------------------------
# Lists in files of their own
# --------------------------------------------------------------------------

def split_files(doc: dict, lists: dict = LISTS) -> dict:
    """Moves each list with a `file` out of answers.json into a file of its
    own: its answers, its words' [reading, meanings] and its meanings in
    other languages. answers.json keeps `files`: { list: { file, count } }.
    Returns { file name: that file's content }."""
    out = {}
    for name, rule in lists.items():
        if "file" not in rule or name not in doc["answers"]:
            continue
        items = doc["answers"].pop(name)
        others = {w for rest in doc["answers"].values() for w in rest}
        mine = [w for w in items if w not in others]
        words = {w: doc["words"].pop(w) for w in mine if w in doc["words"]}
        meanings = {lang: {w: given.pop(w) for w in mine if w in given}
                    for lang, given in (doc.get("meanings") or {}).items()}
        doc.setdefault("files", {})[name] = {"file": rule["file"], "count": len(items)}
        out[rule["file"]] = {
            "about": f"The {name} list, loaded only when its mode is opened (answers.json files). "
                     "Written by tools/compile_game.py; words gives each answer's [reading, meanings], "
                     "meanings each answer's meaning in other languages.",
            "list": name,
            "answers": items,
            "words": words,
            "meanings": meanings,
        }
    return out


def list_text(doc: dict) -> str:
    """A list's own file, one answer and one word per line."""
    lines = ["{", f'"about":{dumps(doc["about"])},', f'"list":{dumps(doc["list"])},']
    body = ",\n".join(dumps(w) for w in doc["answers"])
    lines.append('"answers":[' + (f"\n{body}\n" if body else "") + "],")
    word_lines = ",\n".join(f"{dumps(w)}:{dumps(info)}" for w, info in doc["words"].items())
    lines.append('"words":{' + (f"\n{word_lines}\n" if word_lines else "") + "},")
    langs = list(doc["meanings"].items())
    lines.append('"meanings":{')
    for i, (lang, items) in enumerate(langs):
        text = ",\n".join(f"{dumps(w)}:{dumps(m)}" for w, m in items.items())
        lines.append(f"{dumps(lang)}:{{" + (f"\n{text}\n" if text else "") + "}" + ("," if i < len(langs) - 1 else ""))
    lines.append("}")
    lines.append("}")
    return "\n".join(lines) + "\n"


# --------------------------------------------------------------------------
# Writing
# --------------------------------------------------------------------------

def dumps(value) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def answers_text(doc: dict) -> str:
    """One answer, and one word's info, per line, so schedule changes diff cleanly."""
    lines = ["{", f'"about":{dumps(doc["about"])},', f'"epoch":{dumps(doc["epoch"])},', '"answers":{']
    entries = list(doc["answers"].items())
    for i, (length, items) in enumerate(entries):
        body = ",\n".join(dumps(w) for w in items)
        lines.append(f"{dumps(length)}:[" + (f"\n{body}\n" if items else "") + "]" + ("," if i < len(entries) - 1 else ""))
    lines.append("},")
    word_lines = ",\n".join(f"{dumps(w)}:{dumps(info)}" for w, info in doc["words"].items())
    more = [key for key in ("forms", "meanings", "files") if key in doc]
    lines.append('"words":{' + (f"\n{word_lines}\n" if word_lines else "") + "}" + ("," if more else ""))
    if "forms" in doc:
        form_lines = ",\n".join(f"{dumps(k)}:{dumps(w)}" for k, w in doc["forms"].items())
        lines.append('"forms":{' + (f"\n{form_lines}\n" if form_lines else "") + "}" + ("," if "meanings" in doc or "files" in doc else ""))
    if "meanings" in doc:
        langs = list(doc["meanings"].items())
        lines.append('"meanings":{')
        for i, (lang, items) in enumerate(langs):
            body = ",\n".join(f"{dumps(w)}:{dumps(text)}" for w, text in items.items())
            lines.append(f"{dumps(lang)}:{{" + (f"\n{body}\n" if body else "") + "}" + ("," if i < len(langs) - 1 else ""))
        lines.append("}" + ("," if "files" in doc else ""))
    if "files" in doc:
        lines.append(f'"files":{dumps(doc["files"])}')
    lines.append("}")
    return "\n".join(lines) + "\n"


def write_text(path: Path, text: str) -> None:
    """UTF-8 with \n line ends on every system (Python 3.9 has no write_text newline)."""
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else None


def size_note(text: str) -> str:
    raw = len(text.encode("utf-8"))
    zipped = len(gzip.compress(text.encode("utf-8")))
    return f"{raw / 1024:.0f} KB ({zipped / 1024:.0f} KB gzipped)"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--review", type=Path, default=REVIEW_FILE, help="the review page's decisions (read only)")
    parser.add_argument("--candidates", type=Path, default=CANDIDATES_FILE)
    parser.add_argument("--idioms", type=Path, default=IDIOMS_FILE, help="data/idioms.json (tools/build_idioms.py)")
    parser.add_argument("--idioms-hand", type=Path, default=IDIOMS_HAND_FILE, help="the idioms' hand-written meanings")
    parser.add_argument("--out", type=Path, default=OUT_DIR)
    parser.add_argument("--today", type=datetime.date.fromisoformat, default=datetime.date.today(),
                        help="the date to lock days up to (default: today)")
    args = parser.parse_args(argv)

    candidates = read_json(args.candidates)
    if candidates is None:
        print(f"No {args.candidates}: run tools/build_data.py first.", file=sys.stderr)
        return 1
    review = read_json(args.review)
    previous = read_json(args.out / "answers.json")

    en, one = (read_json(path) for path in HAND_FILES.values())
    idioms = read_json(args.idioms)
    idiom_en, idiom_ja = idiom_meanings(read_json(args.idioms_hand))
    kanji_text = dumps(compile_kanji(candidates, en, one)) + "\n"
    doc, report = compile_answers(candidates, review, previous, args.today, idioms=idioms)
    hand_report = apply_hand(doc, {**idiom_en, **hand(en)}, one)
    doc["about"] += (" forms gives a one-kanji answer's word (選 → 選ぶ); meanings each answer's "
                     "meaning in other languages (MEANING_FILES).")
    given = {lang: read_json(path) for lang, path in MEANING_FILES.items()}
    given["ja"] = {**idiom_ja, **(given.get("ja") or {})}
    doc["meanings"], meaning_report = compile_meanings(doc["answers"], given)
    apart = split_files(doc)
    text = answers_text(doc)

    args.out.mkdir(parents=True, exist_ok=True)
    write_text(args.out / "kanji.json", kanji_text)
    write_text(args.out / "answers.json", text)
    for name, list_doc in apart.items():
        list_file = list_text(list_doc)
        write_text(args.out / name, list_file)
        print(f"{name}: {len(list_doc['answers'])} answers of the {list_doc['list']} list, {size_note(list_file)}")

    print(f"kanji.json: {len(candidates['kanji'])} kanji, {size_note(kanji_text)}")
    print(f"answers.json: {size_note(text)}, epoch {doc['epoch']} "
          f"(today is puzzle {puzzle_number(doc['epoch'], args.today)})")
    if review is None:
        print(f"\nNo review file at {args.review}.")
    if not report["keep"]:
        print("\nNo words are marked Keep yet, so every answer list is EMPTY and no mode has a daily.\n"
              "Mark words Keep on the review page, then run this again.")
    else:
        print(f"\nKeep words: {report['keep']}")
    if idioms is None:
        print(f"No {args.idioms}: run tools/build_idioms.py for the idiom list.")
    else:
        print(f"Keep idioms: {report['idioms']['keep']} (of {len(idioms.get('idioms', []))} candidates)")
    for name, info in report["lists"].items():
        days = info["answers"]
        note = "a year of dailies" if days >= DAYS_IN_A_YEAR else f"{DAYS_IN_A_YEAR - days} short of a year"
        mix = ", ".join(f"{n} kanji: {c}" for n, c in info["by_length"].items())
        print(f"  {name}: {days} answers ({note}; {mix or 'none'}); {info['locked']} locked as already played"
              + ("" if info["shipped"] else "; NOT written to answers.json (ship: False, no mode plays it yet)"))
        if info["without"]:
            tiles = " ".join(info["without_tiles"])
            print(f"    left out, a part is {tiles}: {len(info['without'])} Keep words "
                  f"(they come back once their parts are fixed)")
        if info["locked_left_out"]:
            print(f"    still scheduled though left out now (day already played): {' '.join(info['locked_left_out'])}")
    for lang, info in meaning_report.items():
        print(f"Meanings in {lang}: {info['kept']} answers"
              + (f"; {len(info['missing'])} have none (English shows)" if info["missing"] else ""))
        if info["shows"]:
            print(f"    LEFT OUT, the meaning shows a kanji of the answer: {' '.join(info['shows'])}")
    if hand_report["unread"]:
        print(f"One-kanji answers with no jōyō readings in {HAND_FILES['one'].name} "
              f"(KANJIDIC's show): {' '.join(hand_report['unread'])}")
    if report["lookalikes"]:
        print(f"Left out, look-alike kanji: {' '.join(report['lookalikes'])}")
    if report["not_candidates"]:
        print(f"Left out, no longer candidates: {' '.join(report['not_candidates'])}")
    if report["idioms"]["not_candidates"]:
        print(f"Left out, no longer idiom candidates: {' '.join(report['idioms']['not_candidates'])}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
