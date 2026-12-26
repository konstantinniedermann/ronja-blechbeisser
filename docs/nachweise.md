# Nachweise Etappe 1
Zu [spec.md](spec.md) §13. Hier steht nur, was wirklich gelaufen ist. **Belegt auf** nennt den geprüften Commit; ändert sich danach das Spiel, ist die Prüfung zu wiederholen. **Offen** heisst: nicht gezeigt.

| Punkt | Befehl | Ergebnis | Datum | Stand |
|---|---|---|---|---|
| 1 Ganzer Lauf über die Oberfläche | `npm run e2e -- schirme.spec.ts schirme-haerte.spec.ts zusammenspiel.spec.ts kampf.spec.ts` | 296 von 296 grün auf 3148283. Darin je ein Lauf vom Titel bis zum Sieg in Chromium und WebKit, alles über Tippen. Die Maschinen sind dafür geschwächt. Dazu ein Sieg gegen ungeschwächte Maschinen in Chromium, gespielt von einem Skript über Tippen, auf dem Arbeitsstand kurz vor 05e0513. | 26.12.2026 | belegt auf 3148283 |
| 2 Neu laden im Kampf, gleicher Seed | `npm test`, dazu «mitten im Kampf neu geladen» in `zusammenspiel.spec.ts` | 864 von 864 grün, Browsertest grün in beiden Browsern, beides auf 3148283 | 26.12.2026 | belegt auf 3148283 |
| 3 Alles einmal ausgeführt, 2000 Zufallsläufe | `npm test` | Inhalte: grün. Zufallsläufe: 300 ohne Fehler | 26.12.2026 | **offen:** 2000 Zufallsläufe |
| 4 Balance | | | | **offen**, folgt mit den Bots |
| 5 Jede Karte in Siegen und Niederlagen | | | | **offen**, folgt mit den Bots |
| 6 Bildschirmfotos aller Schirme | `node tools/schau.mjs <Ordner>` | 64 Ansichten in 4 Grössen, 256 Bilder aus Chromium, alle als Übersicht verkleinert angesehen, einzelne in voller Grösse. Nichts abgeschnitten gefunden. | 26.12.2026 | **offen:** Wiederholung, Handkarten und Hinweise sind seither geändert |
| 7 Lesen spielt nie | wie Punkt 1 | Beide Dateien ganz grün auf 3148283, in beiden Browsern | 26.12.2026 | belegt auf 3148283 |
| 8 Offline, Installation, Update, veröffentlichte Seite | | | | **offen**, die Seite ist noch nicht veröffentlicht |
| Volle Abnahme | `make abnahme` | | | **offen** |

## Abweichung vom Mass in Punkt 4
Für Akt 1 gilt nicht der Suchbot, sondern Spielerinnen ohne Vorausrechnen: Die umsichtige soll ihn in 65 bis 85 % der Läufe schaffen, die einfache in mindestens 55 %. Der Suchbot spielt besser als ein Mensch und darf darüber liegen. Begründung in [entscheide.md](entscheide.md). Für Sieg, Spielweisen und Lauflänge gilt der Suchbot weiter.

## Was niemand geprüft hat
- **Kein echtes Telefon.** Alles lief in Chromium und WebKit auf einem Computer, mit nachgestellten Berührungen. Wie sich das Tippen anfühlt, wie flüssig es läuft und ob es auf dem iPhone Eigenheiten gibt, ist offen.
- **Den Ton hat kein Mensch angehört.** Gemessen sind Lautstärke, Länge und die Naht der Musikschleifen, nicht der Klang.
- **Kein Mensch hat gespielt.** Einen Lauf hat Claude bis zum Ende des zweiten Akts Zug für Zug über die Oberfläche entschieden, danach und in den weiteren Läufen spielte in den Kämpfen ein einfaches Skript, ebenfalls nur über Tippen.
- **Zurück-Taste in Chrome auf Android:** bekannte Grenze, siehe [entwicklung.md](entwicklung.md). Nie auf einem Gerät ausprobiert.
