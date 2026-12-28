# Lehr-Folien

Der Folienmodus (Taste S auf jeder Artikelseite) kennt zwei Arten:

- **Lehr-Folien** (Standard): gekürzte, lehrende Folien mit Layouts und Animationen. Daten kommen aus `web/slides/<id>.json`; gibt es keine Datei, baut der Browser deterministisch „automatische“ Lehr-Folien aus dem Artikeltext (Rückfall `auto`, kein Modell).
- **Volltext-Folien** (Taste V oder Knopf in der Kopfzeile): die bisherige Zerlegung des Fließtexts in 60 bis 90 Wörter je Folie. Bleibt als Rückfall erhalten.

Die Lehr-Folien sind eine Kurzfassung. Maßgeblich ist immer der Artikel; Titelfolie und Schlussfolie sagen das.

## Ablauf (Fließband-Stufe `slides`)

1. Aufruf 1 (`write`): Nemotron schreibt den Fließtext, Gate wie bisher.
2. Aufruf 2 (`slides`, `tools/alex_slides.py`): eigener Request. Der **fertige, rohe Artikeltext steht komplett im User-Prompt**, der Systemprompt (`prompts/system/slides.md`) enthält Schema und Regeln. So entsprechen die Folien dem Fließtext.
3. Maschinelle Validierung. Bei Fehlern gehen die Befunde an das Modell zurück, höchstens 2 Neuversuche (3 Aufrufe). Danach Rückfall `auto` (ohne Modell), der Artikel in `work/slides_pending.json` zur späteren Neuerzeugung vermerkt. `catalog.json` wird nie angefasst.
4. Ausgabe: `web/slides/<id>.json` plus `web/slides/<id>.js` (für `file://`, wie `web/data/*.js`).

## Folienstruktur

Je **Abschnitt (`## Überschrift`) genau eine Lehrfolie** (sehr lange Abschnitte höchstens eine Folgefolie), dazu Titelfolie (vom Renderer aus `hook` und Artikeldaten), Key-Facts-Folie (falls genug harte Fakten), genau ein Quiz, genau eine Zusammenfassung und die Schlussfolie (vom Renderer: verwandte Artikel, Prüfhinweis). Das Layout je Abschnitt wählt das Modell passend zum Inhalt.

## Schema (`web/slides/<id>.json`)

```json
{"v": 1, "id": "middle-ages-al-jazari", "title": "Al-Jazari",
 "hook": "ein Satz, max. 30 Wörter",
 "slides": [ ... ],
 "generator": {"mode": "ai|auto", "model": "...", "created": "...", "tries": 1, "warnings": []}}
```

Jede Folie enthält zusätzlich `narration`: einen englischen Sprechertext mit 25–70 Wörtern in ganzen Sätzen. Er spricht den Folieninhalt aus und verwendet keine neuen Fakten, Zahlen oder Namen. Bei Bestandsfolien ohne dieses Feld baut `tools/alex_narration.py` nur das fehlende Feld aus Artikel und Folientext; vorhandene Narration bleibt unverändert.

Gemeinsame Felder jeder Folie: `type` (Pflicht), `title` (max. 8 Wörter), `src` (Abschnittsüberschrift im Artikel, wörtlich; wird als „Im Artikel: …“ angezeigt).

| `type` | Felder | Grenzen | Darstellung |
|---|---|---|---|
| `keyfacts` | `facts: [{value, label}]` | 3 bis 6 Kacheln, `value` kurz (Zahl/Name), `label` max. 14 Wörter | Kacheln, gestaffelt eingeblendet, Zähler zählt hoch (Jahreszahlen nicht) |
| `timeline` | `events: [{when, what}]` | 3 bis 7, `what` max. 25 Wörter | Zeitstrahl baut sich auf, mobil senkrecht |
| `bullets` | `bullets: [{term, text}]` | 1 bis 4, `term` kommt in `text` vor und wird hervorgehoben | Schritte: Pfeil rechts blendet Punkt für Punkt ein |
| `definition` | `term`, `text`, optional `example` | | großer Begriff, Definition |
| `compare` | `columns: [{head, points[]}]` | 2 bis 3 Spalten, je bis 4 Punkte | Spaltenkarten |
| `process` | `steps: [{head, text}]` | 2 bis 7 | nummerierte Kette, schrittweise |
| `callout` | `variant: didyouknow|remember|quote`, `text` | | Merksatz / „Wusstest du?“ |
| `list` | `items: [{label, text}]` | 2 bis 8 | Kachelübersicht (Orte, Teile, Personen) |
| `quiz` | `question`, `answer`, optional `choices[]` | 1 pro Artikel | Antwort per Knopf oder Pfeil aufdecken |
| `summary` | `points[]` | genau 3 | drei Merksätze, schrittweise |

Titelfolie, Schlussfolie und „related“ erzeugt der Renderer aus den Artikeldaten (Verwandte, Prüfstand, `[VERIFY]`, Sensibel); sie stehen nicht im JSON.

## Maschinelle Validierung (`alex_slides.py: validate`)

- JSON-Schema: erlaubte Typen, Mengen je Typ (oben), `hook` vorhanden, 4 bis 22 Folien, Quiz und Zusammenfassung vorhanden.
- Längen: Punkt, Schritt, Ereignis max. 25 Wörter; Hook max. 30; Titel max. 12.
- **Narration:** 25–70 Wörter, ganze Sätze, keine neuen Fakten; bei neuen Läufen ist das Feld Pflicht. Bestandsdateien können bis zum Nachlauf ohne Feld bleiben.
- **Zahlen:** jede Zahl, Jahreszahl und Menge in jeder Folie muss im Artikeltext stehen (`1,200` gleich `1200`; Ziffern 1 bis 12 sind erlaubt, wenn der Artikel das Zahlwort schreibt). Keine neu berechneten Zahlen.
- **Namen:** jedes mitten im Satz großgeschriebene Wort muss im Artikel vorkommen.
- Keine URLs, kein HTML, keine Zitatnummern, kein `[VERIFY]`.
- **Abdeckung:** jeder `##`-Abschnitt braucht eine Folie, deren `src` die Überschrift ist.
- Mechanisch gekürzt (ohne Inhalt zu ändern): zu lange Listen, Alias-Felder (`items`/`points` statt `bullets`).

Der Renderer prüft zusätzlich beim Laden (`normSlide`): unbekannte Typen und zu kleine Folien fallen weg, Texte werden von Tags befreit und gekürzt. Es gibt keinen `innerHTML`-Pfad für Folientexte, nur `textContent`.

## Rückfall `auto`

Deterministisch, ohne Modell (identische Logik in `web/app.js: autoSlides` und `tools/alex_slides.py: auto_slides`): Key Facts per Regex aus Jahren und Zahlen (Eigenname, falls zu wenige), Definition aus dem ersten Satz, Zeitstrahl aus Sätzen mit Jahren, je Abschnitt Kernpunkte aus den Satzanfängen, Lückentext-Quiz aus einem Satz mit Jahr, Zusammenfassung aus den Abschnittsanfängen. Der Browser nutzt ihn für jeden Artikel ohne `web/slides/<id>.json`, damit der Modus nie schlechter ist als der Volltext.

## Bedienung

| Taste | Wirkung |
|---|---|
| Pfeil rechts, Leertaste, Wischen links | nächster Schritt, danach nächste Folie |
| Pfeil links, Wischen rechts | vorherige Folie (vollständig sichtbar) |
| A | alle Schritte der Folie zeigen (Quiz: Antwort) |
| V | Lehr-Folien / Volltext-Folien |
| G | Inhaltsverzeichnis |
| F, + / - | Vollbild, Schriftgröße |
| Home, End, Esc, S | erste, letzte Folie, zurück zum Artikel |

Route: `#/a/<id>/slides/<n>`. `prefers-reduced-motion`: keine Animation, alle Schritte sofort sichtbar, Zähler zeigt den Endwert. Fortschritt: Balken unten und Ring in der Kopfzeile.

## Befehle

```
py tools/alex_slides.py one --id <id> [--out DIR] [--no-model]       # eine Folienserie
py tools/alex_slides.py validate --id <id>
py tools/alex_slides.py --all --resume [--limit N] [--domain D]      # Batch; Fortschritt work/slides_progress.json
py tools/alex_slides.py status | estimate
py tools/alex_narration.py --all --resume       # nur fehlende Narration in Bestandsfolien ergänzen
py tools/alex_narration.py --id <id> --dry      # Probelauf ohne Schreiben
py tools/alex_run.py run --domains-new --limit 100 --prompt-set v3 --with-slides   # Artikel + Folien, je Artikel direkt nach dem Gate
```

Notbremse `work/STOP`. Rohantworten des Modells liegen in `work/slides-raw/`. Ein Worker, nie parallel; bei 429 Pause 20/40/80/160 s (oder Retry-After).

## Dauer und Hochrechnung (gemessen 27.12.)
Gemessene Folienaufrufe (Nemotron, ein Worker): 16,2 s, 14,5 s, 30,3 s, 14,3 s, 14,6 s, 18,6 s, im Mittel rund 18 s je Aufruf. Mit Neuversuchen (etwa jeder dritte Artikel braucht einen zweiten Aufruf) gerechnet etwa 25 s je Artikel.

| Umfang | Aufrufe | Dauer einzeln |
|---|---|---|
| 552 Bestandsartikel | rund 700 | rund 3,8 h |
| 3.893 Artikel | rund 5.200 | rund 27 h |
| 100 Artikel (Testlauf) | rund 130 | rund 40 min, zusätzlich zum Schreiben |

Bei 429 verlängert sich die Zeit um die Pausen. Der Batch (`--all --resume`) wurde nicht gestartet.
