# Ronja: Blechbeisser – Inhalte für Etappe 2
Stand 2026-12-26. Ergänzt `docs/spec.md` (vor allem §11) und `docs/inhalt.md`. Bei Widerspruch gilt `docs/spec.md`. Alle Zahlen sind Startwerte, Task 17 darf sie ändern, die Regeln nicht.

**Lesart der Tabellen.** 1/0 heisst Kosten 1, ausgebaut 0. Zahl in Klammern gilt ausgebaut. K = klein, M = mittel, S = selten, Start = Startdeck. «Ausgebaut dazu» und «Ausgebaut stattdessen» gelten nur für die ausgebaute Karte. Die Spalte Wirkung ist der Kartentext, wie ihn `kartentext.ts` aus den Bausteinen erzeugen soll; das Bindewort darf abweichen, die Länge nicht: höchstens drei Zeilen zu 34 Zeichen.

## 1. Gemeinsame Regeln der sechs Mechaniken
**Ablauf zu Beginn des eigenen Zugs** (neue Schritte fett):
1. Schutz verfällt bis auf das, was bleibt (Kuscheldecke, **Standfest**), Zustände sinken
2. Puste
3. Karten ziehen, danach holt die Kehrmaschine ihre Handkarten
4. **Vergrabene Karten zählen herunter und tauchen auf**
5. Haken: Zustände und Talente, Relikte, **Ort**
6. **Echos hallen**, das älteste zuerst
7. Was ganz verschwindet, verschwindet

**Gilt für alle sechs:**
- **Fällt ein Ziel aus**, geht alles, was noch dorthin gehört (liegender Ball, wartendes Echo), auf die erste stehende Maschine von links über.
- **Volle Hand:** Zurückgeholte Karten landen ab 10 Handkarten in der Ablage, ihre Wirkung unterwegs geschieht trotzdem. Einzige Ausnahme: Was von selbst auftaucht, wartet einen Zug länger im Boden.
- **Stapel leer:** Gemischt wird nur die Ablage. Liegende Bälle und vergrabene Karten bleiben, wo sie sind, und kommen dabei nicht zurück.
- **Kampfende:** Bälle, Echos, Vergrabenes, Nass und Frost sind weg. Das Deck bleibt unberührt, denn im Kampf liegen Kopien davon.
- **«Die nächste Karte wirkt zweimal»:** Die Wirkung geschieht zweimal. Der Ball liegt trotzdem nur einmal, das Echo wartet nur einmal, die Karte vergräbt sich einmal. Wucht wird wie Schwung nur beim ersten Mal bestimmt und bezahlt; ein zweiter Kurzschluss findet nur noch, was an Nass übrig ist.
- **Speichern mitten im Kampf:** Alles Neue steht als reines JSON in `kampf` (§8). Eine offene Wahl hält die Reihenfolge an, der Rest wartet wie bisher als Auftrag in `kampf.rest`.
- **Faktor:** Echo wirkt ×0.5, ein Fundstück ×1.5. Malgenommen werden Schaden, Schutz, Kraft und die Höhe von Zuständen mit eigener Erklärung, nach allen «je»-Zuschlägen und **vor** Biss, Flink, Matt, Markiert und Zerzaust; gerundet wird auf. Nie malgenommen werden Zahl der Treffer, Karten, Puste und Talente.
- **Bauregeln gegen Schleifen** (wie in `tests/daten/schleifen.test.ts`): Was Karten zieht und wiederkommt, kostet auch ausgebaut mindestens 1. Was sofort Puste gibt, ist Verbraucht. Echos ziehen nie Karten und geben nie Puste. Kein Haken gibt Puste für Rückwege. Haken auf Rückweg oder Auftauchen, die Karten oder Puste geben, wirken höchstens einmal je Zug (`jeZugEinmal`), Haken mit Puste auf Rempler ebenso; bei Echo höchstens jedes 6. Mal.

## 2. Gaius
84 Kraft. **Standfest:** Bis zu 10 Schutz verfallen zu Beginn des Zugs nicht. **Rempeln:** Die Hälfte deines Schutzes geht weg und wird zu **Wucht**; der Rempler macht Schaden je Wucht. Die Spannung: stehen bleiben oder zuschlagen?

**Regeln**
- Wucht = aufgerundete Hälfte des Schutzes in diesem Augenblick. 10 Schutz ergeben 5 Wucht und 5 übrigen Schutz, 1 Schutz ergibt 1 Wucht, 0 Schutz ergibt 0. Zuschläge auf Wucht kosten keinen Schutz.
- Reihenfolge: Karte bezahlen → Wucht bestimmen und Schutz abziehen → Wirkung → Haken «Rempler» → Ablage. Ein Rempler gegen mehrere Maschinen bezahlt einmal, alle bekommen vollen Schaden.
- Rempler sind Angriffe: Biss, Matt, Markiert und Struppig der Maschine zählen. Struppig trifft also schon den halbierten Schutz.
- Standfest gilt am Beginn jedes eigenen Zugs ab dem zweiten. Mit Kuscheldecke bleibt aller Schutz. Standfest und Daunenjacke zählen zusammen.
- Jeder Schutz zählt, egal woher.

**Startdeck (10):** 4× Pranke, 4× Hinsetzen, 1× Schulterstoss, 1× Breit machen. **Startrelikt:** Breites Halsband.
**Spruch:** «Steht im Weg. Das ist kein Versehen.» **Mechanik in einem Satz:** «Bis zu 10 Schutz bleiben immer. Rempler machen die Hälfte davon zu Schaden.»
**Zeichen:** ein Steinsockel dort, wo Ronja die Schwungleiste hat. Er füllt sich bis zur Linie bei 10 (Standfest), darüber wächst ein loser Stapel. Daneben steht die Wucht, die ein Rempler jetzt hätte.

Drei Spielweisen: **Rammbock** (Schutz aufbauen und in Rempler stecken), **Fels** (viel Schutz halten und dafür belohnt werden), **Kratzbürste** (Struppig, und die Maschinen schlagen lassen).

| id | Karte | | Art | Kosten | Wirkung |
|---|---|---|---|---|---|
| pranke | Pranke | Start | Angriff | 1 | 5 (7) Schaden, dazu 1 je 5 Schutz. |
| hinsetzen | Hinsetzen | Start | Trick | 1 | 5 (7) Schutz, dazu 1 je 5 Schutz. |
| schulterstoss | Schulterstoss | Start | Angriff | 1 | Rempeln: 4 (7) Schaden, dazu 1 je Wucht. |
| breitMachen | Breit machen | Start | Trick | 1 | 6 (8) Schutz, dazu 2 je Maschine. |
| kopfVoran | Kopf voran | K | Angriff | 2 | Rempeln: 8 (11) Schaden, dazu 2 je Wucht. |
| durchmarsch | Durchmarsch | K | Angriff | 1 | Rempeln: 2 (4) Schaden an alle, dazu 1 je Wucht. |
| schubs | Schubs | K | Angriff | 0 | Rempeln: 2 (5) Schaden, dazu 1 je Wucht. |
| imWegStehen | Im Weg stehen | K | Trick | 1 | 7 (9) Schutz, 1 Markiert. |
| anlehnen | Anlehnen | K | Angriff | 1 | 8 (11) Schaden. Ab 10 Schutz: 1 Matt. |
| nachlegen | Nachlegen | K | Trick | 1 | 7 (9) Schutz. Ab 15 Schutz: Ziehe 1 Karte. |
| sitzstreik | Sitzstreik | K | Trick | 2 | 11 (15) Schutz, 1 Matt an alle. |
| winterspeck | Winterspeck | K | Trick | 1 | 5 (7) Schutz, 3 (4) Erholung. Verbraucht. |
| querLiegen | Quer liegen | K | Trick | 1 | 5 (7) Schutz, 1 Struppig. |
| grollen | Grollen | K | Trick | 0 | 2 (3) Struppig. Verbraucht. |
| borstenhieb | Borstenhieb | K | Angriff | 1 | 5 (7) Schaden, dazu 2 je Struppig. |
| abrissbirne | Abrissbirne | M | Angriff | 2 | Rempeln: 3 (4) Schaden je Wucht. |
| tuerEindruecken | Tür eindrücken | M | Angriff | 1 | Rempeln: 5 (8) Schaden. Ziehe 1 Karte je 5 Wucht. |
| uebergewicht | Übergewicht | M | Talent | 1 | Jeder Rempler hat 3 (4) Wucht mehr. |
| schwerpunkt | Schwerpunkt | M | Talent | 1 | Standfest hält 6 (9) Schutz mehr. |
| massiv | Massiv | M | Trick | 1 | Ab 20 Schutz: 2 Puste, ziehe 1 (2) Karte. Sonst: 8 (10) Schutz. Verbraucht. |
| winterschlaf | Winterschlaf | M | Trick | 2 | 13 (17) Schutz. Im nächsten Zug 2 Karten mehr. Verbraucht. |
| igelfell | Igelfell | M | Talent | 2/1 | Zugende ab 15 Schutz: 1 Struppig. |
| nachtragend | Nachtragend | M | Talent | 1 | Bei jedem Treffer gegen dich: 1 (2) Schutz. |
| stachelwalze | Stachelwalze | M | Angriff | 2 | 3 (4) Schaden je Struppig an alle. |
| festbeissen | Festbeissen | M | Angriff | 2 | 9 (12) Schaden, 2 Struppig. |
| erdrutsch | Erdrutsch | S | Angriff | 3 | Rempeln: 14 (19) Schaden an alle, dazu 2 je Wucht. |
| unbeirrbar | Unbeirrbar | S | Trick | 0 | Bis Zugende kosten Rempler keinen Schutz. Ausgebaut dazu 5 Schutz. |
| denkmal | Denkmal | S | Talent | 2 | Zugende: 1 Schaden je 4 (3) Schutz an alle. |
| machtwort | Machtwort | S | Trick | 1 | 1 Matt an alle je 8 (6) Schutz. Verbraucht. |
| mieseLaune | Miese Laune | S | Talent | 1/0 | Beim ersten Treffer je Zug: 1 Biss. |

| Spielweise | Karten |
|---|---|
| Rammbock | Kopf voran · Durchmarsch · Schubs · Im Weg stehen · Abrissbirne · Tür eindrücken · Übergewicht · Schwerpunkt · Erdrutsch · Unbeirrbar |
| Fels | Anlehnen · Nachlegen · Sitzstreik · Winterspeck · Schwerpunkt · Massiv · Winterschlaf · Igelfell · Denkmal · Machtwort |
| Kratzbürste | Quer liegen · Grollen · Borstenhieb · Igelfell · Nachtragend · Stachelwalze · Festbeissen · Miese Laune |

- «Denkmal» und «Machtwort» ändern ausgebaut den Teiler: Denkmal über einen zweiten Zustand `denkmalPlus` (Muster `zugluftPlus`), Machtwort über `plus.tu`. Beide Zustände zählen mit `jeStapel` (§8): Ein zweites Denkmal wirkt nochmals, gerundet wird je Denkmal.
- «Ab 15 Schutz» bei Nachlegen zählt den eben erhaltenen Schutz mit.
- «Bei jedem Treffer gegen dich» gilt auch, wenn der Schutz alles abfängt.

| id | Relikt | Stufe | Wirkung |
|---|---|---|---|
| breitesHalsband | Breites Halsband | Start | Jeder 2. Rempler: 3 Schutz. |
| tuerstopper | Türstopper | klein | Jeder Rempler hat 2 Wucht mehr. |
| sandsack | Sandsack | mittel | Standfest hält 5 Schutz mehr. |
| igelkissen | Igelkissen | mittel | Beim ersten Treffer je Zug: 3 Schaden an alle. |
| grundstein | Grundstein | selten | Zugende ab 20 Schutz: Im nächsten Zug 1 Puste mehr. |
| stossstange | Stossstange | selten | Erster Rempler je Zug: Ziehe 2 Karten. |

## 3. Hera
72 Kraft. **Bälle** bleiben nach dem Spielen beim Ziel liegen. **«Bring!»** holt sie zurück auf die Hand, und jeder **Rückweg** trifft nochmals. Die Spannung: Bälle liegen lassen oder die Hand füllen?

**Regeln**
- Jeder Ball hat genau ein Ziel. Nach seiner Wirkung liegt er dort, statt in die Ablage zu gehen. Beim Zugende bleibt er liegen.
- Zurückgeholt wird in der Reihenfolge, in der die Bälle liegen, der älteste zuerst. Je Ball: Rückweg wirkt auf die Maschine, bei der er liegt → Haken «Rückweg» → Karte auf die Hand. Endet der Kampf dabei, ist Schluss.
- Der Rückweg ist ein Angriff (Biss, Matt, Markiert, Struppig), aber keine gespielte Karte. Den Zuschlag des Tennisballs kann er verbrauchen.
- Ein zurückgeholter Ball kostet wieder seine normalen Kosten.
- Der eben gespielte Ball zählt erst nach seiner Wirkung als liegend. «Volltreffer» holt also nur, was vorher lag.
- Handkarten zählen ohne die Karte, die gerade gespielt wird.

**Startdeck (10):** 3× Alter Ball, 4× Wegducken, 1× Hinterherhechten, 2× Bring! **Startrelikt:** Ballnetz.
**Spruch:** «Siebzehn Bälle, keiner davon geliehen.» **Mechanik in einem Satz:** «Bälle bleiben beim Ziel liegen. Bring! holt sie zurück, und jeder trifft dabei nochmals.»
**Zeichen:** Die Bälle liegen klein vor der Maschine, zu der sie gehören. Bei Hera steht ein Ballkorb mit ihrer Zahl; antippen zeigt die Liste mit allen Rückwegen.

Drei Spielweisen: **Dauerwurf** (werfen, holen, werfen), **Ballmeer** (viele Bälle liegen lassen), **Volle Schnauze** (viele Handkarten).

| id | Karte | | Art | Kosten | Wirkung |
|---|---|---|---|---|---|
| gelberBall | Alter Ball | Start | Angriff | 1 | 6 (8) Schaden. Rückweg: 4 (5) Schaden. Ball. |
| wegducken | Wegducken | Start | Trick | 1 | Ab 4 Handkarten: 8 (11) Schutz. Sonst: 6 (8) Schutz. |
| hinterherhechten | Hinterherhechten | Start | Angriff | 1 | 6 (8) Schaden, dazu 2 je liegender Ball. |
| bring | Bring! | Start | Trick | 1/0 | Hole alle Bälle zurück. |
| flummi | Flummi | K | Angriff | 0 | 2 (4) Schaden. Rückweg: 2 (3) Schaden. Ball. |
| medizinball | Medizinball | K | Angriff | 2 | 12 (15) Schaden. Rückweg: 8 (10) Schaden. Ball. |
| igelball | Igelball | K | Angriff | 1 | 5 (7) Schaden. Rückweg: 4 (6) Schutz. Ball. |
| dribbeln | Dribbeln | K | Trick | 1 | 6 (8) Schutz. Hole 1 Ball zurück. |
| klettball | Klettball | K | Angriff | 1 | 4 (6) Schaden, 1 Matt. Rückweg: 1 Matt. Ball. |
| slalom | Slalom | K | Trick | 1 | 6 (9) Schutz. Ab 2 Bällen: Ziehe 1 Karte. |
| stolperfalle | Stolperfalle | K | Angriff | 1 | 4 (6) Schaden an alle, dazu 1 je liegender Ball. |
| einsammeln | Einsammeln | K | Trick | 1 | Ziehe 1 (2) Karte. Hole 1 Ball zurück. |
| maulVoll | Maul voll | K | Angriff | 1 | 2 (3) Schaden je Handkarte. |
| spurt | Spurt | K | Angriff | 1 | 7 (10) Schaden. Ab 6 Handkarten: 5 Schutz. |
| hopser | Hopser | K | Trick | 0 | 2 (4) Schutz. Ab 6 Handkarten: 1 Matt an alle. |
| leuchtball | Leuchtball | M | Angriff | 1 | 3 (5) Schaden, 1 Markiert. Rückweg: 6 (8) Schaden. Ball. |
| gummiball | Gummiball | M | Angriff | 1 | 2× 3 (4) Schaden. Rückweg: 2× 3 (4) Schaden. Ball. |
| strandball | Strandball | M | Angriff | 2 | 9 (12) Schaden. Rückweg: 6 (8) Schaden an alle. Ball. |
| volltreffer | Volltreffer | M | Angriff | 2 | 9 (13) Schaden. Hole alle Bälle zurück. |
| warmgespielt | Warmgespielt | M | Talent | 1 | Rückwege machen 2 (3) Schaden mehr. |
| ballbesitz | Ballbesitz | M | Talent | 1 | Zugende: 1 (2) Schutz je liegender Ball. |
| baellebad | Bällebad | M | Trick | 1 | 1 Matt an alle. Ab 3 Bällen: 1 (2) Markiert an alle. |
| kreuzfeuer | Kreuzfeuer | M | Trick | 2/1 | Alle Rückwege wirken. Die Bälle bleiben liegen. |
| frechdachs | Frechdachs | M | Trick | 0 | Wirf 1 Karte ab. Hole 1 (2) Ball zurück. |
| hamsterbacken | Hamsterbacken | M | Talent | 1 | Zugende: 1 (2) Schaden je Handkarte an alle. |
| goldenerBall | Goldener Ball | S | Angriff | 1 | 7 (10) Schaden. Rückweg: 7 (10) Schaden, 1 Biss. Ball. |
| spielstunde | Spielstunde | S | Trick | 1/0 | Hole alle Bälle zurück. Bälle kosten diesen Zug 1 weniger. Verbraucht. |
| siebzehnBaelle | Siebzehn Bälle | S | Talent | 2 | Zugende: 3 (4) Schaden je liegender Ball an alle. |
| ueberallBaelle | Überall Bälle | S | Trick | 0 | 1 (2) Puste je 2 liegende Bälle. Verbraucht. |
| grosseKlappe | Grosse Klappe | S | Angriff | 2 | 5 (6) Schaden je Handkarte an alle. |

| Spielweise | Karten |
|---|---|
| Dauerwurf | Flummi · Medizinball · Igelball · Dribbeln · Leuchtball · Gummiball · Strandball · Volltreffer · Warmgespielt · Frechdachs · Goldener Ball · Spielstunde |
| Ballmeer | Klettball · Slalom · Stolperfalle · Ballbesitz · Bällebad · Kreuzfeuer · Siebzehn Bälle · Überall Bälle |
| Volle Schnauze | Flummi · Einsammeln · Maul voll · Spurt · Hopser · Volltreffer · Frechdachs · Hamsterbacken · Spielstunde · Grosse Klappe |

- «Ballbesitz», «Hamsterbacken» und «Siebzehn Bälle» tragen ausgebaut einen zweiten Zustand (`…Plus`). Ihre Zahlen haben `jeStapel` (§8): Die Höhe sagt, wie oft das Talent gespielt wurde, und jedes weitere wirkt nochmals.
- «Hole 1 Ball zurück» holt den ältesten. Liegt keiner, geschieht nichts.
- «Kreuzfeuer» braucht kein Ziel und löst je Ball den Haken «Rückweg» aus.

| id | Relikt | Stufe | Wirkung |
|---|---|---|---|
| ballnetz | Ballnetz | Start | Jeder 3. Rückweg: 3 Schutz. |
| wurfarm | Wurfarm | klein | Rückwege machen 2 Schaden mehr. |
| ballkiste | Ballkiste | mittel | Zugende ab 3 Bällen: 6 Schutz. |
| backentasche | Backentasche | mittel | Zugende ab 4 Handkarten: 4 Schutz. |
| flutlicht | Flutlicht | selten | Erster Rückweg je Zug: Ziehe 2 Karten. |
| ersatzball | Ersatzball | selten | Jeder 6. Rückweg: 1 Biss. |

## 4. Yuki
70 Kraft. **Nass** stapelt sich auf Maschinen und tut allein nichts. Ein **Kurzschluss** verbraucht das Nass am Ziel; der Schaden je Stapel springt auf alle nassen Maschinen über. Die Spannung: verteilen oder bündeln?

**Regeln**
- Nass sinkt nie von selbst.
- Kurzschluss: N = Nass am Ziel. Das Ziel verliert sein Nass, dann nehmen das Ziel und jede andere nasse Maschine je einmal N × Schaden, von links nach rechts. Die anderen behalten ihr Nass. Wer getroffen wird, steht vor dem ersten Treffer fest.
- Je Maschine ist das ein einziger Treffer: Biss zählt einmal, nicht je Stapel. Aus Karten ist es ein Angriff, aus Haken nicht.
- Ist das Ziel trocken, geschieht nichts, auch bei anderen nicht. Der Haken «Kurzschluss» löst dann nicht aus, sonst einmal je Kurzschluss.
- **Kurzschluss an allen:** Jede Maschine, die vor der Karte nass ist, ist der Reihe nach von links einmal Ziel. Alle nassen nehmen jeden dieser Treffer. Ausgefallene geben ihr Nass nicht mehr her. Der Haken löst nur einmal aus.
- Fällt eine nasse Maschine aus, ist ihr Nass weg. Gerufene Maschinen kommen trocken.
- Die Schrottkarte «Kurzschluss» heisst neu **«Wackelkontakt»**, ihre Kennung `kurzschluss` bleibt.

**Startdeck (10):** 4× Nasse Pfote, 4× Abschütteln, 1× Funkenschlag, 1× Pfütze. **Startrelikt:** Giesskanne.
**Spruch:** «Wartet im Bach auf Gewitter. Es kommt immer eines.» **Mechanik in einem Satz:** «Mach Maschinen nass. Ein Kurzschluss trifft alle, die nass sind.»
**Zeichen:** Tropfen mit Zahl an jeder nassen Maschine. Bei Yuki eine Wetterwolke mit der Zahl nasser Maschinen. Ist eine Kurzschlusskarte gewählt, verbinden Funken alle, die es treffen wird.

Drei Spielweisen: **Regenwetter** (alle nass halten), **Volle Ladung** (viel Nass an einem Ziel), **Seifenlauge** (Nass als Schutz).

| id | Karte | | Art | Kosten | Wirkung |
|---|---|---|---|---|---|
| nassePfote | Nasse Pfote | Start | Angriff | 1 | 4 (6) Schaden, 2 Nass. |
| abschuetteln | Abschütteln | Start | Trick | 1 | 5 (7) Schutz, 1 Nass an alle. |
| funkenschlag | Funkenschlag | Start | Angriff | 1 | Kurzschluss: 3 (4) Schaden je Nass. |
| pfuetze | Pfütze | Start | Trick | 0 | 3 (4) Nass. |
| gartenschlauch | Gartenschlauch | K | Trick | 1 | 3 (4) Nass an alle. |
| reinspringen | Reinspringen | K | Angriff | 1 | 5 (7) Schaden und 1 Nass an alle. |
| nasseNase | Nasse Nase | K | Trick | 1 | 3 (6) Schutz. Ziehe 1 Karte je nasse Maschine. |
| spritzer | Spritzer | K | Angriff | 0 | 3 (5) Schaden, 1 Nass. |
| kabelsalat | Kabelsalat | K | Angriff | 1 | 6 (7) Schaden. Kurzschluss: 1 (2) Schaden je Nass. |
| nasserLappen | Nasser Lappen | K | Angriff | 1 | 8 (10) Schaden. Ist das Ziel Nass: 1 Markiert. |
| wasserfall | Wasserfall | K | Angriff | 2 | 11 (14) Schaden, 4 (5) Nass. |
| einseifen | Einseifen | K | Trick | 1 | 6 (9) Schutz, 2 Nass. |
| rutschpartie | Rutschpartie | K | Trick | 1 | 5 (8) Schutz. Ist das Ziel Nass: 1 Matt. |
| trockenschuetteln | Trockenschütteln | K | Trick | 1 | 4 (6) Schutz je nasse Maschine. |
| vollbad | Vollbad | K | Trick | 2 | 3 (4) Erholung, 2 (3) Nass an alle. Verbraucht. |
| undicht | Undicht | M | Talent | 1 | Jeder 3. Trick: 2 (3) Nass an alle. |
| ueberschwemmung | Überschwemmung | M | Trick | 1 | 1 (2) Nass an alle, dazu 1 je 2 Nass am Ziel. |
| wetterleuchten | Wetterleuchten | M | Angriff | 1 | Je nasse Maschine 2× 3 (4) Schaden an zufällige Gegner. |
| volleLadung | Volle Ladung | M | Angriff | 2 | Kurzschluss: 5 (6) Schaden je Nass. |
| ueberspannung | Überspannung | M | Angriff | 1 | Kurzschluss: 2 (3) Schaden je Nass. Die Hälfte des Nass bleibt. |
| nassforsch | Nassforsch | M | Angriff | 1 | 4 (6) Schaden, dazu 1 je Nass am Ziel. |
| schaumbad | Schaumbad | M | Talent | 1 | Nach jedem Kurzschluss: 4 (6) Schutz. |
| aufwischen | Aufwischen | M | Trick | 1 | 3 (5) Schutz, dazu 1 je Nass am Ziel. |
| seifenblase | Seifenblase | M | Trick | 1 | 1 Dickes Blech, 3 (5) Nass. |
| glatt | Glatt | M | Talent | 1 | Nasse Maschinen machen je Treffer 1 (2) Schaden weniger. |
| gewitterfront | Gewitterfront | S | Angriff | 2/1 | Kurzschluss an allen: 2 Schaden je Nass. |
| regentanz | Regentanz | S | Trick | 1 | 4 (5) Nass an alle. Ab 3 nassen Maschinen: 2 Puste. Verbraucht. |
| hochspannung | Hochspannung | S | Talent | 1/0 | Kurzschlüsse machen 1 Schaden je Nass mehr. |
| donnerwetter | Donnerwetter | S | Angriff | 2 | Ab 8 Nass am Ziel: 40 (52) Schaden. Sonst: 6 (8) Nass. |
| ueberschaeumen | Überschäumen | S | Talent | 2 | Zugende: 3 (4) Schutz je nasse Maschine. |

| Spielweise | Karten |
|---|---|
| Regenwetter | Gartenschlauch · Reinspringen · Nasse Nase · Trockenschütteln · Undicht · Überschwemmung · Wetterleuchten · Überspannung · Gewitterfront · Regentanz |
| Volle Ladung | Spritzer · Kabelsalat · Nasser Lappen · Wasserfall · Volle Ladung · Überspannung · Nassforsch · Hochspannung · Donnerwetter |
| Seifenlauge | Einseifen · Rutschpartie · Trockenschütteln · Vollbad · Schaumbad · Aufwischen · Seifenblase · Glatt · Überschäumen |

- «Donnerwetter» verbraucht das Nass nicht.
- «Überschäumen» gibt seinen Zustand mit Höhe 3 (4). Er macht 1 Schutz je nasse Maschine und zählt mit `jeStapel` (§8), ein zweites Überschäumen wirkt also nochmals.
- «Überspannung» lässt die abgerundete Hälfte stehen. Es zählt der grössere Rest aus Karte und Relikt, nie die Summe.
- «Glatt» wirkt im Rechenweg wie negativer Biss der Maschine und wird in der Absicht angezeigt.

| id | Relikt | Stufe | Wirkung |
|---|---|---|---|
| giesskanne | Giesskanne | Start | Kampfbeginn: 2 Nass an alle. |
| badeente | Badeente | klein | Jeder 5. Trick: 2 Nass an alle. |
| gummistiefel | Gummistiefel | mittel | Nasse Maschinen machen je Treffer 1 Schaden weniger. |
| kupferdraht | Kupferdraht | mittel | Nach jedem Kurzschluss: 1 Nass an alle. |
| blitzableiter | Blitzableiter | selten | Jeder 3. Kurzschluss: 1 Puste. |
| regentonne | Regentonne | selten | Nach einem Kurzschluss bleiben 3 Nass am Ziel. |

## 5. Ivy
64 Kraft. **Frost:** Je Stapel macht die Maschine 1 Schaden weniger je Treffer. Bei 6 Stapeln **friert sie ein** und setzt aus, danach steigt ihre **Schwelle** um 3. Die Spannung: jetzt einfrieren oder vor dem grossen Schlag?

**Regeln**
- Frost sinkt nie von selbst. Er senkt nur Angriffsschaden, nie unter 0, und rechnet vor Matt und Markiert.
- Erreicht der Frost die Schwelle, geschieht sofort: Frost auf 0 (Überschuss verfällt) → Zustand **Eingefroren** → Schwelle +3 → Haken «Eingefroren». Die Schwellen sind also 6, 9, 12 und so weiter, je Maschine und nur für diesen Kampf. Das gilt auch für Bosse.
- Eine eingefrorene Maschine lässt ihre angezeigte Handlung ganz aus. Danach taut sie auf, und ihr Muster geht mit der **nächsten** Handlung weiter: Wer den grossen Schlag einfriert, ist ihn los. Schutz und Zustände laufen normal ab.
- Während sie eingefroren ist, sammelt sie weiter Frost, friert aber nicht nochmals ein. Geprüft wird erst wieder, wenn nach dem Auftauen neuer Frost dazukommt.
- Friert sie während ihrer eigenen Handlung ein, führt sie diese zu Ende und lässt die nächste aus.
- Wechselt sie eingefroren die Phase, bleibt sie eingefroren und lässt die erste Handlung des neuen Musters aus. Dasselbe gilt für den Abbruch (Mikrowelle, Pumpe).
- Mehrere Maschinen: Jede hat eigenen Frost und eigene Schwelle. Bei Frost an alle wird von links nach rechts geprüft.
- Die Schwelle ist nie tiefer als 3. Wird sie gesenkt und ist damit erreicht, friert die Maschine sofort ein.

**Startdeck (10):** 4× Kalte Schnauze, 4× Kühl bleiben, 1× Eishauch, 1× Eispickel. **Startrelikt:** Kühlakku.
**Spruch:** «Findet den Kühlschrank zu warm.» **Mechanik in einem Satz:** «Frost macht Maschinen schwächer. Bei 6 frieren sie ein und setzen aus.»
**Zeichen:** ein Thermometer unter dem Kraftbalken jeder Maschine, gefüllt bis zur Schwelle («4/6»). Eingefrorene stehen in einem Eisblock, die Absicht ist durchgestrichen.

Drei Spielweisen: **Schockfrost** (schnell und oft einfrieren), **Dauerfrost** (viel Frost halten, ohne dass er bricht), **Eisbrecher** (auf Eingefrorene einschlagen).

| id | Karte | | Art | Kosten | Wirkung |
|---|---|---|---|---|---|
| kalteSchnauze | Kalte Schnauze | Start | Angriff | 1 | 5 (7) Schaden, 1 Frost. |
| kuehlBleiben | Kühl bleiben | Start | Trick | 1 | 5 (7) Schutz, 1 Frost an einen zufälligen Gegner. |
| eishauch | Eishauch | Start | Trick | 1 | 3 (4) Frost. |
| eispickel | Eispickel | Start | Angriff | 1 | Ist das Ziel Eingefroren: 16 (21) Schaden. Sonst: 7 (9) Schaden. |
| schneeball | Schneeball | K | Angriff | 0 | 2× 2 (3) Schaden, 1 Frost. |
| anhauchen | Anhauchen | K | Trick | 0 | 2 (3) Frost. Verbraucht. |
| eisblock | Eisblock | K | Trick | 2 | 10 (15) Schutz, 2 Frost. |
| kaltstellen | Kaltstellen | K | Trick | 1 | 6 (9) Schutz. Schwelle am Ziel sinkt um 1. |
| kaelteschock | Kälteschock | K | Angriff | 2 | 12 (16) Schaden. Hat das Ziel Frost: 2 Frost. |
| schneegestoeber | Schneegestöber | K | Angriff | 2 | 3× 4 (5) Schaden an zufällige Gegner. 1 Frost an alle. |
| glatteis | Glatteis | K | Trick | 1 | 2 Frost, 1 (2) Matt. |
| eiszapfen | Eiszapfen | K | Angriff | 1 | 3 (4) Schaden je Frost am Ziel. |
| abklopfen | Abklopfen | K | Angriff | 1 | Ist das Ziel Eingefroren: 9 (12) Schaden und 5 (7) Schutz. Sonst: 9 (12) Schaden. |
| schlittern | Schlittern | K | Angriff | 1 | Ist das Ziel Eingefroren: 7 (9) Schaden. Ziehe 2 Karten. Sonst: 7 (9) Schaden. |
| unterwolle | Unterwolle | K | Trick | 1 | 7 (10) Schutz. Ist eine Maschine Eingefroren: Ziehe 1 Karte. |
| blitzeis | Blitzeis | M | Angriff | 1 | 5 (7) Schaden, 3 (4) Frost. Verbraucht. |
| frostluft | Frostluft | M | Trick | 1 | 2 (3) Frost an alle. Alle Schwellen sinken um 1. |
| frostschutz | Frostschutz | M | Talent | 1 | Friert eine Maschine ein: 6 (9) Schutz. |
| raureif | Raureif | M | Talent | 2/1 | Bei jedem Treffer gegen dich: 1 Frost an den Angreifer. |
| frostbeule | Frostbeule | M | Trick | 1 | Schwelle am Ziel steigt um 3. 3 (5) Frost. |
| frostbrand | Frostbrand | M | Angriff | 2 | 3 (4) Schaden je Frost am Ziel an alle. |
| winterruhe | Winterruhe | M | Trick | 2 | 4 (6) Erholung, 2 Frost an alle. Verbraucht. |
| splittern | Splittern | M | Angriff | 1 | 7 (10) Schaden je eingefrorene Maschine an alle. |
| eisbahn | Eisbahn | M | Trick | 1 | Ist das Ziel Eingefroren: Ziehe 3 (4) Karten. Sonst: Ziehe 2 Karten. |
| tauwetter | Tauwetter | M | Trick | 1/0 | 2 Puste je eingefrorene Maschine. Verbraucht. |
| eiszeit | Eiszeit | S | Trick | 3/2 | 6 Frost an alle. Verbraucht. |
| ewigesEis | Ewiges Eis | S | Talent | 2 | Beim Einfrieren bleiben 3 (4) Frost. |
| nordwind | Nordwind | S | Angriff | 2 | 8 (11) Schaden und 2 Frost an alle. Alle Schwellen steigen um 2. |
| bruchkante | Bruchkante | S | Talent | 1 | Eingefrorene nehmen je Treffer 5 (7) Schaden mehr. |
| schneepflug | Schneepflug | S | Angriff | 2 | 1 Puste je eingefrorene Maschine. 13 (18) Schaden an alle. Verbraucht. |

| Spielweise | Karten |
|---|---|
| Schockfrost | Schneeball · Anhauchen · Eisblock · Kaltstellen · Kälteschock · Schneegestöber · Blitzeis · Frostluft · Frostschutz · Raureif · Eiszeit · Ewiges Eis |
| Dauerfrost | Schneegestöber · Glatteis · Eiszapfen · Raureif · Frostbeule · Frostbrand · Winterruhe · Ewiges Eis · Nordwind |
| Eisbrecher | Abklopfen · Schlittern · Unterwolle · Splittern · Eisbahn · Tauwetter · Bruchkante · Schneepflug |

- Was eine Karte für Eingefrorene gibt (Schutz, Karten, Puste), zählt den Zustand vor ihrem Treffer, auch wenn der Treffer die Maschine erledigt.
- «Ewiges Eis»: Der übrige Frost zählt schon für die nächste, höhere Schwelle.
- «Raureif»: Angreifer ist die Maschine, die gerade zuschlägt. Mehrere Treffer geben mehrmals Frost; die laufende Handlung führt sie zu Ende, ihr Schaden sinkt dabei schon. Die Absicht nennt dann jeden Treffer einzeln: «5, 4, 3 und 2 Schaden».
- «Bruchkante» gilt nur für Angriffe und rechnet wie Biss.

| id | Relikt | Stufe | Wirkung |
|---|---|---|---|
| kuehlakku | Kühlakku | Start | Friert eine Maschine ein: Ziehe 1 Karte, dazu 2 Schutz. |
| schneekugel | Schneekugel | klein | Jeder 4. Angriff: 1 Frost an alle. |
| thermometer | Thermometer | mittel | Alle Schwellen sind 1 tiefer. |
| streusalz | Streusalz | mittel | Eingefrorene nehmen je Treffer 2 Schaden mehr. |
| gefrierbeutel | Gefrierbeutel | selten | Beim Einfrieren bleiben 2 Frost. |
| schlittschuhe | Schlittschuhe | selten | Friert eine Maschine ein: 1 Puste. |

## 6. Ava
74 Kraft. **Echo:** Karten mit Echo wirken zu Beginn des nächsten Zugs nochmals mit halber Kraft. Die Spannung: jetzt stark oder später?

**Regeln**
- Wer eine Karte mit Echo spielt, legt nach ihrer Wirkung ein **wartendes Echo** an: Kennung, ausgebaut oder nicht, Ziel. Die Karte selbst geht ihren normalen Weg. Auch Verbrauchte hallen.
- Beim Hallen wirkt die Karte mit Faktor 0.5 (§1). Es hallen nur Schaden, Schutz, Kraft, Zustände mit eigener Erklärung und das Wegreissen von Schutz. Alles andere fällt weg: Karten, Puste (auch «Im nächsten Zug …»), Wahlen, «wirkt sofort», «Die nächste Karte hat Echo». Bedingungen gelten im Augenblick des Hallens, ebenso Biss, Matt und Markiert.
- Echos hallen nach dem Ziehen und nach allen Haken, das älteste zuerst. Schutz aus Echos gilt also für den ganzen Zug.
- Ein Echo ist keine gespielte Karte: Es zählt nicht für «jede 7. Karte», löst nur den Haken «Echo» aus und hallt selbst nicht nochmals. Für Tarnung («je Karte höchstens …») zählt jedes Hallen als eigene Karte.
- **«Wirkt sofort»:** Das Echo hallt jetzt und ist damit weg. Wartet keines, geschieht nichts. Eine Karte findet ihr eigenes Echo nicht, denn es entsteht erst nach ihr.
- **«Die nächste Karte hat Echo»** gilt für jede Karte ausser Talent, Schrott und Fluch und wird auch verbraucht, wenn sie schon Echo hat.
- Neue Maschinen, die nach dem Spielen gerufen wurden, trifft ein Echo an alle mit.
- Gewinnt ein Echo den Kampf, ist er sofort zu Ende.

**Startdeck (10):** 4× Anheulen, 4× Luft anhalten, 1× Refrain, 1× Vorsingen. **Startrelikt:** Grosse Muschel.
**Spruch:** «Übt Tonleitern. Das Tal übt mit.» **Mechanik in einem Satz:** «Karten mit Echo wirken im nächsten Zug nochmals mit halber Kraft.»
**Zeichen:** eine Notenzeile, auf der je wartendem Echo ein kleines Kartenbild sitzt, bis sechs, danach «+2». Antippen zeigt, was hallen wird, mit den halben Zahlen.

Drei Spielweisen: **Kanon** (viele Echos auf einmal warten lassen), **Nachhall** (wenige, dafür starke Echos), **Fortissimo** (Echos sofort wirken lassen).

| id | Karte | | Art | Kosten | Wirkung |
|---|---|---|---|---|---|
| anheulen | Anheulen | Start | Angriff | 1 | 4 (6) Schaden. Echo. |
| luftAnhalten | Luft anhalten | Start | Trick | 1 | 4 (6) Schutz. Echo. |
| refrain | Refrain | Start | Angriff | 1 | 6 (8) Schaden, dazu 2 je wartendes Echo. |
| vorsingen | Vorsingen | Start | Trick | 0 | Die nächste Karte hat Echo. Ausgebaut stattdessen: Die nächsten 2 Karten haben Echo. |
| zweiteStimme | Zweite Stimme | K | Angriff | 1 | 6 (9) Schaden. Ab 2 Echos: Ziehe 1 Karte. |
| summen | Summen | K | Trick | 0 | 2 (4) Schutz. Echo. |
| chorprobe | Chorprobe | K | Trick | 1 | 5 (7) Schutz, dazu 2 je wartendes Echo. |
| taktHalten | Takt halten | K | Trick | 1 | 6 (9) Schutz. Im nächsten Zug 1 Karte mehr. |
| jaulen | Jaulen | K | Angriff | 1 | 4 (6) Schaden an alle. Echo. |
| tonleiter | Tonleiter | K | Angriff | 1 | 3× 2 (3) Schaden. Echo. |
| solo | Solo | K | Angriff | 2 | 12 (16) Schaden. Echo. |
| katzenjammer | Katzenjammer | K | Trick | 1 | 1 (2) Matt an alle. Echo. |
| klaeffen | Kläffen | K | Angriff | 0 | 4 (6) Schaden. Ab 1 Echo: 1 Markiert. |
| vorgreifen | Vorgreifen | K | Trick | 0 | 3 (5) Schutz. 1 Echo wirkt sofort. |
| schallwelle | Schallwelle | K | Angriff | 1 | 3 (4) Schaden an alle, dazu 2 je wartendes Echo. |
| publikum | Publikum | M | Talent | 1 | Zugende ab 2 Echos: 4 (6) Schutz. |
| luftholen | Luftholen | M | Trick | 0 | Ab 3 Echos: 2 Puste. Sonst: Ziehe 1 (2) Karte. Verbraucht. |
| stimmgabel | Stimmgabel | M | Talent | 1 | Echos machen 1 (2) Schaden und Schutz mehr. |
| bergecho | Bergecho | M | Trick | 1 | Die nächsten 2 (3) Echos wirken mit voller Kraft. |
| ohrwurm | Ohrwurm | M | Trick | 1 | Nimm 1 Karte aus der Ablage auf die Hand, dazu 2 (5) Schutz. Die nächste Karte hat Echo. |
| wiegenlied | Wiegenlied | M | Trick | 2 | 1 Matt an alle, 4 (6) Erholung. Echo. Verbraucht. |
| dacapo | Dacapo | M | Trick | 1/0 | Alle Echos wirken sofort. |
| paukenschlag | Paukenschlag | M | Angriff | 2 | 8 (12) Schaden. Alle Echos wirken sofort. |
| hohesC | Hohes C | M | Angriff | 1 | 8 (11) Schaden. 1 Echo wirkt sofort. |
| mehrstimmig | Mehrstimmig | M | Talent | 1 | Jedes Echo: 1 (2) Schaden an alle. |
| doppelecho | Doppelecho | S | Talent | 2/1 | Neue Echos hallen 1 Zug länger. |
| grosseBuehne | Grosse Bühne | S | Talent | 1/0 | Zugbeginn ab 3 Echos: Ziehe 2 Karten. |
| arie | Arie | S | Angriff | 3 | 10 (14) Schaden und 2 Markiert an alle. Echo. |
| selbstbewusst | Selbstbewusst | S | Trick | 1/0 | 2 Biss. Echo. Verbraucht. |
| schlussakkord | Schlussakkord | S | Trick | 1/0 | Alle Echos wirken sofort zweimal. Verbraucht. |

| Spielweise | Karten |
|---|---|
| Kanon | Zweite Stimme · Summen · Chorprobe · Takt halten · Jaulen · Schallwelle · Publikum · Luftholen · Mehrstimmig · Doppelecho · Grosse Bühne |
| Nachhall | Jaulen · Tonleiter · Solo · Katzenjammer · Stimmgabel · Bergecho · Ohrwurm · Wiegenlied · Arie · Selbstbewusst |
| Fortissimo | Summen · Kläffen · Vorgreifen · Schallwelle · Dacapo · Paukenschlag · Hohes C · Mehrstimmig · Schlussakkord |

- «Hallt 1 Zug länger»: Das Echo hallt am Beginn der nächsten zwei Züge, beide Male mit halber Kraft. «Wirkt sofort» verbraucht eines davon, das andere wartet weiter.
- «Bergecho» zählt je Hallen, auch bei sofortigem. Ein Echo, das nichts bewirkt, verbraucht davon nichts; das gilt auch für die Kirchenglocke.
- Das Fenster nennt bei «je wartendes Echo» und «Ab n Echos», was beim Hallen gilt: Das Echo selbst und die älteren zählen nur mit, wenn sie danach nochmals hallen.
- «Ab 1 Echo» meint wartende Echos im Augenblick des Spielens.
- Bekommt «Ohrwurm» selbst ein Echo, hallt nur der Schutz.

| id | Relikt | Stufe | Wirkung |
|---|---|---|---|
| grosseMuschel | Grosse Muschel | Start | Erstes Echo je Zug: 3 Schutz. |
| notenheft | Notenheft | klein | Kampfbeginn: Die nächste Karte hat Echo. |
| kopfhoerer | Kopfhörer | mittel | Echos machen 1 Schaden und Schutz mehr. |
| metronom | Metronom | mittel | Jedes 6. Echo: 1 Puste. |
| kirchenglocke | Kirchenglocke | selten | Kampfbeginn: Die nächsten 4 Echos wirken mit voller Kraft. |
| schallplatte | Schallplatte | selten | Jedes 4. Echo: 1 Biss. |

## 7. Tschiggi
74 Kraft. **Vergraben:** Eine Karte verschwindet verdeckt im Boden. Nach 2 Zügen taucht sie von selbst auf, kostet 0 und ist verstärkt. **«Ausbuddeln»** holt sie früher: verstärkt, aber zum normalen Preis. Die Spannung: heute verzichten für übermorgen.

**Regeln**
- Vergraben in Zug 3 heisst auftauchen zu Beginn von Zug 5, nach dem Ziehen. Ist die Hand voll, bleibt die Karte im Boden und versucht es im nächsten Zug wieder.
- Eine aufgetauchte Karte ist ein **Fundstück**, egal ob von selbst oder ausgebuddelt: Faktor 1.5 (§1). «Kostet 0» gilt nur, wenn sie von selbst kam.
- Beides hält, bis die Karte die Hand verlässt. Ungespielt geht sie am Zugende als gewöhnliche Karte in die Ablage.
- Ausgebuddelt wird zuerst, was am längsten liegt. Bei voller Hand wird nichts mehr ausgebuddelt, der Rest bleibt liegen.
- Vergraben lässt sich jede Karte, auch Schrott, Flüche und Flüchtige. Im Boden wirken sie nicht: Flohstich sticht nicht, Ölflecke zählen beim Backofen nicht mit. Eine unspielbare Karte bleibt auch als Fundstück unspielbar.
- **«Vergräbt sich»:** Die Karte geht nach dem Spielen in den Boden statt in die Ablage. Sie kommt also alle 2 Züge gratis und verstärkt wieder.
- Der Haken «Auftauchen» löst je Karte einmal aus, sobald sie auf der Hand ist.

**Startdeck (10):** 4× Schaufelhieb, 4× Erdwall, 1× Einbuddeln, 1× Ausbuddeln. **Startrelikt:** Alte Schaufel.
**Spruch:** «Weiss genau, wo alles liegt. Ungefähr.» **Mechanik in einem Satz:** «Vergrabene Karten tauchen nach 2 Zügen auf, gratis und um die Hälfte stärker.»
**Zeichen:** eine Reihe Erdhügel, je vergrabener Karte einer, mit der Zahl der Züge bis zum Auftauchen. Antippen zeigt die eigenen Karten darunter. Fundstücke haben auf der Hand einen Erdrand und einen Pfeil an den erhöhten Zahlen.

Drei Spielweisen: **Vorrat** (Grosses vergraben und warten), **Wühler** (dauernd ein- und ausbuddeln), **Alte Bekannte** (Karten, die sich selbst vergraben).

| id | Karte | | Art | Kosten | Wirkung |
|---|---|---|---|---|---|
| schaufelhieb | Schaufelhieb | Start | Angriff | 1 | 6 (8) Schaden. Als Fundstück: 1 Markiert. |
| erdwall | Erdwall | Start | Trick | 1 | 6 (9) Schutz. Als Fundstück: Ziehe 1 Karte. |
| einbuddeln | Einbuddeln | Start | Trick | 0 | Vergrabe 1 Karte. Ausgebaut dazu: 3 Schutz. |
| ausbuddeln | Ausbuddeln | Start | Trick | 1/0 | Buddle alle Karten aus. |
| erdhaufen | Erdhaufen | K | Trick | 1 | 6 (9) Schutz. Vergrabe 1 Karte. |
| morscherAst | Morscher Ast | K | Angriff | 2 | 13 (17) Schaden. Als Fundstück: 6 Schutz. |
| maulwurfshuegel | Maulwurfshügel | K | Trick | 1 | 7 (10) Schutz. Ab 2 vergrabenen Karten: 1 Struppig. |
| knochenhieb | Knochenhieb | K | Angriff | 1 | 5 (7) Schaden, dazu 2 je vergrabene Karte. |
| lochBuddeln | Loch buddeln | K | Trick | 1 | Ziehe 2 (3) Karten. Vergrabe 1 Karte. |
| nachgraben | Nachgraben | K | Angriff | 1 | 6 (9) Schaden. Buddle 1 Karte aus. |
| dreckspritzer | Dreckspritzer | K | Angriff | 0 | 3 (4) Schaden an alle. Als Fundstück: 3 Schutz. |
| spuernase | Spürnase | K | Trick | 0 | Vergrabe 1 Karte aus der Ablage. Ausgebaut dazu: 3 Schutz. |
| dreckWerfen | Dreck werfen | K | Angriff | 1 | 5 (7) Schaden, 1 Matt. Vergräbt sich. |
| alterStiefel | Alter Stiefel | K | Angriff | 1 | 5 (7) Schaden an alle. Vergräbt sich. |
| blechnapf | Blechnapf | K | Trick | 1 | 6 (8) Schutz. Vergräbt sich. |
| aufVorrat | Auf Vorrat | M | Trick | 1/0 | Vergrabe 2 Karten. Im nächsten Zug 2 Karten mehr. Verbraucht. |
| erdbeben | Erdbeben | M | Angriff | 2 | 6 (8) Schaden an alle, dazu 2 je vergrabene Karte. |
| eiserneReserve | Eiserne Reserve | M | Trick | 2 | 14 (18) Schutz. Als Fundstück: 1 Dickes Blech. |
| tieferGraben | Tiefer graben | M | Talent | 1 | Fundstücke sind um 25 (50) % stärker. |
| stollen | Stollen | M | Talent | 1 | Taucht eine Karte auf: 2 (3) Schutz. |
| schatzkarte | Schatzkarte | M | Trick | 0 | Ziehe 1 (2) Karte. Buddle 1 Karte aus. Verbraucht. |
| umgraben | Umgraben | M | Trick | 1/0 | Buddle alle Karten aus. Vergrabe 1 Karte. |
| treuerStock | Treuer Stock | M | Angriff | 1 | 3× 3 (4) Schaden. Vergräbt sich. |
| rostigeFalle | Rostige Falle | M | Trick | 1 | 1 (2) Markiert an alle. Vergräbt sich. |
| rohdiamant | Rohdiamant | M | Angriff | 2 | 7 (10) Schaden. Als Fundstück: 1 Biss. Vergräbt sich. |
| dinoknochen | Dinoknochen | S | Angriff | 4 | 36 (46) Schaden. |
| allesVerstecken | Alles verstecken | S | Trick | 2 | 12 (16) Schutz. Vergrabe alle Handkarten. Verbraucht. |
| erdarbeiten | Erdarbeiten | S | Talent | 2/1 | Taucht je Zug die erste Karte auf: 1 Puste. |
| zeitkapsel | Zeitkapsel | S | Talent | 2/1 | Vergrabenes taucht 1 Zug früher auf. |
| familienerbstueck | Familienerbstück | S | Angriff | 1 | Als Fundstück: 15 (20) Schaden. Sonst: 10 (13) Schaden. Vergräbt sich. |

| Spielweise | Karten |
|---|---|
| Vorrat | Erdhaufen · Morscher Ast · Maulwurfshügel · Knochenhieb · Spürnase · Auf Vorrat · Erdbeben · Eiserne Reserve · Tiefer graben · Dinoknochen · Alles verstecken · Zeitkapsel |
| Wühler | Loch buddeln · Nachgraben · Dreckspritzer · Spürnase · Tiefer graben · Stollen · Schatzkarte · Umgraben · Erdarbeiten |
| Alte Bekannte | Dreck werfen · Alter Stiefel · Blechnapf · Treuer Stock · Rostige Falle · Rohdiamant · Zeitkapsel · Familienerbstück |

- «Familienerbstück» macht als Fundstück 15 × 1.5 = 23 Schaden. Auf der Karte steht dann 23, in der Sammlung 15 mit dem Begriff Fundstück.
- «Rohdiamant»: Aus 1 Biss werden als Fundstück durch den Faktor 2.
- «Dinoknochen» kostet 4 und ist ohne Hilfe unspielbar. Das ist der Witz daran.
- «Zeitkapsel» gilt nur für Karten, die danach vergraben werden, und wirkt einmal, auch wenn zwei liegen: früher als nach 1 Zug taucht nichts auf.
- «Vergrabe alle Handkarten» fragt nicht nach.

| id | Relikt | Stufe | Wirkung |
|---|---|---|---|
| alteSchaufel | Alte Schaufel | Start | Jede 2. aufgetauchte Karte: 3 Schutz. |
| grabkralle | Grabkralle | klein | Fundstücke sind um 15 % stärker. |
| wuehlkiste | Wühlkiste | mittel | Zugende ab 2 vergrabenen Karten: 5 Schutz. |
| stirnlampe | Stirnlampe | mittel | Taucht je Zug die erste Karte auf: Ziehe 1 Karte. |
| spitzhacke | Spitzhacke | selten | Taucht eine Karte auf: 2 Schaden an alle. |
| schatztruhe | Schatztruhe | selten | Jede 5. aufgetauchte Karte: 1 Biss. |

## 8. Bausteine und Zustände für `src/sim`
Alles in diesem Abschnitt baut **Task 12**, samt Kartentext, Fachwörtern, Prüfung des Spielstands (`laufpruefung.ts`) und Tests mit Probekarten. Danach ändern die sechs Hunde-Tasks nichts mehr an `src/sim/`, `typen.ts` und `kartentext.ts`. `eigen` bleibt ungenutzt.

### Neue Bausteine (6) und eine Erweiterung
| Baustein | Bedeutung | Text |
|---|---|---|
| `rempeln { tu }` | wie `entladen`: Wucht bestimmen, Schutz abziehen, dann `tu` mit festgehaltener Wucht; danach Anlass `rempler` | Rempeln: … |
| `holen { anzahl?, bleiben? }` | Bälle zurückholen, ohne `anzahl` alle; `bleiben`: nur die Rückwege wirken | Hole alle Bälle zurück. / Hole 1 Ball zurück. / Alle Rückwege wirken. Die Bälle bleiben liegen. |
| `kurzschluss { wert, ziel: eins oder alle, rest? }` | §4; `rest: 'haelfte'` lässt die abgerundete Hälfte stehen | Kurzschluss: 3 Schaden je Nass. / Kurzschluss an allen: … / Die Hälfte des Nass bleibt. |
| `schwelle { wert, ziel }` | Frostschwelle ändern, mindestens 3, danach prüfen | Schwelle am Ziel sinkt um 1. / Alle Schwellen steigen um 2. |
| `hallen { anzahl?, mal? }` | wartende Echos sofort wirken lassen, älteste zuerst | Alle Echos wirken sofort. / 1 Echo wirkt sofort. / … sofort zweimal. |
| `ausbuddeln { anzahl? }` | Vergrabenes auf die Hand, ohne `anzahl` alles | Buddle alle Karten aus. / Buddle 1 Karte aus. |
| `waehlen`, neue `tat: 'vergraben'` | aus Hand oder Ablage; `anzahl` 10 aus der Hand heisst alle | Vergrabe 1 Karte. / … aus der Ablage. / Vergrabe alle Handkarten. |

### Neue Eigenschaften einer Karte (3)
| Feld | Bedeutung | Text |
|---|---|---|
| `rueckweg: Baustein[]` | macht die Karte zum Ball; `ziel: 'eins'` ist die Maschine, bei der er liegt | Rückweg: … und «Ball.» in der letzten Zeile |
| `echo: true` | legt nach der Wirkung ein Echo an | «Echo.» in der letzten Zeile |
| `vergraebtSich: true` | geht in den Boden statt in die Ablage | «Vergräbt sich.» in der letzten Zeile |

### Neue Zähler und Bedingungen
`Zahl` bekommt zwei freiwillige Felder:
- `z` (Zustand) für die drei letzten Zähler.
- `jeStapel: true` im Haken eines Zustands: Das fertige Ergebnis, nach dem Abrunden, gilt mal die Höhe dieses Zustands. So wirkt ein zweites gleiches Talent nochmals. Der Zustandstext zeigt die fertige Zahl: Zwei Denkmäler heissen «Zugende: 2 Schaden je 4 Schutz an alle». Gilt für Denkmal, Ballbesitz, Hamsterbacken und Siebzehn Bälle samt ihren `…Plus`, ebenso für Überschäumen. In `bausteine.ts` heisst der Helfer `jeStapel(je(…))`.

| Zähler | zählt | Text |
|---|---|---|
| `wucht` | festgehaltene Wucht, ausserhalb von `rempeln` 0 | je Wucht |
| `baelle` | liegende Bälle | je liegender Ball |
| `echos` | wartende Echos | je wartendes Echo |
| `gruben` | vergrabene Karten | je vergrabene Karte |
| `maschinen` | stehende Maschinen | je Maschine |
| `beiDir` + `z` | Höhe des Zustands am Helden | je Struppig |
| `amZiel` + `z` | Höhe am gewählten Ziel; die Karte braucht dann immer ein Ziel, auch wenn sie alle trifft | je Nass am Ziel |
| `maschinenMit` + `z` | stehende Maschinen mit dem Zustand | je nasse Maschine, je eingefrorene Maschine |

| Bedingung | erfüllt | Text |
|---|---|---|
| `{ art: 'ab', was: Zaehler, n, z? }` | Zähler mindestens `n` | Ab 10 Schutz: / Ab 6 Handkarten: / Ab 2 Bällen: / Ab 2 Echos: / Ab 2 vergrabenen Karten: / Ab 8 Nass am Ziel: / Ab 3 nassen Maschinen: / bei `maschinenMit` und 1: Ist eine Maschine Eingefroren: |
| `{ art: 'fundstueck' }` | die gespielte Karte ist ein Fundstück | Als Fundstück: |

- `zielHat` schreibt bei Frost «Hat das Ziel Frost», sonst wie bisher «Ist das Ziel Nass».
- Neues Textmuster für Zahlen mit Grundwert **und** Zähler: «5 Schaden, dazu 1 je 5 Schutz». Es gilt für Schaden, Schutz und Zustände. Das alte Muster «und dazu dein halber Schutz» bleibt für Deckenwurf.
- «(jetzt 24)» steht im Kampf wie bisher bei Schaden und Schutz mit Zähler, nicht bei Puste.
- «ab» mit einem einzigen Baustein im Haken wird angehängt: «Zugende ab 15 Schutz: …».
- Ein Zustand mit `ziel: 'zufall'` liest sich «1 Frost an einen zufälligen Gegner», neben einer Wirkung für dich «Eine zufällige Maschine: 1 Frost.»
- Ein schlechter Zustand mit `ziel: 'selbst'` liest sich «Du bekommst 2 Markiert».
- Stehen in einem Satz Wirkungen für dich und für eine Maschine und ist ein Zustand dabei, bekommt jeder Empfänger seinen Satz: «7 Schutz. Ziel: 1 Markiert.», «9 Schaden. Du bekommst 2 Struppig.», im Rückweg kurz «Du: 1 Biss.». «9 Schaden und 5 Schutz» bleibt zusammen. Die Kartentabellen oben nennen nur die Wirkung.

### Neue Anlässe für Haken (6)
| Anlass | wann | Text (jedes n-te / erstes je Zug / immer) |
|---|---|---|
| `rempler` | nach der Wirkung eines Remplers | Jeder 2. Rempler / Erster Rempler je Zug / Nach jedem Rempler |
| `rueckweg` | je Ball nach seinem Rückweg | Jeder 3. Rückweg / Erster Rückweg je Zug / Jeder Rückweg |
| `kurzschluss` | nach jedem Kurzschluss auf ein nasses Ziel (§4), auch wenn alles Nass bleibt; auf ein trockenes nie | Jeder 3. Kurzschluss / Erster Kurzschluss je Zug / Nach jedem Kurzschluss |
| `eingefroren` | eine Maschine friert ein, `ziel` ist sie | Friert eine Maschine ein |
| `echo` | je Echo nach dem Hallen | Jedes 5. Echo / Erstes Echo je Zug / Jedes Echo |
| `aufgetaucht` | je Karte, die aus dem Boden auf die Hand kommt | Jede 3. aufgetauchte Karte / Taucht je Zug die erste Karte auf / Taucht eine Karte auf |

Dazu zwei Texte für den vorhandenen Anlass `getroffen`: mit `jeZugEinmal` «Beim ersten Treffer je Zug», und ein Zustand mit `ziel: 'eins'` heisst dort «an den Angreifer».

### Neue Regeln (17)
| Regel | Bedeutung | Text |
|---|---|---|
| `standfestPlus` | zählt zu `schutzBleibt` | Standfest hält 6 Schutz mehr. |
| `wuchtPlus` | Zuschlag je Rempler | Jeder Rempler hat 3 Wucht mehr. |
| `remplerGratis` | Rempler ziehen keinen Schutz ab | Bis Zugende kosten Rempler keinen Schutz. |
| `rueckwegPlus` | Zuschlag auf Schaden im Rückweg, je Treffer | Rückwege machen 2 Schaden mehr. |
| `ballRabatt` | Bälle kosten weniger, mindestens 0 | Bälle kosten diesen Zug 1 weniger. |
| `kurzschlussPlus` | Zuschlag je Nass | Kurzschlüsse machen 1 Schaden je Nass mehr. |
| `nassRest` | so viel Nass bleibt am Ziel, höchstens was da war | Nach einem Kurzschluss bleiben 2 Nass am Ziel. |
| `nassDaempft` | nasse Maschinen machen weniger Schaden je Treffer | Nasse Maschinen machen je Treffer 1 Schaden weniger. |
| `schwellePlus` | verschiebt alle Schwellen (hier −1) | Alle Schwellen sind 1 tiefer. |
| `frostRest` | Frost nach dem Einfrieren | Beim Einfrieren bleiben 3 Frost. |
| `eisbruch` | Zuschlag je Treffer auf Eingefrorene | Eingefrorene nehmen je Treffer 4 Schaden mehr. |
| `naechsteEcho` | nächste Karte hat Echo, verbraucht einen Stapel | Die nächste Karte hat Echo. |
| `echoPlus` | Zuschlag auf Schaden und Schutz eines Echos nach dem Faktor, je Treffer | Echos machen 2 Schaden und Schutz mehr. |
| `echoVoll` | nächstes Echo mit Faktor 1, verbraucht einen Stapel | Die nächsten 2 Echos wirken mit voller Kraft. |
| `echoDauer` | neue Echos hallen so viele Züge länger | Neue Echos hallen 1 Zug länger. |
| `fundPlus` | Prozentpunkte zum Faktor der Fundstücke | Fundstücke sind um 25 % stärker. |
| `grabZeit` | verkürzt das Warten, mindestens 1 Zug | Vergrabenes taucht 1 Zug früher auf. |

Mehrere `nassRest` oder `rest: 'haelfte'`: Es zählt der grösste. Alle anderen addieren sich wie bisher.

### Neue Zustände in `zustaende.ts` (3)
| id | Name | Art, Abbau | Erklärung |
|---|---|---|---|
| nass | Nass | schlecht, nie | Tut allein nichts. Ein Kurzschluss macht daraus Schaden. |
| frost | Frost | schlecht, nie | Macht je Treffer {n} Schaden weniger. An der Schwelle friert die Maschine ein. |
| eingefroren | Eingefroren | schlecht, nie (endet mit der ausgelassenen Handlung) | Lässt die nächste Handlung aus. |

`frost` trägt `regeln: { schadenPlus: -1 }`. Alle Talente und Kartenfolgen eines Hundes stehen in seiner eigenen Datei.

### Neue Felder im Zustand (alle freiwillig)
| Feld | Inhalt |
|---|---|
| `Karte.fund?: true` | Fundstück; verschwindet wie `kostenJetzt`, wenn die Karte die Hand verlässt |
| `Kampf.baelle?: { karte, ziel }[]` | liegende Bälle, älteste zuerst |
| `Kampf.echos?: { nr, id, plus, ziel, zuege }[]` | wartende Echos, `zuege` meist 1; `nr` ist eindeutig je Kampf |
| `Kampf.gruben?: { karte, zuege }[]` | vergrabene Karten und Züge bis zum Auftauchen |
| `Gegner.schwelle?: number` | fehlt: 6 |
| `Auftrag.wucht?`, `Auftrag.faktor?`, `Auftrag.echo?`, `Auftrag.rueckweg?` | für `rempeln`, Echo, Fundstück und Rückweg; `faktor` in Prozent (50, 100, 150), damit kein Rundungsfehler eine Zahl hebt |
| `Auftrag.schritt?` | nächster Schritt eines mehrteiligen Ablaufs (Ball, Echo, Auftauchen, Haken), damit eine offene Wahl ihn anhalten kann |
| `Lauf.gebiete?: string[]`, `Lauf.gebiet?: string` | offene neue Gebiete ab Laufbeginn; Gebiet des laufenden Akts. Fehlen sie: Garten, Dorf, Werk |
| `Lauf.modus?`, `Lauf.schalter?: string[]`, `Lauf.endlos?: number` | §10; `endlos` ist die Nummer des Endlos-Akts |
| `GruppeDef.gebiet?`, `PaketDef.held?`, `KarteDef.nurHeld?` | §9, §15, §12 |
| `GebietDef { id, akt, name, bilder, haken? }`, `SchalterDef { id, name, regeln?, beginn? }` | `loeseAus` kennt das Gebiet als dritte Quelle nach den Relikten, `regel()` die Schalter |
| `HeldDef.regeln?: Regeln` | dauernde Regeln eines Hundes, Gaius: `{ schutzBleibt: 10 }`; `regel()` zählt sie mit |

Neue Ereignisse für die Oberfläche: `rempelt`, `ballLiegt`, `ballZurueck`, `kurzschluss`, `schwelle`, `eingefroren`, `aufgetaut`, `echoWartet`, `echoHallt`, `vergraben`, `aufgetaucht`.

### Neue Fachwörter
| Wort | Erklärung |
|---|---|
| Rempeln, Rempler | Die Hälfte deines Schutzes geht weg und wird zu Wucht. Jede Karte mit Rempeln ist ein Rempler. |
| Wucht | So viel Schutz hat der Rempler gerade gekostet. |
| Standfest | Bis zu 10 Schutz verfallen bei Gaius nie. |
| Ball | Bleibt nach dem Spielen beim Ziel liegen, bis du ihn zurückholst. |
| Rückweg | Das geschieht, wenn der Ball zurückgeholt wird. |
| Kurzschluss | Verbraucht das Nass am Ziel. Der Schaden trifft auch alle anderen nassen Maschinen. |
| Schwelle | Bei so viel Frost friert die Maschine ein. Beginnt bei 6 und steigt jedes Mal um 3. |
| Echo | Wirkt zu Beginn deines nächsten Zugs nochmals mit halber Kraft, ohne Karten und Puste. |
| Vergraben, vergräbt sich | Taucht nach 2 Zügen auf der Hand auf, kostet 0 und ist ein Fundstück. |
| Buddle aus | Holt Vergrabenes sofort auf die Hand, als Fundstück zum normalen Preis. |
| Fundstück | Karte aus dem Boden. Zahlen um die Hälfte höher, bis sie die Hand verlässt. |

### Wer schreibt welche Dateien
| Task | Dateien |
|---|---|
| 12 | `src/sim/*`, `kartentext.ts`, `begriffe.ts`, `zustaende.ts`, `laufpruefung.ts`, dazu je Hund eine leere Datei `src/daten/hunde/<hund>.ts` mit `KARTEN`, `RELIKTE`, `ZUSTAENDE`, `LECKERLI`, `PAKETE`, `HELD`, schon in `index.ts` eingehängt. Mengentests lesen ihre Sollzahlen je Hund aus der Testdatei des Hundes |
| 14a bis 14f | nur `src/daten/hunde/<hund>.ts`, `src/ui/kampf/zeichen/<hund>.ts` und `<hund>.css`, sein Block unter `ZEICHEN` in `src/ui/texte.ts`, `tests/daten/hunde/<hund>.test.ts`. Dazu Hera `zeichen/hera-baelle.ts` (Bälle bei den Maschinen), Ivy `zeichen/ivy-frost.ts` (Thermometer; der Eisblock steht in `ivy.css`), Yuki `zeichen/yuki-funken.ts` (Funken). Gemeinsames in `zeichen/bau.ts` und `bau.css` bleibt, wie es ist: Wer es anders braucht, überschreibt es in seiner Datei |
| 15 | `gebiete.ts`, `gruppen.ts`, `maschinen/{wald,bach,pass}.ts`, in `src/sim/` nur `weg.ts` (Gebiet und Gruppe wählen) |
| 16 | `spuren.ts`, `relikte.ts`, `leckerli.ts`, `karten/andere.ts`, `schalter.ts`, Fortschritt und Schirme, in `src/sim/` nur `lauf.ts`, `lohn.ts`, `orte.ts`, `punkte.ts` und die Stufen und Prozente in `rechnen.ts` |

Ein Hund gilt erst als wählbar, wenn `HELD` gesetzt ist. So bleibt der Zweig auch halb fertig spielbar.
**Kartenbilder:** eigener Hund in einer vorhandenen Pose, dazu ein vorhandenes Symbol. Neu braucht Task 13: `zustand_{nass,frost,eingefroren}`, `ball`, `echo`, `huegel`, je Talent `zustand_<id>`, je Relikt `relikt_<id>`, je Leckerli `leckerli_<id>`.

## 9. Orte
Spec §11 verlangt je Akt eine zweite Variante. Ein **Gebiet** legt Hintergründe, Ortsregel, Gruppen und Boss fest.

| Akt | bisher (ohne Regel) | neu | Ortsregel | Bilder (Kampf, Boss) |
|---|---|---|---|---|
| 1 | `garten`: Der Schnitter | `wald`: Der Häcksler | **Dickicht.** Jeder 3. Zug beginnt damit, dass alle 2 Markiert bekommen, auch du | wald, lichtung |
| 2 | `dorf`: Die Kehrmaschine | `bach`: Die Pumpe | **Strömung.** Jeder 2. Zug beginnt mit 2 Karten mehr und 1 Puste weniger | furt, muehle |
| 3 | `werk`: Das Werk | `pass`: Vorhut des Werks | **Gegenwind.** Der Kampf beginnt mit 1 Biss für alle, auch für dich | pass, pass |

- Die Ortsregel ist ein gewöhnlicher Haken (`zugBeginn` mit `jede: 3`, `zugBeginn` mit `jede: 2`, `kampfBeginn`) in `GebietDef.haken`. Sie steht als Schild oben im Kampf und auf der Wegkarte; antippen erklärt sie. Der Zähler beginnt in jedem Kampf neu.
- Am Zugende sinkt dein Markiert auf 1 und gilt damit für den folgenden Schlag der Maschinen. Dickes Blech wehrt es ab.
- Zu Beginn eines Akts wird das Gebiet gelost, beide gleich wahrscheinlich. Das neue Gebiet kommt erst in Frage, wenn der bisherige Boss dieses Akts einmal besiegt ist. Welche Gebiete offen sind, steht ab Laufbeginn im Lauf.
- «Vorhut des Werks» beendet den Lauf mit Sieg genau wie «Das Werk».

### Neue Maschinen (11)
Kraft und Schaden wie in Spec §8, vor Verstärkung der Gruppe. Bei Schneekanone und Seilwinde stehen die Zahlen bei Stärke 1.6, wie bei Laufband und Presse.

| id | Name | Kraft | Handlungen der Reihe nach | Die Frage dahinter |
|---|---|---|---|---|
| laubblaeser | Laubbläser | 34–38 | Aufwirbeln: 2 Russ in den Nachziehstapel · Gegenluft: 6 Schaden, 1 Matt · Vollgas: 12 Schaden | Schnell erledigen oder mit Russ leben? |
| holzspalter | Holzspalter | 48–52 | Klotz auflegen: holt aus, 6 Schutz · Spalten: 20 Schaden · Splitter: 3× 3 Schaden | Reicht dein Schutz jede dritte Runde? |
| hochdruckreiniger | Hochdruckreiniger | 90 | Vorspülen: 8 Schaden, 2 Zerzaust · Strahl: 23 Schaden · Fächerdüse: 3× 6 Schaden | Schutz vor dem Vorspülen oder Angriff danach? |
| tauchsieder | Tauchsieder | 62 | Aufkochen: 9 Schaden, 4 Struppig für sich · Sieden: 2× 8 Schaden · Abkühlen: verliert Struppig, 10 Schutz | Wann fasst man ihn an? |
| schneekanone | Schneekanone | 112 | Einschneien: 2 Matt, 10 Schaden · Pulverschnee: 4× 6 Schaden · Lawine: 30 Schaden | Zuerst zuschlagen, solange du nicht Matt bist |
| seilwinde | Seilwinde | 120 | Straffen: 14 Schutz für die anderen · Einholen: 18 Schaden · Überlast: 12 Schaden, 2 Biss für die anderen | Die Helferin oder die Schläger zuerst? |
| haecksler | Der Häcksler (Boss) | 170 | siehe unten | Hält deine Deckung immer mehr kleine Treffer aus? |
| pumpe | Die Pumpe (Boss) | 270 | siehe unten | Schaffst du 40 Schaden, bevor sie überläuft? |
| vorhutSpaeher | Späher (Boss) | 95 | Anpeilen: 2 Markiert · Sturzflug: 13 Schaden · Ausweichen | Wer fällt zuerst? |
| vorhutRamme | Ramme (Boss) | 190 | Anlauf nehmen: holt aus, 10 Schutz · Rammen: 32 Schaden · Nachdrücken: 14 Schaden | |
| vorhutNachschub | Nachschub (Boss) | 150 | Tempo: 1 Schnell für die anderen · Versorgen: 10 Schutz für die anderen · Ausladen: 12 Schaden, 1 Schraube in die Ablage | |

**Der Häcksler** (Wald). Absicht in Klammern.
- Muster 1: Anwerfen (Schutz, Stärken: 10 Schutz, 1 Biss) → Häckseln (Angriff: 2× 5) → Schneller (Angriff: 3× 5) → Noch schneller (Angriff: 4× 5) → Verstopft (Pause: 2 Markiert für sich, verliert allen Biss), dann von vorne.
- Bei halber Kraft: Späne (Angriff, Schrott: 7 Schaden, 2 Russ in die Ablage) → Noch schneller → Ganzer Stamm (Angriff: 19) → Verstopft, dann von vorne. Beim Wechsel verliert er Markiert.
- Tipp: «Häckselt jede Runde schneller, bis er verstopft. Dann ist er offen.»

**Die Pumpe** (Bach). `abbruchAb: 40`, wie bei der Mikrowelle.
- Muster 1: Ansaugen (Angriff, Stärken: 10 Schaden, 2 Biss) → Kolben (Angriff: 2× 8) → Druck (Laden, Schutz: 12 Schutz) → Überlauf (Angriff: 22), dann von vorne.
- 40 Schaden in einem Zug brechen ab, sie beginnt wieder beim Ansaugen. Der Biss bleibt: Wer immer abbricht, bekommt eine stärkere Pumpe.
- Bei halber Kraft: Rohrbruch (Angriff, Schwächen: 12 Schaden, 1 Zerzaust) → Doppelkolben (Angriff: 4× 5) → Druck → Überlauf, dann von vorne.
- Tipp: «Baut Druck auf und läuft dann über. 40 Schaden in einem Zug, und sie fängt von vorne an.»

**Vorhut des Werks** (Pass). Drei Maschinen gleichzeitig, zusammen 435 Kraft, Reihenfolge Späher, Ramme, Nachschub.
- Fällt eine aus, bekommen die anderen 3 Biss (`wennAndereFaellt`, wie die Doppelschicht).
- Versatz 0, 2, 0: Die Ramme beginnt mit Nachdrücken. So fällt Rammen immer auf die Runde, in der das Markiert des Spähers schon weg ist.
- Sie benutzen die Bilder `drohne`, `presse` und `laufband`, brauchen also keine neuen Modelle.
- Tipp: «Drei auf einmal. Fällt eine aus, werden die anderen wütend.»

### Neue Gruppen (42)
Stärke in Klammern, ohne Angabe 1. Versatz heisst: Gleiche Maschinen beginnen an verschiedenen Stellen.

| Gebiet | normal (10) | hart (3) | Boss |
|---|---|---|---|
| Wald | einHolzspalter: Holzspalter · laubMitToaster: Toaster, Laubbläser · zweiLaubblaeser: 2 Laubbläser (0.8, Versatz) · holzUndLaub: Holzspalter, Laubbläser · spalterMitToastern: 2 Toaster, Holzspalter · laubMitDrohne: Laubbläser, Drohne · waldwaesche: Waschmaschine, Laubbläser (0.8) · dreiImLaub: 2 Toaster, Laubbläser · unterholz: Tumbler, Holzspalter (0.8) · spalterMitMikrowelle: Holzspalter, Mikrowelle (0.7) | hartHolzplatz: 2 Holzspalter (0.8, Versatz) · hartLichtung: Mähroboter, Toaster (0.8) · hartGeblaese: 2 Laubbläser, Drohne (0.75, Versatz) | bossHaecksler (1.15) |
| Bach | einHochdruck: Hochdruckreiniger (0.7) · siederMitToastern: 2 Toaster, Tauchsieder (0.55) · siederMitDrohne: Tauchsieder, Drohne (0.65) · waschplatz: Hochdruckreiniger, Tauchsieder (0.57) · zweiSieder: 2 Tauchsieder (0.6, Versatz) · bachwaesche: Waschmaschine, Tauchsieder (0.8) · abwasser: Geschirrspüler, Tauchsieder (0.6) · hochdruckMitToastern: 2 Toaster, Hochdruckreiniger (0.78) · treibholz: Holzspalter, Laubbläser, Drohne (0.83) · waescheAnDerWinde: Waschmaschine, Seilwinde (1.05) | hartKesselwagen: Hochdruckreiniger, Boiler (0.6) · hartEisbach: Kühlschrank, Drohne (0.6) · hartSiedepunkt: 3 Tauchsieder (0.6, Versatz) | bossPumpe |
| Pass | schneeMitToaster: Schneekanone, Toaster (1.2) · windeMitDrohne: Drohne, Seilwinde (1.3) · schneeUndLaub: Laubbläser, Schneekanone (1.05) · bergstation: Schneekanone, Seilwinde · lastenzug: Presse, Seilwinde (1.2) · luftpost: 2 Drohnen, Seilwinde (1.3, Versatz) · dauerschnee: 2 Schneekanonen (0.7, Versatz) · holzfaeller: 2 Holzspalter, Laubbläser (1.05, Versatz) · schmelzwasser: Hochdruckreiniger, Tauchsieder (0.8) · schneeAmLaufband: Schneekanone, Laufband (1.05) | hartSteinschlag: Holzspalter, Presse (1.5) · hartWintersturm: Mähroboter, Schneekanone · hartGipfel: Kühlschrank, Seilwinde (0.9) | bossVorhut |

- Die Stärke gilt ganz für die Kraft und zur Hälfte für den Schaden, auch unter 1.
- In welcher Reihe eine Gruppe vorkommt, entscheidet ihr gemessener Wert (`docs/spec.md` §8).
- Bei der Prüfung, dass keine Gruppe doppelt vorkommt, zählt das Gebiet mit.

## 10. Modi
Der Lauf trägt `modus` (fehlt: gewöhnlicher Lauf).

**Tageslauf.** Seed `tag-JJJJ-MM-TT` nach dem Datum auf dem Gerät beim Start. Die Oberfläche liest das Datum und übergibt es; die Simulation kennt nur den Seed.
- Aus dem Seed werden Hund (alle sieben, auch noch nicht freigeschaltete) und **ein** Schalter aus den Eigenen Regeln gelost. Stufe 1. Alle Pakete und Gebiete sind offen, damit alle dasselbe sehen.
- Der erste Versuch je Datum zählt: Er gibt Punkte und zählt als beendeter Lauf fürs Freischalten, öffnet aber keine Stufe. Weitere Versuche am selben Tag heissen «Übung» und zählen wie ein eingegebener Seed nichts.
- Läuft er über Mitternacht weiter, bleibt es der Lauf von gestern. Gleich ist er nur für Geräte mit derselben Spielfassung.

**Endlos.** Nach dem Sieg über den letzten Boss eines gewöhnlichen Laufs fragt der Schlussschirm: «Schluss» oder «Weiter hinauf».
- Der Sieg ist da schon gebucht. Was danach kommt, kann ihn nicht mehr verderben und gibt keine Punkte, nur einen eigenen Rekord je Hund: geschaffte Reihen.
- Kraft voll, dazu 1 von 3 seltenen Karten und 1 von 3 Bossrelikten (sonst 25 Knochen). Dann folgt Akt 4, 5, 6 und so weiter mit gelosten Gebieten aus allen sechs, nie zweimal hintereinander dasselbe.
- Verstärkung: Stärke der Gruppe × Grund × (1 + 0.2 × (Endlos-Akt − 1)). Grund: Gebiete aus Akt 1 ×3, aus Akt 2 ×1.7, aus Akt 3 ×1.25. Bosse ebenso. Für den Schaden gilt wie bisher der halbe Zuschlag.
- Preise, Lohn und Ausbauchance bleiben wie in Akt 3. Der Lauf endet nur mit Einschlafen oder Aufgeben.

**Eigene Regeln.** Hund, Stufe und acht Schalter frei kombinierbar, ohne Freischalten, Punkte und Rekorde.

| id | Schalter | Wirkung |
|---|---|---|
| gutGebaut | Gut gebaut | Maschinen haben 25 % mehr Kraft |
| schlechterTag | Schlechter Tag | Maschinen machen 25 % mehr Schaden |
| vollerNapf | Voller Napf | 1 Puste mehr je Zug |
| langePfoten | Lange Pfoten | 1 Karte mehr je Zug |
| schlaflos | Schlaflos | Am Schlafplatz kein Schlafen |
| gespartes | Gespartes | Beginn mit 300 Knochen |
| wuerfeldeck | Würfeldeck | Das Startdeck sind 10 zufällige eigene Karten, davon mindestens 3 Angriffe und 3 Tricks |
| dachbodenfund | Dachbodenfund | Beginn mit 3 zufälligen Relikten |

`SchalterDef` hat `regeln` wie ein Relikt; `regel()` zählt sie mit. Neu sind nur die Regeln `maschinenKraft` und `maschinenSchaden` (Prozent). `reliktRegel()` in `lohn.ts` muss sie ebenfalls mitzählen, sonst bleibt «Schlaflos» am Schlafplatz ohne Wirkung. Die letzten drei Schalter wirken beim Anlegen des Laufs und stehen im freiwilligen Feld `beginn { knochen?, deck?: { karten, angriffe, tricks }, relikte? }`. Den Text aller acht erzeugt `schaltertext(id)`.

## 11. Stufen 6 bis 10
Jede Stufe gilt zusätzlich zu allen darunter.

| Stufe | Neu |
|---|---|
| 6 | Maschinen in harten Kämpfen haben 15 % mehr Kraft |
| 7 | Karten nach Kämpfen sind nie schon ausgebaut |
| 8 | Bosse haben 8 % mehr Kraft |
| 9 | Beginn mit einem zweiten Fluch: Verfilzt |
| 10 | Alle Maschinen, auch Bosse, machen nochmals 10 % mehr Schaden |

Stufen zählen je Hund. Wer mit Ronja Stufe 5 schon gewonnen hat, darf sofort Stufe 6 wählen.

## 12. Neutrale Karten
Vorhanden: 8. «Tief durchatmen» und «Gute Nase» brauchen Schwung und erscheinen künftig nur noch bei Ronja (`nurHeld: 'ronja'`). Neu: 14. Damit gibt es **22**; jeder neue Hund sieht 20, Ronja alle 22.

| id | Karte | | Art | Kosten | Wirkung |
|---|---|---|---|---|---|
| pfuetzensprung | Pfützensprung | K | Angriff | 1 | 5 (7) Schaden an alle, 2 (3) Schutz. |
| zaehneZeigen | Zähne zeigen | K | Trick | 1 | 4 (6) Schutz, 2 Markiert. |
| fellStraeuben | Fell sträuben | K | Trick | 1 | 4 (6) Schutz, 2 Struppig. Verbraucht. |
| nickerchen | Nickerchen | K | Trick | 2 | 11 (14) Schutz, 2 (3) Erholung. Verbraucht. |
| zerrspiel | Zerrspiel | K | Angriff | 2 | 2× 7 (9) Schaden. |
| halbePortion | Halbe Portion | K | Trick | 0 | Unter 50 % Kraft: 8 (11) Schutz. Sonst: 3 (4) Schutz. |
| ersterSein | Erster sein | K | Angriff | 1 | Als erste Karte im Zug: 13 (17) Schaden. Sonst: 6 (8) Schaden. |
| vorkosten | Vorkosten | K | Trick | 1 | Ziehe 2 Karten, heile 2 (4) Kraft. Verbraucht. |
| aufraeumen | Aufräumen | M | Trick | 0 | Verbrauche 1 Karte von der Hand, heile 2 (4) Kraft. Verbraucht. |
| vorfreude | Vorfreude | M | Trick | 1 | 4 (7) Schutz. Im nächsten Zug 1 Puste mehr. Im nächsten Zug 1 Karte mehr. |
| unschuldsblick | Unschuldsblick | M | Trick | 1 | 1 (2) Matt an alle. Reiss allen den Schutz weg. |
| letzteReserve | Letzte Reserve | M | Trick | 0 | Unter 50 % Kraft: 2 Puste. Sonst: Ziehe 1 (2) Karte. Verbraucht. |
| jagdfieber | Jagdfieber | S | Talent | 1 | Fällt eine Maschine aus: 1 (2) Biss. |
| volleBreitseite | Volle Breitseite | S | Angriff | 3 | 15 (20) Schaden an alle, 8 (10) Schutz. |

## 13. Relikte, Leckerli
**Relikte.** Vorhanden: 31. Discokugel, Trillerpfeife, Brummkreisel, Windrad, Megafon und Wärmflasche brauchen Schwung, Pirouetten oder Rufkarten und bekommen `held: 'ronja'`. Neu: 36 der Hunde (§2 bis §7) und diese 10 für alle:

| id | Relikt | Stufe | Wirkung |
|---|---|---|---|
| klapperkiste | Klapperkiste | klein | Beim Mischen: 4 Schaden an alle. |
| regenmantel | Regenmantel | klein | Kampfbeginn: 2 Erholung und 2 Schutz. |
| pfotenwachs | Pfotenwachs | klein | Fällt eine Maschine aus: 4 Schutz. |
| rabattmarken | Rabattmarken | mittel | Der Marktstand ist 30 % billiger. |
| eieruhr | Eieruhr | mittel | Jedes 3. Zugende: 6 Schutz. |
| wetterhahn | Wetterhahn | mittel | Beim ersten Treffer gegen dich: 2 Matt an alle. |
| goldzahn | Goldzahn | selten | Jeder 5. Angriff: 5 Schaden an alle. |
| fotokopie | Fotokopie | selten | Kampfbeginn: Die nächste Karte wirkt zweimal. |
| baustrahler | Baustrahler | Boss | 1 Puste mehr je Zug. Kampfbeginn: Du bekommst 2 Markiert. |
| wanderrucksack | Wanderrucksack | Boss | 2 Karten mehr je Zug. Deine volle Kraft sinkt um 12. |

Dazu 9 Relikte, die es nur am Marktstand gibt (Stufe `stand`): `docs/inhalt.md`, «Relikte vom Marktstand».

**Leckerli.** Vorhanden: 10, davon Drehwurm nur für Ronja. Neu: 8. Die sechs der Hunde stehen in ihren eigenen Dateien.

| id | Leckerli | Stufe | nur für | Wirkung |
|---|---|---|---|---|
| kraftbruehe | Kraftbrühe | mittel | Gaius | 8 Schutz. Bis Zugende kosten Rempler keinen Schutz. |
| apportierholz | Apportierholz | mittel | Hera | Hole alle Bälle zurück. Ziehe 1 Karte. |
| badesalz | Badesalz | mittel | Yuki | 4 Nass an alle. |
| wassereis | Wassereis | mittel | Ivy | 3 Frost an alle. |
| hustenbonbon | Hustenbonbon | mittel | Ava | Alle Echos wirken sofort. |
| trueffel | Trüffel | mittel | Tschiggi | Buddle alle Karten aus, dazu 1 Puste. |
| lakritze | Lakritze | klein | alle | 5 Schaden und 2 Markiert an alle. |
| kraeuterkeks | Kräuterkeks | selten | alle | 1 Flink und 6 Schutz. |

## 14. Ereignisse
Vorhanden: 12. Neu: 12, alle mit den vorhandenen Folgen. Der Folgentext entsteht wie bisher aus den Bausteinen, hier steht er in Klammern. Je Möglichkeit folgt der Satz danach.

Kein Hund begegnet sich selbst: Kommt ein Hund in Name, Text oder Bild vor, steht er im Feld `hund`, und das Ereignis kommt bei ihm nicht in den Topf, in keinem Modus. Ein schon offenes bleibt spielbar. Bei Dorfbrunnen und Schaltpult steht wie bei Vogelhaus und Schwarzem Brett der gespielte Hund im Bild (`pose`).

1. **Der Briefkasten** (`briefkasten`, Akt 1, Bild `gaius_sitz`). «Der Briefkasten klappert, obwohl nie Post kommt. Gaius bewacht ihn trotzdem.»
   - Hineingreifen (60 %: 1 Leckerli, sonst −6 Kraft): «Jemand hat Proviant verschickt.» / «Es war eine Mausefalle. Express.»
   - Gaius ablösen (+10 Kraft): «Man sitzt gut hier.»
2. **Der Komposthaufen** (`kompost`, Akt 1, Bild `tschiggi_graben`). «Der Haufen dampft. Tschiggi sagt, das muss so.»
   - Etwas hineinwerfen (−5 Kraft, 1 Karte entfernen): «In einem Jahr ist es Erde.»
   - Etwas herausholen (1 kleines Relikt, Fluch «Flohstich»): «Es lebt noch einiges daran.»
   - Sich daneben wärmen (+9 Kraft): «Besser als jede Heizung. Ausser am Geruch.»
3. **Das Vogelhaus** (`vogelhaus`, Akt 1 und 2, Bild: der gespielte Hund, Pose `sprung`). «Im Vogelhaus sitzt eine Drohne und tut, als wäre sie eine Meise.»
   - Ihr das Futter abkaufen (−30 Knochen, 1 mittlere Karte): «Sie verhandelt schlecht.»
   - Mitpfeifen (1 zufällige Karte ausbauen, −4 Kraft): «Ihr trefft beide keinen Ton.»
   - Weitergehen und nichts gesehen haben (+15 Knochen): «Schweigegeld.»
4. **Der Rasensprenger** (`rasensprenger`, Akt 1 und 2, Bild `yuki_sprung`). «Er dreht sich seit gestern. Yuki dreht sich seit gestern mit.»
   - Mitdrehen (1 Karte verwandeln): «Danach steht nichts mehr, wo es war.»
   - Den Hahn zudrehen (+35 Knochen, −5 Kraft): «Der Nachbar zahlt. Yuki schmollt.»
   - Kurz abkühlen (+8 Kraft): «Erfrischend. Und einseitig.»
5. **Das Fundbüro** (`fundbuero`, Akt 2, Bild `hera_sitz`). «Hera steht am Schalter und meldet einen Ball vermisst. Der Schalter ist ein Toaster.»
   - Etwas Fremdes abholen (−60 Knochen, 1 kleines Relikt): «Niemand hat nach dem Namen gefragt.»
   - Etwas abgeben (1 Karte entfernen, −7 Kraft): «Es wird ein Jahr aufbewahrt. Leider.»
   - Hera beim Suchen helfen (+12 Kraft): «Der Ball war in ihrem Maul.»
6. **Der Altglascontainer** (`altglas`, Akt 2, Bild `boiler_ko`). «Darin rumpelt es im Takt. Auf dem Deckel steht «Nicht nach 20 Uhr».»
   - Hineinklettern (−10 Kraft, 1 mittleres Relikt): «Ganz unten lag etwas Ganzes.»
   - Das Pfand einlösen (+45 Knochen, Fluch «Verfilzt»): «Klebrig, aber lohnend.»
   - Im Takt mitwippen (+8 Kraft): «Gar nicht schlecht für Altglas.»
7. **Die Tanzstunde** (`tanzstunde`, Akt 2 und 3, Bild `ava_heulen`). «Ava gibt Unterricht. Die Waschmaschine in der ersten Reihe hat Talent.»
   - Vortanzen (−8 Kraft, 1 Karte ausbauen): «Ava sagt: nochmals, mit Gefühl.»
   - Abschauen (1 kleine Karte, ausgebaut): «Schritt, Schritt, Schleudern.»
   - Am Buffet warten (1 Leckerli): «Der wichtigste Teil jeder Tanzstunde.»
8. **Der Fahrkartenautomat** (`automat`, Akt 2 und 3, Bild `ivy_sitz`). «Der Automat verkauft Fahrkarten nach oben. Ivy steht seit drei Stunden an, vor ihr ist niemand.»
   - Einfache Fahrt lösen (−40 Knochen, +35 % Kraft): «Die Bahn fährt nicht, aber der Warteraum hat Kissen.»
   - Am Automaten rütteln (50 %: +80 Knochen, sonst −9 Kraft): «Er gibt nach.» / «Er rüttelt zurück.»
   - Ivy vorlassen (+7 Kraft): «Sie nimmt den Stehplatz.»
9. **Das Schwarze Brett** (`schwarzesBrett`, Akt 1, 2 und 3, Bild: der gespielte Hund, Pose `wache`). «Jemand sucht einen Rasenmäher, zahm. Darunter hängen zwei andere Zettel.»
   - Tausche dies gegen das (2 Karten verwandeln, −20 Knochen): «Beide Seiten fühlen sich betrogen.»
   - Aushilfe gesucht (−8 Kraft, +50 Knochen): «Die Arbeit war genau so, wie sie klang.»
   - Den eigenen Zettel aufhängen (+6 Kraft): «Suche Ruhe. Biete Knochen, eventuell.»
10. **Die Seilbahn** (`seilbahn`, Akt 3, Bild `gaius_wache`). «Die Gondel trägt höchstens 200 Kilo. Gaius sitzt schon drin.»
    - Dazusetzen (−12 Kraft, 1 seltene Karte): «Aussteigen war nicht vorgesehen. Ihr habt es trotzdem getan.»
    - Gepäck zurücklassen (−30 Knochen, 1 Karte entfernen): «Die Gondel dankt.»
    - Zu Fuss gehen (+10 Kraft): «Oben wartet Gaius und fragt, wo du bleibst.»
11. **Das Ersatzteillager** (`ersatzteile`, Akt 3, Bild `presse_0`). «Regale bis zur Decke, alles beschriftet, nichts am richtigen Ort.»
    - Etwas einbauen (volle Kraft sinkt um 6, 1 mittleres Relikt): «Passt nicht ganz. Hält aber.»
    - Aufräumen (−10 Kraft, 2 Karten ausbauen): «Jetzt findet es niemand mehr. Früher auch nicht.»
    - Schrauben verkaufen (+45 Knochen): «Stückpreis: verhandelbar.»
12. **Der Nachtwächter** (`nachtwaechter`, Akt 3, Bild `kuehlschrank_0`). «Ein Kühlschrank mit Mütze. Er hat Feierabend und will nur reden.»
    - Zuhören (−6 Kraft, 1 Karte verdoppeln): «Er erzählt alles zweimal.»
    - Die Mütze nehmen (60 %: 1 mittleres Relikt, sonst Fluch «Schlechtes Gewissen»): «Steht dir.» / «Stand ihm besser.»
    - Etwas Kaltes trinken (+20 % Kraft): «Er besteht darauf.»

## 15. Freischalten
- **Reihenfolge der Hunde:** Ronja (offen), Gaius, Hera, Yuki, Ivy, Ava, Tschiggi.
- **Neuer Boss:** Wird einer der sechs Bosse zum ersten Mal überhaupt besiegt, kommt der nächste Hund. Zwei neue Bosse in einem Lauf bringen zwei Hunde. Geöffnet wird am Ende des Laufs.
- **Spätestens nach zwei Läufen:** Kam zwei beendete Läufe lang kein Hund, kommt der nächste. Es zählen Sieg und Einschlafen, auch der gezählte Tageslauf, nicht aber Aufgeben, eingegebene Seeds und Eigene Regeln. Jeder neue Hund setzt den Zähler auf 0.
- **Gebiete:** Ein erstmals besiegter bisheriger Boss öffnet zusätzlich das neue Gebiet seines Akts.
- **Pakete:** Die fünf von Ronja bleiben unverändert an der Gesamtsumme. Jeder andere Hund hat zwei eigene. Sie zählen nur Punkte, die mit ihm gesammelt wurden: das erste ab 150, das zweite ab 500. Je Spielweise bleibt eine seltene Karte von Anfang an offen.

| Hund | Paket 1 | Paket 2 |
|---|---|---|
| Gaius | Mit Anlauf: Übergewicht, Unbeirrbar, Stossstange | Festgewachsen: Igelfell, Machtwort, Grundstein |
| Hera | Noch einmal: Warmgespielt, Spielstunde, Ersatzball | Alles voll: Kreuzfeuer, Überall Bälle, Flutlicht |
| Yuki | Unter Strom: Überspannung, Donnerwetter, Blitzableiter | Dauerregen: Undicht, Regentanz, Regentonne |
| Ivy | Kalte Füsse: Frostschutz, Nordwind, Gefrierbeutel | Glatte Sache: Tauwetter, Schneepflug, Schlittschuhe |
| Ava | Grosser Auftritt: Luftholen, Grosse Bühne, Schallplatte | Aus voller Kehle: Bergecho, Selbstbewusst, Kirchenglocke |
| Tschiggi | Tief unten: Tiefer graben, Zeitkapsel, Schatztruhe | Gut versteckt: Rohdiamant, Alles verstecken, Spitzhacke |

## 16. Endsummen
| | vorhanden | neu | Etappe 2 |
|---|---|---|---|
| Hunde | 1 | 6 | 7 |
| Eigene Karten der Hunde | 38 | 6 × 30 = 180 | 218 |
| Neutrale Karten | 8 | 14 | 22 |
| Schrott und Flüche | 7 | 0 | 7 |
| Relikte | 31 | 6 × 6 + 10 + 9 = 55 | 86 |
| davon für alle | 25 | 10 + 9 = 19 | 44 |
| davon nur für einen Hund | 6 (Ronja) | 6 × 6 = 36 | 42 |
| Leckerli | 10 | 8 | 18 |
| Ereignisse | 12 | 12 | 24 |
| Gebiete | 3 | 3 | 6 |
| Maschinen | 17 | 11 | 28 |
| Gruppen | 48 | 42 | 90 |
| Stufen über 0 | 5 | 5 | 10 |
| Pakete | 5 | 12 | 17 |
| Schalter | 0 | 8 | 8 |

## 17. Verträglichkeit mit Etappe 1
- **Keine Kennung verschwindet oder wechselt die Bedeutung.** Karten, Relikte, Gruppen, Maschinen, Zustände und Ereignisse aus Etappe 1 bleiben. Einzige Änderung am Namen: `kurzschluss` heisst «Wackelkontakt».
- **`FASSUNG` bleibt 1.** Alle neuen Felder in Lauf, Kampf, Gegner, Karte und Auftrag sind freiwillig; fehlen sie, gilt das Verhalten aus Etappe 1. `laufpruefung.ts` prüft sie mit `darf(…)`.
- **Laufender Lauf aus Etappe 1:** Er geht mit demselben Zustand weiter. Ohne `gebiete` kommen nur Garten, Dorf und Werk vor. Neue neutrale Karten, Relikte, Leckerli und Ereignisse für alle können ab dem nächsten Fund auftauchen.
- **Derselbe Seed** gibt nach dem Update einen anderen Lauf als vorher, weil die Töpfe grösser sind. Ein angefangener Lauf merkt davon nur neue Funde. Gibt es nur ein Gebiet zur Auswahl, wird dafür nicht gewürfelt.
- **`FORTSCHRITT_FASSUNG` bleibt 1.** Neue Felder: `hunde`, `bosse`, `laeufeSeitHund`, `tage` (Datum → Punkte), je Hund `punkte` und `endlos`.
- **Fehlen `hunde` und `bosse`**, werden sie beim ersten Lesen aus dem alten Stand abgeleitet:
  - Bosse: mindestens ein Sieg mit Ronja heisst alle drei besiegt. Sonst zeigt der höchste Akt unter den letzten Läufen: Akt 2 heisst Schnitter, Akt 3 dazu Kehrmaschine. Eingegebene Seeds zählen nicht.
  - Hunde: die grössere Zahl aus besiegten Bossen und der Hälfte der beendeten Läufe (abgerundet), höchstens sechs. Im alten Stand sind aufgegebene Läufe mitgezählt; das fällt zugunsten des Spielers aus.
  - `laeufeSeitHund` beginnt bei 0. Der Titel zeigt neu geöffnete Hunde einmal.
- **Pakete, Punkte, Stufen, Sammlung, letzte Läufe** bleiben. `HOECHSTE_STUFE` steigt von 5 auf 10.
- **Älterer Tab, neuer Stand:** Unbekannte Kennungen gelten dort schon heute als «unbekannt», der Stand bleibt liegen. Unbekannte Felder im Fortschritt bleiben erhalten.
- **Nachweis:** ein echter Stand aus Etappe 1 als Testdatei, je einer auf der Wegkarte, mitten im Kampf mit offener Wahl und im Lohn, dazu ein Fortschritt mit Siegen. Alle laden, spielen bis zum Ende des Laufs und zählen richtig.

## 18. Abgleich mit Spec §11
| Vorgabe | Erfüllt in |
|---|---|
| Kraft 84, 72, 70, 64, 74, 74 | §2 bis §7 |
| Gaius: bis zu 10 Schutz bleibt, Rempler nach Schutz, verbrauchen die Hälfte | §2; Schaden je Wucht, Wucht ist die verbrauchte Hälfte |
| Hera: Bälle liegen beim Ziel, «Bring!» holt alle, jeder Rückweg trifft | §3; einzelne Rückwege geben Schutz oder Matt statt Schaden |
| Yuki: Nass stapelt, Kurzschluss verbraucht es und springt auf alle Nassen über | §4 |
| Ivy: −1 je Stapel, bei 6 eingefroren, Schwelle +3 | §5 |
| Ava: Echo zu Beginn des nächsten Zugs mit halber Kraft | §6 |
| Tschiggi: verdeckt ablegen, nach 2 Zügen kostenlos und verstärkt, «Ausbuddeln» früher | §7 |
| Startdeck, Startrelikt, mindestens 28 Karten, drei Spielweisen, 5 Relikte, eigenes Zeichen | §2 bis §7, je 30 Karten und 5 Relikte neben dem Startrelikt |
| Wald, Bach, Pass mit Boss, eigenen Gruppen, Ortsregel | §9 |
| Tageslauf, Endlos nach dem Werk, Eigene Regeln mit 6 bis 8 Schaltern | §10; Endlos auch nach der Vorhut |
| Neutrale Karten 20, Relikte mindestens 60, Leckerli 18, Ereignisse 24, Stufen 10 | §16 |
| Hunde freischalten (Spec §10) | §15 |

## 19. Entscheide mit Begründung
- **Rempler rechnen mit der verbrauchten Hälfte, nicht mit dem ganzen Schutz.** So hängen Kosten und Schaden zusammen, und keine Karte ist «Schaden gleich Schutz».
- **Kein Talent lässt allen Schutz für immer stehen.** Schwerpunkt hebt die Grenze nur an. Das hält Gaius angreifbar und Abstand zum Vorbild.
- **Bälle und Echos eines ausgefallenen Ziels gehen weiter**, statt zu verfallen. Sonst bestraft das Spiel genau den Zug, der gelungen ist.
- **Der Kurzschluss lässt das Nass der anderen stehen.** Nur so lohnt sich Verteilen neben Bündeln.
- **«Wackelkontakt» statt «Kurzschluss» für den Schrott.** Dasselbe Wort für Yukis stärkste Wirkung und eine Störkarte wäre für Zehnjährige unverständlich.
- **Eingefrorene verlieren ihre angezeigte Handlung ganz.** Würde sie nur verschoben, wäre Warten auf den grossen Schlag sinnlos, und genau das ist Ivys Frage.
- **Auch Bosse frieren ein.** Die steigende Schwelle bremst genug; eine Ausnahme müsste man erklären.
- **Echos ziehen keine Karten und geben keine Puste.** Das verhindert Schleifen und offene Wahlen am Zugbeginn.
- **Kein Talent lässt die erste Karte jedes Zugs zweimal wirken.** Das wäre die bekannte Echo-Form aus Slay the Spire.
- **Ausgebuddeltes ist verstärkt, kostet aber den normalen Preis.** Spec §11 sagt «kostenlos und verstärkt» nur für das Auftauchen nach 2 Zügen. Wäre auch Ausbuddeln gratis, liefe «Loch buddeln» mit «Ausbuddeln» ohne Ende.
- **Rückwege geben nie Puste.** Mit vielen Bällen zu Kosten 0 und «Einsammeln» liefe das Deck sonst ohne Ende.
- **Stirnlampe nur einmal je Zug.** Spürnase vergräbt gratis aus der Ablage, Ausbuddeln kostet ausgebaut 0 und holt alles zurück. Mit einer Karte für jede dritte aufgetauchte liefe das ohne Ende.
- **Ein gemeinsamer Faktor für Echo und Fundstück.** Eine Regel statt zwei, und der Kartentext zeigt immer fertige Zahlen.
- **22 neutrale Karten statt 20:** Zwei alte brauchen Schwung. Sie umzubauen hätte laufende Läufe verändert.
- **Kein Bossrelikt gegen Schlafen, Üben, Knochen oder Biss der Maschinen**, obwohl die Regeln dafür vorhanden sind: Das wären bekannte Relikte aus Slay the Spire. «Schlaflos» gibt es nur als Schalter.
- **Die Vorhut besteht aus drei Maschinen mit vorhandenen Bildern.** Ein Boss, bei dem man die Reihenfolge wählt, fehlte bisher.
- **Neue Gebiete erst nach dem ersten Sieg über den alten Boss.** Neulinge lernen zuerst die einfachen Orte.
- **Aufgegebene Läufe öffnen keinen Hund.** Sonst wäre zweimal Aufgeben der schnellste Weg.
- **Endlos gibt keine Punkte.** Der Sieg ist gebucht, und niemand muss weiterspielen, um etwas freizuschalten.

**Abstand zu Slay the Spire.** Alle 194 neuen Karten samt Ausbau sind aus dem Gedächtnis gegen das Vorbild geprüft, nicht gegen eine Liste. Dabei geändert oder verworfen: «5 Schutz, Schutz verfällt nächsten Zug nicht», «11 Schutz und 2 Matt für 2», «jeder Zugbeginn: Nass an alle», «1 Karte mehr je Zug» als Talent, «2 Puste im nächsten Zug», «4 Schutz jetzt und 4 später», ein Verdoppeln von Schutz oder Nass, Karten auf der Hand behalten, und je ein Relikt für «Maschine fällt aus: Puste und Karte» und «alle 3 Züge 1 Puste».

Was an der Ausgewogenheit offen ist, steht in [balance.md](balance.md).
