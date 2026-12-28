#!/usr/bin/env python3
"""Mechanical slides (no model call) as a first version; Haiku can polish them later.
Writes web/slides/<id>.json only for articles WITHOUT slides, only if the deck passes alex_slides.validate (incl. narration),
and records mode "auto" in work/slides_progress.json (the Haiku pipeline treats "auto" as still to do).
  py tools/alex_slides_auto.py --batches 16-29      # ids from work/slides-haiku/batch-d-16..29.txt
  py tools/alex_slides_auto.py --all-missing        # every drafted article without slides (skips ids in Haiku batches d-00..d-15 that are running)"""
import argparse, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_slides as S
ap = argparse.ArgumentParser(); ap.add_argument("--batches"); ap.add_argument("--all-missing", action="store_true"); ap.add_argument("--skip-batches", default="0-15"); ap.add_argument("--allow-noquiz", action="store_true", help="accept decks without a quiz slide (the mechanical quiz needs a suitable sentence)"); a = ap.parse_args()
H = S.WORK / "slides-haiku"
def ids_of(rng):
    lo, hi = map(int, rng.split("-")); out = []
    for n in range(lo, hi + 1):
        f = H / f"batch-d-{n:02d}.txt"
        if f.exists(): out += [x.strip() for x in f.read_text(encoding="utf-8").splitlines() if x.strip()]
    return out
if a.batches: ids = ids_of(a.batches)
else:
    skip = set(ids_of(a.skip_batches)); ids = [i for i in (p.stem for p in (S.R / "works").glob("*/*.json")) if i not in skip]
ok = bad = have = 0; why = {}
for i in ids:
    if (S.WEB / "slides" / f"{i}.json").exists(): have += 1; continue
    try:
        title, md = S.load_article(i); sj = S.ensure_narration(S.auto_slides(title, md), title, md); p = S.validate(sj, md, title, require_narration=True)
    except Exception as e: p = ["EXC " + str(e)[:50]]
    if a.allow_noquiz: p = [x for x in p if "quiz' fehlt" not in x]
    if p: bad += 1; why[p[0][:50]] = why.get(p[0][:50], 0) + 1; continue
    sj = {"v": 1, "id": i, "title": title, "hook": sj.get("hook", ""), "slides": sj["slides"], "generator": {"mode": "auto", "model": None, "created": time.strftime("%F %T"), "tries": 0, "noquiz": not any(x.get("type") == "quiz" for x in sj["slides"])}}
    S.write_out(sj, S.WEB / "slides"); S.record(i, {"mode": "auto", "tries": 0, "problems": [], "seconds": 0}, S.WEB / "slides"); ok += 1
print(f"auto geschrieben {ok}, nicht gueltig {bad}, schon vorhanden {have}"); print(sorted(why.items(), key=lambda x: -x[1])[:6])
