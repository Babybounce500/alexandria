#!/usr/bin/env python3
"""Generate slides with the model configured in ALEX_URL / ALEX_MODEL / ALEX_KEY_FILE (one lane), for articles that still have no slides.
Walks the Haiku batch lists from the END (batch-d-29 backwards) so it does not collide with the Haiku agents that work from the front.
Only validated results (mode ai) are written to web/slides; failures are left for the Haiku agents.
  py tools/alex_slides_lane.py [--workers 2] [--limit N]    (stop with work/STOP)"""
import argparse, concurrent.futures as cf, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_slides as S
A = S.A
ap = argparse.ArgumentParser(); ap.add_argument("--workers", type=int, default=2); ap.add_argument("--limit", type=int, default=10**9); a = ap.parse_args()
H = S.WORK / "slides-haiku"
ids = []
for f in sorted(H.glob("batch-d-[0-9][0-9].txt"), reverse=True):
    ids += [x.strip() for x in f.read_text(encoding="utf-8").splitlines() if x.strip()][::-1]
def todo(i): return not (S.WEB / "slides" / f"{i}.json").exists() and not (H / "out" / f"{i}.json").exists()
def work(i):
    if A.stopped() or not todo(i): return i, "skip"
    title, md = S.load_article(i); sj, info = S.generate(i, title, md)
    if info["mode"] != "ai": return i, "fail: " + "; ".join(info.get("problems", [])[:2])
    S.write_out(sj, S.WEB / "slides"); S.record(i, info, S.WEB / "slides"); return i, "ok"
n = ok = 0
with cf.ThreadPoolExecutor(a.workers) as ex:
    for i, st in ex.map(work, [i for i in ids if todo(i)][: a.limit]):
        n += 1; ok += st == "ok"; print(time.strftime("%H:%M:%S"), n, ok, i, st, flush=True)
