# Ronja: Blechbeisser – Deckbuilder
Handyspiel im Browser, Hochformat. Spezifikation: `docs/spec.md` und `docs/spec-hunde.md` (Hunde, Orte, Modi), Umsetzungsplan: `docs/plan.md`. Sie liegen bewusst im Repo.

## Regeln
- `src/sim/` und `src/daten/` bleiben frei von DOM, `Date` und `Math.random`: Spiel, Bots und Tests benutzen denselben Code. Der Zustand bleibt reines JSON.
- Kartentexte entstehen aus den Bausteinen der Karte, nie von Hand daneben.
- Übernommen wird von Slay the Spire nur das Prinzip: keine Namen, Texte, Bilder oder ganze Karten.
- Alle übrigen Texte im Spiel auf Hochdeutsch mit «ss», gesammelt in `src/ui/texte.ts`.
- Grafik entsteht ausschliesslich aus Skripten in `grafik/`; erzeugte Dateien in `public/assets/` nie von Hand ändern.
- Speicherschlüssel und Caches beginnen mit `ronja-blechbeisser`: Die Domain wird mit den anderen Spielen geteilt.
- Das Repo ist öffentlich: keine Fotos, keine Adresse, keine privaten Angaben. Ein Push auf `main` veröffentlicht.
- `~/projekte/hobby/ronja-jr/` und `~/projekte/hobby/ronja-td/` sind Vorlagen: nur lesen.

## Context-Scopes
| Aufgabe | Pfade |
|---|---|
| Regeln, Kampf, Weg | `src/sim/`, `tests/sim/` |
| Karten, Relikte, Maschinen, Ereignisse | `src/daten/`, `tests/daten/` |
| Ein einzelner Hund | `docs/spec-hunde.md`, `src/daten/hunde/`, `src/ui/kampf/zeichen/` |
| Ausgewogenheit | `src/daten/`, `src/sim/bots/`, `tools/balance.mjs` |
| Schirme, Bedienung, Texte | `src/ui/` |
| Ton | `src/audio/`, `public/assets/musik/` |
| Grafik | `grafik/deck.py`, `docs/referenz/` |
