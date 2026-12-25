// Ereignisse am Weg. Die Folgen stehen nie im Text: kartentext.ts schreibt sie aus den Bausteinen daneben.
import type { Folge, Moeglichkeit, SpurDef } from '../sim/typen.ts'

const kraft = (n: number): Folge => ({ t: 'kraft', n })
const knochen = (n: number): Folge => ({ t: 'knochen', n })
const deck = (tat: Extract<Folge, { t: 'deck' }>['tat'], anzahl = 1): Folge => ({ t: 'deck', tat, anzahl })
const fluch = (id: string): Folge => ({ t: 'karte', id })
const relikt = (stufe: 'klein' | 'mittel' | 'selten'): Folge => ({ t: 'relikt', stufe })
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
      const unten = braucht(f.sonst)
      if (unten?.kraft) b.kraft = Math.max(b.kraft ?? 0, unten.kraft)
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
    bild: 'ronja_wache',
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
    bild: 'ronja_sitz',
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
]
