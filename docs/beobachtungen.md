# Beobachtungen
Befunde ohne eigenes Issue. Eintragen darf Claude ohne Rückfrage, ausgewertet wird auf Wunsch. Je Eintrag: Thema, Fundort, Beobachtung, Ursprung, Einschätzung. Erledigtes wird gelöscht.

Letzte Auswertung: noch keine

## Offen
- **ResizeObserver-Hinweis in WebKit** (28. Dezember 2026). Fundort: `tests/e2e/laeufe.spec.ts`, Yukis Lauf; Beobachter in `src/ui/dom.ts`, `src/ui/kampf/ablauf.ts`, `src/ui/schirme/schirm.ts`. Einmal «ResizeObserver loop completed with undelivered notifications» in der Konsole, der Lauf gelang trotzdem. In der vollen Reihe davor kam er nie vor. Ursprung: Abnahme vor dem Veröffentlichen. Einschätzung: harmlos für das Spiel, lässt aber den Test zufällig rot werden. Welcher Beobachter es war, ist nicht untersucht.
