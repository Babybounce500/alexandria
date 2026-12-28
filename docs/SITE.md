# Alexandria Website

Statische Seite ohne Framework, ohne CDN, ohne Server-Code. Alles läuft im Browser, auch offline (`index.html` per Doppelklick).

## Dateien

| Pfad | Inhalt |
|---|---|
| `index.html` | Einstieg (Repo-Root, damit GitHub Pages ihn findet) |
| `web/app.js` | Oberfläche, Hash-Routing, Markdown-Renderer |
| `web/search.js` | Suchmaschine (läuft auch in Node, wird vom Test benutzt) |
| `web/style.css` | Layout im KI-Kurs-Stil, Hell/Dunkel, responsiv; `web/fonts/` Orbitron |
| `web/data/*.json` (+ `*.js`) | `index` (Suchindex), `tree`, `related`, `stats`, `corpus` (Markdown aller Artikel). Die `.js`-Kopien sind der Fallback für `file://`, wo `fetch` blockiert ist. |
| `web/a/<id>.json` | Artikel einzeln (Text, Badges, Review-Notizen, Quellen, Verwandte, Vor/Zurück), lazy geladen |
| `web/netz.html`, `netz.js`, `netz.css`, `data/graph.*` | Neuronales Netz zwischen den Artikeln, siehe `docs/NETZ.md` (Daten: `tools/alex_graph.py`) |
| `tools/alex_site.py` | Generator (nur Python-Standardbibliothek) |
| `tools/alex_site_test.js` | Tests (Node, ohne Pakete) |

Gesamtgröße `web/` ca. 11 MB.

## Befehle

```
py -3 tools/alex_site.py                 # Daten neu erzeugen (nach JEDEM Lauf von alex_run.py / Review / Factfix)
node tools/alex_site_test.js             # Daten- und Suchtests + Chrome-Smoketest (file://)
node tools/alex_site_test.js --no-browser
```

`alex_site.py` liest nur (`catalog.json`, `works/`, `reviewed/`, `fixed/`, `factcheck/`, `factfix-backup/`) und schreibt nur nach `web/`. Es ändert weder den Katalog noch Artikel.

## Ordnungslogik

- **Baum**: Domäne (26) → Unterthema → Artikel, so wie `catalog.json` (`path`) und `tools/taxonomy.js` es vorgeben. Der Überblicksartikel einer Domäne steht oben, Artikel eines Unterthemas, die dessen Namen tragen, stehen kursiv zuerst. Blätter ohne Unterthema liegen in „Weitere Themen“. Vor/Zurück folgt der Baumreihenfolge.
- **Status** (Spalte `status` im Katalog, die Wahrheit): `planned`, `drafted`, `gate_failed`, `reviewed`, `approved`, `published`. Bisher ist praktisch alles `drafted`, weil die Review-Stufen noch nicht in den Katalog zurückgeschrieben werden.
- **Qualitätsstufe** (aus den vorhandenen Dateien abgeleitet, je Werk die weiterverarbeitetste Fassung `fixed > reviewed > works`):
  0 KI-Entwurf (nur `works/`) · 1 mechanisch bereinigt (`fixed/`) · 2 KI-Review durch Sonnet (`reviewed/`) · 3 Review + Faktencheck (`factcheck/`, bei 11 Artikeln zusätzlich „Fakten korrigiert“ aus `factfix-backup/`).
- **Sensibel**: `tier = sensitive` (Katholizismus, Religion/Philosophie, Recht/Politik, Medizin, Wirtschaft). „Sensibel ohne Review“ = Stufe < 2.
- **[VERIFY]**: Zähler je Artikel; die Statistikseite listet alle mit Textstelle.
- **Verwandte Artikel**: TF-IDF-Kosinus (offline in Python) plus Verweise aus `related` und „See also“/„Related:“-Abschnitten (Titel werden gegen den Katalog aufgelöst).
- Nichts ist „menschlich freigegeben“. Jede Artikelseite zeigt dafür das Hinweisbanner.

## Suche

Komplett im Browser. Beim ersten Fokus des Suchfelds wird `corpus.json` (ca. 3 MB) geladen und der Index in <1 s gebaut.

| Eingabe | Wirkung |
|---|---|
| `neural network` | alle Wörter, Treffer mit allen Wörtern zuerst |
| `"black death"` | exakte Phrase |
| `pope -avignon` / `-"holy see"` | Ausschluss |
| `backprop` | Präfix (ab 3 Zeichen) |
| `neural netwrk` | Tippfehler (Distanz 1 ab 4 Zeichen, 2 ab 8) und „Meintest du …?“ |
| `ML`, `RAG`, `GPU` | Abkürzungen ↔ Langform (aus dem Text „Name (ABK)“ gewonnen plus feste Liste) |
| `maschinelles Lernen`, `Wikinger`, `Ägypten` | Deutsch → englische Artikel (kleines Wörterbuch in `search.js`, Umlaute egal) |

Ranking: BM25 mit Feldgewichten Titel 5, Tags 3, Überschriften 2, Text 1, Bonus für Titeltreffer. Filter: Domäne, Status, Qualität, Länge, sensibel, mit [VERIFY]. Sortierung: Relevanz, A–Z, Länge, Qualität. Tastatur: `/` Suche fokussieren, Pfeile + Enter in Vorschlägen und Trefferliste, `Esc` leert.

Neue Synonyme: `DE_SYN` in `web/search.js` oder die feste Liste in `alex_site.py` (`syn |= {…}`).

## Routen

`#/` Start · `#/d/<domain>` · `#/a/<id>` · `#/search?q=…&d=…&ql=…&st=…&len=…&s=1&v=1&sort=…` · `#/stats`

## noindex

`index.html` enthält `<meta name="robots" content="noindex">`. Entfernen, sobald Daniel die Seite freigibt: diese eine Zeile (markiert mit Kommentar) löschen, neu pushen. Zusätzlich optional `robots.txt` anlegen.

## GitHub Pages aktivieren

Repo → Settings → Pages → Source „Deploy from a branch“ → Branch `main`, Ordner `/ (root)` → Save. Adresse: https://babybounce500.github.io/alexandria/ . `web/` und `index.html` müssen eingecheckt sein (`web/data`, `web/a` sind generiert, aber gehören ins Repo, weil Pages kein Python ausführt). Der Ordner `tools/`, `works/` usw. wird mit veröffentlicht, weil Pages den Root ausliefert; die MASTER-Rohdaten gehören nicht ins Repo.

## Bekannte Grenzen

- Review-Notizen und Quellen gibt es im `file://`-Modus nicht (nur über Webserver/Pages), Text und Suche funktionieren.
- Deutsch-Suche beruht auf einem kleinen Wörterbuch; die Artikel selbst sind englisch.
- Der Status im Katalog spiegelt Review/Faktencheck noch nicht wider; die Qualitätsstufe kommt aus den Dateien.

## Design (Look and Feel des englischen KI-Kurses)

Vorlage: `E:\AI-COURSE-LIVE` (`kunde.css`, `kopf.js`). Gleiche Tokens (Navy/Teal/NVIDIA-Grün, Hell-Variante weiß mit dunkelgrünem Akzent), Orbitron für Überschriften, runde Karten mit feiner Randlinie, Tag-Pillen, Fokus-Ring in Gelb. **Dunkel ist Standard**, Umschalter in der Kopfzeile (`localStorage` `alex-theme`).

- **Kopfzeile**: Logo „ALEXANDRIA“, Navigation (Start, Wissensgebiete, Statistik, Suche), Suchleiste mit `/`-Hinweis, Link „AI Course“ (https://babybounce500.github.io/ai-course-en-preview/), Hell/Dunkel. Unter 1100 px Burger mit Drawer (Navigation + Wissensbaum), unter 760 px Such-Symbol statt Leiste (Suchseite hat eigenes Feld).
- **Start**: Hero mit Suchfeld und Chips, Kennzahlen, 26 farbige Gebietskarten (SVG-Symbol, Fortschrittsbalken, 3 Beispielartikel), „Zuletzt verbessert“, „Entdecken“ (Zufallsartikel), A–Z.
- **Routen neu**: `#/domains` (Gebietsübersicht mit Filter). Gebietsseite: Kopf mit Zahlen, Unterthemen als Kartengruppen. Artikel: Lesespalte 70ch/18px/1.7, sticky Inhaltsverzeichnis mit Abschnitts-Hervorhebung, Lesefortschritt oben, Tag-Pillen, Verwandte als Karten, Vor/Zurück, „Nach oben“.
- **Statistik**: Donut (SVG) und Balken (CSS) im Kursstil, Tabelle bleibt.
- **Barrierearmut**: Sprunglink, ARIA, Fokus-Ring, `prefers-reduced-motion`, 44-px-Ziele.
- **Schriften** (`web/fonts/`, lokal, kein CDN): Orbitron Variable (woff2), Lizenz **SIL OFL 1.1** (`web/fonts/OFL.txt`).
- Tests: Selektor „verwandte Artikel“ im Test jetzt `.rel-grid .acard`.

## Slides-Lesemodus
Jede Artikelseite hat den Button "Als Slides lesen" (Taste S). Der Artikel wird clientseitig in `web/app.js` (`buildDeck`) aus dem vorhandenen Markdown in Folien zerlegt: Titelfolie, je Abschnitt Folien mit ca. 60-90 Wörtern (Tabellen, Listen, Code eigene Folie), Schlussfolie mit verwandten Artikeln und Prüfhinweis. Inhalt kommt aus demselben Whitelist-Renderer wie der Artikel (nur DOM-Methoden).
- Route: `#/a/<id>/slides/<n>` (Browser-Zurück blättert zurück).
- Tasten: Pfeile, Leertaste (Shift+Leertaste zurück), Bild auf/ab, Home/End, G oder T Inhaltsverzeichnis, F Vollbild, + / - Schriftgröße (wird gemerkt), Esc zurück zum Artikel, S ebenfalls beenden. Touch: Wischen; Klick auf die Ränder.
- Gestaltung in `web/style.css` (Abschnitt "Folien-Lesemodus", Klasse `.slv`), Tests in `tools/alex_site_test.js`.

## Lehr-Folien (27.12.)
Der Folienmodus zeigt jetzt standardmäßig **Lehr-Folien** (Key Facts, Zeitstrahl, Kernpunkte, Definition, Vergleich, Ablauf, Merksatz, Quiz, Zusammenfassung) aus `web/slides/<id>.json`, bei fehlender Datei mit automatischen Folien aus dem Text (Rückfall im Browser). Taste V schaltet auf die bisherigen Volltext-Folien um, Pfeil rechts blendet Schritte einzeln ein, A zeigt alles. Schema, Validierung und Befehle: `docs/SLIDES.md`. Tests: `node tools/alex_site_test.js`.

## Bilder (Wikimedia Commons, 27.12.)
Daten: `web/data/images.json` (+ `images.js` als `file://`-Fallback, beide von `tools/alex_images.py` erzeugt; Kurzform enthaelt jetzt auch `licenseUrl`). Regeln und Attribution: `docs/IMAGES.md`.
- **Artikel**: `<aside class="aimg">` mit `<figure>` (Desktop rechts neben dem Intro, mobil im Textanfang nach dem Inhaltsverzeichnis), `loading=lazy`, `width/height` aus den Daten, `alt` = Titel, Caption `Foto/Bild: Urheber, Lizenz (verlinkt), via Wikimedia Commons (verlinkt)`, Klick oeffnet Lightbox (Esc schliesst). Darunter Knopf `Auf Wikipedia lesen ↗` (nur mit `wikipediaUrl`), Hinweis `Bildzuordnung automatisch – Fehler melden` (GitHub-Issues) und am Artikelende der Dank-Text mit `donate.wikimedia.org`. Kein Wikimedia-Logo.
- **Folien**: Titelfolie (Lehr- und Volltext-Modus) mit Bild als eigener Spalte (mobil oben), nie Text ueber dem Bild, kein Hintergrundbild; Abschnittsfolien (definition, bullets, process, list, callout) bekommen reihum die `more[]`-Bilder klein (Thumb 500 px) neben dem Text; Caption `Urheber · Lizenz · Commons`; Schlussfolie mit Wikipedia-Knopf und Dankzeile.
- **Sicherheit/Last**: Host-Whitelist `upload.wikimedia.org` in `safeThumb` (`thumb.wikimedia.org` wird umgeschrieben, Query entfernt), zusaetzlich CSP `img-src` in `index.html`; `referrerpolicy=no-referrer-when-downgrade`; nur `textContent`/DOM. Eintraege ohne `status ok`, mit ungueltigen Massen oder fremdem Host werden ignoriert. Ladefehler (`onerror`) blenden Bild und Caption aus, Layout bleibt stabil. Ohne Eintrag (sensibel, lebend, kein Treffer) rendert alles wie vorher.
