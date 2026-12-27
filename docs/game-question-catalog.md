# Fragenkatalog für Quizze, Stadt- und Farmspiel

## Ziel

Der Katalog ist die zentrale Single Source of Truth für Multiple-Choice-Fragen in `/quiz`, `/geographie-quiz`, `/stadtspiel` und `/farmspiel`.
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

## Zusammenführung & Gewichtung

Die früher getrennte Datei `src/data/geography_quiz_data.json` (507 Fragen) wurde bereinigt und um Duplikate reduziert. Die **388 fehlenden Fragen** (152 Gewässer, 105 Berge & Vulkane, 59 Inseln/Wüsten/Natur, 72 Länder/Hauptstädte) wurden als `geography-extra-85.json` in diesen Katalog übernommen und nach MongoDB synchronisiert (`2.405` aktive Datensätze insgesamt).

`/quiz` (alle Fächer kombinierbar) und `/geographie-quiz` (Geographie vorausgewählt, weitere Fächer zuschaltbar) nutzen denselben Server-Katalog über `/api/quiz/questions`. Bei der Fragenauswahl in Quizzen (`pickQuizRound`) und Spielen (`pickGameQuestion`) werden die aktiven `(subject, category)`-Buckets gleichmäßig gewichtet, sodass auch die umfangreiche Kategorie **Karten & Orientierung** standardmäßig aktiv bleibt, ohne kleinere Kategorien zu verdrängen.

## Bestand nach der Zusammenführung

Geografie: 1.388 allgemeine Fragen in fünf Sprachen und je 200 lokale Aufgaben
auf Deutsch, Englisch, Französisch, Spanisch und Italienisch. Pro Sprache ergeben
sich 1.588 unterschiedliche Fragetexte.

Die übrigen Fächer enthalten derzeit 17 Originale: je vier in Biologie, Physik
und Geschichte sowie je eines in Chemie, Psychologie, Philosophie, Politik und
Allgemeinwissen. Für sie fehlen noch eigenständige Inhalte. Die 9.500
nummerierten Kopien außerhalb der Geografie sind in MongoDB durch
`archivedDuplicateOf` mit der Original-ID gekennzeichnet und werden bei der
Spielauswahl übersprungen. Der Abgleich zählt nur aktive Quelldatensätze.

Die technische Prüfung ersetzt keine fachliche oder sprachliche Redaktion.
