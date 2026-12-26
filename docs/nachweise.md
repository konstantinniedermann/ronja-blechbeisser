# Nachweise Etappe 1
Zu [spec.md](spec.md) §13. Hier steht nur, was wirklich gelaufen ist. **Belegt auf** nennt den geprüften Commit; ändert sich danach das Spiel, ist die Prüfung zu wiederholen. **Offen** heisst: nicht gezeigt. Alles vom 26. Dezember 2026.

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

**Nach der Veröffentlichung auf ed618b6** (Namen in den Stapellisten grösser, kein Fokusrahmen um Fenstertitel, Tests für die veröffentlichte Seite): Unit-Tests 893 von 893 grün, Lint, Bau und Prüfung für GitHub Pages in Ordnung. Browsertests in Chromium und WebKit alle grün: `kampf` 188, `zusammenspiel`, `offline` und `schirme-haerte` 92, `schirme` und `start` 50. Gegen die veröffentlichte Seite 12 grün, 42 mit Grund übersprungen. `klaenge` und `zufall` sind nicht wiederholt. Veröffentlicht ist dieser Stand noch nicht.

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
