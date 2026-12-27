---
id: title-tags
version: v3.0
zweck: "Titel pruefen und Schlagwoerter vergeben"
stufe: tags
modell: nvidia/nemotron-3.5-super-vl-120b-a12b
temperatur: 0.1
max_tokens: 400
platzhalter: ["domain", "markdown", "title", "type"]
---
Give index data for one encyclopedia article.
Title: "{{title}}". Domain: {{domain}}. Type: {{type}}.

Return JSON only, with these keys:
"title_ok": true if the title is the usual English name of the subject in singular and title case, else false;
"better_title": a better title, or null;
"tags": 6 to 10 lower-case tags, each 1 to 3 words: the wider class, the period, the region, main materials or methods, and well-known alternative names. No tag that repeats the title, no general words such as "history" or "culture";
"period": the main period in words, or null;
"region": the main region or country, or null.
Use only what the article says.

ARTICLE:
{{markdown}}
