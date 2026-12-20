# Fragenkatalog für Stadt- und Farmspiel

## Ziel

Der Katalog enthält fachlich geprüfte Multiple-Choice-Fragen für die Spiele.
Jede Frage hat:

- eine stabile ID
- Fach, Kategorie und Schwierigkeitsgrad
- eine Frage in Deutsch, Englisch, Französisch, Spanisch und Italienisch
- genau eine richtige und drei falsche Antworten je Sprache
- eine Erklärung je Sprache
- einen Tipp je Sprache

## Erweiterungsablauf

1. Neue Fragen als eigene Batch-Datei unter src/data/game-questions/ ergänzen.
2. Pro Batch stabile IDs vergeben; IDs dürfen nicht wiederverwendet werden.
3. npm run questions:check ausführen.
4. Bei erfolgreicher Prüfung mit npm run questions:sync in die MongoDB-Collection game_questions synchronisieren.
5. Kategorie- und Schwierigkeitsfilter sowie den Produktionsbuild prüfen.

Der Prüfer lehnt fehlende Übersetzungen, leere Texte, doppelte Fragen und doppelte Antwortoptionen ab.
Die Synchronisierung arbeitet per Upsert und kann deshalb wiederholt ausgeführt werden.

## Aktueller Geografie-Bestand

- Länder & Hauptstädte
- Flüsse, Seen & Meere
- Berge & Gebirge
- Inseln, Wüsten & Natur
- Karten & Orientierung

Aktuell sind 2000 Fragen mit 6000 Sprachfassungen gespeichert. Davon sind 1000 allgemeine Fragen mehrsprachig und 1000 sprachenspezifische Regionalfragen ohne Übersetzungen. Weitere Fächer können später
dieselbe Struktur und denselben Prüfer verwenden.
