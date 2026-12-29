# Entwicklung
Aufbau nach arc42, nur mit den Kapiteln, die etwas aussagen. Regeln und Inhalte des Spiels stehen in [spec.md](spec.md) und [inhalt.md](inhalt.md), einzelne Entscheide in [entscheide.md](entscheide.md).

## Loslegen
Es braucht Node ab Version 22.12.
```
npm ci
npx playwright install chromium webkit
make help
```
`make dev` startet das Spiel, `make test` die schnellen Tests, `make abnahme` prüft alles. Für neue Bilder braucht es Blender (`make grafik`), sonst nicht.

## 1. Ziele
| Ziel | Was daraus folgt |
|---|---|
| Kein Lauf geht verloren | Speichern nach jedem Befehl, Zustand ist reines JSON |
| Kein Tipp tut etwas Ungewolltes | Lesen und Spielen sind getrennt, Schutz gegen Doppeltipps |
| Text und Wirkung einer Karte stimmen überein | Beides entsteht aus denselben Bausteinen |
| Schnell da, auch ohne Netz | Kern höchstens 2 MB, Service Worker, keine Laufzeit-Abhängigkeiten |

## 2. Randbedingungen
- Veröffentlicht wird auf GitHub Pages, ohne eigenen Server. Die Domain teilt sich das Spiel mit anderen: Pfade sind relativ, Speicherschlüssel und Caches beginnen mit `ronja-blechbeisser`.
- Das Repo ist öffentlich: keine Fotos, keine privaten Angaben.
- Neue Pakete brauchen eine Freigabe.

## 3. Kontext
```mermaid
flowchart LR
  S[Spielerin] -->|tippt| B[Browser mit Spiel]
  P[GitHub Pages] -->|Dateien beim ersten Laden| B
  B <-->|Spielstand| L[(localStorage)]
  B <-->|Dateien für offline| C[(Cache)]
```
Das Spiel schickt nichts hinaus. Die Content-Security-Policy im Bau erlaubt nur die eigene Herkunft.

## 5. Bausteine
```mermaid
flowchart TD
  UI[src/ui: Schirme, Kampf, Texte] -->|Befehl| SIM[src/sim: Regeln]
  SIM -->|neuer Zustand und Ereignisse| UI
  SIM --> DATEN[src/daten: Karten, Relikte, Maschinen, Wege]
  UI --> DATEN
  UI -->|Ereignisse| AUDIO[src/audio: Musik, Geräusche]
  UI --> SPEICHER[(localStorage)]
  TEST[Tests] --> SIM
```
| Ort | Aufgabe |
|---|---|
| `src/sim/` | Alle Regeln. Eingang ist `lauf.ts`: `tu(lauf, befehl)` gibt einen neuen Zustand und Ereignisse zurück, `erlaubt(lauf)` die möglichen Befehle. Kein DOM, kein `Date`, kein `Math.random`; `tsconfig.rein.json` prüft das mit. |
| `src/daten/` | Inhalte als Daten aus wenigen Bausteinen. `kartentext.ts` macht daraus die Kartentexte. |
| `src/daten/hunde/` | Je Hund eine Datei mit Karten, Relikten, Leckerli und Startdeck. Werte und Regeln: [spec-hunde.md](spec-hunde.md) |
| `src/daten/gebiete.ts`, `src/daten/schalter.ts` | Je Akt zwei Gebiete mit Ortsregel und Boss; die acht Schalter der eigenen Regeln |
| `src/ui/app.ts` | Welcher Schirm dran ist, Befehle ausführen, speichern, Zurück-Taste |
| `src/ui/kampf/` | Der Kampfschirm, `ablauf.ts` hält ihn zusammen |
| `src/ui/kampf/zeichen/` | Je Hund die Anzeige seiner Mechanik, etwa Bälle, Thermometer oder Funken |
| `src/ui/schirme/` | Alles andere: Weg, Orte, Titel, Sammlung |
| `src/ui/texte.ts` | Alle Texte ausser den Kartentexten |
| `src/audio/` | Geräusche entstehen im Browser, Musik kommt aus Dateien |
| `grafik/` | Blender-Skripte. Alles in `public/assets/` ausser der Musik stammt von dort und wird nie von Hand geändert. |
| `tools/` | Offline-Liste, Content-Security-Policy, Prüfung vor dem Veröffentlichen, Bildschirmfotos |

## 6. Abläufe
**Eine Karte spielen**
```mermaid
sequenceDiagram
  participant H as Hand
  participant A as Kampf (ablauf.ts)
  participant P as App
  participant S as Simulation
  participant L as localStorage
  H->>A: zweiter Tipp
  A->>P: Befehl «spiele»
  P->>S: tu(lauf, befehl)
  S-->>P: neuer Lauf, Ereignisse
  P->>L: speichern
  P-->>A: Ergebnis
  A->>A: Ereignisse vorführen, danach Anzeige angleichen
```
Der Zustand ist sofort neu und gespeichert, erst danach kommt die Vorführung. Wer schneller tippt, als sie läuft, überspringt sie. Darum schadet auch ein Neuladen mitten im Schlag nicht.

**Neue Fassung:** Der Service Worker holt den Kern vollständig, bevor er übernimmt, danach Bilder und zuletzt Musik. Eine neue Fassung gilt erst nach dem nächsten Laden und holt nur, was sich geändert hat.

## 7. Veröffentlichung
Ein Push auf `main` löst `.github/workflows/pages.yml` aus: Lint, Tests, Bau, `tools/pages-check.mjs`, dann Veröffentlichung. Die Browserprüfungen laufen dort nicht. Sie gehören davor: `make abnahme`.

## 8. Übergreifendes
- **Zufall** steckt im Zustand, je Zweck ein eigener Strom. Gleiche Seriennummer und gleiche Befehle geben denselben Lauf.
- **Fassung des Zustands:** Passt ein gespeicherter Lauf nicht mehr, wird er mit einem Satz verworfen. Bei unverträglichen Änderungen `FASSUNG` in `src/sim/lauf.ts` erhöhen.
- **Zwei Tabs:** Der Spielstand trägt einen Schreibzähler. Hat ein anderer Tab weitergespielt, überschreibt der ältere nichts und bietet den neuen Stand an.
- **Tippen:** Welche Karte ein Tipp trifft, rechnet `kampf/hand.ts` aus der Lage der Karten, nicht der Browser. Nur so gilt der zweite Tipp auch dann der gelesenen Karte, wenn sie sich inzwischen gehoben hat.
- **Endlose Ketten:** Nach 60 Karten endet der Zug, und je Befehl lösen höchstens 400 Haken aus.

## 9. Entscheide
Techstack: [ADR 0001](adr/0001-techstack.md). Alles Kleinere: [entscheide.md](entscheide.md).

## 10. Prüfen
| Was | Befehl |
|---|---|
| Regeln, Inhalte, Speicher | `make test` |
| Browser: Chromium ohne `laeufe.spec.ts`, WebKit das Wichtigste | `make e2e`, einzeln `make e2e ARGS="kampf.spec.ts"`, ganze Läufe `make e2e ARGS="laeufe.spec.ts"`, beide ganz mit `BLECH_ALLES=1` |
| Alles, streng, beide Browser ganz; einmal vor dem Veröffentlichen | `make abnahme` |
| Veröffentlichte Seite | `BLECH_URL=https://konstantinniedermann.github.io/ronja-blechbeisser/ make e2e ARGS="start.spec.ts zusammenspiel.spec.ts offline.spec.ts"` |
| Bilder aller Schirme zum Ansehen | `make schau`, einzeln `make schau FILTER="lohn 360"` |

- Gegen die veröffentlichte Seite laufen `start.spec.ts` und die Tests mit `AUCH_LIVE` (`tests/e2e/fremd.ts`).
- Während der Arbeit genügen `make test` und die betroffenen E2E-Dateien.
- `BLECH_PORT` trennt parallele Läufe, `BLECH_URL` prüft eine veröffentlichte Seite, `BLECH_BROWSER=webkit` gilt für die Bilder.
- `?test` in der Adresse öffnet `window.__blech`: Lauf setzen, Kampf entscheiden. Er benutzt einen eigenen Speicherbereich.
- `tests/muster/` ist eine Seite für einzelne Kämpfe mit fester Hand. Sie wird nie ausgeliefert. Mehrere Kämpfe in einem Test: einmal `oeffne`, dann `wechsle`.
- Ganze Läufe sind mit Abstand das Teuerste (4 bis 8 Minuten je Browser). Jeder Hund spielt darum genau einen gewöhnlichen: Ronja in `zusammenspiel.spec.ts`, die anderen in `laeufe.spec.ts`, Ava dort als Anfang des Endlos-Laufs. Dazu kommen Tageslauf und Eigene Regeln. Neue Prüfungen kommen in einen bestehenden Lauf. `laeufe.spec.ts` läuft nur bei `make abnahme` oder wenn sie genannt ist; im Alltag bleibt Ronjas Lauf. Wer am Ablauf eines ganzen Laufs etwas ändert, ruft sie selbst auf.
- Viele Kampftests messen Zeiten. Auf einem ausgelasteten Rechner können sie rot werden, ohne dass am Spiel etwas falsch ist: zuerst allein wiederholen, dann urteilen.
- Ist `CI` gesetzt, gelten für die Unit-Tests weitere Zeitgrenzen und ein tieferes Mindesttempo (`tools/grenzen.ts`); übersprungen wird auch dort nichts.

## 11. Bekannte Grenzen
- **Zurück-Taste in Chrome auf Android:** Der Browser überspringt Verlaufseinträge, die ohne Berührung entstanden sind. Wer zweimal «Zurück» drückt, ohne dazwischen zu tippen, kann das Spiel verlassen. Der Lauf ist dann gespeichert.
- **Privates Surfen und gelöschte Browserdaten:** Der Spielstand liegt nur im Browser.
- **iPhone:** Browser und Startbildschirm führen getrennte Spielstände.
- **Offline** geht erst, wenn der Service Worker fertig ist. Bei sehr langsamem Netz dauert das nach dem ersten Bild noch rund 40 Sekunden.

## 12. Begriffe
| Begriff | Bedeutung |
|---|---|
| Lauf | ein Spiel über drei Akte bis zum letzten Boss oder bis der Hund einschläft; im Endlos geht er danach weiter |
| Gebiet | der Ort eines Akts: Garten oder Wald, Dorf oder Bach, Werk oder Pass |
| Puste | Energie je Zug |
| Schwung | sammelt sich mit jeder Karte, Pirouetten entladen ihn |
| Haken | Regel, die auf einen Anlass wartet, etwa bei Relikten |
| Baustein | kleinste Wirkung, aus denen Karten bestehen |
| Seriennummer | Startwert des Zufalls, im Code `seed` |
