# Ronja: Blechbeisser – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Das in `docs/spec.md` beschriebene Kartenspiel bauen, ausbalancieren, prüfen und veröffentlichen: zuerst Etappe 1 (nur Ronja), danach Etappe 2 (alle Hunde, Modi, Orte).

**Architecture:** Eine reine TypeScript-Simulation nimmt Befehle entgegen und gibt neuen JSON-Zustand und Ereignisse zurück. Spiel, Bots und Tests benutzen dieselbe. Karten, Relikte und Maschinen sind Daten aus wenigen Bausteinen; daraus entsteht auch ihr Text. Die Oberfläche ist HTML und CSS und spielt die Ereignisse als Animation ab.

**Tech Stack:** TypeScript 6.0.x, Vite 8, Vitest, Playwright, Blender 5.2.5 (`bpy`), GitHub Pages.

**Spec:** `docs/spec.md`. Zahlen stehen dort und werden hier nicht wiederholt.

## Global Constraints
- Nur die Pakete in `package.json`, installiert mit `npm ci --ignore-scripts`. Schlägt `dep-guard` an: nicht umgehen, sondern ohne das Paket lösen.
- `src/sim/` und `src/daten/` ohne DOM, `Date`, `Math.random`. ESLint erzwingt es.
- Alle Pfade relativ, das Spiel läuft unter `/ronja-blechbeisser/`. Speicherschlüssel und Caches beginnen mit `ronja-blechbeisser`.
- Texte Hochdeutsch mit «ss», keine Emojis. Kartentexte aus den Bausteinen, alles andere in `src/ui/texte.ts`.
- `public/assets/` nie von Hand ändern. Commit-Präfixe `feat:` `fix:` `docs:` `refactor:` `test:`.
- Titel ≤ 2 MB vor der Musik, gesamt ≤ 25 MB.
- **Vorlage:** `../ronja-td/` und `../ronja-jr/` nur lesen. Zu übernehmen und anzupassen: `public/sw.js`, `tools/{csp,offline}-plugin.ts`, `tools/pages-check.mjs`, `tools/e2e.mjs`, `tools/streng.ts`, `.github/workflows/pages.yml`, `src/ui/homescreen.ts`, `src/ui/dom.ts`, `src/audio/`. `offline-plugin.ts` enthält dort eine Rangordnung aus dem Tower Defense, die hier wegfällt; Phaser-Teile ebenfalls.

## Review Focus
1. **Seite wird mitten im Kampf weggeworfen:** Beim Öffnen steht exakt derselbe Zustand da, auch bei offener Kartenwahl. Neu laden darf kein Würfeln erlauben. → Task 1, 5
2. **Schnelles Tippen während Animationen:** Befehle wirken nie doppelt und nie auf ein bereits besiegtes Ziel; die Anzeige holt den Zustand immer ein. → Task 6
3. **Tod durch Struppig, Ölfleck oder platzenden Boiler im eigenen Zug;** letzter Gegner fällt im selben Moment. → Task 1
4. **Endlosschleifen:** Karten, die sich gegenseitig ziehen und Puste geben. Obergrenze 60 Karten je Zug, danach endet er. → Task 1
5. **Zwei Tabs oder Startbildschirm und Browser:** Der ältere Stand überschreibt den neueren nicht. → Task 5

## Ablauf für den Orchestrator
Subagenten arbeiten je in einem eigenen Worktree unter `.claude/worktrees/` und ändern nur Dateien ihrer Task; zuerst `npm ci --ignore-scripts`. Der Orchestrator behält die Zusammenführung und jede Änderung an `src/sim/typen.ts`.

| Welle | Gleichzeitig | Voraussetzung |
|---|---|---|
| A | 0 Gerüst und Typen | – |
| B | 1 Kampfregeln · 3 Weg und Orte · 4 Bilder · 8 Ton | 0 |
| C | 2 Karten, Relikte, Maschinen · 5 Fortschritt | 1, 3 |
| D | 6 Kampfbildschirm · 7 übrige Schirme · 9 Bots und Balance | 2; 6 und 7 zusätzlich 4 |
| E | 10 Zusammenbau und Nachweise | 1 bis 9 |
| F | 11 **Etappe 1 veröffentlichen** | 10 vollständig grün |
| G | 12 Bausteine für die Hunde · 13 Bilder Etappe 2 | 11 online und geprüft |
| H | 14a bis 14f je ein Hund · 15 Orte und Maschinen · 16 Modi, Stufen, Ereignisse | 12 |
| I | 17 Balance · 18 Nachweise und Veröffentlichung | 14 bis 16 |

- **Etappe 2 beginnt erst nach Welle F.** Zwischen den Etappen nicht auf Antwort warten.
- **Blender:** nur über `grafik/blender.sh`, höchstens ein Lauf gleichzeitig, die Sperre regelt das. Erst Probebilder ansehen, dann ganze Sätze.
- **Selbständigkeit:** Keine Rückfragen. Offenes im Sinn der Spec entscheiden und mit einer Zeile in `docs/entscheide.md` festhalten. Hängt etwas nach drei Versuchen, einen anderen Weg wählen. Umfang nie stillschweigend kürzen.
- **Review:** je Task das superpowers-Review, vor Welle F und vor Task 18 zusätzlich der Agent `merge-reviewer`.
- **Stand sichern:** nach jeder Task `docs/stand.md` nachführen und committen.
- **Bilder zeigen:** den ersten spielbaren Kampf und jede Veröffentlichung mit `SendUserFile` schicken, ohne Antwort weiterarbeiten.

## Dateien
```
src/sim/    typen.ts · zufall.ts · lauf.ts · kampf.ts · wirkung.ts · haken.ts · gegner.ts · weg.ts · lohn.ts · orte.ts · punkte.ts · bots/{zufall,suche}.ts
src/daten/  karten/{ronja,neutral,schrott}.ts · relikte.ts · leckerli.ts · maschinen/{akt1,akt2,akt3}.ts · gruppen.ts · ereignisse.ts · helden.ts · freischaltung.ts · kartentext.ts · index.ts
src/ui/     app.ts · dom.ts · texte.ts · speicher.ts · fortschritt.ts · kampf/{buehne,hand,lesekarte,ziehen,ablauf}.ts · schirme/*.ts · stil/*.css
src/audio/  audio.ts · klaenge.ts · musik.ts
tools/      balance.mjs · schau.mjs · e2e.mjs · pages-check.mjs · csp-plugin.ts · offline-plugin.ts
grafik/     deck.py (Einstieg) · übrige Module aus ronja-td
```

---

## Etappe 1

### Task 0: Gerüst und Typen
**Files:** `src/sim/typen.ts`, `src/sim/zufall.ts`, `index.html`, `vite.config.ts`, `eslint.config.js`, `playwright.config.ts`, `Makefile` mit `make help`, `.github/workflows/pages.yml` (Push auf `main`, Repo noch nicht anlegen)
**Produces**, verbindlich für alle anderen Tasks:
```ts
export type Zustand = 'biss' | 'flink' | 'matt' | 'markiert' | 'zerzaust' | 'struppig' | 'erholung' | 'decke' | 'blech' | (string & {}) // Talente ebenso
export type Zaehler = 'schwung' | 'schutz' | 'gespielt' | 'verbraucht' | 'hand' | 'fehlendeKraft'
export interface Zahl { n: number; plus?: number; je?: Zaehler; mal?: number; teiler?: number } // n + mal × abrunden(Zähler / teiler); plus = Zuschlag ausgebaut
export type Ziel = 'eins' | 'alle' | 'zufall' | 'selbst'
export type Bedingung = { art: 'inFahrt' } | { art: 'zielHat'; z: Zustand } | { art: 'ersteKarte' } | { art: 'kraftUnter'; anteil: number }
export type Baustein =
  | { t: 'schaden'; wert: Zahl; ziel: Ziel; mal?: Zahl }
  | { t: 'schutz'; wert: Zahl }
  | { t: 'zustand'; z: Zustand; wert: Zahl; ziel: Ziel }
  | { t: 'ziehen' | 'puste' | 'heilen' | 'schwung'; wert: Zahl }
  | { t: 'entladen'; tu: Baustein[] }            // Zähler 'schwung' gilt darin, danach 0
  | { t: 'karte'; id: string; anzahl: Zahl; nach: 'hand' | 'ablage' | 'zug' }
  | { t: 'waehlen'; aus: 'hand' | 'ablage' | 'zug'; anzahl: Zahl; tat: 'abwerfen' | 'verbrauchen' | 'aufDieHand' | 'ausbauen' }
  | { t: 'wenn'; bed: Bedingung; dann: Baustein[]; sonst?: Baustein[] }
  | { t: 'eigen'; id: string; wert?: Zahl }       // nur wenn kein Baustein passt; Regel und Text stehen dann zusammen an einem Ort
export interface KarteDef { id: string; name: string; held: HeldId | 'neutral' | 'schrott' | 'fluch'; art: 'angriff' | 'trick' | 'talent' | 'schrott' | 'fluch'; selten: 'start' | 'klein' | 'mittel' | 'selten'; kosten: number | null; kostenPlus?: number; tu: Baustein[]; plus?: Partial<KarteDef>; verbraucht?: boolean; fluechtig?: boolean; angeboren?: boolean; bleibt?: boolean; bild: { pose: string; hund?: HeldId; symbol?: string } }
export interface Karte { nr: number; id: string; plus: boolean; kostenJetzt?: number }
export type Anlass = 'kampfBeginn' | 'zugBeginn' | 'zugEnde' | 'karteGespielt' | 'pirouette' | 'getroffen' | 'gegnerBesiegt' | 'kampfEnde' | 'verbraucht' | 'gemischt'
export interface Haken { wann: Anlass; tu: Baustein[]; jede?: number; nurErste?: boolean; art?: KarteDef['art'] }
export interface Lauf { v: number; seed: string; zufall: Record<'weg' | 'kampf' | 'lohn' | 'orte', number>; held: HeldId; stufe: number; akt: number; /* … */ phase: Phase; kampf: Kampf | null }
export type Befehl =
  | { art: 'spiele'; nr: number; ziel?: number } | { art: 'zugEnde' } | { art: 'waehle'; nrn: number[] }
  | { art: 'leckerli'; platz: number; ziel?: number } | { art: 'gehe'; reihe: number; spalte: number }
  | { art: 'nimm'; was: string } | { art: 'weiter' } | { art: 'kaufe'; was: string } | { art: 'rast'; tat: 'schlafen' | 'ueben' } | { art: 'option'; nr: number }
export type Ereignis = { art: string; [k: string]: unknown } // in dieser Task als vollständige Vereinigung ausschreiben
export function neuerLauf(o: { seed: string; held: HeldId; stufe: number; frei: string[] }): Lauf
export function tu(l: Lauf, b: Befehl): { lauf: Lauf; ereignisse: Ereignis[] } // unerlaubter Befehl: unveränderter Zustand, leere Liste
export function erlaubt(l: Lauf): Befehl[]
```
- [x] Zufall mit getrennten Strömen im Zustand (`zufall.ts`); Test: gleiche Folge in Node, Chromium und WebKit
- [x] Leere Seite baut, `make help`, Lint und Test laufen; Commit

### Task 1: Kampfregeln
**Files:** `src/sim/{kampf,wirkung,haken,gegner,lauf}.ts`, `tests/sim/kampf*.test.ts`
- [x] Tests zuerst, je Regel aus Spec §4 und §5 ein `it`, dazu Review Focus 1, 3, 4
- [x] Schwung, Entladen, In Fahrt; Reihenfolge: Kosten zahlen → Wirkung → Haken → Schwung → Ablage
- [x] Offene Wahl (`waehlen`) ist Teil des Zustands und übersteht Speichern und Laden
- [x] Gegner: Muster als Folge oder gewichtete Wahl, Absicht wird vor dem Zug festgelegt und gespeichert

### Task 2: Karten, Relikte, Maschinen
**Files:** `src/daten/**`, `tests/daten/*.test.ts`
- [x] Alle Inhalte aus Spec §5, §7, §8 und 12 Ereignisse mit je 2 bis 3 Möglichkeiten
- [x] `kartentext.ts`: Text aus Bausteinen mit laufenden Zahlen. Test: jede Karte normal und ausgebaut höchstens drei Zeilen zu 34 Zeichen, die Snapshots einmal ganz durchlesen
- [x] Jede Karte, jedes Relikt, jedes Leckerli und jede Gegnerhandlung einmal ausführen (Spec §13.3)

### Task 3: Weg, Lohn und Orte
**Files:** `src/sim/{weg,lohn,orte,punkte}.ts`, `tests/sim/{weg,lohn,orte}.test.ts`
- [x] 1000 Karten je Akt prüfen: jede Reihe erreichbar, Regeln aus Spec §6 eingehalten, keine Kreuzungen
- [x] Laden, Schlafplatz, Kiste, Spur, Bosslohn; doppeltes Kaufen bucht einmal

### Task 4: Bilder
**Files:** `grafik/deck.py`, `public/assets/{figuren,karten,orte,symbole}/`, `public/icons/`, `docs/referenz/`
- [x] `grafik/deck.py` ist geprüft für: Hunde in Kampfhaltung, Toaster, Schnitter, Werk, Orte Garten und Berg im Hochformat. Sätze `hunde` und `maschinen` noch nie ganz gelaufen
- [x] Zuerst Ronja, alle Maschinen, Orte garten, obst, markt, gassen, berg, hof. Weg im Garten vorne bis unter den Bildrand verlängern (`weg_vorn` in `geschichte.py`)
- [x] Laufband und Presse als neue Modelle, erkennbar an der Silhouette
- [x] Fehlende Symbole (Schwung, Puste, Biss, Struppig, Schlaf, Marktstand, Spur und so weiter) nach dem Vorbild von `symbole.py`; Titelbild hoch, App-Symbole. Jeder Satz mit Kontrollblatt, angesehen in Spielgrösse

### Task 5: Fortschritt und Speicher
**Files:** `src/ui/{speicher,fortschritt}.ts`, `tests/ui/*.test.ts`
- [x] Zwischenstand nach jedem Befehl, Freischalten, letzte Läufe, Einstellungen nach Spec §10
- [x] Beschädigte, fremde und ältere Stände; voller oder gesperrter Speicher: Spiel läuft weiter. Review Focus 5

### Task 6: Kampfbildschirm
**Files:** `src/ui/kampf/*.ts`, `src/ui/stil/kampf.css`, `tests/e2e/kampf.spec.ts`
- [x] Zuerst Hand, Lesekarte und Ziehen mit festen Daten; Bilder in 360 × 640 und 390 × 844 mit 1, 5 und 10 Karten ansehen, dann weiter
- [x] Ereignisse nacheinander abspielen, Tippen springt vor. Review Focus 2
- [x] Spec §9 vollständig, Nachweis §13.7 als Test

### Task 7: Übrige Schirme
**Files:** `src/ui/schirme/*.ts`, `src/ui/{app,texte}.ts`
- [x] Titel, Heldenwahl (in Etappe 1 nur Ronja, kein leerer Platzhalter), Weg, Lohn, Stand, Schlafplatz, Kiste, Spur, Deckansicht, Sammlung, letzte Läufe, Einstellungen, Ende, Einführung, Aktbilder

### Task 8: Ton
**Files:** `src/audio/*.ts`
- [x] Musik je Akt, Boss und Menü mit weichem Wechsel, erst nach der ersten Berührung; nicht gebrauchte Stücke aus `public/assets/musik/` entfernen
- [x] Geräusche für jede Kartenart, Treffer, Schutz, Pirouette, k.o., Knöpfe; Schalter getrennt

### Task 9: Bots und Balance
**Files:** `src/sim/bots/*.ts`, `tools/balance.mjs`, `docs/balance.md`
- [x] Zufallsbot für 2000 Läufe; Suchbot, der einen Zug durchsucht, Karten nach Spielweise nimmt und Wege wägt
- [x] Zahlen anpassen, bis Spec §13.4 und §13.5 erfüllt sind. Ergebnis mit Datum und Befehl nach `docs/balance.md`

### Task 10: Zusammenbau und Nachweise
- [x] Spec §13 Etappe 1 Punkt für Punkt belegen, Tabelle in `docs/nachweise.md` mit Befehl und Ergebnis
- [x] Selbst drei Läufe über die Oberfläche spielen und Störendes beheben
- [x] README mit Spielanleitung, `docs/entwicklung.md` nach arc42 (nur aussagekräftige Kapitel), `merge-reviewer`

### Task 11: Etappe 1 veröffentlichen
- [x] Verlauf auf Fotos, Schlüssel und Privates prüfen, dann `gh repo create konstantinniedermann/ronja-blechbeisser --public`, Pages auf GitHub Actions stellen, `main` pushen
- [x] E2E und Offline-Prüfung gegen `https://konstantinniedermann.github.io/ronja-blechbeisser/`; die anderen beiden Spiele laufen unverändert
- [x] Markierung `etappe-1` setzen, `docs/stand.md`, Adresse und Bilder an den Nutzer

---

## Etappe 2
Weiterarbeit auf einem Zweig `etappe-2`, damit `main` die veröffentlichte Fassung bleibt. Vor Welle G `docs/spec-hunde.md` schreiben: je Hund alle Karten, Relikte und das Startdeck in der Form von Spec §5. Der Orchestrator prüft sie gegen Spec §11, bevor gebaut wird.

### Task 12: Bausteine für die Hunde
- [x] Standfest, Bälle, Nass und Kurzschluss, Frost, Echo, Vergraben in `src/sim/` mit Tests; `typen.ts` erweitern, Spielstände aus Etappe 1 bleiben lesbar (Test mit einem echten Stand)
- [x] Je Hund ein eigenes Zeichen auf dem Kampfbildschirm

### Task 13: Bilder Etappe 2
- [x] `grafik/deck.py hunde` für die sechs anderen, Orte wald, lichtung, furt, muehle, pass, heimweg, Häcksler und Pumpe, die sechs übrigen neuen Maschinen aus `docs/spec-hunde.md` §9 (Laubbläser, Holzspalter, Hochdruckreiniger, Tauchsieder, Schneekanone, Seilwinde), neue Symbole nach §8

### Task 14a bis 14f: Gaius, Hera, Yuki, Ivy, Ava, Tschiggi
- [x] Je Hund Karten, Relikte, Startdeck, Kartentexte, Tests und ein Durchlauf über die Oberfläche. Jeder Hund in eigenen Dateien, damit alle sechs gleichzeitig gehen

### Task 15: Orte und Maschinen
- [x] Zweite Variante je Akt mit Ortsregel, Gruppen und Boss nach Spec §11

### Task 16: Modi, Stufen, Ereignisse
- [x] Tageslauf, Endlos, Eigene Regeln, Stufen 6 bis 10, Ereignisse, Leckerli, neutrale Karten, Freischalten der Hunde

### Task 17: Balance
- [x] Alle Hunde, Orte und Stufen nach Spec §13; Suchbot kennt jede Mechanik

### Task 18: Nachweise und Veröffentlichung
- [ ] Spec §13 Etappe 2 belegen, `merge-reviewer`, nach `main` zusammenführen, veröffentlichen, live prüfen, Markierung `etappe-2`, Doku und Stand nachführen
