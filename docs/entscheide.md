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
- Verstärkte Gruppen in Akt 3 haben ×1.6 Kraft und ×1.3 Schaden, Kühlschrank und Küche ×1.35 und rund ×1.18. Gleich viel Schaden bei mehr Kraft wäre nur länger, nicht schwerer.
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
