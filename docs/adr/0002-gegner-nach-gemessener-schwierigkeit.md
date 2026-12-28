# ADR 0002: Gegner nach gemessener Schwierigkeit
Status: angenommen

**Entscheidung:** Jede Gruppe wird ohne und mit Attributen von den Bots durchgespielt (`make schwierigkeit`). Die Werte stehen als Tabelle im Spiel (`src/daten/varianten.ts`). Für jede Stelle im Lauf gibt es einen Zielwert (`src/daten/ziele.ts`), und die Auswahl (`src/sim/begegnung.ts`) nimmt nur Fassungen, die höchstens 15 % davon abweichen.

**Der Wert** ist der mittlere Verlust in Prozent der vollen Kraft, eine Niederlage zählt 100. Er kommt je zur Hälfte von der umsichtigen Spielerin und vom Suchbot, über alle Hunde gleich, mit Decks, wie man sie an dieser Stelle hat.

**Alternativen**
- *Von Hand in leicht und schwer einteilen:* So war es. Gemessen kostete ein Kampf am Anfang von Akt 1 mehr als einer am Anfang von Akt 3.
- *Aus Kraft und Schaden rechnen:* geht schnell, übersieht aber, was Maschinen zusammen anrichten, und genau darum geht es bei Attributen.
- *Im Spiel an die Kraft des Hundes anpassen:* Wer gut spielt, bekäme schwerere Gegner. Das bestraft gute Decks.

**Folgen:** Wer Karten, Relikte, Maschinen, Gruppen, Attribute oder Bots ändert, muss neu messen. Die Werte haben einen Zufallsfehler; mit `--pruefe` lässt sich nachmessen, wie gross er ist. Der Wert mittelt über zwei sehr verschiedene Spielweisen: Wer besser spielt als die Spielerin, verliert weniger als der Zielwert.
