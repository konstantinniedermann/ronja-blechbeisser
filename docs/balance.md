# Balance

Gemessen am 26. Dezember 2026 mit dem Suchbot (`src/sim/bots/suchbot.ts`). Er spielt wie ein ordentlicher, nicht perfekter Mensch, sieht nur, was auf dem Schirm steht, und wurde während der Abstimmung nicht verändert.

```sh
node tools/balance.mjs --laeufe 375 --reihe U --frei nichts           # 1500 Läufe, ohne Freischaltungen
node tools/balance.mjs --laeufe 375 --reihe U --frei alles            # 1500 Läufe, mit allen
node tools/balance.mjs --laeufe 250 --reihe U --stufe 1 --kurz        # Stufen 1 bis 5, je 1000 Läufe
node tools/balance.mjs --paare --laeufe 6                             # jedes Kartenpaar gegen das Werk
```

`--laeufe` gilt je Neigung (frei, Wirbel, Decke, Ruf). Kurzform: `make balance`. Die Schlussmessung benutzt einen Seedbereich, der beim Abstimmen nie vorkam. Zwei frühere Schlussmessungen (`S`, `T`) führten noch zu Änderungen: Auf `S` war Stufe 1 nicht schwerer als Stufe 0, auf `T` gewann Ruf 2.01-mal so oft wie Wirbel.

## Ergebnis auf Stufe 0
| | Vorgabe | vorher, ohne | vorher, mit allen | **nachher, ohne** | **nachher, mit allen** |
|---|---|---|---|---|---|
| Läufe | | 1000 | 1000 | 1500 | 1500 |
| Akt 1 geschafft | 65–85 % | 99.4 % | 99.6 % | **83.3 %** | **65.3 %** |
| Sieg | 15–35 % | 64.9 % | 76.2 % | **25.7 %** | **28.3 %** |
| Sieg frei | | 63.2 % | 80.8 % | 22.9 % | 29.9 % |
| Sieg Wirbel | | 40.8 % | 64.0 % | 23.7 % | 20.3 % |
| Sieg Decke | | 90.0 % | 89.6 % | 29.1 % | 30.7 % |
| Sieg Ruf | | 65.6 % | 70.4 % | 27.2 % | 32.3 % |
| stärkste zu schwächster Spielweise | höchstens 2 | 2.2 | 1.4 | **1.3** | **1.6** |
| Median gespielte Karten | 180–320 | 219 | 244 | **207** | **184** |
| häufigster Boss unter den Niederlagen | höchstens 45 % | Werk rund 94 % | Werk rund 85 % | Werk 35.8 % | Schnitter 39.9 % |
| allererster Kampf | leicht | 0.3 Kraft | | 7.2 Kraft, nie verloren | 7.2 Kraft, nie verloren |

Der Zufallsfehler liegt je Spielweise bei rund ±4.5, zusammen bei rund ±2.3 Prozentpunkten (95 %).

## Stufen, ohne Freischaltungen
| Stufe | Läufe | Akt 1 | Sieg |
|---|---|---|---|
| 0 | 1500 | 83.3 % | 25.7 % |
| 1 | 1000 | 78.2 % | 27.4 % |
| 2 | 1000 | 64.9 % | 15.1 % |
| 3 | 1000 | 53.6 % | 10.7 % |
| 4 | 1000 | 48.2 % | 10.2 % |
| 5 | 1000 | 33.2 % | 4.3 % |

## Was geändert wurde
Alle Werte stehen in `docs/spec.md` (§5, §7, §8) und `docs/inhalt.md`.

| Änderung | Grund |
|---|---|
| Alle Maschinen ausser dem Werk: rund 20 bis 40 % mehr Kraft, deutlich mehr Schaden | Normale Kämpfe kosteten im Median nichts, Akt 1 gelang fast immer |
| Mikrowelle: 112 Kraft, Bing 44, Abbruch erst ab 45 Schaden; Mähroboter: 106 Kraft, Mähen 25 | Harte Kämpfe in Akt 1 kosteten kaum mehr als normale |
| Der Schnitter: 180 Kraft; Die Kehrmaschine: 350 Kraft | Niederlagen verteilen sich jetzt auf drei Bosse statt nur auf das Werk |
| Das Werk: weniger Kraft (380) und Schild (24), dafür mehr Schaden | Das Schild bestrafte Wirbel, lange Kämpfe belohnten Decke |
| Laufband: 2 statt 3 Schnell | Die Gruppe «Schleudergang» beendete zu viele Läufe |
| Deckenburg, Kuschelkönigin, Unter die Decke, Deckenwurf schwächer | Decke gewann 90 % |
| Rückwärtsdreh, Wirbelwind, Letzte Runde, Schwanzjagd, Im Vorbeirennen stärker | Wirbel war die schwächste Spielweise |
| Ruf: Gaius, Ruf: Yuki und Ruf: Hera schwächer | Ruf lag nach der ersten Runde vorn |
| Leitwölfin: Kosten 1 und weniger Schutz; Nicht zu bremsen: Kosten 2/1 | Als Talente zu teuer, um sich zu lohnen |
| Doppelschnapper, Aus vollem Lauf, Schütteln, Schnüffeln etwas stärker | Lagen bei den Grundkarten hinten |
| Kurz antäuschen, Zugluft, Brummkreisel schwächer | Das erste Paket allein hob den Sieg um rund 10 Punkte |
| Halsband, Kauseil, Nähkorb seltener; Daunenjacke 5 | Gehörten zu den stärksten Relikten |
| Discokugel 5 Schwung; Alarmanlage nur noch 1 Struppig | Lohnten sich kaum |
| Tief durchatmen 2 (3) Puste, Sturkopf kostet 0 | Wurden nie genommen |
| Paketschwellen 100, 450, 900, 1500, 2200 | Ein Lauf gibt im Mittel rund 250 Punkte: erstes Paket nach etwa einem Lauf, alle nach etwa neun |

## Ausreisser und Kombinationen
- **Über dem Doppelten des Mittels** liegt keine Karte und kein Relikt, das oft genug vorkam. Am nächsten kommen, mit allen Freischaltungen, Magnet (55 %), Dauerdreher (54 %), Leitwölfin (54 %) und Werkzeugkasten (53 %) bei 28.3 % Sieg über alle Läufe. Wer etwas spät im Lauf findet, ist schon weit gekommen; das hebt alle diese Werte.
- **Kartenpaare:** `--paare` spielt jedes Paar (je drei ausgebaute Exemplare in einem Deck aus zwölf Karten) sechsmal gegen das Werk. Kein Paar gewinnt auch nur einmal; höchstens 17 Karten in einem Zug (Schnüffeln mit Tief durchatmen). Vor der Abstimmung gewannen Deckenwurf mit Deckenburg und Zottelfell mit Kuschelkönigin jedes Mal.
- **Freie Kartenwahl** aus dem ganzen Vorrat (`--vorrat`, 240 Läufe mit einem Zwischenstand der Zahlen) gewann nicht öfter als gewöhnliche Läufe. Das belegt nur, dass der Bot dort nichts Unschlagbares baut.
- `tests/daten/schleifen.test.ts` sichert die bekannten Schleifen ab.

## Bekannte Grenzen
- **Akt 1 liegt an beiden Rändern der Vorgabe:** 83.3 % ohne und 65.3 % mit allen Freischaltungen. Bei rund ±2 Punkten Zufallsfehler kann der wahre Wert mit allen knapp unter 65 % liegen. Eine Zahl an den Maschinen verschiebt beide Werte zusammen; den Abstand macht vermutlich der grössere Vorrat, der die frühe Auswahl verwässert.
- **Stufe 1 ist nicht schwerer als Stufe 0.** Sie bringt nur mehr harte Kämpfe, und die geben Relikte und lassen sich umgehen. Teurere harte Kämpfe in Akt 1 änderten daran nichts (24.9 gegen 21.5 % Sieg bei je 1500 Läufen). Das braucht eine Regel, zum Beispiel etwas mehr Schaden der Maschinen ab Stufe 1.
- **Neutrale Karten** gibt es nur am Marktstand. Der Bot nimmt Gute Nase, Bellen, Mittagsschlaf und Sturkopf nie, weil er sie niedrig schätzt. Als Zugabe zum Startdeck schnitten Bellen und Mittagsschlaf in einer Zwischenmessung aber überdurchschnittlich ab.
- **Schwere Kette** wird in rund 5 % der Fälle gewählt und gewinnt selten. Mit 2 statt 1 Puste liess sie einen Schleifentest durchfallen, dazwischen gibt es keine ganze Zahl.
- Der Bot plant nur innerhalb eines Zugs und bewertet Karten nach Schätzwerten. Menschen finden Kombinationen, die er übersieht.
