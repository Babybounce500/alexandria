# -*- coding: utf-8 -*-
"""Alexandria Domaenenerweiterung: prueft tools/taxonomy_ext2.json gegen Katalog UND tools/taxonomy_ext.json (Regeln aus alex_expand.py).
  python tools/alex_expand2.py                    # Trockenlauf (Standard): nur pruefen und zaehlen
  python tools/alex_expand2.py --copy PFAD        # Zusammenfuehrung in eine Kopie des Katalogs schreiben und die Kopie nachpruefen
  python tools/alex_expand2.py --apply [--priority 1] [--domain "Dance"] [--limit N]   # echter Katalog, erst nach Daniels Freigabe
Neue Eintraege tragen ext=2 (erste Ausbauliste: ext=1). alex_expand.py bleibt unveraendert. Es werden KEINE Artikel erzeugt."""
import argparse, collections, json, shutil, sys, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A, alex_expand as X
EXT2 = A.R / "tools/taxonomy_ext2.json"
def entry(e): return X.entry(e) | {"ext": 2}
def check(topics, cat):
    """validate() ueberspringt alle ext-Eintraege. Hier zaehlt alles ausser ext=2 als Bestand, dazu die ganze erste Ausbauliste."""
    base = [{k: v for k, v in w.items() if k != "ext"} for w in cat if w.get("ext") != 2]; ids = {w["id"] for w in base}
    base += [dict(id=e["id"], title=e["title"]) for e in json.loads(X.EXT.read_text(encoding="utf-8"))["topics"] if e["id"] not in ids]
    err, near, _ = X.validate(topics, base); C = collections.Counter
    # Import-Themen (alex_import_daniel.py) legen keine neuen "alten" Domaenen fest
    old = {w["domain"] for w in base if w.get("domain") and not (w.get("import") and not w["import"].get("extra"))}; per = C(e["domain"] for e in topics)
    err += [f"Domaene gibt es schon: {d}" for d in per if d in old]
    err += [f"{d}: {n} Themen (erlaubt 6 bis 12)" for d, n in per.items() if not 6 <= n <= 12]
    for d in per:
        s = {e["subtopic"] for e in topics if e["domain"] == d and e.get("subtopic")}
        if not 3 <= len(s) <= 5: err.append(f"{d}: {len(s)} Unterthemen (erlaubt 3 bis 5)")
    p1 = sum(e["priority"] == 1 for e in topics)
    if p1 > 40: err.append(f"{p1} Themen mit Prioritaet 1 (hoechstens 40)")
    return err, near
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--apply", action="store_true"); ap.add_argument("--copy"); ap.add_argument("--priority", type=int); ap.add_argument("--domain"); ap.add_argument("--limit", type=int)
    a = ap.parse_args(); topics = json.loads(EXT2.read_text(encoding="utf-8"))["topics"]; cat = A.load_catalog(); C = collections.Counter
    if a.apply and a.copy: sys.exit("--apply und --copy schliessen sich aus")
    if a.copy and pathlib.Path(a.copy).resolve() == A.CAT.resolve(): sys.exit("--copy darf nicht auf den echten Katalog zeigen")
    err, near = check(topics, cat)
    print(f"{len(topics)} Themen, {len(err)} Fehler, {len(near)} nahe Titel (Hinweis, kein Fehler): {near}")
    print("Typen", dict(C(e["type"] for e in topics))); print("Tier", dict(C(e["tier"] for e in topics)), "Prioritaet", dict(C(e["priority"] for e in topics)))
    for x in err[:40]: print("FEHLER", x)
    if err: sys.exit("Abbruch: Liste zuerst bereinigen, nichts geschrieben")
    pick = [e for e in topics if (not a.priority or e["priority"] == a.priority) and (not a.domain or e["domain"] == a.domain)]
    def fresh(c): ids = {w["id"] for w in c}; return [entry(e) for e in pick if e["id"] not in ids][: a.limit]
    new = fresh(cat); od = {w["domain"] for w in cat}
    print(f"Bestand {len(cat)}, neu einzutragen {len(new)}, danach {len(cat) + len(new)}")
    print(f"Domaenen {len(od)}, danach {len(od | {w['domain'] for w in new})}")
    if a.copy:
        p = pathlib.Path(a.copy); p.write_text(json.dumps(cat + new, ensure_ascii=False, indent=1), encoding="utf-8")
        c = json.loads(p.read_text(encoding="utf-8")); dup = [i for i, n in C(w["id"] for w in c).items() if n > 1]
        same = c[:len(cat)] == cat; again = len(fresh(c))
        print(f"Kopie: {len(c)} Eintraege, {len(dup)} doppelte Ids, Bestand unveraendert: {same}, zweiter Lauf traegt ein: {again if not a.limit else 'nicht geprueft (--limit)'}")
        if dup or not same or (again and not a.limit): sys.exit("FEHLER in der Kopie")
        print("geschrieben:", p, "(echter Katalog unberuehrt)"); return
    if not a.apply: print("Trockenlauf: nichts geschrieben (--copy PFAD fuer eine Kopie, --apply zum Eintragen)"); return
    if not new: print("nichts zu tun"); return
    with A.lock("expand2"):
        cat = A.load_catalog(); new = fresh(cat); bak = A.R / ("catalog.json.vor-ausbau2." + time.strftime("%Y%m%d-%H%M%S"))
        shutil.copy2(A.CAT, bak); A.save_catalog(cat + new)
    print("eingetragen, Sicherung:", bak.name)
if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); main()
