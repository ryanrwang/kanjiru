"""Tests for build_idioms.py's extraction, on a small made-up JMdict and
kanji list (never the real sources, never the network).

Run from the project folder:   python -I -X utf8 -m unittest discover -s tools
"""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_idioms as bi  # noqa: E402


def kanji(grade, jlpt, parts=2):
    return {"grade": grade, "jlpt": jlpt, "parts": [{"el": "一", "pos": "none"}] * parts}


# 一 二 三 四 石 鳥 正 堂 are jōyō (grades 1 to 8); 瞭 is grade 9 here, so not.
CANDIDATES = {"kanji": {
    "一": kanji(1, 5, 1), "二": kanji(1, 5, 1), "三": kanji(1, 5, 1), "四": kanji(1, 5, 2),
    "石": kanji(1, 4, 2), "鳥": kanji(2, 4, 3), "正": kanji(1, 4, 2), "堂": kanji(5, None, 3),
    "目": kanji(1, 5, 1), "瞭": kanji(9, 1, 3), "然": kanji(4, 3, 3), "了": kanji(8, 1, 1),
}}


def form(text, common=False, tags=()):
    return {"text": text, "common": common, "tags": list(tags)}


def sense(*glosses, yoji=True, applies=("*",)):
    return {"misc": ["yoji"] if yoji else [], "appliesToKanji": list(applies),
            "gloss": [{"lang": "eng", "text": g} for g in glosses]}


def entry(id_, forms, senses, kana="よみ"):
    return {"id": id_, "kanji": forms, "kana": [{"text": kana, "appliesToKanji": ["*"]}], "sense": senses}


def extract(*entries):
    return bi.extract_idioms({"words": list(entries)}, CANDIDATES)


class Extract(unittest.TestCase):
    def test_a_yoji_entry_of_four_joyo_kanji_is_an_idiom(self):
        idioms, counts = extract(entry("1", [form("一石二鳥", common=True)], [sense("two birds, one stone")],
                                       kana="いっせきにちょう"))
        self.assertEqual(idioms, [{"word": "一石二鳥", "reading": "いっせきにちょう",
                                   "meanings": ["two birds, one stone"], "jmdict": "1", "common": True,
                                   "jlpt": 4, "parts": 7}])
        self.assertEqual(counts["yoji"], 1)

    def test_entries_without_the_yoji_tag_are_left_out(self):
        idioms, counts = extract(entry("1", [form("一石二鳥")], [sense("a compound", yoji=False)]))
        self.assertEqual((idioms, counts["yoji"]), ([], 0))

    def test_a_kanji_outside_joyo_rules_the_spelling_out(self):
        idioms, counts = extract(entry("1", [form("一目瞭然")], [sense("obvious")]))
        self.assertEqual((idioms, counts["no_joyo_spelling"]), ([], 1))

    def test_a_rare_or_irregular_spelling_never_stands_in(self):
        # 一目了然 is jōyō but tagged rK (rarely used), so the entry has no spelling.
        idioms, _ = extract(entry("1", [form("一目瞭然"), form("一目了然", tags=["rK"])], [sense("obvious")]))
        self.assertEqual(idioms, [])
        for tag in ("sK", "iK", "io", "oK"):
            idioms, _ = extract(entry("1", [form("一石二鳥", tags=[tag])], [sense("x")]))
            self.assertEqual(idioms, [], tag)

    def test_a_later_untagged_spelling_is_taken(self):
        idioms, _ = extract(entry("1", [form("一目瞭然"), form("一石二鳥")], [sense("x")]))
        self.assertEqual([i["word"] for i in idioms], ["一石二鳥"])

    def test_only_four_characters(self):
        idioms, _ = extract(entry("1", [form("一石鳥")], [sense("x")]), entry("2", [form("一二三四石")], [sense("y")]))
        self.assertEqual(idioms, [])

    def test_the_iteration_mark_repeats_the_kanji_before_it(self):
        idioms, _ = extract(entry("1", [form("正々堂々")], [sense("fair and square")]))
        self.assertEqual(idioms[0]["word"], "正々堂々")
        self.assertEqual(idioms[0]["kanji"], "正正堂堂")
        self.assertEqual(idioms[0]["parts"], 10)
        self.assertIsNone(idioms[0]["jlpt"], "堂 is on no JLPT list")
        self.assertEqual(bi.expand("々一"), "々一", "a leading 々 has nothing to repeat")

    def test_no_kanji_field_without_the_mark(self):
        idioms, _ = extract(entry("1", [form("一石二鳥")], [sense("x")]))
        self.assertNotIn("kanji", idioms[0])

    def test_ateji_are_listed_and_marked(self):
        idioms, _ = extract(entry("1", [form("一二三四", tags=["ateji"])], [sense("x")]))
        self.assertTrue(idioms[0]["ateji"])

    def test_glosses_of_yoji_senses_come_first_and_are_capped(self):
        idioms, _ = extract(entry("1", [form("一石二鳥")], [
            sense("plain sense", yoji=False), sense("idiom", "idiom again", "third", "fourth")]))
        self.assertEqual(idioms[0]["meanings"], ["idiom", "idiom again", "third"])

    def test_glosses_for_another_spelling_are_skipped(self):
        idioms, _ = extract(entry("1", [form("一石二鳥")], [sense("other", applies=["一石三鳥"]), sense("mine")]))
        self.assertEqual(idioms[0]["meanings"], ["mine"])

    def test_common_if_any_spelling_is(self):
        idioms, _ = extract(entry("1", [form("一石二鳥"), form("一石二鳥鳥", common=True)], [sense("x")]))
        self.assertTrue(idioms[0]["common"])

    def test_a_spelling_seen_before_is_counted_once(self):
        idioms, counts = extract(entry("1", [form("一石二鳥")], [sense("x")]),
                                 entry("2", [form("一石二鳥")], [sense("y")]))
        self.assertEqual([i["jmdict"] for i in idioms], ["1"])
        self.assertEqual(counts["duplicates"], 1)


class Output(unittest.TestCase):
    def test_the_file_is_valid_json_one_idiom_per_line(self):
        idioms, _ = extract(entry("1", [form("一石二鳥")], [sense("x")]), entry("2", [form("正々堂々")], [sense("y")]))
        text = bi.write_idioms(idioms, {"version": "3.6.2", "dictDate": "2026-11-02"})
        doc = json.loads(text)
        self.assertEqual(doc["idioms"], idioms)
        self.assertIn("jmdict-eng-3.6.2", doc["meta"]["source"]["url"])
        self.assertEqual(text.count("\n"), 2 + len(idioms) + 1)

    def test_the_full_file_is_the_common_files_release(self):
        self.assertIn(bi.bd.JMDICT_RELEASE, bi.JMDICT_FULL_FILE)
        self.assertNotIn("common", bi.JMDICT_FULL_FILE)

    def test_the_real_idioms_are_all_joyo_and_four_long(self):
        path = bi.IDIOMS_FILE
        candidates = bi.CANDIDATES_FILE
        if not path.is_file() or not candidates.is_file():
            self.skipTest("no data/idioms.json")
        joyo = bi.joyo_set(json.loads(candidates.read_text(encoding="utf-8")))
        for idiom in json.loads(path.read_text(encoding="utf-8"))["idioms"]:
            self.assertEqual(len(idiom["word"]), 4, idiom["word"])
            self.assertTrue(all(ch in joyo for ch in idiom.get("kanji", idiom["word"])), idiom["word"])


if __name__ == "__main__":
    unittest.main()
