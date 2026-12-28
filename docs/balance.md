# Balance

## Aktueller Stand
Nach der Auswahl nach Schwierigkeit (ADR 0002), mit Händler, stärkeren Seltenen und Teamgruppen. Bewusst nur grob ausgeglichen. **Alle Tabellen weiter unten sind älter** und gelten nur noch als Vergleich.

Umsichtige Spielerin, Stufe 0, je 600 Läufe (Reihe `V6`, ± 2 bis 4 Punkte):

| Hund | Akt 1 / Akt 2 / Sieg, ohne Freischaltungen | mit allen |
|---|---|---|
| Ronja | 73.5 / 28.5 / 3.2 % | 71.3 / 37.7 / 6.8 % |
| Gaius | 55.7 / 26.0 / 7.7 % | 60.0 / 32.7 / 12.3 % |
| Hera | 60.3 / 22.5 / 4.5 % | 55.7 / 23.2 / 3.8 % |
| Yuki | 63.5 / 23.8 / 2.7 % | 60.7 / 18.8 / 2.3 % |
| Ivy | 75.0 / 18.3 / 0.8 % | 77.8 / 23.2 / 2.5 % |
| Ava | 55.8 / 30.0 / 10.0 % | 55.0 / 32.8 / 13.0 % |
| Tschiggi | 58.5 / 31.5 / 9.2 % | 56.0 / 30.7 / 7.7 % |

Suchbot mit Ronja, Neigung «frei», ohne Freischaltungen, 300 Läufe: Akt 1 98.7 %, Akt 2 90.7 %, Sieg 31.7 % ± 5.3.

- Hera und Ava haben je 6 Kraft mehr (72 und 74), weil Akt 1 mit ihnen für die Spielerin zu schwer war.
- Der Zielwert der Bosse in Akt 2 ist 50 statt 55, die Kehrmaschine hat Stärke 1.15.
- Mit anderen Seeds nachgemessen liegen 72 bis 91 % der Stellen wieder im Band, im doppelten Band mindestens 95 %.
- Im Endlos ist der Bach spät dünn besetzt: Bei den harten Kämpfen passt in Reihe 6 bis 8 nur der Kesselwagen.

## Frühere Messungen
Stand vom 26. Dezember 2026. **Die Feinabstimmung ist bewusst abgebrochen.** Die Zahlen unten sagen, was gemessen ist und was offen bleibt.

Zwei Massstäbe:

- **Suchbot** (`src/sim/bots/suchbot.ts`): rechnet seinen Zug voraus, sieht aber nur, was auf dem Schirm steht. Er spielt besser als die meisten Menschen. An ihm hängen Sieg, Spielweisen und Lauflänge.
- **Zwei Spielerinnen ohne Suche** (`src/sim/bots/spielerin.ts`): Die einfache deckt sich ab 4 ungedecktem Schaden, sonst greift sie an. Die umsichtige bringt zuerst Maschinen zum Ausfallen und nutzt Leckerli. An ihnen hängt, ob Akt 1 gut zu schaffen ist und ob der ganze Lauf gelingen kann.

**Abweichung von Spec §13.4:** Dort soll der Suchbot Akt 1 in 65 bis 85 % der Läufe schaffen. Er schafft ihn in 99.1 %. In diesem Bereich liegt stattdessen die umsichtige Spielerin.

```sh
make balance                                                                  # alles, 500 Läufe je Neigung
node tools/balance.mjs --neigung spielerinnen --laeufe 1500 --reihe N1        # nur die Spielerinnen
node tools/balance.mjs --neigung bot --laeufe 375 --reihe N1 --frei alles     # Suchbot mit allen Freischaltungen
node tools/balance.mjs --neigung bot --laeufe 375 --reihe N1 --stufe 1 --kurz # eine Stufe
```

Wie schwer ein einzelner Kampf ist, misst ein eigenes Werkzeug. Es schreibt `src/daten/varianten.ts` und muss neu laufen, sobald sich Karten, Relikte, Maschinen, Gruppen, Attribute oder Bots ändern:

```sh
make schwierigkeit                                # neu messen und Tabelle schreiben, 7 bis 15 Minuten
node tools/schwierigkeit.mjs --ohne               # nur die Gruppen ohne Attribute, schreibt nichts
node tools/schwierigkeit.mjs --pruefe --serie B   # Tabelle mit anderen Seeds nachmessen, schreibt nichts
node tools/schwierigkeit.mjs --laeufe 2000        # was die Auswahl je Reihe bringt, ohne Kämpfe
```

`--laeufe` gilt je Neigung, jede hat eigene Seeds. `make balance` prüft auf Stufe 0: Akt 1 der Spielerinnen, Sieg der Umsichtigen (ohne Freischaltungen) und des Suchbots, Spielweisen, Lauflänge, den Anteil jedes Bosses an den Niederlagen und die Karten. Es meldet **nicht**: das Ziel aus Spec §13.4 für den Suchbot in Akt 1, dass Stufe 1 und 3 kaum schwerer sind, und wie schwer Akt 2 für die Spielerinnen ist.

## Stufe 0
Gemessen in der letzten Abstimmrunde (Reihe `PB`) mit diesen Zahlen, ausser dass Deckenburg danach von 5 (8) auf 6 (9) Schutz stieg, ohne neue Messung: Suchbot 1200, Spielerinnen je 6000 Läufe. Es ist keine unabhängige Schlussmessung. Fehlerangaben: 95 %.

| | Ziel | ohne Freischaltungen | mit allen |
|---|---|---|---|
| Suchbot, Sieg | 15–35 % | 28.0 % ± 2.5 | 32.9 % ± 2.7 |
| davon frei / Wirbel / Decke / Ruf | Faktor höchstens 2 | 24 / 22 / 32 / 34 % | 28 / 22 / 44 / 37 % |
| Suchbot, Median Karten | 180–320 | 255 | 278 |
| Suchbot, Akt 1 / Akt 2 | | 99.1 / 91.2 % | 97.4 / 86.9 % |
| Umsichtige, Akt 1 | 65–85 %, mit allen höchstens 10 Punkte tiefer | 83.9 % | 77.6 % |
| Einfache, Akt 1 | mindestens 55 %, mit allen höchstens 10 Punkte tiefer | 76.6 % | 71.0 % |
| Umsichtige, Akt 2 / Sieg | Sieg mindestens 5 % | 40.8 / **5.5 % ± 0.6** | 41.7 / 6.8 % |
| Einfache, Akt 2 / Sieg | | 30.3 / 3.1 % | 32.6 / 4.3 % |

Eine kurze Kontrolle des Endstands mit frischen Seeds (Reihe `ENDE`, je 300 Läufe, ohne Freischaltungen) passt im Rahmen des Zufalls dazu: Suchbot 31.7 % ± 5.3, umsichtige 4.3 % ± 2.3, einfache 1.3 % ± 1.3. Bei nur 75 Läufen je Neigung lag Ruf dort beim Dreifachen von Wirbel (44 gegen 15 %).

## Stufen, ohne Freischaltungen
Reihe `PB`, Suchbot 800, Spielerinnen je 2000 Läufe; Stufe 0 wie oben.

| Stufe | Suchbot Sieg | Umsichtige Akt 1 | Umsichtige Sieg |
|---|---|---|---|
| 0 | 28.0 % ± 2.5 | 83.9 % | 5.5 % |
| 1 | 29.8 % ± 3.2 | 73.3 % | 4.3 % |
| 2 | 21.0 % ± 2.8 | 67.7 % | 2.3 % |
| 3 | 21.9 % ± 2.9 | 62.2 % | 2.4 % |
| 4 | 10.8 % ± 2.1 | 40.7 % | 0.5 % |
| 5 | 6.4 % ± 1.7 | 30.9 % | 0.1 % |

Stufen 5 bis 10, mit allen Freischaltungen: Reihe `ST`, Ronja, Suchbot (Neigung «frei») 75, Umsichtige 300 Läufe. Nicht mit der Tabelle oben vergleichbar.

| Stufe | Suchbot Akt 1 / Akt 2 / Sieg | Umsichtige Akt 1 / Akt 2 |
|---|---|---|
| 5 | 64 / 39 / 6.7 % | 25.7 / 5.0 % |
| 6 | 59 / 36 / 5.3 % | 22.3 / 3.7 % |
| 7 | 59 / 32 / 5.3 % | 22.3 / 3.3 % |
| 8 | 53 / 24 / 2.7 % | 17.0 / 2.3 % |
| 9 | 56 / 25 / 6.7 % | 11.7 / 1.7 % |
| 10 | 27 / 12 / 1.3 % | 4.7 / 0.0 % |

## Die anderen Hunde
Grobe Abstimmung, keine Feinabstimmung. Stufe 0, alle Freischaltungen, Neigung «frei». Gewohnte Gebiete: Reihe `M`, Suchbot 75, Umsichtige 100 Läufe. Neue Gebiete (Wald, Bach und Pass offen): Reihe `G`, Suchbot 60 Läufe. Unterschiede unter etwa 15 Punkten sind Zufall.

| Hund | Suchbot Sieg | Suchbot Akt 1 / Akt 2 | Suchbot Sieg, neue Gebiete | Umsichtige Akt 1 / Sieg |
|---|---|---|---|---|
| Ronja | 38.7 % ± 11.0 | 100 / 92 % | 38.3 % ± 12.3 | 83 / 7 % |
| Gaius | 56.0 % ± 11.2 | 93 / 75 % | 30.0 % ± 11.6 | 56 / 7 % |
| Hera | 45.3 % ± 11.3 | 92 / 72 % | 25.0 % ± 11.0 | 49 / 1 % |
| Yuki | 41.3 % ± 11.1 | 92 / 73 % | 31.7 % ± 11.8 | 68 / 2 % |
| Ivy | 66.7 % ± 10.7 | 100 / 84 % | 58.3 % ± 12.5 | 98 / 1 % |
| Ava | 50.7 % ± 11.3 | 89 / 75 % | 33.3 % ± 11.9 | 65 / 4 % |
| Tschiggi | 72.0 % ± 10.2 | 99 / 91 % | 38.3 % ± 12.3 | 68 / 8 % |

Angestrebt waren für den Suchbot 20 bis 50 % je Hund und in Akt 1 ungefähr Ronjas Wert.

```sh
node tools/balance.mjs --held ivy --neigung frei --laeufe 75 --reihe M --frei alles          # ein Hund
node tools/balance.mjs --held ivy --neigung frei --laeufe 60 --reihe G --frei alles --gebiete wald,bach,pass
```

Verlorene Bosskämpfe des Suchbots, alle sieben Hunde zusammen, Reihe `G`:

| Akt | gewohnt | neu |
|---|---|---|
| 1 | Schnitter 6 von 223 | Häcksler 6 von 187 |
| 2 | Kehrmaschine 11 von 181 | Pumpe 16 von 124 |
| 3 | Werk 24 von 121 | Vorhut 8 von 64 |

## Händler und seltene Karten
Stand vom 28. Dezember 2026. Die Tabellen darüber und darunter sind älter und nicht neu gemessen.

Suchbot, Stufe 0, ohne Freischaltungen, Neigung «frei», gleiche Seeds (Reihe `A`, 400 Läufe, ± 5 Punkte). Yuki, Ava, Ivy und Tschiggi sind mit einem Zwischenstand gemessen, in dem Volle Breitseite noch etwas stärker und Kuschelkönigin ausgebaut anders war.

| Sieg | Ronja | Gaius | Hera | Yuki | Ava | Ivy | Tschiggi |
|---|---|---|---|---|---|---|---|
| vorher | 26.3 % | 46.5 % | 28.8 % | 51.5 % | 42.5 % | 75.3 % | 74.8 % |
| nachher | 34.3 % | 47.3 % | 39.5 % | 50.0 % | 54.0 % | 73.0 % | 80.8 % |

Mittlerer Sieg mit einer Karte oder einem Relikt mehr ab Start (`--zugabe`, je 200 Läufe):

| | Ronja vorher → nachher | Gaius | Hera |
|---|---|---|---|
| mittlere Karten | 30.6 → 36.6 % | 47.8 → 49.1 % | 30.8 → 42.0 % |
| seltene Karten | 34.5 → 42.7 % | 47.4 → 50.5 % | 27.1 → 41.8 % |
| mittlere Relikte | 32.7 → 42.8 % | 54.4 → 53.7 % | 38.9 → 48.5 % |
| seltene Relikte | 35.4 → 44.9 % | 58.3 → 57.9 % | 36.4 → 49.8 % |

Klar über den mittleren liegen die seltenen Karten nur bei Ronja. `--zugabe` unterschätzt Karten, die der Bot ohnehin oft bekommt: Letzte Runde, Denkmal und Überschäumen sahen dort schwach oder unauffällig aus, schon kleine Verstärkungen hoben den Sieg aber um 9 bis 26 Punkte. Sie blieben deshalb unverändert.

## Was die Spielerinnen in Akt 2 und 3 entlastet
Gleichmässig weniger Schaden und Kraft hilft dem Suchbot fast so sehr wie ihnen. Diese Hebel wirken bei ihnen stärker:

| Änderung | Grund |
|---|---|
| Kehrmaschine und Werk schlagen am Anfang schwächer zu und bekommen dafür mehr Biss | Die Spielerinnen fielen früh durch Schadensspitzen aus, der Suchbot erst in langen Kämpfen |
| Schild des Werks 10 statt 24 | Wer zuerst Schutz spielt, kam nicht durch das Schild |
| Kehrmaschine gibt die Karten schon nach 12 statt 25 Schaden zurück | Wer sich deckt, macht nach dem Einsaugen kaum Schaden |
| Harte Kämpfe in Akt 2 und Gruppen in Akt 3 schwächer (×1.6 statt ×2.25) | Dort verloren die Spielerinnen oft, der Suchbot selten |
| Schlafen heilt 50 statt 30 %, dafür hat der Schnitter 174 Kraft | Sie kommen angeschlagen am Schlafplatz an, der Suchbot baut dort meist Karten aus |
| Deckenburg, Zottelfell, Dauerdreher und Flickendecke schwächer | Lange Bosskämpfe belohnen Decke und Talente; mit allen Freischaltungen gewann Decke rund 60 % |

## Offen
- **Ivy und Tschiggi gewinnen mit dem Suchbot in den gewohnten Gebieten zu oft** (67 und 72 %, angestrebt höchstens 50 %), Ivy auch in den neuen (58 %). Die umsichtige Spielerin gewinnt mit Ivy 1 %, mit Tschiggi 8 %, also nicht deutlich öfter als mit Ronja. Gaius (56 %) und Ava (50.7 %) liegen knapp über dem Ziel. Nach dieser Messung wurden bei Ivy noch zwei Karten stärker: Eisblock ausgebaut 15 statt 13 Schutz, Frostluft 2 (3) statt 1 (2) Frost. Die Kontrolle danach mit denselben Seeds: 61.3 % ± 11.0 und 55.0 % ± 12.6, Umsichtige 1 %.
- **Mit Hera und Gaius ist Akt 1 für die umsichtige Spielerin schwerer als mit Ronja** (49 und 56 gegen 83 %). Bei Gaius kommt der Abfall von den schwächeren Karten: Mit denselben 400 Seeds und nur Gaius' Zahlen getauscht fiel Akt 1 von 84.5 auf 65.8 %, der Sieg von 26.8 auf 6.8 % (mit 4 statt 3 Schutz vom Breiten Halsband 67.3 und 8.0 %). Der Sieg liegt damit bei Ronjas Wert, Akt 1 tiefer. Ob es bei Hera am Hund liegt oder daran, dass diese Spielerin nicht vorausrechnet, ist nicht getrennt.
- **Gaius' Nachtragend ist unausgebaut schwach:** nur 1 Schutz je Treffer.
- **Die Pumpe ist für den Suchbot schwerer als die Kehrmaschine.** In einer eigenen Messung gewann sie 15 von 158 Kämpfen, die Kehrmaschine 3 von 161; der Unterschied ist gesichert.
- **Stufe 7 ist nicht messbar schwerer als Stufe 6.** Auf Stufe 9 gewinnt der Suchbot öfter als auf Stufe 8 (5 gegen 2 von 75 Läufen, im Rahmen des Zufalls), die Umsichtige schafft Akt 1 dort seltener.
- **Der Suchbot wurde nach den Messungen in «Stufe 0» und «Stufen, ohne Freischaltungen» geändert:** Bei Karten mit «Sonst» zählt er nur noch einen der beiden Zweige. Mit Ronja, allen Freischaltungen und denselben 150 Seeds gewann er vorher 30.7 % ± 7.4, danach 34.7 % ± 7.6.
- **Akt 2 bleibt für die Spielerinnen schwer:** Rund die Hälfte derer, die Akt 1 schaffen, kommt nicht durch. Ihr Sieg liegt nur knapp beim Ziel von 5 %.
- **Stufe 1 und Stufe 3 sind für den Suchbot nicht messbar schwerer** als die Stufe davor. Bei den kleinen Schadenszahlen der Bosse verschwindet der Zuschlag von 10 % oft beim Runden. Ein Versuch mit 25 % auf Stufe 1 und 20 % auf Stufe 3 war zu hart.
- **Das Werk beendet 82.6 % der verlorenen Läufe des Suchbots, mit allen Freischaltungen 74.0 %.** Angestrebt waren höchstens 45 % je Boss.
- **Mit allen Freischaltungen** reicht der Fehlerbereich des Suchbots knapp über 35 %, und Decke gewinnt 2.02-mal so oft wie Wirbel. In der Schlussabnahme mit neuen Seeds (Reihe `ABNAHME`, 1000 Läufe, nach der Änderung an Deckenburg) war es 2.46-mal so oft: 45.2 gegen 18.4 %. Ob das an Deckenburg liegt oder am Zufall, ist nicht untersucht.
- **Älter, nicht mit diesem Stand geprüft:** Die Suche nach zu starken Kartenpaaren (`--paare`) fand vor diesen Änderungen keines, das gegen das Werk gewinnt. Das Werk ist seither am Anfang sanfter. Die Paketschwellen beruhen auf rund 250 bis 280 Punkten je Lauf des Suchbots; jetzt sind es rund 325, die Pakete kommen also etwas früher.
- `tests/daten/schleifen.test.ts` sichert die bekannten Schleifen ab.
