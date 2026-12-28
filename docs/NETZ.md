# Neuronales Netz zwischen den Artikeln

Stand 2026-12-27. Eigene Seite `web/netz.html` (Link „Netz“ im Kopf und in der Fußzeile von `index.html`), getrennt von `app.js`/`style.css`. Ohne externe Bibliothek, ohne Netzaufrufe, läuft auch per `file://`.

## Dateien

| Pfad | Inhalt |
|---|---|
| `tools/alex_graph.py` | rechnet den Graphen (nur Standardbibliothek, keine Modell-/Netzaufrufe) |
| `web/data/graph.json` + `graph.js` | Ergebnis (`.js` = `file://`-Fallback wie bei `images`), ca. 0,3 MB bei 652 Artikeln |
| `web/netz.html`, `web/netz.js`, `web/netz.css` | Oberfläche (Canvas, Panel, Listenansicht) |
| `tools/alex_site_test.js` | Blöcke `netzData()` und `netzSmoke()` |

## Neu berechnen

```
py -3 tools/alex_graph.py            # [--k 7] [--paths 20] [--minsim 0.12]
```

Liest `web/a/*.json` und `web/data/tree.json` (und nur lesend `web/app.js` für die Domänenfarben). Nach jedem Lauf von `alex_site.py` neu ausführen, weil sich Artikel und Titel ändern. `alex_site.py` löscht `web/data` nicht und überschreibt `graph.*` nicht (geprüft: es schreibt nur seine eigenen Dateien).

## Kantentypen (Bitmaske in `graph.json`)

| Bit | Typ | Quelle | Gewicht |
|---|---|---|---|
| 1 | Erwähnung | Artikeltitel im Text eines anderen Artikels (Wortfolge, Einzelwörter nur ab 9 Zeichen, zu generische Titel in >8 % der Artikel fallen weg, max. 15 je Artikel), Artikel-Links, „See also“ | 0,62–0,9 |
| 2 | Ähnlichkeit | TF-IDF-Kosinus (eigene Implementierung, 50 stärkste Terme je Artikel, Terme in >5 % der Artikel verworfen), Top-7 je Knoten, Mindestwert 0,12 | Kosinus ×1,4 |
| 4 | Gleiches Gebiet | Kante zum Hub des Unterthemas bzw. zum Überblicksartikel der Domäne | 0,2–0,3 |
| 8 | Nachbargebiet | Hub-zu-Hub, die 3 am stärksten querverbundenen Domänen (aus den Inhaltskanten berechnet; `DOMAENEN-ERWEITERUNG-2.md` gibt es noch nicht, falls sie Nachbarn nennt, hier ergänzen) | 0,25 |
| 16 | Jahr/Ort | seltene gemeinsame Jahreszahlen und Ortsnamen (je 2–14 Artikel), max. 3 je Knoten | 0,22–0,55 |

Mehrere Signale auf demselben Paar werden zu `1 − Π(1 − w)` verrechnet (Prozentwert). **Grad** = Zahl der Inhaltskanten (Typ 1, 2, 16); Gebiet/Nachbargebiet zählen nicht, sonst wäre jeder Artikel verbunden.

## Struktur von `graph.json`

`domains[{s,n,h,c,hub,nb}]` (Slug, Name, Farbton, Anzahl, Hub-Artikel, Nachbarindizes) · `nodes[[id,Titel,domIdx,Grad,Wörter]]` · `edges[[a,b,mask,gewicht%]]` (Knotenindizes, a<b) · `back{id:[ids]}` („Erwähnt in“, max. 30) · `isolated[ids]` (Grad ≤ 1) · `domstat[[domIdx,Artikel,Ø Grad,isoliert]]` (schwach vernetzte Gebiete zuerst) · `paths[{id,t,steps[ids]}]`.

**Lernpfade**: gewichteter kürzester Weg (Kosten 1/(0,15+w)) zwischen den am stärksten vernetzten Artikeln zweier Domänen, nur Pfade mit 4–7 Schritten; Auswahl nach Gewicht und Zahl durchquerter Domänen, jede Domäne höchstens zweimal Start/Ziel, wenig Überlappung. Die Titel („A → B“) sind maschinell, keine redaktionelle Kuratierung.

## Oberfläche

- **Gesamtnetz**: Kräftelayout im Browser (Gitter-Abstoßung statt n², Federn entlang der Inhaltskanten, Anziehung zum Domänenzentrum), in Zeitscheiben berechnet, flüssig auch bei einigen tausend Knoten. Farbe = Domäne (gleiche Töne wie die Hauptseite). Querverbindungen zwischen Domänen sind absichtlich blass.
- **Ego-Netz** (`netz.html?id=<id>[&hops=1]`): 1–2 Hops (max. 24 + 3 je Nachbar, höchstens 110 Knoten), Mitte fest. Hover/Klick lässt Impulse zu den Nachbarn laufen und aktiviert sie.
- **Panel „Artikel“**: Titel, Gebiet, Kantentypen, Nachbarn, „Erwähnt in“, Buttons „Artikel lesen“ (`../index.html#/a/<id>`), „Folien“ (`…/slides/1`), „Ego-Netz zeigen“.
- **Lernpfade**: Liste, Schrittanzeige, Zurück/Weiter, Pfad wird auf der Karte hervorgehoben.
- **Überrasch mich**: Nachbar (zur Not 2. Hop), dessen Domäne weder gleich noch Nachbardomäne ist, dann Ego-Netz.
- **Qualität**: isolierte Artikel (Grad 0–1) und Gebiete mit niedrigem Ø-Grad; Klick auf ein Gebiet filtert die Karte.
- Suche (Titel), Domänenfilter, Zoom/Pan per Maus, Touch (Pinch) und Tasten.

## Barrierefreiheit und Sicherheit

Canvas ist fokussierbar: Pfeile verschieben, `+`/`−` zoomen, `0` einpassen, `N`/`P` nächster/vorheriger Nachbar, `Enter` Details, `Esc` Auswahl aufheben. Als Textalternative gibt es die **Listenansicht** (alle Nachbarn bzw. die am stärksten vernetzten Artikel, als Buttons) und eine Live-Region für Ansagen. `prefers-reduced-motion`: keine Impulse, statische Hervorhebung. Mobil ab 390 px ohne horizontalen Scroll (Panel unter der Karte). Ausgabe nur per `textContent`/DOM-Methoden, keine externen Hosts, `<meta name="robots" content="noindex">`, alle Pfade relativ.

## Grenzen

- Erwähnungen per Titelsuche können Fehltreffer enthalten (Mehrdeutigkeiten); Ähnlichkeit ist lexikalisch, nicht semantisch. Spätere Verbesserung: Embeddings als zusätzlicher Typ.
- Die Domänen-Nachbarschaft ist berechnet, nicht redaktionell.
- Kleine Domänen mit 1–2 Artikeln erscheinen als einzelne Punkte am Rand; sie sind der Hinweis, wo noch Themen fehlen.
