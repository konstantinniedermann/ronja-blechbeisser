# Entscheide
Je Zeile ein Entscheid während der Umsetzung. Grundsätzliches steht in `docs/adr/`.

- Integriert wird bis zur ersten Veröffentlichung direkt auf dem lokalen `main`; Etappe 2 entsteht auf `etappe-2`.
- Inhalte, die die Spec offen lässt (Relikte, Leckerli, neutrale Karten, Pakete), stehen in `docs/inhalt.md`.
- «Überschlag» ist immer Verbraucht; In Fahrt gibt er zusätzlich 2 Puste.
- «Ruf: Yuki» trifft alle Maschinen, Schaden wie Markiert.
- Auch das Startdeck von Stufe 5 trägt den Fluch «Schlechtes Gewissen», weil man ihn im Laden nicht loswird.
- Leckerli lassen sich wegwerfen, sonst blockieren volle Plätze den Lohn.
- Startknochen: 60. Die Spec nennt keinen Wert.
- Je Spielweise ist eine seltene Karte von Anfang an offen, sonst gäbe es vor dem ersten Paket nie eine.
- Ein Spur-Kampf steht als `spur.kampf` im Zustand, damit er Speichern und Laden übersteht.
- Auch zwei Spuren folgen sich auf dem Weg nie. Was sich hinter einer Spur verbirgt, zählt dabei nicht mit: Man sieht es vorher nicht.
- Jede Gruppe hat eine eigene Stärke. Für den Schaden gilt der halbe Zuschlag: Gleich viel Schaden bei mehr Kraft wäre nur länger, nicht schwerer.
- Die angezeigte Absicht rechnet mit, was Maschinen weiter links im selben Zug vorher tun.
- «Schwanzjagd» ist Verbraucht und «Freudentanz» kostet immer 1: Beide zogen sich sonst gegenseitig ohne Ende, und ein Deck, das immer gewinnt, wäre laut Spec ein Misserfolg.
- Drei Karten, der Ölfleck und neun Relikte haben neue Wirkungen: Die alten entsprachen samt Zahlen bekannten Inhalten aus Slay the Spire. Übernommen wird nur das Prinzip.
- Gleiche Maschinen in einer Gruppe beginnen versetzt, damit sie nicht alle in derselben Runde zuschlagen.
- Einen Kampf kann man aufgeben. Mit einem Deck ganz ohne Angriffe endet er sonst nie.
- Ein zweiter Tipp spielt nur, wenn er wirklich der gewählten Karte gilt. Zwei Tipps auf verschiedene Karten wählen immer nur aus.
- «Ein Angriff höchstens 450 ms» gilt je Schlag; eine ganze Karte mit mehreren Treffern dauert höchstens 900 ms.
- Ab sechs Handkarten sind die sichtbaren Streifen schmaler als 44 Pixel. Dort wählt man durch Gleiten.
- Akt 1 wird an Spielerinnen ohne Vorausrechnen gemessen, nicht am Suchbot: Die umsichtige soll ihn in 65 bis 85 % der Läufe schaffen, die einfache in mindestens 55 %. Der Suchbot spielt besser als ein Mensch und darf in Akt 1 über den 85 % aus Spec §13.4 liegen. «Akt 1 ist gut zu schaffen» (Spec §1) geht vor. Für Sieg, Spielweisen und Lauflänge gilt der Suchbot weiter.
- Stufe 1 bringt ausser mehr harten Kämpfen auch etwas mehr Schaden aller Maschinen ausser Bossen. Harten Kämpfen kann man ausweichen, und sie geben Relikte.
- Auf Stufe 4 heilt Schlafen 15 statt 25 %. Mit 25 % war sie nicht messbar schwerer als Stufe 3.
- Zwei Tipps im Abstand weniger Pixel gelten als Doppeltipp, auch wenn dazwischen eine Kartenkante liegt. Gespielt wird die zuerst gewählte Karte.
- Am CI verlangt der Tempotest nur 3000 statt 15 000 Karten je Sekunde, und die Zeitgrenzen sind weiter: Der Rechner dort ist langsamer, und das Tempo ist lokal geprüft.

## Etappe 2
Die Regeln der Hunde, Orte und Modi sind in `docs/spec-hunde.md` §19 begründet. Hier steht, was sich beim Bauen ergab.

- **Balance ist bewusst nur grob.** Das Ziel aus Spec §13, 12 bis 40 % Siege je Hund, ist nicht erreicht: Ivy und Tschiggi gewinnen mit dem Suchbot klar zu oft, Gaius und Ava etwas. Zuerst soll gespielt werden, danach nachgestellt. Zahlen in `docs/balance.md`.
- Die Kraft der Hunde bleibt, wie in der Spec vorgegeben. Nachgestellt wird über Karten, Relikte und Maschinen.
- Ein zweites gleiches Talent mit «je» wirkt zusätzlich. Eine Karte ohne Wirkung versteht niemand.
- Die Stirnlampe wirkt nur einmal je Zug, sonst entsteht eine Kette ohne Ende.
- Ein Echo, das nichts bewirken kann, verbraucht weder Bergecho noch Kirchenglocke.
- «Als erste Karte» gilt für ein Echo immer: Es zählt der Augenblick, in dem es hallt.
- Boni gegen Eingefrorene zählen, was vor dem Treffer war, auch wenn er die Maschine erledigt oder auftaut.
- Frostbeule hebt zuerst die Schwelle, dann kommt der Frost.
- In sehr kleinen Decks darf der erste Zug einmal an die Grenze von 60 Karten kommen, wenn er auch ohne sie von selbst endet.
- Die Wärmflasche gibt es nur bei Ronja, weil nur sie Schwung hat.
- Akt- und Schlafbilder gibt es je Hund. Unter «Ava schläft ein» soll nicht Ronja liegen.
- Wer nach einem Absturz den Lauf verwirft, behält Punkte, Bosse und neue Hunde.
- Sechs neue Maschinen und der Wald haben eigene Bilder statt der Ersatzbilder aus der ersten Fassung der Spec.

## Nach dem ersten Anspielen
Regeln und Spielwerte sind gleich geblieben, darum gibt es keine neuen Balance-Läufe.

- Hinweise kommen, wenn etwas zum ersten Mal vorkommt, statt alle am Anfang. Eine lange Einführung liest niemand.
- Auf den Schirmen gilt ein Hinweis als gelesen, sobald er dasteht. Er sperrt nichts; wer weitergeht, sieht ihn nicht nochmals.
- Wer schon gespielt hat, bekommt die Einführung nicht nochmals, die neuen Hinweise aber schon.
- Bei offener Lesekarte verschwindet die Hinweisblase. Was dann zu tun ist, steht über den Maschinen.
- Der Satz zur Zielwahl verdeckt so lange die Relikte, aber nie eine Absicht.
- Die Vorschau am Zugende rechnet mit derselben Regel wie der Gegnerzug, auf einer Kopie. Eine zweite Rechnung würde irgendwann abweichen.

## Gegner nach gemessener Schwierigkeit
Warum gemessen und nicht geschätzt wird, steht in ADR 0002.

- Unter Stärke 1 sinkt auch der Schaden, zur Hälfte wie darüber. Sonst müssten manche Gruppen auf ein Drittel ihrer Kraft hinunter, und ihre Muster kämen nicht mehr zum Zug.
- Die umsichtige Spielerin spielt je Deck dreimal, der Suchbot einmal. Sie streut mehr und rechnet viel schneller; im Wert zählen beide gleich viel.
- Was offensichtlich nirgends passt, sortiert ein grober Lauf nur mit der Spielerin aus. In der Tabelle stehen nur genau gemessene Werte.
- Im Endlos haben Gruppen aus Akt 1 und 2 eigene Werte, gemessen mit Decks aus Akt 3 und dem festen Zuschlag ihres Gebiets.
- Bei einer Spur, die zum Kampf führt, steht nur noch «Kampf». Wer kommt, hängt von der Reihe ab, und versprochene Maschinen müssten sonst auch kommen, wenn sie dort zu schwer sind.
- Fällt eine Maschine mitten im eigenen Angriff an «Struppig» aus, zeigt ihre Absicht nur die Treffer, die noch kommen.
- Im Endlos dürfen Kämpfe bis 25 % neben dem Ziel liegen, wenn sonst weniger als drei Gruppen passen. Etwas daneben ist besser als immer derselbe Kampf.
- Je Gebiet gibt es eine Teamgruppe aus vorhandenen Maschinen: Mikrowelle und Seilwinde schützen die anderen, Laufband und Seilwinde machen sie stärker.
