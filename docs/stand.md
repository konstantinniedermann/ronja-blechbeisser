# Stand
**Beide Etappen sind gebaut.** Das Spiel läuft unter https://konstantinniedermann.github.io/ronja-blechbeisser/ , Markierungen `etappe-1` und `etappe-2`.

- **Etappe 1:** Ronja, drei Akte, Stufen 1 bis 5.
- **Etappe 2:** Gaius, Hera, Yuki, Ivy, Ava und Tschiggi, die Orte Wald, Bach und Pass, Hundewahl und Freischalten, Tageslauf, Endlos, Eigene Regeln, Stufen 6 bis 10.
- **Nach dem ersten Anspielen:** festes Fenster, abwählbare Hinweise und Hilfe, Zielmarken, Symbole auf kleinen Karten, Ziel und nächste Freischaltung sichtbar, Vorschau aufs Zugende.
- **Faire Gegner (Dezember 2026):** Jede Stelle im Lauf hat einen Zielwert, und nur gemessene Kämpfe in dessen Nähe kommen vor. 16 Attribute, höchstens zwei je Maschine, dazu sechs Teamgruppen. Rahmen zeigen die Seltenheit von Karten und Relikten, ein grünes Schild den Ausbau. Der Marktstand führt neun eigene günstige Relikte und manchmal ausgebaute Karten. Seltenes ist stärker, seltener und teurer.

Belege und was niemand geprüft hat: `docs/nachweise.md`.

**Offen**
- Die Balance ist bewusst nur grob, bekannte Abweichungen stehen in `docs/balance.md`. Nach Änderungen an Karten, Relikten oder Maschinen `make schwierigkeit` laufen lassen: Nichts warnt vor einer veralteten Tabelle.
- Die Browsertests sollen kürzer werden, zuerst `tests/e2e/kampf.spec.ts`.
- Auf einem echten Telefon prüfen, ob das Fenster steht und Listen rollen, und den Ton anhören.

**Nächster Schritt:** spielen, dann nach den Eindrücken nachstellen.
