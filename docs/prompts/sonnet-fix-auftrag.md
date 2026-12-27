# Vorlage: Sonnet-Fix-Auftrag

`tools/alex_line.py fixbatch` füllt den Teil unter der Linie aus und schreibt ihn nach `work/fix/auftrag-NNNN.md`. Der feste Korrektur-Prompt kommt aus `prompts/modules/sonnet-fix.md` und wird an der Stelle `{{fix_prompt}}` eingesetzt.

---
# Auftrag {{auftrag}} ({{anzahl}} Artikel)

Lies `work/fix/{{auftrag}}.json`. Jeder Eintrag enthält `id`, `title`, `type`, `tier`, `findings` und `markdown`. Bearbeite die Artikel einzeln und nacheinander nach den englischen Regeln unten.

Ablauf je Artikel:
1. Befunde der Art `fakt` stammen von einem Suchmodell und sind nur Hinweise (`hint`, `sources`). Öffne eine verlässliche Quelle und prüfe nach, bevor du etwas änderst. Ist der Artikel richtig, lass den Text stehen und trage den Befund unter `rejected_findings` ein.
2. Befunde `kurz`, `schablone` und `ueberschneidung` sind nur Information. Dafür nichts umschreiben.
3. Schreibe das Ergebnis als `work/fix/out/<id>.json` (UTF-8, gültiges JSON).

Grenzen: Nur Dateien in `work/fix/out/` schreiben. Nicht `catalog.json`, `works/`, `reviewed/`, `fixed/` oder `web/` ändern, kein git, nichts freigeben. Artikel mit `tier: sensitive` bleiben nach der Korrektur in der Warteschlange für einen Menschen. Zum Schluss in höchstens 5 Zeilen melden: Zahl der geänderten Artikel, abgelehnte Befunde, offene Fragen.

`alex_line.py fixapply` prüft danach: gleiche Zahl an Abschnitten, mindestens 80 % unveränderter Text (50 % bei Textnähe), Änderungsliste vorhanden, alle Strukturprüfungen bestanden. Sonst wird die Korrektur abgelehnt.

## Regeln für jede Korrektur

{{fix_prompt}}
