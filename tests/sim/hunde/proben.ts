// Karten, Relikte, Zustände und Maschinen für die Regeltests der Hunde
import {
  ab,
  alsFundstueck,
  ausbuddeln,
  gib,
  hallen,
  heilen,
  holen,
  je,
  jeZ,
  kurzschluss,
  puste,
  rempeln,
  schaden,
  schutz,
  schwelle,
  vergraben,
  z,
  ziehen,
} from '../../../src/daten/bausteine.ts'
import { HELDEN } from '../../../src/daten/index.ts'
import { hau } from '../../../src/daten/maschinen/bau.ts'
import { karte, maschine, relikt, zustand } from './hilfe.ts'

// ---------- Rempeln ----------
karte('stoss', [rempeln(schaden(je('wucht', 1)))])
karte('stossAlle', [rempeln(schaden({ ...je('wucht', 1), n: 2 }, 'alle'), ziehen(je('wucht', 1, 0, 5)))])
karte('waehlstoss', [
  rempeln({ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'abwerfen' }, schaden(je('wucht', 1))),
])
relikt('halsbandP', [{ wann: 'rempler', jede: 2, tu: [schutz(z(4))] }])
relikt('stopperP', [], { wuchtPlus: 2 })
relikt('sandsackP', [], { standfestPlus: 5 })
relikt('stangeP', [{ wann: 'rempler', jeZugEinmal: true, tu: [ziehen(z(1))] }])
zustand('unbeirrbarP', { art: 'gut', abbau: 'ganzZugEnde', regeln: { remplerGratis: 1 } })
HELDEN.gaius = {
  id: 'gaius',
  name: 'G',
  kraft: 84,
  deck: ['ducken'],
  relikt: 'halsbandP',
  spruch: '',
  mechanik: '',
  regeln: { schutzBleibt: 10 },
}

// ---------- Bälle ----------
karte('ball', [schaden(z(5))], { rueckweg: [schaden(z(3))] })
karte('doppelball', [schaden(z(1))], { rueckweg: [schaden(z(3), 'eins', z(2))] })
karte('schutzball', [schutz(z(2))], { rueckweg: [schutz(z(4))], art: 'trick' })
karte('wahlball', [schaden(z(1))], {
  rueckweg: [{ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'abwerfen' }, schaden(z(2))],
})
karte('alleHolen', [holen()], { art: 'trick', kosten: 0 })
karte('einenHolen', [holen(z(1))], { art: 'trick', kosten: 0 })
karte('volltrefferP', [schaden(z(9)), holen()], { rueckweg: [schaden(z(50))] })
karte('kreuzfeuerP', [{ t: 'holen', bleiben: true }], { art: 'trick', kosten: 0 })
karte('jeBall', [schaden({ ...je('baelle', 2), n: 4 })])
karte('jeHandkarte', [schaden(je('hand', 2))])
relikt('netzP', [{ wann: 'rueckweg', jede: 3, tu: [schutz(z(3))] }])
relikt('flutlichtP', [{ wann: 'rueckweg', jeZugEinmal: true, tu: [ziehen(z(1))] }])
relikt('wurfarmP', [], { rueckwegPlus: 2 })
relikt('wahlrelikt', [
  { wann: 'rueckweg', tu: [{ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'abwerfen' }] },
])
zustand('rabattP', { art: 'gut', abbau: 'ganzZugEnde', regeln: { ballRabatt: 1 } })
maschine('klein6', 6, { nichts: [] })

// ---------- Nass ----------
karte('funke', [kurzschluss(z(3))])
karte('halbfunke', [{ ...kurzschluss(z(2)), rest: 'haelfte' } as ReturnType<typeof kurzschluss>])
karte('front', [kurzschluss(z(2), 'alle')])
karte('nassAlle', [gib('nass', z(2), 'alle')], { art: 'trick' })
karte('ueberschwemmungP', [gib('nass', { ...jeZ('amZiel', 'nass', 1, 0, 2), n: 1 }, 'alle')], {
  art: 'trick',
})
karte('wetterleuchtenP', [schaden(z(3), 'zufall', jeZ('maschinenMit', 'nass', 2))])
karte('naseP', [schutz(z(3)), ziehen(jeZ('maschinenMit', 'nass', 1))], { art: 'trick' })
relikt('schaumP', [{ wann: 'kurzschluss', tu: [schutz(z(4))] }])
relikt('hochspannungP', [], { kurzschlussPlus: 1 })
relikt('regentonneP', [], { nassRest: 2 })
relikt('stiefelP', [], { nassDaempft: 1 })
relikt('hakenfunke', [{ wann: 'zugEnde', tu: [kurzschluss(z(1), 'alle')] }])
relikt('verschlusswahl', [
  { wann: 'kurzschluss', tu: [{ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'abwerfen' }] },
])

// ---------- Frost ----------
karte('frost6', [gib('frost', z(6), 'eins')], { kosten: 0 })
karte('frost2', [gib('frost', z(2), 'eins')], { kosten: 0 })
karte('frostAlle', [gib('frost', z(6), 'alle')], { kosten: 0 })
karte('tiefer', [schwelle(z(-2))], { kosten: 0 })
karte('tieferAlle', [schwelle(z(-9), 'alle')], { kosten: 0 })
karte('hoeher', [schwelle(z(3))], { kosten: 0 })
karte('jeFrost', [schaden(jeZ('amZiel', 'frost', 3))])
karte('jeEingefrorene', [schaden(jeZ('maschinenMit', 'eingefroren', 7), 'alle')])
karte('istEine', [ab('maschinenMit', 1, [heilen(z(5))], undefined, 'eingefroren')], { art: 'trick' })
relikt('akkuP', [{ wann: 'eingefroren', tu: [schutz(z(3))] }])
relikt('opferP', [{ wann: 'eingefroren', tu: [schaden(z(2), 'eins')] }])
relikt('frostwahl', [
  { wann: 'eingefroren', tu: [{ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'abwerfen' }] },
])
relikt('thermometerP', [], { schwellePlus: -1 })
relikt('beutelP', [], { frostRest: 2 })
relikt('salzP', [], { eisbruch: 2 })
relikt('raureifP', [{ wann: 'getroffen', tu: [gib('frost', z(1), 'eins')] }])
zustand('kalteNacht', { regeln: { schwellePlus: -2 } })
maschine(
  'phasig',
  100,
  { a: [hau(1)], b: [hau(2)], c: [hau(3)], d: [hau(4)] },
  {
    muster: { art: 'folge', zuege: ['a', 'b'] },
    phasen: [{ bis: 0.5, muster: { art: 'folge', zuege: ['c', 'd'] } }],
  },
)
maschine('mikro', 100, { a: [hau(1)], b: [hau(2)], knall: [hau(30)] }, { abbruchAb: 10 })

// ---------- Echo ----------
const ECHO = { echo: true, kosten: 0 }
karte('ruf5', [schaden(z(5))], ECHO)
karte('schutz5', [schutz(z(5))], { ...ECHO, art: 'trick' })
karte('dreimal', [schaden(z(3), 'eins', z(3))], ECHO)
karte(
  'allerlei',
  [heilen(z(3)), gib('matt', z(2), 'alle'), gib('vorrat', z(1)), puste(z(1)), ziehen(z(2)), hallen()],
  ECHO,
)
karte('reissen', [{ t: 'schutzWeg', ziel: 'eins' }, schaden(z(2))], ECHO)
karte(
  'bedingt',
  [
    {
      t: 'wenn',
      bed: { art: 'zielHat', z: 'markiert' },
      dann: [schaden(z(10)), ziehen(z(1))],
      sonst: [puste(z(1))],
    },
  ],
  ECHO,
)
karte('alleRufen', [schaden(z(4), 'alle')], ECHO)
karte('wegEcho', [schaden(z(5))], { ...ECHO, verbraucht: true })
karte('jetztAlle', [hallen()], { art: 'trick', kosten: 0 })
karte('jetztEins', [schutz(z(1)), hallen(z(1))], { art: 'trick', kosten: 0 })
karte('jetztZweimal', [{ t: 'hallen', mal: 2 }], { art: 'trick', kosten: 0 })
karte('jeEcho', [schaden({ ...je('echos', 2), n: 6 })], { kosten: 0 })
karte('abZwei', [ab('echos', 2, [heilen(z(1))])], { art: 'trick', kosten: 0 })
karte('talentP', [gib('buehneP', z(1))], { art: 'talent', kosten: 0 })
zustand('naechstesP', { art: 'gut', regeln: { naechsteEcho: 1 } })
zustand('vollP', { art: 'gut', regeln: { echoVoll: 1 } })
zustand('dauerP', { regeln: { echoDauer: 1 } })
zustand('buehneP', { haken: [{ wann: 'zugBeginn', tu: [ab('echos', 2, [heilen(z(1))])] }] })
relikt('muschelP', [{ wann: 'echo', jeZugEinmal: true, tu: [schutz(z(3))] }])
relikt('zaehlerP', [{ wann: 'echo', jede: 2, tu: [heilen(z(1))] }])
relikt('gabelP', [], { echoPlus: 2 })
relikt('zugwahl', [{ wann: 'zugBeginn', tu: [{ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'abwerfen' }] }])

// ---------- Vergraben ----------
karte('einbuddelnP', [vergraben(z(1))], { art: 'trick', kosten: 0 })
karte('zweiBuddeln', [vergraben(z(2)), schutz(z(1))], { art: 'trick', kosten: 0 })
karte('alleVerstecken', [vergraben(z(10))], { art: 'trick', kosten: 0 })
karte('ausAblage', [vergraben(z(1), 'ablage')], { art: 'trick', kosten: 0 })
karte('ausbuddelnP', [ausbuddeln()], { art: 'trick', kosten: 0 })
karte('einsAus', [ausbuddeln(z(1))], { art: 'trick', kosten: 0 })
karte('hieb', [schaden(z(5)), alsFundstueck([schutz(z(3))])])
karte('selbstP', [schaden(z(3), 'eins', z(3))], { vergraebtSich: true, kosten: 2 })
karte('bunt', [
  gib('markiert', z(1), 'eins'),
  gib('biss', z(1)),
  gib('vorrat', z(1)),
  ziehen(z(1)),
  puste(z(1)),
])
karte('jeGrube', [schaden({ ...je('gruben', 2), n: 5 })])
relikt('schaufelP', [{ wann: 'aufgetaucht', jede: 2, tu: [schutz(z(3))] }])
relikt('lampeP', [{ wann: 'aufgetaucht', tu: [ziehen(z(1))] }])
relikt('auftauchwahl', [
  { wann: 'aufgetaucht', tu: [{ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'abwerfen' }] },
])
relikt('kralleP', [], { fundPlus: 15 })
relikt('kapselP', [], { grabZeit: 1 })
