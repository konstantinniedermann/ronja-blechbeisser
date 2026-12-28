# Beobachtungen
Befunde ohne eigenes Issue. Eintragen darf Claude ohne Rückfrage, ausgewertet wird auf Wunsch. Je Eintrag: Thema, Fundort, Beobachtung, Ursprung, Einschätzung. Erledigtes wird gelöscht.

Letzte Auswertung: noch keine

## Offen
- **ResizeObserver-Hinweis in WebKit** (28. Dezember 2026). Fundort: `tests/e2e/laeufe.spec.ts`, Yukis Lauf; Beobachter in `src/ui/dom.ts`, `src/ui/kampf/ablauf.ts`, `src/ui/schirme/schirm.ts`. Einmal «ResizeObserver loop completed with undelivered notifications» in der Konsole, der Lauf gelang trotzdem. In der vollen Reihe davor kam er nie vor. Ursprung: Abnahme vor dem Veröffentlichen. Einschätzung: harmlos für das Spiel, lässt aber den Test zufällig rot werden. Welcher Beobachter es war, ist nicht untersucht. Am 29. Dezember 2026 wieder, diesmal in Avas Endlos-Lauf, ebenfalls nur in WebKit und nach gelungenem Lauf.
- **Klang «platzen» übersteuert gelegentlich** (29. Dezember 2026). Fundort: `src/audio/klaenge.ts`, geprüft in `tests/e2e/klaenge.spec.ts`. Ohne Ausgangsstufe erreicht er manchmal eine Spitze von 1.03 statt unter 1; das Rauschen ist jedes Mal zufällig. In WebKit war der Test in 2 von 6 Wiederholungen rot, auch vor dem Kürzen der Browsertests. Ursprung: Kürzen der Browsertests. Einschätzung: im Spiel kaum hörbar, lässt aber den Test zufällig rot werden. Den Klang etwas leiser zu machen, würde genügen.
