# Ausbau-Vorschlag 5 (ext 5)

Stand 27.12.2026. **Reiner Vorschlag.** Der Katalog (`catalog.json`) ist nicht verändert, nichts ist eingetragen. Der Trockenlauf von `tools/alex_expand5.py` meldet 0 Fehler. Eintragen geschieht erst mit `--apply` (nach Freigabe, am besten durch den Controller-Lauf, der den Katalog schreibt).

Liste: `tools/taxonomy_ext5.json`. Prüfskript: `tools/alex_expand5.py` (Trockenlauf Standard, `--apply`, `--package A|B|C`, `--priority`, `--domain`, `--limit`; **kein** `--park-weak`).

**Titel und Kurzangaben stammen aus Modellwissen.** Geprüft ist nur, dass es zu jedem Thema einen Wikipedia-Artikel gibt (API, Weiterleitungen aufgelöst; Titel, die auf eine Begriffsklärung oder ein falsches Thema führten, wurden gestrichen). Ob die Kurzangabe stimmt, zeigt erst der Faktencheck.

## Überblick

| | Pakete | Themen | davon Priorität 1 | davon sensibel |
|---|---|---|---|---|
| A | 14 neue Domänen | 509 | 112 | 17 (alle in Longevity, Priorität 2) |
| B | Zusatzthemen in 16 vorhandenen Tech-Domänen | 226 | 25 | 2 (Priorität 2) |
| C | Meistgesuchte Wikipedia-Themen 2026 (Toplisten) | 112 | 30 | 14 (alle Priorität 2) |
| Summe | | 847 | 167 | 33 |

Wirkung bei `--apply`: Bestand 8224, danach 9071 Themen; Domänen 212, danach 226.

Zusatz zu den Zielzahlen: Die Vorgabe waren 10 bis 14 Domänen mit 30 bis 40 Themen, 150 bis 250 Zusatzthemen und bis zu 150 Themen aus den Toplisten. Eine Domäne (Next-Generation Computing) hat 32, die kleinste (Planetary Science) 34 Themen; alle liegen im Rahmen 25 bis 45 der Prüfung. Je neue Domäne genau 8 Themen mit Priorität 1.

## 1. Bestandsaufnahme (nur gelesen)

- **Größe:** 212 Domänen, 8224 Themen (planned 7282, drafted 938, gate_failed 4). Median 36 Themen je Domäne.
- **Größte Domänen:** Biology and Nature 224, Artificial Intelligence 167, Food, Farming and Home 146, Earth and Space 134, Geography and Cultures 130, Everyday Things and Inventions 130, Modern History 124, Mythology and Folklore 119.
- **Kleinste:** die fünf geräumten Domänen (Perfume and Scent, Regional Handicrafts, Furniture and Interiors, Notation and Number Systems, Regional Mythologies) mit je 1 Eintrag (ihre planned-Themen sind geparkt). 20 weitere Domänen haben nur 9 Themen, insgesamt 65 Domänen höchstens 10 Themen und 103 höchstens 35. Darunter viele Technikdomänen: Aviation and Flight, Railways, Roads and Urban Transport, Cities and Urban Planning, Water Management, Waste, Recycling and Sanitation, Weather Observation and Forecasting, Oceanography, Mining and Quarrying, Fisheries and Aquaculture.
- **Herkunft:** ext 3 stellt 3845 Themen (47 Prozent), ext 1 2777, ext 2 554, ext 4 417, 631 ohne ext (Kern). Der Katalog ist stark geisteswissenschaftlich, kulturell und naturkundlich; die Technik der Gegenwart steckt fast nur in ext 4 (12 Domänen, 417 Themen).
- **Lücken:** Rechnen jenseits von Silizium, Weltraumwirtschaft, Hyperschall und Antriebe, Elektro- und Selbstfahrmobilität, Altersforschung und Medizintechnik, Speicher und Netze, Wasser- und Lebensmitteltechnik, physische Schicht des Internets, Großexperimente der Physik, Exoplaneten und Astrobiologie, Simulation, Rekordbauwerke, Automatisierung, Internetnormen. Dazu Plattformen und Spiele (siehe Abschnitt 4).
- **Überschneidungen:** Artificial Intelligence (167, historisch geschnitten) und Frontier AI (ext 4); Computing and Programming und Cybersecurity and Cryptography (Public-Key-Kryptografie steht in beiden); Energy History and Power Grids gegen Fusion and Advanced Energy und die neue Speicher-Domäne (Batterien, Pumpspeicher, Brennstoffzellen liegen schon in Fusion and Advanced Energy, deshalb nimmt die neue Domäne nur Netz, Speicherverfahren und Kohlenstoffmanagement); Aviation and Flight gegen die neue Luft- und Raumfahrt-Domäne; Space Technology of the Future (ext 4) gegen Space Economy (Habitate wie O'Neill cylinder liegen bei ext 4, hier nur Wirtschaft, Recht, Megastrukturen).
- **Dubletten-Schutz:** `alex_expand5.py` vergleicht gegen Katalog, alle `taxonomy_ext*.json` und `works/`. Schon vorhandene Titel wurden vor dem Schreiben ausgesondert (105 Kandidaten, zum Beispiel Space elevator, Desalination, LIGO, Fermi paradox, Graphene, Apollo 13).

## 2. Methode und Interessen-Signal

- Wikimedia-Pageviews (Jahr 2026, en.wikipedia, `user`) für 41 Stichproben, 4 Sekunden Pause, bei HTTP 429 30 Sekunden Wartezeit. Ergebnis (Aufrufe Jan bis Dez 2026): Lockheed SR-71 Blackbird 1 236 647; Fermi paradox 673 099; North American X-15 351 444; 6G 241 994; Drake equation 181 223; Optical fiber 174 807; LIGO 174 646; Sodium-ion battery 167 724; Desalination 160 959; Hypersonic flight 151 290; Space elevator 128 616; Hyperloop 125 971; IceCube Neutrino Observatory 109 442; Astrobiology 94 183; Flying car 93 563; Ageing 78 093; Biomedical engineering 74 811; Golden rice 69 302; Hayflick limit 67 797; Asteroid mining 56 892; Space tourism 54 683; Vertical farming 51 742; Optical computing 51 591; Laser Interferometer Space Antenna 41 480; Duck curve 31 655; DNA digital data storage 31 455; Computational science 25 794; Grid energy storage 24 521; TAT-8 18 973; Neuromorphic engineering 11 036; Electric vertical takeoff and landing 387 (der Artikel liegt unter dem Weiterleitungsziel EVTOL, der Titel selbst wird kaum aufgerufen).
- Lesart: Neugier-Themen (SR-71, Fermi-Paradox, Hyperschall, Weltraumaufzug) liegen bei 100 000 bis 1,2 Millionen Aufrufen im Jahr; reine Fachbegriffe bei 10 000 bis 50 000. Das ist als Ranglisten-Hilfe gedacht, nicht als Beweis.
- Die Vital-Articles-Listen wurden nicht abgerufen; die Interessen-Signale stammen aus den von Daniel gelieferten Jahres-Toplisten und der Stichprobe oben. Eine allgemeine Websuche habe ich nicht eingesetzt; die offiziellen Toplisten von Daniel sind die bessere Quelle.
- Existenzprüfung: 1118 Kandidaten in Gruppen zu 20 (Pause 4 Sekunden, bei 429 Wartezeit), 19 fehlten oder waren Begriffsklärungen und sind gestrichen (zum Beispiel Massive MIMO, Venus phosphine, Directed-energy deposition), 11 weitere wurden gestrichen, weil die Weiterleitung auf ein anderes Thema führte (zum Beispiel Hubble tension, Loihi, TrueNorth, Constitutional AI).

## 3. Paket A: 14 neue Domänen (ext 5)

Nachbarn (3 bis 5, nur vorhandene oder neue Domänen) stehen in `taxonomy_ext5.json` unter `meta.domains[].neighbours`. Alle 14 Domänen sind als Domäne `normal`; einzelne Themen in Longevity and Biomedical Engineering (17, Medizin am Menschen wie Implantate, Cryonics, Proton therapy) sind als `sensitive` markiert und haben höchstens Priorität 2. Es gibt keine Diagnose- und keine Therapieanleitungen, nur Technik.

| Domäne | Themen | Prio 1 | Zielgruppe | Cool-Faktor | Lernwert | Risiko |
|---|---|---|---|---|---|---|
| Next-Generation Computing | 32 | 8 | Technikinteressierte, Studierende | hoch: DNA-Speicher, Licht statt Strom, Exascale | Wie Rechnen nach Moore aussehen kann | gering; viele Konzepte noch Forschung |
| Space Economy and Mega-Engineering | 35 | 8 | Raumfahrt- und Science-Fiction-Fans, Schüler | sehr hoch: Dyson-Sphäre, Weltraumaufzug, Terraforming | Raumrecht, Wirtschaft, Physik der Megastrukturen | gering; Hypothetisches klar als solches kennzeichnen |
| Advanced Aerospace and Propulsion | 36 | 8 | Luft- und Raumfahrtfans | hoch: SR-71, X-15, Detonationsantriebe, Project Orion | Antriebsphysik (Delta-v, Specific impulse) | gering; Militärflugzeuge sachlich beschreiben |
| Autonomous Vehicles and Future Mobility | 36 | 8 | Autointeressierte, Stadtplaner, Schüler | hoch: Hyperloop, Flugauto, Roborace | Elektro- und Autonomietechnik, Geschichte der DARPA-Rennen | mittel: Firmenartikel (Tesla, BYD) neutral halten |
| Longevity and Biomedical Engineering | 40 | 8 | Breite Leserschaft, Gesundheitsinteressierte | hoch: unsterbliche Qualle, Grönlandhai, Nacktmull | Altersbiologie, Implantate, Biomaterialien | **mittel**: 17 Themen als sensibel markiert, nie Priorität 1; keine Behandlungsempfehlungen |
| Clean Energy Storage and Grids | 34 | 8 | Energieinteressierte, Entscheider | mittel bis hoch: Entenkurve, Hornsdale-Batterie | Wie Strom gespeichert und verteilt wird | gering; Wirtschaftsaussagen (Kosten) mit [VERIFY] |
| Water and Food Technology | 38 | 8 | Breite Leserschaft, Umweltinteressierte | mittel bis hoch: Atmosphärischer Wassergenerator, Vertical farming | Entsalzung, Alternative Proteine, Grüne Revolution | gering bis mittel: Gentechnik-Lebensmittel sachlich beschreiben |
| Digital Infrastructure | 40 | 8 | Technikinteressierte, IT-Leute | mittel bis hoch: GPS, 6G, TAT-8, Deep Space Network | Wie Daten und Signale physisch reisen | gering |
| Frontier Physics Experiments | 40 | 8 | Physikfans, Studierende | hoch: LHC, CERN, Gravitationswellen, ALPHA-Experiment | Großanlagen und Messprinzipien | gering |
| Planetary Science and Astrobiology | 34 | 8 | Neugierige, Schüler, Hobby-Astronomen | sehr hoch: TRAPPIST-1, Europa Clipper, Planet Nine, Tardigrade | Suche nach Leben, Methoden der Exoplanetenforschung | gering; Hypothesen als solche benennen |
| Computational Science and Simulation | 33 | 8 | Studierende, Forschende | mittel: Folding@home, Illustris, Klimamodelle | Wie Wissenschaft rechnet | gering |
| Mega-Projects and Engineering Records | 34 | 8 | Breite Leserschaft, Bauingenieurwesen | sehr hoch: Three Gorges Dam, Gotthard-Basistunnel, Kola-Bohrung, Atlantropa | Großprojekte, Rekorde | gering; politische Projekte (NEOM, Nord Stream) neutral halten |
| Future of Work and Automation | 37 | 8 | Berufstätige, Schüler, Entscheider | mittel: Luddit, Lights-out-Fabrik, Mother of All Demos | Arbeit und Technik erklärend, ohne Prognose | mittel: Politisches (Grundeinkommen) neutral darstellen |
| Standards, Protocols and the Internet's Hidden Infrastructure | 40 | 8 | IT-Leute, Neugierige | mittel bis hoch: QR-Code, DNS, BGP, UTF-8, Zertifikate | Wie das Netz wirklich funktioniert | gering |

Hinweis zur Domänengröße: Standards (40) und Digital Infrastructure (40) wurden gekappt; Kandidaten ohne Pageview-Signal und mit Priorität 2 fielen zuerst.

## 4. Paket B: 226 Zusatzthemen in vorhandenen Domänen

Je Domäne höchstens 15 Themen, nur Titel ohne Dublette:

| Domäne | Zusatzthemen |
|---|---|
| Quantum Technologies | 15 |
| Frontier AI and Machine Intelligence | 15 |
| Robotics and Autonomous Systems | 15 |
| Semiconductors and Chip Manufacturing | 15 |
| Fusion and Advanced Energy | 15 |
| Biotechnology and Synthetic Biology | 15 |
| Nanotechnology and Advanced Materials | 15 |
| Neurotechnology and Brain-Computer Interfaces | 15 |
| Cybersecurity and Cryptography | 15 |
| Advanced Manufacturing and 3D Printing | 15 |
| Space Technology of the Future | 15 |
| Extended Reality and Spatial Computing | 15 |
| Computing and Programming | 15 |
| Engineering and Technology | 15 |
| Space Missions and Spacecraft | 15 |
| Artificial Intelligence | 1 |

Von 404 Vorschlägen blieben 226 übrig (Rest: Dubletten, fehlende Artikel, Obergrenze). Bei Artificial Intelligence ist fast alles schon abgedeckt. Priorität 1 für 25 Themen (zum Beispiel PCR, Human Genome Project, Intel 4004, MOSFET, Pentium-FDIV-Bug, Cold fusion, Fusor, A Boy and His Atom, De-extinction, ASIMO, RoboCup, Linux).

## 5. Top 20 Schaufenster-Themen insgesamt

Auswahl nach Neugier, Suchinteresse (Pageviews 2026, wo vorhanden) und Lernwert. Priorität 1.

| Rang | Thema | Domäne | Aufrufe 2026 |
|---|---|---|---|
| 1 | YouTube | Internet History and Culture | 14 793 258 |
| 2 | Google | Internet History and Culture | 7 742 875 |
| 3 | QR code | Standards, Protocols and the Internet's Hidden Infrastructure | 2 856 976 |
| 4 | Wordle | Puzzles and Recreational Play | 7 351 394 |
| 5 | Cleopatra | Antiquity | 8 018 817 |
| 6 | Artemis II | Space Missions and Spacecraft | 5 977 282 |
| 7 | Lockheed SR-71 Blackbird | Advanced Aerospace and Propulsion | 1 236 647 |
| 8 | Large Hadron Collider | Frontier Physics Experiments | n. v. |
| 9 | Dyson sphere | Space Economy and Mega-Engineering | n. v. |
| 10 | Space tourism | Space Economy and Mega-Engineering | 54 683 |
| 11 | Hyperloop | Autonomous Vehicles and Future Mobility | 125 971 |
| 12 | Flying car | Autonomous Vehicles and Future Mobility | 93 563 |
| 13 | TRAPPIST-1 | Planetary Science and Astrobiology | n. v. |
| 14 | Europa Clipper | Planetary Science and Astrobiology | n. v. |
| 15 | Planet Nine | Planetary Science and Astrobiology | n. v. |
| 16 | Three Gorges Dam | Mega-Projects and Engineering Records | n. v. |
| 17 | Kola Superdeep Borehole | Mega-Projects and Engineering Records | n. v. |
| 18 | Sodium-ion battery | Clean Energy Storage and Grids | 167 724 |
| 19 | Turritopsis dohrnii | Longevity and Biomedical Engineering | n. v. |
| 20 | Cold fusion | Fusion and Advanced Energy | n. v. |

n. v. = nicht verfügbar (nicht in der Stichprobe). Fermi paradox (673 099 Aufrufe), Drake equation, Space elevator und LIGO sind bereits im Bestand und deshalb kein Teil von ext 5.

## 6. Meistgesuchte Themen (Paket C)

Grundlage: `work/topviews/top-views-2026.json` (5085 Titel, en.wikipedia, Jan bis Nov 2026, Wikimedia Pageviews) und `uncovered.json` (4983 Titel, nicht im Katalog). Beide Dateien nur gelesen.

**Filter.** Ich habe die 4983 Titel nach Urteil gefiltert: zeitlose Konzepte, Wissenschaft, Technik, Geschichte, Orte, Natur, Kultur, klassische Werke, verstorbene historische Personen, Internetplattformen und Software nur als Technikphänomen. Ausgeschlossen: lebende Personen, Filme und Serien (besonders 2025/2026), Wahlen, aktuelle Kriege und Tagespolitik, Sport, Erwachsenenthemen, Listen mit Jahreszahl, Kriminalfälle. Bei Unsicherheit ausgeschlossen.

**Ergebnis.** 112 geeignete Themen in Paket C (Obergrenze 150 nicht ausgeschöpft: mehr hielten dem Filter nicht stand). Sie vereinen rund 263 Millionen Aufrufe, das sind etwa 4,6 Prozent der Aufrufsumme aller 4983 nicht abgedeckten Titel. Priorität 1 für die 30 meistgesehenen geeigneten normalen Titel. Sensible Titel (Dark web, Ebola, Titanic, Normandy landings, Katastrophen) sind markiert und bekommen höchstens Priorität 2.

**Zuordnung.** Alle 112 liegen in vorhandenen Domänen (kein Neubedarf), unter anderem Internet History and Culture (23: YouTube, Instagram, Facebook, Google, Chrome, WhatsApp, TikTok, Reddit, Netflix), Modern History (10), Mythology and Folklore (15: Odysseus, Achilles, Circe, Scylla), Space Missions and Spacecraft (5: Apollo program, Voyager 1, Artemis II), Antiquity, Mathematics (Pi, Navier-Stokes), Earth and Space (Sun, Black hole, Earth, Solar eclipse), Music, Literature and Arts und weitere.

**Abdeckungsquote nur für geeignete Titel** (nach meinem Urteil; Schätzung):

| | geeignete Titel in den Toplisten | davon im Katalog | Quote |
|---|---|---|---|
| vorher | ca. 199 | 80 (79 von den 102 abgedeckten Titeln plus Black holes) | ca. 40 % |
| nachher (nach `--apply` von A bis C) | ca. 199 | ca. 199 (112 aus Paket C, 7 aus A/B: QR code, Wi-Fi 7, JSON-LD, Microdata, RDFa, HTTP cookie, Linux) | ca. 100 % |

Die 102 bereits abgedeckten Titel enthalten außerdem rund 23 ungeeignete (Filme, Sport, Bands) und 79 geeignete (ChatGPT, Wikipedia, WWII, Periodensystem, Einstein, Apollo 11 und andere).

**Top-30 (Priorität 1, nach Aufrufen in Millionen; Zahlen je Thema in `taxonomy_ext5.json`, Feld `views_2026`):**
1 YouTube (14,8), 2 Instagram (10,7), 3 Bruce Lee (8,7), 4 Cleopatra (8,0), 5 Google (7,7), 6 Wordle (7,4), 7 Odyssey (7,3), 8 Facebook (6,6), 9 Google Chrome (6,3), 10 Artemis II (6,0), 11 Queen Victoria (5,6), 12 Roblox (4,6), 13 Elvis Presley (4,6), 14 Wiki (4,6), 15 WhatsApp (4,5), 16 George Washington (3,9), 17 Abraham Lincoln (3,8), 18 Napoleon (3,7), 19 Henry VIII (3,6), 20 William Shakespeare (3,6), 21 Steve Jobs (3,6), 22 Greenland (3,6), 23 The Beatles (3,4), 24 East of Eden (novel) (3,3), 25 Winston Churchill (2,9), 26 Alexander the Great (2,8), 27 TikTok (2,8), 28 X (social network) (2,5), 29 English language (2,3), 30 Cat (2,3).

**Warnung vor den Zahlen.** Einige Spitzenwerte sind sehr wahrscheinlich nicht menschliches Interesse: Limonene (16,2 Mio.), Ansel Adams (15,3 Mio.) und Nahui Ollin (14,8 Mio.) liegen weit über allem, was zu dem Thema passt, und JSON-LD, Microdata und RDFa haben fast gleiche Werte (1,3 Mio.). Das spricht für automatisierten Verkehr, der als `user` durchrutscht. Diese drei Titel stehen im Vorschlag mit Priorität 2 statt 1, die übrigen Zahlen sind als grobes Signal zu lesen.

**Bewusst ausgeschlossen.** Von den 4983 nicht abgedeckten Titeln sind etwa 4860 (97,6 Prozent) ausgeschlossen. Grobe Schätzung nach Muster (nicht exakt): etwa 4000 lebende Personen (Schauspieler, Sportler, Musiker, Politiker), etwa 430 Filme, Serien und Musikwerke, etwa 290 Sport, etwa 210 Politik, Kriege und Kriminalfälle, etwa 26 Erwachsenenthemen. Gründe: Alexandria ist eine zeitlose, neutrale Enzyklopädie; lebende Personen und Tagespolitik veralten und haben ein Haftungs- und Neutralitätsrisiko; Erwachsenenthemen passen nicht zur Zielgruppe; Piratenseiten (Anna's Archive, Z-Library, The Pirate Bay) werden nicht beworben.

**Vorschlag für eine neue Domäne.** Es gibt 36 Themen in Internet History and Culture und 81 in Sports and Games, aber nichts zu den großen Plattformen als Technikphänomen. Vorschlag: **Internet Platforms and Social Media** (zum Beispiel YouTube, Facebook, Instagram, TikTok, Reddit, Wikipedia, WhatsApp, Telegram, Netflix, Algorithmus-Feeds, Moderation, Fake-News-Forschung; 30 bis 40 Themen, sachlich, ohne Lebende). Ebenso lohnt **Video Games and Interactive Media** (Minecraft, Roblox, Zelda, Pokémon, Tetris, Spielgeschichte; 30 bis 40 Themen). Beide sind nicht in Paket A, weil die Toplisten-Titel in vorhandenen Domänen unterkommen; auf Wunsch baue ich beide als ext 6.

## 7. Was ich bewusst NICHT vorschlage

- **Lebende Personen** (Tech-Chefs wie Elon Musk, Jensen Huang, Sam Altman, Dario Amodei, Forschende): veraltet, Neutralitäts- und Haftungsrisiko.
- **Waffentechnik im Detail** (Raketen, Drohnen, Hyperschallwaffen, F-35, Tomahawk, Shahed): sensibel; nur zivile und historische Technik. SR-71 und X-15 sind Forschungs- und Aufklärungsflugzeuge.
- **Medizin am Menschen als Therapie** (Gentherapie, Keimbahn, konkrete Medikamente): Longevity und Biomedical Engineering bleiben bei Technik, markierte Themen sind sensibel.
- **Aktuelle Ereignisse und Tagespolitik** (Iran, Gaza, Ukraine, Wahlen, Trump-Themen): veralten und polarisieren.
- **Kryptowährungs-Boom, Börsenthemen, Anlageberatung:** Bitcoin und Ethereum nur als Technik in Paket B, nicht als Anlage.
- **Reine Marken- und Produktartikel** ohne Technikbezug (Fahrzeugmodelle, Smartphones im Handel, Spielekonsolen).
- **Ungeprüfte Behauptungen und Verschwörungsmythen:** QAnon, Pizzagate, Illuminati nur Letzteres als Kuriosität markiert; Rest ausgeschlossen.
- **Erwachsenenthemen, Kriminalfälle, Selbstschädigung.**
- **Massenhafte Länderartikel** (Länder, Nationalmannschaften): zu politisch und nicht Alexandria-Kern; Geografie geschieht über Domänen, nicht über Länderstubs.
- **Politisch umstrittene Großprojekte im Detail** (NEOM, Nord Stream): nur kurz und neutral in Mega-Projects, Sensibilität prüfen.

## 8. Eintragen

```
python tools/alex_expand5.py                      # Trockenlauf (Standard)
python tools/alex_expand5.py --apply --priority 1 # nur Schaufenster (167 Themen)
python tools/alex_expand5.py --apply --package A  # alle 14 neuen Domänen
python tools/alex_expand5.py --apply              # alles (847 Themen)
```

Mehrfaches `--apply` ist unschädlich; es wird vor dem Schreiben eine Sicherung `catalog.json.vor-ausbau5.<zeit>` angelegt. Es werden keine Artikel erzeugt.
