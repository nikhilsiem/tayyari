import json, re, sys, collections, random
sys.path.insert(0, sys.argv[3])
from qbank_mat_bio import Q

syl = json.load(open(sys.argv[1], encoding="utf-8"))
units = {}
for ex in syl["exams"]:
    for s in ex["subjects"]:
        for u in s["units"]:
            units[(s["id"], u["id"])] = set(u["topics"])

ids = set()
step_nl = re.compile(r"\\n(?=\d+\. )")
for q in Q:
    assert q["id"] not in ids, q["id"]; ids.add(q["id"])
    q["solution"] = step_nl.sub("\n", q["solution"])
    assert "\\n" not in re.sub(r"\\n(u|abla|eq|ot|i\b|e\b)", "", q["solution"]), q["id"]
    key = (q["subject"], q["unitId"])
    assert key in units, (q["id"], key)
    assert q["topic"] in units[key], (q["id"], q["topic"])
    assert q["difficulty"] in (1, 2, 3)
    if q["type"] == "mcq":
        rng = random.Random(q["id"])
        correct = next(o["text"] for o in q["options"] if o["key"] == q["answer"])
        texts = [o["text"] for o in q["options"]]
        rng.shuffle(texts)
        q["options"] = [{"key": "ABCD"[i], "text": t} for i, t in enumerate(texts)]
        q["answer"] = "ABCD"[texts.index(correct)]
        assert len(q["options"]) == 4 and q["answer"] in "ABCD"
        assert len({o["text"] for o in q["options"]}) == 4, q["id"]
    for e in q["exam"]:
        assert e in ("jee", "neet")

json.dump({"version": "2026-11-03", "license": "Original content written for this project.", "count": len(Q), "questions": Q},
          open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=2)
c = collections.Counter((q["subject"], q["type"]) for q in Q)
print(len(Q), dict(c))
print("answer letters:", collections.Counter(q["answer"] for q in Q if q["type"] == "mcq"))
