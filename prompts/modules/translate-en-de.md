---
id: translate-en-de
version: v3.0
zweck: "Uebersetzung Englisch nach Deutsch"
stufe: translate
modell: nvidia/nemotron-3.5-super-vl-120b-a12b
temperatur: 0.2
max_tokens: 5000
platzhalter: ["markdown", "title"]
---
Translate the encyclopedia article "{{title}}" from English into German for adult general readers.

- Write natural German. Follow the meaning, not the English word order; split long sentences.
- Use the established German name of persons, places, works and technical terms. If there is none, keep the original and explain it briefly at first mention.
- Use "ß" and umlauts, German quotation marks „...", decimal commas, and "v. Chr." and "n. Chr.".
- Keep headings, paragraph breaks, tables, italics and every [VERIFY] exactly in place. Headings in German follow German capitalisation.
- Translate everything, add nothing, leave nothing out and correct nothing. If a statement in the original looks wrong, translate it and put [VERIFY] after it.
- Translate the last line "Related: ..." as "Verwandt: ..." and keep the English titles in it.

Return only the translation.

ARTICLE:
{{markdown}}
