# Ausbau-Vorschlag 6 (ext 6): Informatik, IT und Cybersecurity

Stand 28.12.2026. **Reiner Vorschlag.** Der Katalog (`catalog.json`) ist nicht verändert, nichts ist eingetragen, `works/` und `web/` sind unberührt. Der Trockenlauf `python tools/alex_expand6.py` meldet 0 Fehler. Eintragen geschieht erst mit `--apply` (nach Freigabe, am besten durch den Controller-Lauf, der den Katalog schreibt).

Liste: `tools/taxonomy_ext6.json`. Prüfskript: `tools/alex_expand6.py` (Trockenlauf Standard, `--live`, `--catalog PFAD`, `--apply`, `--package A|B`, `--priority`, `--domain`, `--limit`; **kein** `--park-weak`).

**Titel und Kurzangaben stammen aus Modellwissen.** Geprüft ist nur, dass es zu jedem Thema einen Wikipedia-Artikel gibt (API, Weiterleitungen aufgelöst, keine Begriffsklärung, keine Weiterleitung auf ein anderes Thema). Ob die Kurzangabe stimmt, zeigt erst der Faktencheck.

## Überblick

| | Pakete | Themen | davon Priorität 1 | davon sensibel |
|---|---|---|---|---|
| A | 12 neue Domänen | 523 | 96 | 32 (nie Priorität 1) |
| B | Zusatzthemen in 8 vorhandenen CS/IT/KI-Domänen | 140 | 14 | 6 (Priorität 2) |
| Summe | | 663 | 110 | 38 |

Wirkung bei `--apply` gegen den Schnappschuss `catalog.json.vor-lane3`: Bestand 8224, danach 8887 Themen; Domänen 212, danach 224. Kommt ext 5 vorher hinein (847 Themen, 14 Domänen), kommen die 663 Themen und 12 Domänen darauf; die Prüfung berücksichtigt ext 5 schon jetzt (Ids, Titel, Domänennamen).

Je neue Domäne 41 bis 45 Themen (erlaubt 30 bis 45) und genau 8 mit Priorität 1. Typen: concept 241, object-invention 165, technique-craft 127, science-method 61, work-text 27, event 21, person 12, culture-practice 9.

## 1. Bestandsaufnahme (nur gelesen)

- **Quelle:** Schnappschuss `catalog.json.vor-lane3` (8224 Themen, 212 Domänen), dazu `taxonomy_ext1` bis `taxonomy_ext5.json`. Der laufende `catalog.json` wurde nicht gelesen.
- **Informatik heute:** Computing and Programming hat 85 Themen, davon sind viele Geschichte und Kuriositäten (Core Rope Memory, Brainfuck, Lorem Ipsum, Commodore 64); die Grundlagen fehlen fast ganz: kein Quicksort, keine Hashtabelle, kein Betriebssystem-Prozess, kein Typsystem, kein SQL, kein CAP-Theorem, kein NP-Vollständigkeits-Artikel. Algorithms and Data Structures, Databases, Operating Systems, Programming Languages sind Einzel-Überblicksthemen ohne Tiefe.
- **Cybersecurity heute:** Cybersecurity and Cryptography (35, ext 4) plus 15 aus ext 5 (Bitcoin, Kerberos, Log4Shell, Passkey, Side-channel); Codes and Ciphers (35) deckt historische Chiffren. Es fehlen Chiffren-Bausteine (Blockchiffre, MAC, Schlüsselableitung), Abwehr-Grundprinzipien (Defense in depth, Least privilege), Identität und Zugriff, Vorfallbehandlung, Forensik, Datenschutz und Normen.
- **KI:** Artificial Intelligence (168) und Frontier AI (44 plus 15) sind gut abgedeckt; Lücken sind klassische Grundlagen (Bayes-Netze, Markov-Entscheidungsprozesse, Regression, Wissensrepräsentation, KI-Pioniere, ML-Bibliotheken).
- **Nicht dupliziert, nur ergänzt:** Artificial Intelligence, Digital Infrastructure, Next-Generation Computing, Computational Science and Simulation, Standards, Protocols and the Internet's Hidden Infrastructure (ext 5). Netzwerkthemen in Paket A liegen auf der Konzeptebene (OSI-Modell, Routing, Überlastkontrolle); Ethernet, TCP, UDP, BGP, DNS stehen schon in ext 5 bzw. im Bestand.
- **Dubletten-Schutz:** `alex_expand6.py` vergleicht Id und normalisierten Titel gegen Katalog (Schnappschuss), alle `taxonomy_ext*.json` und `works/`. Beim ersten Lauf fielen 20 Kandidaten durch (zum Beispiel Travelling Salesman Problem, Ada Lovelace, Web browser, Graph theory, Telecommunications, Therac-25, Kryptos); sie sind gestrichen (siehe Abschnitt 6).

## 2. Methode

- 735 Titel in 15 Anfragen zu je 50 gegen die Wikipedia-API (en.wikipedia.org, Weiterleitungen aufgelöst, Seiteneigenschaften für Begriffsklärung, Wikidata-Id und Vorschaubild), 1,2 Sekunden Pause, bei 429 wäre 30 Sekunden gewartet worden (kam nicht vor), User-Agent ohne persönliche Angaben. Weitere Dienste (NVIDIA, Nemotron, OpenAI, Pageviews) wurden nicht aufgerufen; es gibt hier kein Interessen-Signal aus Aufrufzahlen.
- Ergebnis: 3 Titel fehlen, 1 ist Begriffsklärung, 8 führen auf ein anderes oder schon vorhandenes Thema. Alle 12 sind gestrichen. 26 Titel führen auf denselben Artikel unter anderem Namen (zum Beispiel Application programming interface auf API, DKIM, Paging auf Memory paging); dort steht der gewohnte Titel im Feld `title` und der aufgelöste Wikipedia-Titel in `wikipedia`.
- Von 663 Themen haben 303 ein Wikipedia-Vorschaubild, alle haben eine Wikidata-Id.
- Cybersecurity-Grenze: nur Konzepte, Geschichte, Abwehr, Standards und Fallstudien. Die Sperrmuster des Skripts (`BANNED`) greifen auf Titel und Kurzangabe. Keine Anleitungen, Exploits, Angriffsrezepte, Schadcode, keine Hackergruppen, kein Darknet.

## 3. Paket A: 12 neue Domänen (ext 6)

Nachbarn (3 bis 5) stehen in `taxonomy_ext6.json` unter `domains[].neighbours`. Alle 12 Domänen sind `normal`; einzelne Themen sind als `sensitive` markiert und haben höchstens Priorität 2.

| Domäne | Themen | Prio 1 | sensibel | Begründung | Beispiele |
|---|---|---|---|---|---|
| Algorithms and Data Structures Core | 43 | 8 | 0 | Das Handwerkszeug der Informatik; im Bestand nur Big O, Dijkstra, Huffman, Bloom-Filter | Quicksort, Hash table, Dynamic programming, A* search, B-tree, Euclidean algorithm |
| Programming Languages and Compilers | 41 | 8 | 0 | Paradigmen, Typsysteme, Sprachen, vom Quelltext zur Maschine; Bestand nur Einzelsprachen und Esoterik | Object-oriented programming, Type system, Haskell, WebAssembly, LLVM, Dennis Ritchie |
| Operating Systems and Computer Architecture | 45 | 8 | 0 | Innenleben von Betriebssystem und Prozessor | Virtual memory, CPU cache, RISC, IBM System/360, Speculative execution, Multics |
| Databases and Data Engineering | 45 | 8 | 0 | Speichern, Abfragen, Verarbeiten; Bestand nur ein Überblicksthema | Relational model, SQL, ACID, NoSQL, MapReduce, Edgar F. Codd |
| Distributed Systems, Networks and Cloud | 45 | 8 | 0 | Konsens, Replikation, Cloud, Container und Netzwerkschichten | CAP theorem, Paxos, OSI model, AWS, Kubernetes, Peer-to-peer |
| Theory of Computation and Complexity | 45 | 8 | 0 | Was Rechner können und was es kostet; Bestand nur Turing-Maschine, Halteproblem, P gegen NP | NP-completeness, Church–Turing thesis, Chomsky hierarchy, Busy beaver |
| Software Engineering and DevOps | 44 | 8 | 0 | Wie Software gebaut, getestet und betrieben wird (IT-Betrieb) | Agile, Waterfall, DevOps, CI, The Mythical Man-Month, Ariane flight V88 |
| Applied Cryptography and Secure Protocols | 44 | 8 | 1 | Bausteine unter AES/RSA/TLS: Chiffren, MAC, Schlüsselableitung, Zufall, Protokolle, Crypto Wars | Block cipher, Pretty Good Privacy, Forward secrecy, Certificate authority, Clipper chip |
| Network and Application Defence | 44 | 8 | 8 | Verteidigungsprinzipien und Schutzmechanismen; Angriffsbegriffe nur als Konzept und Abwehr | Defense in depth, Least privilege, Attack surface, Threat model, ASLR, Honeypot |
| Identity, Access and Security Architecture | 41 | 8 | 0 | Wer darf was: Authentifizierung, Zugriffsmodelle, vertrauenswürdige Systeme | Authentication, Role-based access control, Single sign-on, Bell–LaPadula model, TEE |
| Incident Response, Forensics and Malware History | 43 | 8 | 21 | Vorfallbehandlung, Forensik, Wiederherstellung, Malware-Geschichte und Fallstudien | Digital forensics, CERT, Antivirus software, The Cuckoo's Egg, Brain, ILOVEYOU, SolarWinds hack |
| Privacy, Security Standards and IT Governance | 43 | 8 | 2 | Datenschutz, Sicherheitsnormen, Risiko und IT-Steuerung | GDPR, ISO/IEC 27001, NIST Cybersecurity Framework, Privacy by design, ITIL |

**Sensible Themen (38 gesamt, nie Priorität 1).** Domäne 9: Phishing, Social engineering, Denial-of-service, Man-in-the-middle, SQL injection, Cross-site scripting, Cross-site request forgery, Buffer overflow (nur Konzept und Abwehr). Domäne 11: Malware, Computer virus, Computer worm, MITRE ATT&CK, Cyber kill chain, Creeper and Reaper, Brain, Melissa, ILOVEYOU, Code Red, SQL Slammer, Conficker, Zeus, Emotet, Operation Aurora, SolarWinds hack, Equifax-Datenleck, Sony Pictures hack, Kevin Mitnick, Phreaking, Blue box. Domäne 8: Brute-force attack. Domäne 12: Global surveillance disclosures, Mass surveillance. Paket B: Cybercrime, Cyberattack, Information warfare, Tallinn Manual, Software cracking, Prompt injection. Sie brauchen beim Schreiben die vorsichtigen Regeln für sensible Artikel: historisch und sachlich, keine technischen Einzelheiten, mit denen sich etwas nachbauen ließe.

## 4. Paket B: 140 Zusatzthemen in vorhandenen Domänen

| Domäne | Themen | davon Prio 1 |
|---|---|---|
| Computing and Programming | 44 | 4 |
| Artificial Intelligence | 41 | 4 |
| Internet History and Culture | 18 | 5 |
| Engineering and Technology | 13 | 0 |
| Cybersecurity and Cryptography | 9 | 1 |
| Codes and Ciphers | 8 | 0 |
| Mathematics | 5 | 0 |
| Frontier AI and Machine Intelligence | 2 | 0 |

Inhalt: Computing and Programming bekommt Hardwaregeschichte (UNIVAC I, EDSAC, Manchester Baby, Hard disk drive), Datenrepräsentation (Bit, Two's complement, Endianness), Software-Klassiker (VisiCalc, Emacs, HyperCard) und Institutionen (Turing Award, ACM, IEEE). Artificial Intelligence bekommt klassische Grundlagen (Bayesian network, Markov decision process, Q-learning, Linear regression, Minimax, Logic Theorist), KI-Pioniere (Minsky, McCarthy, Simon, Newell, Samuel) und Werkzeuge (PyTorch, TensorFlow, Scikit-learn, Jupyter). Internet History bekommt Internet, Web browser fällt weg (schon im Bestand), dafür Search engine, HTML, URL, AOL, CompuServe, The WELL. Codes and Ciphers bekommt Kryptoanalyse-Geschichte (Room 40, SIGABA, Typex, Cipher Bureau, Code talker). Priorität 1 für 14 Themen.

## 5. Top 20 Schaufenster-Themen

Auswahl nach Neugier, Allgemeinwissen und Lernwert (ohne Aufrufzahlen). Alle Priorität 1 und normal.

| Rang | Thema | Domäne |
|---|---|---|
| 1 | Quicksort | Algorithms and Data Structures Core |
| 2 | Hash table | Algorithms and Data Structures Core |
| 3 | A* search algorithm | Algorithms and Data Structures Core |
| 4 | Euclidean algorithm | Algorithms and Data Structures Core |
| 5 | Object-oriented programming | Programming Languages and Compilers |
| 6 | WebAssembly | Programming Languages and Compilers |
| 7 | Virtual memory | Operating Systems and Computer Architecture |
| 8 | IBM System/360 | Operating Systems and Computer Architecture |
| 9 | SQL | Databases and Data Engineering |
| 10 | CAP theorem | Distributed Systems, Networks and Cloud |
| 11 | Kubernetes | Distributed Systems, Networks and Cloud |
| 12 | OSI model | Distributed Systems, Networks and Cloud |
| 13 | Busy beaver | Theory of Computation and Complexity |
| 14 | NP-completeness | Theory of Computation and Complexity |
| 15 | The Mythical Man-Month | Software Engineering and DevOps |
| 16 | Pretty Good Privacy | Applied Cryptography and Secure Protocols |
| 17 | Honeypot (computing) | Network and Application Defence |
| 18 | The Cuckoo's Egg | Incident Response, Forensics and Malware History |
| 19 | General Data Protection Regulation | Privacy, Security Standards and IT Governance |
| 20 | Search engine | Internet History and Culture (Paket B) |

## 6. Gestrichene Titel (72)

Dokumentiert in `work/ext6/dropped.json` (Arbeitsordner, nicht Teil des Vorschlags).

- **Wikipedia-Prüfung (12):** fehlt: Convention 108, Parameter-efficient fine-tuning, Jax (software). Begriffsklärung: Disaster recovery. Weiterleitung auf anderes oder vorhandenes Thema: OpenID Connect (auf OpenID), Secure boot (auf UEFI), Root of trust (auf Trust anchor), NotPetya (auf Petya-Familie), Column-oriented DBMS (auf Data orientation), Intrusion prevention system (auf Intrusion detection system), Security hacker (auf Hacker), Chain-of-thought prompting (auf Prompt engineering).
- **Dubletten zum Bestand (20):** echte Dubletten: Travelling salesman problem, Sieve of Eratosthenes, Therac-25, Kryptos, Telecommunications, Web browser, Beale ciphers, Graph theory, Discrete mathematics, Ada Lovelace, Difference engine, Panopticon, Flip-flop (electronics). **Sieben Fehlalarme** des Titelvergleichs, die dennoch gestrichen sind, obwohl es eigene Wikipedia-Artikel gäbe: Rust (programming language) gegen Rust, C++ gegen C (programming language), Go (programming language) gegen Go (Game), ALGOL gegen Algol, HTTPS gegen HTTP, Trojan horse (computing) gegen Trojan Horse, Salt (cryptography) gegen Salt. Ob man die Schlüsselbildung in `alex_expand.py` (Klammerzusatz, Plural-s, Zeichen wie „++“) verbessert oder diese Themen von Hand einträgt, ist offen (Rust, C++ und HTTPS wären Schaufenster-Kandidaten).
- **Auswahl (40):** Obergrenze 45 je Domäne, schwächste Priorität-2-Themen gestrichen (zum Beispiel Bubble sort, Heapsort, Raspberry Pi, Arduino, Kademlia, RC4, Mars Climate Orbiter, Email spam).

## 7. Was ich bewusst NICHT vorschlage

- **Anleitungen und Angriffsrezepte:** keine Exploit-Entwicklung, keine Passwort-Knackverfahren im Detail, keine Phishing-Vorlagen, kein Schadcode.
- **Hackergruppen, Darknet, Erpressersoftware im Einzelfall:** nicht aufgenommen (Dark web steht schon in ext 5, Ransomware, Stuxnet, WannaCry, Mirai im Bestand).
- **Lebende Personen:** keine (Knuth, Lamport, Liskov, Stallman, Berners-Lee fehlen mit Absicht). Aufgenommen sind nur Verstorbene: Edgar F. Codd, Dennis Ritchie, John Backus, Niklaus Wirth, Alonzo Church, Stephen Cole Kleene, Marvin Minsky, John McCarthy, Herbert A. Simon, Allen Newell, Arthur Samuel, Kevin Mitnick.
- **Aktuelle Marken- und Produktartikel** ohne Lernwert (Cloud-Anbieter nur AWS als Wegbereiter, Docker und Kubernetes als Technikphänomene).
- **Aktuelle Ereignisse und Tagespolitik:** nur gefestigte Fallstudien (Morris-Wurm schon im Bestand, SolarWinds, Equifax, Sony), neutral und sachlich.
- **Rechtsberatung:** Datenschutz- und Normenartikel erklären, sie beraten nicht.

## 8. Eintragen

```
python tools/alex_expand6.py                      # Trockenlauf gegen den Schnappschuss (Standard)
python tools/alex_expand6.py --live               # Trockenlauf gegen den laufenden Katalog (nur lesend)
python tools/alex_expand6.py --apply --priority 1 # nur Schaufenster (110 Themen)
python tools/alex_expand6.py --apply --package A  # alle 12 neuen Domänen
python tools/alex_expand6.py --apply              # alles (663 Themen)
```

`--apply` liest und schreibt immer den laufenden Katalog unter Sperre, legt `catalog.json.vor-ausbau6.<zeit>` an und ist mehrfach unschädlich. Es werden keine Artikel erzeugt. Vor dem Eintragen sollte `--live` laufen, weil der Katalog sich seit dem Schnappschuss verändert haben kann (neue Dubletten würden als Fehler gemeldet).
