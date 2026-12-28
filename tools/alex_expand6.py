# -*- coding: utf-8 -*-
"""Alexandria Ausbau 6 (Informatik, IT, Cybersecurity): prueft tools/taxonomy_ext6.json gegen Katalog, taxonomy_ext*.json und works/.
  python tools/alex_expand6.py                    # Trockenlauf (Standard): nur pruefen und zaehlen; liest die Katalog-Sicherung catalog.json.vor-lane3, NICHT den laufenden Katalog
  python tools/alex_expand6.py --live             # Trockenlauf gegen den laufenden catalog.json (nur lesend)
  python tools/alex_expand6.py --catalog PFAD     # Trockenlauf gegen eine andere Katalogdatei
  python tools/alex_expand6.py --apply [--priority 1] [--domain "Databases and Data Engineering"] [--package A|B] [--limit N]
Neue Eintraege tragen ext=6. --apply liest und schreibt immer den laufenden Katalog (unter Sperre, mit Sicherung catalog.json.vor-ausbau6.<zeit>). Mehrfaches --apply ist unschaedlich. Es werden KEINE Artikel erzeugt. Es gibt bewusst kein --park-weak.
Pakete in taxonomy_ext6.json (Feld "package" je Thema): A = neue Domaenen (meta.domains), B = Zusatzthemen in vorhandenen CS/IT/KI-Domaenen.
Cybersecurity: nur Konzepte, Geschichte, Abwehr, Standards, Fallstudien. Angriffsnahe Themen (konkrete Malware, Vorfaelle, Angriffsbegriffe) tragen tier sensitive und nie Prioritaet 1."""
import argparse, collections, json, shutil, sys, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A, alex_expand as X
EXT6 = A.R / "tools/taxonomy_ext6.json"; SNAP = A.R / "catalog.json.vor-lane3"; C = collections.Counter
def entry(e): return X.entry(e) | {"ext": 6}
def load(path): return json.loads(path.read_text(encoding="utf-8"))
def check(tax, cat):
    topics = tax["topics"]; meta = {d["domain"]: d for d in tax["meta_domains"]}
    base = [{k: v for k, v in w.items() if k != "ext"} for w in cat if w.get("ext") != 6]; ids = {w["id"] for w in base}
    known = set()
    for f in (X.EXT, A.R / "tools/taxonomy_ext2.json", A.R / "tools/taxonomy_ext3.json", A.R / "tools/taxonomy_ext4.json", A.R / "tools/taxonomy_ext5.json"):
        t = load(f)
        for e in t["topics"]:
            if e["id"] not in ids: base.append(dict(id=e["id"], title=e["title"])); ids.add(e["id"])
        known |= {d["domain"] for d in t.get("meta", {}).get("domains", [])}      # Domaenen aus ext4/ext5 gelten als bekannt (auch wenn noch nicht eingetragen)
    new = {e["id"] for e in topics}
    for f in A.WORKS.glob("*/*.json"):
        r = load(f)
        if r["id"] not in ids and r["id"] not in new: base.append(dict(id=r["id"], title=r["title"])); ids.add(r["id"])
    err, near, _ = X.validate(topics, base)
    old = {w["domain"] for w in base if w.get("domain") and not (w.get("import") and not w["import"].get("extra"))}; per = C(e["domain"] for e in topics if e["domain"] in meta)
    err += [f"Domaene gibt es schon: {d}" for d in meta if d in old | known]
    err += [f"{d}: {n} Themen (erlaubt 30 bis 45)" for d, n in per.items() if not 30 <= n <= 45]
    err += [f"{d}: keine Themen" for d in meta if d not in per]
    err += [f"{d}: {n} Themen mit Prioritaet 1 (verlangt genau 8)" for d, n in C(e["domain"] for e in topics if e["domain"] in meta and e["priority"] == 1).items() if n != 8]
    err += [f"{d}: keine Prioritaet 1" for d in meta if d in per and not any(e["domain"] == d and e["priority"] == 1 for e in topics)]
    err += [f"{e['title']}: Domaene {e['domain']} unbekannt" for e in topics if e["domain"] not in meta and e["domain"] not in old]
    for d, m in meta.items():
        if not 3 <= len(m["neighbours"]) <= 5: err.append(f"{d}: {len(m['neighbours'])} Nachbarn (erlaubt 3 bis 5)")
        err += [f"{d}: unbekannter Nachbar {n}" for n in m["neighbours"] if n not in old | known | set(meta) or n == d]
    for e in topics:
        if e["priority"] == 3: err.append(f"{e['title']}: Prioritaet 3")
        if e["tier"] == "sensitive" and e["priority"] == 1: err.append(f"{e['title']}: sensibel mit Prioritaet 1")
        if meta.get(e["domain"], {}).get("tier") == "sensitive" and e["tier"] != "sensitive": err.append(f"{e['title']}: normal in sensibler Domaene")
        if e.get("package") not in ("A", "B"): err.append(f"{e['title']}: Paket fehlt")
        if (e.get("package") == "A") != (e["domain"] in meta): err.append(f"{e['title']}: Paket und Domaene passen nicht")
        if not e.get("wikipedia"): err.append(f"{e['title']}: Wikipedia-Titel fehlt")
    return err, near
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--apply", action="store_true"); ap.add_argument("--live", action="store_true"); ap.add_argument("--catalog"); ap.add_argument("--priority", type=int); ap.add_argument("--domain"); ap.add_argument("--package", choices=["A", "B"]); ap.add_argument("--limit", type=int)
    a = ap.parse_args()
    tax = load(EXT6); tax["meta_domains"] = tax["domains"]; topics = tax["topics"]
    src = A.CAT if (a.apply or a.live) else pathlib.Path(a.catalog) if a.catalog else (SNAP if SNAP.exists() else A.CAT)
    cat = load(src); print("Katalogquelle:", src.name)
    err, near = check(tax, cat)
    print(f"{len(topics)} Themen ({dict(C(e['package'] for e in topics))}), {len(tax['domains'])} neue Domaenen, {len(err)} Fehler, {len(near)} nahe Titel (Hinweis, kein Fehler)")
    print("Typen", dict(C(e["type"] for e in topics))); print("Tier", dict(C(e["tier"] for e in topics)), "Prioritaet", dict(C(e["priority"] for e in topics)))
    for x in err[:40]: print("FEHLER", x)
    if err: sys.exit("Abbruch: Liste zuerst bereinigen, nichts geschrieben")
    pick = [e for e in topics if (not a.priority or e["priority"] == a.priority) and (not a.domain or e["domain"] == a.domain) and (not a.package or e["package"] == a.package)]
    def fresh(c): ids = {w["id"] for w in c}; return [entry(e) for e in pick if e["id"] not in ids][: a.limit]
    new = fresh(cat); od = {w["domain"] for w in cat}
    print(f"Bestand {len(cat)}, neu einzutragen {len(new)}, danach {len(cat) + len(new)}; Domaenen {len(od)}, danach {len(od | {w['domain'] for w in new})}")
    if not a.apply: print("Trockenlauf: nichts geschrieben (--apply zum Eintragen)"); return
    if not new: print("nichts zu tun"); return
    with A.lock("expand6"):
        cat = A.load_catalog(); new = fresh(cat); bak = A.R / ("catalog.json.vor-ausbau6." + time.strftime("%Y%m%d-%H%M%S"))
        shutil.copy2(A.CAT, bak); A.save_catalog(cat + new)
    print("eingetragen, Sicherung:", bak.name)
if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); main()
