# -*- coding: utf-8 -*-
"""A/B-Test: Nemotron-Entwurf ohne Quelle (works/, Prompt v2) gegen quellengestuetzten Entwurf (Wikipedia-Text als Grundlage). 10 Titel,
Pruefung: je Version 8 Behauptungen per Gemini-Websuche (alex_factcheck.check). Ergebnis: abtest/ab-result.json + abtest/ab-report.md."""
import json, sys, pathlib, collections, time, random
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A, alex_factcheck as F
sys.argv = ["x", "run"]; F.ARGS = type("X", (), {"claims": 8, "workers": 1, "domain": None, "limit": 10**9})()
R = A.R; OUT = R / "abtest"; OUT.mkdir(exist_ok=True)
cat = A.load_catalog(); seen = collections.Counter(); picks = []
random.seed(7); random.shuffle(cat)
for w in cat:
    if w["status"] != "drafted" or w["tier"] != "normal" or w.get("source") or seen[w["domain"]] >= 2: continue
    f = A.WORKS / A.slug(w["domain"]) / (w["id"] + ".json")
    if not f.exists(): continue
    try: hits = F_hits = None; import alex_wikiseed as W; hits = W.api(action="opensearch", search=w["title"], limit=3, namespace=0)[1]
    except Exception: continue
    if any(h.lower() == w["title"].lower() for h in hits):
        picks.append((w, f)); seen[w["domain"]] += 1
    if len(picks) >= 10: break
res = []
for w, f in picks:
    base = json.loads(f.read_text(encoding="utf-8"))
    src, rev = A.wp_extract(w["title"])
    g = A.ask(w["title"], "", src)
    if not g: print("kein Ergebnis", w["title"], flush=True); continue
    row = {"title": w["title"], "domain": w["domain"], "revid": rev, "base_words": len(base["markdown"].split()), "wp_words": len(g.split()), "wp_overlap": round(A.overlap(g, src), 3), "base_overlap": round(A.overlap(base["markdown"], src), 3)}
    for tag, txt in (("base", base["markdown"]), ("wp", g)):
        cl = F.extract_claims(w["title"], txt, 8); chk = [F.check(c, w["title"]) for c in cl]
        row[tag] = dict(collections.Counter(c["signal"] for c in chk)); row[tag + "_claims"] = chk
    (OUT / (w["id"] + ".wp.md")).write_text(g, encoding="utf-8")
    res.append(row); print(w["title"], "base", row["base"], "wp", row["wp"], flush=True)
    (OUT / "ab-result.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
def tot(k):
    c = collections.Counter()
    for r in res: c.update(r[k])
    return dict(c)
rep = f"# A/B Wikipedia-Grundlage ({len(res)} Artikel)\n\nOhne Quelle: {tot('base')}\nMit Wikipedia-Text: {tot('wp')}\n\n| Titel | ohne Quelle | mit Wikipedia | Woerter o/m | Ueberlappung m |\n|---|---|---|---|---|\n"
for r in res: rep += f"| {r['title']} | {r['base']} | {r['wp']} | {r['base_words']}/{r['wp_words']} | {r['wp_overlap']} |\n"
(OUT / "ab-report.md").write_text(rep, encoding="utf-8"); print(rep)
