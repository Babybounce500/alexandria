#!/usr/bin/env python3
"""Test a model for slide generation without touching web/slides: py tools/alex_slides_modeltest.py --ids-file FILE --n 8
Set ALEX_URL, ALEX_MODEL and ALEX_API_KEY / ALEX_KEY_FILE for the model under test. Output: work/slides-modeltest/<model>/ + summary."""
import argparse, json, os, pathlib, re, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_slides as S
ap = argparse.ArgumentParser(); ap.add_argument("--ids-file", required=True); ap.add_argument("--n", type=int, default=8); a = ap.parse_args()
ids = [x.strip() for x in pathlib.Path(a.ids_file).read_text(encoding="utf-8").splitlines() if x.strip()][-a.n:]
out = S.WORK / "slides-modeltest" / re.sub(r"[^a-z0-9.]+", "_", S.A.MODEL.lower()); rows = []
for i in ids:
    title, md = S.load_article(i); sj, info = S.generate(i, title, md)
    S.write_out(sj, out)
    rows.append(dict(id=i, mode=info["mode"], tries=info["tries"], sec=info.get("seconds"), problems=info.get("problems", [])[:3]))
    print(json.dumps(rows[-1], ensure_ascii=False), flush=True)
ok = sum(r["mode"] == "ai" for r in rows)
print(f"{S.A.MODEL}: {ok}/{len(rows)} bestanden (mode ai), Ø Versuche {sum(r['tries'] for r in rows)/len(rows):.1f}, Ø {sum(r['sec'] or 0 for r in rows)/len(rows):.0f} s")
