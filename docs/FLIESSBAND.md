# Fließband

Nemotron schreibt, Skripte prüfen, ein Suchmodell kontrolliert die riskanten Texte, Sonnet korrigiert nur Befunde, ein Mensch gibt frei.

## Stufen

| Stufe (`stage`) | Wer | Befehl | Was passiert |
|---|---|---|---|
| planned | – | `alex_expand.py --apply` | Thema steht im Katalog |
| drafted | Nemotron | `alex_run.py run --prompt-set v3` | Rohtext in `works/` |
| gated | Skript | `alex_line.py gate --wiki` | Struktur, Sprache, Ähnlichkeit, Risikowert, Verweise |
| checked | Suchmodell | `alex_line.py check` | Faktencheck nur bei hohem Risiko und Stichprobe |
| fixing | Sonnet | `alex_line.py fixbatch` | Auftrag mit 10 Artikeln liegt bereit |
| fixed | Skript | `alex_line.py fixapply` | Korrektur geprüft, Ergebnis in `fixed/` |
| blocked | Mensch | `alex_line.py human` | Entwurf besteht das Gate auch nach zwei Neuversuchen nicht |
| reviewed, approved | **nur Mensch** | von Hand im Katalog | kein Skript setzt diese Werte |

`stage` ist ein eigenes Feld im Katalog. `status` behält die Werte, die die Website kennt, und bleibt bis zur menschlichen Prüfung `drafted`. So muss an der Website nichts geändert werden.

Faktenchecks des Fließbands liegen in `work/factcheck/`, nicht in `factcheck/`. Grund: Eine Datei in `factcheck/` zeigt die Website als „Review + Faktencheck“ an, auch wenn es kein Review gab. Korrigierte Texte in `fixed/` erscheinen dort als „Mechanisch bereinigt“, das ist eher zu bescheiden als zu viel versprochen.

## Ein Durchgang

```
py -3 tools/alex_run.py  run --prompt-set v3 --priority 1 --dry-run   # erst ansehen
py -3 tools/alex_run.py  run --prompt-set v3 --priority 1
py -3 tools/alex_line.py gate --wiki
py -3 tools/alex_run.py  run --prompt-set v3 --priority 1             # nur zurückgestellte Texte
py -3 tools/alex_line.py gate --wiki
py -3 tools/alex_line.py check --limit 20                             # wiederholen, bis nichts mehr ansteht
py -3 tools/alex_line.py fixbatch                                     # dann Sonnet mit work/fix/auftrag-NNNN.md beauftragen
py -3 tools/alex_line.py fixapply
py -3 tools/alex_line.py human
py -3 tools/alex_line.py report
py -3 tools/alex_site.py                                              # Website-Daten neu bauen
```

Alle Stufen außer `human` und `report` kennen `--dry-run`. Ohne `--bestand` fasst `alex_line.py` nur die Ausbauthemen an, die 522 alten Artikel bleiben unberührt.

## Maschinelle Prüfungen

**Neu schreiben** (höchstens 2 Neuversuche, danach `blocked`): weniger als 350 oder mehr als 1.500 Wörter, weniger als 3 Abschnitte, Einleitung unter 25 oder über 200 Wörtern, kein fließendes Englisch, doppelte Zeilen, Text bricht ab.

**Als Befund notieren:**

| Befund | Regel | löst Sonnet-Auftrag aus |
|---|---|---|
| fakt | Faktencheck nicht bestätigt | ja |
| verify | offener `[VERIFY]`-Marker | ja |
| copying | mehr als 5 % gleiche 8-Wort-Folgen wie der gleichnamige Wikipedia-Artikel | ja |
| dublette | mehr als 5 % gleiche 8-Wort-Folgen wie ein anderer Artikel oder ein Prompt-Muster | ja |
| titel, stil, struktur, sicherheit | Titel als Überschrift, Floskeln, URLs oder Zitatnummern, Mengen- und Schrittangaben | ja |
| kurz, schablone, ueberschneidung | unter 550 Wörtern, Standard-Überschrift, thematische Nähe über 0,60 | nein, nur Information |

**Verweise:** Das Skript behält nur Titel, die es im Katalog oder in der Ausbauliste gibt, und ergänzt Titel, die im Text vorkommen.

Grenzen: Der Wikipedia-Vergleich braucht einen Artikel mit gleichem Titel, sonst entfällt er. Er findet gleiche Wortfolgen, keine enge Umschreibung. Im Bestand lag der höchste Wert bei 3,5 % (nur 6 vergleichbare Artikel).

## Risikowert und Triage

Der Risikowert (0 bis 100) zählt angreifbare Einzelangaben: Jahre, Zahlen, Eigennamen, Superlative, `[VERIFY]`, undatierte Gegenwartsaussagen, dazu ein Zuschlag je Artikeltyp. Er sagt nicht, ob etwas falsch ist.

- Ab 25 Punkten: Faktencheck. Im Bestand wären das 153 von 522 Artikeln (29 %).
- Darunter: jeder zehnte Artikel als Stichprobe.
- Sensible Artikel: kein automatischer Faktencheck, sie gehen an den Menschen. Mit `--sensitive` lässt er sich als Lesehilfe zuschalten.

**Der Wert ist ein schwacher Filter.** An den 131 vorhandenen Faktenchecks trennt er Artikel mit und ohne Befund nur mäßig (AUC 0,68 bei 14 Befunden). Die Schwelle 25 hätte 6 von 14 erfasst, die Schwelle 15 13 von 14, dann aber 60 % aller Artikel. Nach den ersten 300 neuen Artikeln neu kalibrieren. Bis dahin zeigt die Stichprobe, wie viel durchrutscht. Die Schwelle steht als `RISK_HIGH` in `tools/alex_line.py`.

## Durchsatz und Kosten

| Stufe | Aufrufe | Erwartung |
|---|---|---|
| Schreiben | 1 je Artikel, höchstens 2 parallel | 250 bis 300 Artikel pro Stunde (gemessen: 390 mit v2) |
| Gate | 0 (mit `--wiki` 1 Wikipedia-Abruf) | 522 Artikel in gut 1 Minute; wächst mit dem Bestand |
| Faktencheck | 7 je geprüftem Artikel | bei 36 bis 60 % der Artikel rund 750 bis 1.250 Aufrufe je 300 Artikel |
| Sonnet | 1 Auftrag je 10 Artikel | geschätzt 10 bis 20 % der Artikel, also 3 bis 6 Aufträge je 300 |

Nemotron ist kostenlos, aber gedrosselt. Beim Faktencheck ist offen, ob die Google-Suche über den Proxy abgerechnet wird; vor dem ersten großen Lauf klären. Sonnet zählt auf Daniels Pro-Kontingent, deshalb gehen nur Befunde dorthin.

## Betriebssicherheit

- **Notbremse:** Datei `work/STOP` anlegen. Laufende Anfragen enden, nichts Neues startet. Zum Weitermachen löschen.
- **429 und 503:** Beide Worker pausieren gemeinsam 20, 40, 80, dann 160 Sekunden oder so lange, wie der Dienst verlangt.
- **Abbruch:** nach 5 Schreibfehlern oder 3 Faktencheck-Ausfällen in Folge. Eine leere Antwort gilt als Ausfall und nicht als „nicht gefunden“.
- **Wiederanlauf:** Jeder Befehl arbeitet nur Einträge der passenden Stufe ab und speichert nach jedem Artikel. Nach einem Abbruch denselben Befehl erneut starten.
- **Sperre:** `work/run.lock` lässt nur einen Schreiber an den Katalog. Nach 30 Minuten ohne Lebenszeichen gilt sie als verwaist. `alex_wikiseed.py` und `alex_run.py init` beachten sie noch nicht, also nicht parallel starten.
- `work/` steht in `.gitignore`.

## Prompt-Katalog

`prompts/catalog.json` führt 43 Einträge: 11 Systemprompts (einer je Artikeltyp), 22 Musterartikel und 10 Bausteine.

| Stufe | Baustein | Modell |
|---|---|---|
| plan | diversity-new-topics | Nemotron |
| write | system-<typ> + ein Muster | Nemotron |
| gate | gate-second-opinion (nur Form, nie Fakten) | Nemotron |
| factcheck | factcheck-extract | Gemini flash-lite |
| review, fix | sonnet-review, sonnet-fix | Sonnet |
| crosslink, tags, summary | related-articles, title-tags, summary-2-sentences | Nemotron |
| translate | translate-en-de, translate-de-en | Nemotron |

Im Fließband verdrahtet sind write, factcheck-extract und sonnet-fix. Die übrigen Bausteine sind einsatzbereit, aber noch nicht an einem Modell getestet.

`tools/alex_prompts.py` baut den fertigen Prompt: Systemprompt, ein gekürztes Muster aus einer anderen Domäne, dann das Thema mit Blickwinkel, Sicherheitshinweis und 24 passenden Katalogtiteln für die Verweise.

```
py -3 tools/alex_prompts.py check
py -3 tools/alex_prompts.py show --title "Sea Silk"
```

Die Musterartikel sind aus Modellwissen geschrieben und nicht gegen Quellen geprüft. Vor dem Dauerbetrieb einmal durch den Faktencheck schicken. Neue Fassungen von Prompts bekommen eine neue Versionsnummer; sie steht in jedem Artikel unter `prompt_version`.

## Kennzahlen für die Website

`alex_line.py report` schreibt `work/stats.json` mit Bestand je Status, Stufe, Typ und Domäne, Fortschritt des Ausbaus, Befundarten, Faktencheck-Ergebnissen, heutigen Entwürfen, 429-Zahl und Warteschlange für Menschen. `web/data/stats.json` gehört weiter `alex_site.py`. Soll die Website die Fließbanddaten zeigen, muss der Generator `work/stats.json` als eigene Datei übernehmen.

## Test

Am 27.12.2026 auf einer Kopie mit simuliertem Modell durchgespielt: Eintragen, erneutes Eintragen, 50 Themen schreiben mit 429-Fehlern (nie mehr als 2 Anfragen gleichzeitig), Neuschreiben zu kurzer Texte, STOP, Sperre, Faktencheck mit Ausfall, 2 Sonnet-Aufträge, Übernahme von 18 Korrekturen, Ablehnung einer Totalumschreibung, Bau der Website-Daten. Mit echten Modellen ist nur das Schreiben getestet (3 Aufrufe, siehe `docs/PROMPT-TEST.md`).

## Stufe `slides` (Aufruf 2, direkt nach `write`)

Seit 27.12. gibt es nach dem Schreiben einen zweiten, eigenen Modellaufruf für die Lehr-Folien. Aufruf 1 liefert den Fließtext (Gate wie bisher). Aufruf 2 bekommt den **fertigen Artikeltext komplett im User-Prompt** und liefert pro `##`-Abschnitt eine Folie als JSON. Details und Schema: `docs/SLIDES.md`. Systemprompt: `prompts/system/slides.md` (Katalog `prompts/catalog.json`, Id `system-slides`, Stufe `slides`).

| Schritt | Befehl |
|---|---|
| Artikel + Folien in einem Lauf | `py tools/alex_run.py run --prompt-set v3 --domains-new --limit 100 --with-slides` |
| Nur Folien nachträglich für Bestand | `py tools/alex_slides.py --all --resume` |
| Eine Folienserie | `py tools/alex_slides.py one --id <id>` |
| Offene Folien ansehen | `work/slides_pending.json`, `py tools/alex_slides.py status` |

Regeln des Laufs: ein Worker (`--with-slides` erzwingt `--workers 1`), nie parallel; 429/503 mit Pause 20/40/80/160 s; Notbremse `work/STOP`. Je Artikel wird ins `run.log` geschrieben (`run:`, `n/N id: Status`, `slides id: ai|auto`). Fortsetzen: einfach denselben Befehl erneut starten, nur noch `planned`-Themen werden genommen; Folien-Fortschritt steht in `work/slides_progress.json`. **`catalog.json` wird nur von `alex_run.py` selbst fortgeschrieben (Status), nie von Hand. Fehlende oder ungültige Folien stehen in `work/slides_pending.json`, nicht im Katalog.**

Themenauswahl: `--domains-new` (nur Themen der 66 neuen Domänen, `ext`, nur Tier `normal`; Reihenfolge nach Priorität, also zuerst die 40 mit Priorität 1), `--from-list datei.txt` (Id oder Titel je Zeile), `--priority`, `--domain`, `--type`, `--limit`. Vorher immer `--dry-run`.

## Importthemen mit Gliederung (`--imports`)

Seit 27.12. gibt es Themen aus Daniels Sammlungen (Feld `import` im Katalog, Gliederung in `sources/imports/<id>.json`, Details `docs/IMPORT-DANIEL.md`). Sie werden nur mit `alex_run.py run --imports` geschrieben; die Gliederung geht als ungeprüfter Stichwort-Zusatz an Nemotron. Sensible Themen (Finanz, Katholisch) nur mit `--include-sensitive` oder `--from-list`. Immer zuerst `--dry-run`.
