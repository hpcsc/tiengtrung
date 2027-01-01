"""Build the browser-extension dictionary (dict.json) from data/words.json."""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
data = json.load(open(os.path.join(ROOT, "data", "words.json"), encoding="utf-8"))

words = {}
chars = {}
max_len = 0
for item in data:
    hanzi = item["hanzi"]
    if hanzi in words:
        # keep the first/lower-level entry for duplicates like 还 (hái vs huán)
        continue
    words[hanzi] = {
        "p": item["pinyin"],
        "vi": item["meaning_vi"],
        "hv": item["han_viet"],
        "level": item["level"],
    }
    max_len = max(max_len, len(hanzi))
    for c in item["chars"]:
        if c["hanzi"] not in chars:
            chars[c["hanzi"]] = {
                "p": c.get("pinyin") or "",
                "vi": c.get("gloss") or c.get("han_viet") or "",
                "hv": c.get("han_viet") or "",
            }

out = {"max": max_len, "words": words, "chars": chars}
target = os.path.join(ROOT, "extension", "dict.json")
os.makedirs(os.path.dirname(target), exist_ok=True)
with open(target, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))

size = os.path.getsize(target)
print(f"wrote {target}")
print(f"  words={len(words)} chars={len(chars)} max_len={max_len} size={size/1024:.1f} KB")
