import json, sys

path = "data/words.json"
data = json.load(open(path, encoding="utf-8"))

errors = []
seen = set()
required = ["id","hanzi","pinyin","meaning_vi","han_viet","level","topic","high_value","false_friend","chars","example","note"]
levels = {"HSK1","HSK2","HSK3","HSK4","HSK5","HSK6"}

for i, item in enumerate(data):
    where = f"{i} ({item.get('id','?')} {item.get('hanzi','?')})"
    for k in required:
        if k not in item:
            errors.append(f"{where}: missing field {k}")
    if item.get("id") in seen:
        errors.append(f"{where}: duplicate id {item.get('id')}")
    seen.add(item.get("id"))
    if item.get("level") not in levels:
        errors.append(f"{where}: bad level {item.get('level')}")
    chars = item.get("chars", [])
    hanzi = item.get("hanzi", "")
    if len(chars) != len(hanzi):
        errors.append(f"{where}: chars length {len(chars)} != hanzi length {len(hanzi)}")
    for c in chars:
        for k in ["hanzi","pinyin","han_viet"]:
            if not c.get(k):
                errors.append(f"{where}: char missing {k}: {c}")
        if c.get("han_viet") == c.get("hanzi"):
            errors.append(f"{where}: char missing han_viet mapping: {c}")
    ex = item.get("example", {})
    if ex and any(ex.get(k) for k in ["hanzi", "pinyin", "vi"]):
        for k in ["hanzi", "pinyin", "vi"]:
            if not ex.get(k):
                errors.append(f"{where}: example missing {k}")
    if item.get("false_friend") and item.get("high_value"):
        errors.append(f"{where}: false_friend should not be high_value")
    if item.get("false_friend") and not item.get("note"):
        errors.append(f"{where}: false_friend needs a note")
    if not isinstance(item.get("high_value"), bool):
        errors.append(f"{where}: high_value must be bool")
    if not isinstance(item.get("false_friend"), bool):
        errors.append(f"{where}: false_friend must be bool")

print(f"words: {len(data)}")
print(f"high_value: {sum(1 for x in data if x['high_value'])}")
print(f"false_friend: {sum(1 for x in data if x['false_friend'])}")
print(f"errors: {len(errors)}")
for e in errors:
    print(" -", e)
sys.exit(1 if errors else 0)
