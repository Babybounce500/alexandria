#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Alexandria after-run chain: slides ingest -> site build -> knowledge graph ("Netz") -> offline site test.
Run it only when no article run is active (it refuses otherwise). No git, no model calls, no network.

  py tools/alex_postrun.py [--no-test] [--force]

Steps (each prints its tail; the chain stops at the first hard error):
  1. alex_slides_haiku.py ingest      validated Haiku slides from work/slides-haiku/out -> web/slides
  2. alex_site.py                     catalog + works -> web/data/*.json, web/a/<id>.json
  3. alex_graph.py                    web/a + tree -> web/data/graph.json|js  (the "Netz" page)
  4. node tools/alex_site_test.js --no-browser   data checks only
After it: run the browser test and image step yourself, then commit and push on request."""
import argparse, pathlib, subprocess, sys, time

R = pathlib.Path(__file__).resolve().parent.parent
LOCK = R / "work" / "run.lock"
PY = sys.executable


def step(title, cmd, tail=6):
    print(f"\n== {title}", flush=True)
    t0 = time.time()
    r = subprocess.run(cmd, cwd=R, capture_output=True, text=True, encoding="utf-8", errors="replace",
                       env={**__import__("os").environ, "PYTHONIOENCODING": "utf-8"})
    out = (r.stdout + r.stderr).strip().splitlines()
    print("\n".join(out[-tail:]))
    print(f"-- exit {r.returncode}, {time.time() - t0:.0f} s", flush=True)
    return r.returncode


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-test", action="store_true")
    ap.add_argument("--force", action="store_true", help="run even if work/run.lock exists (not recommended)")
    a = ap.parse_args()
    if LOCK.exists() and not a.force:
        sys.exit("work/run.lock exists: an article run is active. Stop it first (work/STOP) or use --force.")
    if step("1/4 slides ingest", [PY, "tools/alex_slides_haiku.py", "ingest"]):
        sys.exit("ingest failed")
    if step("2/4 site build", [PY, "tools/alex_site.py"]):
        sys.exit("site build failed")
    if step("3/4 graph", [PY, "tools/alex_graph.py"]):
        sys.exit("graph failed")
    if not a.no_test:
        step("4/4 data test (no browser)", ["node", "tools/alex_site_test.js", "--no-browser"], tail=8)
    print("\nDone. Next: browser test, images (alex_images.py / alex_import_daniel.py --images-only), review, then push on request.")


if __name__ == "__main__":
    main()
