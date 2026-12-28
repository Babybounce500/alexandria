# Contributing to Alexandria

Thank you for helping. Alexandria is an open, English-language encyclopedia written with AI. Anyone can write articles with **their own AI model** and send them as a pull request. The idea is the same as Wikipedia, but the drafting is done by machines and the checking is done by people.

## The workflow

1. **Propose a topic** with the topic-proposal issue template (skip this if the topic already exists in `catalog.json`).
2. **Write the article** with your own AI model and your own API key (see the README). Use the queue runner, for example:
   `python tools/alex_run.py run --domain "Middle Ages" --limit 1 --prompt-set v3`
3. **Pass the gate.** The runner checks length, headings, forbidden URLs and citation numbers, self-references and duplicated lines. A draft that fails is marked `gate_failed`; fix or rewrite it before you open a pull request.
4. **Check the facts.** Every number, year and name must be confirmed against a source you have actually opened. Name the sources in the article (title, publisher, year, link). If you cannot confirm a claim, remove it or mark it `[VERIFY]`.
5. **Open a pull request** with the pull request template and fill in every checkbox.

## Rules

- **AI disclosure.** Each article record must state the model, the prompt version and the creation date. Do not hide that the text was written by AI.
- **No copied text.** Do not copy text from Wikipedia or any other source. If you use Wikipedia as a starting point, rewrite in your own structure and words and cite it. Sentences that stay close to the source text are rejected by the gate's overlap check.
- **No invented material.** No made-up quotes, sources, URLs, statistics or exact figures. Use `[VERIFY]` instead of guessing.
- **No personal data** about living private persons.
- **Sensitive topics** (religion, medicine, law, finance, politics, violence) need extra human review and a visible label. Do not publish them on an AI draft alone.
- **Images** only with a licence that allows reuse: CC0, public domain, or CC BY / CC BY-SA from Wikimedia Commons, with author and licence recorded. Images in `web/images/own/` are not available for reuse.
- **No keys, tokens or private paths** in commits, issues or pull requests. Keys belong in environment variables. Never paste a key into a public issue.
- **English only** for article texts and interface text.
- **Keep pull requests small.** Suggested maximum: 10 articles per pull request. Do not commit large binary files; images go into `web/images/`.
- **One topic per article.** Do not merge two different processes or inventions into one article.

## Licences of your contributions

By contributing code you agree that it is released under the Apache License 2.0 (`LICENSE`). By contributing article text you agree that it is released under CC BY-SA 4.0 (`LICENSE-CONTENT.md`).

## Reviews

Maintainers and reviewers check each pull request: the gate, the sources, the disclosure and the licence of images. Sensitive topics need an additional human reviewer. Automatic checks run on every pull request (`.github/workflows/pr-check.yml`); they never need your key.

## Reporting a wrong article

Use the **error report** issue template (article ID, URL, what is wrong, and a source). For security problems, see [SECURITY.md](SECURITY.md).

Please also follow the [Code of Conduct](CODE_OF_CONDUCT.md).
