# -*- coding: utf-8 -*-
"""Alexandria Themenausbau: prueft tools/taxonomy_ext.json und traegt neue Themen als 'planned' in catalog.json ein.
  py -3 tools/alex_expand.py                     # Trockenlauf (Standard): nur pruefen und zaehlen, nichts schreiben
  py -3 tools/alex_expand.py --apply [--priority 1] [--domain "Seafaring and Navigation"] [--limit N]
Es werden KEINE Artikel erzeugt. Vor dem Schreiben: Sicherung catalog.json.vor-ausbau (die erste Sicherung wird nie ueberschrieben,
weitere bekommen einen Zeitstempel). Mehrfaches --apply ist unschaedlich (vorhandene Ids werden uebersprungen)."""
import argparse, collections, json, re, shutil, sys, time, unicodedata, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A
EXT = A.R / "tools/taxonomy_ext.json"
TYPES = {"concept", "person", "event", "place", "technique-craft", "object-invention", "species-nature", "work-text", "culture-practice", "science-method", "curiosity-legend"}
STOPW = {"the", "a", "an", "of", "and", "in"}
MAP = str.maketrans({"ø": "o", "Ø": "O", "ł": "l", "Ł": "L", "đ": "d", "Đ": "D", "ß": "ss", "æ": "ae", "ð": "d", "þ": "th"})
# Themen, die nie automatisch geschrieben werden (Anleitungen mit Missbrauchsgefahr). Geschichte/Kultur eines Gegenstands ist erlaubt.
BANNED = re.compile(r"\b(how to make|synthesis of|bomb|explosives?|nerve agent|poison recipe|weapon building|ghost gun|suicide|self-harm|methamphetamine|drug synthesis)\b", re.I)
def fold(s): return "".join(c for c in unicodedata.normalize("NFD", s.translate(MAP)) if unicodedata.category(c) != "Mn")
def key(t, paren=False):
    """Normalisierter Titel: ohne Akzente, Klammerzusatz, Artikel, einfache Mehrzahl und Wortreihenfolge."""
    t = fold(t).lower().replace("&", " and ").replace("'s", "")
    if not paren: t = re.sub(r"\([^)]*\)", " ", t)
    w = [x for x in re.sub(r"[^a-z0-9]+", " ", t).split() if x not in STOPW]
    return " ".join(sorted(re.sub(r"s$", "", x) if len(x) > 3 else x for x in w))
def validate(topics, cat):
    err = []; near = []; seen = {}; ids = set()
    have = {}; cid = {w["id"] for w in cat}
    for w in cat:
        if w.get("ext"): continue          # bereits eingetragene Ausbauthemen sind keine Dubletten ihrer selbst
        if w.get("import") and not w["import"].get("extra"):   # Import-Themen (alex_import_daniel.py): nur exakter Titel zaehlt, Klammerzusatz = Begriffsklaerung (z. B. Monopoly (Economics))
            have[key(w["title"], True)] = w["title"]; continue
        have[key(w["title"])] = w["title"]; have[key(w["title"], True)] = w["title"]
    ex = [(t, set(k.split())) for k, t in have.items()]
    for n, e in enumerate(topics):
        tag = f"#{n} {e.get('title')}"
        miss = [f for f in ("id", "title", "domain", "type", "tier", "purpose", "priority") if not e.get(f)]
        if miss: err.append(f"{tag}: Feld fehlt {miss}"); continue
        if e["type"] not in TYPES: err.append(f"{tag}: unbekannter Typ {e['type']}")
        if e["tier"] not in ("normal", "sensitive"): err.append(f"{tag}: Tier {e['tier']}")
        if e["priority"] not in (1, 2, 3): err.append(f"{tag}: Prioritaet {e['priority']}")
        if e["domain"] in A.SENSITIVE and e["tier"] != "sensitive": err.append(f"{tag}: sensible Domaene ohne Tier sensitive")
        if not re.fullmatch(r"[a-z0-9-]{3,100}", e["id"]): err.append(f"{tag}: Id-Format {e['id']}")
        if BANNED.search(e["title"] + " " + e["purpose"]): err.append(f"{tag}: Sperrmuster")
        k = key(e["title"])
        if k in have or key(e["title"], True) in have: err.append(f"{tag}: Dublette zum Bestand ({have.get(k) or have.get(key(e['title'], True))})")
        if k in seen: err.append(f"{tag}: Dublette in der Liste ({seen[k]})")
        if e["id"] in ids: err.append(f"{tag}: Id doppelt")
        seen[k] = e["title"]; ids.add(e["id"]); ks = set(k.split())
        for t, s in ex:
            if ks and len(ks & s) / len(ks | s) >= 0.6 and key(t) != k: near.append((e["title"], t))
    clash = {e["id"] for e in topics} & {w["id"] for w in cat if not w.get("ext")}
    err += [f"Id schon im Bestand: {i}" for i in clash]
    return err, near, cid
def entry(e):
    path = [e["domain"]] + ([e["subtopic"]] if e.get("subtopic") else []) + ([e["title"]] if e["title"] != e["domain"] else [])
    w = dict(id=e["id"], title=e["title"], path=path, domain=e["domain"], status="planned", tier=e["tier"], type=e["type"], purpose=e["purpose"], priority=e["priority"], ext=1)
    for f in ("showcase", "safety_note"):
        if e.get(f): w[f] = e[f]
    return w
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--apply", action="store_true"); ap.add_argument("--priority", type=int); ap.add_argument("--domain"); ap.add_argument("--limit", type=int)
    a = ap.parse_args(); topics = json.loads(EXT.read_text(encoding="utf-8"))["topics"]; cat = A.load_catalog()
    err, near, cid = validate(topics, cat); C = collections.Counter
    print(f"{len(topics)} Themen, {len(err)} Fehler, {len(near)} nahe Titel (Hinweis, kein Fehler): {near[:6]}")
    print("Typen", dict(C(e["type"] for e in topics))); print("Tier", dict(C(e["tier"] for e in topics)), "Prioritaet", dict(C(e["priority"] for e in topics)))
    for x in err[:40]: print("FEHLER", x)
    if err: sys.exit("Abbruch: Liste zuerst bereinigen, nichts geschrieben")
    new = [e for e in topics if e["id"] not in cid and (not a.priority or e["priority"] == a.priority) and (not a.domain or e["domain"] == a.domain)][: a.limit]
    print(f"Bestand {len(cat)}, neu einzutragen {len(new)}, danach {len(cat) + len(new)}")
    if not a.apply: print("Trockenlauf: nichts geschrieben (--apply zum Eintragen)"); return
    if not new: print("nichts zu tun"); return
    with A.lock("expand"):
        cat = A.load_catalog(); cid = {w["id"] for w in cat}
        bak = A.R / "catalog.json.vor-ausbau"
        if bak.exists(): bak = A.R / ("catalog.json.vor-ausbau." + time.strftime("%Y%m%d-%H%M%S"))
        shutil.copy2(A.CAT, bak); cat += [entry(e) for e in new if e["id"] not in cid]; A.save_catalog(cat)
    print("eingetragen, Sicherung:", bak.name)
if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); main()
