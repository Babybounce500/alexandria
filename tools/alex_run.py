# -*- coding: utf-8 -*-
"""Alexandria Queue-Runner (idempotent, wiederaufnehmbar). Nemotron schreibt ENTWUERFE, Gates pruefen nur mechanisch, Menschen/Master pruefen inhaltlich.
  py -3 tools/alex_run.py init                      # catalog.json aus tools/taxonomy.js bauen (bestehende Stati bleiben)
  py -3 tools/alex_run.py run [--limit N] [--domain "Middle Ages"] [--workers 2]
  py -3 tools/alex_run.py status
Statuswahrheit: catalog.json. Ausgabe: works/<domain>/<id>.json (+ .md). Stati: planned -> drafted | gate_failed -> reviewed -> approved -> published.
Regeln: nur Thementitel gehen an das Modell (oeffentliches Allgemeinwissen); keine Schluessel im Repo (Token aus Benutzerordner)."""
import urllib.error, argparse, concurrent.futures as cf, json, os, pathlib, re, subprocess, sys, tempfile, time, urllib.request
R = pathlib.Path(__file__).resolve().parent.parent; CAT = R / "catalog.json"; WORKS = R / "works"; LOG = R / "run.log"
URL = os.environ.get("ALEX_URL", "https://glow-up-gemini.replit.app/v1/chat/completions")
MODEL = os.environ.get("ALEX_MODEL", "nvidia/nemotron-3.5-super-vl-120b-a12b")
PROMPT_VERSION = "v2"
import threading
STOP = threading.Event()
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
def ask(topic, ctx, source=None):
    body = {"model": MODEL, "max_tokens": 3500, "temperature": 0.2, "chat_template_kwargs": {"enable_thinking": False}, "messages": [{"role": "system", "content": WP_SYS if source else SYS}, {"role": "user", "content": (f'Write the article about: "{topic}". SOURCE TEXT:\n{source[:12000]}' if source else f'Write the article about: "{topic}". Context in the knowledge tree: {ctx}.')}]}
    for v in range(4):
        if STOP.is_set(): return None
        try:
            r = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + token()})
            ch = json.load(urllib.request.urlopen(r, timeout=150))["choices"][0]
            if ch.get("finish_reason") == "length": log(f"abgeschnitten {topic}"); return None
            return ch["message"]["content"].strip()
        except urllib.error.HTTPError as e:
            log(f"err {topic}: HTTP {e.code}")
            if e.code in (400, 401, 403): STOP.set(); return None
            time.sleep(15 * (v + 1) if e.code in (429, 503) else 8 * (v + 1))
        except Exception as e:
            log(f"err {topic}: {str(e)[:80]}"); time.sleep(8 * (v + 1))
    return None
def gate(txt):
    p = []; w = len(txt.split())
    if w < 350: p.append(f"zu kurz ({w})")
    if w > 1500: p.append(f"zu lang ({w})")
    if len(re.findall(r"^## ", txt, re.M)) < 3: p.append("<3 Abschnitte")
    if re.search(r"https?://|www\.", txt): p.append("URL")
    if re.search(r"\[\d+\]", txt): p.append("Zitatnummern")
    if len(re.findall(r"\[VERIFY\]", txt)) > 8: p.append(">8 [VERIFY]")
    if re.search(r"\bas an ai\b|\bas a language model\b|\bi am an? (ai|language model)\b|\bmy training\b", txt, re.I): p.append("KI-Selbstbezug")
    lines = [l for l in txt.splitlines() if len(l) > 40]
    if len(lines) != len(set(lines)): p.append("doppelte Zeilen")
    return p
def overlap(a, b, n=8):
    wa = a.lower().split(); wb = b.lower().split()
    g = {" ".join(wb[i:i + n]) for i in range(len(wb) - n + 1)}
    return sum(1 for i in range(len(wa) - n + 1) if " ".join(wa[i:i + n]) in g) / max(1, len(wa) - n + 1)
def one(w):
    src = None
    if w.get("source"):
        try: src, rev = wp_extract(w["source"]["wikipedia"]); w["source"]["revid"] = rev
        except Exception as e: log(f"wikipedia {w['id']}: {str(e)[:60]}"); return w["id"], None
        if len(src) < 1500: return w["id"], "gate_failed"
    txt = ask(w["title"], " > ".join(w["path"]), src)
    if not txt: return w["id"], None
    rel = re.search(r"^Related:\s*(.+)$", txt, re.M); body = re.sub(r"^Related:.*$", "", txt, flags=re.M).strip()
    prob = gate(body)
    if src and overlap(body, src) > 0.12: prob.append('zu nah am Quelltext (8-Gramm-Ueberlappung %.0f%%)' % (100 * overlap(body, src)))
    d = WORKS / slug(w["domain"]); d.mkdir(parents=True, exist_ok=True)
    rec = dict(id=w["id"], title=w["title"], path=w["path"], tier=w["tier"], markdown=body, related=[x.strip() for x in rel.group(1).split("|")] if rel else [],
               ai_generated=True, source=w.get('source'), model=MODEL, prompt_version=PROMPT_VERSION, created=time.strftime("%F %T"), gate_problems=prob)
    (d / (w["id"] + ".json")).write_text(json.dumps(rec, ensure_ascii=False, indent=1), encoding="utf-8")
    return w["id"], ("gate_failed" if prob else "drafted")
def run(a):
    cat = load_catalog(); todo = [w for w in cat if w["status"] == "planned" and (not a.domain or w["domain"] == a.domain)][: a.limit]
    by = {w["id"]: w for w in cat}; fails = 0
    with cf.ThreadPoolExecutor(a.workers) as ex:
        for n, (i, st) in enumerate(ex.map(one, todo), 1):
            if st is None: fails += 1; log("keine Antwort " + i)
            else: by[i]["status"] = st; fails = 0
            save_catalog(cat); log(f"{n}/{len(todo)} {i}: {st}")
            if fails >= 5: STOP.set(); log("5 Fehler in Folge, Abbruch (Dienst pruefen)"); ex.shutdown(wait=False, cancel_futures=True); break
def regate():
    cat = load_catalog(); by = {w["id"]: w for w in cat}; n = 0
    for f in WORKS.glob("*/*.json"):
        rec = json.loads(f.read_text(encoding="utf-8")); w = by.get(rec["id"])
        if not w or w["status"] not in ("gate_failed", "drafted"): continue
        rec["gate_problems"] = gate(rec["markdown"]); st = "gate_failed" if rec["gate_problems"] else "drafted"
        if st != w["status"]: w["status"] = st; n += 1
        f.write_text(json.dumps(rec, ensure_ascii=False, indent=1), encoding="utf-8")
    save_catalog(cat); print("Status geaendert:", n)
def status():
    from collections import Counter
    c = load_catalog(); print(len(c), dict(Counter(w["status"] for w in c))); print(dict(Counter(w["tier"] for w in c)))
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("cmd", choices=["init", "run", "status", "regate"]); ap.add_argument("--limit", type=int, default=10**9); ap.add_argument("--domain"); ap.add_argument("--workers", type=int, default=2)
    a = ap.parse_args(); {"init": init, "status": status, "regate": regate}.get(a.cmd, lambda: run(a))() if a.cmd != "run" else run(a)
