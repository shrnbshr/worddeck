import gzip
import json
from pathlib import Path
import sys

ROOT = "https://upload.wikimedia.org/wikipedia/commons/"
DIST = Path(__file__).resolve().parents[1] / "dist"
UK = {"UK", "British", "Received-Pronunciation", "England", "Southern-England"}
US = {"US", "General-American", "Northern-US", "Southern-US"}
WORDS = {
    word.lower()
    for path in (DIST / "data").glob("*.json")
    if path.name not in {"catalog.json", "pronunciations.json"}
    for word, *_ in json.loads(path.read_text())
}


def variant(sound):
    tags = set(sound.get("tags", []))
    name = sound["audio"].lower()
    if UK & tags or name.startswith(("en-uk-", "en-gb-", "en-uk ")):
        return "uk"
    if US & tags or name.startswith(("en-us-", "en-us ")):
        return "us"
    return "other"


def priority(sound):
    title = sound["audio"].lower()
    explicit_name = title.startswith(("en-uk-", "en-gb-", "en-us-"))
    return (int(explicit_name), int(not sound.get("note")), int(not title.startswith("ll-")))


by_word = {}
with gzip.open(sys.argv[1], "rb") as data:
    for line in data:
        if b'"mp3_url"' not in line:
            continue
        entry = json.loads(line)
        word = entry["word"].lower()
        if word not in WORDS or entry.get("lang_code") != "en":
            continue
        for sound in entry.get("sounds", []):
            mp3 = sound.get("mp3_url", "")
            ogg = sound.get("ogg_url", "")
            if not (sound.get("audio") and mp3.startswith(ROOT)):
                continue
            accent = variant(sound)
            candidates = by_word.setdefault(word, {})
            score = priority(sound)
            if accent not in candidates or score > candidates[accent][0]:
                original = ogg.removeprefix(ROOT) if ogg.startswith(ROOT) and not ogg.startswith(ROOT + "transcoded/") else ""
                candidates[accent] = (score, [accent, mp3.removeprefix(ROOT), sound["audio"], original])

index = {}
for word, candidates in sorted(by_word.items()):
    accents = ("uk", "us") if "uk" in candidates or "us" in candidates else ("other",)
    index[word] = [candidates[accent][1] for accent in accents if accent in candidates]

out = DIST / "data" / "pronunciations.json"
out.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n")
catalog = json.loads((DIST / "data" / "catalog.json").read_text())
for deck in catalog:
    terms = json.loads((DIST / "data" / (deck["id"] + ".json")).read_text())
    covered = sum(word.lower() in index for word, *_ in terms)
    print(deck["id"], f"{covered}/{len(terms)}")
print("Unique entries:", len(index), "bytes:", out.stat().st_size)
