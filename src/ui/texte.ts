// Alle Texte der Oberfläche ausser den Kartentexten. Hochdeutsch mit «ss».
import type { HeldId } from '../sim/typen.ts'

export const TITEL = {
  name: 'Ronja',
  untertitel: 'Blechbeisser',
  ziel: 'Das Werk am Pass baut Maschinen mit Beinen. Geh hin und stell es ab.',
  weiter: 'Weiterspielen',
  neu: 'Neuer Lauf',
  stand: (akt: number, kraft: number, max: number) => `Akt ${akt}, ${kraft} von ${max} Kraft`,
  sammlung: 'Sammlung',
  letzte: 'Letzte Läufe',
  einstellungen: 'Einstellungen',
  frageNeu: 'Neuer Lauf?',
  frageNeuText:
    'Ein Lauf ist noch offen. Fängst du neu an, endet er hier. Seine Punkte bekommst du, seine Knochen nicht.',
  frageNeuTextEigen: 'Ein Lauf ist noch offen. Fängst du neu an, endet er hier.',
  frageNeuJa: 'Neu anfangen',
  frageNeuNein: 'Doch nicht',
}

// ---------- Allgemein ----------
const mehrzahl = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`
export const ALLG = {
  schliessen: 'Schliessen',
  zurueck: 'Zurück',
  weiter: 'Weiter',
  abbrechen: 'Abbrechen',
  nehmen: 'Nehmen',
  karten: (n: number) => mehrzahl(n, 'Karte', 'Karten'),
  knochen: (n: number) => `${n} Knochen`,
  drehen: 'Dreh das Handy hochkant. Quer läuft hier nur die Waschmaschine.',
  unbekannt: 'Noch nie gesehen',
}
export const HINWEISE = {
  voll: 'Der Speicher ist voll. Du spielst weiter, aber der Stand geht beim Schliessen verloren.',
  gesperrt:
    'Der Browser erlaubt kein Speichern. Du spielst weiter, aber der Stand geht beim Schliessen verloren.',
  neuereFassung:
    'Dein Fortschritt stammt aus einer neueren Fassung. Lade die Seite neu, sonst wird nichts gespeichert.',
  fortschrittDefekt: 'Ein Teil des gespeicherten Fortschritts war unlesbar und fehlt.',
}
export const VERWORFEN = {
  beschaedigt: 'Der gespeicherte Lauf ist beschädigt und lässt sich nicht fortsetzen.',
  aelter: 'Der gespeicherte Lauf stammt aus einer älteren Fassung und lässt sich nicht fortsetzen.',
  neuer: 'Der gespeicherte Lauf passt nicht zu dieser Fassung. Lade die Seite neu.',
  unbekannt: 'Der gespeicherte Lauf passt nicht zu dieser Fassung. Lade die Seite neu.',
}
export const UEBERHOLT = {
  titel: 'Anderswo weitergespielt',
  text: 'Dieser Lauf ist in einem anderen Fenster weiter als hier. Hier geht es erst mit dem neuen Stand weiter.',
  laden: 'Neuen Stand laden',
}
export const INSTALLIEREN = {
  knopf: 'Auf den Startbildschirm legen',
  iphone: 'Teilen, dann «Zum Home-Bildschirm»: So läuft das Spiel ohne Browser und ohne Netz.',
  android: 'Im Menü des Browsers «App installieren»: So läuft das Spiel auch ohne Netz.',
}

/** Trennstellen für lange Namen auf schmalen Schildern. Der Browser trennt Deutsch nicht überall gleich. */
const HINTEN =
  /(?<=\p{L}{4})(?=(?:tenes|jagd|schnapper|beisser|rennen|dreher|dreh|königin|wölfin|schlaf|tanz|schluss|wind|kissen|zucker|jacke|kasten|spüler|flasche|beutel|kranz|maschine|pfeife|decke|kreisel|anlage|schrank|kugel|zange|roboter|welle|zipfel|knochen|buch|sack|foto|erbse|ente|keks|ofen|sprung|blick|seite|spiel|rucksack|marken|mantel|kiste|strahler|wachs|glocke|reiniger|kanone|ball|tasche|stiefel|meter|schuhe|klammer|klingel|lampe|kratzer|zwerg|topf)$)/u
export const trenne = (name: string) =>
  name
    .split(' ')
    .map((wort) => wort.replace(HINTEN, '\u00ad'))
    .join(' ')

// ---------- Kopfzeile und Menü ----------
export const KOPF = {
  kraft: (n: number, max: number) => `Kraft ${n} von ${max}`,
  akt: (n: number) =>
    `Akt ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][n - 1] ?? n}`,
  aktVon: (n: number) => `Akt ${n}/3`,
  deck: (n: number) => `Dein Deck ansehen, ${mehrzahl(n, 'Karte', 'Karten')}`,
  menue: 'Menü',
  relikte: 'Relikte',
  leckerli: 'Leckerli',
  leer: 'Leerer Platz für ein Leckerli',
  leerText: 'Hier passt ein Leckerli hinein. Es liegt nach Kämpfen herum oder am Marktstand.',
}
export const LECKERLITEXT = {
  essen: 'Essen',
  wegwerfen: 'Wegwerfen',
  nurKampf: 'Lässt sich nur im Kampf essen.',
  satt: 'Ronja hat schon volle Kraft.',
}
export const RELIKTTEXT = {
  start: 'Startrelikt',
  klein: 'Kleines Relikt',
  mittel: 'Mittleres Relikt',
  selten: 'Seltenes Relikt',
  boss: 'Relikt vom Boss',
  ereignis: 'Fundstück',
  stand: 'Relikt vom Marktstand',
}
export const MENUE = {
  titel: 'Pause',
  gespeichert: 'Alles ist gespeichert. Du kannst jederzeit gehen.',
  weiter: 'Weiterspielen',
  einstellungen: 'Einstellungen',
  zumTitel: 'Zum Titel',
  aufgeben: 'Lauf aufgeben',
  seed: 'Seriennummer',
  stufe: (n: number) => `Stufe ${n}`,
  frage: 'Lauf aufgeben?',
  frageText: 'Ronja kehrt um, und der Lauf zählt als Niederlage. Die Punkte bis hierher bekommst du.',
  frageTextEigen: 'Ronja kehrt um, und der Lauf ist vorbei. Punkte gibt es mit eigener Seriennummer keine.',
  frageTextUebung: 'Ronja kehrt um, und der Lauf ist vorbei. Punkte gibt es in der Übung keine.',
  frageTextRegeln: 'Ronja kehrt um, und der Lauf ist vorbei. Punkte gibt es mit Eigenen Regeln keine.',
  frageJa: 'Aufgeben',
  frageNein: 'Weiterspielen',
}

// ---------- Neuer Lauf ----------
export const WAHL = {
  titel: 'Neuer Lauf',
  kraft: (n: number) => `${n} Kraft`,
  relikt: 'Startrelikt',
  deck: 'Startkarten',
  mal: (n: number) => `${n}×`,
  stufe: (n: number) => `Stufe ${n}`,
  leichter: 'Eine Stufe tiefer',
  schwerer: 'Eine Stufe höher',
  stufen: [
    'So, wie die Maschinen es gern haben.',
    'Es gibt mehr harte Kämpfe, und alle Maschinen ausser den Bossen machen 10\u00a0% mehr Schaden.',
    'Maschinen haben 4\u00a0% mehr Kraft.',
    'Bosse machen 10\u00a0% mehr Schaden.',
    'Schlafen heilt 15\u00a0% statt 50\u00a0%.',
    'Du beginnst mit dem Fluch «Schlechtes Gewissen».',
    'Maschinen in harten Kämpfen haben 15\u00a0% mehr Kraft.',
    'Karten nach Kämpfen sind nie schon ausgebaut.',
    'Bosse haben 8\u00a0% mehr Kraft.',
    'Du beginnst mit einem zweiten Fluch: «Verfilzt».',
    'Alle Maschinen, auch Bosse, machen nochmals 10\u00a0% mehr Schaden.',
  ],
  dazu: 'Dazu alles von den Stufen darunter.',
  naechste: (n: number) => `Gewinnst du auf dieser Stufe, öffnet sich Stufe ${n}.`,
  seed: 'Eigene Seriennummer',
  seedFeld: 'Seriennummer eingeben',
  seedText: 'Gleiche Nummer, gleicher Weg. Solche Läufe geben keine Punkte und schalten nichts frei.',
  los: 'Losgehen',
}

// ---------- Akte ----------
export const AKTE = [
  {
    name: 'Der Garten',
    text: 'Im alten Werk am Pass brennt wieder Licht. Im Garten haben die Toaster schon Beine.',
  },
  {
    name: 'Das Dorf',
    text: 'Im Dorf ist die Strasse sauber gekehrt. Bestellt hat das niemand.',
  },
  {
    name: 'Das Werk',
    text: 'Oben laufen alle Öfen, und das Tor steht offen. Ronja hat auch noch nicht gegessen.',
  },
]
/** Name und Text des Aktbilds in den Gebieten mit Ortsregel, sonst gilt AKTE */
export const GEBIETSTEXT: Record<string, { name: string; text: string }> = {
  wald: {
    name: 'Der Wald',
    text: 'Im alten Werk am Pass brennt wieder Licht. Im Wald räumt jemand auf, und zwar alles.',
  },
  bach: {
    name: 'Der Bach',
    text: 'Unten bei der Mühle läuft Wasser, wo keines laufen sollte. Trocken bleibt hier niemand.',
  },
  pass: {
    name: 'Der Pass',
    text: 'Oben liegt Schnee, und nicht einmal der ist echt. Das Werk schickt seine Leute voraus.',
  },
}
export const ORTSREGEL = {
  titel: (ort: string, regel: string) => `${ort}: ${regel}`,
  art: 'Ortsregel, gilt hier in jedem Kampf',
  /** Züge, bis eine wiederkehrende Regel das nächste Mal wirkt */
  wieder: (n: number) => (n === 1 ? 'Wirkt wieder im nächsten Zug.' : `Wirkt wieder in ${n} Zügen.`),
}
export const AKT = {
  nummer: (n: number) => `Akt ${n}`,
  von: (n: number) => `Akt ${n} von 3`,
  ziel: 'Dein Ziel: hinauf bis ins Werk, und es abstellen. Am Ende jedes Akts wartet ein Boss.',
  geschafft: 'Geschafft',
  zielSpaeter: 'Dein Ziel: das Werk abstellen.',
  los: 'Weitergehen',
}

// ---------- Weg ----------
export const WEG = {
  titel: (akt: number, name: string) => `Akt ${akt}: ${name}`,
  ort: {
    kampf: 'Kampf',
    hart: 'Harter Kampf',
    rast: 'Schlafplatz',
    stand: 'Marktstand',
    kiste: 'Fundkiste',
    spur: 'Spur',
    boss: 'Boss',
  },
  erklaerung: {
    kampf: 'Maschinen. Danach gibt es Knochen, eine von drei Karten und manchmal ein Leckerli.',
    hart: 'Grössere Maschinen. Danach gibt es mehr Knochen, ein Relikt und eine von drei Karten.',
    rast: 'Schlafen bringt Kraft, Üben baut eine Karte aus. Beides zusammen geht nicht.',
    stand: 'Karten, Relikte und Leckerli gegen Knochen. Eine Karte loswerden kostet auch.',
    kiste: 'Ein Relikt. Bewacht wird es von niemandem.',
    spur: 'Riecht nach etwas. Meistens eine Begegnung, manchmal ein Kampf, ein Stand oder eine Kiste.',
    boss: 'Am Ende des Akts. Danach hat Ronja wieder volle Kraft.',
  },
  /** Nach dem letzten Akt gibt es nichts mehr zu heilen. */
  bossLetzter: 'Am Ende des Wegs. Danach ist Ruhe.',
  ziel: (boss: string) => `Ziel: ${boss}`,
  zielText: 'Oben am Weg. Dahinter beginnt der nächste Akt.',
  zielLetzter: 'Oben am Weg. Danach steht das Werk still.',
  legende: 'Was ist was?',
  sagt: (ort: string, reihe: number) => `Reihe ${reihe}: ${ort}`,
  moeglich: 'erreichbar',
  hier: 'hier stehst du',
  gegangen: 'hier warst du',
  hierText: 'Hier stehst du gerade.',
  fern: 'Von hier aus noch nicht zu erreichen.',
  sperre: 'Dahin führt dein Weg nicht mehr.',
  vorbei: 'Daran bist du schon vorbei.',
  warst: 'Hier warst du schon.',
}

// ---------- Lohn ----------
export const LOHN = {
  titel: 'Ruhe im Blech',
  boss: 'Der Grosse liegt',
  text: 'Was herumliegt, gehört jetzt dir.',
  bossText: 'Ronja hat wieder volle Kraft. Nimm mit, was du tragen kannst.',
  karte: 'Eine Karte aussuchen',
  relikt: 'Ein Relikt aussuchen',
  genommen: 'eingesteckt',
  keinPlatz: 'Kein Platz. Iss oder wirf zuerst ein Leckerli weg.',
  weiter: 'Weiter',
  liegen: 'Rest liegen lassen',
  allesLiegen: 'Alles liegen lassen',
  frage: 'Alles liegen lassen?',
  frageText: 'Du hast noch nichts eingesteckt. Zurück kommst du hier nicht mehr.',
  frageJa: 'Liegen lassen',
  frageNein: 'Nochmals hinsehen',
}

// ---------- Marktstand ----------
export const STAND = {
  titel: 'Marktstand',
  text: 'Selbstbedienung. Die Kasse ist ein Napf.',
  karten: 'Karten',
  relikte: 'Relikte',
  leckerli: 'Leckerli',
  dienst: 'Dienste',
  entfernen: 'Karte loswerden',
  entfernenText: 'Du suchst eine Karte aus, sie kommt nie wieder.',
  entferntText: 'Für heute ist der Kübel voll.',
  keineKarte: 'Du hast keine Karte, die sich entfernen lässt.',
  verkauft: 'verkauft',
  kaufen: (n: number) => `Kaufen für ${n} Knochen`,
  fehlt: (n: number) => `Dir fehlen ${n} Knochen.`,
  preis: (n: number) => `kostet ${n} Knochen`,
  weiter: 'Weitergehen',
}

// ---------- Schlafplatz ----------
export const RAST = {
  titel: 'Schlafplatz',
  text: 'Eine trockene Ecke, eine Decke, kein Motor weit und breit.',
  schlafen: 'Schlafen',
  schlafenText: (n: number, von: number, bis: number) => `${n} Kraft heilen: ${von} auf ${bis}`,
  voll: 'Bringt nichts: Ronja hat schon volle Kraft.',
  schlafVerbot: 'Mit deinen Relikten geht Schlafen nicht.',
  ueben: 'Üben',
  uebenText: 'Eine Karte ausbauen',
  uebenVerbot: (relikt: string) => `Geht nicht mit dem Relikt «${relikt}».`,
  nichtsZuUeben: 'Alle Karten sind schon ausgebaut.',
  geschlafen: 'Ausgeschlafen, soweit das hier geht.',
  geuebt: 'Einmal mehr geübt als die Maschinen.',
  weiter: 'Weitergehen',
  ohne: 'Ohne Pause weitergehen',
}

// ---------- Fundkiste ----------
export const KISTE = {
  titel: 'Fundkiste',
  text: 'Nicht abgeschlossen. Hier klaut offenbar niemand.',
  leer: 'Jetzt ist die Kiste leer.',
  liegen: 'Liegen lassen',
  weiter: 'Weitergehen',
}

// ---------- Spur ----------
export const SPUR = {
  fehltKnochen: (n: number) => `Dir fehlen ${n} Knochen.`,
  fehltKraft: (n: number) => `Dafür brauchst du mindestens ${n} Kraft.`,
  keinPlatz: 'Kein Platz für ein Leckerli.',
  schonVoll: 'Ronja hat schon volle Kraft, Heilen bringt nichts.',
  nachsehen: (name: string) => `Was ist «${name}»?`,
  weiter: 'Weitergehen',
  kampf: 'In den Kampf',
}

/** Was gerade geschah */
export const GESCHEHEN = {
  knochen: (n: number) => (n > 0 ? `${n} Knochen bekommen` : `${-n} Knochen ausgegeben`),
  heilen: (n: number) => `${n} Kraft geheilt`,
  schaden: (n: number) => `${n} Kraft verloren`,
  maxKraft: (n: number) => (n > 0 ? `${n} Kraft mehr im Ganzen` : `${-n} Kraft weniger im Ganzen`),
  erhalten: (name: string) => `Neu dabei: ${name}`,
  entfernt: (name: string) => `Weg: ${name}`,
  ausgebaut: (name: string) => `Ausgebaut: ${name}+`,
}

// ---------- Deck ----------
export const DECK = {
  titel: 'Dein Deck',
  ordnen: 'Ordnen nach',
  ordnung: { erhalten: 'Fund', art: 'Art', kosten: 'Kosten', name: 'Name' },
  ausgebaut: 'Ausgebaut zeigen',
  leer: 'Hier ist keine Karte.',
  vorher: 'Jetzt',
  nachher: 'Ausgebaut',
}
export const DECKWAHL = {
  titel: {
    entfernen: (n: number) => (n === 1 ? 'Welche Karte kommt weg?' : `Welche ${n} Karten kommen weg?`),
    ausbauen: (n: number) => (n === 1 ? 'Welche Karte übst du?' : `Welche ${n} Karten übst du?`),
    verwandeln: (n: number) =>
      n === 1 ? 'Welche Karte wird eine andere?' : `Welche ${n} Karten werden andere?`,
    verdoppeln: (n: number) =>
      n === 1 ? 'Welche Karte gibt es zweimal?' : `Welche ${n} Karten gibt es zweimal?`,
  },
  tat: {
    entfernen: 'Entfernen',
    ausbauen: 'Ausbauen',
    verwandeln: 'Verwandeln',
    verdoppeln: 'Verdoppeln',
  },
  waehlen: 'Auswählen',
  abwaehlen: 'Doch nicht',
  gewaehlt: (n: number, von: number) => `${n} von ${von} gewählt`,
}

// ---------- Ende ----------
export const ENDE = {
  sieg: 'Das Werk steht still',
  siegText: 'Das ganze Rudel ist gekommen. Zu spät, aber vollzählig.',
  schlaf: 'Ronja schläft ein',
  gegen: (name: string, akt: number, reihe: number) =>
    `Zuletzt noch wach: ${name}. Akt ${akt}, Reihe ${reihe}.`,
  aufgegeben: 'Aufgegeben',
  aufgegebenText: (akt: number, reihe: number) =>
    `Ronja ist umgekehrt. Akt ${akt}, Reihe ${reihe}. Das Werk läuft weiter.`,
  aufgegebenVorher: (akt: number) =>
    akt === 1
      ? 'Ronja ist umgekehrt, bevor es losging. Das Werk hat nichts gemerkt.'
      : `Ronja ist gleich zu Beginn von Akt ${akt} umgekehrt. Das Werk läuft weiter.`,
  selbst: (akt: number, reihe: number) => `Akt ${akt}, Reihe ${reihe}. Niemand will es gewesen sein.`,
  punkte: 'Punkte',
  reihen: (n: number) => mehrzahl(n, 'Reihe', 'Reihen'),
  harte: (n: number) => mehrzahl(n, 'harter Kampf', 'harte Kämpfe'),
  bosse: (n: number) => mehrzahl(n, 'Boss', 'Bosse'),
  siegpunkte: 'Sieg',
  stufe: (n: number) => `Zuschlag Stufe ${n}`,
  summe: 'Zusammen',
  naechstes: (name: string) => `Nächstes Paket: ${name}`,
  noch: (n: number) => `noch ${n} Punkte`,
  allesOffen: 'Alle Pakete sind offen.',
  paket: (name: string) => `Paket geöffnet: ${name}`,
  paketText: 'Ab jetzt unterwegs zu finden:',
  stufeOffen: (n: number) => `Stufe ${n} ist offen`,
  eigenerSeed: 'Eigene Seriennummer: Dieser Lauf gibt keine Punkte und schaltet nichts frei.',
  nochmals: 'Nochmals',
  zumTitel: 'Zum Titel',
  deck: 'Deck ansehen',
}

// ---------- Sammlung und letzte Läufe ----------
export const SAMMLUNG = {
  titel: 'Sammlung',
  arten: { karten: 'Karten', relikte: 'Relikte', maschinen: 'Maschinen' },
  stand: (n: number, von: number) => `${n} von ${von} gesehen`,
  gruppe: { neutral: 'Für alle Hunde', last: 'Schrott und Flüche' },
  akt: (n: number) => `Akt ${n}`,
  unbekannt: 'Unbekannt',
  paket: (name: string) => `Steckt im Paket «${name}».`,
  offen: 'Noch nicht begegnet. Kommt vor.',
  kraft: (von: number, bis: number) => (von === bis ? `${von} Kraft` : `${von} bis ${bis} Kraft`),
  kann: 'Kann',
}
export const LETZTE = {
  titel: 'Letzte Läufe',
  leer: 'Noch kein Lauf beendet. Das Werk wartet.',
  laeufe: 'Läufe',
  siege: 'Siege',
  beste: 'Bester',
  sieg: 'Sieg',
  weit: (akt: number, reihe: number) => `Akt ${akt}, ${reihe ? `Reihe ${reihe}` : 'vor dem ersten Ort'}`,
  durch: (name: string) => `Eingeschlafen gegen: ${name}`,
  aufgegeben: 'aufgegeben',
  verloren: 'Eingeschlafen',
  punkte: (n: number) => mehrzahl(n, 'Punkt', 'Punkte'),
  eigenerSeed: 'eigene Nummer',
}

// ---------- Einstellungen ----------
export const EINSTELLUNGEN = {
  titel: 'Einstellungen',
  musik: 'Musik',
  klaenge: 'Geräusche',
  schnell: 'Schnellmodus',
  schnellText: 'Alles läuft doppelt so schnell.',
  hinweise: 'Hinweise',
  hinweiseText: 'Erklärt Neues, sobald es vorkommt.',
  bewegung: 'Weniger Bewegung',
  bewegungText: 'Kein Wackeln, keine Blitze.',
  bewegungArt: { system: 'Wie das Gerät', an: 'An', aus: 'Aus' },
  einfuehrung: 'Hinweise von vorn beginnen',
  einfuehrungDann: 'Kommt beim nächsten Kampf.',
  loeschen: 'Fortschritt löschen',
  frage: 'Fortschritt löschen?',
  frageText: 'Punkte, Pakete, Stufen, Sammlung und der offene Lauf sind danach weg. Endgültig.',
  frageJa: 'Alles löschen',
  frageNein: 'Behalten',
  geloescht: 'Gelöscht. Hier kennt dich kein Hund mehr.',
  fassung: (bau: string) => `Fassung ${bau.slice(0, 7)}`,
}

// ---------- Hinweise und Hilfe ----------
/** Tafel beim ersten Besuch eines Schirms */
export const SCHIRMTIPPS = {
  weg: 'Geh von unten nach oben. Tippe einen leuchtenden Ort an. Kämpfe bringen Karten, harte Kämpfe auch Relikte, am Schlafplatz heilst du.',
  lohn: 'Nimm eine Karte, die zu deinen passt, sie bleibt für diesen Lauf im Deck. Du darfst auch keine nehmen: Ein kleines Deck zieht seine guten Karten öfter.',
  relikt:
    'Ein Relikt wirkt von selbst, den ganzen Lauf lang. Es steht oben in der Leiste, antippen erklärt es.',
  rast: 'Wenig Kraft? Dann schlafen. Sonst lohnt sich Üben: Die ausgebaute Karte bleibt den ganzen Lauf besser.',
  stand:
    'Knochen gelten nur in diesem Lauf, also gib sie aus. Eine schwache Startkarte loszuwerden ist oft so gut wie eine neue.',
  spur: 'Lies zuerst, was unter jeder Möglichkeit steht: Das Kleingedruckte hält sich genau daran.',
  ende: 'Verlieren gehört dazu. Deine Punkte öffnen neue Karten und Relikte, neue Hunde kommen dazu, und der nächste Weg sieht anders aus.',
}
export const HILFE = {
  titel: 'Hilfe',
  knopf: 'So wird gespielt',
  ziel: 'Worum es geht',
  zielText: [
    'Das alte Werk am Pass baut Maschinen mit Beinen. Dein Hund geht durch drei Akte hinauf und stellt es ab. Am Ende jedes Akts wartet ein Boss.',
    'Ist die Kraft auf 0, ist der Lauf vorbei. Der nächste beginnt mit einem neuen Deck, aber was du freigeschaltet hast, bleibt.',
  ],
  zug: 'Ein Zug',
  zugText: [
    'Du ziehst Karten und spielst sie, solange die Puste reicht. Dann beendest du den Zug, und die Maschinen tun, was über ihnen steht.',
    'Tippe eine Karte an, um sie zu lesen, und nochmals, um sie zu spielen. Stehen mehrere Maschinen da, tippst du stattdessen die an, die du treffen willst. Hochziehen geht auch.',
    'Die rote Zahl über «Zug beenden» ist die Kraft, die du dabei verlierst.',
  ],
  stapel: 'Links ziehst du, rechts legst du ab. Ist links nichts mehr da, wird die Ablage neu gemischt.',
  karten: 'Symbole auf den Karten',
  kartenText:
    'Oben links stehen die Kosten in Puste. Darunter das Wichtigste, was die Karte tut. Gestrichelt: nur unter einer Bedingung. «alle»: trifft jede Maschine. «je»: so viel für jede Einheit. Ein Plus: Es kommt noch etwas dazu.',
  kartenRand: [
    'Rechts steht die Art der Karte. Darunter, wenn es links nicht schon steht: die Eigenheit des Hundes, um die es geht.',
    'Der Rand zeigt, wie selten die Karte ist: Dunkel sind Startkarten, Blech mit Nieten ist häufig, Silber seltener, Gold am seltensten. Grünes Schild mit Plus: ausgebaut.',
  ],
  symbole: [
    ['nachziehen', 'Ziehen', 'So viele Karten kommen auf die Hand.'],
    ['ablage', 'Abwerfen', 'So viele Karten legst du von der Hand weg.'],
    ['deck', 'Neue Karte', 'Diese Karte kommt für den Kampf dazu.'],
  ] as const,
  absichten: 'Was Maschinen vorhaben',
  absichtListe: [
    ['angriff', 'Greift an. Die Zahl ist der Schaden, 2× heisst zweimal.'],
    ['schutz', 'Schützt sich.'],
    ['staerken', 'Wird stärker.'],
    ['schwaechen', 'Schwächt dich.'],
    ['schrott', 'Wirft dir Schrott ins Deck.'],
    ['ruf', 'Ruft Verstärkung.'],
    ['laden', 'Lädt auf. Der nächste Schlag wird gross.'],
    ['pause', 'Tut nichts.'],
  ] as const,
  attribute: 'Schilder an Maschinen',
  attributListe: [
    ['schwach', 'Macht sie schwächer.'],
    ['stark', 'Macht sie stärker.'],
    ['gruppe', 'Hilft den anderen Maschinen.'],
  ] as const,
  zustaende: 'Zustände',
  zustaendeText: 'Hängen an Hunden und Maschinen. Antippen zeigt, was sie gerade bewirken.',
  hunde: 'Eigenheiten der Hunde',
  danach: 'Zwischen den Läufen',
  danachText: [
    'Jeder Lauf bringt Punkte, sie öffnen Pakete mit neuen Karten und Relikten. Besiegte Bosse bringen neue Hunde und Gebiete.',
    'Nach einem Sieg öffnet sich mit diesem Hund die nächste Stufe. Sie ist schwerer.',
  ],
}

export const KARTE = {
  art: { angriff: 'Angriff', trick: 'Trick', talent: 'Talent', schrott: 'Schrott', fluch: 'Fluch' },
  selten: { start: 'Start', klein: 'klein', mittel: 'mittel', selten: 'selten' },
  kosten: (n: number) => `kostet ${n} Puste`,
  unspielbar: 'nicht spielbar',
  /** Hinter einer Zahl, die je Schwung oder je Schutz gilt */
  je: 'je',
  /** Hinter einer Wirkung auf jede Maschine */
  alle: 'alle',
}

// ---------- Hunde, Modi, Freischalten ----------
/** Auch für Hunde, die noch nicht wählbar sind */
export const HUNDENAME: Record<HeldId, string> = {
  ronja: 'Ronja',
  gaius: 'Gaius',
  hera: 'Hera',
  yuki: 'Yuki',
  ivy: 'Ivy',
  ava: 'Ava',
  tschiggi: 'Tschiggi',
}
export const HUNDE = {
  wahl: 'Hund aussuchen',
  gesperrt: (name: string) => `${name}, noch nicht dabei`,
  naechster:
    'Kommt dazu, sobald du einen Boss zum ersten Mal besiegst. Sonst nach zwei beendeten Läufen, aus Mitleid.',
  nach: (name: string) => `Kommt dazu, wenn ${name} schon da ist.`,
  unterwegs: 'Ist noch unterwegs. Kommt mit einer späteren Fassung.',
  paket: (name: string, n: number, hund: string) => `Paket «${name}»: noch ${n} Punkte mit ${hund}`,
  neu: (name: string) => `Neu dabei: ${name}`,
  neuText: 'Steht ab jetzt beim neuen Lauf zur Wahl.',
  neue: (n: number) => (n === 1 ? 'Ein neuer Hund' : 'Neue Hunde'),
  bald: (name: string) => `Als Nächstes kommt ${name}`,
  baldText: (n: number) =>
    `Besiege einen neuen Boss, dann ist der Hund nach dem Lauf dabei. Sonst nach ${n === 1 ? 'dem nächsten beendeten Lauf' : `${n} beendeten Läufen`}.`,
  titelBald: (name: string, n: number) =>
    `Nächster Hund: ${name}, nach einem neuen Boss oder ${n === 1 ? 'dem nächsten Lauf' : `${n} Läufen`}`,
  neueText: (namen: string[]) =>
    `${namen.length === 1 ? namen[0] : `${namen.slice(0, -1).join(', ')} und ${namen.at(-1)}`} ${
      namen.length === 1 ? 'hat' : 'haben'
    } von deinen Läufen gehört und ${namen.length === 1 ? 'will' : 'wollen'} mit.`,
  ansehen: 'Ansehen',
  gebiet: (name: string) => `Neues Gebiet: ${name}`,
  gebietText: 'Der Weg kann ab jetzt auch dort durchführen.',
}
export const MODUS = {
  tag: 'Tageslauf',
  uebung: 'Übung',
  eigen: 'Eigene Regeln',
  endlos: 'Endlos',
}
export const TAG = {
  vom: (datum: string) => `Tageslauf vom ${datum}`,
  text: 'Jeden Tag ein Hund und eine Regel, für alle gleich. Der erste Versuch zählt, danach ist es Übung.',
  regel: 'Regel des Tages',
  offen: 'Alle Pakete und Gebiete sind dabei, auch die, die du noch nicht hast.',
  gezaehlt: (n: number) => `Dein Versuch von heute: ${mehrzahl(n, 'Punkt', 'Punkte')}.`,
  los: 'Losgehen',
  ueben: 'Üben',
  zaehlt: 'heute noch offen',
  uebungEnde:
    'Übung: Heute zählt nur der erste Versuch. Dieser hier gibt keine Punkte und schaltet nichts frei.',
  gewertet: 'Der Versuch von heute ist gewertet. Morgen gibt es einen neuen.',
}
export const EIGEN = {
  text: 'Alle Hunde, alle Stufen, alle Schalter. Solche Läufe geben keine Punkte und schalten nichts frei.',
  schalter: 'Schalter',
  ende: 'Eigene Regeln: Dieser Lauf gibt keine Punkte und schaltet nichts frei.',
  schlafVerbot: 'Der Schalter «Schlaflos» ist an.',
}
export const ENDLOS = {
  frage: 'Der Sieg ist gebucht. Der Weg geht noch weiter.',
  schluss: 'Schluss',
  weiter: 'Weiter hinauf',
  /** Text des Aktbilds, je Gebiet */
  akt: {
    garten: 'Im Garten haben die Toaster dazugelernt. Geerntet wird hier schon lange nichts mehr.',
    dorf: 'Im Dorf wird noch immer gekehrt, jetzt mit mehr Nachdruck.',
    werk: 'Das Werk stand ungefähr eine Nacht lang still. Die hat es genutzt.',
    wald: 'Im Wald räumt noch immer jemand auf. Übrig sind fast nur noch die Maschinen.',
    bach: 'Am Bach steht das Wasser inzwischen höher. Die Maschinen stört das weniger als dich.',
    pass: 'Oben am Pass schneit es weiter. Das Werk hat Nachschub bestellt.',
  } as Record<string, string>,
  boss: 'Am Ende des Akts. Danach hat Ronja wieder volle Kraft, und es geht weiter hinauf.',
  zielText: 'Oben am Weg. Danach geht es weiter hinauf.',
  reihen: (n: number) => `${mehrzahl(n, 'Reihe', 'Reihen')} über den Sieg hinaus`,
  rekord: (name: string) => `So weit kamst du mit ${name} noch nie.`,
  bisher: (n: number, name: string) => `Rekord mit ${name}: ${mehrzahl(n, 'Reihe', 'Reihen')}`,
  ohneRekord: 'Mit eigener Seriennummer gibt es keinen Rekord.',
  gebucht: 'Sieg und Punkte sind längst gebucht.',
  frageText: 'Ronja kehrt um. Der Sieg bleibt, und für den Rekord zählt, was bis hierher geschafft ist.',
  frageNeuText: 'Dein Endlos-Lauf ist noch offen. Fängst du neu an, endet er hier. Der Sieg bleibt.',
}
export const ABSTURZ = {
  titel: 'Hier klemmt etwas',
  text: 'Dieser Lauf lässt sich nicht anzeigen. Punkte, Hunde, Pakete und Sammlung sind davon nicht betroffen.',
  rat: 'Vielleicht hilft es, die Seite neu zu laden. Sonst bleibt nur ein neuer Lauf.',
  verwerfen: 'Lauf verwerfen',
  zumTitel: 'Zum Titel',
}

// ---------- Kampf ----------
const karten = (n: number) => (n === 1 ? '1 Karte' : `${n} Karten`)
/** Wo lange Kartennamen brechen dürfen, wenn die Karte schmal ist */
export const TRENNUNG: Record<string, string> = Object.fromEntries(
  (
    'abriss|birne ab|schütteln an|hauchen an|täuschen auf|wischen aus|buddeln aus|reisser ball|besitz ' +
    'be|wegung borsten|hieb breit|seite brem|sen bruch|kante dauer|dreher decken|burg ' +
    'decken|wurf dino|knochen donner|wetter doppel|echo doppel|schnapper dreck|spritzer durch|atmen ' +
    'durch|marsch ein|buddeln ein|drücken ein|sammeln erd|arbeiten familien|erbstück fest|beissen ' +
    'frech|dachs freuden|tanz frost|beule frost|brand frost|schutz funken|schlag garten|schlauch ' +
    'gewitter|front hamster|backen hinterher|hechten hoch|spannung jagd|fieber kabel|salat kälte|schock ' +
    'kalt|stellen katzen|jammer knochen|hieb kreuz|feuer kuschel|königin leit|wölfin leucht|ball ' +
    'maulwurfs|hügel medizin|ball macht|wort mehr|stimmig mittags|schlaf nach|graben nach|legen nach|tragend nass|forsch ' +
    'nicker|chen pauken|schlag pfoten|hieb pfützen|sprung rein|springen roh|diamant rückwärts|dreh ' +
    'rutsch|partie schall|welle schatz|karte schaum|bad schaufel|hieb schlech|tes schlit|tern schluss|akkord ' +
    'schnee|ball schnee|gestöber schnee|pflug schnüf|feln schulter|stoss schüt|teln schwanz|jagd ' +
    'schwer|punkt seifen|blase selbst|bewusst sitz|streik spiel|stunde stachel|walze stimm|gabel ' +
    'stolper|falle strand|ball täu|schen trocken|schütteln über|gewicht über|schäumen über|schlag ' +
    'über|schwem|mung über|spannung um|graben unbe|irrbar unschulds|blick unter|wolle ver|stecken voll|treffer ' +
    'vorbei|rennen vor|greifen wackel|kontakt waden|beisser warm|gespielt wasser|fall wetter|leuchten ' +
    'wiegen|lied weg|ducken winter|ruhe winter|schlaf winter|speck wirbel|wind zeit|kapsel zottel|fell '
  )
    .trim()
    .split(' ')
    .map((w) => [w.replaceAll('|', ''), w]),
)

export const KAMPF = {
  kampf: 'Kampf',
  kraft: (n: number, max: number) => `Kraft ${n} von ${max}`,
  deck: 'Dein Deck',
  deckOeffnen: (n: number) => `Dein Deck ansehen, ${karten(n)}`,
  menue: 'Menü',
  relikte: 'Relikte',
  leckerli: 'Leckerli',
  leckerliLeer: 'Leerer Platz für ein Leckerli',
  essen: 'Essen',
  wegwerfen: 'Wegwerfen',
  puste: (n: number) => `${n} Puste übrig`,
  zugEnde: ['Zug', 'beenden'],
  zugEndeSagt: 'Zug beenden',
  zugEndeBereit: 'Zug beenden, es ist nichts mehr spielbar',
  schwung: (n: number, fahrt: boolean) => `Schwung ${n} von 10${fahrt ? ', in Fahrt' : ''}`,
  schutz: (n: number) => `${n} Schutz`,
  schutzSpanne: (von: number, bis: number) => `+${von} bis\u00a0${bis}`,
  stapel: {
    zug: 'Nachziehstapel',
    ablage: 'Ablage',
    verbraucht: 'Verbraucht',
  },
  stapelSagt: (name: string, n: number) => `${name} ansehen, ${karten(n)}`,
  stapelLeer: 'Hier liegt nichts.',
  stapelOrdnung: 'Nach Namen geordnet. Was als Nächstes kommt, bleibt offen.',
  verbrauchtHinweis: 'Für diesen Kampf weg.',
  hand: 'Deine Hand',
  gegner: 'Maschinen',
  gegnerSagt: (name: string, kraft: number, max: number) => `${name}, Kraft ${kraft} von ${max}`,
  hatVor: 'Hat vor',
  wartetNoch: 'Tut diese Runde noch nichts',
  keineZustaende: 'Keine Zustände.',
  ausgefallen: 'ausgefallen',
  ko: 'k.o.',
  schliessen: 'Schliessen',
  zuWenigPuste: 'Zu wenig Puste',
  unspielbar: 'Nicht spielbar',
  zielNoetig: 'Tippe die Maschine an, die du treffen willst',
  droht: (n: number, toedlich: boolean) =>
    `Beendest du jetzt den Zug, verlierst du ${n} Kraft${toedlich ? ', und das ist alles, was da ist' : ''}`,
  handVoll: 'Die Hand ist voll',
  zugObergrenze: 'Nach 60 Karten in einem Zug muss Ronja verschnaufen',
  abgewehrt: 'abgewehrt',
  abgebrochen: 'unterbrochen',
  geplatzt: 'geplatzt',
  eingesaugt: (n: number) => `${karten(n)} eingesaugt`,
  wucht: (n: number) => `${n} Wucht`,
  eingefroren: 'eingefroren',
  aufgetaut: 'aufgetaut',
  laesstAus: 'Eingefroren, lässt die nächste Handlung aus',
  baelle: (n: number) => mehrzahl(n, 'Ball liegt', 'Bälle liegen') + ' davor',
  aufgestanden: 'Noch ein Keks, noch eine Runde',
  gewonnen: 'Ruhe im Blech',
  verloren: 'Ronja legt sich hin',
  runde: (n: number, kraft: number, schutz: number) => `Runde ${n}. Kraft ${kraft}, Schutz ${schutz}.`,
  wahl: {
    abwerfen: (n: number) => `${karten(n)} abwerfen`,
    verbrauchen: (n: number) => `${karten(n)} verbrauchen`,
    aufDieHand: (n: number) => `${karten(n)} auf die Hand`,
    ausbauen: (n: number) => `${karten(n)} ausbauen`,
    vergraben: (n: number) => `${karten(n)} vergraben`,
  },
  wahlKnopf: {
    abwerfen: 'Abwerfen',
    verbrauchen: 'Verbrauchen',
    aufDieHand: 'Nehmen',
    ausbauen: 'Ausbauen',
    vergraben: 'Vergraben',
  },
  wahlLesen: 'Tippe eine Karte an.',
  kampfAnsehen: 'Kampf ansehen',
  zurAuswahl: 'Zurück zur Auswahl',
  /** Einführung im ersten Kampf, in dieser Reihenfolge; je höchstens zwölf Wörter */
  hinweise: {
    ziel: 'Bring die Kraft der Maschine auf 0, bevor Ronja keine mehr hat.',
    absicht: 'Das hat die Maschine vor. Die Zahl ist Schaden.',
    lesen: 'Tippe eine Karte an, um sie zu lesen.',
    spielen: 'Nochmals tippen oder hochziehen spielt sie.',
    puste: 'Karten kosten Puste. Du bekommst sie jeden Zug neu.',
    schutz: 'Schutz fängt Schaden ab, meist nur bis zum nächsten Zug.',
    zugEnde: 'Nichts mehr spielbar? Beende den Zug, dann sind die Maschinen dran.',
  },
  /** Erklärungen, sobald etwas zum ersten Mal vorkommt; je höchstens zwanzig Wörter */
  tipps: {
    droht: 'So viel Kraft verlierst du, wenn du den Zug jetzt beendest. Schutz macht die Zahl kleiner.',
    mehrere: 'Mehrere Maschinen: Tippe zuerst die Karte an, dann die Maschine, die du treffen willst.',
    schwung:
      'Das ist dein Schwung, jede Karte gibt 1. Ab 5 ist Ronja in Fahrt, dann können manche Karten mehr.',
    pirouette: 'Eine Pirouette verbraucht den ganzen Schwung. Je mehr du hast, desto stärker wird sie.',
    bedingt:
      'Gestrichelte Symbole auf Karten gelten nur unter einer Bedingung. Welche, steht auf der grossen Karte.',
    attribut:
      'Jedes Schild ist eine Eigenheit: ▼\u00a0schwächt die Maschine, ▲\u00a0stärkt sie, ●━●\u00a0hilft den anderen. Antippen erklärt sie.',
    zustand: 'Kleine Symbole sind Zustände. Tippe die Maschine an, dann steht da, was sie bewirken.',
    schrott: 'Schrott nimmt nur Platz weg und ist nach dem Kampf fort. Ein Fluch bleibt.',
    leckerli: 'Ein Leckerli kostet keine Puste und wirkt einmal. Iss es, wenn es eng wird.',
    stapel: 'Der Nachziehstapel links ist leer. Beim nächsten Ziehen wird die Ablage rechts neu gemischt.',
  },
  tippVerstanden: 'Verstanden',
  tippAus: 'Keine Hinweise',
  hinweisWeiter: 'Weiter',
  hinweisWeg: 'Überspringen',
}

/** Manche Sätze nennen Ronja, gelten aber für jeden Hund. */
export const fuerHund = (text: string, name: string) => text.replaceAll('Ronja', name)

/** Platz unter zwei, drei oder vier gleichnamigen Maschinen */
export const MASCHINENPLAETZE: Record<number, readonly string[]> = {
  2: ['links', 'rechts'],
  3: ['links', 'Mitte', 'rechts'],
  4: ['ganz links', 'halb links', 'halb rechts', 'ganz rechts'],
}

/** Eigene Zeichen der Hunde im Kampf, je Hund ein Block */
export const ZEICHEN = {
  gaius: {
    sagt: (haelt: number, wucht: number) => `Standfest bis ${haelt} Schutz. Ein Rempler hätte ${wucht} Wucht`,
    standfest: (n: number) => `Standfest ${n}`,
    haelt: (n: number) => `Bis zu ${n} Schutz bleiben stehen. Was darüber liegt, ist im nächsten Zug weg.`,
    haeltAlles: 'Im nächsten Zug bleibt aller Schutz stehen, egal wie viel es ist.',
    wucht: (n: number) => `${n} Wucht hätte ein Rempler jetzt`,
    gratis:
      'Bis Zugende gilt: Die Hälfte deines Schutzes zählt als Wucht und bleibt trotzdem stehen. Jede Karte mit Rempeln ist ein Rempler.',
  },
  hera: {
    sagt: (n: number) => (n ? mehrzahl(n, 'Ball liegt', 'Bälle liegen') : 'Kein Ball liegt'),
    leer: 'Gespielte Bälle bleiben bei der Maschine, bis Hera sie holt.',
    reihenfolge: 'Zurück kommen sie in dieser Reihenfolge.',
    bei: (ball: string, maschine: string) => `${ball} (${maschine})`,
  },
  yuki: {
    sagt: (n: number) => (n ? mehrzahl(n, 'nasse Maschine', 'nasse Maschinen') : 'Alles trocken'),
    nass: (maschine: string, n: number) => `${maschine}: ${n} Nass`,
    schlag: (n: number) => `Ein Schlag hier macht zusammen ${n} Schaden`,
    alle: 'alle',
    marke: 'Blaue Zahl: So viel Schaden nehmen alle zusammen, wenn du diese Maschine triffst.',
  },
  ivy: {
    stand: (maschine: string, frost: number, schwelle: number, eis: boolean) =>
      `${maschine}: ${frost} von ${schwelle}${eis ? ', eingefroren' : ''}`,
  },
  ava: {
    sagt: (n: number) => (n ? mehrzahl(n, 'Echo wartet', 'Echos warten') : 'Kein Echo wartet'),
    leer: 'Karten mit Echo melden sich im nächsten Zug nochmals.',
    mal: (n: number) => `, noch ${n} Züge`,
    stumm: 'Davon hallt nichts nach.',
  },
  tschiggi: {
    sagt: (n: number) => (n ? mehrzahl(n, 'Karte vergraben', 'Karten vergraben') : 'Nichts vergraben'),
    leer: 'Was hier liegt, taucht nach ein paar Zügen gratis und stärker wieder auf.',
    in: (n: number) => (n === 1 ? 'im nächsten Zug' : `in ${n} Zügen`),
    /** Hängt für die Vorlesehilfe an `sagt`. */
    naechste: (n: number) => `, ${n === 1 ? 'im nächsten Zug' : `in ${n} Zügen`} taucht etwas auf`,
  },
}
