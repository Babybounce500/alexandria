# Alexandria

AI-generated encyclopedia and knowledge library. Drafts are written by NVIDIA Nemotron, checked by automatic gates, refactored and reviewed step by step. **Nothing here is published as "checked" without review.**

- `catalog.json` is the single source of truth (one entry per work, status per work).
- `tools/alex_run.py` is an idempotent queue runner (`init`, `run`, `status`), 2 workers, resumable.
- `tools/taxonomy.js` is the knowledge tree seed (26 domains, ~520 nodes, grown further with Nemotron).
- `works/<domain>/<id>.json` holds drafts (never overwritten once drafted).
- `docs/PIPELINE.md`, `docs/LICENSES.md`, `docs/REVIEW.md` describe the process.

Rules: only public general knowledge (topic titles) is sent to the model; no secrets in the repo (the token lives in the user's home folder); sensitive domains (religion, law, medicine, finance) get 100 % human review before "approved".
