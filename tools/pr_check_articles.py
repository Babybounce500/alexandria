# -*- coding: utf-8 -*-
"""Pull-request check for article records. Used by .github/workflows/pr-check.yml; needs no keys and publishes nothing.

  py -3 tools/pr_check_articles.py works/middle-ages/x.json web/a/x.json   # check the given files
  py -3 tools/pr_check_articles.py --selftest                              # built-in examples, no files needed

works/<domain>/<id>.json (record written by alex_run.py) must contain:
  ai_generated, model, prompt_version, created, gate_problems
  gate_problems must be an empty list (a record that fails the gate must not be merged).
web/a/<id>.json (compact page data written by alex_site.py) is generated; it must parse and contain
  id, created, model, gate. The full disclosure fields live in works/ (see docs/OPEN-SOURCE.md).
Files that are not article records (other JSON, Markdown, code) are ignored.
Exit code 0 = all good, 1 = at least one problem.
"""
import json, pathlib, sys

WORKS_FIELDS = ["ai_generated", "model", "prompt_version", "created", "gate_problems"]
WEB_FIELDS = ["id", "created", "model", "gate"]


def check_record(rec, kind):
    """Return a list of problems for one parsed record."""
    if not isinstance(rec, dict):
        return [f"{kind}: top-level value is not an object"]
    fields = WORKS_FIELDS if kind == "works" else WEB_FIELDS
    problems = [f"{kind}: missing field '{f}'" for f in fields if f not in rec]
    if kind == "works":
        if "ai_generated" in rec and rec["ai_generated"] is not True:
            problems.append("works: ai_generated must be true")
        for f in ("model", "prompt_version", "created"):
            if f in rec and not (isinstance(rec[f], str) and rec[f].strip()):
                problems.append(f"works: '{f}' must be a non-empty string")
        if "gate_problems" in rec:
            if not isinstance(rec["gate_problems"], list):
                problems.append("works: gate_problems must be a list")
            elif rec["gate_problems"]:
                problems.append("works: gate_problems is not empty: " + "; ".join(map(str, rec["gate_problems"][:5])))
    return problems


def classify(path):
    """'works', 'web', or None for files this check does not handle."""
    p = pathlib.PurePosixPath(str(path).replace("\\", "/"))
    if p.suffix != ".json":
        return None
    parts = p.parts
    if len(parts) >= 3 and parts[0] == "works":
        return "works"
    if len(parts) == 3 and parts[0] == "web" and parts[1] == "a":
        return "web"
    return None


def check_file(path):
    kind = classify(path)
    if kind is None:
        return []
    f = pathlib.Path(path)
    if not f.is_file():
        return []   # deleted in this pull request: nothing to check
    try:
        rec = json.loads(f.read_text(encoding="utf-8"))
    except Exception as e:
        return [f"{path}: not valid JSON ({str(e)[:80]})"]
    return [f"{path}: {m}" for m in check_record(rec, kind)]


def selftest():
    good = {"ai_generated": True, "model": "m", "prompt_version": "v3", "created": "2026-12-27 10:00:00", "gate_problems": []}
    cases = [
        ("works ok", check_record(good, "works"), []),
        ("works missing model", check_record({k: v for k, v in good.items() if k != "model"}, "works"), ["works: missing field 'model'"]),
        ("works gate failed", check_record(dict(good, gate_problems=["zu kurz (300)"]), "works"), None),
        ("works not AI", check_record(dict(good, ai_generated=False), "works"), None),
        ("web ok", check_record({"id": "x", "created": "c", "model": "m", "gate": []}, "web"), []),
        ("web missing gate", check_record({"id": "x", "created": "c", "model": "m"}, "web"), ["web: missing field 'gate'"]),
        ("not an object", check_record([1, 2], "works"), None),
    ]
    bad = 0
    for name, got, want in cases:
        if want is None:
            ok = len(got) > 0
        else:
            ok = got == want
        print(("ok   " if ok else "FAIL ") + name + ("" if ok else f"  -> {got}"))
        bad += 0 if ok else 1
    print("classify:", classify("works/a/b.json"), classify("web/a/b.json"), classify("web/a/sub/b.json"), classify("README.md"))
    return bad


def main(argv):
    if argv and argv[0] == "--selftest":
        return 1 if selftest() else 0
    files = [a for a in argv if not a.startswith("-")]
    problems = []
    checked = 0
    for f in files:
        if classify(f):
            checked += 1
        problems += check_file(f)
    for p in problems:
        print("PROBLEM", p)
    print(f"checked {checked} article record(s), {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    try: sys.stdout.reconfigure(encoding="utf-8")
    except Exception: pass
    sys.exit(main(sys.argv[1:]))
