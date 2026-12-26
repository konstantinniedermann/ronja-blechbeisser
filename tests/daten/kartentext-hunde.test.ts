// Jede Textform aus den Kartentabellen der sechs Hunde (docs/spec-hunde.md §2 bis §8, §12, §13), mit Proben statt echter Karten
import { describe, expect, it } from 'vitest'
import {
  ab,
  alsFundstueck,
  ausbuddeln,
  dazu,
  gib,
  hallen,
  heilen,
  holen,
  je,
  jeStapel,
  jeZ,
  kurzschluss,
  puste,
  rempeln,
  schaden,
  schutz,
  schwelle,
  vergraben,
  wenn,
  z,
  ziehen,
} from '../../src/daten/bausteine.ts'
import { BEGRIFFE } from '../../src/daten/begriffe.ts'
import { karte as karteDef, SCHALTER } from '../../src/daten/index.ts'
import {
  alsText,
  begriff,
  echotext,
  kartentext,
  kurzzahl,
  leckerlitext,
  mitBegriffen,
  relikttext,
  rueckwegtext,
  schaltertext,
  zustandstext,
} from '../../src/daten/kartentext.ts'
import type {
  Baustein,
  Bedingung,
  Haken,
  KarteDef,
  Regeln,
  SchalterDef,
  Textzeile,
} from '../../src/sim/typen.ts'
import { karte, probe, relikt, zustand } from '../sim/hunde/hilfe.ts'
import '../sim/hunde/proben.ts'

zustand('vorratT', {
  art: 'gut',
  abbau: 'ganzZugBeginn',
  haken: [{ wann: 'zugBeginn', tu: [ziehen(je('stapel', 1))] }],
})
zustand('echoT', { art: 'gut', regeln: { naechsteEcho: 1 } })
zustand('vollT', { art: 'gut', regeln: { echoVoll: 1 } })
zustand('rabattT', { art: 'gut', abbau: 'ganzZugEnde', regeln: { ballRabatt: 1 } })
zustand('gratisT', { art: 'gut', abbau: 'ganzZugEnde', regeln: { remplerGratis: 1 } })

const istZiel = (name: string, dann: Baustein[], sonst?: Baustein[]) =>
  wenn({ art: 'zielHat', z: name }, dann, sonst)
const nassMaschinen = (mal: number) => jeZ('maschinenMit', 'nass', mal)
const eingefrorene = (mal: number) => jeZ('maschinenMit', 'eingefroren', mal)
const unterHalb: Bedingung = { art: 'kraftUnter', anteil: 0.5 }

const KARTENTEXTE: [text: string, tu: Baustein[], mehr?: Partial<KarteDef>][] = [
  // Gaius
  ['5 Schaden, dazu 1 je 5 Schutz.', [schaden(dazu(z(5, 2), je('schutz', 1, 0, 5)))]],
  ['5 Schutz, dazu 1 je 5 Schutz.', [schutz(dazu(z(5, 2), je('schutz', 1, 0, 5)))]],
  ['Rempeln: 4 Schaden, dazu 1 je Wucht.', [rempeln(schaden(dazu(z(4), je('wucht', 1))))]],
  ['6 Schutz, dazu 2 je Maschine.', [schutz(dazu(z(6), je('maschinen', 2)))]],
  ['Rempeln: 10 Schaden an alle, dazu 3 je Wucht.', [rempeln(schaden(dazu(z(10), je('wucht', 3)), 'alle'))]],
  ['7 Schutz. Ziel: 1 Markiert.', [schutz(z(7)), gib('markiert', z(1), 'eins')]],
  ['8 Schaden. Ab 10 Schutz: 1 Matt.', [schaden(z(8)), ab('schutz', 10, [gib('matt', z(1), 'eins')])]],
  ['5 Schaden, dazu 2 je Struppig.', [schaden(dazu(z(5), jeZ('beiDir', 'struppig', 2)))]],
  ['Rempeln: 3 Schaden je Wucht.', [rempeln(schaden(je('wucht', 3)))]],
  ['Rempeln: 5 Schaden. Ziehe 1 Karte je 5 Wucht.', [rempeln(schaden(z(5)), ziehen(je('wucht', 1, 0, 5)))]],
  [
    'Ab 20 Schutz: Ziehe 1 Karte, dazu 2 Puste. Sonst: 8 Schutz. Verbraucht.',
    [ab('schutz', 20, [ziehen(z(1)), puste(z(2))], [schutz(z(8))])],
    { verbraucht: true },
  ],
  ['3 Schaden je Struppig an alle.', [schaden(jeZ('beiDir', 'struppig', 3), 'alle')]],
  ['Bis Zugende kosten Rempler keinen Schutz. Verbraucht.', [gib('gratisT', z(1))], { verbraucht: true }],
  ['1 Matt an alle je 10 Schutz.', [gib('matt', je('schutz', 1, 0, 10), 'alle')]],
  ['1 Matt je 10 Schutz.', [gib('matt', je('schutz', 1, 0, 10), 'eins')]],
  // Hera
  ['5 Schaden. Rückweg: 3 Schaden. Ball.', [schaden(z(5))], { rueckweg: [schaden(z(3))] }],
  ['9 Schaden. Rückweg: 6 Schaden an alle. Ball.', [schaden(z(9))], { rueckweg: [schaden(z(6), 'alle')] }],
  [
    '2× 3 Schaden. Rückweg: 2× 3 Schaden. Ball.',
    [schaden(z(3), 'eins', z(2))],
    { rueckweg: [schaden(z(3), 'eins', z(2))] },
  ],
  ['Ab 4 Handkarten: 7 Schutz. Sonst: 5 Schutz.', [ab('hand', 4, [schutz(z(7))], [schutz(z(5))])]],
  ['4 Schaden, dazu 2 je liegender Ball.', [schaden(dazu(z(4), je('baelle', 2)))]],
  ['Hole alle Bälle zurück.', [holen()]],
  ['6 Schutz. Hole 1 Ball zurück.', [schutz(z(6)), holen(z(1))]],
  [
    'Wirf 1 Karte ab. Hole 2 Bälle zurück.',
    [{ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'abwerfen' }, holen(z(2))],
  ],
  ['Ziehe 1 Karte. Hole 1 Ball zurück.', [ziehen(z(1)), holen(z(1))]],
  ['6 Schutz. Ab 2 Bällen: Ziehe 1 Karte.', [schutz(z(6)), ab('baelle', 2, [ziehen(z(1))])]],
  ['2 Schaden je Handkarte.', [schaden(je('hand', 2))]],
  ['Alle Rückwege wirken. Die Bälle bleiben liegen.', [holen(undefined, true)]],
  [
    'Hole alle Bälle zurück. Bälle kosten diesen Zug 1 weniger. Verbraucht.',
    [holen(), gib('rabattT', z(1))],
    { verbraucht: true },
  ],
  ['1 Puste je 2 liegende Bälle.', [puste(je('baelle', 1, 0, 2))]],
  // Yuki
  ['4 Schaden und 2 Nass.', [schaden(z(4)), gib('nass', z(2), 'eins')]],
  ['Kurzschluss: 3 Schaden je Nass.', [kurzschluss(z(3))]],
  ['Kurzschluss an allen: 2 Schaden je Nass.', [kurzschluss(z(2), 'alle')]],
  ['Kurzschluss: 2 Schaden je Nass. Die Hälfte des Nass bleibt.', [kurzschluss(z(2), 'eins', 'haelfte')]],
  ['6 Schaden. Kurzschluss: 1 Schaden je Nass.', [schaden(z(6)), kurzschluss(z(1))]],
  ['5 Schaden und 1 Nass an alle.', [schaden(z(5), 'alle'), gib('nass', z(1), 'alle')]],
  ['3 Schutz. Ziehe 1 Karte je nasse Maschine.', [schutz(z(3)), ziehen(nassMaschinen(1))]],
  [
    '8 Schaden. Ist das Ziel Nass: 1 Markiert.',
    [schaden(z(8)), istZiel('nass', [gib('markiert', z(1), 'eins')])],
  ],
  ['4 Schutz je nasse Maschine.', [schutz(nassMaschinen(4))]],
  [
    '1 Nass an alle, dazu 1 je 2 Nass am Ziel.',
    [gib('nass', dazu(z(1), jeZ('amZiel', 'nass', 1, 0, 2)), 'alle')],
  ],
  ['Je nasse Maschine 2× 3 Schaden an zufällige Gegner.', [schaden(z(3), 'zufall', nassMaschinen(2))]],
  ['4 Schaden, dazu 1 je Nass am Ziel.', [schaden(dazu(z(4), jeZ('amZiel', 'nass', 1)))]],
  [
    '3 Nass an alle. Ab 3 nassen Maschinen: 2 Puste.',
    [gib('nass', z(3), 'alle'), ab('maschinenMit', 3, [puste(z(2))], undefined, 'nass')],
  ],
  [
    'Ab 8 Nass am Ziel: 30 Schaden. Sonst: 5 Nass.',
    [ab('amZiel', 8, [schaden(z(30))], [gib('nass', z(5), 'eins')], 'nass')],
  ],
  // Ivy
  ['5 Schutz. Eine zufällige Maschine: 1 Frost.', [schutz(z(5)), gib('frost', z(1), 'zufall')]],
  [
    'Ist das Ziel Eingefroren: 16 Schaden. Sonst: 7 Schaden.',
    [istZiel('eingefroren', [schaden(z(16))], [schaden(z(7))])],
  ],
  ['6 Schutz. Schwelle am Ziel sinkt um 1.', [schutz(z(6)), schwelle(z(-1))]],
  ['3 Frost. Schwelle am Ziel steigt um 3.', [gib('frost', z(3), 'eins'), schwelle(z(3))]],
  ['1 Frost an alle. Alle Schwellen sinken um 2.', [gib('frost', z(1), 'alle'), schwelle(z(-2), 'alle')]],
  ['Alle Schwellen steigen um 2.', [schwelle(z(2), 'alle')]],
  [
    '12 Schaden. Hat das Ziel Frost: 2 Frost.',
    [schaden(z(12)), istZiel('frost', [gib('frost', z(2), 'eins')])],
  ],
  ['3 Schaden je Frost am Ziel.', [schaden(jeZ('amZiel', 'frost', 3))]],
  ['3 Schaden je Frost am Ziel an alle.', [schaden(jeZ('amZiel', 'frost', 3), 'alle')]],
  [
    '7 Schutz. Ist eine Maschine Eingefroren: Ziehe 1 Karte.',
    [schutz(z(7)), ab('maschinenMit', 1, [ziehen(z(1))], undefined, 'eingefroren')],
  ],
  ['7 Schaden je eingefrorene Maschine an alle.', [schaden(eingefrorene(7), 'alle')]],
  ['2 Puste je eingefrorene Maschine.', [puste(eingefrorene(2))]],
  // Ava
  ['4 Schaden. Echo.', [schaden(z(4))], { echo: true }],
  [
    'Alle Maschinen: 2 Matt. Du bekommst 4 Erholung. Echo. Verbraucht.',
    [gib('matt', z(2), 'alle'), gib('erholung', z(4))],
    { echo: true, verbraucht: true },
  ],
  ['6 Schaden, dazu 2 je wartendes Echo.', [schaden(dazu(z(6), je('echos', 2)))]],
  ['Die nächste Karte hat Echo.', [gib('echoT', z(1))]],
  ['Die nächsten 2 Karten haben Echo.', [gib('echoT', z(2))]],
  ['4 Schaden. Ab 1 Echo: 1 Markiert.', [schaden(z(4)), ab('echos', 1, [gib('markiert', z(1), 'eins')])]],
  ['Ab 3 Echos: 2 Puste. Sonst: Ziehe 1 Karte.', [ab('echos', 3, [puste(z(2))], [ziehen(z(1))])]],
  ['3 Schutz. 1 Echo wirkt sofort.', [schutz(z(3)), hallen(z(1))]],
  ['Alle Echos wirken sofort.', [hallen()]],
  ['Alle Echos wirken sofort zweimal.', [hallen(undefined, 2)]],
  ['Die nächsten 2 Echos wirken mit voller Kraft.', [gib('vollT', z(2))]],
  [
    'Nimm 1 Karte aus der Ablage auf die Hand, dazu 2 Schutz. Die nächste Karte hat Echo.',
    [{ t: 'waehlen', aus: 'ablage', anzahl: z(1), tat: 'aufDieHand' }, schutz(z(2)), gib('echoT', z(1))],
  ],
  // Tschiggi
  ['6 Schaden. Als Fundstück: 1 Markiert.', [schaden(z(6)), alsFundstueck([gib('markiert', z(1), 'eins')])]],
  [
    'Als Fundstück: 14 Schaden. Sonst: 8 Schaden. Vergräbt sich.',
    [alsFundstueck([schaden(z(14))], [schaden(z(8))])],
    { vergraebtSich: true },
  ],
  ['Vergrabe 1 Karte.', [vergraben(z(1))]],
  ['Vergrabe 1 Karte, dazu 3 Schutz.', [vergraben(z(1)), schutz(z(3))]],
  ['Vergrabe 1 Karte aus der Ablage.', [vergraben(z(1), 'ablage')]],
  ['12 Schutz. Vergrabe alle Handkarten.', [schutz(z(12)), vergraben(z(10))]],
  ['Vergrabe 2 Karten. Im nächsten Zug 2 Karten mehr.', [vergraben(z(2)), gib('vorratT', z(2))]],
  ['Ziehe 2 Karten. Vergrabe 1 Karte.', [ziehen(z(2)), vergraben(z(1))]],
  [
    '7 Schutz. Ab 2 vergrabenen Karten: 1 Struppig.',
    [schutz(z(7)), ab('gruben', 2, [gib('struppig', z(1))])],
  ],
  ['5 Schaden, dazu 2 je vergrabene Karte.', [schaden(dazu(z(5), je('gruben', 2)))]],
  ['Ziehe 1 Karte. Buddle 1 Karte aus.', [ziehen(z(1)), ausbuddeln(z(1))]],
  ['Buddle alle Karten aus. Vergrabe 1 Karte.', [ausbuddeln(), vergraben(z(1))]],
  // Neutrale
  ['Unter 50 % Kraft: 8 Schutz. Sonst: 3 Schutz.', [wenn(unterHalb, [schutz(z(8))], [schutz(z(3))])]],
  [
    'Als erste Karte im Zug: 13 Schaden. Sonst: 6 Schaden.',
    [wenn({ art: 'ersteKarte' }, [schaden(z(13))], [schaden(z(6))])],
  ],
  ['Ziehe 2 Karten, heile 2 Kraft.', [ziehen(z(2)), heilen(z(2))]],
  [
    '1 Matt an alle. Reiss allen den Schutz weg.',
    [gib('matt', z(1), 'alle'), { t: 'schutzWeg', ziel: 'alle' }],
  ],
  // Trifft es dich und eine Maschine und ist ein Zustand dabei, hat jeder seinen Satz.
  ['5 Schutz. Alle Maschinen: 1 Nass.', [schutz(z(5)), gib('nass', z(1), 'alle')]],
  ['9 Schaden. Du bekommst 2 Struppig.', [schaden(z(9)), gib('struppig', z(2))]],
  ['Alle Maschinen: 1 Matt. Du bekommst 4 Erholung.', [gib('matt', z(1), 'alle'), gib('erholung', z(4))]],
  [
    '4 Schutz. Du bekommst 1 Struppig. Ziel: 1 Matt.',
    [schutz(z(4)), gib('struppig', z(1)), gib('matt', z(1), 'eins')],
  ],
  [
    '5 Schaden und 2 Nass. 3 Schutz. Du bekommst 1 Struppig.',
    [schaden(z(5)), gib('nass', z(2), 'eins'), schutz(z(3)), gib('struppig', z(1))],
  ],
  // Sonst bleibt es ein Satz.
  ['9 Schaden und 5 Schutz.', [schaden(z(9)), schutz(z(5))]],
  ['7 Schutz und 1 Struppig.', [schutz(z(7)), gib('struppig', z(1))]],
]
KARTENTEXTE.forEach(([, tu, mehr], i) => karte(`text${i}`, tu, mehr))

function umbruch(text: string, breite = 34): number {
  let [n, zeile] = [1, '']
  for (const wort of text.split(' ')) {
    if (zeile && zeile.length + 1 + wort.length > breite) [n, zeile] = [n + 1, wort]
    else zeile = zeile ? `${zeile} ${wort}` : wort
  }
  return n
}

describe('Karten', () => {
  it.each(KARTENTEXTE.map(([text], i) => [text, i] as const))('%s', (text, i) => {
    const zeilen = kartentext(karteDef(`text${i}`), false).map(alsText)
    expect(zeilen.join(' ')).toBe(text)
    expect(zeilen.reduce((n, t) => n + umbruch(t), 0)).toBeLessThanOrEqual(3)
  })

  it('alle neuen Fachwörter sind antippbar und kurz erklärt', () => {
    const gefunden = new Set(
      KARTENTEXTE.flatMap((_, i) => kartentext(karteDef(`text${i}`), false))
        .flat()
        .flatMap((t) => (t.art === 'begriff' ? [t.id] : [])),
    )
    for (const id of ['rempeln', 'wucht', 'ball', 'rueckweg', 'kurzschluss', 'schwelle', 'echo', 'vergraben'])
      expect(gefunden, id).toContain(id)
    for (const id of ['vergraebtSich', 'ausbuddeln', 'fundstueck', 'nass', 'frost', 'eingefroren'])
      expect(gefunden, id).toContain(id)
    const antippbar = (zeile: Textzeile) =>
      zeile.flatMap((t) => (t.art === 'begriff' ? [[t.id, t.text]] : []))
    expect(antippbar(relikttextVon([], { nassDaempft: 1 }))).toEqual([['nass', 'Nasse']])
    expect(antippbar(relikttextVon([], { eisbruch: 4 }))).toEqual([['eingefroren', 'Eingefrorene']])
    const zweimal = karte('gebeugt', [
      schutz(nassMaschinen(4)),
      ab('maschinenMit', 3, [heilen(z(1))], undefined, 'eingefroren'),
    ])
    expect(kartentext(karteDef(zweimal), false).flatMap(antippbar)).toEqual([
      ['schutz', 'Schutz'],
      ['nass', 'nasse'],
      ['eingefroren', 'eingefrorenen'],
    ])
    expect(antippbar(mitBegriffen('bei 3 nassen Maschinen'))).toEqual([['nass', 'nassen']])
    expect(alsText(relikttextVon([], { standfestPlus: 5 }))).toContain('Standfest')
    expect(BEGRIFFE.standfest?.text).toBe('Bis zu 10 Schutz verfallen bei Gaius nie.')
    expect(begriff('frost').text).toBe(
      'Macht je Treffer 1 Schaden weniger. An der Schwelle friert die Maschine ein.',
    )
  })
})

let nr = 0
function relikttextVon(haken: Haken[], regeln: Regeln = {}) {
  return relikttext(relikt(`relikttext${nr++}`, haken, regeln))
}

describe('Haken', () => {
  const schutz4 = [schutz(z(4))]
  it.each<[string, Haken]>([
    ['Jeder 2. Rempler: 4 Schutz.', { wann: 'rempler', jede: 2, tu: schutz4 }],
    ['Erster Rempler je Zug: 4 Schutz.', { wann: 'rempler', jeZugEinmal: true, tu: schutz4 }],
    ['Nach jedem Rempler: 4 Schutz.', { wann: 'rempler', tu: schutz4 }],
    ['Jeder 3. Rückweg: 4 Schutz.', { wann: 'rueckweg', jede: 3, tu: schutz4 }],
    ['Erster Rückweg je Zug: 4 Schutz.', { wann: 'rueckweg', jeZugEinmal: true, tu: schutz4 }],
    ['Jeder Rückweg: 4 Schutz.', { wann: 'rueckweg', tu: schutz4 }],
    ['Jeder 3. Kurzschluss: 1 Puste.', { wann: 'kurzschluss', jede: 3, tu: [puste(z(1))] }],
    ['Erster Kurzschluss je Zug: 4 Schutz.', { wann: 'kurzschluss', jeZugEinmal: true, tu: schutz4 }],
    ['Nach jedem Kurzschluss: 1 Nass an alle.', { wann: 'kurzschluss', tu: [gib('nass', z(1), 'alle')] }],
    [
      'Friert eine Maschine ein: Ziehe 1 Karte, dazu 3 Schutz.',
      { wann: 'eingefroren', tu: [ziehen(z(1)), schutz(z(3))] },
    ],
    ['Jedes 5. Echo: 1 Biss.', { wann: 'echo', jede: 5, tu: [gib('biss', z(1))] }],
    ['Erstes Echo je Zug: 3 Schutz.', { wann: 'echo', jeZugEinmal: true, tu: [schutz(z(3))] }],
    ['Jedes Echo: 1 Schaden an alle.', { wann: 'echo', tu: [schaden(z(1), 'alle')] }],
    ['Jede 5. aufgetauchte Karte: 1 Biss.', { wann: 'aufgetaucht', jede: 5, tu: [gib('biss', z(1))] }],
    [
      'Taucht je Zug die erste Karte auf: Ziehe 1 Karte.',
      { wann: 'aufgetaucht', jeZugEinmal: true, tu: [ziehen(z(1))] },
    ],
    [
      'Taucht je Zug die erste Karte auf: 1 Puste.',
      { wann: 'aufgetaucht', jeZugEinmal: true, tu: [puste(z(1))] },
    ],
    ['Taucht eine Karte auf: 2 Schaden an alle.', { wann: 'aufgetaucht', tu: [schaden(z(2), 'alle')] }],
    [
      'Beim ersten Treffer je Zug: 1 Biss.',
      { wann: 'getroffen', jeZugEinmal: true, tu: [gib('biss', z(1))] },
    ],
    [
      'Bei jedem Treffer gegen dich: 1 Frost an den Angreifer.',
      { wann: 'getroffen', tu: [gib('frost', z(1), 'eins')] },
    ],
    [
      'Zugende ab 15 Schutz: 1 Struppig.',
      { wann: 'zugEnde', tu: [ab('schutz', 15, [gib('struppig', z(1))])] },
    ],
    [
      'Zugende ab 20 Schutz: Im nächsten Zug 2 Karten mehr.',
      { wann: 'zugEnde', tu: [ab('schutz', 20, [gib('vorratT', z(2))])] },
    ],
    ['Zugende ab 3 Bällen: 6 Schutz.', { wann: 'zugEnde', tu: [ab('baelle', 3, [schutz(z(6))])] }],
    [
      'Zugende ab 2 vergrabenen Karten: 5 Schutz.',
      { wann: 'zugEnde', tu: [ab('gruben', 2, [schutz(z(5))])] },
    ],
    ['Zugbeginn ab 3 Echos: Ziehe 2 Karten.', { wann: 'zugBeginn', tu: [ab('echos', 3, [ziehen(z(2))])] }],
    [
      'Zugende: 1 Schaden je 3 Schutz an alle.',
      { wann: 'zugEnde', tu: [schaden(je('schutz', 1, 0, 3), 'alle')] },
    ],
    [
      'Zugende: 1 Schaden je 2 Schutz an alle.',
      { wann: 'zugEnde', tu: [schaden(je('schutz', 1, 0, 2), 'alle')] },
    ],
    ['Zugende: 1 Schutz je liegender Ball.', { wann: 'zugEnde', tu: [schutz(je('baelle', 1))] }],
    ['Kampfbeginn: Du bekommst 2 Markiert.', { wann: 'kampfBeginn', tu: [gib('markiert', z(2))] }],
    ['Kampfbeginn: Die nächste Karte hat Echo.', { wann: 'kampfBeginn', tu: [gib('echoT', z(1))] }],
  ])('%s', (text, h) => expect(alsText(relikttextVon([h]))).toBe(text))
})

describe('Wer was bekommt', () => {
  it.each<[string[], Baustein[]]>([
    [
      ['Du bekommst 3 Erholung.', 'Alle Maschinen: 2 Nass.'],
      [gib('erholung', z(3)), gib('nass', z(2), 'alle')],
    ],
    [
      ['Du bekommst 1 Dickes Blech.', 'Ziel: 3 Nass.'],
      [gib('blech', z(1)), gib('nass', z(3), 'eins')],
    ],
    [
      ['5 Schutz.', 'Du bekommst 1 Biss und 1 Flink.', 'Ziel: 2 Matt.', 'Ziehe 1 Karte.'],
      [schutz(z(5)), gib('biss', z(1)), gib('flink', z(1)), gib('matt', z(2), 'eins'), ziehen(z(1))],
    ],
    [['2 Markiert an alle, auch an dich.'], [gib('markiert', z(2), 'alle'), gib('markiert', z(2))]],
  ])('%j', (text, tu) => expect(kartentext(karteDef(karte('werWas', tu)), false).map(alsText)).toEqual(text))
})

it('Tennisball: Nach dem ersten Schlag der Karte rechnet ihr Kurzschluss ohne Zuschlag', () => {
  const schlag = karte('ballSchlag', [schaden(z(6)), kurzschluss(z(1))])
  const nur = karte('ballNur', [kurzschluss(z(1))])
  const p = probe({ hand: [schlag, nur], relikte: ['tennisball'], gegner: ['puppe'] })
  p.g[0]!.zustaende.nass = 4
  const jetzt = p.k.hand.map((c) => alsText(kartentext(c, false, p.l, p.g[0]!.nr).at(-1)!))
  expect(jetzt.map((t) => /jetzt (\d+)/.exec(t)?.[1])).toEqual(['4', '14'])
})

describe('Talente mit «je» zeigen die fertige Zahl', () => {
  const jeDrei = [schaden(jeStapel(je('schutz', 1, 0, 3)), 'alle')]
  zustand('jeT', { haken: [{ wann: 'zugEnde', tu: jeDrei }] })
  zustand('jeMalT', { haken: [{ wann: 'zugEnde', tu: [schutz(jeStapel(je('baelle', 2)))] }] })
  zustand('dazuT', { haken: [{ wann: 'zugEnde', tu: [schutz(jeStapel(dazu(z(2), je('baelle', 1))))] }] })
  it.each<[string, string, number]>([
    ['Zugende: 1 Schaden je 3 Schutz an alle.', 'jeT', 1],
    ['Zugende: 2 Schaden je 3 Schutz an alle.', 'jeT', 2],
    ['Zugende: 6 Schutz je liegender Ball.', 'jeMalT', 3],
    ['Zugende: 4 Schutz, dazu 2 je liegender Ball.', 'dazuT', 2],
  ])('%s', (text, id, n) => expect(alsText(zustandstext(id, n))).toBe(text))

  it('ebenso auf der Karte, auch im Kampf', () => {
    const id = karte('jeTalent', [gib('jeT', z(1))], { art: 'talent' })
    const p = probe({ hand: [id], schutz: 9, zustaende: { jeT: 1 } })
    for (const l of [null, p.l])
      expect(kartentext(p.k.hand[0]!, false, l).map(alsText)).toEqual([
        'Zugende: 1 Schaden je 3 Schutz an alle.',
      ])
  })
})

describe('Regeln', () => {
  it.each<[string, Regeln]>([
    ['Standfest hält 6 Schutz mehr.', { standfestPlus: 6 }],
    ['Jeder Rempler hat 3 Wucht mehr.', { wuchtPlus: 3 }],
    ['Bis Zugende kosten Rempler keinen Schutz.', { remplerGratis: 1 }],
    ['Rückwege machen 2 Schaden mehr.', { rueckwegPlus: 2 }],
    ['Bälle kosten diesen Zug 1 weniger.', { ballRabatt: 1 }],
    ['Kurzschlüsse machen 1 Schaden je Nass mehr.', { kurzschlussPlus: 1 }],
    ['Nach einem Kurzschluss bleiben 2 Nass am Ziel.', { nassRest: 2 }],
    ['Nasse Maschinen machen je Treffer 1 Schaden weniger.', { nassDaempft: 1 }],
    ['Alle Schwellen sind 1 tiefer.', { schwellePlus: -1 }],
    ['Beim Einfrieren bleiben 3 Frost.', { frostRest: 3 }],
    ['Eingefrorene nehmen je Treffer 4 Schaden mehr.', { eisbruch: 4 }],
    ['Die nächste Karte hat Echo.', { naechsteEcho: 1 }],
    ['Echos machen 2 Schaden und Schutz mehr.', { echoPlus: 2 }],
    ['Die nächsten 2 Echos wirken mit voller Kraft.', { echoVoll: 2 }],
    ['Neue Echos hallen 1 Zug länger.', { echoDauer: 1 }],
    ['Fundstücke sind um 25 % stärker.', { fundPlus: 25 }],
    ['Vergrabenes taucht 1 Zug früher auf.', { grabZeit: 1 }],
  ])('%s', (text, regeln) => expect(alsText(relikttextVon([], regeln))).toBe(text))

  it('Eingefroren', () => {
    expect(alsText(zustandstext('eingefroren', 1))).toBe('Lässt die nächste Handlung aus.')
    expect(alsText(zustandstext('frost', 4))).toContain('je Treffer 4 Schaden weniger')
  })
})

describe('Schalter: Wortlaut wie in der Spec §10', () => {
  it.each<[string, Omit<SchalterDef, 'id' | 'name'>]>([
    ['Maschinen haben 25 % mehr Kraft.', { regeln: { maschinenKraft: 25 } }],
    ['Maschinen machen 25 % mehr Schaden.', { regeln: { maschinenSchaden: 25 } }],
    ['1 Puste mehr je Zug.', { regeln: { pusteJeZug: 1 } }],
    ['1 Karte mehr je Zug.', { regeln: { kartenJeZug: 1 } }],
    ['Am Schlafplatz kein Schlafen.', { regeln: { keinSchlafen: 1 } }],
    ['Beginn mit 300 Knochen.', { beginn: { knochen: 300 } }],
    [
      'Das Startdeck sind 10 zufällige eigene Karten, davon mindestens 3 Angriffe und 3 Tricks.',
      { beginn: { deck: { karten: 10, angriffe: 3, tricks: 3 } } },
    ],
    ['Beginn mit 3 zufälligen Relikten.', { beginn: { relikte: 3 } }],
  ])('%s', (text, d) => {
    SCHALTER.textP = { id: 'textP', name: 'P', ...d }
    expect(alsText(schaltertext('textP'))).toBe(text)
    delete SCHALTER.textP
  })
})

it('Leckerli: «Buddle alle Karten aus, dazu 1 Puste.»', async () => {
  const { LECKERLI } = await import('../../src/daten/index.ts')
  const mit = (tu: Baustein[]) => {
    LECKERLI.textP = { id: 'textP', name: 'textP', tu, selten: 'klein' }
    return alsText(leckerlitext('textP'))
  }
  expect(mit([ausbuddeln(), puste(z(1))])).toBe('Buddle alle Karten aus, dazu 1 Puste.')
  expect(mit([holen(), ziehen(z(1))])).toBe('Hole alle Bälle zurück. Ziehe 1 Karte.')
  delete LECKERLI.textP
})

describe('Im Kampf', () => {
  const mit = (tu: Baustein[], mehr?: Partial<KarteDef>) => karte(`kampftext${nr++}`, tu, mehr)
  const lies = (p: ReturnType<typeof probe>, id: string, ziel?: number) =>
    kartentext(
      p.k.hand.find((c) => c.id === id)!,
      false,
      p.l,
      ziel,
    )
      .map(alsText)
      .join(' ')

  it('die Wucht von jetzt samt Zuschlag', () => {
    const id = mit([rempeln(schaden(dazu(z(4), je('wucht', 1))))])
    const p = probe({ held: 'gaius', hand: [id], schutz: 9, relikte: ['stopperP'] })
    expect(lies(p, id)).toBe('Rempeln: 4 Schaden, dazu 1 je Wucht (jetzt 11).')
    expect(kurzzahl(p.k.hand[0]!, false, p.l)).toMatchObject({ art: 'schaden', wert: 11 })
    expect(p.spiele(id).verlust()).toEqual([11])
  })

  it('Handkarten ohne die Karte selbst', () => {
    const id = mit([schaden(je('hand', 2))])
    const p = probe({ hand: [id, 'ducken', 'ducken'] })
    expect(lies(p, id)).toBe('2 Schaden je Handkarte (jetzt 4).')
  })

  it('am Ziel: ohne Ziel keine Summe', () => {
    const id = mit([schaden(jeZ('amZiel', 'nass', 3))])
    const p = probe({ hand: [id], gegner: ['puppe', 'puppe'] })
    p.g[1]!.zustaende.nass = 4
    expect(lies(p, id)).toBe('3 Schaden je Nass am Ziel.')
    expect(lies(p, id, p.g[1]!.nr)).toBe('3 Schaden je Nass am Ziel (jetzt 12).')
    expect(lies(p, id, p.g[0]!.nr)).toBe('3 Schaden je Nass am Ziel (jetzt 0).')
  })

  it('Kurzschluss mit Zuschlag und Summe am Ziel', () => {
    const p = probe({ hand: ['funke'], gegner: ['puppe', 'puppe'], relikte: ['hochspannungP'] })
    p.g[1]!.zustaende.nass = 3
    expect(lies(p, 'funke')).toBe('Kurzschluss: 4 Schaden je Nass.')
    expect(lies(p, 'funke', p.g[1]!.nr)).toBe('Kurzschluss: 4 Schaden je Nass (jetzt 12).')
    expect(kurzzahl(p.k.hand[0]!, false, p.l, p.g[1]!.nr)).toEqual({
      art: 'schaden',
      wert: 12,
      basis: 9,
      mal: 1,
    })
    expect(p.spiele('funke', p.g[1]).verlust()).toEqual([0, 12])
  })

  it('ein Fundstück zeigt die erhöhten Zahlen, in der Sammlung die gewöhnlichen', () => {
    const id = mit([alsFundstueck([schaden(z(14))], [schaden(z(8))]), gib('biss', z(1)), heilen(z(3))])
    const p = probe({ hand: [id] })
    p.k.hand[0]!.fund = true
    expect(lies(p, id)).toBe('Als Fundstück: 21 Schaden. 2 Biss. Heile 5 Kraft.')
    // Was sonst gälte, steht nur da, solange es noch offen ist.
    delete p.k.hand[0]!.fund
    expect(lies(p, id)).toBe('Als Fundstück: 14 Schaden. Sonst: 8 Schaden. 1 Biss. Heile 3 Kraft.')
    p.k.hand[0]!.fund = true
    expect(kurzzahl(p.k.hand[0]!, false, p.l)).toEqual({ art: 'schaden', wert: 21, basis: 14, mal: 1 })
    expect(p.spiele(id).verlust()).toEqual([21])
  })

  it('was ein Echo und ein Rückweg bringen werden', () => {
    const p = probe({
      held: 'ava',
      hand: ['ruf5', 'allerlei', 'ball'],
      puste: 9,
      relikte: ['gabelP', 'wurfarmP'],
    })
    p.spiele('ruf5')
    const [echo] = p.k.echos!
    expect(echotext(echo!, p.l).map(alsText)).toEqual(['5 Schaden.'])
    p.k.zustaende.vollP = 1
    expect(echotext(echo!, p.l).map(alsText)).toEqual(['7 Schaden.'])
    delete p.k.zustaende.vollP
    p.spiele('ball')
    const [ball] = p.k.baelle!
    expect(alsText(rueckwegtext(ball!.karte, p.l, ball!.ziel))).toBe('Rückweg: 5 Schaden.')
  })
})
