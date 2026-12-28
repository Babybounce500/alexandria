# -*- coding: utf-8 -*-
"""Alexandria Ausbau 5 (High-Tech, Zukunftstechnologie, Zusatzthemen, meistgesuchte Themen): prueft tools/taxonomy_ext5.json gegen Katalog, taxonomy_ext*.json und works/.
  python tools/alex_expand5.py                    # Trockenlauf (Standard): nur pruefen und zaehlen
  python tools/alex_expand5.py --apply [--priority 1] [--domain "Islands"] [--package A|B|C] [--limit N]
Neue Eintraege tragen ext=5. Mehrfaches --apply ist unschaedlich. Es werden KEINE Artikel erzeugt. Es gibt bewusst kein --park-weak.
Pakete in taxonomy_ext5.json (Feld "package" je Thema): A = neue Domaenen (meta.domains), B = Zusatzthemen in vorhandenen Tech-Domaenen, C = meistgesuchte Themen (Feld views_2026) in vorhandenen Domaenen.
Nachbardomaenen und Quellenlage der neuen Domaenen stehen in taxonomy_ext5.json unter meta.domains, Wikipedia-Titel und Wikidata-Id je Thema unter topics."""
import argparse, collections, json, shutil, sys, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A, alex_expand as X
EXT5 = A.R / "tools/taxonomy_ext5.json"; C = collections.Counter
def entry(e): return X.entry(e) | {"ext": 5}
def check(tax, cat):
    topics = tax["topics"]; meta = {d["domain"]: d for d in tax["meta"]["domains"]}
    base = [{k: v for k, v in w.items() if k != "ext"} for w in cat if w.get("ext") != 5]; ids = {w["id"] for w in base}
    for f in (X.EXT, A.R / "tools/taxonomy_ext2.json", A.R / "tools/taxonomy_ext3.json", A.R / "tools/taxonomy_ext4.json"):
        for e in json.loads(f.read_text(encoding="utf-8"))["topics"]:
            if e["id"] not in ids: base.append(dict(id=e["id"], title=e["title"])); ids.add(e["id"])
    new = {e["id"] for e in topics}
    for f in A.WORKS.glob("*/*.json"):
        r = json.loads(f.read_text(encoding="utf-8"))
        if r["id"] not in ids and r["id"] not in new: base.append(dict(id=r["id"], title=r["title"])); ids.add(r["id"])
    err, near, _ = X.validate(topics, base)
    old = {w["domain"] for w in base if w.get("domain") and not (w.get("import") and not w["import"].get("extra"))}; per = C(e["domain"] for e in topics if e["domain"] in meta)
    err += [f"Domaene gibt es schon: {d}" for d in meta if d in old]
    err += [f"{d}: {n} Themen (erlaubt 25 bis 45)" for d, n in per.items() if not 25 <= n <= 45]
    err += [f"{d}: keine Themen" for d in meta if d not in per]
    err += [f"{e['title']}: Domaene {e['domain']} unbekannt" for e in topics if e["domain"] not in meta and e["domain"] not in old]
    for d, m in meta.items():
        if not 3 <= len(m["neighbours"]) <= 5: err.append(f"{d}: {len(m['neighbours'])} Nachbarn (erlaubt 3 bis 5)")
        err += [f"{d}: unbekannter Nachbar {n}" for n in m["neighbours"] if n not in old | set(meta) or n == d]
    for e in topics:
        if e["priority"] == 3: err.append(f"{e['title']}: Prioritaet 3")
        if e["tier"] == "sensitive" and e["priority"] == 1: err.append(f"{e['title']}: sensibel mit Prioritaet 1")
        if meta.get(e["domain"], {}).get("tier") == "sensitive" and e["tier"] != "sensitive": err.append(f"{e['title']}: normal in sensibler Domaene")
        if e.get("package") not in ("A", "B", "C"): err.append(f"{e['title']}: Paket fehlt")
        if (e.get("package") == "A") != (e["domain"] in meta): err.append(f"{e['title']}: Paket und Domaene passen nicht")
    return err, near
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--apply", action="store_true"); ap.add_argument("--priority", type=int); ap.add_argument("--domain"); ap.add_argument("--package", choices=["A", "B", "C"]); ap.add_argument("--limit", type=int)
    a = ap.parse_args()
    tax = json.loads(EXT5.read_text(encoding="utf-8")); topics = tax["topics"]; cat = A.load_catalog()
    err, near = check(tax, cat)
    print(f"{len(topics)} Themen ({dict(C(e['package'] for e in topics))}), {len(tax['meta']['domains'])} neue Domaenen, {len(err)} Fehler, {len(near)} nahe Titel (Hinweis, kein Fehler)")
    print("Typen", dict(C(e["type"] for e in topics))); print("Tier", dict(C(e["tier"] for e in topics)), "Prioritaet", dict(C(e["priority"] for e in topics)))
    for x in err[:40]: print("FEHLER", x)
    if err: sys.exit("Abbruch: Liste zuerst bereinigen, nichts geschrieben")
    pick = [e for e in topics if (not a.priority or e["priority"] == a.priority) and (not a.domain or e["domain"] == a.domain) and (not a.package or e["package"] == a.package)]
    def fresh(c): ids = {w["id"] for w in c}; return [entry(e) for e in pick if e["id"] not in ids][: a.limit]
    new = fresh(cat); od = {w["domain"] for w in cat}
    print(f"Bestand {len(cat)}, neu einzutragen {len(new)}, danach {len(cat) + len(new)}; Domaenen {len(od)}, danach {len(od | {w['domain'] for w in new})}")
    if not a.apply: print("Trockenlauf: nichts geschrieben (--apply zum Eintragen)"); return
    if not new: print("nichts zu tun"); return
    with A.lock("expand5"):
        cat = A.load_catalog(); new = fresh(cat); bak = A.R / ("catalog.json.vor-ausbau5." + time.strftime("%Y%m%d-%H%M%S"))
        shutil.copy2(A.CAT, bak); A.save_catalog(cat + new)
    print("eingetragen, Sicherung:", bak.name)
if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); main()
