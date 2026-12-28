# -*- coding: utf-8 -*-
"""Alexandria Domaenenerweiterung 3 (High-Tech/Zukunftstechnologie): prueft tools/taxonomy_ext4.json gegen Katalog, taxonomy_ext.json, taxonomy_ext2.json und works/.
  python tools/alex_expand4.py                    # Trockenlauf (Standard): nur pruefen und zaehlen
  python tools/alex_expand4.py --apply [--priority 1] [--domain "Islands"] [--limit N]
Neue Eintraege tragen ext=4. Mehrfaches --apply ist unschaedlich. Es werden KEINE Artikel erzeugt.
  python tools/alex_expand4.py --park-weak [--apply-park]  # die fuenf schwachen Domaenen: planned-Eintraege nach catalog.parked.json verschieben (ohne --apply-park nur Trockenlauf)
Nachbardomaenen und Quellenlage stehen in taxonomy_ext4.json unter meta.domains, Wikipedia-Titel und Wikidata-Id je Thema unter topics."""
import argparse, collections, json, shutil, sys, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A, alex_expand as X
EXT4 = A.R / "tools/taxonomy_ext4.json"; C = collections.Counter
WEAK = ["Perfume and Scent", "Regional Handicrafts", "Furniture and Interiors", "Notation and Number Systems", "Regional Mythologies"]
PARKED = A.R / "catalog.parked.json"
def entry(e): return X.entry(e) | {"ext": 4}
def check(tax, cat):
    topics = tax["topics"]; meta = {d["domain"]: d for d in tax["meta"]["domains"]}
    base = [{k: v for k, v in w.items() if k != "ext"} for w in cat if w.get("ext") != 4 and w["domain"] not in WEAK]; ids = {w["id"] for w in base}
    for f in (X.EXT, A.R / "tools/taxonomy_ext2.json", A.R / "tools/taxonomy_ext3.json"):
        for e in json.loads(f.read_text(encoding="utf-8"))["topics"]:
            if e["id"] not in ids: base.append(dict(id=e["id"], title=e["title"])); ids.add(e["id"])
    new = {e["id"] for e in topics}
    for f in A.WORKS.glob("*/*.json"):
        r = json.loads(f.read_text(encoding="utf-8"))
        if r["id"] not in ids and r["id"] not in new: base.append(dict(id=r["id"], title=r["title"])); ids.add(r["id"])
    err, near, _ = X.validate(topics, base)
    # Import-Themen (alex_import_daniel.py) legen keine neuen "alten" Domaenen fest
    old = {w["domain"] for w in base if w.get("domain") and not (w.get("import") and not w["import"].get("extra"))}; per = C(e["domain"] for e in topics)
    err += [f"Domaene gibt es schon: {d}" for d in per if d in old]
    err += [f"{d}: {n} Themen (erlaubt 25 bis 45)" for d, n in per.items() if not 25 <= n <= 45]
    if set(per) != set(meta): err.append(f"meta.domains passt nicht zu den Themen: {set(per) ^ set(meta)}")
    for d, m in meta.items():
        if not 3 <= len(m["neighbours"]) <= 5: err.append(f"{d}: {len(m['neighbours'])} Nachbarn (erlaubt 3 bis 5)")
        err += [f"{d}: unbekannter Nachbar {n}" for n in m["neighbours"] if n not in old | set(per) or n == d]
    for e in topics:
        if e["priority"] == 3: err.append(f"{e['title']}: Prioritaet 3")
        if e["tier"] == "sensitive" and e["priority"] == 1: err.append(f"{e['title']}: sensibel mit Prioritaet 1")
        if meta.get(e["domain"], {}).get("tier") == "sensitive" and e["tier"] != "sensitive": err.append(f"{e['title']}: normal in sensibler Domaene")
    return err, near
def park(apply):
    """Verschiebt planned-Eintraege der fuenf schwachen Domaenen nach catalog.parked.json; andere Status bleiben im Katalog."""
    cat = A.load_catalog(); mv = [w for w in cat if w.get("domain") in WEAK and w.get("status") == "planned"]; keep_n = [w for w in cat if w.get("domain") in WEAK and w.get("status") != "planned"]
    print("Schwache Domaenen:", {d: sum(1 for w in mv if w["domain"] == d) for d in WEAK}); print(f"zu parken (planned): {len(mv)}, bleiben im Katalog (anderer Status): {len(keep_n)}")
    if not apply: print("Trockenlauf: nichts geschrieben (--apply-park zum Verschieben)"); return
    if not mv: print("nichts zu tun"); return
    with A.lock("expand4-park"):
        cat = A.load_catalog(); mv = [w for w in cat if w.get("domain") in WEAK and w.get("status") == "planned"]; ids = {w["id"] for w in mv}
        bak = A.R / ("catalog.json.vor-ext4." + time.strftime("%Y%m%d-%H%M%S")); shutil.copy2(A.CAT, bak)
        old = json.loads(PARKED.read_text(encoding="utf-8")) if PARKED.exists() else []; have = {w["id"] for w in old}
        PARKED.write_text(json.dumps(old + [w for w in mv if w["id"] not in have], ensure_ascii=False, indent=1), encoding="utf-8")
        A.save_catalog([w for w in cat if w["id"] not in ids])
    print(f"geparkt: {len(mv)}, Sicherung: {bak.name}, Datei: {PARKED.name}")
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--apply", action="store_true"); ap.add_argument("--park-weak", action="store_true"); ap.add_argument("--apply-park", action="store_true"); ap.add_argument("--priority", type=int); ap.add_argument("--domain"); ap.add_argument("--limit", type=int)
    a = ap.parse_args()
    if a.park_weak: return park(a.apply or a.apply_park)
    tax = json.loads(EXT4.read_text(encoding="utf-8")); topics = tax["topics"]; cat = A.load_catalog()
    err, near = check(tax, cat)
    print(f"{len(topics)} Themen in {len(tax['meta']['domains'])} Domaenen, {len(err)} Fehler, {len(near)} nahe Titel (Hinweis, kein Fehler)")
    print("Typen", dict(C(e["type"] for e in topics))); print("Tier", dict(C(e["tier"] for e in topics)), "Prioritaet", dict(C(e["priority"] for e in topics)))
    for x in err[:40]: print("FEHLER", x)
    if err: sys.exit("Abbruch: Liste zuerst bereinigen, nichts geschrieben")
    pick = [e for e in topics if (not a.priority or e["priority"] == a.priority) and (not a.domain or e["domain"] == a.domain)]
    def fresh(c): ids = {w["id"] for w in c}; return [entry(e) for e in pick if e["id"] not in ids][: a.limit]
    new = fresh(cat); od = {w["domain"] for w in cat}
    print(f"Bestand {len(cat)}, neu einzutragen {len(new)}, danach {len(cat) + len(new)}; Domaenen {len(od)}, danach {len(od | {w['domain'] for w in new})}")
    if not a.apply: print("Trockenlauf: nichts geschrieben (--apply zum Eintragen)"); return
    if not new: print("nichts zu tun"); return
    with A.lock("expand4"):
        cat = A.load_catalog(); new = fresh(cat); bak = A.R / ("catalog.json.vor-ausbau4." + time.strftime("%Y%m%d-%H%M%S"))
        shutil.copy2(A.CAT, bak); A.save_catalog(cat + new)
    print("eingetragen, Sicherung:", bak.name)
if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); main()
