# Beobachtungen
Befunde ohne eigenes Issue. Eintragen darf Claude ohne Rückfrage, ausgewertet wird auf Wunsch. Je Eintrag: Thema, Fundort, Beobachtung, Ursprung, Einschätzung. Erledigtes wird gelöscht.

Letzte Auswertung: noch keine

## Offen
- **ResizeObserver-Hinweis in WebKit** (28. Dezember 2026). Fundort: `tests/e2e/laeufe.spec.ts`, Yukis Lauf; Beobachter in `src/ui/dom.ts`, `src/ui/kampf/ablauf.ts`, `src/ui/schirme/schirm.ts`. Einmal «ResizeObserver loop completed with undelivered notifications» in der Konsole, der Lauf gelang trotzdem. In der vollen Reihe davor kam er nie vor. Ursprung: Abnahme vor dem Veröffentlichen. Einschätzung: harmlos für das Spiel, lässt aber den Test zufällig rot werden. Welcher Beobachter es war, ist nicht untersucht. Am 29. Dezember 2026 wieder, diesmal in Avas Endlos-Lauf, ebenfalls nur in WebKit und nach gelungenem Lauf.
- **Klang «trefferGross» übersteuert selten** (29. Dezember 2026). Fundort: `src/audio/klaenge.ts`, geprüft in `tests/e2e/klaenge.spec.ts`. Bei Stärke 10 ohne Ausgangsstufe einmal Spitze 1.06 statt unter 1, in 1 von 160 Wiederholungen; das Rauschen ist jedes Mal zufällig. Ursprung: Wiederholungen nach dem Leisermachen von «platzen». Einschätzung: im Spiel kaum hörbar, kann aber den Test zufällig rot werden lassen. Etwas leiser würde genügen.
