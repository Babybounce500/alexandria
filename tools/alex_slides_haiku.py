# -*- coding: utf-8 -*-
"""Folien-Pipeline mit Haiku-Agenten statt Nemotron (Nemotron schreibt nur noch die Artikel).
  py tools/alex_slides_haiku.py todo --n 12 [--tag b01]   # legt Eingaben nach work/slides-haiku/in/<id>.txt und schreibt die Liste work/slides-haiku/batch-<tag>.txt
  py tools/alex_slides_haiku.py ingest [--dir work/slides-haiku/out]   # prueft Agenten-Ausgaben (work/slides-haiku/out/<id>.json) mit alex_slides.validate und schreibt web/slides/<id>.json
  py tools/alex_slides_haiku.py status
Ein Haiku-Agent liest prompts/system/slides.md (Systemprompt) und je Eingabedatei den Artikel, schreibt NUR das JSON-Objekt nach out/<id>.json.
Durchgefallene Folien: work/slides-haiku/problems/<id>.txt mit den Pruefmeldungen (der Agent korrigiert und schreibt neu). Katalog wird nie veraendert."""
import argparse, json, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_slides as S

H = S.WORK / "slides-haiku"; IN = H / "in"; OUT = H / "out"; PROB = H / "problems"


def has_slides(i):
    return (S.WEB / "slides" / f"{i}.json").exists()


def todo_ids():
    pr = S.jload(S.PROGRESS, {})
    ids = []
    for w in S.A.load_catalog():
        if w.get("status") not in ("drafted", "reviewed", "approved", "published"):
            continue
        i = w["id"]
        if has_slides(i) and pr.get(i, {}).get("mode") in ("ai", "haiku"):
            continue
        if (IN / f"{i}.txt").exists() or (OUT / f"{i}.json").exists():
            continue
        try:
            S.load_article(i)
        except Exception:
            continue
        ids.append(i)
    return ids


def cmd_todo(a):
    IN.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
    ids = todo_ids()[: a.n]
    tag = a.tag or time.strftime("%H%M%S")
    for i in ids:
        title, md = S.load_article(i)
        (IN / f"{i}.txt").write_text(S.user_prompt(title, md), encoding="utf-8")
    (H / f"batch-{tag}.txt").write_text("\n".join(ids), encoding="utf-8")
    print(len(ids), "Eingaben in", IN, "| Liste", H / f"batch-{tag}.txt")


def cmd_ingest(a):
    out = pathlib.Path(a.dir) if a.dir else OUT
    PROB.mkdir(parents=True, exist_ok=True)
    ok = bad = 0
    for f in sorted(out.glob("*.json")):
        i = f.stem
        if has_slides(i) and S.jload(S.PROGRESS, {}).get(i, {}).get("mode") == "haiku":
            continue
        try:
            title, md = S.load_article(i)
            sj = S.ensure_narration(S.sanitize(S.parse_json(f.read_text(encoding="utf-8"))), title, md)
            problems = S.validate(sj, md, title, require_narration=True)
        except Exception as e:
            problems = ["Datei/JSON ungueltig: " + str(e)[:80]]
        if problems:
            (PROB / f"{i}.txt").write_text("\n".join(problems), encoding="utf-8"); bad += 1
            print("FAIL", i, "|", problems[0][:100]); continue
        (PROB / f"{i}.txt").unlink(missing_ok=True)
        full = {"v": 1, "id": i, "title": title, "hook": sj.get("hook", ""), "slides": sj["slides"],
                "generator": {"mode": "ai", "model": "claude-haiku", "created": time.strftime("%F %T"), "tries": 1}}
        S.write_out(full, S.WEB / "slides")
        info = {"mode": "ai", "tries": 1, "seconds": None, "problems": []}
        S.record(i, info, S.WEB / "slides")
        pr = S.jload(S.PROGRESS, {}); pr[i]["mode"] = "haiku"; S.jsave(S.PROGRESS, pr)
        ok += 1
    print("ok", ok, "durchgefallen", bad)


def cmd_check(a):
    """Nur pruefen, nichts schreiben: check --id ID (Agenten-Selbstkontrolle)."""
    i = a.id; f = OUT / f"{i}.json"
    try:
        title, md = S.load_article(i)
        sj = S.ensure_narration(S.sanitize(S.parse_json(f.read_text(encoding="utf-8"))), title, md)
        problems = S.validate(sj, md, title, require_narration=True)
    except Exception as e:
        problems = ["Datei/JSON ungueltig: " + str(e)[:120]]
    print("OK" if not problems else "PROBLEME:\n- " + "\n- ".join(problems[:14]))


def cmd_status(a):
    ids = [p.stem for p in IN.glob("*.txt")] if IN.exists() else []
    outs = {p.stem for p in OUT.glob("*.json")} if OUT.exists() else set()
    probs = {p.stem for p in PROB.glob("*.txt")} if PROB.exists() else set()
    pr = S.jload(S.PROGRESS, {})
    print("Eingaben", len(ids), "| Ausgaben", len(outs), "| mit Problem", len(probs), "| fertig (haiku)", sum(1 for v in pr.values() if v.get("mode") == "haiku"), "| offen", len(todo_ids()))


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("cmd", choices=["todo", "ingest", "status", "check"])
    ap.add_argument("--n", type=int, default=12); ap.add_argument("--tag"); ap.add_argument("--dir"); ap.add_argument("--id")
    a = ap.parse_args()
    {"todo": cmd_todo, "ingest": cmd_ingest, "status": cmd_status, "check": cmd_check}[a.cmd](a)


if __name__ == "__main__":
    main()
