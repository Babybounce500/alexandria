# -*- coding: utf-8 -*-
"""Ergaenzt fehlende Sprechtexte in bestehenden Folien, ohne andere Felder zu aendern.
  py tools/alex_narration.py --all --resume
  py tools/alex_narration.py --id middle-ages-al-jazari --dry
  py tools/alex_narration.py --all --out work/narration-test
Keine Modellaufrufe, kein Katalog-Schreiben. Beim aktiven alex_run-Lauf ist der echte
Slides-Ordner gesperrt; --dry und ein separates --out sind fuer Tests erlaubt.
"""
import argparse, copy, json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A
import alex_slides as S


def complete(sj):
    return all(isinstance(s, dict) and isinstance(s.get("narration"), str) and s["narration"].strip()
               for s in sj.get("slides", []) if isinstance(s, dict))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--id")
    ap.add_argument("--domain")
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--limit", type=int, default=10 ** 9)
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--out")
    a = ap.parse_args()
    if not a.all and not a.id:
        ap.error("--all oder --id angeben")
    folder = S.WEB / "slides"
    files = [folder / (a.id + ".json")] if a.id else sorted(folder.glob("*.json"))
    files = [f for f in files if f.exists()]
    if a.domain:
        keep = {w["id"] for w in A.load_catalog() if w["domain"] == a.domain}
        files = [f for f in files if f.stem in keep]
    files = files[:a.limit]
    outdir = pathlib.Path(a.out) if a.out else folder
    real_output = outdir.resolve() == folder.resolve()
    if real_output and not a.dry and A.LOCK.exists():
        sys.exit("Alexandria-Run ist aktiv; Nachlauf erst nach dessen Ende starten (work/run.lock).")
    changed = skipped = missing = 0
    for f in files:
        original = json.loads(f.read_text(encoding="utf-8"))
        if a.resume and complete(original):
            skipped += 1
            continue
        title, md = S.load_article(f.stem)
        updated = copy.deepcopy(original)
        before = sum(isinstance(s, dict) and bool(str(s.get("narration", "")).strip()) for s in updated.get("slides", []))
        S.ensure_narration(updated, title, md)
        after = sum(isinstance(s, dict) and bool(str(s.get("narration", "")).strip()) for s in updated.get("slides", []))
        missing += max(0, len(updated.get("slides", [])) - after)
        if updated == original:
            skipped += 1
            continue
        changed += 1
        if not a.dry:
            S.write_out(updated, outdir)
        print(f"{f.stem}: {after - before} narration-Felder ergaenzt")
    print(json.dumps({"files": len(files), "changed": changed, "unchanged": skipped, "missing_after": missing}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    sys.exit(main())
