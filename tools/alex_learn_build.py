# -*- coding: utf-8 -*-
"""Baut web/data/learn.json (+ learn.js fuer file://) aus work/learn/curriculum.json und work/learn/lessons/*.json.
Nur geprueft-ok Lektionen (alex_learn_check) kommen hinein. Keine Netzaufrufe."""
import json, pathlib, sys, time
R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_learn_check as C
TITLES = {"mathematics-grades-5-9": ("Mathematics, Grades 5 to 9", "From fractions to trigonometry: the maths you need for school, in a fixed order with worked examples and practice."),
          "computing-and-ai-foundations": ("Computing and AI foundations", "From how a computer works to programming and how modern AI works. No prior knowledge needed.")}
def main():
    cur = json.loads((R / "work/learn/curriculum.json").read_text(encoding="utf-8")); courses = {}; skipped = []
    for c in cur:
        f = R / "work/learn/lessons" / f"{c['id']}.json"
        if not f.exists(): continue
        p = C.check(c["id"])
        if p: skipped.append((c["id"], p[0])); continue
        d = json.loads(f.read_text(encoding="utf-8"))
        co = courses.setdefault(c["course"], dict(id=c["course"], title=TITLES[c["course"]][0], blurb=TITLES[c["course"]][1], subject=c["subject"], lessons=[]))
        co["lessons"].append(dict(id=c["id"], order=c["order"], level=c["level"], title=c["title"], prereq=c["prerequisites"], objectives=d["objectives"], md=d["markdown"],
                                  exercises=[{k: e[k] for k in ("q", "answer", "steps") } | ({"num": True} if e.get("calc") else {}) for e in d["exercises"]],
                                  cards=d["cards"], quiz=d["quiz"], glossary=d["glossary"]))
    out = dict(built=time.strftime("%Y-%m-%d"), courses=list(courses.values()))
    s = json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    (R / "web/data/learn.json").write_text(s, encoding="utf-8")
    (R / "web/data/learn.js").write_text("window.ALEX=window.ALEX||{};window.ALEX.learn=" + s + ";", encoding="utf-8")
    print(sum(len(c["lessons"]) for c in courses.values()), "Lektionen,", len(courses), "Kurse,", len(s) // 1024, "KB;", "uebersprungen:", skipped)
if __name__ == "__main__": main()
