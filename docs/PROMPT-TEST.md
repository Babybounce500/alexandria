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

## Test Fließband `write` + `slides` (27.12., zwei getrennte Aufrufe)

Ablauf: Aufruf 1 schreibt den Artikel (Prompt-Satz v3, Gate wie bisher), Aufruf 2 (`tools/alex_slides.py`, `prompts/system/slides.md`) bekommt den fertigen Artikeltext komplett im User-Prompt. Drei neue Priorität-1-Themen aus neuen Domänen, je 1 Artikelaufruf und 1 Folienaufruf (6 Aufrufe, einzeln, kein Neuversuch). Ausgabe nur in `work/v4-test/` (`articles/`, `slides/`, `result.json`), kein Eintrag in `catalog.json`, `works/` oder `web/`.

| Thema (Typ, Domäne) | Wörter | Gate | Abschnitte | Folien | Folien-JSON | Validierung | Dauer Artikel / Folien |
|---|---|---|---|---|---|---|---|
| Otto Lilienthal (person, Aviation and Flight) | 482 | ok | 5 | 11 (Rückfall `auto`) | gültig | **durchgefallen**: Quiz-Antwortoption „Germany“ steht nicht im Artikel | 19,7 s / 14,3 s |
| Daisugi (technique-craft, Forests and Woodlands) | 562 | ok | 5 | 8 | gültig | bestanden | 14,2 s / 14,6 s |
| Budj Bim Eel Traps (place, Fisheries and Aquaculture) | 409 | ok | 5 | 8 | gültig | bestanden | 9,7 s / 18,6 s |

Befunde:
- Alle drei Antworten waren gültiges JSON, kein Abbruch durch Länge. Zwei von drei bestanden die Validierung im ersten Versuch. Der dritte scheiterte an einer erfundenen Quiz-Antwortoption; im Produktivlauf geht der Befund mit zwei Neuversuchen zurück ans Modell, erst danach greift der Rückfall `auto`.
- Jede Folienserie hat je Abschnitt genau eine Folie (5 von 5) plus Key Facts, Quiz und Zusammenfassung. Die Layouts passen zum Inhalt: Daisugi und Budj Bim nutzen `process` (Beschneiden, Steinkanäle), Budj Bim zusätzlich `timeline` und `list`. Das Modell wählt nicht überall Spezial-Layouts; `bullets` überwiegt.
- Folientexte sind kurz und lehrend (Schritte mit Stichwort, ein Satz je Punkt) und halten Zahlen und Namen des Artikels ein. Der Hook ist ein ganzer Satz mit Neugier-Moment.
- Zum Vergleich der drei bestehenden Artikel (Al-Jazari, Welwitschia, Alexander der Große): beim ersten Versuch scheiterten die Prüfungen nacheinander an (1) Kleinigkeiten im Schema (Modell nannte die Liste `items` statt `bullets`, jetzt per Alias akzeptiert), (2) dem Possessiv „Mahmud's“ als angeblich fehlender Name (Prüfung ignoriert jetzt `'s`), (3) der Ziffer „2“ für das Zahlwort „Two“ (Ziffern 1 bis 12 sind erlaubt, wenn der Artikel das Zahlwort schreibt), (4) einem fehlenden Abschnitt („Legacy“). Der vierte Fall ist ein echter Befund und steht in `work/slides_pending.json`.
- Dauer: im Mittel 15 bis 30 s je Folienaufruf, plus Neuversuche. Hochrechnung in `docs/SLIDES.md` / `alex_slides.py estimate`.
