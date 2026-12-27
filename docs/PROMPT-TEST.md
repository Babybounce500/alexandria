# Prompt-Test v2 gegen v3

27.12.2026. Drei echte Aufrufe mit v3, nacheinander, gleiches Modell (Nemotron 120B, ohne Denkmodus). Für v2 dienen die vorhandenen Rohentwürfe derselben Themen aus `works/`.

**Ergebnis: v3 ist noch nicht nachweislich besser.** Verweise und Überschriften im Text sind besser, die Artikel wurden aber zu kurz. Ich habe den Prompt danach geändert; die geänderte Fassung ist nicht getestet, weil das Budget von 3 Aufrufen verbraucht war.

| Thema | Prompt | Wörter | H2 | `[VERIFY]` | Jahre je 100 W. | Eigennamen je 100 W. | Verweise im Katalog | wie Wikipedia |
|---|---|---|---|---|---|---|---|---|
| Glassmaking | v2 | 638 | 6 | 0 | 0,0 | 1,1 | 2 von 6 | 0,0 % |
| | v3 | 635 | 6 | 0 | 0,0 | 1,3 | 6 von 6 | 0,0 % |
| Mycology | v2 | 711 | 6 | 0 | 0,1 | 2,5 | 1 von 6 | 1,4 % |
| | v3 | 482 | 5 | 0 | 0,4 | 1,7 | 6 von 6 | 0,0 % |
| Bermuda Triangle Legend | v2 | 871 | 5 | 0 | 0,8 | 3,7 | 0 von 6 | kein Vergleich |
| | v3 | 383 | 4 | 0 | 0,8 | 4,7 | 6 von 6 | kein Vergleich |

Zeit je v3-Aufruf: 11 bis 13 Sekunden. Alle sechs Texte bestehen die Strukturprüfung. Bei nur drei Themen sind kleine Unterschiede Zufall.

## Was besser wurde
- **Verweise:** 18 von 18 zeigen auf Katalogtitel, bei v2 nur 3 von 18. Einige passten allerdings schlecht („Wollemi Pine“ bei Mycology).
- **Handwerk:** Glassmaking beschreibt den Ablauf und woran man erkennt, dass das Glas so weit ist. v2 zählt Verfahren auf.
- **Legende und Beleg:** Der Bermuda-Artikel trennt Erzählung, Belege und Deutung.

## Was nicht besser wurde
- **Länge:** Zwei von drei Texten liegen weit unter dem Ziel. Vermutlich ahmt Nemotron die Länge des gekürzten Musters nach.
- **Weniger Einzelheiten durch die Kürze:** Dem v3-Bermuda-Text fehlen Vincent Gaddis und das Schiff USS Cyclops, die v2 nennt.
- **Prompt-Wörter als Überschrift:** „The story as it is told“, „Explanations“ und „Afterlife“ stammen aus meiner Anweisung.
- **Ehrlichkeit:** kein einziger `[VERIFY]`-Marker, auch bei v2 nicht.
- **Fehler:** v3 schreibt, geblasenes Glas zeige eine Naht am Ansatz der Pfeife. Üblich ist eine Heftnarbe am Boden, keine Naht.

## Änderungen danach
1. Längenplan in Zahlen direkt vor der Antwort (Einleitung 60 bis 80 Wörter, 5 Abschnitte zu 120 bis 160).
2. Verbot, Wörter der Anweisung als Überschrift zu nehmen, mit gutem und schlechtem Beispiel. Das Gate meldet solche Überschriften.
3. Unpassende Verweise dürfen wegfallen; das Gate ergänzt Titel, die im Text vorkommen.

## Entscheidung nach dem Schaufenster-Lauf
v3 wird übernommen, wenn von den 30 Artikeln mindestens 25 über 600 Wörter haben, höchstens 3 eine Schablonen-Überschrift tragen und der Faktencheck nicht schlechter ausfällt als bisher (98,6 % bestätigt). Sonst zuerst das Muster weglassen (`build_write(w, shots=0)`) und erneut mit wenigen Themen testen.

Die drei v3-Texte und das Vergleichsskript liegen lokal in `work/prompt-test/`.
