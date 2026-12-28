#!/usr/bin/env python3
"""Compare article quality per generation lane (works/*/*.json). Records written before the lane field existed are shown as 'legacy'.
Usage: py tools/alex_lanestats.py [--since "2026-12-27 23:00:00"] [--domain-new]"""
import argparse, json, pathlib, re, statistics as st
R = pathlib.Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser(); ap.add_argument("--since", default=""); a = ap.parse_args()
rows = {}
for f in (R / "works").glob("*/*.json"):
    r = json.loads(f.read_text(encoding="utf-8"))
    if a.since and r.get("created", "") < a.since: continue
    k = "legacy" if "lane" not in r else f"lane {r['lane']} ({r.get('endpoint')}, {r.get('model')})"
    md = r.get("markdown", ""); w = len(md.split())
    rows.setdefault(k, []).append(dict(w=w, num=len(re.findall(r"\b\d[\d,.]*\b", md)), sec=len(re.findall(r"^## ", md, re.M)),
                                       ver=md.count("[VERIFY]"), bad=bool(r.get("gate_problems"))))
print(f"{'lane':<75}{'n':>5}{'words':>8}{'nums/100w':>10}{'sections':>9}{'VERIFY':>7}{'gate-fail':>10}")
for k, v in sorted(rows.items()):
    print(f"{k:<75}{len(v):>5}{st.mean(x['w'] for x in v):>8.0f}{100*sum(x['num'] for x in v)/max(1,sum(x['w'] for x in v)):>10.1f}"
          f"{st.mean(x['sec'] for x in v):>9.1f}{st.mean(x['ver'] for x in v):>7.2f}{100*sum(x['bad'] for x in v)/len(v):>9.0f}%")
