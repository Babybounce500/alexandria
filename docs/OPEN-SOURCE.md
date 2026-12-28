# Open-source notes for contributors

This page explains how Alexandria is built, how to connect your own AI model, and what the limits and open points are. For the contribution rules, read [CONTRIBUTING.md](../CONTRIBUTING.md).

## Architecture

Each topic is one **work** with one entry in `catalog.json`. Its status moves through a pipeline:

`planned` -> `drafted` (or `gate_failed`) -> `reviewed` -> `approved` -> `published`

- `planned`: topic exists in `tools/taxonomy.js` (or was added to `catalog.json`), no text yet.
- `drafted`: a model wrote the article and the **mechanical gate** passed. The record is in `works/<domain>/<id>.json`.
- `gate_failed`: the gate found a problem (too short or long, too few headings, URL, citation number, self-reference, duplicated lines, too many `[VERIFY]` markers, or too much overlap with a source text). The record is kept for repair.
- `reviewed`: a second pass checked the text (AI-assisted), including facts.
- `approved`: a human reviewer accepted the text. **Sensitive domains need a human reviewer before approval.**
- `published`: shown on the website.

### Roles

- **Writer**: an AI model that writes the draft (`tools/alex_run.py`, the prompt sets in `tools/alex_prompts.py`).
- **Checker**: the mechanical gate in `tools/alex_run.py` (`gate()`), the facts check and the structured lesson slides (`tools/alex_slides.py`). Checks are automatic and can be wrong; they do not replace a human.
- **Human**: the person who decides on `approved`. For sensitive topics this is mandatory.

Stop switch: create an empty file `work/STOP`. Running jobs end, nothing new starts. A lock file `work/run.lock` prevents two writers from changing the catalog at the same time.

## Connecting your own model

The runner talks to any **OpenAI-compatible chat completions** endpoint.

| Variable | Meaning |
|---|---|
| `ALEX_API_KEY` | your key (recommended: set it only in your shell or your OS environment) |
| `ALEX_KEY_FILE` | path to a text file that contains only the key (outside the repository) |
| `ALEX_URL` | full endpoint URL, ending in `/chat/completions` |
| `ALEX_MODEL` | model name as your provider writes it |
| `ALEX_NO_TEMPLATE_KWARGS=1` | do not send `chat_template_kwargs` (needed for every model that is not a Nemotron model) |

Examples (check your provider's documentation for current model names and limits):

- NVIDIA Build: `ALEX_URL=https://integrate.api.nvidia.com/v1/chat/completions`
- Mistral: `ALEX_URL=https://api.mistral.ai/v1/chat/completions`
- Google Gemini, OpenAI-compatible endpoint: use the OpenAI-compatible base URL from Google's documentation, plus `/chat/completions`
- Local Ollama: `ALEX_URL=http://localhost:11434/v1/chat/completions` (no key needed; set `ALEX_API_KEY` to any placeholder if the runner asks for one)

If `ALEX_URL` is not set, the runner uses the URL of the maintainer's own proxy. Set `ALEX_URL` to your endpoint instead.

If no key is found, the runner stops with a message that explains how to set one. It never prints a key.

Other optional variables:

- `ALEX_MODELTEST_URL`: endpoint for `tools/alex_modeltest.py` (model names in its `MODELS` table must exist there).
- `ALEX_FACTCHECK_URL`: endpoint for `tools/alex_factcheck.py`. This script uses Google's native `generateContent` format, not the OpenAI format; it is optional.
- `ALEX_RTC`: path to a local helper for browser screenshots used by the video and site tests (optional).
- `ALEX_AUDIT_DIR`: output folder for browser test screenshots (default `work/audit`).
- `ALEX_GLOSSARY_SOURCE`, `ALEX_FORMULA_IMPORT`: input folders for the glossary and formula import scripts (maintainer use; optional).

## Limits

- **Rate limits.** HTTP 429 and 503 responses trigger a shared cool-down for all workers (20, 40, 80, 160 s, or the `Retry-After` value). Your provider may be stricter.
- **Concurrency.** Use at most 2 parallel calls (the runner's default and maximum for `run`). `alex_modeltest.py` makes one call at a time.
- **Output quality.** In the maintainer's runs, roughly one in ten answers was broken JSON; some answers are truncated. The runner retries; the gate catches the rest. Models differ a lot: compare them with `alex_modeltest.py` before you use one for many articles.
- **Costs.** Each article is one or two calls (draft, and lesson slides with `--with-slides`). Check your provider's pricing first.

## Known open points

- The website tests report three articles without quiz or summary slides (`alex_site_test.js`). This is work in progress.
- No article is `approved` by a human yet. Treat all texts as drafts.
- Sensitive domains (religion, medicine, law, finance, politics, and others listed in `tools/alex_run.py`) need full human review.
- `tools/alex_import_daniel.py` imports the maintainer's own study material from folders next to the repository. It is for the maintainer only.
- The old maintainer key file in the user profile is still read as the last fallback in `tools/alex_run.py` (`token()`), so existing setups keep working. New users should not rely on it.
- Some scripts still contain the maintainer's proxy URL as a default (`ALEX_URL`, `ALEX_FACTCHECK_URL`). Replace it with your own endpoint.
- Browser tests need a local Chrome helper (`ALEX_RTC`). Without it, they are skipped.
