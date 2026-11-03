import json, sys, collections
sys.path.insert(0, sys.argv[3])
from concepts_src import C
syl = json.load(open(sys.argv[1], encoding="utf-8"))
units = {(s["id"], u["id"]) for e in syl["exams"] for s in e["subjects"] for u in s["units"]}
bad = []
for c in C:
    assert (c["subject"], c["unitId"]) in units, c["id"]
    c["wordCount"] = len(c["body"].split())
    if not 150 <= c["wordCount"] <= 250: bad.append((c["id"], c["wordCount"]))
assert len({c["id"] for c in C}) == len(C)
json.dump({"version": "2026-11-03", "license": "Original content written for this project.", "count": len(C), "concepts": C},
          open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(len(C), dict(collections.Counter(c["subject"] for c in C)))
print("out of range:", bad)
print("min/max words:", min(c["wordCount"] for c in C), max(c["wordCount"] for c in C))
