# Nachweise
Hier steht nur, was wirklich gelaufen ist. **Offen** heisst: nicht gezeigt. Ändert sich das Spiel nach dem genannten Stand, ist die Prüfung zu wiederholen.

# Faire Gegner, Attribute, Händler, Seltenheit
Stand: 28. Dezember 2026.

| Was | Befehl | Ergebnis |
|---|---|---|
| Einheitentests | `npm test` | alle grün. Darin: 300 ganze Zufallsläufe mit der echten Auswahl, jeder Akt, jede Reihe und Art hat passende Gruppen, angezeigter Schaden gleich Treffer für jedes Attribut. |
| Schwierigkeit | `make schwierigkeit`, dann Nachmessung mit neuen Seeds | 72 bis 91 % der Stellen liegen wieder im Zielband, mindestens 95 % im doppelten. Einzelheiten in [balance.md](balance.md). |
| Alte Spielstände | eigenes Skript, nicht im Repo | je Durchgang 750 bis 980 Stände der Vorversion aus allen Lagen geladen und weitergespielt, ohne Fehler. Offene Spur-Kämpfe kamen darin kaum vor, sie sind getrennt mit 4608 Fällen geprüft. |
| Browserreihe, Chromium und WebKit ganz | `BLECH_STRENG=1 BLECH_ALLES=1 npx playwright test --project=…` | 776 von 780 grün, vier rot: zwei Tests, je in beiden Browsern. Einer war ein echter Fehler (zwei neue Reliktnamen ragten aus der Kachel), einer eine überholte Erwartung (Gaius' Lauf führt nicht mehr über den Pass, Yukis schon). Nach der Korrektur ist der Kacheltest in beiden Browsern grün, ebenso die Läufe von Gaius und Yuki, mit einer Ausnahme: Yukis Lauf in WebKit gelang bis zum Sieg, gilt aber als rot, weil einmal «ResizeObserver loop completed with undelivered notifications» in der Konsole stand (siehe [beobachtungen.md](beobachtungen.md)). **Die ganze Reihe ist danach nicht noch einmal gelaufen.** |

**Nicht geprüft:** Kein Mensch hat diesen Stand vor dem Veröffentlichen gespielt. Wie fair sich die Kämpfe anfühlen, zeigt erst das Spielen.

# Nach dem ersten Anspielen
Festes Fenster, Hinweise, Zielwahl, Kartensymbole, Vorschau aufs Zugende. Stand: 26. Dezember 2026. Regeln und Spielwerte sind gleich, darum keine neuen Balance-Läufe.

| Was | Befehl | Ergebnis |
|---|---|---|
| Einheitentests | `npm test` | alle grün. Die Vorschau aufs Zugende stimmt für alle Paare von Maschinen über sechs Runden mit dem echten Verlust überein, ebenso die Warnung vor dem Einschlafen bei wenig Kraft, mit und ohne Notfallkeks. |
| Browserreihe | `make abnahme` | 740 von 748 grün, acht rot: vier Tests, je in Chromium und WebKit. Einer war ein echter Fehler (der Titel wartete bei schlechtem Netz auf ein Hundebild), einer eine verschobene Ersatzstelle für fliegende Zeichen in zwei Tests, einer eine überholte Testannahme. Nach der Korrektur laufen `offline.spec.ts`, `hunde.spec.ts` und die Tests zur Pirouette in beiden Browsern: 112 von 112 grün. **Die ganze Reihe ist danach nicht noch einmal gelaufen.** |
| Bilder | `node tools/schau.mjs <Ordner>` | rund 60 angesehen, die meisten in 360x640 und 390x844, drei in 1280x800 |

**Nicht geprüft:** Das Rollen der Seite liess sich im Testbrowser nie nachstellen. Ob das Fenster auf dem echten Telefon steht und Listen sauber rollen, zeigt erst das Gerät. Ob die Hinweise Neulingen helfen, ebenso.

# Etappe 2
Zu [spec-hunde.md](spec-hunde.md); die Punkte 1 bis 8 aus [spec.md](spec.md) §13 gelten hier für jeden Hund und jeden Modus. Stand: 26. Dezember 2026, veröffentlicht als 5c91baf (Markierung `etappe-2`). Das Spiel darin ist dasselbe wie auf 5a2cba9, wo die Punkte 1 bis 3, 7 und 8 lokal geprüft sind; die Bilder zu Punkt 6 sind älter.

| Punkt | Befehl | Ergebnis | Stand |
|---|---|---|---|
| 1 Ganze Läufe über die Oberfläche | `npm run e2e -- laeufe.spec.ts` | Zehn Läufe, Chromium und WebKit, 20 von 20 grün: je Hund einer vom Titel bis zum Sieg, dazu Tageslauf, Eigene Regeln und Endlos. Zusammen kommen alle sechs Gebiete vor. Einzelheiten unten. | **belegt mit Hilfe:** Der Hund hat gleich nach dem Start 2000 Kraft |
| 2 Neu laden im Kampf | `npm run e2e -- abnahme.spec.ts` | Je Hund ein Kampf mit seiner Mechanik auf dem Feld: Schwung, Schutz mit Erholung, drei liegende Bälle, Nass, Frost mit eingefrorener Maschine, wartende Echos, Vergrabenes. Nach dem Neuladen gleicher Zustand und gleiche Anzeige, am Ende dasselbe Resultat wie derselbe Kampf ohne Browser und ohne Neuladen. 14 von 14 grün. | belegt |
| 3 Alles einmal ausgeführt | `npm test` | 2253 von 2253 grün. Jede Karte in beiden Fassungen, jedes Relikt, Leckerli, jede Handlung jeder Maschine und jede Möglichkeit jeder Spur, diese mit jedem Hund. `tests/sim/bots-alle.test.ts`: 2000 Zufallsläufe über alle Hunde, Gebiete, Stufen 0 bis 10 und Modi, 1 364 105 Befehle, 500 Siege, 1000 Niederlagen, 500 Läufe weit im Endlos, kein Fehler, kein Hänger. Damit auch die hinteren Akte drankommen, haben 1000 dieser Läufe 20 000 Kraft. | belegt |
| 4 Balance | [balance.md](balance.md) | Grob abgestimmt, die Feinabstimmung ist bewusst abgebrochen. Mehrere Ziele verfehlt, siehe unten. | **nicht erfüllt** |
| 5 Jede Karte in Siegen und Niederlagen | `node tools/balance.mjs --held <Hund> --neigung bot --laeufe 250 --reihe ABNAHME --frei alles` | 1000 Läufe je neuem Hund auf 5c91baf. Jede eigene Karte jedes Hundes kam in Siegen und Niederlagen vor. Keine Karte mit mindestens 30 Läufen liegt über dem Doppelten der mittleren Siegquote; am höchsten «Fell sträuben» mit Yuki, 81 % bei 44 % im Mittel. **Ausnahme:** Unschuldsblick (984-mal angeboten) und Jagdfieber (364-mal) nahm der Suchbot mit keinem der sechs. Beide wirken laut Tests richtig, sind ihm aber zu schwach. Aufräumen und Vorkosten nahm er so selten, dass bei einzelnen Hunden Sieg oder Niederlage fehlt. | **nicht ganz erfüllt:** zwei neutrale Karten nie genommen |
| 6 Bildschirmfotos | `node tools/schau.mjs <Ordner>` | 632 Bilder aus Chromium in 360x640, 390x844, 430x932 und 1280x800. Angesehen als verkleinerte Übersicht rund 100 davon: je Hund Wahl, Marktstand, Lohn, Kampf, die drei Aktbilder und das Schlussbild, dazu volle Sammlung, Stufen 6 bis 10 und Endlos. Die übrigen Bilder sind bei dieser Abnahme nicht angesehen, und die Bilder zeigen den Stand vor den Schlusskorrekturen. Zwei Fehler gefunden und behoben, siehe unten. | teilweise belegt |
| 7 Lesen spielt nie | `npm run e2e -- abnahme.spec.ts` | Je Hund ein Tipp auf jede eigene Karte und mehrmals über die Hand geglitten: kein Befehl. 14 von 14 grün. | belegt |
| 8 Offline und Spielstände | `npm run e2e -- offline.spec.ts abnahme.spec.ts` | Ohne Netz neu gestartet, mit jedem Hund von der Wahl bis zum Schlussbild, jedes Bild geladen. Drei Läufe aus Etappe 1 (Weg, Lohn, offene Wahl in Akt 3) laden unverändert und gehen weiter, der dritte bis zum Sieg; dafür bekommt der Hund nach dem Vergleich 900 Kraft. Grün in Chromium und WebKit. | lokal belegt |
| 8 Veröffentlichte Seite | `BLECH_URL=https://konstantinniedermann.github.io/ronja-blechbeisser/ npm run e2e -- start.spec.ts zusammenspiel.spec.ts laeufe.spec.ts abnahme.spec.ts offline.spec.ts` | Auf der echten Seite dieselben zehn Läufe wie in 1, dazu Neuladen, Lesen und Offline-Start: 52 grün in Chromium und WebKit, keiner rot. 60 weitere brauchen den eigenen Server und sind mit Grund übersprungen. ronja-td und ronja-jr sind weiter erreichbar. | belegt auf 5c91baf |

## Die Läufe zu Punkt 1
Jeder Schritt ist ein Tipp, jede dritte Karte wird gezogen. Kein Konsolenfehler, keine Antwort ab 400. Der Würfel ist je Lauf fest, darum sind Gebiete und Schritte in beiden Browsern gleich.

| Lauf | Gebiete | Kämpfe | Schritte im Kampf |
|---|---|---|---|
| Ronja | Garten, Dorf, Werk | 14 | 405 |
| Gaius | Wald, Bach, Pass | 15 | 432 |
| Hera | Wald, Bach, Pass | 15 | 318 |
| Yuki | Wald, Bach, Pass | 16 | 333 |
| Ivy | Wald, Bach, Pass | 16 | 485 |
| Ava | Garten, Bach, Werk | 14 | 311 |
| Tschiggi | Wald, Dorf, Werk | 16 | 651 |
| Tageslauf mit Hera, gezählt; der zweite Versuch ist Übung und zählt nicht | Garten, Bach, Pass | 15 | 369 |
| Eigene Regeln mit Tschiggi, Stufe 3, vier Schalter, bis zum Sieg, ohne Punkte | Garten, Dorf, Werk | 19 | 538 |
| Endlos mit Ava: Sieg, dann über den Boss von Akt 4 bis in Akt 5, dort aufgegeben | Garten, Dorf, Pass, dann Garten, Pass | 23 | 538 |

Die Läufe zeigen, dass alles über die Oberfläche geht, **nicht, dass das Spiel zu schaffen ist**: Die Spielweise greift fast nur an. Mit 900 Kraft schlief Gaius damit in Akt 2 ein. Ob ein Hund gewinnen kann, sagen nur die Zahlen der Bots.

## Gefunden und behoben
- **Lange Namen ragten in der Sammlung aus ihrer Kachel:** am deutlichsten Hochdruckreiniger. Schneekanone, Kirchenglocke und auf breiten Handys fünf weitere Relikte liefen über den Innenrand. Alle haben jetzt eine Trennstelle. Ein Test prüft alle Relikte und Maschinen bei 360 und 430 Breite.
- **«15 %» wurde am Zeilenende getrennt**, gesehen bei Stufe 6. Zahl und Prozentzeichen bleiben bei Stufen, Zuständen und Begriffen zusammen. Texte, die aus Bausteinen entstehen, haben weiter ein gewöhnliches Leerzeichen.
- **Dauerfrost** war nicht durch einen Test gesichert. Jetzt spielt Ivy mit schlankem Frostdeck 24 Kämpfe gegen das Werk: Höchstens 8 Handlungen fallen nacheinander aus. Senkt Frostluft die Schwelle wie früher um 2, wird der Test rot.

## Übrige Browsertests
Seit dem 29. Dezember 2026 zusammengelegt: Ronjas ganzer Lauf steht nur noch in `zusammenspiel.spec.ts`, Avas ist der Anfang des Endlos-Laufs. Um alle Läufe oben zu wiederholen, `laeufe.spec.ts zusammenspiel.spec.ts` angeben.

Ganze Browserreihe in Chromium und WebKit vor den Schlusskorrekturen: 668 von 668 grün in 35 Minuten, ohne die Tests dieser Abnahme.

Wiederholt auf dem veröffentlichten Stand 5c91baf, mit den Tests dieser Abnahme: **733 von 734 grün, einer rot.** Rot war «Namen in der Stapelliste» bei 390 Breite in WebKit. Der Name «Überschwemmung» füllt seine Zeile genau, und der Test mass, während das Fenster noch aufging und skaliert war. In Ruhe passt der Name. Der Test wartet jetzt das Ende der Bewegung ab: 120 von 120 grün. Am Spiel ist nichts geändert. Die ganze Reihe ist danach nicht noch einmal gelaufen.

## Balance, Abweichungen
Zahlen aus [balance.md](balance.md). Suchbot auf Stufe 0 mit allen Freischaltungen, 75 Läufe je Hund, in den neuen Gebieten 60. Unterschiede unter etwa 15 Punkten sind Zufall.
- **Ivy und Tschiggi gewinnen zu oft:** 67 und 72 % in den gewohnten Gebieten, angestrebt höchstens 50 %. Gaius (56 %) und Ava (50.7 %) liegen knapp darüber. In den neuen Gebieten liegt nur Ivy darüber (58 %).
- **Akt 1 schafft der Suchbot in 89 bis 100 %** der Läufe. Mit Hera und Gaius ist er für die umsichtige Spielerin schwerer als mit Ronja (49 und 56 gegen 83 %).
- **Stufe 7 ist nicht messbar schwerer als Stufe 6.** Die Stufen 5 bis 10 sind nur mit Ronja gemessen.
- **Nachgemessen mit 1000 Läufen je Hund** (Punkt 5), Siege des Suchbots: Hera 40, Yuki 44, Ava 46, Gaius 54, Ivy 61, Tschiggi 72 %. Spec §13 verlangt 12 bis 40 %; Hera liegt mit 40.2 % an der Grenze, alle anderen darüber.
- Tageslauf, Endlos und Eigene Regeln sind nicht auf Balance gemessen.

## Was niemand geprüft hat
- **Kein echtes Telefon, kein Mensch hat gespielt, niemand hat den Ton angehört.** Das gilt für Etappe 2 wie für Etappe 1.
- **Kein Lauf über die Oberfläche ohne verstärkte Kraft** mit einem der sechs neuen Hunde.
- Die Stufen 1, 2 und 4 bis 10 sind über die Oberfläche nicht gespielt, nur mit Bots.
- **Update von der veröffentlichten Etappe 1 auf Etappe 2:** Geprüft sind der Wechsel der Fassung und das Laden alter Stände je für sich, nicht beides zusammen auf der echten Seite.

# Etappe 1
Zu [spec.md](spec.md) §13. **Belegt auf** nennt den geprüften Commit; ändert sich danach das Spiel, ist die Prüfung zu wiederholen. Alles vom 26. Dezember 2026.

| Punkt | Befehl | Ergebnis | Stand |
|---|---|---|---|
| 1 Ganzer Lauf über die Oberfläche | `npm run e2e` | «ein ganzer Lauf vom Titel bis zum Sieg» in `zusammenspiel.spec.ts`: grün in Chromium und WebKit, nur über Tippen. Die Maschinen sind dafür geschwächt. | belegt auf b72ede1 |
| 2 Neu laden im Kampf, gleicher Seed | `npm test`, `npm run e2e` | Tests grün, im Browser in Chromium und WebKit. Dazu 30 Läufe des Suchbots, nach jedem der 12 018 Schritte gespeichert und neu geladen: Stand immer gleich, Ende gleich wie ohne Laden. | belegt auf b72ede1 |
| 3 Alles einmal ausgeführt, 2000 Zufallsläufe | `npm test` | Inhalte: Tests grün. `tests/sim/bots-zufall.test.ts` spielt 2000 Zufallsläufe über alle Stufen, mit und ohne Freischaltungen, ohne Fehler und ohne Endlosschleife. Dazu einmalig 2000 weitere mit anderen Seeds und einem Skript, das nicht im Repo liegt: ebenfalls ohne Fehler. | belegt auf b72ede1 |
| 4 Balance | siehe unten | Akt 1 mit dem Suchbot: 99.2 % statt 65 bis 85 %. Die übrigen Masse sind ohne Freischaltungen erreicht, mit allen nicht ganz. | **nicht erfüllt** auf b72ede1 |
| 5 Jede Karte in Siegen und Niederlagen | `node tools/balance.mjs --neigung bot --laeufe 250 --reihe ABNAHME --frei alles` | 1000 Läufe: jede angebotene Karte kam in Siegen und Niederlagen vor. Höchste Siegquote 57.3 % (Kuschelkönigin) bei 30.5 % im Mittel, also keine über dem Doppelten. Einige Karten sind selten genommen, Bellen und Mittagsschlaf nur in je 19 Läufen. | belegt auf b72ede1 |
| 6 Bildschirmfotos aller Schirme | `node tools/schau.mjs <Ordner>` | 64 Ansichten in 4 Grössen, 256 Bilder aus Chromium, alle angesehen: 360x640 und 390x844 als verkleinerte Übersicht, 430x932 und 1280x800 grösser, ein Teil davon verkleinert. Nichts abgeschnitten. Lesekarte und zehn Handkarten prüfen die Browsertests. | belegt auf b72ede1, Bilder nur aus Chromium |
| 7 Lesen spielt nie | `npm run e2e` | `kampf.spec.ts` und `zusammenspiel.spec.ts` ganz grün, Chromium und WebKit | belegt auf b72ede1 |
| 8 Offline, Installation, Update | `npm run e2e` | `offline.spec.ts` grün, Chromium und WebKit: Start ohne Netz, Einrichten des Zwischenspeichers. Nach dem Wechsel auf eine neue Fassung ist derselbe Lauf mitten im Kampf mit gleichem Zustand offen und geht weiter; Einstellungen und Fortschritt sind noch da. Die neue Fassung im Test hat andere Dateien, aber dieselben Spielregeln. Auf keinen Startbildschirm gelegt. | lokal belegt auf 4b6e571 |
| 8 Veröffentlichte Seite | `BLECH_URL=https://konstantinniedermann.github.io/ronja-blechbeisser/ make e2e ARGS="start.spec.ts zusammenspiel.spec.ts offline.spec.ts"` | Derselbe ganze Lauf wie in 1 bis zum Sieg, Neuladen mitten im Kampf und die Startseite: grün in Chromium und WebKit. Alle Dateien gesichert, in beiden Browsern; ohne Netz neu geladen geht der Kampf in Chromium weiter. In WebKit lässt sich das nur lokal prüfen. Was den eigenen Server braucht, überspringt der Lauf mit Grund. Dazu ein Sieg gegen ungeschwächte Maschinen, siehe unten. ronja-td und ronja-jr unverändert. | belegt auf af7bfb6 (Seite), Tests auf ed618b6 |
| Volle Abnahme | Inhalt von `make abnahme`, aufgeteilt | siehe unten | belegt auf b72ede1 |

## Volle Abnahme
Die Schritte von `make abnahme` liefen einzeln und teils nebeneinander, nicht als ein Befehl. Weggelassen ist nichts.

- **Lint, Bau, Prüfung für GitHub Pages:** in Ordnung (230 Dateien, 6.18 MB).
- **Browsertests:** 326 von 326 grün im ersten Anlauf, Chromium und WebKit, drei Teile zu je einem Arbeiter.
- **Unit-Tests:** Der erste Lauf war rot, 5 von 893. Der Rechner war stark belegt: Viermal war die Zeitgrenze überschritten, einmal das Mindesttempo der Simulation verfehlt (3995 statt 15 000 Karten je Sekunde). Die ganze Suite auf dem ruhigeren Rechner nochmals: 893 von 893 grün in 28 s. Grenzen unverändert.

**Danach auf 4b6e571** (Prüfgrenzen am CI, Symbol für Android im Webmanifest, Test zum Update; Regeln, Karten und Schirme unverändert): `offline.spec.ts` und `start.spec.ts` 22 von 22 grün in Chromium und WebKit, Lint, Bau und Prüfung für GitHub Pages in Ordnung. Unit-Tests wie am CI (`CI=1 BLECH_STRENG=1 npm test`): 893 von 893 grün. Mit den lokalen Grenzen (`npm test`) waren bei stark belegtem Rechner zuerst 4, dann 1 Test an Zeitgrenze oder Mindesttempo rot; auf dem ruhigen Rechner 893 von 893 grün in 30 s, Grenzen unverändert. Die übrigen Browsertests sind nicht wiederholt.

**Nach der Veröffentlichung auf ed618b6** (Namen in den Stapellisten grösser, kein Fokusrahmen um Fenstertitel, Tests für die veröffentlichte Seite): Unit-Tests 893 von 893 grün, Lint, Bau und Prüfung für GitHub Pages in Ordnung. Browsertests in Chromium und WebKit alle grün: `kampf` 188, `zusammenspiel`, `offline` und `schirme-haerte` 92, `schirme` und `start` 50. Gegen die veröffentlichte Seite 12 grün, 42 mit Grund übersprungen. `klaenge` und `zufall` sind nicht wiederholt.

## Punkt 4 im Einzelnen
Stufe 0, Suchbot, neue Seeds (Reihe `ABNAHME`):

```sh
node tools/balance.mjs --neigung bot --laeufe 125 --reihe ABNAHME                # 500 Läufe
node tools/balance.mjs --neigung bot --laeufe 250 --reihe ABNAHME --frei alles   # 1000 Läufe
```

| | Ziel | ohne Freischaltungen | mit allen |
|---|---|---|---|
| Akt 1 | 65–85 % | **99.2 %, nicht erfüllt** | **96.8 %, nicht erfüllt** |
| Sieg | 15–35 % | 28.6 % ± 4.0 | 30.5 % ± 2.9 |
| frei / Wirbel / Decke / Ruf | Faktor höchstens 2 | 26 / 22 / 33 / 34 %, Faktor 1.6 | 30 / 18 / 45 / 28 %, **Faktor 2.46, nicht erfüllt** |
| Median Karten | 180–320 | 256 | 281 |

**Warum Akt 1 nicht erfüllt ist:** Der Suchbot rechnet voraus und spielt besser als die meisten Menschen. Akt 1 ist darum auf Spielerinnen ohne Vorausrechnen abgestimmt: Die umsichtige soll ihn in 65 bis 85 % der Läufe schaffen, die einfache in mindestens 55 %. Gemessen sind 83.9 und 76.6 %. Beide Werte stammen von vor der Änderung an Deckenburg (5 auf 6 Schutz) und sind seither nicht neu gemessen. Begründung in [entscheide.md](entscheide.md).

**Weiter offen**, Einzelheiten in [balance.md](balance.md):
- Akt 2 ist für die Spielerinnen schwer, der Sieg der umsichtigen liegt nur knapp beim Ziel von 5 %. Gemessen vor der Änderung an Deckenburg.
- Stufe 1 und Stufe 3 sind für den Suchbot nicht messbar schwerer als die Stufe davor. Gemessen vor der Änderung an Deckenburg.
- Das Werk beendet 84.6 % der verlorenen Läufe, mit allen Freischaltungen 70.1 %. Ziel waren höchstens 45 % je Boss.
- Mit allen Freischaltungen gewinnt Decke deutlich öfter als Wirbel.
- Kartenpaare und Paketschwellen sind nicht mit diesem Stand geprüft.

## Was niemand geprüft hat
- **Kein echtes Telefon.** Alles lief in Chromium und WebKit auf einem Computer, mit nachgestellten Berührungen. Wie sich das Tippen anfühlt, wie flüssig es läuft und ob es auf dem iPhone Eigenheiten gibt, ist offen.
- **Den Ton hat kein Mensch angehört.** Gemessen sind Lautstärke, Länge und die Naht der Musikschleifen, nicht der Klang.
- **Kein Mensch hat gespielt.** Claude hat drei Läufe über die Oberfläche gespielt, alle auf Stufe 0. Im ersten entschied es bis zum Ende des zweiten Akts jeden Zug selbst, danach kämpfte ein Skript. In den beiden anderen entschied es jeden Zug selbst: Den zweiten verlor es in Akt 2. Den dritten spielte es auf der veröffentlichten Seite, WebKit, 390x844, ohne Testzugang, und gewann ihn gegen ungeschwächte Maschinen mit 38 von 72 Kraft und 430 Punkten.
- **Zurück-Taste in Chrome auf Android:** bekannte Grenze, siehe [entwicklung.md](entwicklung.md). Nie auf einem Gerät ausprobiert.
