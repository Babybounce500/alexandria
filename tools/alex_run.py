# -*- coding: utf-8 -*-
"""Alexandria Queue-Runner (idempotent, wiederaufnehmbar). Nemotron schreibt ENTWUERFE, Gates pruefen nur mechanisch, Menschen/Master pruefen inhaltlich.
  py -3 tools/alex_run.py init                      # catalog.json aus tools/taxonomy.js bauen (bestehende Stati bleiben)
  py -3 tools/alex_run.py run [--limit N] [--domain "Middle Ages"] [--workers 2]
  py -3 tools/alex_run.py run --prompt-set v3 [--priority 1] [--type place] [--dry-run]   # Prompts je Artikeltyp (tools/alex_prompts.py); Standard bleibt v2
  py -3 tools/alex_run.py status
Notbremse: Datei work/STOP anlegen (laufende Anfragen enden, nichts Neues startet). Sperre: work/run.lock (nur ein Schreiber am Katalog).
Statuswahrheit: catalog.json. Ausgabe: works/<domain>/<id>.json (+ .md). Stati: planned -> drafted | gate_failed -> reviewed -> approved -> published.
Regeln: nur Thementitel gehen an das Modell (oeffentliches Allgemeinwissen); keine Schluessel im Repo (Token aus Benutzerordner)."""
import urllib.error, argparse, contextlib, concurrent.futures as cf, json, os, pathlib, re, subprocess, sys, tempfile, time, urllib.request
R = pathlib.Path(__file__).resolve().parent.parent; CAT = R / "catalog.json"; WORKS = R / "works"; LOG = R / "run.log"
URL = os.environ.get("ALEX_URL", "https://glow-up-gemini.replit.app/v1/chat/completions")
MODEL = os.environ.get("ALEX_MODEL", "nvidia/nemotron-3.5-super-vl-120b-a12b")
PROMPT_VERSION = "v2"
import threading
STOP = threading.Event()
WORK = R / "work"; STOPFILE = WORK / "STOP"; LOCK = WORK / "run.lock"; LOCK_STALE = 1800; MAX_WORKERS = 2
COOL = [0.0]; COOL_LOCK = threading.Lock()   # gemeinsame Abkuehlzeit aller Worker nach HTTP 429
def stopped():
    if STOPFILE.exists() and not STOP.is_set(): STOP.set(); log("work/STOP gefunden, Halt")
    return STOP.is_set()
def pause(sec):
    end = time.time() + sec
    while time.time() < end and not stopped(): time.sleep(min(2, max(0.05, end - time.time())))
def cooldown(sec):
    with COOL_LOCK: COOL[0] = max(COOL[0], time.time() + sec)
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
SENSITIVE = {"Catholicism", "Religions and Philosophy", "Law and Politics", "Medicine and Health", "Economics, Finance, Business"}
SYS = ("You are an encyclopedia author. Write a Wikipedia-style article draft in English, neutral and factual, from your own knowledge. "
       "Rules: never invent sources, citations, quotes, URLs, statistics or exact figures. If you are not sure about a fact, name, number or date, leave it out or put [VERIFY] right after it; use [VERIFY] honestly, it is better than a confident mistake. "
       "Be concrete: give years or centuries, places, names of people, materials and processes instead of vague phrases; never merge two different processes or inventions; avoid folk etymologies. "
       "Do not repeat the article title as a heading. No citation numbers, no links, no remarks about being an AI. "
       "Structure: a lead paragraph (2-4 sentences), then 4 to 7 sections with '## ' headings that fit THIS topic; do not use a fixed template and do not add 'Regional variants' or 'Decline' sections unless they really fit. "
       "Use Markdown (one table only if it really helps). 600 to 1000 words. Last line: 'Related: ' followed by 4 to 6 related article titles separated by ' | '. Output only the article.")
def token():
    return (pathlib.Path.home() / ".opencode-proxy/token.txt").read_text().strip()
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
def ask(topic, ctx, source=None, built=None):
    body = {"model": MODEL, "max_tokens": 3500, "temperature": 0.2, "chat_template_kwargs": {"enable_thinking": False}, "messages": [{"role": "system", "content": WP_SYS if source else SYS}, {"role": "user", "content": (f'Write the article about: "{topic}". SOURCE TEXT:\n{source[:12000]}' if source else f'Write the article about: "{topic}". Context in the knowledge tree: {ctx}.')}]}
    if built: body.update(messages=built["messages"], temperature=built["temperature"], max_tokens=built["max_tokens"])
    for v in range(4):
        if time.time() < COOL[0]: pause(COOL[0] - time.time())
        if stopped(): return None
        try:
            r = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + token()})
            ch = json.load(urllib.request.urlopen(r, timeout=150))["choices"][0]
            if ch.get("finish_reason") == "length": log(f"abgeschnitten {topic}"); return None
            return ch["message"]["content"].strip()
        except urllib.error.HTTPError as e:
            log(f"err {topic}: HTTP {e.code}")
            if e.code in (400, 401, 403): STOP.set(); return None
            if e.code in (429, 503):
                try: wait = min(600, int(e.headers.get("Retry-After") or 0))
                except ValueError: wait = 0
                cooldown(max(wait, 20 * 2 ** v))   # 20, 40, 80, 160 s fuer ALLE Worker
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
def one(w, prompt_set="v2", with_slides=False):
    src = built = None
    if w.get("source"):
        try: src, rev = wp_extract(w["source"]["wikipedia"]); w["source"]["revid"] = rev
        except Exception as e: log(f"wikipedia {w['id']}: {str(e)[:60]}"); return w["id"], None
        if len(src) < 1500: return w["id"], "gate_failed"
    if prompt_set == "v3" and not src:
        import alex_prompts as P; built = P.build_write(w)
    txt = ask(w["title"], " > ".join(w["path"]), src, built)
    if not txt: return w["id"], None
    rel = re.search(r"^Related:\s*(.+)$", txt, re.M); body = re.sub(r"^Related:.*$", "", txt, flags=re.M).strip()
    prob = gate(body, w["domain"])
    if src and overlap(body, src) > 0.12: prob.append('zu nah am Quelltext (8-Gramm-Ueberlappung %.0f%%)' % (100 * overlap(body, src)))
    d = WORKS / slug(w["domain"]); d.mkdir(parents=True, exist_ok=True)
    rec = dict(id=w["id"], title=w["title"], path=w["path"], tier=w["tier"], markdown=body, related=[x.strip() for x in rel.group(1).split("|")] if rel else [],
               ai_generated=True, source=w.get('source'), model=MODEL, prompt_version=built["version"] if built else PROMPT_VERSION, created=time.strftime("%F %T"), gate_problems=prob)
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
    with lock("run"): _run(a)
def pick(cat, a):
    t = [w for w in cat if w["status"] == "planned" and (not a.domain or w["domain"] == a.domain) and (not a.priority or w.get("priority") == a.priority) and (not a.type or w.get("type") == a.type)]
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
    print(f"Trockenlauf: {len(todo)} Themen, Prompt-Satz {a.prompt_set}, im Mittel {n // max(1, len(todo))} Zeichen je Prompt, kein Aufruf")
    for w in todo[:15]: print("  P%s %-18s %-9s %s" % (w.get("priority", "-"), w.get("type", "-"), w["tier"], w["title"]))
def _run(a):
    cat = load_catalog(); todo = pick(cat, a)
    by = {w["id"]: w for w in cat}; fails = 0
    if a.with_slides: a.workers = 1   # Folien-Aufruf immer einzeln, nie parallel
    log(f"run: {len(todo)} Themen, prompt-set {a.prompt_set}, with-slides {a.with_slides}")
    with cf.ThreadPoolExecutor(max(1, min(MAX_WORKERS, a.workers))) as ex:
        for n, (i, st) in enumerate(ex.map(lambda w: one(w, a.prompt_set, a.with_slides), todo), 1):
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
    a = ap.parse_args(); {"init": init, "status": status, "regate": regate}.get(a.cmd, lambda: run(a))() if a.cmd != "run" else run(a)
