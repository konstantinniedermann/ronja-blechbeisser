# Inhaltsliste Etappe 1
Ergänzt Spec §5 bis §8, wo sie nur Beispiele nennt. Kennungen gelten für Daten und Bilddateien. Zahlen sind Startwerte.

## Bildnamen
- Zustand `symbole/zustand_<id>`, Relikt `symbole/relikt_<id>`, Leckerli `symbole/leckerli_<id>`, Ort auf dem Weg `symbole/ort_<art>`, Absicht `symbole/absicht_<art>`, Anzeige `symbole/{kraft,schutz,puste,schwung,knochen,deck,ablage,nachziehen,verbraucht,menue,stern,krone,selten_klein,selten_mittel,selten_selten}`, Kartenart `symbole/art_<art>`.
- Kartenbild: `karten/<hund>_<pose>`; Posen: biss bellen heulen wurf graben stampfen schuetteln lauf sprung fall pirouette sitz schmusen liegen wache. Rufkarten zeigen den gerufenen Hund. Das Zusatzsymbol ist ein Name aus `symbole/`.
- Figuren: `figuren/ronja_{ruhe,ausholen,angriff,treffer,muede,dreh0..5}`, `figuren/<maschine>_{0,1,ko}`, beim Werk `werk_p{1,2,3}_{0,1}` und `werk_ko`.
- Orte: `orte/<ort>`. Akt 1 garten und obst, Akt 2 markt und gassen, Akt 3 berg und hof (Boss: jeweils der zweite).
- Maschinen: toaster waschmaschine drohne tumbler maehroboter mikrowelle schnitter geschirrspueler boiler backofen kuehlschrank kehrmaschine laufband presse werk. Weichen die Namen in `grafik/` ab, gelten beim Ausgeben diese hier.

## Zustände
biss flink matt markiert zerzaust struppig erholung decke blech; für Karten: vorrat (nächster Zug +Puste), taeuschung (Kurz antäuschen), doppelt (Ruf: Ava); Talente: leitwoelfin dauerdreher nichtZuBremsen zugluft kuschelkoenigin (Zottelfell hat keinen eigenen Zustand, es gibt Struppig und Kuscheldecke); Maschinen: tarnung ausweichen eisfach druck blechpanzer (Schutz verfällt nicht) bund (Doppelschicht) schnell (Tumbler, Laufband).

## Relikte (31)
| id | Name | Stufe | Wirkung |
|---|---|---|---|
| kuscheldecke | Alte Kuscheldecke | Start | Kampfbeginn: 6 Schutz, 1 Kuscheldecke |
| tennisball | Tennisball | klein | erster Angriff je Kampf +10 Schaden |
| trinknapf | Trinknapf | klein | nach jedem Kampf 4 Kraft |
| quietschball | Quietschball | klein | Kampfbeginn: 1 Karte ziehen, 3 Schutz |
| halsband | Geflochtenes Halsband | klein | jeder 7. Trick im Kampf: 1 Flink |
| zeckenzange | Zeckenzange | klein | Kampfbeginn: 1 Dickes Blech, 3 Schutz |
| knochenbeutel | Knochenbeutel | klein | nach jedem Kampf 8 Knochen mehr |
| klettenkranz | Klettenkranz | klein | Kampfbeginn: 2 Struppig, 4 Schutz |
| futtersack | Voller Futtersack | klein | volle Kraft steigt um 8 |
| thermosflasche | Thermosflasche | klein | im 2. Zug: 1 Puste und 1 Karte mehr |
| waermflasche | Wärmflasche | klein | Zugende ohne Schutz: 3 Schutz, 1 Schwung |
| hundepfeife | Hundepfeife | klein | Kampfbeginn: 1 Matt an alle |
| kauseil | Kauseil | klein | jeder 8. Angriff im Kampf: 1 Biss |
| discokugel | Discokugel | mittel, Wirbel | Kampfbeginn: 5 Schwung |
| trillerpfeife | Trillerpfeife | mittel, Wirbel | jede 3. Pirouette im Kampf: 1 Puste |
| brummkreisel | Brummkreisel | mittel, Wirbel | nach jeder Pirouette 2 Schutz |
| flickendecke | Flickendecke | mittel, Decke | bei jedem 2. Zugende, an dem du Schutz hast: nächster Zug 1 Karte mehr |
| kirschkernkissen | Kirschkernkissen | mittel, Decke | Kampfbeginn: 2 Kuscheldecke |
| naehkorb | Nähkorb | mittel, Decke | jeder 6. Trick im Kampf: 1 Kuscheldecke |
| megafon | Megafon | mittel, Ruf | Ruf-Karten kosten 1 weniger |
| rudelfoto | Rudelfoto | mittel, Ruf | je verbrauchte Karte 2 Schaden an alle, 1 Schutz |
| adressbuch | Adressbuch | selten, Ruf | erste verbrauchte Karte je Zug: 1 Karte ziehen |
| windrad | Windrad | selten, Wirbel | In Fahrt zu Zugbeginn: 1 Karte ziehen |
| daunenjacke | Daunenjacke | selten, Decke | bis zu 4 Schutz verfallen nie |
| napfgold | Goldener Napf | selten | Kampfbeginn: 1 Biss, 1 Flink |
| notfallkeks | Notfallkeks | selten | einmal je Lauf statt einschlafen: 30 % Kraft |
| werkzeugkasten | Werkzeugkasten | Boss | +1 Puste, Kampfbeginn: 2 Ölflecke im Nachziehstapel |
| batterie | Batterie | Boss | +1 Puste, Kampfbeginn: 1 Wackelkontakt im Nachziehstapel |
| kette | Schwere Kette | Boss | +1 Puste, 1 Karte weniger je Zug |
| alarmanlage | Alarmanlage | Boss | +1 Puste, Kampfbeginn: 1 Struppig an alle Maschinen |
| magnet | Magnet | Boss | +1 Puste, volle Kraft sinkt um 14 |

## Leckerli (10)
kauknochen (10 Schutz) · quietschente (3 Matt an alle) · rinderohr (1 Puste, 8 Schutz) · wurstzipfel (15 Kraft, auch ausserhalb des Kampfs) · knallerbse (12 Schaden an alle) · traubenzucker (2 Karten ziehen, 1 Puste) · drehwurm (6 Schwung, nur Ronja) · pfefferkeks (1 Biss, 3 Struppig) · buerste (2 Dickes Blech) · klette (4 Struppig)

## Neutrale Karten (8)
| id | Karte | Art | Kosten | Wirkung |
|---|---|---|---|---|
| leckerliTeilen | Leckerli teilen K | Trick | 0 | 3 (5) Kraft, 1 Karte ziehen, Verbraucht |
| bellen | Bellen K | Trick | 1 | 1 (2) Matt und 1 Markiert an alle |
| tiefDurchatmen | Tief durchatmen M | Trick | 0 | In Fahrt: 2 (3) Puste. Sonst: 3 (4) Schwung. Verbraucht |
| alterKnochen | Alter Knochen K | Angriff | 1 | 11 (15) Schaden |
| guteNase | Gute Nase M | Trick | 1 | 1 Karte aus dem Nachziehstapel auf die Hand, 2 (4) Schwung |
| sturkopf | Sturkopf K | Trick | 1 | 7 (10) Schutz, 1 Dickes Blech |
| mittagsschlaf | Mittagsschlaf K | Trick | 1 | 4 (6) Erholung, Verbraucht |
| ausreisser | Ausreisser K | Angriff | 0 | 8 (11) Schaden, Flüchtig, Verbraucht |

## Pakete (5)
1. Zugluft, Kurz antäuschen, Brummkreisel · 2. Deckenburg, Zottelfell, Daunenjacke · 3. Leitwölfin, Ruf: Tschiggi, Adressbuch · 4. Freudentanz, Dauerdreher, Windrad · 5. Nicht zu bremsen, Überschlag, Trillerpfeife

Von Anfang an offen bleibt je Spielweise eine seltene Karte: Letzte Runde (Wirbel), Kuschelkönigin (Decke), Ruf: Ava (Ruf).
