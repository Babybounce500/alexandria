# -*- coding: utf-8 -*-
"""Alexandria Queue-Runner (idempotent, wiederaufnehmbar). Nemotron schreibt ENTWUERFE, Gates pruefen nur mechanisch, Menschen/Master pruefen inhaltlich.
  py -3 tools/alex_run.py init                      # catalog.json aus tools/taxonomy.js bauen (bestehende Stati bleiben)
  py -3 tools/alex_run.py run [--limit N] [--domain "Middle Ages"] [--workers 2]
  py -3 tools/alex_run.py status
Statuswahrheit: catalog.json. Ausgabe: works/<domain>/<id>.json (+ .md). Stati: planned -> drafted | gate_failed -> reviewed -> approved -> published.
Regeln: nur Thementitel gehen an das Modell (oeffentliches Allgemeinwissen); keine Schluessel im Repo (Token aus Benutzerordner)."""
import argparse, concurrent.futures as cf, json, os, pathlib, re, subprocess, sys, tempfile, time, urllib.request
R = pathlib.Path(__file__).resolve().parent.parent; CAT = R / "catalog.json"; WORKS = R / "works"; LOG = R / "run.log"
URL = os.environ.get("ALEX_URL", "https://glow-up-gemini.replit.app/v1/chat/completions")
MODEL = os.environ.get("ALEX_MODEL", "nvidia/nemotron-3.5-super-vl-120b-a12b")
PROMPT_VERSION = "v1"
SENSITIVE = {"Catholicism", "Religions and Philosophy", "Law and Politics", "Medicine and Health", "Economics, Finance, Business"}
SYS = ("You are an encyclopedia author. Write a Wikipedia-style article draft in English, neutral and factual, from your own knowledge. "
       "Rules: never invent sources, citations, quotes, URLs, statistics or exact figures; if unsure about a fact, number or date, leave it out or put [VERIFY] right after it. "
       "No citation numbers, no links. Structure: a lead paragraph (2-4 sentences), then 4 to 7 sections with '## ' headings that fit the topic. "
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
def ask(topic, ctx):
    body = {"model": MODEL, "max_tokens": 3500, "temperature": 0.2, "messages": [{"role": "system", "content": SYS}, {"role": "user", "content": f'Write the article about: "{topic}". Context in the knowledge tree: {ctx}.'}]}
    for v in range(4):
        try:
            r = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + token()})
            return json.load(urllib.request.urlopen(r, timeout=150))["choices"][0]["message"]["content"].strip()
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
    if re.search(r"\bas an ai\b|language model", txt, re.I): p.append("KI-Selbstbezug")
    lines = [l for l in txt.splitlines() if len(l) > 40]
    if len(lines) != len(set(lines)): p.append("doppelte Zeilen")
    return p
def one(w):
    txt = ask(w["title"], " > ".join(w["path"]))
    if not txt: return w["id"], None
    rel = re.search(r"^Related:\s*(.+)$", txt, re.M); body = re.sub(r"^Related:.*$", "", txt, flags=re.M).strip()
    prob = gate(body); d = WORKS / slug(w["domain"]); d.mkdir(parents=True, exist_ok=True)
    rec = dict(id=w["id"], title=w["title"], path=w["path"], tier=w["tier"], markdown=body, related=[x.strip() for x in rel.group(1).split("|")] if rel else [],
               ai_generated=True, model=MODEL, prompt_version=PROMPT_VERSION, created=time.strftime("%F %T"), gate_problems=prob)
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
            if fails >= 5: log("5 Fehler in Folge, Abbruch (Dienst pruefen)"); break
def status():
    from collections import Counter
    c = load_catalog(); print(len(c), dict(Counter(w["status"] for w in c))); print(dict(Counter(w["tier"] for w in c)))
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("cmd", choices=["init", "run", "status"]); ap.add_argument("--limit", type=int, default=10**9); ap.add_argument("--domain"); ap.add_argument("--workers", type=int, default=2)
    a = ap.parse_args(); {"init": init, "status": status}.get(a.cmd, lambda: run(a))() if a.cmd != "run" else run(a)
