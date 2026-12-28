# Bilder in Alexandria (Wikimedia Commons)

Stand 2026-12-27. **Keine Rechtsberatung.** Bildzuordnung automatisch, Fehler melden.

## Pipeline

- Skript: `tools/alex_images.py` (nur Daten; Renderer `web/app.js`/`web/style.css` separat).
- Aufruf: `python tools/alex_images.py --ids a,b --extra 1` | `--domain "Music"` | `--all [--status drafted|any]` | `--resume` (vorhandene `web/images/<id>.json` ueberspringen) | `--limit N` | `--dry` (nichts schreiben).
- Ablauf je Artikel: Wikipedia-Seite (en; Titel = `catalog.source.wikipedia` oder Artikeltitel, Redirects folgen, bei Nichtfund Titelvariante nur bei gleicher Wortmenge) -> `pageimages` (Titelbild) -> sonst Commons-Dateisuche nach dem Titel (nur bei sehr guter Dateinamen-Uebereinstimmung) -> Commons `imageinfo` (url, size, mime, extmetadata, Vorschau 960 px) -> Lizenzpruefung. Nichts gefunden = **kein Bild** (nie raten). Begriffsklaerungsseiten: kein Bild.
- Ausgabe: `web/images/<id>.json` (alle Felder + `status`), `web/data/images.json` (nur `status: ok`, Kurzform fuer den Renderer: `thumb, w, h, license, author, attributionText, commonsUrl, wikipediaUrl, more[]`).
- Status: `ok`, `none` (kein Titelbild/keine Wikipedia-Seite/Begriffsklaerung), `rejected` (alle Kandidaten abgelehnt, Gruende in `rejected[]`), `skipped-sensitive`, `skipped-living`.
- Cache aller API-Antworten und Log: `work/images-cache/` (nicht committen, `work/` steht in `.gitignore`). Rate: sequenziell, max. 1 Anfrage je 1,5 s, 429 -> Retry-After/Backoff. User-Agent: `AlexandriaBot/0.1 (educational project; contact via GitHub Babybounce500/alexandria)`.

## Regeln

Zugelassen: **CC0**, **Public Domain** (PD-*, auch 'No known copyright'), **CC BY** 2.0/2.5/3.0/4.0 (auch Laender-Ports), **CC BY-SA** 2.0/2.5/3.0/4.0, 'Attribution'-Lizenzen mit klarem Urheber. GFDL nur, wenn die Datei zusaetzlich CC-lizenziert ist (die Commons-Kurzbezeichnung nennt dann die CC-Lizenz).

Abgelehnt: NC, ND, Fair use/non-free, fehlende oder unklare Lizenz, Dateien mit `Restrictions` (Personality/Trademark/...), Marken-Logos, Icons/Platzhalter/Wikimedia-Symbole (Dateiname), Formate ausser JPEG/PNG/WebP/GIF/SVG, Breite unter 400 px, CC BY/BY-SA ohne nennbaren Urheber.

**Kein automatisches Bild** bei: Tier `sensitive` oder Domaenen Catholicism, Religions and Philosophy, Law and Politics, Medicine and Health, Economics/Finance/Business und den neuen sensiblen Domaenen (Military History, Forensic Science, Diplomacy, Public Administration, Labour, Industry/Company Histories, Pilgrimage, Death and Funerary, Veterinary, Dentistry, Nursing, Pharmacy); lebenden Personen (Wikidata: Mensch Q5 ohne Todesdatum P570). Solche Artikel bekommen nur `status: skipped-*`; Bilder dort nur per Hand nach Review.

## Attribution-Format

Fertige Zeile (`attributionText`): `Foto/Bild: <Urheber>, <Lizenz>, via Wikimedia Commons`; bei Public Domain ohne Urheber `Bild: Public domain, via Wikimedia Commons`. Darunter bzw. im Link: Lizenzname verlinkt auf `licenseUrl`, 'Wikimedia Commons' verlinkt auf `commonsUrl` (Dateiseite mit Urheber-/Versionsinfo). Aenderungen (Zuschnitt/Skalierung) im Thumb: 'Ausschnitt/verkleinert' ist bei reiner Skalierung nicht noetig, bei Zuschnitt in der Caption nennen.

## ShareAlike

Die Share-Alike-Bedingung (CC BY-SA) gilt fuer **das Bild** (und Bearbeitungen davon), nicht fuer den Alexandria-Text, der das Bild nur daneben zeigt. Das Bild darf nicht in ein Werk eingebettet werden, das es veraendert (z. B. Collage/Overlay mit Text auf dem Bild): dann waere die Folie eine Bearbeitung unter BY-SA. Auf Folien Bild und Text daher **nebeneinander**, kein Text ueber dem Bild (Titelfolie: Bild als eigener Bereich oder unveraendert als Hintergrund nur bei PD/CC0/CC BY; bei BY-SA Bild-Ausschnitt ohne Textueberlagerung).

## Shoutout-Text (Wikipedia/Wikimedia)

- Button: DE `Auf Wikipedia lesen ↗` | EN `Read on Wikipedia ↗` (Link `wikipediaUrl`, `rel="noopener"`, neuer Tab; nur wenn vorhanden).
- Fusszeile DE: `Bilder aus Wikimedia Commons, Hintergrund aus Wikipedia. Danke an die Freiwilligen der Wikimedia-Projekte. Wikipedia unterstuetzen: https://donate.wikimedia.org`
- Fusszeile EN: `Images from Wikimedia Commons, background from Wikipedia. Thanks to the volunteers of the Wikimedia projects. Support Wikipedia: https://donate.wikimedia.org`
- Kein Wikimedia-/Wikipedia-Logo verwenden und keine Empfehlung durch die Wikimedia Foundation suggerieren (Markenrichtlinie).

## Fehlerbild und Takedown

Falsches, unpassendes oder rechtlich fragliches Bild: Issue unter https://github.com/Babybounce500/alexandria/issues mit Artikel-ID und Bild-URL. Wir entfernen das Bild (Eintrag in `web/images/<id>.json` auf `status: none` setzen, aus `web/data/images.json` loeschen) und pruefen die Lizenz erneut. Rechteinhaber koennen ausserdem direkt auf Commons melden. Haftungsausschluss (im UI als kleiner Hinweis): `Bildzuordnung automatisch, Fehler melden.`

## Hotlinking, Last

- Nur `upload.wikimedia.org`-Thumbs verlinken, **feste Thumb-Groessen** (Standard 960 px; Vorschau- und Kartenansicht kleinere Standardstufen wie 320/640 nutzen), `loading="lazy"`, `width`/`height` aus den Daten setzen (kein Layout-Sprung), `referrerpolicy` Standard, keine Originale einbinden.
- Moderate Nutzung: nicht beim Seitenaufruf alle Bilder laden, nur sichtbare. Bei hohem Traffic Thumbs auf eigenem Hosting spiegeln (Lizenz bleibt, Attribution mitliefern).
- API nur ueber das Skript mit User-Agent und Wartezeit, nie live im Browser.

## Test 27.12.2026 (17 Artikel)

12 Schaufenster-Artikel + 5 Altartikel, `--extra 1`. Ergebnis siehe Bericht in der Uebergabe: 12/12 Schaufenster und 3/5 Altartikel mit Bild; 15 ok / 2 none; Lizenzen: 6x Public Domain, 4x CC BY-SA 3.0, 2x CC BY 4.0, 1x CC BY-SA 4.0, 1x CC BY 2.5, 1x CC BY 3.0 de.

## Eigenbilder (Daniels Bilder, `own: true`)

Seit 27.12.2026 (siehe `docs/IMPORT-DANIEL.md`). Die Regeln oben (Lizenzprüfung, Wikipedia-Button, Dank-Text, Hotlinking) gelten nur für **Wikimedia-Bilder**.

- **Sensible Artikel:** Die Regel „kein automatisches Bild bei Tier `sensitive` und sensiblen Domänen“ gilt **nur für Wikimedia-Bilder**. Eigenbilder von Daniel sind erlaubt, weil sie seine eigenen sind und nicht automatisch zugeordnet werden. Sie hängen trotzdem nur an Katalog-Einträgen, die Daniel oder das Mapping (`tools/alex_import_daniel.py`) bewusst zugeordnet hat; ein früherer Status (`none`, `skipped-sensitive`) steht als `previousStatus` im Datensatz.
- **Daten:** `web/images/<id>.json` mit `status: ok`, `own: true`, `thumb`/`file`/`original: images/own/<datei>` (relativ), `license: All rights reserved`, `author: © Domvs Avrea O.P.N GmbH`, `attributionText: Image: © Domvs Avrea O.P.N GmbH`, leere `commonsUrl`, `wikipediaUrl`, `licenseUrl`. Kurzform in `web/data/images.json` und `images.js` mit denselben Feldern (nur `own`, `thumb`, `w`, `h`, `license`, `author`, `attributionText` und leere Links). Dateien: `web/images/own/` (ASCII-Namen, 1200 px Breite).
- **Renderer (`web/app.js`):** `normImg` akzeptiert `own: true` nur mit einem Pfad, der genau `^images/own/[a-z0-9][a-z0-9._-]*\.(jpg|jpeg|png|webp)$` entspricht (kein Host, kein Schema, kein `..`, keine Query, kein anderer Ordner); der Pfad wird an `BASE` (Ursprung der App) gehängt. Alles andere, auch `own: "true"` oder ein Pfad ohne `own: true`, wird verworfen. Die Whitelist `upload.wikimedia.org` bleibt für Wikimedia-Bilder unverändert streng; die CSP (`img-src 'self' data: https://upload.wikimedia.org`) wurde nicht erweitert.
- **Darstellung:** Caption `Image: © Domvs Avrea O.P.N GmbH` (Text, ohne Links) unter Artikelbild, in der Lightbox und im Folien-Titelbild; kein Wikipedia-Button, kein Hinweis „Bildzuordnung automatisch“, kein Wikimedia-Dank (Artikel und Schlussfolie). Lazy Loading, `width`/`height` und `onerror` (Bild ausblenden, Layout stabil) wie bei Wikimedia-Bildern.
- **Pipeline:** `tools/alex_images.py` überspringt Einträge mit Eigenbild und überschreibt sie nie. Ein vorhandenes Wikimedia-Bild (`status: ok`) wird vom Import nicht durch ein Eigenbild ersetzt. Der Import legt Eigenbilder auch für geplante Themen an; sie werden erst sichtbar, wenn der Artikel existiert.
- **Tests:** `tools/alex_site_test.js` prüft Daten (Pfad, Datei vorhanden, Lizenz/Urheber, keine Commons-/Wikipedia-Links, jede Datei zugeordnet), Rendering (Figure, Caption, gleicher Ursprung, Lightbox, onerror, Folien-Titelbild, sensibler Artikel mit Eigenbild) und 12 feindliche Dateneinträge.

