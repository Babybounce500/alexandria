---
id: related-articles
version: v3.0
zweck: "Verwandte Artikel nur aus dem Katalog waehlen"
stufe: crosslink
modell: nvidia/nemotron-3.5-super-vl-120b-a12b
temperatur: 0.1
max_tokens: 300
platzhalter: ["candidates", "markdown", "title"]
---
Choose related articles for a reader who has just finished "{{title}}".

Candidates (choose only from this list, copy titles exactly):
{{candidates}}

Choose 4 to 6. Prefer titles that explain something mentioned in the article, continue its story, or make a useful comparison from another field. Include at least one from outside the article's own domain if the link is real. Do not choose a title only because it shares a word. If fewer than 4 fit, return fewer.

Return only a JSON array of titles.

ARTICLE:
{{markdown}}
