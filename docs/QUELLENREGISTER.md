# Quellenregister fuer Alexandria (Stand 2026-12-27)

**Keine Rechtsberatung.** Nur belegte Angaben; sonst `unverified`. Maschinenlesbar: `sources/register.json`. Lizenzen der Kurs-Buecher: `E:\AI-COURSE-PLATTFORM\work\lizenzen\LIZENZMATRIX.md`.

Status: **verified** = an der Quelle gesehen; **partially-verified** = nur Teile oder Suchergebnisse/Sekundaerquellen; **unverified** = nicht belegt (nicht verwenden).

## Regeln

- Alexandria-Artikel sind eigene (KI-geschriebene, geprueft) Texte; externe Quellen dienen als Referenz, nicht als Textvorlage zum Kopieren.
- Kein Volltext aus Quellen mit NC, ND oder 'alle Rechte vorbehalten' (fastbook, You Don't Know JS, Herstellerdoku).
- BY-SA-Material (Wikipedia, ChEMBL, d2l-en, QuantEcon u. a.) nicht in Artikeltext uebernehmen, nur Fakten/Verweis.
- Status 'unverified' = nicht verwenden, bis die Bedingungen nachgetragen sind.
- Medizin-Domaenen: nur Metadaten/Verweis, immer Hinweis 'keine medizinische Beratung', 100 % Review.
- API-Zugriffe nur ueber Skripte mit User-Agent und Wartezeit, Ergebnisse zwischenspeichern; keine Live-Abfragen im oeffentlichen Alexandria.

## Quellen

| Quelle | Zugriff | Lizenz / Bedingungen | Rate Limits | Attribution | Eignung | Domaenen | Risiko | Status |
|---|---|---|---|---|---|---|---|---|
| [Wikipedia (MediaWiki Action/REST API)](https://www.wikipedia.org) | API (action API, REST), Dumps (dumps.wikimedia.org) | Text: CC BY-SA 4.0 und GFDL; Fakten fuer sich 'may be reused freely without attribution'; Medien einzeln (Commons) | Kein festes Limit, seriell abfragen; informativer User-Agent mit Kontakt Pflicht; globale Limits werden eingefuehrt, Zahlen unverified (mediawiki.org/wiki/API:Etiquette, Wikimedia APIs/Access policy) | Ja bei Textuebernahme: Autor/Artikel-Link, Lizenz-Link (CC BY-SA 4.0), Aenderungen kennzeichnen. Share-Alike fuer abgeleitete Texte. Reine Fakten frei. | Fakten, Zitat (kurz, mit Attribution), Medien (nur ueber Commons-Lizenz je Datei) | alle | mittel (Share-Alike bei Textuebernahme) | **partially-verified** |
| [Wikimedia Commons](https://commons.wikimedia.org) | API (imageinfo/extmetadata), Thumbs upload.wikimedia.org | Je Datei; nur CC0, Public Domain, CC BY, CC BY-SA, klare 'Attribution' (kein NC/ND, Fair use, Restrictions, Marken-Logos) | Seriell, max. 1 Anfrage/1,5 s, User-Agent Pflicht, 429 beachten; Thumbs: moderate Nutzung, feste Groessen, lazy loading (Zahlen unverified) | Ja: 'Foto/Bild: <Urheber>, <Lizenz>, via Wikimedia Commons' + Link zur Dateiseite; ShareAlike gilt fuers Bild, nicht fuer unseren Text; Bild nicht ueberlagern | Titel-/Abschnittsbilder in Fliesstext und Folien (siehe docs/IMAGES.md) | alle ausser sensible Domaenen/lebende Personen | mittel (Fehlzuordnung, Rechte Dritter) | **partially-verified** |
| [Wikidata](https://www.wikidata.org) | API (wbgetentities, SPARQL), Dumps | CC0 (alle Daten) | SPARQL/API: faire Nutzung, User-Agent Pflicht (siehe Wikimedia-Policy); konkrete Zahlen unverified | Nicht erforderlich (CC0); Hinweis 'Wikidata' trotzdem sauber | Fakten (Daten, Lebensdaten, IDs) | alle | niedrig | **partially-verified** |
| [Wiktionary](https://www.wiktionary.org) | API, Dumps | CC BY-SA 4.0 (Wikimedia-Terms; GFDL parallel) | wie Wikipedia | Ja (BY-SA) | Zitat (Glossar, kurz) | Sprache, Glossar | mittel | **partially-verified** |
| [PubMed / NCBI E-utilities](https://pubmed.ncbi.nlm.nih.gov) | API (E-utilities), Download (FTP/baseline) | Metadaten (PMID, Titel, Autoren, Journal) frei nutzbar mit Nennung der NLM; Abstracts koennen dem Verlag/Autoren gehoeren | 3 Anfragen/s ohne API-Key, 10/s mit Key; Grossjobs nachts/Wochenende (NCBI Bookshelf NBK25497, laut Suchergebnis) | Ja: NLM als Quelle nennen, keine Zustimmung/Empfehlung der NLM suggerieren | Fakten (Metadaten), Verweis; Abstracts nur kurz zitieren | Medizin, Biologie, Biotechnologie | mittel (Abstract-Urheberrecht) | **partially-verified** |
| [Europe PMC REST API](https://europepmc.org/RestfulWebService) | API, Bulk-Downloads | Metadaten frei; Volltext nur fuer OA-Subset (CC BY/CC0, teils BY-SA/BY-ND); BY-NC-Artikel eingeschraenkt | ca. 10 Anfragen/s bzw. 500/min je IP (Forum, unverified) | Je Artikel-Lizenz (CC BY: Namensnennung) | Fakten (Metadaten), Verweis; Volltext nur CC BY/CC0 | Medizin, Biologie | mittel | **unverified** |
| [UniProt](https://www.uniprot.org) | API (REST), FTP-Dumps | CC BY 4.0 (seit 2022er-Aenderung; fruehere Versionen BY-ND 2.5) | Unverified (nicht ermittelt) | Ja: UniProt Consortium nennen, Aenderungen kennzeichnen | Fakten (Proteine, Funktionen) | Biologie, Medizin | niedrig | **partially-verified** |
| [Ensembl REST](https://rest.ensembl.org) | API (REST), FTP | Ensembl-Software Apache 2.0; Datenfreigabe 'free', Details auf /info/about/legal (nicht vollstaendig abgerufen) | Unverified (haeufig genannt: 15 Anfragen/s; nicht belegt) | Quelle nennen; Name/Logo nur nach Richtlinie | Fakten (Gene, Genome) | Biologie, Genetik | niedrig | **unverified** |
| [STRING (Protein-Netzwerke)](https://string-db.org) | API, Downloads | CC BY 4.0 (alle Daten und Downloads) | Unverified | Ja: STRING zitieren/nennen, Aenderungen angeben | Fakten (Netzwerkdaten) | Biologie | niedrig | **verified** |
| [ClinicalTrials.gov API v2](https://clinicaltrials.gov/data-api/about-api) | API (REST v2), Download | Betreiber ist US-Regierungsstelle (NLM): Regierungswerke nicht urheberrechtlich geschuetzt; Eintraege der Sponsoren koennen Rechte Dritter enthalten (unverified) | Unverified (Dritt-Angaben: ca. 50/min je IP; offizielle Zahl nicht gefunden) | NLM/ClinicalTrials.gov nennen | Fakten (Studiendaten), Verweis | Medizin | mittel (Medizin, Rechte Dritter) | **unverified** |
| [Semantic Scholar Academic Graph API](https://www.semanticscholar.org/product/api) | API (Key per Formular), Datasets | API-Lizenzvertrag: Nutzung fuer andere Zwecke inkl. kommerziell nur mit Lizenzschluessel/Genehmigung | Anfangs 1 Anfrage/s mit Key (offizielle API-Seite); ohne Key niedriger (Angaben widerspruechlich) | Laut API-License; Zitate/Attribution gemaess Vertrag | Verweis/Metadaten | Wissenschaft allgemein | hoch (kommerzielle Nutzung ungeklaert) | **partially-verified** |
| [OpenAlex](https://openalex.org) | API (Key erforderlich seit Feb 2026), Snapshots | CC0 (Daten) | Kostenloser API-Key; Budget-/Credit-Modell, Angaben je Quelle unterschiedlich (docs.openalex.org/how-to-use-the-api/rate-limits-and-authentication) | Nicht erforderlich (CC0) | Fakten (Metadaten, Zitationen), Verweis | Wissenschaft allgemein | niedrig | **partially-verified** |
| [ChEMBL](https://www.ebi.ac.uk/chembl/) | API (REST), Downloads | CC BY-SA 3.0 (Daten) | Unverified | Ja: ChEMBL (aktuelle Veroeffentlichung, z. B. Zdrazil et al. 2023) zitieren; Share-Alike | Fakten (Wirkstoffe, Bioaktivitaet) | Chemie, Pharmazie, Medizin | mittel (Share-Alike) | **partially-verified** |
| [openFDA](https://open.fda.gov) | API (REST, Key optional/empfohlen) | CC0 / Public Domain (Inhalt, Daten, Doku, Code); API-Nutzung unterliegt Terms of Service | Laut Drittquelle 240/min und 120.000/Tag mit Key; offizielle Zahl nicht bestaetigt | Nicht erforderlich (CC0); keine FDA-Zustimmung suggerieren | Fakten (Zulassungen, Warnungen, Ereignisse) | Medizin, Pharmazie | mittel (Medizin; Daten ungeprueft/ nicht fuer Behandlungsentscheidungen) | **partially-verified** |
| [bioRxiv / medRxiv API](https://api.biorxiv.org) | API (Metadaten), S3-Bulk fuer TDM | Je Preprint: z. B. cc_by, cc_by_nc (Feld 'license' in der API); Preprints sind nicht peer-reviewed | Unverified | Je Lizenz des Preprints | Verweis/Metadaten; Volltext nur cc_by (nicht cc_by_nc) | Biologie, Medizin | mittel (nicht begutachtet; NC je Preprint) | **partially-verified** |
| [HGNC (genenames.org)](https://www.genenames.org) | API (REST), Downloads | CC0 (alle Daten) | Bitte max. 10 Anfragen/s (Hoeflichkeitsregel) | Nicht erforderlich (Zitieren empfohlen) | Fakten (Gennamen/Symbole) | Biologie, Genetik | niedrig | **partially-verified** |
| [Open Library API](https://openlibrary.org/developers/api) | API, monatliche Dumps | Daten-/Cover-Lizenz nicht bestaetigt (Cover einzeln, oft Rechte Dritter) | 1 Anfrage/s unidentifiziert; 3/s mit User-Agent (App + Kontakt); kein Massen-Scraping, Caching Pflicht | Unverified | Fakten (Buch-Metadaten, ISBN, Erstjahr) | Literatur, Buecher | mittel (Cover-Rechte) | **unverified** |
| [Project Gutenberg](https://www.gutenberg.org) | Webseite, Mirror/Feeds, OPDS; Gutendex (inoffiziell) | Gemeinfrei (USA) bei PG-Texten; Marke 'Project Gutenberg' geschuetzt | Keine Robots auf Hauptseite; Mirrors/Feeds fuer Bulk; 2 s Wartezeit bei Spiegelung (robot_access, laut Suche) | Quelle nennen (ohne Markennutzung); Lizenzblock beachten | Zitat, Primaerquellen, Metadaten | Literatur, Philosophie, Theologie, Geschichte | niedrig-mittel (Marke, Laenderfrage, Uebersetzer) | **verified** |
| [Gutendex (gutendex.com)](https://gutendex.com) | API (JSON), inoffiziell | Datenbasis PG-Katalog; eigene Terms nicht gefunden | Unverified (Tests: Suche mit Zeitueberschreitung) | Unverified | Metadaten (Titel, Autor, Sterbejahr) | Literatur | mittel (Verfuegbarkeit) | **unverified** |
| [Internet Archive (Search/Scrape API)](https://archive.org/developers/) | API (Advanced Search, Scrape, Metadata), Downloads | Pro Objekt unterschiedlich; Archive garantiert keinen Rechtestatus ('own risk') | Kein veroeffentlichtes Limit; Retry-After beachten | Je Objektlizenz | Verweis, Medien nur bei klarer PD/CC-Angabe | Geschichte, Literatur, Medien | hoch (Rechte pro Objekt) | **partially-verified** |
| [Library of Congress (loc.gov API)](https://www.loc.gov/apis/) | API (JSON/YAML), kein Key | Je Objekt Rechtehinweis: 'public domain' bzw. 'no known copyright restrictions' (Einschaetzung, keine Garantie) | 20 Anfragen/min je Endpunkt (Sperre 1 h bei Ueberschreitung); Medien 150/min; bei Last 429/CAPTCHA | LoC als Quelle nennen, nicht als Rechteinhaber | Medien, Fakten, Quellen | Geschichte, Kultur, Recht | mittel (Persoenlichkeits-/andere Rechte) | **verified** |
| [Europeana API](https://pro.europeana.eu/page/apis) | API (Key kostenlos) | Metadaten CC0; Objekte nach Rechtehinweis 'edm:rights' je Objekt | Key pro Anwendung, vertraulich; konkrete Limits unverified | Je Rechtehinweis (CC BY etc.) | Medien (nur mit PD/CC-Rechtehinweis), Metadaten | Kunst, Kultur, Geschichte | mittel | **partially-verified** |
| [Smithsonian Open Access](https://www.si.edu/openaccess) | API (api.data.gov Key), GitHub-Dumps | CC0 fuer Open-Access-Objekte (Bestaetigung nur sekundaer) | api.data.gov-Standard 1.000 Anfragen/Stunde; DEMO_KEY 30/h, 50/Tag je IP (api.data.gov, nicht Smithsonian-spezifisch) | Nicht erforderlich (CC0), Quelle nennen ueblich | Medien, Fakten | Kunst, Natur, Geschichte, Wissenschaft | niedrig-mittel | **partially-verified** |
| [Met Museum Open Access API](https://metmuseum.github.io) | API (REST), kein Key | CC0 fuer Open-Access-Objekte | Bitte max. 80 Anfragen/s | Nicht erforderlich (CC0), Nennung ueblich | Medien, Fakten | Kunst, Geschichte | niedrig | **verified** |
| [Crossref REST API](https://api.crossref.org) | API (Polite Pool mit Mailto) | Metadaten frei (CC0-Aussage nicht in dieser Sitzung geprueft) | Unverified | Unverified | Verweis (DOI, Titel) | Wissenschaft | niedrig | **unverified** |
| [arXiv API](https://info.arxiv.org/help/api/) | API (Atom) | Metadaten frei; Papers je Autorenlizenz | Unverified (3-Sekunden-Regel, nicht geprueft) | Unverified | Verweis | Informatik, Physik, Mathematik | niedrig | **unverified** |
| [public-apis (Liste)](https://github.com/public-apis/public-apis) | GitHub, lokal LEARNING-API-DOCS | MIT (nur Liste) | - | Ja: 'public-apis (MIT)' | Themen-/Quellenkatalog | alle | niedrig | **verified** |
| [Google Books API / iTunes Search](https://developers.google.com/books ; https://performance-partners.apple.com/search-api) | API | Unverified | Unverified | Unverified | - | Buecher, Musik | mittel | **unverified** |

## Quelle der Pruefung je Eintrag

- **Wikipedia (MediaWiki Action/REST API)**: https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use (abgerufen) - Alexandria-Artikel nicht aus Wikipedia kopieren; Wikipedia als Referenz/Fakten-Gegencheck. Rate-Zahlen nicht verifiziert.
- **Wikimedia Commons**: https://commons.wikimedia.org/wiki/Commons:Licensing, https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use - Pipeline `tools/alex_images.py`, Regeln `docs/IMAGES.md`; Hotlink-Limits aktuell nachlesen.
- **Wikidata**: https://www.wikidata.org/wiki/Wikidata:Licensing (abgerufen) - Gut als Faktenbasis fuer Autoren-Sterbejahre, Geburtsorte, Kennungen.
- **Wiktionary**: https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use (abgerufen, gilt fuer Wikimedia-Projekte allgemein) - Nur verlinken oder kurze Definition zitieren.
- **PubMed / NCBI E-utilities**: https://www.nlm.nih.gov/databases/download.html ; https://ncbi.nlm.nih.gov/home/about/policies (Suchergebnisse, Inhalt bestaetigt; Seitenabruf blockiert) - Abstracts nicht uebernehmen; PMID + Titel als Weiterlesen. Medizin-Domaene: 100 % Review.
- **Europe PMC REST API**: Europe PMC Entwicklerforum (Google Groups, laut Suchergebnis) - offizielle Terms-Seite nicht abrufbar (403) - Offizielle Bedingungen nachtragen.
- **UniProt**: https://ddbj.nig.ac.jp/public/mirror_database/uniprot/knowledgebase/complete/LICENSE (Spiegel der Original-Lizenz, laut Suche); Datenbankeintrag 'CC-BY (4.0)'. uniprot.org/help/license selbst nicht lesbar abgerufen - Aeltere Quellen nennen BY-ND 2.5; aktuelle Seite vor Veroeffentlichung gegenpruefen.
- **Ensembl REST**: https://www.ensembl.org/info/about/legal/index.html (abgerufen: Software Apache 2.0, Disclaimer, Namens-/Logo-Richtlinie) - Daten-Lizenz je Datensatz/Spezies nachtragen.
- **STRING (Protein-Netzwerke)**: https://string-db.org/cgi/access (abgerufen: 'All data and download files ... CC BY 4.0')
- **ClinicalTrials.gov API v2**: https://www.nlm.nih.gov/web_policies.html (abgerufen: 'Works produced by the U.S. government are not subject to copyright protection in the United States'); eigene Terms-Seite nicht abrufbar - Terms-Seite nachpruefen.
- **Semantic Scholar Academic Graph API**: https://api.semanticscholar.org/license (Suchergebnis, Textauszug) - Fuer verkauften Kurs nur Link oder Lizenz anfragen. Besser OpenAlex/Crossref.
- **OpenAlex**: help.openalex.org / developers.openalex.org (Suchergebnis: 'data is CC0') - Limits vor Einsatz im Doku-Portal nachlesen.
- **ChEMBL**: ChEMBL-FAQ und NAR-Paper (Suchergebnis)
- **openFDA**: https://open.fda.gov/license (Suchergebnis) ; https://open.fda.gov/apis/authentication - Nutzung nicht als medizinische Empfehlung darstellen.
- **bioRxiv / medRxiv API**: https://api.biorxiv.org/ ; https://connect.biorxiv.org/news/2020/04/18/tdm (Suchergebnis) - Preprints als solche kennzeichnen.
- **HGNC (genenames.org)**: https://www.genenames.org/about/license/ (Suchergebnis)
- **Open Library API**: openlibrary.org/developers/api (Suchergebnis: Rate-Regeln); Lizenzseite nicht gefunden - Cover nur verlinken, nicht speichern.
- **Project Gutenberg**: https://www.gutenberg.org/policy/permission.html (abgerufen) - Details in LIZENZMATRIX.md.
- **Gutendex (gutendex.com)**: https://github.com/garethbjohnson/gutendex - Nur einmalig/offline abfragen, nicht live.
- **Internet Archive (Search/Scrape API)**: https://help.archive.org/help/rights/ (Suchergebnis) - Nur Objekte mit klarer Lizenzangabe.
- **Library of Congress (loc.gov API)**: https://www.loc.gov/apis/json-and-yaml/working-within-limits/ ; https://www.loc.gov/legal/understanding-copyright (Suchergebnis)
- **Europeana API**: https://www.europeana.eu/en/rights/terms-of-use ; https://europeana.atlassian.net/wiki/spaces/EF/pages/2360508417/API+FAQ (Suchergebnis) - Nur Objekte mit offener Lizenz.
- **Smithsonian Open Access**: https://www.si.edu/openaccess/devtools (Suchergebnis) ; api.data.gov Developer Manual - Nur Objekte mit Open-Access-Kennzeichnung.
- **Met Museum Open Access API**: https://www.metmuseum.org/perspectives/met-collection-api-2 (Suchergebnis)
- **Crossref REST API**: nicht geprueft - Kandidat, vor Einsatz Terms lesen.
- **arXiv API**: https://info.arxiv.org/help/api/tou.html (nur in Suchergebnissen aufgefuehrt, Text nicht gelesen) - Kandidat.
- **public-apis (Liste)**: https://api.github.com/repos/public-apis/public-apis/license (abgerufen) - Gelistete APIs: jeweilige Terms.
- **Google Books API / iTunes Search**: nicht geprueft - Nicht fuer Alexandria vorsehen, bis Terms geprueft.

## Attribution-Textbausteine

**wikipedia**
- DE: Quelle: Wikipedia-Artikel '<Titel>' (<URL>), Autoren siehe Versionsgeschichte, Lizenz CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Aenderungen: gekuerzt/umformuliert.
- EN: Source: Wikipedia article '<title>' (<URL>), authors in revision history, licensed CC BY-SA 4.0. Changes: shortened/rephrased.

**wikidata**
- DE: Daten: Wikidata (CC0), abgerufen am <Datum>.
- EN: Data: Wikidata (CC0), retrieved <date>.

**pubmed**
- DE: Metadaten: PubMed, National Library of Medicine (NLM). Keine Empfehlung der NLM. Abstracts koennen urheberrechtlich geschuetzt sein.
- EN: Metadata: PubMed, U.S. National Library of Medicine. Not endorsed by NLM. Abstracts may be protected by copyright.

**uniprot**
- DE: Daten: UniProt (UniProt Consortium), CC BY 4.0, Abruf <Datum>.
- EN: Data: UniProt (UniProt Consortium), CC BY 4.0, accessed <date>.

**string**
- DE: Daten: STRING (string-db.org), CC BY 4.0; ggf. angepasst.
- EN: Data: STRING (string-db.org), CC BY 4.0; modified where noted.

**chembl**
- DE: Daten: ChEMBL (EMBL-EBI), CC BY-SA 3.0, Release <Nr>.
- EN: Data: ChEMBL (EMBL-EBI), CC BY-SA 3.0, release <no.>.

**openalex**
- DE: Metadaten: OpenAlex (CC0).
- EN: Metadata: OpenAlex (CC0).

**openfda**
- DE: Daten: openFDA (US FDA, CC0). Keine Empfehlung der FDA; keine medizinische Beratung.
- EN: Data: openFDA (US FDA, CC0). Not endorsed by FDA; not medical advice.

**hgnc**
- DE: Gennamen: HGNC (genenames.org, CC0).
- EN: Gene nomenclature: HGNC (genenames.org, CC0).

**gutenberg**
- DE: Text: Projekt Gutenberg ('gutenberg.org/ebooks/<ID>'), gemeinfrei in den USA; Uebersetzung: <Name>.
- EN: Text: Project Gutenberg (gutenberg.org/ebooks/<ID>), public domain in the USA; translation: <name>.

**loc**
- DE: Quelle: Library of Congress, <Objekt-URL>. Rechtehinweis: <Hinweis>.
- EN: Source: Library of Congress, <item URL>. Rights statement: <statement>.

**europeana**
- DE: Objekt: <Titel>, <Institution> via Europeana, Rechtehinweis: <edm:rights>.
- EN: Object: <title>, <institution> via Europeana, rights: <edm:rights>.

**wikimedia_commons**
- DE: Foto/Bild: <Urheber>, <Lizenz>, via Wikimedia Commons (<Dateiseiten-URL>).
- EN: Photo/Image: <author>, <license>, via Wikimedia Commons (<file page URL>).

**met**
- DE: Bild/Daten: The Metropolitan Museum of Art, Open Access (CC0).
- EN: Image/data: The Metropolitan Museum of Art, Open Access (CC0).

**smithsonian**
- DE: Objekt: Smithsonian Institution, Open Access (CC0).
- EN: Object: Smithsonian Institution, Open Access (CC0).

**open_books**
- DE: Gliederung angelehnt an <Buch> (<Autor>, <Lizenz>), <Repo-URL>.
- EN: Outline based on <book> (<author>, <license>), <repo URL>.

## Noch zu klaeren

- Offizielle Bedingungen/Limits fuer Europe PMC, Ensembl, ClinicalTrials.gov, Crossref, arXiv, Open Library (Datenlizenz), Google Books/iTunes nachtragen.
- UniProt-Lizenz (BY 4.0) auf uniprot.org gegenlesen; aeltere Quellen nennen BY-ND 2.5.
- Wikimedia-Rate-Limits (Access policy) aktuell nachlesen.
- Semantic Scholar nur mit Lizenzklaerung oder gar nicht nutzen (kommerzielle Nutzung).
