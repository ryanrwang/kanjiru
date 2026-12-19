"""Build data/idioms.json: the 四字熟語 candidates for the idiom mode.

Reads the full JMdict (jmdict-simplified, English; the common-words file
build_data.py uses has only 50 idioms) and keeps every entry JMdict tags
`yoji` (四字熟語) that has a four-kanji spelling whose kanji are all jōyō
(the jōyō kanji come from data/candidates.json, grades 1 to 8). 々 counts
as the kanji before it (正々堂々), and the entry says so in `kanji`.

The idioms are a list of their own: the main answers, build_data.py and
data/candidates.json are untouched. A native reader's pass suggests Keep or
Cut for each, with hand-written meanings (data/idioms-hand.json); the user
decides on review/idioms.html, and compile_game.py makes the `idiom` list
in data/game/answers.json from the Keep words only.

Run it from the project folder, after build_data.py:

    python -I -X utf8 tools/build_idioms.py

Standard library only. The JMdict file is downloaded into tools/sources/
once (about 12 MB) and reused after that.
"""

from __future__ import annotations

import datetime
import json
import sys
import time
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_data as bd  # noqa: E402

# --------------------------------------------------------------------------
# Settings
# --------------------------------------------------------------------------

# The full English JMdict, the same jmdict-simplified release as the common
# file build_data.py reads (JMDICT_RELEASE), so both agree on every entry.
JMDICT_FULL_FILE = f"jmdict-eng-{bd.JMDICT_RELEASE}.json.zip"
JMDICT_FULL_URL = (
    "https://github.com/scriptin/jmdict-simplified/releases/download/"
    + urllib.parse.quote(bd.JMDICT_RELEASE)
    + "/"
    + urllib.parse.quote(JMDICT_FULL_FILE)
)

IDIOM_LENGTH = 4       # characters in the spelling, 々 included
YOJI_TAG = "yoji"      # JMdict's sense tag for 四字熟語
MAX_GLOSSES = 3        # English glosses kept per idiom

# Spelling tags that rule a spelling out: search-only (sK), rarely used
# (rK), irregular (iK), irregular okurigana (io) and outdated (oK). Another
# spelling of the same entry may still qualify (意気軒昂, not 意気軒昻).
SKIPPED_TAGS = {"sK", "rK", "iK", "io", "oK"}

# Ateji (我武者羅: sounds borrowed, not meanings) are listed, marked
# `ateji`, so the native pass can see them; they are no idioms to read.
ATEJI_TAG = "ateji"

JOYO_GRADES = range(1, 9)   # KANJIDIC grades 1-6 (kyōiku) and 8 (the rest of jōyō)

PROJECT_DIR = bd.PROJECT_DIR
CANDIDATES_FILE = PROJECT_DIR / "data" / "candidates.json"
IDIOMS_FILE = PROJECT_DIR / "data" / "idioms.json"


def log(message: str) -> None:
    print(message, flush=True)


# --------------------------------------------------------------------------
# Extraction
# --------------------------------------------------------------------------

def expand(spelling: str) -> str:
    """The spelling with 々 written out as the kanji before it (正々堂々 → 正正堂堂)."""
    out = []
    for ch in spelling:
        out.append(out[-1] if ch == bd.ITERATION_MARK and out else ch)
    return "".join(out)


def joyo_set(candidates: dict) -> set[str]:
    return {k for k, v in candidates["kanji"].items() if v.get("grade") in JOYO_GRADES}


def is_yoji(entry: dict) -> bool:
    return any(YOJI_TAG in sense.get("misc", []) for sense in entry["sense"])


def spelling_of(entry: dict, joyo: set[str]) -> dict | None:
    """The entry's first kanji spelling that is four characters, all jōyō
    (or 々 after one), and not tagged rare, irregular or search-only."""
    for form in entry["kanji"]:
        text = form["text"]
        if len(text) != IDIOM_LENGTH or SKIPPED_TAGS & set(form.get("tags", [])):
            continue
        if text[0] == bd.ITERATION_MARK:
            continue
        if all(ch in joyo for ch in expand(text)):
            return form
    return None


def glosses_for(entry: dict, spelling: str) -> list[str]:
    """English glosses for this spelling, the senses tagged yoji first."""
    senses = [s for s in entry["sense"] if bd.applies(s["appliesToKanji"], spelling)]
    senses.sort(key=lambda s: YOJI_TAG not in s.get("misc", []))
    out = []
    for sense in senses:
        for gloss in sense["gloss"]:
            if gloss["lang"] == "eng" and gloss["text"] not in out:
                out.append(gloss["text"])
    return out[:MAX_GLOSSES]


def extract_idioms(jmdict: dict, candidates: dict) -> tuple[list[dict], dict]:
    """Return (idioms in JMdict order, counts for the summary)."""
    joyo = joyo_set(candidates)
    kanji = candidates["kanji"]
    idioms, seen = [], set()
    counts = {"yoji": 0, "no_joyo_spelling": 0, "duplicates": 0}
    for entry in jmdict["words"]:
        if not is_yoji(entry):
            continue
        counts["yoji"] += 1
        form = spelling_of(entry, joyo)
        if form is None:
            counts["no_joyo_spelling"] += 1
            continue
        spelling = form["text"]
        if spelling in seen:
            counts["duplicates"] += 1
            continue
        seen.add(spelling)
        written = expand(spelling)
        reading = next(
            (k["text"] for k in entry["kana"] if bd.applies(k["appliesToKanji"], spelling)), None
        )
        levels = [kanji[ch].get("jlpt") for ch in written]
        idiom = {
            "word": spelling,
            "reading": reading,
            "meanings": glosses_for(entry, spelling),
            "jmdict": entry["id"],
            "common": any(k["common"] for k in entry["kanji"]),
            # The hardest JLPT level among its kanji (5 easiest, 1 hardest),
            # or null when a kanji is on no list.
            "jlpt": None if None in levels else min(levels),
            "parts": sum(len(kanji[ch]["parts"]) for ch in written),
        }
        if written != spelling:
            idiom["kanji"] = written
        if ATEJI_TAG in form.get("tags", []):
            idiom["ateji"] = True
        idioms.append(idiom)
    return idioms, counts


# --------------------------------------------------------------------------
# Main
# --------------------------------------------------------------------------

def write_idioms(idioms: list[dict], jmdict: dict) -> str:
    """data/idioms.json, one idiom per line so changes diff cleanly."""
    meta = {
        "generated": datetime.date.today().isoformat(),
        "about": "四字熟語 candidates for the idiom mode: JMdict entries tagged yoji with a "
                 "four-kanji spelling, every kanji jōyō (々 repeats the kanji before it; kanji "
                 "then spells it out). jlpt is the hardest level among its kanji, parts the "
                 "tiles in all. Written by tools/build_idioms.py; the native pass and the "
                 "meanings are in data/idioms-hand.json, the user's Keep or Cut in "
                 "data/review.json `idioms`.",
        "source": {
            "url": JMDICT_FULL_URL,
            "version": f"jmdict-simplified {jmdict.get('version')}, JMdict {jmdict.get('dictDate')}",
            "licence": "CC BY-SA 4.0 (EDRDG)",
        },
    }
    dumps = lambda value: json.dumps(value, ensure_ascii=False, separators=(",", ":"))  # noqa: E731
    body = ",\n".join(dumps(i) for i in idioms)
    return '{"meta":' + dumps(meta) + ',\n"idioms":[\n' + body + "\n]}\n"


def main() -> int:
    started = time.perf_counter()
    if not CANDIDATES_FILE.exists():
        log(f"No {CANDIDATES_FILE.relative_to(PROJECT_DIR)}: run tools/build_data.py first.")
        return 1
    log("Sources:")
    path = bd.download(JMDICT_FULL_URL, JMDICT_FULL_FILE)
    log("Reading JMdict (full)...")
    jmdict = bd.read_jmdict(path)
    candidates = json.loads(CANDIDATES_FILE.read_text(encoding="utf-8"))
    idioms, counts = extract_idioms(jmdict, candidates)
    text = write_idioms(idioms, jmdict)
    with open(IDIOMS_FILE, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)

    log("")
    log(f"JMdict entries tagged yoji: {counts['yoji']}")
    log(f"  no four-kanji jōyō spelling: {counts['no_joyo_spelling']}")
    log(f"  same spelling as an earlier entry: {counts['duplicates']}")
    log(f"Idioms: {len(idioms)} ({sum(1 for i in idioms if i['common'])} common, "
        f"{sum(1 for i in idioms if 'kanji' in i)} with {bd.ITERATION_MARK}, "
        f"{sum(1 for i in idioms if i.get('ateji'))} ateji)")
    by_level = {}
    for i in idioms:
        by_level[i["jlpt"]] = by_level.get(i["jlpt"], 0) + 1
    log("  hardest kanji: " + ", ".join(
        f"{'N' + str(lv) if lv else 'no JLPT list'} {n}"
        for lv, n in sorted(by_level.items(), key=lambda kv: -(kv[0] or 0))))
    log(f"Wrote {IDIOMS_FILE.relative_to(PROJECT_DIR)} ({IDIOMS_FILE.stat().st_size:,} bytes) "
        f"in {time.perf_counter() - started:.1f} s")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
