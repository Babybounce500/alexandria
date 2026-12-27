# -*- coding: utf-8 -*-
"""Alexandria Fliessband: Stufen NACH dem Schreiben (Schreiben macht alex_run.py). Doku: docs/FLIESSBAND.md
  py -3 tools/alex_line.py gate   [--dry-run] [--wiki] [--bestand]   # drafted -> gated (oder zurueck auf planned, hoechstens 2 Neuversuche)
  py -3 tools/alex_line.py check  [--dry-run] [--limit 20]           # gated -> checked: Faktencheck nur bei hohem Risiko und Stichprobe
  py -3 tools/alex_line.py fixbatch [--dry-run] [--size 10]          # checked mit Befund -> fixing: Auftragsdatei fuer Sonnet
  py -3 tools/alex_line.py fixapply [--dry-run]                      # Sonnet-Ergebnisse pruefen und nach fixed/ uebernehmen
  py -3 tools/alex_line.py human                                     # Liste fuer die menschliche Pruefung (sensibel zuerst)
  py -3 tools/alex_line.py report                                    # work/stats.json und Kurzanzeige
Feld 'stage' im Katalog = feiner Fliessband-Zustand; 'status' behaelt die Werte, die die Website kennt. Dieses Skript setzt NIE reviewed/approved.
Notbremse work/STOP und Sperre work/run.lock wie in alex_run.py. Ohne --bestand werden nur Ausbauthemen (ext) angefasst."""
import argparse, collections, difflib, functools, hashlib, json, math, pathlib, re, sys, time, urllib.parse, urllib.request
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A, alex_prompts as P
W = A.WORK; R = A.R; C = collections.Counter
FC, FIX, CACHE = W / "factcheck", W / "fix", W / "wiki-cache"
RISK_HIGH, SAMPLE = 25, 10          # Kalibrierung 27.12.2026: ab 25 = 29 % des Bestands; Trennschaerfe schwach (AUC 0,68 bei nur 14 Befunden), daher zusaetzlich jeder 10. als Stichprobe
WIKI_MAX, DUP_MAX, COS_MAX = 0.05, 0.05, 0.60
MAX_TRIES = 2
def find_file(w):
    for d in ("fixed", "reviewed", "works"):
        p = R / d / A.slug(w["domain"]) / (w["id"] + ".json")
        if p.exists(): return p
def load(w):
    p = find_file(w); return json.loads(p.read_text(encoding="utf-8")) if p else None
def write_json(p, o):
    p.parent.mkdir(parents=True, exist_ok=True); t = p.with_suffix(".tmp"); t.write_text(json.dumps(o, ensure_ascii=False, indent=1), encoding="utf-8"); t.replace(p)
# ---------- Texthilfen
def toks(s): return re.findall(r"[a-z0-9]+", P_fold(s))
def P_fold(s):
    import unicodedata; return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")
def shingles(s, n=8):
    t = toks(re.sub(r"^#+ .*$|^Related:.*$", " ", s, flags=re.M)); return {hash(tuple(t[i:i + n])) for i in range(len(t) - n + 1)}
STOPS = set("the of and in to a is was for by as with that on from it are were be or which an at this its not their but have had has also than into between".split())
BAN_H = re.compile(r"^(challenges( and limitations)?|legacy|applications|conclusion|cultural significance|regional variants|introduction|overview|references|sources|see also|the story as it is told|the oldest known evidence|explanations|afterlife|materials and tools|origins and spread)$", re.I)
BAN_P = re.compile(r"\b(rich tapestry|testament to|plays? an? (crucial|vital|pivotal) role|fascinating|has captivated|stands as an?|delve|in conclusion|ever-evolving|treasure trove)\b", re.I)
SUPER = re.compile(r"\b(first|oldest|largest|only|earliest|most famous|greatest|invented|discovered|founded)\b", re.I)
UNDATED = re.compile(r"\b(currently|today|nowadays|recently|at present)\b", re.I)
DANGER = re.compile(r"\b(\d+ ?(mg|grams?|ml|milligrams?) of|mix (the )?\w+ with .{0,40}\bacid|step \d+:)", re.I)
TYPE_RISK = {"person": 14, "event": 14, "work-text": 10, "curiosity-legend": 8, "place": 8, "object-invention": 6, "species-nature": 6, "culture-practice": 6, "science-method": 4, "technique-craft": 4, "concept": 4}
def risk(md, w):
    """0-100: wie viele angreifbare Einzelangaben stehen im Text (KEINE Aussage, ob sie falsch sind)."""
    n = max(1, len(md.split())); per = lambda k: 100 * k / n
    years = len(re.findall(r"\b1\d{3}\b|\b20[0-2]\d\b|\b\d{1,2}(?:st|nd|rd|th) century\b|\bB?CE\b", md)); nums = len(re.findall(r"\b\d[\d,.]*\b", md))
    names = len(set(re.findall(r"(?<=[a-z,;] )[A-Z][a-z]+(?: [A-Z][a-z]+)+", md)))
    v = md.count("[VERIFY]")
    s = min(25, 12 * per(years)) + min(12, 4 * per(max(0, nums - years))) + min(18, 9 * per(names)) + min(12, 6 * per(len(SUPER.findall(md)))) + min(20, 5 * v) + min(5, 2 * len(UNDATED.findall(md))) + TYPE_RISK.get(P.guess_type(w), 5)
    return round(min(100, s))
class Corpus:
    """Aehnlichkeit gegen alle vorhandenen Artikel und die Prompt-Muster."""
    def __init__(s, cat):
        s.sh = collections.defaultdict(list); s.tf = {}; df = C(); s.names = {}
        docs = [(w["id"], w["title"], (load(w) or {}).get("markdown")) for w in cat if w["status"] != "planned"]
        docs += [(e["id"], e["title"], P.text(e["id"])) for e in P.catalog()["prompts"] if e["kind"] == "sample"]
        for i, t, md in docs:
            if md: s.add(i, t, md, df)
        s.df = df; s.vec = {i: s.weigh(t) for i, t in s.tf.items()}
    def add(s, i, t, md, df):
        s.names[i] = t; s.tf[i] = C(x for x in toks(md) if len(x) > 3 and x not in STOPS)
        for x in s.tf[i]: df[x] += 1
        for h in shingles(md): s.sh[h].append(i)
    def weigh(s, tf):
        N = len(s.tf) + 1; v = {k: (1 + math.log(c)) * math.log(N / (1 + s.df[k])) for k, c in tf.items()}
        v = dict(sorted(v.items(), key=lambda x: -x[1])[:80]); z = math.sqrt(sum(x * x for x in v.values())) or 1; return {k: x / z for k, x in v.items()}
    def near(s, i, md):
        sh = shingles(md); hit = C(j for h in sh for j in s.sh.get(h, ()) if j != i); a = [(k / max(1, len(sh)), s.names[j]) for j, k in hit.most_common(1)]
        v = s.weigh(C(x for x in toks(md) if len(x) > 3 and x not in STOPS)); best = max(((sum(x * u.get(k, 0) for k, x in v.items()), s.names[j]) for j, u in s.vec.items() if j != i), default=(0, ""))
        return (a or [(0, "")])[0], best
def wiki(title):
    """Wikipedia-Klartext nur zum Vergleich (Cache). Oeffentliche API, nur der Titel geht hinaus; None = kein Artikel/nicht erreichbar."""
    f = CACHE / (hashlib.md5(title.encode()).hexdigest() + ".txt")
    if f.exists(): return f.read_text(encoding="utf-8") or None
    q = urllib.parse.urlencode(dict(action="query", prop="extracts", explaintext=1, exlimit=1, titles=title, redirects=1, format="json"))
    try: pg = list(json.load(urllib.request.urlopen(urllib.request.Request("https://en.wikipedia.org/w/api.php?" + q, headers={"User-Agent": "AlexandriaBot/1.0 (encyclopedia similarity check)"}), timeout=30))["query"]["pages"].values())[0]
    except Exception as e: A.log(f"wiki {title}: {str(e)[:60]}"); return None
    t = pg.get("extract") or ""; CACHE.mkdir(parents=True, exist_ok=True); f.write_text(t, encoding="utf-8"); time.sleep(0.5); return t or None
def crosslink(md, title, model_rel, n=6):
    """Related: Vorschlaege des Modells, die es im Katalog gibt, dann Katalogtitel, die im Text vorkommen."""
    T = P.titles(); low = {t.lower(): t for t in T}; out = [low[r.lower()] for r in model_rel if r.lower() in low and r.lower() != title.lower()]
    txt = " " + " ".join(toks(md)) + " "
    for t in sorted(T, key=len, reverse=True):
        k = " ".join(toks(re.sub(r"\([^)]*\)", "", t)))
        if len(k) > 4 and t != title and t not in out and f" {k} " in txt: out.append(t)
    return out[:n]
def inspect(w, rec, corp=None, use_wiki=False):
    """-> (harte Fehler = neu schreiben, Befunde = gezielt korrigieren, Kennzahlen)"""
    md = rec["markdown"]; hard = []; soft = []; heads = re.findall(r"^#+ +(.+?)\s*$", md, re.M); lead = re.split(r"^#", md, maxsplit=1, flags=re.M)[0].strip(); t = toks(md)
    for g in A.gate(md, w["domain"]):
        (soft if "VERIFY" in g or "KI-Selbst" in g or "URL" in g or "Zitat" in g else hard).append({"kind": "struktur", "problem": g})
    if not 25 <= len(lead.split()) <= 200: hard.append({"kind": "struktur", "problem": f"Einleitung {len(lead.split())} Woerter"})
    if sum(x in STOPS for x in t) / max(1, len(t)) < 0.17: hard.append({"kind": "sprache", "problem": "kein fliessendes Englisch"})
    if re.sub(r"\n#+ See also\b.*", "", md, flags=re.S | re.I).rstrip()[-1:] not in ".|)*]\"'”!?" : hard.append({"kind": "struktur", "problem": "Text bricht am Ende ab"})
    add = lambda k, p, q=None: soft.append({"kind": k, "problem": p, **({"quote": q} if q else {})})
    if len(md.split()) < 550: add("kurz", f"nur {len(md.split())} Woerter")
    for h in heads:
        if h.lower() == w["title"].lower(): add("titel", "Titel als Ueberschrift wiederholt", h)
        elif BAN_H.match(h) and not (h.lower() == "see also"): add("schablone", "Schablonen-Ueberschrift", h)
    for m in BAN_P.finditer(md): add("stil", "Werbe- oder Floskelsprache", m.group(0))
    for m in re.finditer(r"[^.\n]*\[VERIFY\][^.\n]*\.?", md): add("verify", "offene Unsicherheit klaeren, abschwaechen oder streichen", m.group(0).strip()[:300])
    for m in DANGER.finditer(md): add("sicherheit", "Mengen- oder Schrittangabe pruefen", m.group(0))
    k = dict(words=len(md.split()), h2=len(re.findall(r"^## ", md, re.M)), verify=md.count("[VERIFY]"), risk=risk(md, w), years=len(re.findall(r"\b1\d{3}\b|\b20[0-2]\d\b", md)), names=len(set(re.findall(r"(?<=[a-z,;] )[A-Z][a-z]+(?: [A-Z][a-z]+)*", md))))
    if corp:
        (o, on), (c, cn) = corp.near(w["id"], md); k.update(dup=round(o, 3), dup_with=on, cos=round(c, 2), cos_with=cn)
        if o > DUP_MAX: add("dublette", f"{o:.0%} gleiche 8-Wort-Folgen wie '{on}'")
        if c > COS_MAX: add("ueberschneidung", f"thematisch sehr nah an '{cn}' ({c:.2f}), Abgrenzung pruefen")
    if use_wiki:
        src = wiki(w["title"]); a = shingles(md); k["wiki"] = round(len(a & shingles(src)) / max(1, len(a)), 3) if src else None
        if src and k["wiki"] > WIKI_MAX: add("copying", f"{k['wiki']:.0%} gleiche 8-Wort-Folgen wie Wikipedia, Passagen neu formulieren")
    return hard, soft, k
def scope(cat, a, stage):
    s = [w for w in cat if (w.get("ext") or a.bestand) and (w.get("stage") == stage if stage else w["status"] in ("drafted", "gate_failed") and not w.get("stage")) and (not a.domain or w["domain"] == a.domain)]
    return s[: a.limit]
def gate(a, cat):
    todo = scope(cat, a, None); corp = Corpus(cat); n = C(); hist = C()
    for w in todo:
        if A.stopped(): break
        rec = load(w)
        if not rec: n["ohne Datei"] += 1; continue
        hard, soft, k = inspect(w, rec, corp, a.wiki)
        for f in soft + hard: hist[f["kind"]] += 1
        w["tries"] = w.get("tries", 0)
        if hard and w["tries"] < MAX_TRIES and w.get("ext"): w["tries"] += 1; w["status"] = "planned"; w.pop("stage", None); n["neu schreiben"] += 1; A.log(f"gate {w['id']}: {[h['problem'] for h in hard]}")
        elif hard: w["stage"] = "blocked"; w["findings"] = hard + soft; n["blockiert (Mensch)"] += 1
        else:
            w.update(stage="gated", risk=k["risk"], findings=soft, metrics={x: k[x] for x in ("words", "h2", "verify", "dup", "cos", "wiki") if k.get(x) is not None}); n["gated"] += 1
            if w.get("ext") and not a.dry_run:
                p = R / "works" / A.slug(w["domain"]) / (w["id"] + ".json"); d = json.loads(p.read_text(encoding="utf-8")); d["related"] = crosslink(d["markdown"], w["title"], d.get("related", [])); write_json(p, d)
        if not a.dry_run: A.save_catalog(cat); A.beat()
    print("Gate", dict(n), "Befundarten", dict(hist)); r = [w["risk"] for w in todo if "risk" in w]
    if r: print("Risiko: Median", sorted(r)[len(r) // 2], f">= {RISK_HIGH}:", sum(x >= RISK_HIGH for x in r), "von", len(r))
def needs_check(w): return w.get("risk", 100) >= RISK_HIGH or int(hashlib.md5(w["id"].encode()).hexdigest(), 16) % SAMPLE == 0
def check(a, cat):
    todo = [w for w in scope(cat, a, "gated")]; go = [w for w in todo if needs_check(w) and (w["tier"] == "normal" or a.sensitive)]; skip = [w for w in todo if w not in go]; fails = 0
    print(f"Triage: {len(todo)} gated, Faktencheck {len(go)}, uebersprungen {len(skip)} (geringes Risiko oder sensibel -> Mensch)")
    if a.dry_run: return
    for w in skip: w["stage"] = "checked"; w["check"] = "sensibel, Mensch" if w["tier"] != "normal" else "uebersprungen, geringes Risiko"
    A.save_catalog(cat); import alex_factcheck as F
    for w in go:
        if A.stopped(): break
        f = FC / (w["id"] + ".json"); rec = load(w)
        if f.exists(): res = json.loads(f.read_text(encoding="utf-8"))["claims"]
        else:
            txt, _ = F.gem(P.render("factcheck-extract", title=w["title"], markdown=rec["markdown"][:9000], n=a.claims)[0], False, 1500)
            try: cl = [str(x) for x in json.JSONDecoder().raw_decode(txt[txt.index("["):])[0]][: a.claims]
            except ValueError: cl = []
            res = [F.check(c, w["title"]) for c in cl]
            if not res or any(not r["fact"] and not r["sources"] for r in res):   # leere Antwort = Dienstfehler, nicht "nicht gefunden"
                fails += 1; A.log("faktencheck ohne Antwort " + w["id"])
                if fails >= 3: A.log("3 Fehler in Folge, Faktencheck beendet"); break
                continue
            write_json(f, dict(id=w["id"], checked=time.strftime("%F %T"), counts=dict(C(r["signal"] for r in res)), claims=res))
        fails = 0; bad = [r for r in res if r["signal"] in ("CONTRADICTED", "PARTLY", "NOT_FOUND")]
        w["findings"] = [x for x in w.get("findings", []) if x["kind"] != "fakt"] + [{"kind": "fakt", "problem": r["signal"], "quote": r["claim"], "hint": r["fact"], "sources": [s["url"] for s in r["sources"][:2]]} for r in bad]
        w["check"] = dict(C(r["signal"] for r in res)); w["stage"] = "checked"; A.save_catalog(cat); A.beat(); print(w["id"], w["check"], flush=True)
FIXWORTHY = {"fakt", "verify", "copying", "dublette", "titel", "stil", "sicherheit", "struktur"}   # kurz/schablone/ueberschneidung allein loesen keinen Sonnet-Auftrag aus
def fixbatch(a, cat):
    todo = [w for w in scope(cat, a, "checked") if any(f["kind"] in FIXWORTHY for f in w.get("findings", []))]; todo.sort(key=lambda w: (w.get("priority", 2), -sum(f["kind"] == "fakt" for f in w["findings"])))
    print(f"{len(todo)} Artikel mit Korrekturbedarf = {math.ceil(len(todo) / a.size)} Auftraege zu je {a.size}")
    if a.dry_run or not todo: return
    tpl = (R / "docs/prompts/sonnet-fix-auftrag.md").read_text(encoding="utf-8").split("\n---\n", 1)[1]; FIX.mkdir(parents=True, exist_ok=True); n = len(list(FIX.glob("auftrag-*.json")))
    for s in range(0, len(todo), a.size):
        n += 1; grp = todo[s:s + a.size]; name = f"auftrag-{n:04d}"
        write_json(FIX / (name + ".json"), [dict(id=w["id"], title=w["title"], type=P.guess_type(w), tier=w["tier"], findings=w["findings"], markdown=load(w)["markdown"]) for w in grp])
        (FIX / (name + ".md")).write_text(tpl.replace("{{auftrag}}", name).replace("{{anzahl}}", str(len(grp))).replace("{{fix_prompt}}", P.text("sonnet-fix")), encoding="utf-8")
        for w in grp: w["stage"] = "fixing"; w["fix_job"] = name
        A.save_catalog(cat); print("geschrieben", FIX / (name + ".md"))
def fixapply(a, cat):
    n = C()
    for w in scope(cat, a, "fixing"):
        f = FIX / "out" / (w["id"] + ".json")
        if not f.exists(): n["offen"] += 1; continue
        try: r = json.loads(f.read_text(encoding="utf-8")); new = r["markdown"].strip(); old = load(w); assert r["id"] == w["id"]
        except Exception as e: n["unlesbar"] += 1; print("unlesbar", w["id"], str(e)[:60]); continue
        hard, soft, k = inspect(w, dict(old, markdown=new)); H = lambda m: len(re.findall(r"^## ", m, re.M)); same = difflib.SequenceMatcher(None, old["markdown"].split(), new.split(), autojunk=False).ratio(); limit = 0.5 if any(x["kind"] in ("copying", "dublette") for x in w["findings"]) else 0.8
        why = [h["problem"] for h in hard] + ([f"zu viel umgeschrieben (Gleichheit {same:.0%})"] if same < limit else []) + (["Abschnittszahl geaendert"] if H(new) != H(old["markdown"]) else []) + (["keine Aenderungsliste"] if not r.get("changes") and new != old["markdown"] else [])
        if why: n["abgelehnt"] += 1; print("abgelehnt", w["id"], why); continue
        n["uebernommen"] += 1
        if a.dry_run: continue
        write_json(R / "fixed" / A.slug(w["domain"]) / (w["id"] + ".json"), dict(old, markdown=new, fix_notes=[f"{c.get('old', '')[:160]} -> {c.get('new', '')[:160]} ({c.get('reason', '')}; Quelle: {c.get('source', 'keine')})" for c in r.get("changes", [])], fixed_by="sonnet, gezielt (Fliessband)", fixed_at=time.strftime("%F %T")))
        w["stage"] = "fixed"; w["findings"] = [x for x in soft if x["kind"] in FIXWORTHY]; A.save_catalog(cat)
    print("Korrekturen", dict(n))
def human(a, cat):
    q = [w for w in cat if (w.get("stage") in ("checked", "fixed") and w["tier"] == "sensitive") or w.get("stage") == "blocked"]; q.sort(key=lambda w: (w["tier"] != "sensitive", w.get("priority", 2)))
    print(len(q), "Artikel warten auf einen Menschen"); [print(f"  {w['tier']:9} {w['stage']:8} {len(w.get('findings', []))} Befunde  {w['title']}") for w in q[: a.limit]]
def report(a, cat):
    by = lambda f, l=cat: dict(C(f(w) for w in l)); L = [l for l in (A.LOG.read_text(encoding="utf-8", errors="replace").splitlines() if A.LOG.exists() else [])]; day = time.strftime("%F")
    ext = [w for w in cat if w.get("ext")]; fk = C(f["kind"] for w in cat for f in w.get("findings", [])); sig = C()
    for p in FC.glob("*.json"): sig.update(json.loads(p.read_text(encoding="utf-8"))["counts"])
    o = dict(built=time.strftime("%F %T"), total=len(cat), status=by(lambda w: w["status"]), stage=by(lambda w: w.get("stage") or w["status"]), tier=by(lambda w: w["tier"]), type=by(P.guess_type), expansion=dict(total=len(ext), written=sum(w["status"] != "planned" for w in ext)),
             domains={d: dict(total=sum(w["domain"] == d for w in cat), written=sum(w["domain"] == d and w["status"] != "planned" for w in cat)) for d in sorted({w["domain"] for w in cat})}, findings=dict(fk), factcheck=dict(sig),
             today=dict(drafted=sum(l.startswith(day) and l.endswith(": drafted") for l in L), http429=sum(l.startswith(day) and "HTTP 429" in l for l in L)), human_queue=sum((w["tier"] == "sensitive" and w.get("stage") in ("checked", "fixed")) or w.get("stage") == "blocked" for w in cat), stop=A.STOPFILE.exists())
    write_json(W / "stats.json", o); print(json.dumps({k: o[k] for k in ("total", "status", "stage", "expansion", "findings", "factcheck", "today", "human_queue", "stop")}, ensure_ascii=False, indent=1))
if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); cmds = dict(gate=gate, check=check, fixbatch=fixbatch, fixapply=fixapply, human=human, report=report)
    ap = argparse.ArgumentParser(); ap.add_argument("cmd", choices=list(cmds)); ap.add_argument("--limit", type=int); ap.add_argument("--domain"); ap.add_argument("--claims", type=int, default=6); ap.add_argument("--size", type=int, default=10)
    for x in ("--dry-run", "--wiki", "--bestand", "--sensitive"): ap.add_argument(x, action="store_true")
    a = ap.parse_args()
    if a.cmd == "check" and a.limit is None: a.limit = 20
    if a.cmd in ("human", "report") or a.dry_run: cmds[a.cmd](a, A.load_catalog())
    else:
        if A.STOPFILE.exists(): sys.exit("work/STOP vorhanden, nichts gestartet")
        with A.lock(a.cmd): cmds[a.cmd](a, A.load_catalog())
