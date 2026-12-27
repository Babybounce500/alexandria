---
id: summary-2-sentences
version: v3.0
zweck: "Zusammenfassung in genau zwei Saetzen fuer Karten und Suche"
stufe: summary
modell: nvidia/nemotron-3.5-super-vl-120b-a12b
temperatur: 0.2
max_tokens: 160
platzhalter: ["markdown", "title"]
---
Summarise the article "{{title}}" in exactly two sentences, 30 to 50 words in total.
Sentence 1 says what it is and where or when it belongs. Sentence 2 gives the single most interesting fact that the article supports.
Use only facts from the article and no detail marked [VERIFY]. Do not write "this article". No heading, no quotation marks. Return only the two sentences.

ARTICLE:
{{markdown}}
