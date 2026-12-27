# Ausbauplan Alexandria

Stand 27.12.2026. Alle Zahlen sind aus `catalog.json`, `works/`, `reviewed/`, `fixed/`, `factcheck/` und `run.log` gerechnet. Was geschätzt ist, steht als Schätzung da.

## 1. Befund

Der Bestand ist sauber gebaut, aber fast nur Überblick: viele große Themen, kaum Nischen, und ein Viertel davon ist KI.

| Kennzahl | Wert |
|---|---|
| Artikel | 522 (521 `drafted`, 1 `gate_failed`), 76 davon sensibel |
| Länge | Median 780 Wörter, von 411 bis 1.408 |
| Abschnitte (H2) | meist 6 (265 Artikel) oder 7 (157) |
| KI-Artikel | 137 von 522 (26 %) |
| Domänen mit Unterthemen | nur 2 von 26 (Artificial Intelligence, Crafts and Trades) |
| Effektive Domänenzahl* | 10,7 von 26 |
| Titel mit „and“ oder Komma | 120 (23 %), oft zwei Themen in einem |
| Offene `[VERIFY]` | 16 |
| Verweise im Rohentwurf | 3.041, davon nur 569 (19 %) auf vorhandene Artikel |
| Faktencheck (131 Artikel) | 998 bestätigt, 11 teils, 3 widersprochen; 14 Artikel mit Befund |

\* Kehrwert der Summe der quadrierten Domänenanteile. 26 hieße: alle Domänen gleich groß.

### Artikeltypen
Heuristisch aus Titel und Domäne zugeordnet: 434 Konzepte, 39 Techniken, 15 Gegenstände, 12 Kulturpraktiken, 11 Ereignisse, 6 Personen, 5 Kuriositäten. Als eigener Artikel fehlen Orte, Arten (Tiere, Pflanzen, Pilze) und einzelne Werke praktisch ganz.

### Überschriften
2.505 verschiedene H2, aber ein deutliches Muster: Die erste Überschrift ist bei 63 Artikeln „Historical development“, bei 57 „History“ und bei 24 „Origins and early development“. „Applications“ kommt 73-mal vor, „Legacy“ 33-mal. 235 Artikel enden mit „See also“, das kam erst durch die Redaktion dazu.

### Regionen
Textstellen per Stichwortsuche, also grob:

| Region | Artikel mit Erwähnung | im Titel |
|---|---|---|
| Europa | 274 | 13 |
| Naher Osten, islamische Welt | 119 | 3 |
| Ostasien | 109 | 3 |
| Südasien | 79 | 1 |
| Lateinamerika | 18 | 0 |
| Afrika ohne Ägypten | 14 | 0 |
| Ozeanien | 14 | 0 |

### Lücken
- **Epochen:** Vorgeschichte und Altamerika fehlen als eigene Artikel. Mittelalter ist fast nur Europa, Byzanz und die islamische Welt.
- **Naturkunde:** keine einzelne Art, kein einzelnes Mineral, kaum Naturphänomene.
- **Geschichte, Kunst, Wissenschaft:** fast keine Einzelwerke, keine Biografien außerhalb der KI.
- **Alltag:** keine Gegenstände, Gerichte, Kleidungsstücke, Spiele oder Feste als eigener Artikel.
- **Sprachen und Schriften:** zehn Einzelsprachen, keine Sprachfamilie, keine einzelne Schrift.

### Dubletten und Überschneidungen
- „Machine Learning“ gibt es zweimal: als Unterthema und als Artikel darunter.
- „Languages and Linguistics“ und „Linguistics“ teilen 7 % ihrer 8-Wort-Folgen.
- Thematisch nah: Ancient Philosophy / Greek Philosophy, Blockchain / Cryptocurrencies, Robotics / Robotics Engineering, Monastic Orders / Medieval Monasticism.

Empfehlung: nicht löschen, sondern beim nächsten Review klar abgrenzen.

## 2. Neue Themenliste

`tools/taxonomy_ext.json` enthält **2.777 neue Themen** in 85 neuen Unterthemen.

| | Bestand | nach Ausbau |
|---|---|---|
| Artikel | 522 | 3.299 |
| Domänen | 26 | 34 |
| effektive Domänenzahl | 10,7 | 29,8 |
| KI-Anteil | 26 % | 5 % |
| sensibel | 76 | 348 |

Neue Domänen: Seafaring and Navigation, Textiles and Dress, Mythology and Folklore, Everyday Things and Inventions, Buildings and Monuments, Trade Routes and Commodities, Time Calendars and Measures, Writing Scripts and Books.

Typen: 833 Konzepte, 695 Gegenstände, 200 Arten, 197 Kuriositäten, 194 Personen, 142 Techniken, 141 Kulturpraktiken, 139 Orte, 96 Ereignisse, 84 Werke, 56 Methoden.

Der Dublettentest vergleicht normalisierte Titel (ohne Akzente, Artikel, Klammerzusatz, Mehrzahl, Wortfolge): 0 Treffer zum Bestand und untereinander. Er erkennt keine Synonyme; die fängt erst die Ähnlichkeitsprüfung am fertigen Text.

Die Titel und Kurzbeschreibungen stammen aus Modellwissen und sind nicht gegen Quellen geprüft. 45 Themen im Umfeld von Gefahrstoffen, Pilzen oder Heilmitteln tragen einen Sicherheitshinweis, der mit in den Prompt geht.

Eintragen: `py -3 tools/alex_expand.py` prüft nur, `--apply` schreibt (mit Sicherung `catalog.json.vor-ausbau`).

## 3. Schaufenster: 30 Themen für den ersten Lauf

Sie decken 10 der 11 Artikeltypen, 19 Domänen und alle bewohnten Erdteile ab und sind alle nicht sensibel. Die Begründung je Thema steht im Feld `showcase_reason`.

| Was es zeigt | Themen |
|---|---|
| Wissen außerhalb Europas | Marshall Islands Stick Charts, Mali Empire, Al-Jazari, Jantar Mantar, Sangaku |
| Vergessene Technik | Yakhchal, Core Rope Memory, Water Integrator, Letterlocking, Knocker-Up |
| Materialien und Handwerk | Sea Silk, Lycurgus Cup, Nixtamalisation, Living Root Bridge |
| Sprache und Schrift | Silbo Gomero, Nüshu, Rongorongo |
| Natur | Star-Nosed Mole, Diving Bell Spider, Welwitschia, Catatumbo Lightning |
| Mathematik und Physik zum Anfassen | Gömböc, Pitch Drop Experiment |
| Kultur und Geld | Mbira, Sinjska Alka, Rai Stones |
| Geschichten und Irrtümer | Barnacle Goose Myth, Vegetable Lamb of Tartary, Tsukumogami, Great Emu War |

## 4. Zielbild und Durchsatz

Gemessen in der Nacht vom 27.12.: 522 Entwürfe mit 2 Workern, 9,3 s je Artikel, also rund 390 pro Stunde reine Laufzeit. Im Log stehen dabei 61 Zeilen mit HTTP 429. Ich plane mit 250 bis 300 pro Stunde, weil die neuen Prompts länger sind und einige Texte neu geschrieben werden.

| Phase | Ziel | neue Artikel | Schreibzeit | Voraussetzung |
|---|---|---|---|---|
| 0 Schaufenster | 552 | 30 | ca. 10 min | Daniel liest alle 30 |
| 1 Breite | 2.000 | 1.448 | 5 bis 6 h | Fehlerquote aus Phase 0 und 1a akzeptabel |
| 2 ganze Liste | 3.299 | 1.299 | 4 bis 5 h | Prüfstufe hält Schritt |
| 3 Wachstum | 5.000+ | 1.701+ | 6 bis 7 h | neue Themen per Vielfalts-Prompt, Suchindex geteilt |

Das Schreiben ist nicht der Engpass, sondern das Prüfen. Bei angenommenen 10 Minuten je sensiblem Artikel braucht ein Mensch für 348 Artikel rund 58 Stunden. Deshalb stehen sensible Themen auf Priorität 3.

**Website:** `corpus.json` wächst mit etwa 5,7 KB je Artikel, von heute 3 MB auf rund 28 MB bei 5.000 Artikeln, und wird beim ersten Suchen ganz geladen. Vor Phase 3 muss der Suchindex geteilt werden, sinnvoll schon ab etwa 2.000.

## 5. Prioritäten

1. Schaufenster (30).
2. Priorität 2 in Blöcken von 300, quer durch die Domänen.
3. Priorität 3: Personen, vertiefende Themen und alles Sensible.
4. KI-Themen erst danach, dort ist der Bestand schon dicht.

## 6. Qualitätsziele

| Ziel | Wert |
|---|---|
| Strukturprüfung im ersten Versuch bestanden | mindestens 90 % |
| Behauptungen im Faktencheck bestätigt | mindestens 97 % (bisher 998 von 1.012 = 98,6 %) |
| Artikel mit widersprochener Aussage in der Zufallsstichprobe | höchstens 3 % |
| gleiche 8-Wort-Folgen wie Wikipedia | höchstens 5 % je Artikel |
| Verweise, die auf einen Katalogtitel zeigen | 100 % (maschinell erzwungen) |
| sensible Artikel ohne menschliche Prüfung freigegeben | 0 |

Der bisherige Wert von 98,6 % stammt überwiegend von KI-Themen. Bei Nischenthemen ist mit mehr Fehlern zu rechnen.

## 7. Risiken

| Risiko | Gegenmittel |
|---|---|
| Erfundene Details, bei Nischen wahrscheinlicher | Ehrlichkeitsregeln und kurze Fassung bei wenig Wissen, Faktencheck nach Risiko plus Zufallsstichprobe |
| Nemotron markiert Unsicherheit kaum (0 `[VERIFY]` in allen 6 Testtexten) | auf `[VERIFY]` nie verlassen, Risikowert zählt angreifbare Angaben |
| Faktencheck nutzt ein Suchmodell und irrt selbst | Befund ist nur ein Hinweis, Sonnet muss eine Quelle öffnen |
| Nähe zu Wikipedia | 8-Wort-Vergleich; bei Treffer neu formulieren. Texte auf Wikipedia-Grundlage brauchen Quellenangabe und CC BY-SA |
| Religion, Recht, Politik, Medizin, Finanzen | 100 % menschliche Prüfung. Kein Skript setzt `reviewed` oder `approved` |
| Personen | nur öffentliche, in der Liste durchweg verstorbene Personen; keine Privatpersonen |
| Völkermord, Sklaverei, lebende Minderheiten | auch außerhalb der sensiblen Domänen als sensibel markiert |
| Gefährliche Anleitungen | Sperrmuster in der Liste, Verbot im Prompt, Mengen- und Schrittprüfung im Gate |
| Dienst fällt aus oder drosselt | höchstens 2 Anfragen, gemeinsame Pause bei 429, Abbruch nach 5 Fehlern, `work/STOP` |
