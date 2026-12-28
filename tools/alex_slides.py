# -*- coding: utf-8 -*-
"""Alexandria Lehr-Folien: Aufruf 2 des Fliessbands (Stufe 'slides', direkt nach 'write'). Schema: docs/SLIDES.md
Nemotron bekommt den FERTIGEN Artikeltext komplett im User-Prompt und liefert je Abschnitt (## Ueberschrift) eine Folie
plus Key Facts, Quiz und Zusammenfassung als JSON. Maschinelle Validierung nach jedem Ergebnis; 2 Neuversuche; sonst
deterministischer Rueckfall 'auto' (ohne Modell). Ausgabe: web/slides/<id>.json (+ .js fuer file://). Nie parallel.
  py tools/alex_slides.py one --id middle-ages-al-jazari [--out DIR] [--md-file F] [--no-model]
  py tools/alex_slides.py --all --resume [--limit N] [--domain D]      # Batch (Fortschritt work/slides_progress.json), Abbruch/Fortsetzen
  py tools/alex_slides.py status | estimate | validate --id ID
Notbremse: work/STOP. Katalog wird NIE veraendert; offene Folien stehen in work/slides_pending.json."""
import argparse, json, os, pathlib, re, sys, time, urllib.error, urllib.request
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A
R = A.R; WEB = R / "web"; WORK = R / "work"
PROGRESS = WORK / "slides_progress.json"; PENDING = WORK / "slides_pending.json"
TYPES = {"keyfacts", "timeline", "bullets", "definition", "compare", "process", "callout", "list", "quiz", "summary"}
SPELLED = "one two three four five six seven eight nine ten eleven twelve".split()
MAXW = 25   # Folientext: hoechstens 25 Woerter je Punkt
TEXT_LIMITS = dict(hook=30, bullet=25, point=25, step=25, what=25, text=40, answer=40, question=40, label=14, term=8)

# ---------- Artikel laden ----------
def load_article(i, md_file=None):
    """-> (title, markdown). Reihenfolge: --md-file, fixed, reviewed, works, web/a."""
    if md_file:
        d = json.loads(pathlib.Path(md_file).read_text(encoding="utf-8")) if str(md_file).endswith(".json") else {"markdown": pathlib.Path(md_file).read_text(encoding="utf-8"), "title": i}
        return d.get("title") or i, d.get("markdown") or d.get("md")
    for base in ("fixed", "reviewed", "works"):
        for f in (R / base).glob(f"*/{i}.json"):
            d = json.loads(f.read_text(encoding="utf-8")); return d["title"], d.get("markdown") or d.get("md")
    f = WEB / "a" / f"{i}.json"
    if f.exists(): d = json.loads(f.read_text(encoding="utf-8")); return d["t"], d["md"]
    raise FileNotFoundError(i)
def sections(md):
    """## -Ueberschriften ohne 'Related'/'See also' (Reihenfolge wie im Artikel)."""
    out = []
    for m in re.finditer(r"^##\s+(.*?)\s*#*\s*$", md, re.M):
        t = re.sub(r"[*_`]", "", m.group(1)).strip()
        if re.match(r"^(see also|related|siehe auch)", t, re.I): continue
        out.append(t)
    return out
def body_of(md): return re.sub(r"^Related:.*$", "", md, flags=re.M).strip()

# ---------- Text-Helfer ----------
def wc(s): return len(re.findall(r"\S+", s or ""))
def clip(s, n):
    w = s.split()
    if len(w) <= n: return re.sub(r"[.\s]+$", "", s)
    c = " ".join(w[:n]); k = max(c.rfind(","), c.rfind(";"))
    if k > len(c) * 0.6: c = c[:k]
    return re.sub(r"[,;:\s]+$", "", c) + "\u2026"
def plain(s): return re.sub(r"[*_`]", "", re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s))
ABBR = re.compile(r"\b(c|ca|St|Dr|Mr|Mrs|vs|No|approx|Jr|Sr|al|fl|b|d|r|ed)\.$|\b[A-Z]\.$")
def sentences(text):
    out = []
    for s in re.findall(r"(?:[^.!?]|[.!?](?=\S))+(?:[.!?]+(?=\s|$))?", text):
        s = s.strip()
        if not s: continue
        if out and ABBR.search(out[-1]): out[-1] += " " + s
        else: out.append(s)
    return out
def numtokens(s):
    """Zahlen wie im Text: 1,200 -> 1200; 3.5 bleibt 3.5."""
    return {m.replace(",", "") for m in re.findall(r"\d+(?:,\d{3})*(?:\.\d+)?", s)}

# ---------- Validierung ----------
def slide_strings(sj):
    """Alle Texte der Folien als Liste (Feld, Text)."""
    out = [("hook", sj.get("hook", ""))]
    for k, s in enumerate(sj.get("slides", [])):
        t = s.get("type"); p = f"s{k + 1}({t})"
        out.append((p + ".title", s.get("title", "")))
        out.append((p + ".narration", s.get("narration", "")))
        for f in s.get("facts", []) or []: out += [(p + ".value", f.get("value", "")), (p + ".label", f.get("label", ""))]
        for e in s.get("events", []) or []: out += [(p + ".when", e.get("when", "")), (p + ".what", e.get("what", ""))]
        for b in s.get("bullets", []) or []: out += [(p + ".term", b.get("term", "")), (p + ".bullet", b.get("text", ""))]
        if t == "definition": out += [(p + ".term", s.get("term", "")), (p + ".text", s.get("text", "")), (p + ".example", s.get("example", ""))]
        for c in s.get("columns", []) or []: out += [(p + ".head", c.get("head", ""))] + [(p + ".point", x) for x in c.get("points", [])]
        for x in s.get("steps", []) or []: out += [(p + ".head", x.get("head", "")), (p + ".step", x.get("text", ""))]
        if t == "callout": out.append((p + ".text", s.get("text", "")))
        for b in s.get("items", []) or []: out += [(p + ".label", b.get("label", "")), (p + ".text", b.get("text", ""))]
        if t == "quiz": out += [(p + ".question", s.get("question", "")), (p + ".answer", s.get("answer", ""))] + [(p + ".choice", c) for c in s.get("choices", [])]
        for x in s.get("points", []) or []: out.append((p + ".point", x))
    return [(a, str(b)) for a, b in out if b]

NARRATION_MIN, NARRATION_MAX = 25, 70

def _sentence_text(s):
    s = re.sub(r"\s+", " ", plain(str(s or ""))).strip()
    if not s or "[VERIFY]" in s: return ""
    return s if re.search(r"[.!?]+$", s) else s + "."

def _section_source(md, src):
    body = body_of(md)
    if not src: return body
    wanted = re.sub(r"\W+", " ", str(src).lower()).strip()
    active, out = False, []
    for line in body.splitlines():
        h = re.match(r"^#{2,4}\s+(.*?)\s*#*\s*$", line)
        if h:
            if active: break
            active = re.sub(r"\W+", " ", h.group(1).lower()).strip() == wanted
            continue
        if active: out.append(line)
    return "\n".join(out) if out else body

def _narration_from_sentences(parts):
    out, seen, n = [], set(), 0
    for raw in parts:
        s = _sentence_text(raw)
        if not s or s in seen: continue
        w = wc(s)
        if w > NARRATION_MAX or (n and n + w > NARRATION_MAX): continue
        out.append(s); seen.add(s); n += w
        if n >= NARRATION_MIN: break
    return " ".join(out), n

def fallback_narration(slide, title, md):
    """Deterministischer Sprechertext ohne neue Fakten, immer als ganze Saetze."""
    source = _section_source(md, slide.get("src"))
    parts = sentences(plain(source)) + [txt for _, txt in slide_strings({"slides": [slide]})]
    text, n = _narration_from_sentences(parts)
    if n >= NARRATION_MIN: return text
    lead = _sentence_text(clip(title or slide.get("title") or "This topic", 18) + " is presented in this slide.")
    candidates = [lead] + parts + [
        "The article provides the context for this point.",
        "The slide summarizes the relevant idea."
    ]
    text, n = _narration_from_sentences(candidates)
    if n >= NARRATION_MIN: return text
    return ("This slide presents the topic from the article. The text explains the main idea and gives the relevant context "
            "for understanding the subject in this encyclopedia.")

def ensure_narration(sj, title, md):
    """Ergaenzt nur fehlende narration-Felder; vorhandene Texte bleiben unveraendert."""
    for s in sj.get("slides", []) if isinstance(sj, dict) else []:
        if isinstance(s, dict) and (not isinstance(s.get("narration"), str) or not s["narration"].strip()):
            s["narration"] = fallback_narration(s, title, md)
    return sj

def validate(sj, md, title="", require_narration=False):
    """-> Liste von Problemen (leer = gueltig). Regeln: Schema, Laengen, Zahlen/Namen im Artikel, keine URLs/HTML, Abschnittsabdeckung."""
    P = []; art = md.lower(); artnum = numtokens(md)
    if not isinstance(sj, dict) or not isinstance(sj.get("slides"), list): return ["kein Objekt mit 'slides'"]
    sl = sj["slides"]
    if not sj.get("hook"): P.append("hook fehlt")
    if not 4 <= len(sl) <= 22: P.append(f"Folienzahl {len(sl)} (4 bis 22 erlaubt)")
    types = [s.get("type") for s in sl if isinstance(s, dict)]
    for t in types:
        if t not in TYPES: P.append(f"unbekannter Typ {t}")
    for t, lo in (("quiz", 1), ("summary", 1)):
        if types.count(t) < lo: P.append(f"Folie '{t}' fehlt")
    for k, s in enumerate(sl):
        if not isinstance(s, dict): P.append(f"s{k + 1} kein Objekt"); continue
        t = s.get("type"); n = lambda key: len(s.get(key) or [])
        if t == "keyfacts" and not 3 <= n("facts") <= 6: P.append(f"s{k + 1} keyfacts: 3-6 facts")
        if t == "timeline" and not 3 <= n("events") <= 7: P.append(f"s{k + 1} timeline: 3-7 events")
        if t == "bullets" and not 1 <= n("bullets") <= 4: P.append(f"s{k + 1} bullets: 1-4")
        if t == "compare" and not 2 <= n("columns") <= 3: P.append(f"s{k + 1} compare: 2-3 columns")
        if t == "process" and not 2 <= n("steps") <= 7: P.append(f"s{k + 1} process: 2-7 steps")
        if t == "summary" and n("points") != 3: P.append(f"s{k + 1} summary: genau 3 points")
        if t in ("callout", "quiz", "definition") and not (s.get("text") or s.get("question") or s.get("term")): P.append(f"s{k + 1} {t}: leer")
        if t == "quiz" and not s.get("answer"): P.append(f"s{k + 1} quiz: answer fehlt")
        nar = s.get("narration")
        if nar is not None and not isinstance(nar, str): P.append(f"s{k + 1} narration: kein Text")
        elif isinstance(nar, str) and not 25 <= wc(nar) <= 70: P.append(f"s{k + 1} narration: {wc(nar)} Woerter (25 bis 70 erwartet)")
        elif nar is None and require_narration: P.append(f"s{k + 1} narration fehlt")
    secs = sections(md); srcs = [re.sub(r"\W+", " ", str(s.get("src", "")).lower()).strip() for s in sl if isinstance(s, dict)]
    for h in secs:
        hn = re.sub(r"\W+", " ", h.lower()).strip()
        if not any(x and (x == hn or x in hn or hn in x) for x in srcs): P.append(f"Abschnitt ohne Folie: {h} (src muss die Abschnittsueberschrift sein)")
    for f, txt in slide_strings(sj):
        if re.search(r"https?://|www\.|<[a-z/][^>]*>|\[\d+\]|\[VERIFY\]", txt, re.I): P.append(f"{f}: URL/HTML/Zitatnummer"); continue
        field = f.split(".")[-1]
        lim = {"hook": 30, "bullet": 25, "point": 25, "step": 25, "what": 25, "text": 40, "answer": 40, "question": 40, "label": 14, "choice": 25, "example": 30, "title": 12, "term": 8, "head": 8, "value": 8}.get(field)
        if lim and wc(txt) > lim: P.append(f"{f}: {wc(txt)} Woerter (max {lim})")
        for z in numtokens(txt):
            if z not in artnum and not (z.isdigit() and 1 <= int(z) <= 12 and SPELLED[int(z) - 1] in art.split()): P.append(f"{f}: Zahl {z} steht nicht im Artikel")
        # Eigennamen: Grossgeschriebene Woerter mitten im Satz muessen (ohne Gross/Klein) im Artikel vorkommen
        if field in ("title",) and f.startswith("s"): pass
        words = re.findall(r"[\w'\u2019-]+", txt)
        for j, w in enumerate(words):
            w = re.sub(r"['\u2019]s$", "", w)
            if j and w[0].isupper() and not w.isdigit() and len(w) > 2 and w.lower() not in art and not re.match(r"^(The|And|Of)$", w):
                P.append(f"{f}: Name/Wort '{w}' steht nicht im Artikel")
    seen = set(); out = []
    for p in P:
        if p not in seen: seen.add(p); out.append(p)
    return out

# ---------- Rueckfall 'auto' (ohne Modell; Spiegel von autoSlides in web/app.js) ----------
NUM_RE = re.compile(r"\b\d{1,3}(?:,\d{3})+\b|\b\d+(?:\.\d+)?(?:\s?(?:%|percent|km|kilometres|kilometers|m|metres|meters|kg|tons|tonnes|miles|years|days|centuries|devices|soldiers|men|people))\b|\b\d{2,}\b")
NOTERM = set("The A An In It He She They His Her This These Its During After Before By As For With At On Some Many Most Although While However Today Later Both One Two Three There Their Such When From Over Under Despite Unlike".split())
def term_of(s):
    for m in re.finditer(r"\b[A-Z][\w'\u2019-]+(?:\s+(?:of|the|de|al-|bin|ibn|and)?\s*[A-Z][\w'\u2019-]+)*", s):
        if m.group(0).split(" ")[0] not in NOTERM or (" " in m.group(0) and m.start() > 0): return re.sub(r"^(The|A|An)\s+", "", m.group(0))
    m = NUM_RE.search(s)
    if m: return m.group(0)
    ws = sorted([w for w in re.split(r"[^\w'-]+", s) if len(w) >= 7], key=len, reverse=True)
    return ws[0] if ws else ""
def auto_slides(title, md):
    secs = []; cur = {"title": "", "p": []}
    for l in body_of(md).replace("\r", "").split("\n"):
        h = re.match(r"^#{2,4}\s+(.*?)\s*#*\s*$", l)
        if h:
            if cur["p"] or cur["title"]: secs.append(cur)
            cur = {"title": plain(h.group(1)), "p": []}; continue
        if not l.strip() or re.match(r"^\s*(\||```|---|\*\*\*)", l): continue
        cur["p"].append(plain(re.sub(r"^\s*([-*+]|\d+\.)\s+", "", l)).strip())
    secs.append(cur)
    secs = [s for s in secs if s["p"] and not re.match(r"^(see also|related|siehe auch)", s["title"], re.I)]
    allx = [(t, si, s["title"]) for si, s in enumerate(secs) for t in sentences(" ".join(s["p"]))]
    first = allx[0][0] if allx else title; slides = []; hook = clip(first, 30)
    facts = []; seen = set()
    for t, _, _ in allx:
        if len(facts) >= 5: break
        m = NUM_RE.search(t) or re.search(r"\b\d{3,4}(?:\s?(?:BC|BCE|AD|CE))?\b", t)
        if m and m.group(0) not in seen:
            seen.add(m.group(0)); pre = t[:m.start()].split()[-4:]; post = t[m.end():].split()[:5]
            lab = re.sub(r"[.,;:\s]+$", "", " ".join(pre + post)).strip()
            if lab: facts.append({"value": m.group(0).strip(), "label": clip(lab, 9)})
    if facts and len(facts) < 3 and allx:
        nm = term_of(" ".join(x[0] for x in allx[:3]))
        if nm and nm not in seen: facts.append({"value": nm, "label": "Key term in the text"})
    if len(facts) >= 3: slides.append({"type": "keyfacts", "title": "At a glance", "facts": facts[:6]})
    if allx: slides.append({"type": "definition", "title": "What is it?", "term": title, "text": clip(first, 32), "src": secs[0]["title"] if secs else ""})
    ev = []; ys = set()
    for t, _, _ in allx:
        m = re.search(r"\b(\d{3,4})(\s?(?:BC|BCE|AD|CE))?\b", t)
        if not m: continue
        n = int(m.group(1))
        if not m.group(2) and (n < 1000 or n > 2100): continue
        if m.group(0) in ys: continue
        ys.add(m.group(0)); ev.append({"when": m.group(0).strip(), "what": clip(t, 18)})
    if len(ev) >= 3: slides.append({"type": "timeline", "title": "Timeline", "events": ev[:6]})
    for s in secs:
        ss = [x for x in sentences(" ".join(s["p"])) if wc(x) >= 5]
        if len(ss) >= 2: slides.append({"type": "bullets", "title": s["title"] or "Introduction", "bullets": [{"term": term_of(clip(x, 22)), "text": clip(x, 22)} for x in ss[:4]], "src": s["title"]})
        elif ss: slides.append({"type": "callout", "variant": "remember", "text": clip(ss[0], 30), "src": s["title"]})
    for t, si, st in allx:
        m = re.search(r"\b(\d{4})\b", t)
        if m and wc(t) <= 40 and si > 0:
            slides.append({"type": "quiz", "question": "Fill in the blank: " + t.replace(m.group(0), "____", 1), "answer": m.group(0) + " - " + clip(t, 30), "src": st}); break
    sm = []; used = set()
    for s in secs:
        ss = sentences(" ".join(s["p"]))
        if ss and len(sm) < 3 and wc(ss[0]) >= 5 and ss[0] not in used: used.add(ss[0]); sm.append(clip(ss[0], 22))
    if len(sm) >= 2: slides.append({"type": "summary", "title": "Take away", "points": sm})
    return ensure_narration({"hook": hook, "slides": slides}, title, md)

# ---------- Modellaufruf (Aufruf 2) ----------
def system_prompt():
    import alex_prompts as P
    return P.text("system-slides")
def user_prompt(title, md, problems=None):
    secs = sections(md)
    u = (f'ARTICLE TITLE: "{title}"\nSECTIONS (one slide each, copy the heading exactly into "src"): ' + " | ".join(secs) + "\n\nARTICLE TEXT (complete, this is your only source):\n<<<\n" + body_of(md) + "\n>>>\n\nReturn the JSON object now.")
    if problems: u += "\n\nYour previous answer failed these automatic checks, fix them all and return the complete corrected JSON:\n- " + "\n- ".join(problems[:14])
    return u
def parse_json(txt):
    t = txt.strip(); t = re.sub(r"^```(?:json)?\s*|\s*```$", "", t, flags=re.S)
    a, b = t.find("{"), t.rfind("}")
    if a < 0 or b < a: raise ValueError("kein JSON-Objekt")
    return json.loads(t[a:b + 1])
LIMITS = {"facts": 6, "events": 7, "bullets": 4, "columns": 3, "points": 4, "steps": 7, "items": 8, "choices": 4}
def sanitize(sj):
    """Ueberlange Listen kuerzen statt verwerfen (mechanisch, ohne Inhalt zu aendern); Summary bleibt bei genau 3."""
    for s in sj.get("slides", []) if isinstance(sj, dict) else []:
        if not isinstance(s, dict): continue
        if s.get("type") == "bullets" and not s.get("bullets"):   # Alias: items/points/list, auch als reine Strings
            alt = s.get("items") or s.get("points") or s.get("list") or s.get("content")
            if isinstance(alt, list): s["bullets"] = [{"term": "", "text": x} if isinstance(x, str) else x for x in alt if x]
        if isinstance(s.get("bullets"), list): s["bullets"] = [{"term": "", "text": x} if isinstance(x, str) else x for x in s["bullets"] if x]
        for k, n in LIMITS.items():
            if isinstance(s.get(k), list) and not (k == "points" and s.get("type") == "summary"): s[k] = s[k][:n]
        if s.get("type") == "summary" and isinstance(s.get("points"), list): s["points"] = s["points"][:3]
        for c in s.get("columns", []) if isinstance(s.get("columns"), list) else []:
            if isinstance(c, dict) and isinstance(c.get("points"), list): c["points"] = c["points"][:4]
    return sj
def call(title, md, problems=None):
    """Ein Aufruf; None bei Abbruch/Fehler. 429/503: Pause nach Retry-After bzw. 20/40/80/160 s (bis 4 Versuche)."""
    body = {"model": A.MODEL, "max_tokens": 5000, "temperature": 0.2, "chat_template_kwargs": {"enable_thinking": False},
            "messages": [{"role": "system", "content": system_prompt()}, {"role": "user", "content": user_prompt(title, md, problems)}]}
    if A.NO_TEMPLATE: body.pop("chat_template_kwargs", None)   # ALEX_NO_TEMPLATE_KWARGS=1 (non-Nemotron models)
    for v in range(4):
        if time.time() < A.COOL[0]: A.pause(A.COOL[0] - time.time())
        if A.stopped(): return None
        try:
            r = urllib.request.Request(A.URL, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + A.token()})
            ch = json.load(urllib.request.urlopen(r, timeout=200))["choices"][0]
            if ch.get("finish_reason") == "length": A.log(f"slides abgeschnitten {title}"); return None
            c = ch["message"]["content"]
            return c if isinstance(c, str) else None   # nur String-Content
        except urllib.error.HTTPError as e:
            A.log(f"slides err {title}: HTTP {e.code}")
            if e.code in (400, 401, 403): A.STOP.set(); return None
            if e.code in (429, 503):
                try: wait = min(600, int(e.headers.get("Retry-After") or 0))
                except ValueError: wait = 0
                A.cooldown(max(wait, 20 * 2 ** v))
            else: A.pause(8 * (v + 1))
        except Exception as e:
            A.log(f"slides err {title}: {str(e)[:80]}"); A.pause(8 * (v + 1))
    return None
def generate(i, title, md, use_model=True, tries=int(os.environ.get("ALEX_SLIDES_TRIES", "3"))):
    """-> (sj, info). info: mode ai|auto, tries, problems, calls, seconds."""
    t0 = time.time(); info = {"mode": "auto", "tries": 0, "calls": 0, "problems": []}; problems = None
    if use_model:
        for k in range(tries):
            if A.stopped(): info["stopped"] = True; break
            txt = call(title, md, problems); info["calls"] += 1; info["tries"] = k + 1
            if txt is None: problems = ["keine Antwort"]; continue
            try: (WORK / "slides-raw").mkdir(parents=True, exist_ok=True); (WORK / "slides-raw" / f"{i}.{k + 1}.txt").write_text(txt, encoding="utf-8")
            except Exception: pass
            try: sj = ensure_narration(sanitize(parse_json(txt)), title, md)
            except Exception as e: problems = [f"JSON ungueltig: {str(e)[:60]}"]; info["problems"] = problems; continue
            problems = validate(sj, md, title, require_narration=True); info["problems"] = problems
            if not problems: info["mode"] = "ai"; break
    if info["mode"] != "ai":
        sj = auto_slides(title, md)
        info["auto_problems"] = validate(sj, md, title, require_narration=True)
    sj = {"v": 1, "id": i, "title": title, "hook": sj.get("hook", ""), "slides": sj["slides"],
          "generator": {"mode": info["mode"], "model": A.MODEL if info["mode"] == "ai" else None, "created": time.strftime("%F %T"), "tries": info["tries"]}}
    info["seconds"] = round(time.time() - t0, 1); return sj, info
def write_out(sj, outdir):
    d = pathlib.Path(outdir); d.mkdir(parents=True, exist_ok=True); i = sj["id"]
    js = json.dumps(sj, ensure_ascii=False, indent=1)
    (d / f"{i}.json").write_text(js, encoding="utf-8")
    (d / f"{i}.js").write_text("window.ALEX_SLIDES=window.ALEX_SLIDES||{};window.ALEX_SLIDES[" + json.dumps(i) + "]=" + json.dumps(sj, ensure_ascii=False) + ";", encoding="utf-8")

# ---------- Fortschritt ----------
def jload(p, d):
    try: return json.loads(p.read_text(encoding="utf-8"))
    except Exception: return d
def jsave(p, o):
    WORK.mkdir(exist_ok=True); tmp = p.with_suffix(".tmp"); tmp.write_text(json.dumps(o, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(tmp, p)
def record(i, info, outdir=None):
    """Fortschritt + Pending-Liste fuehren (nie catalog.json)."""
    if outdir and pathlib.Path(outdir).resolve() != (WEB / "slides").resolve(): return
    pr = jload(PROGRESS, {}); pr[i] = {"mode": info["mode"], "tries": info["tries"], "seconds": info.get("seconds"), "problems": info.get("problems", [])[:5], "ts": time.strftime("%F %T")}
    jsave(PROGRESS, pr)
    pend = jload(PENDING, {}); 
    if info["mode"] == "ai": pend.pop(i, None)
    else: pend[i] = {"reason": "; ".join(info.get("problems", [])[:3]) or "kein Modellergebnis", "ts": time.strftime("%F %T")}
    jsave(PENDING, pend)
def make_for_record(i, title, md, outdir=None):
    """Haken fuer alex_run.py --with-slides: Aufruf 2 direkt nach dem Schreiben/Gate. Gibt info zurueck."""
    outdir = outdir or (WEB / "slides"); sj, info = generate(i, title, md)
    if info.get("stopped"): return info
    write_out(sj, outdir); record(i, info, outdir)
    A.log(f"slides {i}: {info['mode']} ({info['seconds']} s, {info['calls']} Aufrufe)"); return info

def all_ids(domain=None):
    ids = []
    for f in sorted((WEB / "a").glob("*.json")):
        ids.append(f.stem)
    if domain:
        keep = {w["id"] for w in A.load_catalog() if w["domain"] == domain}; ids = [x for x in ids if x in keep]
    return ids
def batch(a):
    if A.STOPFILE.exists(): sys.exit("work/STOP vorhanden")
    pr = jload(PROGRESS, {}); todo = [i for i in all_ids(a.domain) if not (a.resume and pr.get(i, {}).get("mode") in ("ai",) )]
    todo = todo[: a.limit]; A.log(f"slides --all: {len(todo)} Artikel"); fails = 0
    with A.lock("slides"):
        for n, i in enumerate(todo, 1):
            if A.stopped(): A.log("slides Halt"); break
            try: title, md = load_article(i)
            except Exception as e: A.log(f"slides {i}: Artikel fehlt {e}"); continue
            info = make_for_record(i, title, md); A.beat()
            if info.get("stopped"): break
            fails = fails + 1 if info["mode"] != "ai" else 0
            print(f"{n}/{len(todo)} {i}: {info['mode']} {info.get('seconds')} s", flush=True)
            if fails >= 5: A.log("slides: 5 Rueckfaelle in Folge, Abbruch (Dienst pruefen)"); break
def status():
    pr = jload(PROGRESS, {}); from collections import Counter
    print(len(pr), "bearbeitet", dict(Counter(v["mode"] for v in pr.values())), "| offen (pending):", len(jload(PENDING, {})))
    sec = [v["seconds"] for v in pr.values() if v.get("seconds") and v["mode"] == "ai"]
    if sec: print(f"mittlere Dauer {sum(sec) / len(sec):.0f} s je Artikel (ai, {len(sec)} Messwerte)")
def estimate():
    pr = jload(PROGRESS, {}); sec = [v["seconds"] for v in pr.values() if v.get("seconds")]
    m = sum(sec) / len(sec) if sec else None
    if not m: print("keine Messwerte"); return
    for n in (552, 3893): print(f"{n} Artikel x {m:.0f} s (inkl. Neuversuche) = {n * m / 3600:.1f} h einzeln, 1 Worker")
def main():
    try: sys.stdout.reconfigure(encoding="utf-8")
    except Exception: pass
    ap = argparse.ArgumentParser(); ap.add_argument("cmd", nargs="?", choices=["one", "status", "estimate", "validate"]); ap.add_argument("--id"); ap.add_argument("--out"); ap.add_argument("--md-file")
    ap.add_argument("--no-model", action="store_true"); ap.add_argument("--all", action="store_true"); ap.add_argument("--resume", action="store_true"); ap.add_argument("--limit", type=int, default=10 ** 9); ap.add_argument("--domain")
    ap.add_argument("--require-narration", action="store_true")
    a = ap.parse_args()
    if a.all: return batch(a)
    if a.cmd == "status": return status()
    if a.cmd == "estimate": return estimate()
    if a.cmd == "validate":
        title, md = load_article(a.id, a.md_file); f = pathlib.Path(a.out or WEB / "slides") / f"{a.id}.json"
        print(validate(json.loads(f.read_text(encoding="utf-8")), md, title, require_narration=a.require_narration) or "gueltig"); return
    if a.cmd == "one":
        title, md = load_article(a.id, a.md_file); sj, info = generate(a.id, title, md, use_model=not a.no_model)
        out = a.out or WEB / "slides"; write_out(sj, out); record(a.id, info, out)
        print(json.dumps({k: v for k, v in info.items()}, ensure_ascii=False)); return
    ap.print_help()
if __name__ == "__main__": main()
