# -*- coding: utf-8 -*-
"""Prueft Lektionen (work/learn/lessons/<id>.json): Schema, Laenge, Quiz, und rechnet numerische Aufgaben nach.
  py tools/alex_learn_check.py [--id ID] [--all]"""
import argparse, ast, json, math, pathlib, re, statistics, sys
from fractions import Fraction
R = pathlib.Path(__file__).resolve().parent.parent
CUR = {c["id"]: c for c in json.loads((R / "work/learn/curriculum.json").read_text(encoding="utf-8"))}
ALLOWED = {"sqrt": math.sqrt, "sin": math.sin, "cos": math.cos, "tan": math.tan, "radians": math.radians, "degrees": math.degrees, "pi": math.pi,
           "round": round, "abs": abs, "Fraction": Fraction, "mean": statistics.mean, "median": statistics.median}
NODES = (ast.Expression, ast.BinOp, ast.UnaryOp, ast.Constant, ast.Call, ast.Name, ast.Load, ast.Add, ast.Sub, ast.Mult, ast.Div, ast.Pow, ast.USub, ast.UAdd, ast.List, ast.Tuple, ast.FloorDiv, ast.Mod)
def calc(expr):
    t = ast.parse(expr, mode="eval")
    for n in ast.walk(t):
        if not isinstance(n, NODES): raise ValueError("Ausdruck nicht erlaubt: " + type(n).__name__)
        if isinstance(n, ast.Name) and n.id not in ALLOWED: raise ValueError("Name nicht erlaubt: " + n.id)
        if isinstance(n, ast.Call) and not isinstance(n.func, ast.Name): raise ValueError("Aufruf nicht erlaubt")
    return eval(compile(t, "c", "eval"), {"__builtins__": {}}, ALLOWED)
def num(s):
    s = str(s).strip().replace(",", "").replace("−", "-")
    m = re.fullmatch(r"-?\d+\s*/\s*\d+", s)
    if m: a, b = s.split("/"); return float(Fraction(int(a), int(b)))
    m = re.search(r"-?\d+(?:\.\d+)?", s)
    return float(m.group()) if m else None
def check(i):
    P = []; f = R / "work/learn/lessons" / f"{i}.json"
    if i not in CUR: return ["unbekannte Id"]
    try: d = json.loads(f.read_text(encoding="utf-8"))
    except Exception as e: return ["Datei ungueltig: " + str(e)[:80]]
    if d.get("id") != i: P.append("id stimmt nicht")
    if d.get("title") != CUR[i]["title"]: P.append("Titel weicht vom Lehrplan ab")
    o = d.get("objectives") or []
    if not 3 <= len(o) <= 5: P.append(f"objectives {len(o)} (3-5)")
    md = d.get("markdown") or ""; w = len(md.split())
    if not 550 <= w <= 1100: P.append(f"markdown {w} Woerter (550-1100)")
    heads = [h.strip().lower() for h in re.findall(r"^## (.+)$", md, re.M)]
    for need in ("why this matters", "key ideas", "worked examples", "common mistakes", "quick recap"):
        if need not in heads: P.append("Abschnitt fehlt: " + need)
    if re.search(r"https?://|www\.|<[a-z/][^>]*>", json.dumps(d)): P.append("URL oder HTML")
    if re.search(r"\bas an ai\b|\blanguage model\b.*\bi\b", md, re.I) and i.startswith("maths"): P.append("KI-Selbstbezug")
    ex = d.get("exercises") or []
    if not 6 <= len(ex) <= 8: P.append(f"exercises {len(ex)} (6-8)")
    nc = 0
    for k, e in enumerate(ex, 1):
        if not (e.get("q") and e.get("answer") and e.get("steps")): P.append(f"exercise {k}: q/answer/steps fehlt"); continue
        if e.get("calc"):
            nc += 1
            try:
                v = calc(e["calc"]); a = num(e["answer"])
                v = float(v) if not isinstance(v, (list, tuple)) else None
                if a is None or v is None or abs(v - a) > max(0.01, abs(a) * 0.005): P.append(f"exercise {k}: Rechnung {e['calc']} = {v}, Antwort {e['answer']}")
            except Exception as x: P.append(f"exercise {k}: calc-Fehler {str(x)[:60]}")
    if i.startswith("maths") and nc < 4: P.append(f"nur {nc} nachgerechnete Aufgaben (mind. 4)")
    c = d.get("cards") or []
    if not 6 <= len(c) <= 10 or not all(x.get("front") and x.get("back") for x in c): P.append("cards 6-10 mit front/back")
    q = d.get("quiz") or []
    if not 4 <= len(q) <= 6: P.append(f"quiz {len(q)} (4-6)")
    for k, x in enumerate(q, 1):
        ch = x.get("choices") or []
        if not (x.get("q") and 3 <= len(ch) <= 4 and x.get("answer") in ch and len(set(ch)) == len(ch)): P.append(f"quiz {k}: Antwort nicht genau eine der Optionen")
    g = d.get("glossary") or []
    if not 3 <= len(g) <= 8 or not all(x.get("term") and x.get("def") for x in g): P.append("glossary 3-8")
    return P
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--id"); ap.add_argument("--all", action="store_true"); a = ap.parse_args()
    ids = [a.id] if a.id else sorted(p.stem for p in (R / "work/learn/lessons").glob("*.json"))
    bad = 0
    for i in ids:
        p = check(i); bad += bool(p); print(("OK   " if not p else "FAIL ") + i + ("" if not p else " | " + " | ".join(p[:6])))
    print(f"{len(ids)-bad} ok, {bad} fehlerhaft"); sys.exit(1 if bad and a.id else 0)
if __name__ == "__main__": main()
