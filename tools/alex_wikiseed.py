# -*- coding: utf-8 -*-
"""Alexandria: Themen aus der Wikipedia holen und als quellengestuetzte Werke in catalog.json eintragen.
  py -3 tools/alex_wikiseed.py add --domain "Crafts and Trades" --category "Blacksmithing" [--limit 40] [--dry]
  py -3 tools/alex_wikiseed.py add --domain "Antiquity" --titles "Aqueduct,Roman roads"
  py -3 tools/alex_wikiseed.py ground [--domain D] [--dry]   # vorhandene geplante Werke an den passenden Wikipedia-Artikel koppeln
Danach schreibt `alex_run.py run` die Artikel: Nemotron bekommt den Wikipedia-Text (Revision wird gespeichert) und schreibt einen EIGENEN Text nur aus diesen Fakten;
das Gate prueft 8-Gramm-Ueberlappung mit der Quelle (>12 % = zu nah). Lizenz: Wikipedia CC BY-SA 4.0 -> abgeleitete Artikel tragen Quellenangabe (source.wikipedia + revid) und muessen unter CC BY-SA stehen (docs/LICENSES.md).
NICHT waehrend `alex_run.py run` laeuft ausfuehren (beide schreiben catalog.json)."""
import argparse, json, sys, urllib.parse, urllib.request
sys.path.insert(0, __import__("pathlib").Path(__file__).resolve().parent.as_posix())
import alex_run as A
UA = {"User-Agent": "AlexandriaBot/1.0 (open encyclopedia project; github.com/Babybounce500/alexandria)"}
def api(**p):
    p["format"] = "json"; return json.load(urllib.request.urlopen(urllib.request.Request("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode(p), headers=UA), timeout=60))
def category_titles(cat, limit):
    out = []; cont = None
    while len(out) < limit:
        d = api(action="query", list="categorymembers", cmtitle="Category:" + cat, cmtype="page", cmlimit=min(50, limit - len(out)), **({"cmcontinue": cont} if cont else {}))
        out += [m["title"] for m in d["query"]["categorymembers"]]; cont = d.get("continue", {}).get("cmcontinue")
        if not cont: break
    return out[:limit]
def ground(a):
    """Haengt an bereits geplante Werke (ohne Quelle) den passenden Wikipedia-Artikel an (Titelsuche, Treffer muss den Werktitel enthalten oder gleich sein)."""
    cat = A.load_catalog(); n = 0
    for w in cat:
        if w["status"] != "planned" or w.get("source") or (a.domain and w["domain"] != a.domain): continue
        try: hits = api(action="opensearch", search=w["title"], limit=3, namespace=0)[1]
        except Exception: continue
        ok = [h for h in hits if h.lower() == w["title"].lower() or w["title"].lower() in h.lower()]
        if ok: w["source"] = {"wikipedia": ok[0], "license": "CC BY-SA 4.0"}; n += 1
    print(n, "Werke mit Wikipedia-Quelle verknuepft", "(Trockenlauf)" if a.dry else "")
    if not a.dry: A.save_catalog(cat)
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("cmd", choices=["add", "ground"]); ap.add_argument("--domain"); ap.add_argument("--category"); ap.add_argument("--titles")
    ap.add_argument("--limit", type=int, default=40); ap.add_argument("--dry", action="store_true"); a = ap.parse_args()
    if a.cmd == "ground":
        ground(a); return
    if not a.domain: sys.exit("--domain fehlt")
    titles = [t.strip() for t in a.titles.split(",")] if a.titles else category_titles(a.category, a.limit)
    cat = A.load_catalog(); have = {w["id"] for w in cat}; have_t = {w["title"].lower() for w in cat}; new = []
    for t in titles:
        i = "wp-" + A.slug(a.domain + "-" + t)
        if i in have or t.lower() in have_t or t.startswith(("List of", "Outline of")): continue
        new.append(dict(id=i, title=t, path=[a.domain, "Wikipedia seed", t], domain=a.domain, status="planned", tier="sensitive" if a.domain in A.SENSITIVE else "normal",
                        source={"wikipedia": t, "license": "CC BY-SA 4.0"}))
    print(len(titles), "Titel,", len(new), "neu:", ", ".join(w["title"] for w in new[:12]))
    if not a.dry and new: cat += new; A.save_catalog(cat); print("in catalog.json eingetragen")
if __name__ == "__main__":
    main()
