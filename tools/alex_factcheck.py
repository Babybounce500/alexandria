# -*- coding: utf-8 -*-
"""Alexandria Faktenpruefung mit Websuche (Gemini flash-lite + Google-Suche ueber den Proxy glow-up-gemini).
  py -3 tools/alex_factcheck.py run [--domain artificial-intelligence] [--limit N] [--claims 8] [--workers 2]
  py -3 tools/alex_factcheck.py report [--domain D]
Eingabe:  reviewed/<domain>/<id>.json (nur tier normal). Ausgabe: factcheck/<domain>/<id>.json (idempotent, vorhandene werden uebersprungen).
Ablauf:   1) Gemini zieht aus dem Artikeltext die pruefbaren Einzelbehauptungen (Jahre, Namen, Orte, Zahlen) -> 2) je Behauptung Websuche mit Signal
          CONFIRMED / CONTRADICTED / PARTLY / NOT_FOUND + Quellen (Google-Weiterleitungslinks, Domain als Titel).
Wichtig:  Das Signal ist VORLAEUFIG (Suchmodell). Pruefer ist Sonnet/Master: CONTRADICTED/PARTLY/NOT_FOUND werden dort gegengeprueft.
          Es gehen nur oeffentliche Artikeltexte/Behauptungen an den Proxy. Schluessel wie alex_run.py (ALEX_API_KEY / ALEX_KEY_FILE), wird nie ausgegeben."""
import argparse, concurrent.futures as cf, json, os, pathlib, re, sys, time, urllib.request
R = pathlib.Path(__file__).resolve().parent.parent
REV = R / "reviewed"; OUT = R / "factcheck"
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A   # key lookup shared with the queue runner: ALEX_API_KEY, ALEX_KEY_FILE, legacy file
# Native Gemini generateContent endpoint (not OpenAI-compatible, optional step). Override with ALEX_FACTCHECK_URL.
GEMINI = os.environ.get("ALEX_FACTCHECK_URL", "https://glow-up-gemini.replit.app/gemini/models/gemini-flash-lite-latest/generateContent")


def gem(prompt, search=False, max_out=2000):
    tok = A.token()
    body = {"contents": [{"role": "user", "parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.1, "maxOutputTokens": max_out}}
    if search:
        body["tools"] = [{"google_search": {}}]
    for v in range(4):
        try:
            rq = urllib.request.Request(GEMINI, json.dumps(body).encode(), {"Content-Type": "application/json", "Authorization": "Bearer " + tok, "User-Agent": "course-en/1.0"})
            c = json.loads(urllib.request.urlopen(rq, timeout=120).read())["candidates"][0]
            text = "".join(p.get("text", "") for p in c["content"]["parts"]).strip()
            qs = []; seen = set()
            for g in c.get("groundingMetadata", {}).get("groundingChunks", []):
                w = g.get("web") or {}
                if w.get("uri") and w["uri"] not in seen:
                    seen.add(w["uri"]); qs.append({"title": w.get("title", ""), "url": w["uri"]})
            return text, qs
        except Exception:
            time.sleep(6 * (v + 1))
    return "", []


def extract_claims(title, md, n):
    p = (f'Article "{title}". List the {n} most important concrete, independently checkable factual claims in it (years, names of people or works, places, numbers, '
         "who invented/discovered what, definitions that could be wrong). Skip vague or opinion statements. Each claim must be a complete, self-contained sentence "
         f"(include the subject). Reply with ONLY a JSON array of {n} strings.\n\nARTICLE:\n{md[:9000]}")
    t, _ = gem(p, False, 1500)
    try:
        arr = json.JSONDecoder().raw_decode(t[t.index("["):])[0]
        return [str(x) for x in arr][:n]
    except Exception:
        return []


def check(claim, title):
    p = (f'Topic: {title}. Use web search to verify this claim: "{claim}"\n'
         "Reply in this exact format:\nVERDICT: CONFIRMED | CONTRADICTED | PARTLY | NOT_FOUND\nFACT: one or two sentences with the correct, sourced fact (name the exact year/name/number found).")
    t, qs = gem(p, True, 700)
    m = re.search(r"VERDICT:\s*(CONFIRMED|CONTRADICTED|PARTLY|NOT_FOUND)", t, re.I)
    f = re.search(r"FACT:\s*(.+)", t, re.S)
    return {"claim": claim, "signal": m.group(1).upper() if m else "NOT_FOUND", "fact": (f.group(1).strip() if f else t)[:600], "sources": qs[:4]}


def one(path):
    rec = json.loads(path.read_text(encoding="utf-8")); dom = path.parent.name
    out = OUT / dom / path.name
    if out.exists() or rec.get("tier") != "normal":
        return None
    claims = extract_claims(rec["title"], rec["markdown"], ARGS.claims)
    res = [check(c, rec["title"]) for c in claims]
    out.parent.mkdir(parents=True, exist_ok=True)
    cnt = {}
    for r in res: cnt[r["signal"]] = cnt.get(r["signal"], 0) + 1
    out.write_text(json.dumps({"id": rec["id"], "title": rec["title"], "checked": time.strftime("%F %T"), "tool": "gemini-flash-lite+google-search (vorlaeufig; Pruefer Sonnet/Master)",
                               "counts": cnt, "claims": res}, ensure_ascii=False, indent=1), encoding="utf-8")
    return rec["id"], cnt


def run():
    files = sorted(p for p in REV.glob("*/*.json") if not ARGS.domain or p.parent.name == ARGS.domain)[: ARGS.limit]
    with cf.ThreadPoolExecutor(ARGS.workers) as ex:
        for r in ex.map(one, files):
            if r: print(r[0], r[1], flush=True)


def report():
    tot = {}; bad = []
    for p in sorted(OUT.glob("*/*.json")):
        if ARGS.domain and p.parent.name != ARGS.domain: continue
        d = json.loads(p.read_text(encoding="utf-8"))
        for k, v in d["counts"].items(): tot[k] = tot.get(k, 0) + v
        n = d["counts"].get("CONTRADICTED", 0) + d["counts"].get("PARTLY", 0)
        if n: bad.append((n, d["id"]))
    print("Signale gesamt:", tot); print("Artikel mit Widerspruch/teilweise:", len(bad))
    for n, i in sorted(bad, reverse=True)[:15]: print(" ", n, i)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("cmd", choices=["run", "report"]); ap.add_argument("--domain"); ap.add_argument("--limit", type=int, default=10**9)
    ap.add_argument("--claims", type=int, default=8); ap.add_argument("--workers", type=int, default=2)
    ARGS = ap.parse_args(); run() if ARGS.cmd == "run" else report()
