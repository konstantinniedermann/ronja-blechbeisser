# Ronja: Blechbeisser – Spezifikation
Stand 2026-12-25. «Vorgabe» stammt vom Auftraggeber oder wurde von ihm bestätigt, alles andere ist Entscheid des Planers. Alle Spielzahlen sind Startwerte; die Balance-Task darf sie ändern, die Regeln nicht.

## 1. Ziel
**Vorgabe:** Deckbuilding-Roguelite nach der Grundidee von Slay the Spire, im Hundeuniversum: Ronja gegen die Maschinen. Helden sind die Hunde, jeder mit eigener Mechanik. Zuerst erscheint eine vollständig spielbare Fassung nur mit Ronja (**Etappe 1**). Erst wenn sie online ist, folgen die anderen Hunde und mehr Karten, Relikte, Modi und Orte (**Etappe 2**).

**Vorgabe:** Handy im Browser, Hochformat, ein Lauf rund 30 Minuten und jederzeit unterbrechbar, ab etwa 10 Jahren. Akt 1 ist gut zu schaffen, der ganze Lauf gelingt erst nach einigen Versuchen, dazu höhere Stufen. Zwischen den Läufen wird nur Auswahl freigeschaltet, nie Stärke.

**Erfolg:** Eine Zehnjährige gewinnt den ersten Kampf ohne Erklärung von aussen. Ein Erwachsener verliert in Akt 2 und weiss, welche Karte er nächstes Mal nicht nimmt. Zwei Läufe mit Ronja fühlen sich verschieden an.

**Nicht-Ziele:** App Store, Mehrspieler, Käufe, Werbung, Tracking, Konten, Online-Bestenliste, Querformat auf dem Handy.
**Wäre ein Misserfolg:** Karten sind auf dem Handy schlecht lesbar. Man spielt versehentlich eine Karte. Ein Deck gewinnt immer. Karten, Namen oder Bilder sind aus Slay the Spire abgeschrieben: Übernommen wird nur das Prinzip.

## 2. Warum Hochformat
- Fürs Handy gemachte Kartenspiele sind hochkant: Dawncaster, Night of the Full Moon, Meteorfall, Grim Hand, Marvel Snap. Quer sind vor allem Fassungen von PC-Spielen: Slay the Spire, Balatro, Breach Wanderers.
- Tests zur Handyfassung von Slay the Spire bemängeln zu kleine Schrift, angeschnittene Karten, einen Finger über dem Text und versehentlich gespielte Karten.

Übernommen wird daraus:
1. **Fächer unten, Lesekarte darüber.** Handkarten zeigen nur Kosten, Bild, Name und Hauptzahl. Der ganze Text steht auf der Lesekarte, die gross über dem Finger erscheint.
2. **Lesen und Spielen sind getrennt.** Der erste Tipp liest, erst der zweite oder das Hochziehen spielt.
3. **Kurze Texte:** höchstens drei Zeilen je Karte, Fachwörter erklärt ein Tipp.
4. **Gegner oben, Hand unten.** Der Daumen verdeckt nie Absicht oder Lebenspunkte der Gegner.

## 3. Welt und Ton
Das alte Werk am Pass läuft wieder. Diesmal wartet Ronja nicht, bis die Maschinen kommen: Sie geht hinauf. Drei Akte: Garten, Dorf, Werk.
- Trockener Humor, knapp, nie niedlich. Kein Blut. Kein Hund stirbt: Wer keine Kraft mehr hat, legt sich hin und schläft ein.
- Hochdeutsch mit «ss», keine Emojis. Erzählt wird mit einem Bild und höchstens zwei Sätzen je Aktbeginn, überspringbar.

## 4. Kampfregeln
| Regel | Wert |
|---|---|
| Energie je Zug, heisst **Puste** | 3, verfällt am Zugende |
| Karten je Zug | 5, Hand höchstens 10 |
| Schutz | verfällt zu Beginn des eigenen nächsten Zugs |
| Gegner je Kampf | 1 bis 4 |
| Ablauf | Ziehen → Karten spielen → Zug beenden → Hand in die Ablage → Gegner handeln von links nach rechts |

- Leerer Nachziehstapel: Ablage mischen. Verbrauchte Karten sind für diesen Kampf weg.
- **Absicht:** Jeder Gegner zeigt vor deinem Zug, was er tut. Bei Angriffen steht der fertig gerechnete Schaden da, er passt sich laufend an (Matt, Markiert).
- **Arten:** Angriff, Trick, Talent (bleibt für den Kampf), Schrott (stört), Fluch (bleibt im Deck).
- **Eigenschaften:** Verbraucht, Flüchtig (verfällt am Zugende), Angeboren (in der ersten Hand), Bleibt (geht nicht in die Ablage).
- **Schaden:** `abrunden((Grund + Biss) × 0.75 bei Matt × 1.5 bei Markiert)`, mindestens 0. Zuerst Schutz, der Rest geht auf die Kraft.
- **Schutz:** `abrunden((Grund + Flink) × 0.75 bei Zerzaust)`.
- Sterben Held und letzter Gegner gleichzeitig, hat der Spieler verloren.

| Zustand | Wirkung | Läuft ab |
|---|---|---|
| Biss | +1 Schaden je Angriff und Stapel | nie |
| Flink | +1 Schutz je Karte und Stapel | nie |
| Matt | macht 25 % weniger Schaden | −1 je eigenes Zugende |
| Markiert | nimmt 50 % mehr Schaden | −1 je eigenes Zugende |
| Zerzaust | 25 % weniger Schutz aus Karten | −1 je eigenes Zugende |
| Struppig | wer angreift, nimmt je Treffer so viel Schaden | nie |
| Erholung | heilt am Zugende so viel, danach −1 | ja |
| Kuscheldecke | Schutz verfällt nicht | −1 je Zugbeginn |
| Dickes Blech | der nächste Zustand wird abgewehrt | −1 je Abwehr |

## 5. Ronja
72 Kraft. **Schwung:** Jede gespielte Karte gibt danach 1 Schwung, höchstens 10. Er bleibt zwischen den Zügen und beginnt jeden Kampf bei 0. **Pirouetten** entladen ihn: Sie wirken je Schwung und setzen ihn auf 0; die Pirouette selbst gibt danach keinen. **In Fahrt** gilt ab 5 Schwung und verstärkt einzelne Karten. Die Spannung: jetzt drehen oder weiter sammeln?

**Startdeck (10):** 4× Schnapper, 4× Ducken, 1× Pirouette, 1× Anlauf. **Startrelikt:** Alte Kuscheldecke (Kampfbeginn: 6 Schutz und 1 Kuscheldecke).

Drei Spielweisen, die sich mischen lassen: **Wirbel** (Schwung und Pirouetten), **Decke** (Schutz behalten und in Schaden wandeln), **Rudelruf** (die anderen helfen einmalig, Karten sind Verbraucht).

Schreibweise: 1/0 heisst Kosten 1, ausgebaut 0. Zahl in Klammern gilt ausgebaut. K = klein, M = mittel, S = selten.

| Karte | Art | Kosten | Wirkung |
|---|---|---|---|
| Schnapper (Start) | Angriff | 1 | 6 Schaden, ausgebaut 8 Schaden und 1 Schwung |
| Ducken (Start) | Trick | 1 | 5 Schutz, ausgebaut 7 Schutz und 1 Schwung |
| Pirouette (Start) | Angriff | 1 | Entladen: 2 (3) Schaden je Schwung an alle |
| Anlauf (Start) | Trick | 0 | 2 (3) Schwung |
| Doppelschnapper K | Angriff | 1 | 2× 4 (5) Schaden. In Fahrt: 3× |
| Rempler K | Angriff | 2 | 13 (17) Schaden, 1 (2) Markiert |
| Pfotenhieb K | Angriff | 0 | 4 (6) Schaden |
| Wadenbeisser K | Angriff | 1 | 6 (8) Schaden. Ist das Ziel schon Matt: 3 (4) Schwung, sonst 1 Matt |
| Aus vollem Lauf K | Angriff | 1 | 8 (11) Schaden. In Fahrt: 1 Karte ziehen |
| Im Vorbeirennen K | Angriff | 1 | 4 (6) Schaden, 3 (5) Schutz, 3 Schwung |
| Schütteln K | Angriff | 1 | 6 (9) Schaden an alle. In Fahrt: 4 (5) Schutz |
| Zerren K | Angriff | 1 | Mit Schutz 11 (14) Schaden, sonst 6 (8) Schaden und 2 Schwung |
| Haken schlagen K | Trick | 1 | 7 (10) Schutz. In Fahrt: 3 mehr |
| Schnüffeln K | Trick | 1 | 1 Karte abwerfen, 2 Schwung, 2 (3) Karten ziehen |
| Schwanzjagd K | Trick | 0 | 1 Karte ziehen, 3 (4) Schwung, Verbraucht |
| Einrollen K | Trick | 2 | 12 (16) Schutz, nächster Zug +1 Puste |
| Unter die Decke K | Trick | 1 | Mit Schutz: 4 (6) Schutz, 1 Kuscheldecke. Sonst: 8 (11) Schutz |
| Anknurren K | Trick | 0 | 1 (2) Matt, Verbraucht |
| Rückwärtsdreh M | Trick | 1 | Entladen: 5 (6) Schutz je Schwung |
| Freudentanz M | Trick | 1 | Entladen: 1 Karte ziehen je 2 Schwung (ausgebaut: 1 mehr), 4 Schutz |
| Wirbelwind M | Angriff | 2 | Entladen: je Schwung 6 (7) Schaden an zufälligen Gegner |
| Kurz antäuschen M | Trick | 1 | 5 (8) Schutz. Nächste Pirouette behält die Hälfte des Schwungs |
| Überschlag M | Angriff | 1 | 11 (14) Schaden. In Fahrt: 2 Puste, Verbraucht |
| Deckenwurf M | Angriff | 1 | 2 (4) Schaden und dazu dein halber Schutz, an alle |
| Deckenburg M | Trick | 2 | 6 (9) Schutz, 2 Kuscheldecke |
| Zottelfell M | Talent | 1 | 1 (2) Struppig, 1 Kuscheldecke |
| Ruf: Hera M | Angriff | 1 | 3× 4 (6) Schaden an zufällige Gegner, 2 Schwung, Verbraucht |
| Ruf: Gaius M | Trick | 2 | 14 (19) Schutz, 1 Kuscheldecke, Verbraucht |
| Ruf: Yuki M | Angriff | 1 | 6 (9) Schaden an alle. In Fahrt: 2 Markiert an alle, Verbraucht |
| Ruf: Ivy M | Trick | 1 | 3 (4) Matt an alle, Verbraucht |
| Ruf: Tschiggi M | Trick | 1/0 | 1 Karte aus der Ablage auf die Hand, sie kostet 0, Verbraucht |
| Ruf: Ava S | Trick | 0 | Die nächste Karte wirkt (ausgebaut: die nächsten 2 Karten wirken) zweimal, Verbraucht |
| Leitwölfin S | Talent | 1 | Je verbrauchte Karte 2 (3) Schwung |
| Dauerdreher S | Talent | 1/0 | Pirouetten setzen Schwung auf 2 statt 0 |
| Nicht zu bremsen S | Talent | 2/1 | In Fahrt zu Zugbeginn: +1 Puste, 5 Schutz |
| Zugluft M | Talent | 1 | Je 4 (3) gespielte Karten: 3 Schaden an alle |
| Kuschelkönigin S | Talent | 2/1 | Zugende: 3 Schutz. Bis zu 8 Schutz verfallen nie |
| Letzte Runde S | Angriff | 3 | Entladen: 8 (10) Schaden je Schwung an ein Ziel, Verbraucht |

Dazu **8 neutrale Karten** (jeder Hund): Leckerli teilen, Bellen, Tief durchatmen, Alter Knochen, Gute Nase, Sturkopf, Mittagsschlaf, Ausreisser. Wirkung legt Task 2 fest, einfach gehalten.
**Schrott und Flüche:** Schraube (unspielbar), Russ (unspielbar, Flüchtig), Ölfleck (für 1 Puste spielbar, Verbraucht; Zugende auf der Hand: 2 Schaden), Wackelkontakt (beim Ziehen −1 Puste); Flohstich (Zugende: 1 Kraft), Verfilzt (unspielbar), Schlechtes Gewissen (unspielbar, nicht entfernbar im Laden).

## 6. Weg durch den Akt
Drei Akte zu 9 Reihen plus Boss, 4 bis 5 Spalten, verzweigte Wege ohne Kreuzungen. Der ganze Akt ist von Anfang an sichtbar.

| Ort | Regel |
|---|---|
| Kampf | Reihe 1 immer. 10 bis 20 Knochen, 1 von 3 Karten, manchmal Leckerli |
| Harter Kampf | ab Reihe 4, 25 bis 35 Knochen, Relikt, 1 von 3 Karten |
| Schlafplatz | Reihe 9 immer, sonst ab Reihe 4. **Schlafen** (50 % Kraft) oder **Üben** (Karte ausbauen) |
| Marktstand | 5 eigene Karten, 1 neutrale (30 % billiger), 3 Relikte, 3 Leckerli, Karte entfernen (75, danach +25); Preise und Chancen in `docs/inhalt.md` |
| Fundkiste | Reihe 5 immer: 1 Relikt |
| Spur (Fragezeichen) | Ereignis; seltener Kampf, Stand oder Kiste |

Anteile ohne feste Reihen: Kampf 45, Spur 22, harter Kampf 14, Schlafplatz 12, Marktstand 7. Nie zwei gleiche besondere Orte hintereinander. Jeder Akt hat mindestens einen Weg mit einem Marktstand.
**Nach dem Boss:** volle Kraft, 1 von 3 seltenen Karten, 1 von 3 Bossrelikten. Karten erscheinen mit 62 % K, 34 % M, 4 % S; jede nicht seltene Karte hebt die Chance auf S um 1 Punkt, eine seltene setzt sie zurück.
**Leckerli** (Einmalhilfe, 3 Plätze): 10 Sorten in Etappe 1, zum Beispiel Kauknochen (10 Schutz), Quietschente (3 Matt an alle), Rinderohr (1 Puste, 8 Schutz), Wurstzipfel (15 Kraft), Knallerbse (12 Schaden an alle).

## 7. Relikte
Etappe 1: Startrelikt, 12 kleine, 8 mittlere, 5 seltene, 5 vom Boss. Jedes hat einen Auslöser und einen Satz Text. Leitlinie: Kleine helfen immer, mittlere belohnen eine Spielweise, Bossrelikte geben +1 Puste gegen einen spürbaren Nachteil. Beispiele:

| Relikt | Wirkung |
|---|---|
| Tennisball | erster Angriff je Kampf +10 Schaden |
| Trinknapf | nach jedem Kampf 4 Kraft |
| Discokugel | Kampfbeginn: 5 Schwung |
| Trillerpfeife | jede 3. Pirouette im Kampf gibt 1 Puste |
| Flickendecke | bei jedem 2. Zugende, an dem du Schutz hast: nächster Zug 1 Karte mehr |
| Megafon | Ruf-Karten kosten 1 weniger |
| Werkzeugkasten (Boss) | +1 Puste, Kampfbeginn 2 Ölflecke im Nachziehstapel |
| Batterie (Boss) | +1 Puste, Kampfbeginn 1 Wackelkontakt im Nachziehstapel |

Jede Spielweise von Ronja hat mindestens drei passende Relikte.

## 8. Maschinen
Feste oder leicht zufällige Muster, die man lernen kann, nie dreimal dieselbe Handlung. Jede Art stellt eine eigene Frage.

| Akt | Art | Kraft | Verhalten |
|---|---|---|---|
| 1 | Toaster (2 bis 4) | 13–17 | 8 Schaden; Aufheizen: +2 Biss |
| 1 | Waschmaschine | 46–50 | Schleudern 3× 5; Einweichen: 8 Schutz, 2 Zerzaust |
| 1 | Drohne | 30–34 | 11 Schaden; Anpeilen: 2 Markiert; Ausweichen: halber Schaden im nächsten Zug |
| 1 | Tumbler | 42–46 | wird jede Runde schneller: 6, 10, 14, 18, dann Pause |
| 1 hart | Mähroboter | 94 | getarnt: nimmt je Karte höchstens 9 Schaden, bis er angreift (21) |
| 1 hart | Mikrowelle | 92 | zählt 3 Runden herunter, dann 36; ab 28 Schaden in einem Zug bricht sie ab |
| 1 Boss | Der Schnitter | 174 | Muster Anlassen (12 Schutz, +2 Biss), Mähen 3× 4, Sprint 19; bei halber Kraft neues, schnelleres Muster |
| 2 | Geschirrspüler | 88 | beginnt mit 20 Schutz, der nicht verfällt; wirft Schrauben ins Deck |
| 2 | Boiler | 92 | 18 Schaden; platzt beim k.o.: 14 Schaden, wenn er unter Druck steht (sichtbar angezeigt) |
| 2 | Backofen | 100 | legt Ölflecke, danach 9 Schaden je Ölfleck im Kampf |
| 2 | dazu Maschinen aus Akt 1 | | in gemischten Gruppen; die Mikrowelle gibt anderen 8 Schutz |
| 2 hart | Kühlschrank | 130 | Eisfach: erste Karte jedes Zugs kostet +1; wirft 2 Toaster aus |
| 2 Boss | Die Kehrmaschine | 390 | saugt jede 3. Runde 2 Handkarten ein, sie kommen zurück, wenn sie 12 Schaden nimmt; ruft Toaster und bekommt dabei 3 Biss |
| 3 | verstärkte Fassungen und neue Gruppen | bis ×2 | dazu Laufband (109, beschleunigt andere) und Presse (160, droht zwei Runden, dann 44), beides bei Stärke 1.6 |
| 3 hart | Doppelschicht (Backofen und Boiler) | 2× 100 | stirbt einer, bekommt der andere 5 Biss |
| 3 Boss | Das Werk | 450 | beginnt sanft und wird immer stärker: Phase 1 Schild (10 Schutz je Runde), Phase 2 wirft Maschinen aus, Phase 3 ohne Schutz, 5 Biss mehr je Runde |

Laufband und Presse sind neue Modelle; bis sie stehen, kommen in Akt 3 nur verstärkte Fassungen vor.

Die Zahlen gelten bei Stärke 1. Jede Gruppe hat eine eigene Stärke (`staerke` in `src/daten/gruppen.ts`): Sie gilt ganz für die Kraft und zur Hälfte für den Schaden, über wie unter 1.

**Attribute.** Maschinen tragen bis zu zwei Attribute im Namen («verbeulter, stumpfer Toaster»). Sie schwächen, stärken oder helfen den anderen. Die Liste steht in `src/daten/attribute.ts`. Bosse und gerufene Maschinen haben keine.

**Wie schwer ein Kampf ist,** gibt die Stelle im Lauf vor. Gemessen wird der mittlere Verlust in Prozent der vollen Kraft, eine Niederlage zählt 100 (ADR 0002). Ziele, dazwischen eine gerade Linie:

| | Reihe 1 | 4 | 8 | hart, Reihe 4 → 8 | Boss |
|---|---|---|---|---|---|
| Akt 1 | 5 | 12 | 18 | 24 → 32 | 45 |
| Akt 2 | 14 | 20 | 26 | 34 → 42 | 50 |
| Akt 3 | 22 | 28 | 34 | 42 → 50 | 65 |

- Es kommen nur gemessene Fassungen vor, die höchstens 15 % (mindestens 2 Punkte) vom Ziel abweichen. Zuerst wird die Gruppe gewählt, nichts Gesehenes, solange es Neues gibt, dann ihre Fassung.
- 60 bis 75 % der gewöhnlichen Kämpfe haben Attribute, am Anfang weniger. Früh überwiegt Schwächendes, spät Stärkendes.
- Eine Spur, aus der ein Kampf wird, bringt die Gruppe aus ihrer Geschichte, wenn sie zur Reihe passt, sonst eine mit derselben Maschine, sonst eine beliebige passende.
- Im Endlos gelten die Ziele von Akt 3, der Zuschlag kommt obendrauf. Sind dort weniger als drei Gruppen passend, dürfen sie bis 25 % abweichen. Die Zuschläge aus Stufen und Eigenen Regeln kommen ebenfalls obendrauf, das weite Band gilt für sie nicht.

**Stufen (Etappe 1: 0 bis 5, Etappe 2: bis 10):** Jede gewonnene Stufe öffnet die nächste. 1 mehr harte Kämpfe und alle Maschinen ausser den Bossen +10 % Schaden, 2 Gegner +4 % Kraft, 3 Bosse +10 % Schaden, 4 Schlafen heilt 15 %, 5 Start mit einem Fluch; 6 bis 10 legt Etappe 2 fest.

## 9. Bedienung und Bild
```
┌────────────────────────┐ 390 × 844
│ ♥58/72  ⬭123  II   ☰  │ Kraft, Knochen, Deck, Menü
│ [Relikte … wischbar]   │
│     ⚔8     ⚔3×3        │ Absicht über jedem Gegner
│   (Toaster) (Waschm.)  │ Gegner obere Hälfte
│    ▓▓▓░     ▓▓▓▓       │
│  (Ronja)               │ Held links unten, grösser
│   ▓▓▓▓░ ⛨5  Schwung 6 │ Schwungleiste nur bei Ronja
│ (3/3)      [Zug beenden]│
│  ╱▔╲╱▔╲╱▔╲╱▔╲╱▔╲       │ Fächer, untere 28 %
│ 12 ⟲            4 ⟳    │ Stapel
└────────────────────────┘
```
Die Zeichen stehen für Symbole aus `public/assets/symbole/`.
- **Karte lesen:** antippen oder mit dem Finger über den Fächer gleiten. Die Lesekarte (mindestens 220 × 300 CSS-Pixel, Text mindestens 16) steht über der Hand und verdeckt weder Absichten noch den Finger.
- **Karte spielen:** gewählte Karte nochmals antippen, Ziel antippen oder hochziehen. Bei mehreren Gegnern braucht ein Angriff immer ein Ziel; beim Ziehen zeigt eine Linie dorthin. Loslassen in der Handzone bricht ab.
- **Vorschau:** Ist ein Ziel gewählt, zeigt der Balken den kommenden Verlust. Karten rechnen Biss, Matt und Markiert ein, veränderte Zahlen sind grün oder rot und tragen einen Pfeil.
- Nicht bezahlbare Karten sind dunkler. «Zug beenden» leuchtet erst, wenn nichts mehr spielbar ist, und fragt nicht nach.
- Fachwörter im Text sind unterstrichen, ein Tipp erklärt sie. Gegner antippen: Zustände, Absicht im Klartext.
- Hand bis 10 Karten: ab 6 enger, die gewählte schiebt die anderen zur Seite. Tippflächen mindestens 44 CSS-Pixel.
- Computer: Spielfeld in der Mitte, höchstens 520 breit; Maus, Tasten 1 bis 0, E für Zugende, Escape. Handy quer: Hinweis zum Drehen. Prüfgrössen 360 × 640, 390 × 844, 430 × 932, 1280 × 800.
- **Fenster:** Die Seite steht fest und rollt nie. Nur lange Listen rollen, in ihrem Rahmen.
- **Kleine Karten** zeigen bis zu drei Wirkungen als Symbol mit Zahl, automatisch aus den Bausteinen. Gestrichelt: nur unter einer Bedingung. Ein Plus: Es gibt noch mehr. Spricht der Text von einer Eigenheit des Hundes (Rempeln, Echo, Nass …), die unter den Wirkungen fehlt, steht ihr Symbol auf hellem Grund darunter; bei drei Wirkungen weicht ihm die letzte. Alles steht links, weil im Fächer nur dieser Rand sichtbar bleibt. Rechts steht die Kartenart.
- **Wort und Symbol:** Fachwörter mit Symbol tragen es auch im Text der grossen Karte und in ihrer Erklärung. Die Zuordnung steht nur in `src/ui/kartenzeichen.ts`.
- **Ziel wählen:** Fehlt einer gewählten Karte oder einem Leckerli das Ziel, tragen die Maschinen Zielmarken, und ein Satz sagt, was zu tippen ist, bis es geschieht.
- **Was das Zugende kostet:** Über «Zug beenden» steht die Kraft, die verloren geht. Schutz der gewählten Karte ist abgezogen. Rot und pochend: Der Hund schliefe ein. Was vom Zufall abhängt, zählt nicht mit.
- **Einführung:** im ersten Kampf sieben Schritte (Ziel, Absicht, lesen, spielen, Puste, Schutz, Zug beenden), je höchstens zwölf Wörter, überspringbar.
- **Hinweise:** Danach wird jede Mechanik und jeder Ort einmal erklärt, sobald sie vorkommen, im Kampf höchstens eine je Runde. Ein Schalter in Einstellungen und Pause stellt alles ab, auch die Einführung. «So wird gespielt» ist die Hilfe zum Nachschlagen und bleibt immer da.
- **Ziel des Spiels:** Der Auftakt zeigt die drei Stationen bis zum Werk, der Weg den Boss des Akts, Titel und Schlussbild den nächsten Hund oder das nächste Paket.
- **Figuren:** Bilder sind vorgerendert, Atmen, Ausfall, Rückstoss, Wackeln und Zerfall macht CSS oder die Web Animations API. Ein Angriff dauert höchstens 450 ms, Schnellmodus halbiert alles. `prefers-reduced-motion` schaltet Wackeln und Blitze ab.
- **Kartenbilder:** Hund in passender Pose vor farbigem Grund, ohne Beiwerk; nur Schrott und Flüche zeigen dazu ein Ding. Farbe und Zeichen je Art. Die Seltenheit zeigt allein der Rand, in Farbe und Form.
- **Machbarkeit belegt:** `docs/referenz/buehne.webp`, entstanden mit `grafik/deck.py`. Zu beheben: Der Weg im Garten endet vorne mit einer harten Kante.
- **Ton:** Musik aus ronja-td (vom Auftraggeber mit Suno erzeugt): Menü, Geschichte, Garten, Wald, Dorf, Bach, Werk, Boss. Geräusche erzeugt der Browser. Beides einzeln abschaltbar.

## 10. Fortschritt
- **Zwischenstand:** nach jedem Befehl gespeichert, auch mitten im Kampf. Zufall steckt im gespeicherten Zustand: Neu laden ändert keine Karte und kein Resultat. Ein Stand aus einer unverträglichen Fassung wird mit einem Satz verworfen, nie mit Absturz.
- **Punkte:** Reihen × 5 + harte Kämpfe × 15 + Bosse × 50 + Sieg 100, mal (1 + 0.1 × Stufe).
- **Freischalten:** Punkte füllen eine Leiste. Etappe 1 hat 5 Pakete zu je 3 Karten oder Relikten (die auffälligeren aus §5 und §7). Etappe 2: Jeder Boss, den man zum ersten Mal besiegt, öffnet einen Hund, spätestens nach je zwei beendeten Läufen kommt der nächste; dazu Pakete je Hund.
- **Sammlung:** alle Karten, Relikte und Maschinen, Unbekanntes als Umriss. **Letzte Läufe:** 20 Einträge mit Deck, Relikten und wer den Lauf beendet hat.
- Alles bleibt auf dem Gerät. Seriennummer des Laufs (Seed) anzeigbar und eingebbar; solche Läufe schalten nichts frei.

## 11. Etappe 2
**Vorgabe:** Beginnt erst, wenn Etappe 1 online und geprüft ist.

| Hund | Kraft | Mechanik | Spannung |
|---|---|---|---|
| Gaius | 84 | **Standfest:** Bis zu 10 Schutz bleibt immer. Rempler machen Schaden nach Schutz und verbrauchen die Hälfte davon | Schutz behalten oder zuschlagen |
| Hera | 72 | **Apportieren:** Gespielte Bälle liegen beim Ziel. «Bring!» holt alle zurück auf die Hand, jeder Rückweg trifft nochmals | Bälle liegen lassen oder Hand füllen |
| Yuki | 70 | **Nass:** stapelt sich auf Gegnern. Kurzschluss verbraucht Nass, Schaden je Stapel springt auf alle Nassen über | verteilen oder bündeln |
| Ivy | 64 | **Frost:** je Stapel −1 Angriffsschaden. Bei 6 Stapeln friert die Maschine ein und setzt aus, danach steigt ihre Schwelle um 3 | jetzt einfrieren oder vor dem grossen Schlag |
| Ava | 74 | **Echo:** Karten mit Echo wirken zu Beginn des nächsten Zugs nochmals mit halber Kraft | jetzt oder später stark |
| Tschiggi | 74 | **Vergraben:** legt eine Handkarte verdeckt ab. Nach 2 Zügen taucht sie kostenlos und verstärkt auf, «Ausbuddeln» holt sie früher | heute verzichten für übermorgen |

- Je Hund ein Startdeck, ein Startrelikt, mindestens 28 eigene Karten mit drei Spielweisen, 5 eigene Relikte, ein eigenes Zeichen auf dem Bildschirm für die Mechanik. Verwandt ist erlaubt, kopiert nicht: Keine Karte eines Hundes ist nur eine umbenannte von Ronja.
- **Orte:** je Akt eine zweite Variante mit eigenen Gruppen und eigenem Boss: Wald (Der Häcksler), Bach (Die Pumpe), Pass (Vorhut des Werks). Jede Variante hat eine Ortsregel.
- **Modi:** Tageslauf (gleicher Seed und Hund für alle, nach Ortsdatum), Endlos nach dem Werk, Eigene Regeln (6 bis 8 Schalter, ohne Freischalten).
- Mehr Inhalt: neutrale Karten auf 20, Relikte auf mindestens 60, Leckerli auf 18, Ereignisse auf 24, Stufen auf 10.

## 12. Technik
Entscheid und Alternativen: `docs/adr/0001-techstack.md`.
- `src/sim/` und `src/daten/` kennen weder DOM noch `Date` noch `Math.random`. Zustand ist reines JSON. Ein Befehl hinein, neuer Zustand und Ereignisse für die Darstellung heraus.
- Karten, Relikte und Gegner sind Daten aus wenigen Bausteinen. **Kartentexte entstehen aus denselben Bausteinen**, damit Text und Wirkung nie auseinanderlaufen.
- Keine Laufzeit-Abhängigkeiten. Alle Pfade relativ, Speicherschlüssel und Caches beginnen mit `ronja-blechbeisser`: Die Domain wird mit den anderen Spielen geteilt.
- Offline nach dem ersten Laden, auf den Startbildschirm legbar. Titel ≤ 2 MB vor der Musik, gesamt ≤ 25 MB.
- **Freigegeben:** Pakete in `package.json`, Blender über `grafik/blender.sh`, öffentliches Repo `konstantinniedermann/ronja-blechbeisser`, Push auf `main` und Veröffentlichung auf GitHub Pages in beiden Etappen.
- **Privates bleibt draussen:** keine Fotos, Adressen, echten Personen.

## 13. Nachweise
**Etappe 1**
1. Ein ganzer Lauf vom Titel bis zum Sieg gelingt im Browser (Chromium und WebKit), gesteuert über die Oberfläche.
2. Neu laden mitten im Kampf führt zum gleichen Zustand; derselbe Seed mit denselben Befehlen gibt dasselbe Resultat.
3. Jede Karte, jedes Relikt, jedes Leckerli und jede Gegnerhandlung ist in Tests mindestens einmal ausgeführt; 2000 Zufallsläufe ohne Fehler oder Endlosschleife.
4. Balance mit dem Suchbot, 500 Läufe auf Stufe 0: Akt 1 geschafft 65 bis 85 %, Sieg 15 bis 35 %. Keine Spielweise gewinnt mehr als doppelt so oft wie die schwächste. Median eines Laufs 180 bis 320 gespielte Karten.
5. Jede Karte wurde vom Bot in Siegen und Niederlagen genommen; Ausreisser (Siegquote über dem Doppelten des Mittels) sind behoben oder begründet.
6. Bildschirmfotos aller Schirme in allen Prüfgrössen angesehen: nichts abgeschnitten, Lesekarte vollständig, zehn Handkarten bedienbar.
7. Versehentliches Spielen: Test zeigt, dass ein einzelner Tipp oder ein Gleiten über die Hand nie eine Karte spielt.
8. Offline-Start, Installation, Spielstand nach Update geprüft. Veröffentlichte Seite mit demselben Lauf wie in 1 geprüft.

**Etappe 2:** Punkte 1 bis 8 für jeden Hund und jeden Modus. Siegquote je Hund mit dem Bot 12 bis 40 %. Spielstände aus Etappe 1 bleiben gültig.
