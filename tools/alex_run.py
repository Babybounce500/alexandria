# -*- coding: utf-8 -*-
"""Alexandria Queue-Runner (idempotent, wiederaufnehmbar). Nemotron schreibt ENTWUERFE, Gates pruefen nur mechanisch, Menschen/Master pruefen inhaltlich.
  py -3 tools/alex_run.py init                      # catalog.json aus tools/taxonomy.js bauen (bestehende Stati bleiben)
  py -3 tools/alex_run.py run [--limit N] [--domain "Middle Ages"] [--workers 2]
  py -3 tools/alex_run.py run --prompt-set v3 [--priority 1] [--type place] [--dry-run]   # Prompts je Artikeltyp (tools/alex_prompts.py); Standard bleibt v2
  py -3 tools/alex_run.py status
Notbremse: Datei work/STOP anlegen (laufende Anfragen enden, nichts Neues startet). Sperre: work/run.lock (nur ein Schreiber am Katalog).
Statuswahrheit: catalog.json. Ausgabe: works/<domain>/<id>.json (+ .md). Stati: planned -> drafted | gate_failed -> reviewed -> approved -> published.
Regeln: nur Thementitel gehen an das Modell (oeffentliches Allgemeinwissen); keine Schluessel im Repo (Schluessel aus ALEX_API_KEY oder ALEX_KEY_FILE, siehe docs/OPEN-SOURCE.md)."""
import urllib.error, argparse, contextlib, concurrent.futures as cf, json, os, pathlib, re, subprocess, sys, tempfile, time, urllib.request
R = pathlib.Path(__file__).resolve().parent.parent; CAT = R / "catalog.json"; WORKS = R / "works"; LOG = R / "run.log"
URL = os.environ.get("ALEX_URL", "https://glow-up-gemini.replit.app/v1/chat/completions")   # any OpenAI-compatible chat endpoint; see docs/OPEN-SOURCE.md
MODEL = os.environ.get("ALEX_MODEL", "nvidia/nemotron-3.5-super-vl-120b-a12b")
NO_TEMPLATE = os.environ.get("ALEX_NO_TEMPLATE_KWARGS", "").strip() == "1"   # 1 = do not send chat_template_kwargs (only needed by Nemotron)
PROMPT_VERSION = "v2"
import threading
STOP = threading.Event()
WORK = R / "work"; STOPFILE = WORK / "STOP"; LOCK = WORK / "run.lock"; LOCK_STALE = 1800; MAX_WORKERS = 4
COOL = [0.0] * 5; COOL_LOCK = threading.Lock()   # gemeinsame Abkuehlzeit aller Worker nach HTTP 429
def stopped():
    if STOPFILE.exists() and not STOP.is_set(): STOP.set(); log("work/STOP gefunden, Halt")
    return STOP.is_set()
def pause(sec):
    end = time.time() + sec
    while time.time() < end and not stopped(): time.sleep(min(2, max(0.05, end - time.time())))
def cooldown(sec, lane=0):
    with COOL_LOCK: COOL[lane] = max(COOL[lane], time.time() + sec)
@contextlib.contextmanager
def lock(name):
    """Genau ein Schreiber am Katalog. Sperre ohne Lebenszeichen (> 30 min) gilt als verwaist und wird uebernommen."""
    WORK.mkdir(exist_ok=True)
    if LOCK.exists() and time.time() - LOCK.stat().st_mtime > LOCK_STALE: log("verwaiste Sperre entfernt"); LOCK.unlink()
    try: fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
    except FileExistsError: sys.exit(f"Katalog ist gesperrt ({LOCK.read_text(encoding='utf-8', errors='replace')}). Laeuft noch ein Prozess? Sonst work/run.lock loeschen.")
    os.write(fd, f"{name} pid {os.getpid()} seit {time.strftime('%F %T')}".encode()); os.close(fd)
    try: yield
    finally: LOCK.unlink(missing_ok=True)
def beat():
    if LOCK.exists(): os.utime(LOCK)
SENSITIVE = {"Catholicism", "Religions and Philosophy", "Law and Politics", "Medicine and Health", "Economics, Finance, Business",
             # 17 sensible Domaenen aus tools/taxonomy_ext3.json (Domaenenerweiterung 2)
             "Buddhist Traditions and Art", "Islamic Traditions and Learning", "Jewish Life and Traditions", "Hindu Traditions and Epics", "Eastern Christianity and Byzantine Heritage",
             "Philosophers and Schools of Thought", "Landmark Court Cases", "Epidemics and Public Health History", "Human Body and Senses", "Medical Instruments and Discoveries",
             "Financial Crises and Money History", "Borders, Enclaves and Micronations", "Espionage and Intelligence History", "Arms and Armour", "Slavery and Abolition",
             "Peace and Civil Rights Movements", "Revolutions and Uprisings"}
SYS = ("You are an encyclopedia author. Write a Wikipedia-style article draft in English, neutral and factual, from your own knowledge. "
       "Rules: never invent sources, citations, quotes, URLs, statistics or exact figures. If you are not sure about a fact, name, number or date, leave it out or put [VERIFY] right after it; use [VERIFY] honestly, it is better than a confident mistake. "
       "Be concrete: give years or centuries, places, names of people, materials and processes instead of vague phrases; never merge two different processes or inventions; avoid folk etymologies. "
       "Do not repeat the article title as a heading. No citation numbers, no links, no remarks about being an AI. "
       "Structure: a lead paragraph (2-4 sentences), then 4 to 7 sections with '## ' headings that fit THIS topic; do not use a fixed template and do not add 'Regional variants' or 'Decline' sections unless they really fit. "
       "Use Markdown (one table only if it really helps). 600 to 1000 words. Last line: 'Related: ' followed by 4 to 6 related article titles separated by ' | '. Output only the article.")
LEGACY_TOKEN = pathlib.Path.home() / ".opencode-proxy/token.txt"   # fallback only, for the maintainer's own setup
def token():
    """API key lookup: ALEX_API_KEY, then ALEX_KEY_FILE (path to a text file), then the legacy maintainer file. Never printed."""
    k = os.environ.get("ALEX_API_KEY", "").strip()
    if k: return k
    kf = os.environ.get("ALEX_KEY_FILE", "").strip()
    if kf:
        p = pathlib.Path(kf).expanduser()
        if not p.is_file(): sys.exit(f"ALEX_KEY_FILE is set but the file does not exist: {p}")
        return p.read_text(encoding="utf-8").strip()
    if LEGACY_TOKEN.is_file(): return LEGACY_TOKEN.read_text().strip()
    sys.exit("No API key found. Set it with one of:\n"
             "  PowerShell:  $env:ALEX_API_KEY = 'your-key'\n"
             "  bash:        export ALEX_API_KEY='your-key'\n"
             "  or point ALEX_KEY_FILE to a text file that contains only the key.\n"
             "Also set ALEX_URL to your provider's OpenAI-compatible chat endpoint (see docs/OPEN-SOURCE.md).")
def log(s):
    with open(LOG, "a", encoding="utf-8") as f: f.write(time.strftime("%F %T ") + s + "\n")
def slug(t): return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")[:70] or "x"
def taxonomy_nodes():
    js = "global.window={};require(process.argv[1]);const o=[];const w=(n,p)=>{const q=p.concat([n.t]);o.push({title:n.t,path:q});n.c.forEach(c=>w(c,q))};window.WIKI_TAXONOMY.forEach(d=>w(d,[]));console.log(JSON.stringify(o))"
    out = subprocess.run(["node", "-e", js, str(R / "tools/taxonomy.js")], capture_output=True, text=True, check=True).stdout
    return json.loads(out)
def save_catalog(c):
    tmp = tempfile.NamedTemporaryFile("w", delete=False, dir=R, suffix=".tmp", encoding="utf-8"); json.dump(c, tmp, ensure_ascii=False, indent=1); tmp.close(); os.replace(tmp.name, CAT)
def load_catalog(): return json.loads(CAT.read_text(encoding="utf-8")) if CAT.exists() else []
def init():
    old = {w["id"]: w for w in load_catalog()}; cat = []; seen = set()
    for n in taxonomy_nodes():
        i = slug("-".join(n["path"]))[:100]
        if i in seen: continue
        seen.add(i); dom = n["path"][0]
        w = old.get(i) or dict(id=i, title=n["title"], path=n["path"], domain=dom, status="planned")
        w["tier"] = "sensitive" if dom in SENSITIVE else "normal"; cat.append(w)
    cat += [w for i, w in old.items() if i not in seen]   # Ausbau- und Wikipedia-Themen (nicht in taxonomy.js) bleiben erhalten
    save_catalog(cat); print(len(cat), "Werke im Katalog")
WP_SYS = ("You are an encyclopedia author. Write an ORIGINAL Wikipedia-style article draft in English from the SOURCE TEXT given (a Wikipedia article). "
          "Use only facts that appear in the source text; do not add facts from memory; reword in your own words and structure, never copy sentences. "
          "If the source is unclear on a point, leave it out or put [VERIFY]. No citation numbers, no links, no remarks about being an AI, do not repeat the title as heading. "
          "Structure: lead paragraph (2-4 sentences), then 4 to 7 sections with '## ' headings that fit the topic. Markdown. 600 to 1000 words. "
          "Last line: 'Related: ' followed by 4 to 6 related article titles separated by ' | '. Output only the article.")
def wp_extract(title):
    import urllib.parse
    q = urllib.parse.urlencode({"action": "query", "prop": "extracts|revisions", "explaintext": 1, "exlimit": 1, "rvprop": "ids", "titles": title, "redirects": 1, "format": "json"})
    r = urllib.request.Request("https://en.wikipedia.org/w/api.php?" + q, headers={"User-Agent": "AlexandriaBot/1.0 (open encyclopedia project; github.com/Babybounce500/alexandria)"})
    pg = list(json.load(urllib.request.urlopen(r, timeout=60))["query"]["pages"].values())[0]
    return (pg.get("extract") or ""), (pg.get("revisions") or [{}])[0].get("revid")
OUTLINE_NOTE = ("The outline below is an unverified draft; use it only as a topic outline; verify every claim against your knowledge; "
                "drop anything you cannot support; do not invent quotes, numbers or catechism references.")
def outline_file(w): return R / w["import"]["outline"]
def outline_text(w, limit=5500):
    """Gliederung aus sources/imports/<id>.json als Stichwort-Quelltext (Daniels Entwurf, ungeprueft). Nur Stichworte und Kurzfassungen, kein Volltext."""
    j = json.loads(outline_file(w).read_text(encoding="utf-8")); o = j["outline"]; cut = lambda s, n: (s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + " ...")
    L = [f"Working title of the draft: {j['title']}"]
    for d in o.get("definition", [])[:2]: L.append("Draft lead: " + cut(" ".join(d["text"].split()), 450))
    if o.get("sections"): L.append("Draft section headings: " + "; ".join(o["sections"][:14]))
    if o.get("timeline"): L += ["Draft timeline keywords (unverified):"] + [f"- {e['year']}: {cut(e['text'], 110)}" for e in o["timeline"][:12]]
    if o.get("facts"): L += ["Draft claims (unverified, may be wrong):"] + [f"- {cut(f, 160)}" for f in o["facts"][:8]]
    if o.get("glossary"): L.append("Draft glossary terms: " + ", ".join(g["term"] for g in o["glossary"][:14]))
    L += ["Known weaknesses of the draft:"] + [f"- {cut(c, 220)}" for c in j.get("caveats", [])[:12]]
    return cut("\n".join(L), limit)
def v2_built(w, ctx): return {"messages": [{"role": "system", "content": SYS}, {"role": "user", "content": f'Write the article about: "{w["title"]}". Context in the knowledge tree: {ctx}.'}], "temperature": 0.2, "max_tokens": 3500, "version": PROMPT_VERSION}
def with_outline(built, text):
    m = built["messages"]; last = dict(m[-1], content=m[-1]["content"] + "\n\n" + OUTLINE_NOTE + "\nOUTLINE (internal notes, not for quotation):\n" + text)
    return dict(built, messages=m[:-1] + [last], version=built["version"] + "+outline")
# Optional extra lanes: ALEX_URL2 / ALEX_URL3 / ALEX_URL4 (+ ALEX_MODEL<n>, ALEX_API_KEY<n> or ALEX_KEY_FILE<n>, ALEX_NO_TEMPLATE_KWARGS<n>=1).
# Lane 0 is the default (ALEX_URL). Workers take the lanes in turn. Without ALEX_URL<n> nothing changes.
LANES = [0] + [n for n in (2, 3, 4) if os.environ.get(f"ALEX_URL{n}", "").strip()]; LANE2 = len(LANES) > 1
_TL = threading.local(); _LN = [0]
def lane():
    if not hasattr(_TL, "n"):
        with COOL_LOCK: _TL.n = LANES[_LN[0] % len(LANES)]; _LN[0] += 1
    return _TL.n
def lane_cfg(n):
    if n == 0: return URL, MODEL, token(), NO_TEMPLATE
    k = os.environ.get(f"ALEX_API_KEY{n}", "").strip()
    if not k:
        kf = os.environ.get(f"ALEX_KEY_FILE{n}", "").strip()
        if not kf or not pathlib.Path(kf).expanduser().is_file(): sys.exit(f"ALEX_URL{n} is set, but neither ALEX_API_KEY{n} nor an existing ALEX_KEY_FILE{n} is given")
        k = pathlib.Path(kf).expanduser().read_text(encoding="utf-8").strip()
    return os.environ[f"ALEX_URL{n}"].strip(), os.environ.get(f"ALEX_MODEL{n}", MODEL), k, os.environ.get(f"ALEX_NO_TEMPLATE_KWARGS{n}", "").strip() == "1"
def ask(topic, ctx, source=None, built=None):
    ln = lane(); url, model, tok, no_tpl = lane_cfg(ln)
    body = {"model": model, "max_tokens": 3500, "temperature": 0.2, "chat_template_kwargs": {"enable_thinking": False}, "messages": [{"role": "system", "content": WP_SYS if source else SYS}, {"role": "user", "content": (f'Write the article about: "{topic}". SOURCE TEXT:\n{source[:12000]}' if source else f'Write the article about: "{topic}". Context in the knowledge tree: {ctx}.')}]}
    if built: body.update(messages=built["messages"], temperature=built["temperature"], max_tokens=built["max_tokens"])
    if no_tpl: body.pop("chat_template_kwargs", None)
    for v in range(4):
        if time.time() < COOL[ln]: pause(COOL[ln] - time.time())
        if stopped(): return None
        try:
            r = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + tok})
            ch = json.load(urllib.request.urlopen(r, timeout=150))["choices"][0]
            if ch.get("finish_reason") == "length": log(f"abgeschnitten {topic}"); return None
            return ch["message"]["content"].strip()
        except urllib.error.HTTPError as e:
            log(f"err {topic}: HTTP {e.code}")
            if e.code in (400, 401, 403): STOP.set(); return None
            if e.code in (429, 503):
                try: wait = min(600, int(e.headers.get("Retry-After") or 0))
                except ValueError: wait = 0
                cooldown(max(wait, 20 * 2 ** v), ln)   # 20, 40, 80, 160 s fuer ALLE Worker
            else: pause(8 * (v + 1))
        except Exception as e:
            log(f"err {topic}: {str(e)[:80]}"); pause(8 * (v + 1))
    return None
def gate(txt, domain=None):
    p = []; w = len(txt.split())
    if w < 350: p.append(f"zu kurz ({w})")
    if w > 1500: p.append(f"zu lang ({w})")
    if len(re.findall(r"^## ", txt, re.M)) < 3: p.append("<3 Abschnitte")
    if re.search(r"https?://|www\.", txt): p.append("URL")
    if re.search(r"\[\d+\]", txt): p.append("Zitatnummern")
    if len(re.findall(r"\[VERIFY\]", txt)) > 8: p.append(">8 [VERIFY]")
    if domain == "Artificial Intelligence": selfref = r"\bas an ai (language )?model, i\b|\bi am an? (ai|language model)\b"   # Sachbegriff, sonst Fehlalarm
    else: selfref = r"\bas an ai\b|\bas a language model\b|\bi am an? (ai|language model)\b|\bmy training\b"
    if re.search(selfref, txt, re.I): p.append("KI-Selbstbezug")
    lines = [l for l in txt.splitlines() if len(l) > 40]
    if len(lines) != len(set(lines)): p.append("doppelte Zeilen")
    return p
def overlap(a, b, n=8):
    wa = a.lower().split(); wb = b.lower().split()
    g = {" ".join(wb[i:i + n]) for i in range(len(wb) - n + 1)}
    return sum(1 for i in range(len(wa) - n + 1) if " ".join(wa[i:i + n]) in g) / max(1, len(wa) - n + 1)
def one(w, prompt_set="v2", with_slides=False, imports=False):
    src = built = None
    if w.get("source"):
        try: src, rev = wp_extract(w["source"]["wikipedia"]); w["source"]["revid"] = rev
        except Exception as e: log(f"wikipedia {w['id']}: {str(e)[:60]}"); return w["id"], None
        if len(src) < 1500: return w["id"], "gate_failed"
    if prompt_set == "v3" and not src:
        import alex_prompts as P; built = P.build_write(w)
    if imports and w.get("import") and not src:   # Option --imports: Gliederung aus Daniels Material als SOURCE-Text (nur Stichworte, ungeprueft)
        built = with_outline(built or v2_built(w, " > ".join(w["path"])), outline_text(w))
    txt = ask(w["title"], " > ".join(w["path"]), src, built)
    if not txt: return w["id"], None
    ln = lane(); lmodel = lane_cfg(ln)[1]; lhost = "default-endpoint" if ln == 0 else urllib.parse.urlparse(os.environ[f"ALEX_URL{ln}"]).netloc   # which lane wrote this (no keys stored)
    rel = re.search(r"^Related:\s*(.+)$", txt, re.M); body = re.sub(r"^Related:.*$", "", txt, flags=re.M).strip()
    prob = gate(body, w["domain"])
    if src and overlap(body, src) > 0.12: prob.append('zu nah am Quelltext (8-Gramm-Ueberlappung %.0f%%)' % (100 * overlap(body, src)))
    d = WORKS / slug(w["domain"]); d.mkdir(parents=True, exist_ok=True)
    rec = dict(id=w["id"], title=w["title"], path=w["path"], tier=w["tier"], markdown=body, related=[x.strip() for x in rel.group(1).split("|")] if rel else [],
               ai_generated=True, source=w.get('source'), imported=(w.get("import") if imports else None), model=lmodel, lane=ln, endpoint=lhost, prompt_version=built["version"] if built else PROMPT_VERSION, created=time.strftime("%F %T"), gate_problems=prob)
    (d / (w["id"] + ".json")).write_text(json.dumps(rec, ensure_ascii=False, indent=1), encoding="utf-8")
    if with_slides and not prob and not STOP.is_set():   # Aufruf 2 (Stufe slides): fertiger Artikeltext komplett im User-Prompt
        try:
            import alex_slides as S
            S.make_for_record(w["id"], w["title"], body)
        except Exception as e: log(f"slides {w['id']}: {str(e)[:80]}")
    return w["id"], ("gate_failed" if prob else "drafted")
def run(a):
    if STOPFILE.exists(): sys.exit("work/STOP vorhanden, nichts gestartet")
    if a.dry_run: return dry(a)
    for n in LANES[1:]: lane_cfg(n)   # fail fast if an extra lane is misconfigured
    token()   # fail fast with a clear message if no key is configured (reads the key, never prints it)
    with lock("run"): _run(a)
def pick(cat, a):
    t = [w for w in cat if w["status"] == "planned" and (not a.domain or w["domain"] == a.domain) and (not a.priority or w.get("priority") == a.priority) and (not a.type or w.get("type") == a.type)]
    if getattr(a, "imports", False):   # nur Themen mit Gliederung aus Daniels Material; sensible nur mit --include-sensitive oder --from-list (wie bisher ausdruecklich)
        t = [w for w in t if w.get("import") and outline_file(w).exists()]
        if not getattr(a, "from_list", None) and not getattr(a, "include_sensitive", False): t = [w for w in t if w.get("tier") == "normal"]
    else: t = [w for w in t if not (w.get("import") and not w["import"].get("extra"))]   # reine Import-Themen nur ueber --imports (nie ohne Gliederung schreiben)
    if getattr(a, "domains_new", False): t = [w for w in t if w.get("ext") and w.get("tier") == "normal"]   # nur neue Domaenen, nur normal
    if getattr(a, "from_list", None):   # Datei mit Id oder Titel je Zeile; Reihenfolge der Datei gilt
        want = [x.strip() for x in pathlib.Path(a.from_list).read_text(encoding="utf-8").splitlines() if x.strip() and not x.startswith("#")]
        key = {w["id"]: w for w in t}; key.update({w["title"]: w for w in t})
        return [key[x] for x in want if x in key][: a.limit]
    return sorted(t, key=lambda w: w.get("priority", 2))[: a.limit]   # stabil: gleiche Prioritaet = Katalogreihenfolge
def dry(a):
    todo = pick(load_catalog(), a); n = 0
    for w in todo:
        if a.prompt_set == "v3" and not w.get("source"):
            import alex_prompts as P; b = P.build_write(w); n += sum(len(m["content"]) for m in b["messages"])
        else: n += len(WP_SYS if w.get("source") else SYS) + len(w["title"])
        if getattr(a, "imports", False) and w.get("import"): n += len(OUTLINE_NOTE) + len(outline_text(w))
    print(f"Trockenlauf: {len(todo)} Themen, Prompt-Satz {a.prompt_set}{', mit Gliederung (--imports)' if getattr(a, 'imports', False) else ''}, im Mittel {n // max(1, len(todo))} Zeichen je Prompt, kein Aufruf")
    if getattr(a, "imports", False) and todo: print("Beispiel-Zusatz (erstes Thema):\n" + OUTLINE_NOTE + "\n" + outline_text(todo[0])[:900])
    for w in todo[:15]: print("  P%s %-18s %-9s %s" % (w.get("priority", "-"), w.get("type", "-"), w["tier"], w["title"]))
def _run(a):
    cat = load_catalog(); todo = pick(cat, a)
    by = {w["id"]: w for w in cat}; fails = 0
    if a.with_slides: a.workers = 1   # Folien-Aufruf immer einzeln, nie parallel
    log(f"run: {len(todo)} Themen, prompt-set {a.prompt_set}, with-slides {a.with_slides}")
    with cf.ThreadPoolExecutor(max(1, min(MAX_WORKERS, a.workers))) as ex:
        for n, (i, st) in enumerate(ex.map(lambda w: one(w, a.prompt_set, a.with_slides, getattr(a, "imports", False)), todo), 1):
            beat()
            if STOP.is_set() and st is None: log("Halt"); ex.shutdown(wait=False, cancel_futures=True); break
            if st is None: fails += 1; log("keine Antwort " + i)
            else: by[i]["status"] = st; fails = 0
            save_catalog(cat); log(f"{n}/{len(todo)} {i}: {st}")
            if fails >= 5: STOP.set(); log("5 Fehler in Folge, Abbruch (Dienst pruefen)"); ex.shutdown(wait=False, cancel_futures=True); break
def regate():
    cat = load_catalog(); by = {w["id"]: w for w in cat}; n = 0
    for f in WORKS.glob("*/*.json"):
        rec = json.loads(f.read_text(encoding="utf-8")); w = by.get(rec["id"])
        if not w or w["status"] not in ("gate_failed", "drafted"): continue
        rec["gate_problems"] = gate(rec["markdown"], w["domain"]); st = "gate_failed" if rec["gate_problems"] else "drafted"
        if st != w["status"]: w["status"] = st; n += 1
        f.write_text(json.dumps(rec, ensure_ascii=False, indent=1), encoding="utf-8")
    save_catalog(cat); print("Status geaendert:", n)
def status():
    from collections import Counter
    c = load_catalog(); print(len(c), dict(Counter(w["status"] for w in c))); print(dict(Counter(w["tier"] for w in c)))
if __name__ == "__main__":
    try: sys.stdout.reconfigure(encoding="utf-8")
    except Exception: pass
    ap = argparse.ArgumentParser(); ap.add_argument("cmd", choices=["init", "run", "status", "regate"]); ap.add_argument("--limit", type=int, default=10**9); ap.add_argument("--domain"); ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--prompt-set", choices=["v2", "v3"], default="v2"); ap.add_argument("--priority", type=int); ap.add_argument("--type"); ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--with-slides", action="store_true", help="nach jedem bestandenen Gate sofort Aufruf 2 (Folien) einzeln ausfuehren"); ap.add_argument("--domains-new", action="store_true", help="nur Themen der neuen Domaenen (ext), nur Tier normal"); ap.add_argument("--from-list", help="Datei mit Themen-Id oder Titel je Zeile")
    ap.add_argument("--imports", action="store_true", help="nur Themen mit Gliederung aus Daniels Material (Feld import); Gliederung geht als Stichwort-SOURCE an das Modell; sensible nur zusammen mit --include-sensitive oder --from-list")
    ap.add_argument("--include-sensitive", action="store_true", help="mit --imports auch Tier sensitive (menschliche Pruefung vor Freigabe bleibt Pflicht)")
    a = ap.parse_args(); {"init": init, "status": status, "regate": regate}.get(a.cmd, lambda: run(a))() if a.cmd != "run" else run(a)
