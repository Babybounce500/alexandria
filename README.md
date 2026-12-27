# Alexandria

AI-generated encyclopedia and knowledge library. Drafts are written by NVIDIA Nemotron, checked by automatic gates, refactored and reviewed step by step. **Nothing here is published as "checked" without review.**

- `catalog.json` is the single source of truth (one entry per work, status per work).
- `tools/alex_run.py` is an idempotent queue runner (`init`, `run`, `status`), 2 workers, resumable.
- `tools/taxonomy.js` is the knowledge tree seed (26 domains, ~520 nodes, grown further with Nemotron).
- `works/<domain>/<id>.json` holds drafts (never overwritten once drafted).
- `docs/PIPELINE.md`, `docs/LICENSES.md`, `docs/REVIEW.md` describe the process.

Rules: only public general knowledge (topic titles) is sent to the model; no secrets in the repo (the token lives in the user's home folder); sensitive domains (religion, law, medicine, finance) get 100 % human review before "approved".

## Status (27 Dec 2026)

- 522 works are drafted by Nemotron; about 235 were revised by Claude Sonnet, 256 were cleaned mechanically, 40 AI articles were fact-checked against Google search and corrected (see `factfix/BERICHT.md`).
- **All texts are AI-generated drafts. None is human-approved yet.** Statuses are in `catalog.json` (`drafted`, `reviewed`, `fixed`). "Freigabefähig" in a review file is only the reviewing model's own estimate, not an approval.
- **Sensitive domains** (Catholicism, Religions and Philosophy, Law and Politics, Medicine and Health, Economics/Finance/Business) still need 100 % human review. Do not rely on them for medical, legal, financial or religious decisions.
- Open `[VERIFY]` markers mark claims that could not be confirmed.
- Texts based on Wikipedia would require attribution under CC BY-SA 4.0; see `docs/LICENSES.md`.

## Website

`index.html` (Root) + `web/` ist die statische Übersichtsseite mit Baum und Suche, Aufbau siehe `docs/SITE.md`. Neu bauen: `py -3 tools/alex_site.py`. Die Seite ist per `<meta name="robots" content="noindex">` in `index.html` für Suchmaschinen gesperrt, bis Daniel freigibt (Zeile löschen, um sie freizugeben). GitHub Pages: Settings → Pages → Branch `main`, Ordner `/ (root)`.
