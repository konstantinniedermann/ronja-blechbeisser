// Ereignisse am Weg. Die Folgen stehen nie im Text: kartentext.ts schreibt sie aus den Bausteinen daneben.
import type { Folge, Moeglichkeit, Seltenheit, SpurDef } from '../sim/typen.ts'

const kraft = (n: number): Folge => ({ t: 'kraft', n })
const knochen = (n: number): Folge => ({ t: 'knochen', n })
const deck = (tat: Extract<Folge, { t: 'deck' }>['tat'], anzahl = 1): Folge => ({ t: 'deck', tat, anzahl })
const fluch = (id: string): Folge => ({ t: 'karte', id })
const relikt = (stufe: 'klein' | 'mittel' | 'selten'): Folge => ({ t: 'relikt', stufe })
const zufallskarte = (selten: Seltenheit, plus = false): Folge => ({
  t: 'zufallskarte',
  selten,
  anzahl: 1,
  ...(plus ? { plus } : {}),
})
const ausbauenZufall = (anzahl: number): Folge => ({ t: 'ausbauenZufall', anzahl })
const kraftAnteil = (prozent: number): Folge => ({ t: 'kraftAnteil', prozent })
const LECKERLI: Folge = { t: 'leckerli' }
const chance = (prozent: number, dann: Folge[], sonst: Folge[]): Folge => ({
  t: 'chance',
  prozent,
  dann,
  sonst,
})

/** Was es kostet, muss man auch haben: `braucht` entsteht aus den Folgen. */
function braucht(folgen: Folge[]): Moeglichkeit['braucht'] {
  const b: NonNullable<Moeglichkeit['braucht']> = {}
  for (const f of folgen) {
    if (f.t === 'knochen' && f.n < 0) b.knochen = -f.n
    // Mindestens 1 Kraft muss übrig bleiben.
    if (f.t === 'kraft' && f.n < 0) b.kraft = 1 - f.n
    if (f.t === 'leckerli') b.leckerliplatz = true
    if (f.t === 'chance') {
      for (const fall of [braucht(f.dann), braucht(f.sonst)]) {
        if (fall?.kraft) b.kraft = Math.max(b.kraft ?? 0, fall.kraft)
        if (fall?.leckerliplatz) b.leckerliplatz = true
      }
    }
  }
  return Object.keys(b).length > 0 ? b : undefined
}
function wahl(text: string, folgen: Folge[], danach: string, danachSonst?: string): Moeglichkeit {
  const b = braucht(folgen)
  return { text, ...(b ? { braucht: b } : {}), folgen, danach, ...(danachSonst ? { danachSonst } : {}) }
}

export const SPURENLISTE: readonly SpurDef[] = [
  {
    id: 'heraBaelle',
    name: 'Heras Bälle',
    text: 'Hera bewacht siebzehn Bälle und zählt gerade nach. Sie ist bei zwölf.',
    akte: [1, 2, 3],
    bild: 'hera_wurf',
    hund: 'hera',
    wahl: [
      wahl('Mitspielen, bis die Pfoten brennen', [kraft(-7), deck('ausbauen')], 'Hera nennt das Aufwärmen.'),
      wahl(
        'Einen Ball einstecken',
        [relikt('klein'), fluch('schlechtesGewissen')],
        'Hera kommt auf sechzehn. Sie fängt von vorne an.',
      ),
      wahl('Beim Zählen helfen', [knochen(20)], 'Es sind siebzehn. Hera zahlt für Genauigkeit.'),
    ],
  },
  {
    id: 'gaiusImWeg',
    name: 'Gaius liegt im Weg',
    text: 'Gaius schläft quer über den Weg. Vorbei kommt hier nichts, auch keine Maschine.',
    akte: [1, 2, 3],
    bild: 'gaius_wache',
    hund: 'gaius',
    wahl: [
      wahl('Dazulegen', [{ t: 'kraftAnteil', prozent: 25 }], 'Er macht keinen Platz. Es reicht trotzdem.'),
      wahl(
        'Darüberklettern und Ballast abwerfen',
        [kraft(-6), deck('entfernen')],
        'Gaius hat nichts gemerkt. Vermutlich.',
      ),
    ],
  },
  {
    id: 'yukiImBach',
    name: 'Yuki im Bach',
    text: 'Yuki steht bis zum Bauch im Wasser und wartet auf ein Gewitter. Der Himmel ist blau.',
    akte: [1, 2],
    bild: 'yuki_stampfen',
    hund: 'yuki',
    wahl: [
      wahl('Hineinspringen', [deck('verwandeln', 2)], 'Nass sieht alles anders aus. Auch du.'),
      wahl('Am Ufer trinken', [kraft(12)], 'Schmeckt nach Yuki.'),
    ],
  },
  {
    id: 'tschiggisLoch',
    name: 'Tschiggis Loch',
    text: 'Tschiggi hat ein tiefes Loch gegraben und weiss nicht mehr, wofür. Er bietet es dir an.',
    akte: [1, 2],
    bild: 'tschiggi_graben',
    hund: 'tschiggi',
    wahl: [
      wahl(
        'Etwas darin vergraben',
        [knochen(-40), deck('entfernen')],
        'Tschiggi merkt sich die Stelle nicht. Das ist der Vorteil.',
      ),
      wahl(
        'Weitergraben',
        [chance(60, [knochen(60)], [fluch('flohstich')])],
        'Eine alte Knochenkasse. Tschiggi hat es immer gewusst.',
        'Unten wohnte schon jemand. Mit sechs Beinen.',
      ),
      wahl('Im Loch Schatten suchen', [kraft(8)], 'Unten ist es kühl. Tschiggi gräbt nebenan weiter.'),
    ],
  },
  {
    id: 'avaSingt',
    name: 'Ava singt',
    text: 'Ava übt Tonleitern, und das ganze Tal übt mit. Das Echo ist besser als sie.',
    akte: [1, 2, 3],
    bild: 'ava_heulen',
    hund: 'ava',
    wahl: [
      wahl('Auf das Echo warten', [deck('verdoppeln')], 'Alles kommt zweimal. Alles kommt zweimal.'),
      wahl(
        'Die zweite Stimme übernehmen',
        [kraft(-5), { t: 'zufallskarte', selten: 'mittel', anzahl: 1, plus: true }],
        'Ava sagt, es war fast richtig.',
      ),
      wahl('Zuhören', [kraft(10)], 'Beim dritten Mal wird es schön.'),
    ],
  },
  {
    id: 'warmerToaster',
    name: 'Ein Toaster im Gras',
    text: 'Er liegt auf dem Rücken und rührt sich nicht. Er ist noch warm, und unter ihm glänzt etwas.',
    akte: [1],
    bild: 'toaster_ko',
    wahl: [
      wahl(
        'Umdrehen',
        [chance(60, [relikt('klein')], [{ t: 'kampf', gruppe: 'dreiToaster' }])],
        'Er war wirklich tot. Glück gehabt.',
        'Er war nicht tot. Er war nicht einmal allein.',
      ),
      wahl('Die Krümel essen', [kraft(9)], 'Leicht verbrannt, sonst gut.'),
    ],
  },
  {
    id: 'ivysKuehlschrank',
    name: 'Ivys Kühlschrank',
    text: 'Ivy hat einen Kühlschrank gezähmt. Sie sitzt darin und findet es zu warm.',
    akte: [2, 3],
    bild: 'ivy_wache',
    hund: 'ivy',
    wahl: [
      wahl('Eine Weile mitfrieren', [kraft(-15), { t: 'maxKraft', n: 7 }], 'Kälte härtet ab, sagt Ivy.'),
      wahl('Etwas aus dem Gemüsefach nehmen', [{ t: 'leckerli' }], 'Es war kein Gemüse.'),
      wahl('Vor der offenen Tür liegen', [kraft(8)], 'Ivy nennt das Klimaanlage.'),
    ],
  },
  {
    id: 'werkstatt',
    name: 'Die Werkstatt',
    text: 'Hinter dem Tor surrt etwas. Auf dem Schild steht «Komme gleich», seit drei Jahren.',
    akte: [2],
    bild: 'tumbler_0',
    wahl: [
      wahl(
        'Das Tor eindrücken',
        [kraft(-12), relikt('mittel'), { t: 'kampf', gruppe: 'trockenraum' }],
        'Das Surren hört auf. Dann kommt es näher.',
      ),
      wahl('Draussen an der Werkbank üben', [kraft(-10), deck('ausbauen', 2)], 'Die Werkbank hat verloren.'),
      wahl('Den Briefkasten leeren', [knochen(50)], 'Lauter Rechnungen. Und Knochen.'),
    ],
  },
  {
    id: 'dorfbrunnen',
    name: 'Der Dorfbrunnen',
    text: 'Im Brunnen liegen Knochen, einer für jeden Wunsch. Das Wasser ist trüb.',
    akte: [2],
    pose: 'wache',
    wahl: [
      wahl(
        'Sich etwas wünschen',
        [knochen(-150), relikt('mittel')],
        'Der Wunsch war ungenau. Gekommen ist das hier.',
      ),
      wahl('Fremde Wünsche herausfischen', [knochen(90), fluch('verfilzt')], 'Nass, reich, verfilzt.'),
      wahl('Nur trinken', [kraft(10)], 'Auch gut.'),
    ],
  },
  {
    id: 'waschstrasse',
    name: 'Die Waschstrasse',
    text: 'Die Waschstrasse läuft, obwohl hier niemand ein Auto hat. Vorne steht «Vollprogramm».',
    akte: [2, 3],
    bild: 'waschmaschine_0',
    wahl: [
      wahl(
        'Vollprogramm',
        [kraft(-12), deck('entfernen', 2)],
        'Du bist sauber. Es fehlt auch sonst einiges.',
      ),
      wahl(
        'Nur föhnen',
        [kraft(-3), { t: 'ausbauenZufall', anzahl: 1 }],
        'Das Fell steht. Alles andere auch.',
      ),
      wahl('Das Münzfach ausräumen', [knochen(25)], 'Es nimmt nur Knochen. Jetzt nicht mehr.'),
    ],
  },
  {
    id: 'schaltpult',
    name: 'Das Schaltpult',
    text: 'Drei Knöpfe, keine Beschriftung. Auf dem grünen hat jemand geschlafen.',
    akte: [3],
    pose: 'sitz',
    wahl: [
      wahl(
        'Der rote',
        [chance(50, [{ t: 'ausbauenZufall', anzahl: 3 }], [kraft(-14)])],
        'Irgendwo geht ein Licht an. In dir auch.',
        'Der Knopf stand unter Strom. Du jetzt auch.',
      ),
      wahl('Der grüne', [{ t: 'kraftAnteil', prozent: 20 }], 'Die Heizung geht an. Kurz hinlegen.'),
      wahl('Der blaue', [knochen(-50), deck('verdoppeln')], 'Es war ein Kopierer.'),
    ],
  },
  {
    id: 'fliessband',
    name: 'Das Fliessband',
    text: 'Das Band trägt Kisten ins Werk. Eine riecht nach Leder, eine nach Ärger.',
    akte: [3],
    bild: 'laufband_0',
    hund: 'gaius',
    wahl: [
      wahl(
        'Die mit dem Leder',
        [kraft(-14), { t: 'zufallskarte', selten: 'selten', anzahl: 1 }],
        'Darin lag ein guter Einfall.',
      ),
      wahl(
        'Die mit dem Ärger',
        [relikt('mittel'), fluch('schlechtesGewissen')],
        'Auf dem Lieferschein steht Gaius.',
      ),
      wahl('Mitfahren und dösen', [kraft(14)], 'Die Fahrt war kurz, der Schlaf auch.'),
    ],
  },
  {
    id: 'briefkasten',
    name: 'Der Briefkasten',
    text: 'Der Briefkasten klappert, obwohl nie Post kommt. Gaius bewacht ihn trotzdem.',
    akte: [1],
    bild: 'gaius_sitz',
    hund: 'gaius',
    wahl: [
      wahl(
        'Hineingreifen',
        [chance(60, [LECKERLI], [kraft(-6)])],
        'Jemand hat Proviant verschickt.',
        'Es war eine Mausefalle. Express.',
      ),
      wahl('Gaius ablösen', [kraft(10)], 'Man sitzt gut hier.'),
    ],
  },
  {
    id: 'kompost',
    name: 'Der Komposthaufen',
    text: 'Der Haufen dampft. Tschiggi sagt, das muss so.',
    akte: [1],
    bild: 'tschiggi_graben',
    hund: 'tschiggi',
    wahl: [
      wahl('Etwas hineinwerfen', [kraft(-5), deck('entfernen')], 'In einem Jahr ist es Erde.'),
      wahl('Etwas herausholen', [relikt('klein'), fluch('flohstich')], 'Es lebt noch einiges daran.'),
      wahl('Sich daneben wärmen', [kraft(9)], 'Besser als jede Heizung. Ausser am Geruch.'),
    ],
  },
  {
    id: 'vogelhaus',
    name: 'Das Vogelhaus',
    text: 'Im Vogelhaus sitzt eine Drohne und tut, als wäre sie eine Meise.',
    akte: [1, 2],
    pose: 'sprung',
    wahl: [
      wahl('Ihr das Futter abkaufen', [knochen(-30), zufallskarte('mittel')], 'Sie verhandelt schlecht.'),
      wahl('Mitpfeifen', [ausbauenZufall(1), kraft(-4)], 'Ihr trefft beide keinen Ton.'),
      wahl('Weitergehen und nichts gesehen haben', [knochen(15)], 'Schweigegeld.'),
    ],
  },
  {
    id: 'rasensprenger',
    name: 'Der Rasensprenger',
    text: 'Er dreht sich seit gestern. Yuki dreht sich seit gestern mit.',
    akte: [1, 2],
    bild: 'yuki_sprung',
    hund: 'yuki',
    wahl: [
      wahl('Mitdrehen', [deck('verwandeln')], 'Danach steht nichts mehr, wo es war.'),
      wahl('Den Hahn zudrehen', [knochen(35), kraft(-5)], 'Der Nachbar zahlt. Yuki schmollt.'),
      wahl('Kurz abkühlen', [kraft(8)], 'Erfrischend. Und einseitig.'),
    ],
  },
  {
    id: 'fundbuero',
    name: 'Das Fundbüro',
    text: 'Hera steht am Schalter und meldet einen Ball vermisst. Der Schalter ist ein Toaster.',
    akte: [2],
    bild: 'hera_sitz',
    hund: 'hera',
    wahl: [
      wahl('Etwas Fremdes abholen', [knochen(-60), relikt('klein')], 'Niemand hat nach dem Namen gefragt.'),
      wahl('Etwas abgeben', [deck('entfernen'), kraft(-7)], 'Es wird ein Jahr aufbewahrt. Leider.'),
      wahl('Hera beim Suchen helfen', [kraft(12)], 'Der Ball war in ihrem Maul.'),
    ],
  },
  {
    id: 'altglas',
    name: 'Der Altglascontainer',
    text: 'Darin rumpelt es im Takt. Auf dem Deckel steht «Nicht nach 20 Uhr».',
    akte: [2],
    bild: 'boiler_ko',
    wahl: [
      wahl('Hineinklettern', [kraft(-10), relikt('mittel')], 'Ganz unten lag etwas Ganzes.'),
      wahl('Das Pfand einlösen', [knochen(45), fluch('verfilzt')], 'Klebrig, aber lohnend.'),
      wahl('Im Takt mitwippen', [kraft(8)], 'Gar nicht schlecht für Altglas.'),
    ],
  },
  {
    id: 'tanzstunde',
    name: 'Die Tanzstunde',
    text: 'Ava gibt Unterricht. Die Waschmaschine in der ersten Reihe hat Talent.',
    akte: [2, 3],
    bild: 'ava_heulen',
    hund: 'ava',
    wahl: [
      wahl('Vortanzen', [kraft(-8), deck('ausbauen')], 'Ava sagt: nochmals, mit Gefühl.'),
      wahl('Abschauen', [zufallskarte('klein', true)], 'Schritt, Schritt, Schleudern.'),
      wahl('Am Buffet warten', [LECKERLI], 'Der wichtigste Teil jeder Tanzstunde.'),
    ],
  },
  {
    id: 'automat',
    name: 'Der Fahrkartenautomat',
    text: 'Der Automat verkauft Fahrkarten nach oben. Ivy steht seit drei Stunden an, vor ihr ist niemand.',
    akte: [2, 3],
    bild: 'ivy_sitz',
    hund: 'ivy',
    wahl: [
      wahl(
        'Einfache Fahrt lösen',
        [knochen(-40), kraftAnteil(35)],
        'Die Bahn fährt nicht, aber der Warteraum hat Kissen.',
      ),
      wahl(
        'Am Automaten rütteln',
        [chance(50, [knochen(80)], [kraft(-9)])],
        'Er gibt nach.',
        'Er rüttelt zurück.',
      ),
      wahl('Ivy vorlassen', [kraft(7)], 'Sie nimmt den Stehplatz.'),
    ],
  },
  {
    id: 'schwarzesBrett',
    name: 'Das Schwarze Brett',
    text: 'Jemand sucht einen Rasenmäher, zahm. Darunter hängen zwei andere Zettel.',
    akte: [1, 2, 3],
    pose: 'wache',
    wahl: [
      wahl(
        'Tausche dies gegen das',
        [deck('verwandeln', 2), knochen(-20)],
        'Beide Seiten fühlen sich betrogen.',
      ),
      wahl('Aushilfe gesucht', [kraft(-8), knochen(50)], 'Die Arbeit war genau so, wie sie klang.'),
      wahl('Den eigenen Zettel aufhängen', [kraft(6)], 'Suche Ruhe. Biete Knochen, eventuell.'),
    ],
  },
  {
    id: 'seilbahn',
    name: 'Die Seilbahn',
    text: 'Die Gondel trägt höchstens 200 Kilo. Gaius sitzt schon drin.',
    akte: [3],
    bild: 'gaius_wache',
    hund: 'gaius',
    wahl: [
      wahl(
        'Dazusetzen',
        [kraft(-12), zufallskarte('selten')],
        'Aussteigen war nicht vorgesehen. Ihr habt es trotzdem getan.',
      ),
      wahl('Gepäck zurücklassen', [knochen(-30), deck('entfernen')], 'Die Gondel dankt.'),
      wahl('Zu Fuss gehen', [kraft(10)], 'Oben wartet Gaius und fragt, wo du bleibst.'),
    ],
  },
  {
    id: 'ersatzteile',
    name: 'Das Ersatzteillager',
    text: 'Regale bis zur Decke, alles beschriftet, nichts am richtigen Ort.',
    akte: [3],
    bild: 'presse_0',
    wahl: [
      wahl('Etwas einbauen', [{ t: 'maxKraft', n: -6 }, relikt('mittel')], 'Passt nicht ganz. Hält aber.'),
      wahl(
        'Aufräumen',
        [kraft(-10), deck('ausbauen', 2)],
        'Jetzt findet es niemand mehr. Früher auch nicht.',
      ),
      wahl('Schrauben verkaufen', [knochen(45)], 'Stückpreis: verhandelbar.'),
    ],
  },
  {
    id: 'nachtwaechter',
    name: 'Der Nachtwächter',
    text: 'Ein Kühlschrank mit Mütze. Er hat Feierabend und will nur reden.',
    akte: [3],
    bild: 'kuehlschrank_0',
    wahl: [
      wahl('Zuhören', [kraft(-6), deck('verdoppeln')], 'Er erzählt alles zweimal.'),
      wahl(
        'Die Mütze nehmen',
        [chance(60, [relikt('mittel')], [fluch('schlechtesGewissen')])],
        'Steht dir.',
        'Stand ihm besser.',
      ),
      wahl('Etwas Kaltes trinken', [kraftAnteil(20)], 'Er besteht darauf.'),
    ],
  },
]
