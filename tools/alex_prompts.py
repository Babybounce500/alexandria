# -*- coding: utf-8 -*-
"""Alexandria Prompt-Katalog (prompts/catalog.json): laden, pruefen, vollstaendige Prompts bauen. Ruft selbst kein Modell auf.
  py -3 tools/alex_prompts.py check                          # Katalog, Dateien, Platzhalter und Muster pruefen
  py -3 tools/alex_prompts.py list [--stage fix]
  py -3 tools/alex_prompts.py show --title "Sea Silk"        # fertigen Schreib-Prompt eines Themas ansehen (Katalog oder taxonomy_ext.json)
  py -3 tools/alex_prompts.py module sonnet-fix --set title="..." --set markdown=@datei.md
Aus Code:  build_write(work) -> {messages, temperature, max_tokens, version};  render("sonnet-fix", title=..., ...) -> (Text, Eintrag)
Einbindung: alex_run.py run --prompt-set v3 (Standard bleibt v2)."""
import argparse, functools, hashlib, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A
P = A.R / "prompts"; EXT = A.R / "tools/taxonomy_ext.json"
@functools.lru_cache(None)
def catalog(): return json.loads((P / "catalog.json").read_text(encoding="utf-8"))
@functools.lru_cache(None)
def entry(pid):
    for e in catalog()["prompts"]:
        if e["id"] == pid: return e
    raise KeyError(f"Prompt nicht im Katalog: {pid}")
@functools.lru_cache(None)
def text(pid):
    raw = (P / entry(pid)["file"]).read_text(encoding="utf-8").replace("\r\n", "\n")
    return raw.split("---\n", 2)[2].strip() if raw.startswith("---\n") else raw.strip()
def render(pid, **kw):
    e = entry(pid); miss = [p for p in e.get("placeholders", []) if p not in kw]
    if miss: raise ValueError(f"{pid}: Platzhalter fehlen {miss}")
    # in einem Durchgang ersetzen, damit {{...}} im Artikeltext nicht als Platzhalter wirkt
    return re.sub(r"\{\{(\w+)\}\}", lambda m: str(kw[m.group(1)]), text(pid)), e
PEOPLE = re.compile(r"-people-and-milestones-")
def guess_type(w):
    """Artikeltyp fuer Bestandsthemen ohne Feld 'type' (nur Heuristik; Ausbauthemen tragen den Typ im Katalog)."""
    if w.get("type"): return w["type"]
    t, d = w["title"].lower(), w["domain"]
    if PEOPLE.search(w["id"]) and re.fullmatch(r"[A-Z][a-z]+ [A-Z][A-Za-z]+", w["title"]) and w["title"] not in ("Dartmouth Workshop", "Deep Blue"): return "person"
    if re.search(r"\b(war|revolution|crusades|disaster|black death|reformation)\b", t): return "event"
    if re.search(r"\b(legend|mysteries|hoaxes|case|civilizations)\b", t): return "curiosity-legend"
    if d == "Crafts and Trades": return "technique-craft"
    if d == "Medieval and Ancient Technology": return "object-invention"
    if d == "Sports and Games" or "festival" in t: return "culture-practice"
    return "concept"
@functools.lru_cache(None)
def titles():
    """Alle Titel des Katalogs und der Ausbauliste, als Auswahl fuer die Related-Zeile."""
    out = {}
    for w in A.load_catalog(): out[w["title"]] = (w["domain"], w["path"][1] if len(w["path"]) > 2 else None)
    if EXT.exists():
        for e in json.loads(EXT.read_text(encoding="utf-8"))["topics"]: out.setdefault(e["title"], (e["domain"], e.get("subtopic")))
    return out
SW = set("the a an of and in to for with from by on at its it is as or that this overview".split())
def words(s): return {re.sub(r"s$", "", x) for x in re.findall(r"[a-z]{3,}", s.lower())} - SW
def candidates(w, n=24):
    """Titel mit gemeinsamen Woertern zuerst, dann gleiches Unterthema, dann gleiche Domaene (stabile Streuung ueber Hash)."""
    q = words(w["title"] + " " + (w.get("purpose") or "")); sub = w["path"][1] if len(w["path"]) > 2 else None; sc = []
    for t, (d, s) in titles().items():
        if t == w["title"] or t in A.SENSITIVE: continue
        v = 4 * len(q & words(t)) + (3 if s and s == sub and d == w["domain"] else 0) + (1 if d == w["domain"] else 0)
        if v: sc.append((-v, hashlib.md5((w["id"] + t).encode()).hexdigest(), t))
    return [t for _, _, t in sorted(sc)[:n]]
def sample_for(w, ty):
    c = [s for s in entry("system-" + ty)["samples"] if entry(s)["title"].lower() != w["title"].lower()]
    other = [s for s in c if entry(s)["domain"] != w["domain"]] or c   # moeglichst fremde Domaene: Form lernen, Inhalt nicht uebernehmen
    return other[int(hashlib.md5(w["id"].encode()).hexdigest(), 16) % len(other)]
def request(title, domain, ctx, purpose=None, tier="normal", cand=(), note=None):
    r = [f'Write the article "{title}".', f"Place in the encyclopedia: {ctx}."]
    if purpose: r.append(f"Editor's angle (a hint, not a sentence to copy): {purpose}.")
    if tier == "sensitive": r.append("This is a sensitive subject: apply the rules for sensitive subjects strictly.")
    if note: r.append(f"Safety: {note}")
    if cand: r.append("Available titles for the Related line: " + " | ".join(cand) + ".")
    return "\n".join(r)
# Test 27.12.2026: Nemotron uebernimmt sonst die Laenge des gekuerzten Musters (404-649 statt 650-900 Woerter), daher ein Plan in Zahlen.
LENGTH = ("Length: the previous article was shortened to about half. Yours must be longer: a lead of 60 to 80 words, then 5 sections of 120 to 160 words each, 700 to 850 words in total. "
          "Reach this with more specific facts, cases and explanations, never with repetition; write less only if you truly know little about the topic. "
          "Use nothing from the content of the previous article. In the Related line, leave out titles that do not really fit, even if fewer than 4 remain. Return only the article.")
def build_write(w, shots=1):
    ty = guess_type(w); e = entry("system-" + ty); msgs = [{"role": "system", "content": text(e["id"])}]
    if shots:
        s = entry(sample_for(w, ty)); body = text(s["id"]); rel = re.search(r"^Related: (.+)$", body, re.M).group(1)
        msgs += [{"role": "user", "content": request(s["title"], s["domain"], s["domain"], cand=rel.split(" | ")) + "\n(Model answer in shortened form. It shows tone, density and layout.)"}, {"role": "assistant", "content": body}]
    msgs.append({"role": "user", "content": request(w["title"], w["domain"], " > ".join(w["path"]), w.get("purpose"), w.get("tier", "normal"), candidates(w), w.get("safety_note"))
                 + "\n" + LENGTH})
    return {"messages": msgs, "temperature": e["temperature"], "max_tokens": e["max_tokens"], "version": f"{catalog()['version']}/{ty}"}
def as_work(e):
    return dict(e, path=[e["domain"]] + ([e["subtopic"]] if e.get("subtopic") else []) + [e["title"]])
def find(title):
    for w in A.load_catalog():
        if w["title"].lower() == title.lower(): return w
    for e in json.loads(EXT.read_text(encoding="utf-8"))["topics"]:
        if e["title"].lower() == title.lower(): return as_work(e)
    sys.exit("Thema nicht gefunden: " + title)
def check():
    err = []; ids = [e["id"] for e in catalog()["prompts"]]
    if len(ids) != len(set(ids)): err.append("doppelte Ids")
    for e in catalog()["prompts"]:
        if not (P / e["file"]).exists(): err.append("Datei fehlt " + e["file"]); continue
        t = text(e["id"])
        if e["stage"] not in catalog()["stages"]: err.append(f"{e['id']}: Stufe {e['stage']}")
        if e["kind"] == "module" and set(re.findall(r"\{\{(\w+)\}\}", t)) != set(e["placeholders"]): err.append(f"{e['id']}: Platzhalter weichen ab")
        if e["kind"] == "sample":
            m = re.search(r"^Related: (.+)$", t, re.M); g = A.gate(re.sub(r"^Related:.*$", "", t, flags=re.M).strip(), e["domain"])
            if g: err.append(f"{e['id']}: Gate {g}")
            bad = [x for x in (m.group(1).split(" | ") if m else ["(keine Related-Zeile)"]) if x not in titles() and x not in {s["title"] for s in catalog()["prompts"] if s["kind"] == "sample"}]
            if bad: err.append(f"{e['id']}: Related ausserhalb des Katalogs {bad}")
            if e["title"] in titles(): err.append(f"{e['id']}: Muster-Titel ist selbst ein Thema")
    print(len(ids), "Prompts,", len(err), "Fehler"); [print("FEHLER", x) for x in err]; return not err
if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(); ap.add_argument("cmd", choices=["check", "list", "show", "module"]); ap.add_argument("name", nargs="?"); ap.add_argument("--title"); ap.add_argument("--stage"); ap.add_argument("--set", action="append", default=[])
    a = ap.parse_args()
    if a.cmd == "check": sys.exit(0 if check() else 1)
    if a.cmd == "list": [print(f"{e['id']:32} {e['stage']:10} {e['purpose']}") for e in catalog()["prompts"] if not a.stage or e["stage"] == a.stage]
    if a.cmd == "show":
        b = build_write(find(a.title)); print({k: v for k, v in b.items() if k != "messages"}); [print(f"\n##### {m['role']}\n{m['content']}") for m in b["messages"]]
    if a.cmd == "module":
        kw = dict(x.split("=", 1) for x in a.set); kw = {k: (pathlib.Path(v[1:]).read_text(encoding="utf-8") if v.startswith("@") else v) for k, v in kw.items()}; print(render(a.name, **kw)[0])
