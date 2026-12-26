# Balance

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
- **Akt 2 bleibt für die Spielerinnen schwer:** Rund die Hälfte derer, die Akt 1 schaffen, kommt nicht durch. Ihr Sieg liegt nur knapp beim Ziel von 5 %.
- **Stufe 1 und Stufe 3 sind für den Suchbot nicht messbar schwerer** als die Stufe davor. Bei den kleinen Schadenszahlen der Bosse verschwindet der Zuschlag von 10 % oft beim Runden. Ein Versuch mit 25 % auf Stufe 1 und 20 % auf Stufe 3 war zu hart.
- **Das Werk beendet 82.6 % der verlorenen Läufe des Suchbots, mit allen Freischaltungen 74.0 %.** Angestrebt waren höchstens 45 % je Boss.
- **Mit allen Freischaltungen** reicht der Fehlerbereich des Suchbots knapp über 35 %, und Decke gewinnt 2.02-mal so oft wie Wirbel. In der Schlussabnahme mit neuen Seeds (Reihe `ABNAHME`, 1000 Läufe, nach der Änderung an Deckenburg) war es 2.46-mal so oft: 45.2 gegen 18.4 %. Ob das an Deckenburg liegt oder am Zufall, ist nicht untersucht.
- **Älter, nicht mit diesem Stand geprüft:** Die Suche nach zu starken Kartenpaaren (`--paare`) fand vor diesen Änderungen keines, das gegen das Werk gewinnt. Das Werk ist seither am Anfang sanfter. Die Paketschwellen beruhen auf rund 250 bis 280 Punkten je Lauf des Suchbots; jetzt sind es rund 325, die Pakete kommen also etwas früher.
- `tests/daten/schleifen.test.ts` sichert die bekannten Schleifen ab.
