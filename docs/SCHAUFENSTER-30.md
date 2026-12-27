# Schaufenster-30: Faktencheck und Korrektur

Stand 27.12.2026. 30 Artikel (Priorität 1) von Nemotron geschrieben, per WebSearch/WebFetch (Standard-Modus) gegengeprüft, Texte in `fixed/<Domäne>/<id>.json` überschrieben, Befunde in `work/factcheck/<id>.json` (Format wie `alex_line.py`: claims mit signal/fact/sources). Katalog (`catalog.json`) wurde nicht angefasst, `stage` bleibt `gated`, `status` bleibt `drafted`; `reviewed/approved` setzt nur ein Mensch.

Signalzuordnung in den Factcheck-Dateien: CONTRADICTED = Behauptung korrigiert, NOT_FOUND = ohne Beleg gestrichen, PARTLY = abgeschwächt, CONFIRMED = bestätigt; das Feld `action` nennt die Handlung im Klartext.

| Artikel | Wörter vorher | nachher | Korrekturen | Quellen | Offene Punkte | Risiko |
|---|---|---|---|---|---|---|
| Marshall Islands Stick Charts (`seafaring-and-navigation-marshall-islands-stick-charts`) | 513 | 608 | 4 | 3 | Ratak/Ralik-Namen und 'Squadron'-Satz nur aus Wikipedia; Winkler-Original nicht eingesehen | niedrig |
| Sea Silk (`textiles-and-dress-sea-silk`) | 549 | 615 | 5 | 2 | Vigo-Anspruch und Ausbeute umstritten, im Text als Behauptung markiert; 150 Muscheln/Handschuhe aus Wikipedia | mittel |
| Vegetable Lamb of Tartary (`mythology-and-folklore-vegetable-lamb-of-tartary`) | 559 | 558 | 4 | 2 | Yeduah-Datum (436 n. Chr.) und Etymologie 'baranets' nur aus Sekundärquellen | niedrig |
| Barnacle Goose Myth (`mythology-and-folklore-barnacle-goose-myth`) | 663 | 636 | 5 | 1 | Innocent-III-Verbot als Gerücht gekennzeichnet; Bacon/Ray/Olaus Magnus entfernt | niedrig |
| Tsukumogami (`mythology-and-folklore-tsukumogami`) | 411 | 577 | 5 | 4 | Tsukumogami-ki-Inhalt (Shingon-Lehre) aus Fachartikeln, Datierung nur 'Muromachi' | niedrig |
| Yakhchal (`buildings-and-monuments-yakhchal`) | 582 | 559 | 5 | 1 | '400 v. Chr.' nur Wikipedia; keine Detailquelle zu Abarkuh/Meybod | mittel |
| Living Root Bridge (`buildings-and-monuments-living-root-bridge`) | 459 | 637 | 4 | 4 | Regenfallwerte schwanken (11.700 bis 17.800 mm); Alter der Brücken Schätzung | niedrig |
| Rai Stones (`trade-routes-and-commodities-rai-stones`) | 514 | 553 | 4 | 2 | Friedman-Vergleich und Walton 2022 nur Wikipedia; Gesamtzahl 6.000 Steine ungeprüft | niedrig |
| Knocker-Up (`time-calendars-and-measures-knocker-up`) | 539 | 603 | 4 | 3 | Preise nur für 1930er belegt; Dickens/Houghton/Greenwood nur über Wikipedia | niedrig |
| Rongorongo (`writing-scripts-and-books-rongorongo`) | 576 | 575 | 6 | 3 | Mamari-Mondkalender nicht belegt (nur 'vorgeschlagen'); Standorte der Tafeln entfernt | mittel |
| Nüshu (`writing-scripts-and-books-nushu`) | 575 | 557 | 4 | 6 | Alter der Schrift unbekannt; Dritter-Tag-Buch/Schwesternbünde nur teilweise belegt; He Yanxin entfernt | mittel |
| Letterlocking (`writing-scripts-and-books-letterlocking`) | 782 | 576 | 6 | 3 | Elizabeth I./de Witt entfernt; Mary-Stuart-Aussage nur MIT-Meldung; Umschlag-Datum offen | mittel |
| Mali Empire (`middle-ages-mali-empire`) | 669 | 680 | 5 | 5 | Songhai-Abspaltung und Ende des Reiches je nach Quelle 1375/1460er/1600; Sankore-Schule entfernt | hoch |
| Al-Jazari (`middle-ages-al-jazari`) | 444 | 649 | 6 | 3 | Wirkort Amid oder Mardin widersprüchlich; Pumpenhub 13,6 m 'citation needed'; Leonardo-Einfluss nur Hypothese | mittel |
| Lycurgus Cup (`medieval-and-ancient-technology-lycurgus-cup`) | 453 | 536 | 5 | 3 | Partikelgröße 70 nm / Ppm-Werte aus Wikipedia; Barber & Freestone (1990) nicht geprüft; Text noch 'kurz' (536 Wörter) | mittel |
| Gömböc (`mathematics-gomboc`) | 521 | 592 | 5 | 2 | Toleranzwerte und Expo-2010-Angaben nur Wikipedia; Schildkröten-Studie 2008 ohne Volltext | niedrig |
| Sangaku (`mathematics-sangaku`) | 514 | 621 | 6 | 2 | Hexlet-Tafel 1822 oder 1824; Shimpeki Sampo 1789/1790 (Quellen uneins) | mittel |
| Pitch Drop Experiment (`physics-pitch-drop-experiment`) | 502 | 591 | 5 | 3 | Viskosität 100 Mrd. bis 250 Mrd. (Quellen uneins); 8. Tropfen Datum 28.11.2000 nur Wikipedia | mittel |
| Diving Bell Spider (`biology-and-nature-diving-bell-spider`) | 592 | 612 | 6 | 2 | Verhalten des Männchens nicht belegt (entfernt); IUCN 'Near Threatened' nur Wikipedia | niedrig |
| Star-Nosed Mole (`biology-and-nature-star-nosed-mole`) | 463 | 575 | 4 | 3 | 8-ms-Zahl hat keinen Beleg (im Text relativiert); 227 vs. 230 ms | mittel |
| Welwitschia (`biology-and-nature-welwitschia`) | 434 | 557 | 6 | 4 | Alter bis 2000 Jahre schwer prüfbar; Pollinatoren nach SANBI/UC Davis | mittel |
| Catatumbo Lightning (`earth-and-space-catatumbo-lightning`) | 575 | 634 | 6 | 3 | Blitznächte 140-297 je Quelle; Drake-Geschichte als Legende markiert | hoch |
| Jantar Mantar (`earth-and-space-jantar-mantar`) | 523 | 589 | 5 | 2 | '2 Sekunden' nur behauptet; 1901/Madho Singh nur Wikipedia; Zählung 19 vs. 22 Instrumente | mittel |
| Core Rope Memory (`computing-and-programming-core-rope-memory`) | 559 | 576 | 5 | 4 | Block-I/Apollo-7-Flughistorie entfernt; 'LOL'-Name umstritten; Textilarbeiterinnen schwache Quelle | mittel |
| Water Integrator (`computing-and-programming-water-integrator`) | 552 | 554 | 5 | 2 | Stalin-Preis unbestätigt; Produktionszahlen 150 Stück unsicher; Beton-Anlass nur eine Quelle | mittel |
| Silbo Gomero (`languages-and-linguistics-silbo-gomero`) | 568 | 588 | 5 | 5 | Zahl der Pfeifphoneme je Forscher 2-5/4-9; Reichweite 1-5 km; Aas-Sprache ungeklärt | mittel |
| Mbira (`music-mbira`) | 624 | 574 | 5 | 4 | Maraire-Datum entfernt; Mapfumo/Chimurenga ohne Beleg abgeschwächt; Nyunga-Tastenzahl entfernt | mittel |
| Nixtamalisation (`food-farming-and-home-nixtamalisation`) | 547 | 593 | 4 | 2 | Ältester Nachweis: nur San Bartolo direkt, indirekte Belege früher; 1500-v.-Chr.-Angabe entfernt | mittel |
| Sinjska Alka (`geography-and-cultures-sinjska-alka`) | 550 | 586 | 4 | 3 | Statut 1833 vs. 1902; 'erster Sonntag im August' vs. 'erstes volles Wochenende'; Wertungsdetails | mittel |
| Great Emu War (`modern-history-great-emu-war`) | 352 | 595 | 4 | 1 | Meredith-Zahlen (986) von Historikern bezweifelt, im Text so markiert | mittel |

Summe: 16164 -> 17756 Wörter, 147 korrigierte, gestrichene oder abgeschwächte Angaben. Wörter nachher unter 550: nur der Lycurgus-Becher (536), weil hier belegte Fakten fehlten; mehr hätte Erfundenes bedeutet. Einige Texte sind kürzer geworden (Letterlocking 782 -> 576, Mbira 624 -> 574, Yakhchal 582 -> 559, Barnacle-Gans 663 -> 636), weil unbelegte Passagen entfielen.

## Methode und Grenzen

- Quellen: Wikipedia (je Artikel gelesen), Museums- und Hochschulseiten (British Museum, Library of Congress, Penn Museum, UNESCO, MIT, UQ, NHM, Smithsonian), Fachartikel (PMC/Nature Communications, arXiv, SANBI). Wikipedia dient nur als Beleg, der Text wurde neu formuliert; Gate-Vergleich `--wiki` liegt bei höchstens 3 % gleichen 8-Wort-Folgen (Grenze 5 %).
- Alle Prüfungen von `alex_line.inspect` (hart/weich) bestehen, bis auf 'kurz' beim Lycurgus-Becher. Die 5 Schablonen-Überschriften (Tsukumogami, Vegetable Lamb, u. a.) sind ersetzt; 'Nüshu' und 'Gömböc' stehen korrekt.
- `Related:` nur auf vorhandene Katalogtitel; fehlende Wunschtitel wurden verworfen.
- `alex_line.py gate --wiki` lief ohne Eintrag (Artikel stehen auf `gated`), `report` lief durch (30 Faktencheck-Dateien, 166 Aussagen: 111 korrigiert, 28 gestrichen, 8 abgeschwächt, 19 bestätigt). Der Katalogbefund `kurz`/`schablone` ist noch der alte, weil `fixapply` Änderungen über 20 % ablehnen würde und der Katalog nicht von Hand geändert wird.
- Nicht in dieser Sitzung belegt und im Text abgeschwächt oder markiert: Mamari-Mondkalender, Thomas Mapfumo/Chimurenga, Partikelgröße 70 nm (Lycurgus), '2 Sekunden' Samrat Yantra.

## Zuerst lesen (Daniel)

1. Emu-Krieg, Catatumbo, Mali-Reich: viele widersprüchliche Zahlen, im Text als Spannen oder 'Quellen weichen ab' gekennzeichnet.
2. Rongorongo, Nüshu, Letterlocking: Behauptungen entfernt, die erfunden wirkten (Elizabeth I. 1573, Lambeth, de Witt, He Yanxin, Tafel-Standorte).
3. Barnacle-Gans: das verbreitete Innocent-III-Verbot (1215) ist in den Konzilsakten nicht belegt.
4. Welwitschia: Bestäubung durch Insekten, nicht durch Wind (Gegenteil des Rohtexts).
5. Core Rope Memory: Kernspeicher ist nicht flüchtig (Rohtext sagte das Gegenteil).
