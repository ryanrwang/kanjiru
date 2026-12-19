"""Tests for compile_game.py, on small made-up data (never the real word list).

Run from the project folder:   python -I -X utf8 -m unittest discover -s tools
"""

from __future__ import annotations

import datetime
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import compile_game as cg  # noqa: E402


def kanji(parts, meanings=("thing",)):
    return {"strokes": 4, "jlpt": 5, "freq": 10, "meanings": list(meanings), "on": ["オン"], "kun": ["くん"],
            "parts": [{"el": el, "pos": pos, **({"form": form} if form else {})} for el, pos, form in parts]}


CANDIDATES = {
    "kanji": {
        "明": kanji([("日", "left", None), ("月", "right", None)], ("bright", "one radical (no.1)")),
        "日": kanji([("日", "whole", None)]),
        "本": kanji([("木", "top", None), ("一", "bottom", None)]),
        "未": kanji([("一", "top", None), ("木", "bottom", None)]),
        "末": kanji([("一", "top", None), ("木", "bottom", None)]),
        "海": kanji([("水", "left", "氵"), ("毋", "right", None)]),
        "時": kanji([("日", "left", None), ("寺", "right", None)]),
        "間": kanji([("門", "outer", None), ("日", "inner", None)]),
    },
    "words": [
        {"word": w, "length": 1} for w in ["明", "未", "末", "海", "時", "間"]
    ] + [
        {"word": "日本", "length": 2, "reading": "にほん", "meanings": ["Japan"]},
        {"word": "明日", "length": 2, "reading": "あした", "meanings": ["tomorrow"]},
        {"word": "本日", "length": 2, "reading": "ほんじつ", "meanings": ["today"]},
        {"word": "時間", "length": 2, "reading": "じかん", "meanings": ["time"]},
    ],
}

# One list per length, any number of parts: the tests below check the
# schedule, not the part rule (that's test_lists_*).
TEST_LISTS = {"1": {"lengths": (1,), "parts": (1, 99)}, "2": {"lengths": (2,), "parts": (1, 99)}}

EPOCH = "2026-11-01"
BEFORE = datetime.date(2026, 10, 1)   # nothing played yet


def review(*keep, cut=()):
    return {"decisions": {**{w: "keep" for w in keep}, **{w: "cut" for w in cut}}, "parts": {}}


def compile_(rev, previous=None, today=BEFORE, epoch=EPOCH, lists=TEST_LISTS):
    return cg.compile_answers(CANDIDATES, rev, previous, today, epoch, lists)


class Answers(unittest.TestCase):
    def test_no_review_means_empty_lists(self):
        doc, report = compile_(None)
        self.assertEqual(doc["answers"], {"1": [], "2": []})
        self.assertEqual(doc["words"], {})
        self.assertEqual(report["keep"], 0)

    def test_only_keep_words_become_answers(self):
        doc, _ = compile_({"decisions": {"明": "keep", "日本": "keep", "時": "cut", "間": "maybe"}})
        self.assertEqual(doc["answers"]["1"], ["明"])
        self.assertEqual(doc["answers"]["2"], ["日本"])
        self.assertEqual(doc["words"], {"日本": ["にほん", ["Japan"]]})

    def test_lists_take_keep_words_by_parts_and_length(self):
        # 明 has 2 parts, 日本 3 (日 + 木 一), 時間 4 (日 寺 + 門 日).
        rule = {"main": {"lengths": (1, 2, 3, 4), "parts": (4, 6)}}
        doc, report = compile_(review("明", "日本", "時間"), lists=rule)
        self.assertEqual(doc["answers"], {"main": ["時間"]})
        self.assertEqual(doc["words"], {"時間": ["じかん", ["time"]]})
        self.assertEqual(report["lists"]["main"]["by_length"], {2: 1})

    def test_lists_check_the_number_of_kanji(self):
        doc, _ = compile_(review("明", "日本", "時間"), lists={"one": {"lengths": (1,), "parts": (1, 9)}})
        self.assertEqual(doc["answers"], {"one": ["明"]})
        self.assertEqual(doc["words"], {})

    def test_the_real_main_list_wants_4_to_6_parts(self):
        self.assertEqual(cg.LISTS["main"]["parts"], (4, 6))

    def test_lookalikes_leave_the_one_kanji_answers(self):
        doc, report = compile_(review("明", "未", "末"))
        self.assertEqual(doc["answers"]["1"], ["明"])
        self.assertEqual(report["lookalikes"], ["未", "末"])

    def test_words_that_are_not_candidates_are_left_out(self):
        doc, report = compile_(review("明", "東京"))
        self.assertEqual(doc["answers"]["1"], ["明"])
        self.assertEqual(report["not_candidates"], ["東京"])

    def test_the_shuffle_is_fixed(self):
        a, _ = compile_(review("明", "海", "時", "間"))
        b, _ = compile_(review("間", "時", "海", "明"))
        self.assertEqual(a["answers"]["1"], b["answers"]["1"])
        self.assertEqual(sorted(a["answers"]["1"]), ["明", "時", "海", "間"])

    def test_days_already_played_never_move(self):
        first, _ = compile_(review("明", "海", "時"))
        played = first["answers"]["1"]
        # Puzzle 2 is today; tomorrow (3) is locked too. Then 間 is kept and 時 cut.
        today = datetime.date(2026, 11, 2)
        later, report = compile_(review("明", "海", "間", cut=["時"]), previous=first, today=today)
        self.assertEqual(later["answers"]["1"][:3], played)
        self.assertEqual(report["lists"]["1"]["locked"], 3)
        self.assertIn("間", later["answers"]["1"][3:])
        self.assertEqual(report["lists"]["1"]["locked_left_out"], ["時"])

    def test_future_days_are_reshuffled_as_words_are_added(self):
        first, _ = compile_(review("明", "海"))
        later, _ = compile_(review("明", "海", "時", "間"), previous=first)
        self.assertEqual(sorted(later["answers"]["1"]), ["明", "時", "海", "間"])

    def test_a_list_without_a_daily_locks_nothing(self):
        lists = {"1": {**TEST_LISTS["1"], "daily": False}}
        first, _ = compile_(review("明", "海", "時"), lists=lists)
        later, report = compile_(review("明", "海", "間", cut=["時"]), previous=first,
                                 today=datetime.date(2026, 11, 2), lists=lists)
        self.assertEqual(report["lists"]["1"]["locked"], 0)
        self.assertEqual(sorted(later["answers"]["1"]), ["明", "海", "間"], "時 leaves at once")

    def test_main_has_no_daily(self):
        self.assertIs(cg.LISTS["main"]["daily"], False)

    def test_a_new_epoch_unlocks_everything(self):
        first, _ = compile_(review("明", "海", "時"))
        later, report = compile_(review("明", "海", "時"), previous=first,
                                 today=datetime.date(2026, 11, 20), epoch="2026-12-01")
        self.assertEqual(report["lists"]["1"]["locked"], 0)
        self.assertEqual(later["epoch"], "2026-12-01")


# 主 has a loose stroke (丶) as a part; 本 has 一, which is a real part.
LOOSE = {
    "kanji": {**CANDIDATES["kanji"],
              "主": kanji([("丶", "top", None), ("王", "bottom", None)]),
              "人": kanji([("人", "whole", None)])},
    "words": CANDIDATES["words"] + [{"word": "主人", "length": 2, "reading": "しゅじん", "meanings": ["master"]}],
}
NO_DOT = {"2": {"lengths": (2,), "parts": (1, 99), "without": ("丶",)}}


def compile_loose(rev, candidates=LOOSE, lists=NO_DOT, **kw):
    return cg.compile_answers(candidates, rev, kw.get("previous"), kw.get("today", BEFORE), EPOCH, lists)


class Without(unittest.TestCase):
    def test_words_with_those_parts_are_left_out(self):
        doc, report = compile_loose(review("主人", "時間", "本日"))
        self.assertEqual(sorted(doc["answers"]["2"]), ["時間", "本日"])
        self.assertNotIn("主人", doc["words"])
        self.assertEqual(report["lists"]["2"]["without"], ["主人"])
        self.assertEqual(report["lists"]["2"]["without_tiles"], ["丶"])

    def test_a_list_without_the_rule_keeps_them(self):
        doc, report = compile_loose(review("主人", "時間"), lists=TEST_LISTS)
        self.assertIn("主人", doc["answers"]["2"])
        self.assertEqual(report["lists"]["2"]["without"], [])

    def test_a_fixed_breakdown_brings_the_word_back(self):
        fixed = {**LOOSE, "kanji": {**LOOSE["kanji"], "主": kanji([("王", "whole", None)])}}
        doc, _ = compile_loose(review("主人", "時間"), candidates=fixed)
        self.assertIn("主人", doc["answers"]["2"])

    def test_only_words_that_fit_otherwise_are_counted(self):
        # 主人 has 3 parts: a 4-6 part list never wanted it, so it isn't counted as left out.
        rule = {"2": {"lengths": (2,), "parts": (4, 6), "without": ("丶",)}}
        _, report = compile_loose(review("主人", "時間"), lists=rule)
        self.assertEqual(report["lists"]["2"]["without"], [])

    def test_a_day_already_played_keeps_its_answer(self):
        first, _ = compile_loose(review("主人"), lists=TEST_LISTS)
        self.assertEqual(first["answers"]["2"], ["主人"])
        later, report = compile_loose(review("主人", "時間"), previous=first, today=datetime.date(2026, 11, 1))
        self.assertEqual(later["answers"]["2"][0], "主人")
        self.assertEqual(report["lists"]["2"]["locked_left_out"], ["主人"])

    def test_the_real_main_list_leaves_out_loose_strokes_but_not_one(self):
        self.assertEqual(set(cg.LISTS["main"]["without"]), {"丨", "丶", "丿", "乙", "亅"})
        self.assertNotIn("一", cg.LISTS["main"]["without"])


class Kanji(unittest.TestCase):
    def test_rows_follow_the_fields(self):
        doc = cg.compile_kanji(CANDIDATES)
        self.assertEqual(doc["fields"], cg.KANJI_FIELDS)
        row = dict(zip(doc["fields"], doc["kanji"]["海"]))
        self.assertEqual(row["parts"], [["水", "left", "氵"], ["毋", "right"]])
        self.assertEqual(len(doc["kanji"]), len(CANDIDATES["kanji"]))

    def test_radical_labels_are_dropped_from_meanings(self):
        row = dict(zip(cg.KANJI_FIELDS, cg.compile_kanji(CANDIDATES)["kanji"]["明"]))
        self.assertEqual(row["meanings"], ["bright"])


class Meanings(unittest.TestCase):
    def test_answers_get_their_meanings_in_order_once(self):
        out, report = cg.compile_meanings({"a": ["明", "時間"], "b": ["時間"]},
                                          {"ja": {"時間": "ときの長さ", "明": "光が多い", "海": "使わない"}})
        self.assertEqual(list(out["ja"]), ["明", "時間"])
        self.assertEqual(report["ja"], {"missing": [], "shows": [], "kept": 2})

    def test_a_meaning_that_shows_the_answer_is_left_out(self):
        out, report = cg.compile_meanings({"main": ["時間", "日本", "明"]},
                                          {"ja": {"時間": "分や秒で計る、ときの長さ", "日本": "日の出る国"}})
        self.assertEqual(out, {"ja": {"時間": "分や秒で計る、ときの長さ"}})
        self.assertEqual(report["ja"]["shows"], ["日本"])
        self.assertEqual(report["ja"]["missing"], ["明"])

    def test_no_file_means_no_meanings(self):
        out, report = cg.compile_meanings({"main": ["明"]}, {"ja": None})
        self.assertEqual(out, {"ja": {}})
        self.assertEqual(report["ja"]["missing"], ["明"])

    def test_answers_text_with_meanings_is_valid_json(self):
        doc, _ = compile_(review("明", "日本"))
        doc["meanings"], _ = cg.compile_meanings(doc["answers"], {"ja": {"明": "光が多い"}})
        self.assertEqual(json.loads(cg.answers_text(doc)), doc)

    def test_the_real_meanings_never_show_their_answer(self):
        for lang, path in cg.MEANING_FILES.items():
            given = cg.read_json(path) or {}
            shown = [w for w, text in given.items() if cg.shows_answer(w, text)]
            self.assertEqual(shown, [], f"{path.name}: these meanings show a kanji of their answer")


class Hand(unittest.TestCase):
    EN = {"_about": "a note", "明": ["bright (by hand)"], "日本": ["Japan (by hand)"]}
    ONE = {"_about": "a note", "明": {"word": "明るい", "on": ["メイ"], "kun": ["あか.るい"]}, "海": {"on": ["カイ"], "kun": ["うみ"]}}

    def test_hand_meanings_and_readings_replace_the_dictionary_ones(self):
        row = dict(zip(cg.KANJI_FIELDS, cg.compile_kanji(CANDIDATES, self.EN, self.ONE)["kanji"]["明"]))
        self.assertEqual((row["meanings"], row["on"], row["kun"]), (["bright (by hand)"], ["メイ"], ["あか.るい"]))
        other = dict(zip(cg.KANJI_FIELDS, cg.compile_kanji(CANDIDATES, self.EN, self.ONE)["kanji"]["本"]))
        self.assertEqual(other["on"], ["オン"], "a kanji with no hand data keeps the dictionary's")

    def test_words_get_hand_meanings_and_one_kanji_answers_their_word(self):
        doc, _ = compile_(review("明", "海", "時", "日本"))
        report = cg.apply_hand(doc, self.EN, self.ONE)
        self.assertEqual(doc["words"]["日本"][1], ["Japan (by hand)"])
        self.assertEqual(doc["forms"], {"明": "明るい"}, "海 is a word alone, so it has none")
        self.assertEqual(report["unread"], ["時"])
        self.assertEqual(json.loads(cg.answers_text(doc)), doc)

    def test_every_real_one_kanji_answer_has_its_readings_written(self):
        answers = cg.read_json(cg.OUT_DIR / "answers.json") or {"answers": {}}
        one = cg.hand(cg.read_json(cg.HAND_FILES["one"]))
        singles = {w for items in answers["answers"].values() for w in items if len(w) == 1}
        self.assertEqual(sorted(singles - set(one)), [])
        for k, entry in one.items():
            if "word" in entry:
                self.assertTrue(entry["word"].startswith(k), f"{k}: {entry['word']}")


IDIOMS = {"idioms": [
    {"word": "明明白白", "reading": "めいめいはくはく", "meanings": ["clear"], "jmdict": "1", "common": False, "jlpt": 3, "parts": 12},
    {"word": "時々刻々", "reading": "じじこっこく", "meanings": ["hourly"], "jmdict": "2", "common": False, "jlpt": 3,
     "parts": 8, "kanji": "時時刻刻"},
]}
IDIOM_LISTS = {**TEST_LISTS, "idiom": {"source": "idioms", "lengths": (4,), "daily": False}}


def idiom_review(*keep, words=()):
    return {"decisions": {w: "keep" for w in words}, "idioms": {w: "keep" for w in keep}}


class Idioms(unittest.TestCase):
    def compile_(self, rev, idioms=IDIOMS):
        return cg.compile_answers(CANDIDATES, rev, None, BEFORE, EPOCH, IDIOM_LISTS, idioms)

    def test_the_idiom_list_takes_its_own_keep_words(self):
        doc, report = self.compile_(idiom_review("時々刻々", words=("明", "日本")))
        self.assertEqual(doc["answers"]["idiom"], ["時々刻々"])
        self.assertEqual(doc["answers"]["1"], ["明"])
        self.assertEqual(doc["words"]["時々刻々"], ["じじこっこく", ["hourly"]])
        self.assertEqual(report["idioms"]["keep"], 1)

    def test_an_idiom_kept_as_a_word_is_not_an_idiom_answer(self):
        doc, _ = self.compile_({"decisions": {"明明白白": "keep"}, "idioms": {"時々刻々": "cut"}})
        self.assertEqual(doc["answers"]["idiom"], [])

    def test_idiom_decisions_never_change_the_main_list(self):
        before, _ = self.compile_(idiom_review(words=("明", "日本")))
        after, _ = self.compile_(idiom_review("明明白白", "時々刻々", words=("明", "日本")))
        self.assertEqual({k: v for k, v in before["answers"].items() if k != "idiom"},
                         {k: v for k, v in after["answers"].items() if k != "idiom"})

    def test_idioms_take_any_number_of_parts(self):
        # 明明白白's kanji aren't all in the fixture, so it has no part count at all.
        doc, _ = self.compile_(idiom_review("明明白白"))
        self.assertEqual(doc["answers"]["idiom"], ["明明白白"])

    def test_keep_words_that_are_not_idiom_candidates_are_left_out(self):
        doc, report = self.compile_(idiom_review("一石二鳥"))
        self.assertEqual(doc["answers"]["idiom"], [])
        self.assertEqual(report["idioms"]["not_candidates"], ["一石二鳥"])

    def test_no_idioms_file_means_an_empty_list(self):
        doc, _ = self.compile_(idiom_review("時々刻々"), idioms=None)
        self.assertEqual(doc["answers"]["idiom"], [])

    def test_hand_meanings_go_to_words_and_meanings(self):
        doc, _ = self.compile_(idiom_review("時々刻々", "明明白白"))
        en, ja = cg.idiom_meanings({"keep": {"時々刻々": {"en": ["moment by moment"], "ja": "どんどん移り変わるさま"}}})
        cg.apply_hand(doc, en, {})
        meanings, report = cg.compile_meanings(doc["answers"], {"ja": ja})
        self.assertEqual(doc["words"]["時々刻々"][1], ["moment by moment"])
        self.assertEqual(doc["words"]["明明白白"][1], ["clear"], "no hand meaning: JMdict's")
        self.assertEqual(meanings["ja"], {"時々刻々": "どんどん移り変わるさま"})
        self.assertEqual(report["ja"]["missing"], ["明明白白"])

    def test_the_real_idiom_list_is_four_kanji_with_no_part_rule(self):
        self.assertEqual(cg.LISTS["idiom"]["source"], "idioms")
        self.assertEqual(cg.LISTS["idiom"]["lengths"], (4,))
        self.assertNotIn("parts", cg.LISTS["idiom"])

    def test_a_list_not_shipped_is_counted_but_not_written(self):
        lists = {**TEST_LISTS, "idiom": {**IDIOM_LISTS["idiom"], "ship": False}}
        doc, report = cg.compile_answers(CANDIDATES, idiom_review("明明白白"), None, BEFORE, EPOCH, lists, IDIOMS)
        self.assertNotIn("idiom", doc["answers"])
        self.assertNotIn("明明白白", doc["words"])
        self.assertEqual(report["lists"]["idiom"]["answers"], 1)
        self.assertFalse(report["lists"]["idiom"]["shipped"])

    def test_a_list_with_a_file_moves_out_of_answers_json(self):
        lists = {**TEST_LISTS, "idiom": {**IDIOM_LISTS["idiom"], "file": "idioms.json"}}
        doc, _ = cg.compile_answers(CANDIDATES, idiom_review("時々刻々", "明明白白", words=("明", "日本")), None, BEFORE, EPOCH, lists, IDIOMS)
        en, ja = cg.idiom_meanings({"keep": {"時々刻々": {"en": ["moment by moment"], "ja": "どんどん移り変わるさま"}}})
        cg.apply_hand(doc, en, {})
        doc["meanings"], _ = cg.compile_meanings(doc["answers"], {"ja": {**ja, "日本": "東の島国"}})
        main_before = {k: v for k, v in doc["answers"].items() if k != "idiom"}
        apart = cg.split_files(doc, lists)
        self.assertEqual(list(apart), ["idioms.json"])
        mine = apart["idioms.json"]
        self.assertEqual(sorted(mine["answers"]), ["明明白白", "時々刻々"])
        self.assertEqual(mine["words"]["時々刻々"], ["じじこっこく", ["moment by moment"]])
        self.assertEqual(mine["meanings"], {"ja": {"時々刻々": "どんどん移り変わるさま"}})
        # answers.json keeps the other lists, words and meanings, and names the file.
        self.assertEqual(doc["answers"], main_before)
        self.assertNotIn("時々刻々", doc["words"])
        self.assertIn("日本", doc["words"])
        self.assertEqual(doc["meanings"], {"ja": {"日本": "東の島国"}})
        self.assertEqual(doc["files"], {"idiom": {"file": "idioms.json", "count": 2}})
        # Both files are valid JSON, as written.
        self.assertEqual(json.loads(cg.answers_text(doc)), doc)
        self.assertEqual(json.loads(cg.list_text(mine)), mine)

    def test_the_real_idiom_list_ships_in_its_own_file(self):
        self.assertTrue(cg.LISTS["idiom"].get("ship", True))
        self.assertEqual(cg.LISTS["idiom"]["file"], "idioms.json")

    def test_the_real_hand_file_agrees_with_the_candidates(self):
        hand_file = cg.read_json(cg.IDIOMS_HAND_FILE)
        idioms = cg.read_json(cg.IDIOMS_FILE)
        if hand_file is None or idioms is None:
            self.skipTest("no data/idioms.json or data/idioms-hand.json")
        words = set(cg.idiom_words(idioms))
        keep, cut = hand_file["keep"], hand_file["cut"]
        self.assertEqual(sorted(set(keep) - words), [], "kept idioms that aren't candidates")
        self.assertEqual(sorted(set(cut) - words), [], "cut idioms that aren't candidates")
        self.assertEqual(sorted(set(keep) & set(cut)), [], "both kept and cut")
        for word, entry in keep.items():
            self.assertTrue(entry["en"] and entry["ja"], f"{word}: a meaning is missing")
            self.assertFalse(cg.shows_answer(word.replace("々", ""), entry["ja"]),
                             f"{word}: its Japanese meaning shows a kanji of the idiom")
        for word, why in cut.items():
            self.assertIn(why.split(":")[0], hand_file["_why"], f"{word}: unknown reason {why!r}")


class Files(unittest.TestCase):
    def test_answers_text_is_valid_json(self):
        doc, _ = compile_(review("明", "海", "日本", "本日"))
        self.assertEqual(json.loads(cg.answers_text(doc)), doc)
        empty, _ = compile_(None)
        self.assertEqual(json.loads(cg.answers_text(empty)), empty)

    def test_main_writes_both_files_and_never_touches_the_review(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            (tmp / "candidates.json").write_text(json.dumps(CANDIDATES, ensure_ascii=False), encoding="utf-8")
            rev = tmp / "review.json"
            rev.write_text(json.dumps(review("明", "時間"), ensure_ascii=False), encoding="utf-8")
            before = rev.read_bytes()
            out = tmp / "game"
            meanings = tmp / "meanings-ja.json"
            meanings.write_text(json.dumps({"時間": "分や秒で計る、ときの長さ"}, ensure_ascii=False), encoding="utf-8")
            files, cg.MEANING_FILES = cg.MEANING_FILES, {"ja": meanings}
            self.addCleanup(setattr, cg, "MEANING_FILES", files)
            code = cg.main(["--candidates", str(tmp / "candidates.json"), "--review", str(rev),
                            "--out", str(out), "--today", "2026-10-01"])
            self.assertEqual(code, 0)
            self.assertEqual(rev.read_bytes(), before)
            written = json.loads((out / "answers.json").read_text(encoding="utf-8"))
            self.assertEqual(written["answers"], {"main": ["時間"]})
            self.assertEqual(written["meanings"], {"ja": {"時間": "分や秒で計る、ときの長さ"}})
            self.assertIn("明", json.loads((out / "kanji.json").read_text(encoding="utf-8"))["kanji"])


if __name__ == "__main__":
    unittest.main()
