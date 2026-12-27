# Fragenkatalog für Stadt- und Farmspiel

## Ziel

Der Katalog enthält strukturell geprüfte Multiple-Choice-Fragen für die Spiele.
Jede Frage hat:

- eine stabile ID
- Fach, Kategorie und Schwierigkeitsgrad
- eine Frage in Deutsch, Englisch, Französisch, Spanisch und Italienisch oder ausschließlich in der mit `languageScope` angegebenen Sprache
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

## Bestand nach der Dublettenprüfung

Geografie: 1.000 allgemeine Fragen in fünf Sprachen und je 200 lokale Aufgaben
auf Deutsch, Englisch, Französisch, Spanisch und Italienisch. Pro Sprache ergeben
sich 1.200 unterschiedliche Fragetexte. Das ist keine Zählung von Lernzielen.

251 ältere Einträge wurden beibehalten, 103 Hauptstadtfragen stammen aus
[dem Geografiequiz](../src/data/geography_quiz_data.json). 1.646 Aufgaben
verwenden wiederkehrende Aufgabentypen mit unterschiedlichen Orten, darunter
Luftlinien, Himmelsrichtungen, Länder und Koordinatenvergleiche. Ortsdaten:
[GeoNames](https://www.geonames.org/export/) (cities15000, CC BY, abgerufen am
22.12.2026). Entfernungen sind gerundete Großkreisstrecken mit Radius 6.371 km.

Die übrigen Fächer enthalten derzeit 17 Originale: je vier in Biologie, Physik
und Geschichte sowie je eines in Chemie, Psychologie, Philosophie, Politik und
Allgemeinwissen. Für sie fehlen noch eigenständige Inhalte. Die 9.500
nummerierten Kopien außerhalb der Geografie sind in MongoDB durch
`archivedDuplicateOf` mit der Original-ID gekennzeichnet und werden bei der
Spielauswahl übersprungen. Der Abgleich zählt nur aktive Quelldatensätze.

Die technische Prüfung ersetzt keine fachliche oder sprachliche Redaktion.
