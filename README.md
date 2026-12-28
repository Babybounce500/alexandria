# Alexandria

**Alexandria is an open encyclopedia written with AI. Think Wikipedia, but the articles are drafted by language models.**

Live site: https://babybounce500.github.io/alexandria/

Every article is a draft produced by an AI model, checked by automatic rules, and then reviewed by people. Nothing is "approved" just because a model says so. Anyone can add articles: you bring your own AI model (API key or local model), write one article, and open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).

> **Status: early stage.** Most articles are still unreviewed drafts. Sensitive topics (religion, medicine, law, finance, politics) need full human review before anyone should rely on them. Open `[VERIFY]` markers show claims that could not be confirmed yet.

## What is in the repository

- **Articles** in English, one JSON record per article (`works/<domain>/<id>.json`, plus Markdown), and the website data built from them (`web/a/`, `web/data/`).
- **Knowledge tree**: `tools/taxonomy.js` defines the topic tree (domains and sub-topics). `catalog.json` is the single source of truth for the status of every topic.
- **Website features**: topic tree, search, cross-links, lesson slides for each article, learning paths, a formula library and a glossary. The site also works from local files (`file://`).
- **Tools** in `tools/`: the article queue runner, the lesson slide generator, the site builder and the tests.

## Quick start

You need Python 3.11 or newer and Node.js 20 or newer.

1. Clone the repository:

   ```
   git clone https://github.com/Babybounce500/alexandria.git
   cd alexandria
   ```

2. Set your model access (never put a key in a file that is committed):

   ```
   # PowerShell
   $env:ALEX_API_KEY = "your-key"
   $env:ALEX_URL = "https://your-provider.example/v1/chat/completions"
   $env:ALEX_MODEL = "your-model-name"

   # bash
   export ALEX_API_KEY="your-key"
   export ALEX_URL="https://your-provider.example/v1/chat/completions"
   export ALEX_MODEL="your-model-name"
   ```

   `ALEX_URL` must be an OpenAI-compatible chat endpoint. Examples and details: [docs/OPEN-SOURCE.md](docs/OPEN-SOURCE.md). If your model is not a Nemotron model, also set `ALEX_NO_TEMPLATE_KWARGS=1`.

3. Check the queue and try a dry run (no model call):

   ```
   python tools/alex_run.py status
   python tools/alex_run.py run --domain "Middle Ages" --limit 1 --prompt-set v3 --dry-run
   ```

4. Write one article:

   ```
   python tools/alex_run.py run --domain "Middle Ages" --limit 1 --prompt-set v3
   ```

   The result goes to `works/` with its status. The mechanical gate runs automatically: length, headings, forbidden URLs and citation numbers, self-references, duplicated lines. A draft that fails the gate is marked `gate_failed` and is not published.

5. Build the website and run the checks:

   ```
   python tools/alex_site.py
   node tools/alex_site_test.js --no-browser
   ```

   Without `--no-browser` the test also starts a headless Chrome, which is optional.

## Folder overview

| Path | Content |
|---|---|
| `catalog.json` | status of every topic (planned, drafted, reviewed, approved, published) |
| `works/` | generated article records |
| `web/` | the static website (`index.html` in the root is the entry page) |
| `tools/` | queue runner, slides, site builder, tests, helpers |
| `docs/` | process, architecture and licence notes |
| `.github/` | issue and pull request templates, automatic checks |

## Licences

- Code (tools, web code): [Apache License 2.0](LICENSE)
- Article texts and lesson slides: [CC BY-SA 4.0](LICENSE-CONTENT.md). Please attribute: "Alexandria (https://babybounce500.github.io/alexandria/), CC BY-SA 4.0"
- Some files are not covered by these licences: own images in `web/images/own/` are all rights reserved, Wikimedia images keep their own licences. See [docs/LICENSES.md](docs/LICENSES.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before you open a pull request. In short: propose a topic, write the article with your own AI model, verify the facts against sources you have actually opened, and open a pull request with the disclosure fields filled in. Security issues: see [SECURITY.md](SECURITY.md). Community rules: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
