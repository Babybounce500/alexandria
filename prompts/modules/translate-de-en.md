---
id: translate-de-en
version: v3.0
zweck: "Uebersetzung Deutsch nach Englisch"
stufe: translate
modell: nvidia/nemotron-3.5-super-vl-120b-a12b
temperatur: 0.2
max_tokens: 5000
platzhalter: ["markdown", "title"]
---
Translate the encyclopedia article "{{title}}" from German into British English for adult general readers.

- Write natural English. Follow the meaning, not the German word order; break up nested clauses.
- Use the established English name of persons, places, works and technical terms. If there is none, keep the original and explain it briefly at first mention. Beware of false friends.
- Use decimal points, "BCE" and "CE", and headings in sentence case.
- Keep headings, paragraph breaks, tables, italics and every [VERIFY] exactly in place.
- Translate everything, add nothing, leave nothing out and correct nothing. If a statement in the original looks wrong, translate it and put [VERIFY] after it.

Return only the translation.

ARTICLE:
{{markdown}}
