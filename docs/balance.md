# Balance

Gemessen am 26. Dezember 2026. Zwei Massstäbe:

- **Suchbot** (`src/sim/bots/suchbot.ts`): rechnet seinen Zug voraus, sieht aber nur, was auf dem Schirm steht. Er spielt besser als die meisten Menschen. An ihm hängen Sieg, Spielweisen und Lauflänge.
- **Zwei Spielerinnen ohne Suche** (`src/sim/bots/spielerin.ts`): Die einfache deckt sich ab 4 ungedecktem Schaden, sonst greift sie an. Die umsichtige bringt zuerst Maschinen zum Ausfallen und nutzt Leckerli. An ihnen hängt Akt 1.

```sh
node tools/balance.mjs --neigung bot --laeufe 375 --reihe X3 --frei nichts             # 1500 Läufe Suchbot, ebenso --frei alles
node tools/balance.mjs --neigung spielerinnen --laeufe 1500 --reihe X3 --frei nichts   # je Spielerin 1500, ebenso --frei alles
node tools/balance.mjs --neigung bot --laeufe 750 --reihe Y4 --stufe 1 --kurz          # Stufen 1 bis 5
node tools/balance.mjs --paare --laeufe 6                                              # jedes Kartenpaar gegen das Werk
```

Kurzform: `make balance`. `--laeufe` gilt je Neigung. Jede Neigung hat eigene Seeds, die Läufe sind also unabhängig. Der Abschnitt «Verstösse gegen die Ziele» meldet alles ausserhalb der Vorgaben, ab 1000 Läufen des Suchbots auch Karten ohne Sieg oder ohne Niederlage.

Die Reihen `X3` und `Y4` kamen beim Abstimmen nie vor. Zwei frühere Schlussmessungen führten noch zu Änderungen: Nach `X1` wurde der Übergang zu Akt 2 geglättet, auf `X2` gewann der Suchbot mit allen Freischaltungen 36.9 %. Nach `X3` änderten sich nur noch die Regeln der Stufen 1 bis 3; Stufe 0 blieb gleich.

## Ergebnis auf Stufe 0
Fehlerangaben: 95 %.

| Suchbot, je 1500 Läufe | Vorgabe | ohne Freischaltungen | mit allen |
|---|---|---|---|
| Sieg | 15–35 % | **24.8 % ± 2.2** | **27.7 % ± 2.3** |
| Sieg frei | | 20.3 % ± 4.1 | 32.5 % ± 4.7 |
| Sieg Wirbel | | 22.7 % ± 4.2 | 21.1 % ± 4.1 |
| Sieg Decke | | 28.5 % ± 4.6 | 27.2 % ± 4.5 |
| Sieg Ruf | | 27.7 % ± 4.5 | 30.1 % ± 4.6 |
| stärkste zu schwächster Neigung | höchstens 2 | 1.4 | 1.5 |
| Median gespielte Karten | 180–320 | 218 | 228 |
| Akt 1 geschafft | darf über 85 % liegen | 98.9 % | 97.1 % |
| Akt 2 geschafft | | 67.3 % | 63.5 % |
| häufigster Boss unter den Niederlagen | höchstens 45 % | Werk, rund 40 % | Kehrmaschine, rund 30 % |
| Karten ohne Sieg oder ohne Niederlage | keine | keine | keine |

| Spielerinnen, je 1500 Läufe | Vorgabe | ohne Freischaltungen | mit allen |
|---|---|---|---|
| Akt 1, umsichtig | 65–85 %, mit allen höchstens 10 Punkte tiefer | **78.5 %** | **70.9 %** |
| Akt 1, einfach | mindestens 55 %, mit allen höchstens 10 Punkte tiefer | **72.3 %** | **64.1 %** |
| Akt 2, umsichtig / einfach | | 14.0 / 9.7 % | 14.2 / 11.7 % |
| **Sieg**, umsichtig / einfach | | **0.9 / 0.4 %** | **2.2 / 0.7 %** |

**Ohne Vorausrechnen gewinnt also fast niemand.** Der allererste Kampf kostet den Suchbot im Mittel 2.7 und die Spielerinnen 4.5 Kraft; verloren hat ihn niemand.

## Stufen, ohne Freischaltungen
Eigene Messung mit der Reihe `Y4`: Suchbot je 3000, Spielerinnen je 1500 Läufe.

| Stufe | Suchbot Akt 1 | Suchbot Akt 2 | Suchbot Sieg | Akt 1 umsichtig | Akt 1 einfach |
|---|---|---|---|---|---|
| 0 | 98.7 % | 66.4 % | 23.3 % ± 1.5 | 78.6 % | 71.0 % |
| 1 | 96.8 % | 56.5 % | 19.2 % ± 1.4 | 61.3 % | 52.2 % |
| 2 | 94.8 % | 48.3 % | 14.5 % ± 1.3 | 54.7 % | 45.3 % |
| 3 | 93.5 % | 38.4 % | 11.1 % ± 1.1 | 51.3 % | 40.5 % |
| 4 | 89.3 % | 31.8 % | 7.4 % ± 0.9 | 47.0 % | 36.6 % |
| 5 | 78.9 % | 19.9 % | 3.9 % ± 0.7 | 40.3 % | 29.6 % |

Die Spielerinnen gewinnen ab Stufe 1 in höchstens 0.3 % der Läufe, auf Stufe 5 nie.

## Was geändert wurde
Alle Werte stehen in `docs/spec.md` (§5 bis §8) und `docs/inhalt.md`.

| Änderung | Grund |
|---|---|
| Maschinen und Gruppen in Akt 1 deutlich schwächer als in der ersten Runde, auch der Schnitter | Sie waren nur auf den Suchbot abgestimmt; die Spielerinnen schafften Akt 1 zu 22 und 31 % |
| Akt‑1‑Maschinen in Akt 2 mit ×1.1 bis ×1.3, in Akt 3 mit ×2.25, Kühlschrank und Küche dort ×1.65 | Die Schwierigkeit gehört in Akt 2 und 3, ohne Sprung am Übergang |
| Kehrmaschine 385, Kühlschrank 178, Werk 458 Kraft | Mit allen Freischaltungen lag der Sieg über 35 % |
| Schnüffeln, Unter die Decke, Doppelschnapper, Tief durchatmen, Leitwölfin und fünf weitere Karten mit eigener Wirkung | Zu nahe an Karten aus Slay the Spire |
| Neutrale Karten 30 % billiger als andere, mit stärkerer Wirkung | Einige kamen in keinem Sieg vor |
| Freischaltbare Wirbelkarten stärker | Wirbel gewann mit allen Freischaltungen nur 14 % |
| Kurz antäuschen 5 (8) Schutz, Nicht zu bremsen 3 Schutz, Daunenjacke 4, Magnet −14 Kraft | Danach die stärksten Freischaltungen und das stärkste Bossrelikt |
| Stufe 1: +10 % Schaden aller Maschinen ausser Bossen; Stufe 2: +4 % Kraft; Stufe 3: Bosse +10 % Schaden; Stufe 4: Schlafen heilt 15 % | Mehr harte Kämpfe allein machten Stufe 1 nicht schwerer, auch mit +8 % Schaden nicht (23.5 gegen 23.1 % Sieg bei je 3000 Läufen) |
| Mikrowelle bricht ab 28 Schaden ab | Der Hinweis soll früh erreichbar sein |
| Paketschwellen 100, 450, 900, 1500, 2200 (unverändert) | Ein Lauf des Suchbots gibt im Mittel rund 280 Punkte: erstes Paket nach einem Lauf, alle nach etwa acht |

## Ausreisser und Kombinationen
- **Über dem Doppelten des Mittels** liegt nur der Fluch «Schlechtes Gewissen» mit allen Freischaltungen (58.9 % bei 27.7 %). Er kommt in nur 56 Läufen vor, und wohl nur bei Läufen, die schon weit sind. Am nächsten kommen Flickendecke (52.4 %) und Magnet (45.4 %).
- **Kartenpaare:** `--paare` spielt jedes Paar (je drei ausgebaute Exemplare in einem Deck aus zwölf Karten) sechsmal gegen das Werk. Kein Paar gewinnt auch nur einmal; höchstens 13 Karten in einem Zug.
- `tests/daten/schleifen.test.ts` sichert die bekannten Schleifen ab.

## Bekannte Grenzen
- **Für die Spielerinnen ist Akt 2 eine Wand:** Von denen, die Akt 1 schaffen, kommen nur 13 bis 20 % durch Akt 2. Leichter wäre er nur, wenn auch der Suchbot öfter gewinnt.
- **Seltene Karten sind unsicher:** Neutrale Karten kommen in 1500 Läufen nur rund 25- bis 220-mal ins Deck. Belegt ist, dass jede in Siegen und Niederlagen vorkommt, nicht ihr genauer Wert.
- **Schwere Kette** wird in rund 4 % der Fälle gewählt und gewinnt selten (3.3 % ohne, 15.9 % mit Freischaltungen). Mit 2 statt 1 Puste liess sie einen Schleifentest durchfallen.
- Der Bot plant nur innerhalb eines Zugs und bewertet Karten nach Schätzwerten. Menschen finden Kombinationen, die er übersieht.
