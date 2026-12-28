// Yuki: Karten, Relikte, Zustände, Leckerli und Pakete (docs/spec-hunde.md §4). Texte entstehen in kartentext.ts.
import type {
  Baustein,
  HeldDef,
  KarteDef,
  LeckerliDef,
  PaketDef,
  ReliktDef,
  Zahl,
  ZustandDef,
} from '../../sim/typen.ts'
import {
  ab,
  beginn,
  dazu,
  gib,
  jeStapel,
  jeZ,
  kurzschluss,
  puste,
  schaden,
  schutz,
  wenn,
  z,
  ziehen,
} from '../bausteine.ts'

type Mehr = Partial<KarteDef>
const mache =
  (art: KarteDef['art'], selten: KarteDef['selten']) =>
  (
    id: string,
    name: string,
    kosten: number,
    tu: Baustein[],
    [pose, symbol]: [pose: string, symbol: string],
    mehr: Mehr = {},
  ): KarteDef => ({
    ...{ id, name, held: 'yuki', art, selten, kosten, tu, bild: { pose, symbol } },
    ...mehr,
  })
const WEG: Mehr = { verbraucht: true }

const start = { angriff: mache('angriff', 'start'), trick: mache('trick', 'start') }
const klein = { angriff: mache('angriff', 'klein'), trick: mache('trick', 'klein') }
const mittel = {
  angriff: mache('angriff', 'mittel'),
  trick: mache('trick', 'mittel'),
  talent: mache('talent', 'mittel'),
}
const selten = {
  angriff: mache('angriff', 'selten'),
  trick: mache('trick', 'selten'),
  talent: mache('talent', 'selten'),
}

const nass = (wert: Zahl, ziel: 'eins' | 'alle' = 'eins') => gib('nass', wert, ziel)
const jeNasse = (mal: number, malPlus = 0) => jeZ('maschinenMit', 'nass', mal, malPlus)
const amZiel = (mal: number, teiler = 1) => jeZ('amZiel', 'nass', mal, 0, teiler)
const istNass = (...dann: Baustein[]) => wenn({ art: 'zielHat', z: 'nass' }, dann)
/** Die Höhe des Talents ist die Zahl auf der Karte. */
const HOEHE: Zahl = { n: 0, je: 'stapel', mal: 1 }

export const KARTEN: readonly KarteDef[] = [
  start.angriff('nassePfote', 'Nasse Pfote', 1, [schaden(z(4, 2)), nass(z(2))], ['stampfen', 'zustand_nass']),
  start.trick(
    'abschuetteln',
    'Abschütteln',
    1,
    [schutz(z(5, 2)), nass(z(1), 'alle')],
    ['schuetteln', 'schutz'],
  ),
  start.angriff('funkenschlag', 'Funkenschlag', 1, [kurzschluss(z(3, 1))], ['bellen', 'gewitter']),
  start.trick('pfuetze', 'Pfütze', 0, [nass(z(3, 1))], ['sitz', 'zustand_nass']),

  klein.trick('gartenschlauch', 'Gartenschlauch', 1, [nass(z(3, 1), 'alle')], ['biss', 'zustand_nass']),
  klein.angriff(
    'reinspringen',
    'Reinspringen',
    1,
    [schaden(z(5, 2), 'alle'), nass(z(1), 'alle')],
    ['sprung', 'wucht'],
  ),
  klein.trick('nasseNase', 'Nasse Nase', 1, [schutz(z(3, 3)), ziehen(jeNasse(1))], ['graben', 'nase']),
  klein.angriff('spritzer', 'Spritzer', 0, [schaden(z(3, 2)), nass(z(1))], ['lauf', 'zustand_nass']),
  klein.angriff(
    'kabelsalat',
    'Kabelsalat',
    1,
    [schaden(z(6, 1)), kurzschluss(z(1, 1))],
    ['biss', 'gewitter'],
  ),
  klein.angriff(
    'nasserLappen',
    'Nasser Lappen',
    1,
    [schaden(z(8, 2)), istNass(gib('markiert', z(1), 'eins'))],
    ['wurf', 'zustand_markiert'],
  ),
  klein.angriff('wasserfall', 'Wasserfall', 2, [schaden(z(11, 3)), nass(z(4, 1))], ['fall', 'zustand_nass']),
  klein.trick('einseifen', 'Einseifen', 1, [schutz(z(6, 3)), nass(z(2))], ['schmusen', 'seife']),
  klein.trick(
    'rutschpartie',
    'Rutschpartie',
    1,
    [schutz(z(5, 3)), istNass(gib('matt', z(1), 'eins'))],
    ['fall', 'zustand_matt'],
  ),
  klein.trick('trockenschuetteln', 'Trockenschütteln', 1, [schutz(jeNasse(4, 2))], ['schuetteln', 'mauer']),
  klein.trick(
    'vollbad',
    'Vollbad',
    2,
    [gib('erholung', z(3, 1)), nass(z(2, 1), 'alle')],
    ['liegen', 'zustand_erholung'],
    WEG,
  ),

  mittel.talent('undicht', 'Undicht', 1, [gib('undicht', z(2, 1))], ['wache', 'zustand_undicht']),
  mittel.trick(
    'ueberschwemmung',
    'Überschwemmung',
    1,
    [nass(dazu(z(1, 1), amZiel(1, 2)), 'alle')],
    ['stampfen', 'zustand_nass'],
  ),
  mittel.angriff(
    'wetterleuchten',
    'Wetterleuchten',
    1,
    [schaden(z(3, 1), 'zufall', jeNasse(2))],
    ['heulen', 'gewitter'],
  ),
  mittel.angriff('volleLadung', 'Volle Ladung', 2, [kurzschluss(z(5, 1))], ['stampfen', 'gewitter']),
  mittel.angriff(
    'ueberspannung',
    'Überspannung',
    1,
    [{ t: 'kurzschluss', wert: z(2, 1), ziel: 'eins', rest: 'haelfte' }],
    ['pirouette', 'gewitter'],
  ),
  mittel.angriff('nassforsch', 'Nassforsch', 1, [schaden(dazu(z(4, 2), amZiel(1)))], ['sprung', 'zahn']),
  mittel.talent('schaumbad', 'Schaumbad', 1, [gib('schaumbad', z(4, 2))], ['liegen', 'zustand_schaumbad']),
  mittel.trick('aufwischen', 'Aufwischen', 1, [schutz(dazu(z(3, 2), amZiel(1)))], ['graben', 'schutz']),
  mittel.trick('seifenblase', 'Seifenblase', 1, [gib('blech', z(1)), nass(z(3, 2))], ['sitz', 'seife']),
  mittel.talent('glatt', 'Glatt', 1, [gib('glatt', z(1, 1))], ['lauf', 'zustand_glatt']),

  selten.angriff('gewitterfront', 'Gewitterfront', 2, [kurzschluss(z(2), 'alle')], ['heulen', 'stern'], {
    kostenPlus: 1,
  }),
  selten.trick(
    'regentanz',
    'Regentanz',
    1,
    [nass(z(4, 1), 'alle'), ab('maschinenMit', 3, [puste(z(2))], undefined, 'nass')],
    ['pirouette', 'puste'],
    WEG,
  ),
  selten.talent(
    'hochspannung',
    'Hochspannung',
    1,
    [gib('hochspannung', z(1))],
    ['wache', 'zustand_hochspannung'],
    { kostenPlus: 0 },
  ),
  selten.angriff(
    'donnerwetter',
    'Donnerwetter',
    2,
    [ab('amZiel', 8, [schaden(z(40, 12))], [nass(z(6, 2))], 'nass')],
    ['bellen', 'schall'],
  ),
  selten.talent(
    'ueberschaeumen',
    'Überschäumen',
    2,
    [gib('ueberschaeumen', z(3, 1))],
    ['schmusen', 'zustand_ueberschaeumen'],
  ),
]

export const RELIKTE: readonly ReliktDef[] = [
  { id: 'giesskanne', name: 'Giesskanne', stufe: 'start', held: 'yuki', haken: beginn(nass(z(2), 'alle')) },
  {
    id: 'badeente',
    name: 'Badeente',
    stufe: 'klein',
    held: 'yuki',
    haken: [{ wann: 'karteGespielt', art: 'trick', jede: 5, tu: [nass(z(2), 'alle')] }],
  },
  { id: 'gummistiefel', name: 'Gummistiefel', stufe: 'mittel', held: 'yuki', regeln: { nassDaempft: 1 } },
  {
    id: 'kupferdraht',
    name: 'Kupferdraht',
    stufe: 'mittel',
    held: 'yuki',
    haken: [{ wann: 'kurzschluss', tu: [nass(z(1), 'alle')] }],
  },
  {
    id: 'blitzableiter',
    name: 'Blitzableiter',
    stufe: 'selten',
    held: 'yuki',
    haken: [{ wann: 'kurzschluss', jede: 3, tu: [puste(z(1))] }],
  },
  { id: 'regentonne', name: 'Regentonne', stufe: 'selten', held: 'yuki', regeln: { nassRest: 3 } },
]

const talent = (id: string, name: string, mehr: Pick<ZustandDef, 'haken' | 'regeln'>): ZustandDef => ({
  ...{ id, name, art: 'talent', abbau: 'nie' },
  ...mehr,
})
/** Talente und Kartenfolgen */
export const ZUSTAENDE: readonly ZustandDef[] = [
  talent('undicht', 'Undicht', {
    haken: [{ wann: 'karteGespielt', art: 'trick', jede: 3, tu: [nass(HOEHE, 'alle')] }],
  }),
  talent('schaumbad', 'Schaumbad', { haken: [{ wann: 'kurzschluss', tu: [schutz(HOEHE)] }] }),
  talent('glatt', 'Glatt', { regeln: { nassDaempft: 1 } }),
  talent('hochspannung', 'Hochspannung', { regeln: { kurzschlussPlus: 1 } }),
  talent('ueberschaeumen', 'Überschäumen', {
    haken: [{ wann: 'zugEnde', tu: [schutz(jeStapel(jeNasse(1)))] }],
  }),
]
export const LECKERLI: readonly LeckerliDef[] = [
  { id: 'badesalz', name: 'Badesalz', held: 'yuki', selten: 'mittel', tu: [gib('nass', z(4), 'alle')] },
]

export const PAKETE: readonly PaketDef[] = [
  {
    id: 'unterStrom',
    name: 'Unter Strom',
    held: 'yuki',
    punkte: 150,
    karten: ['ueberspannung', 'donnerwetter'],
    relikte: ['blitzableiter'],
  },
  {
    id: 'dauerregen',
    name: 'Dauerregen',
    held: 'yuki',
    punkte: 500,
    karten: ['undicht', 'regentanz'],
    relikte: ['regentonne'],
  },
]
const mal = (n: number, id: string) => Array<string>(n).fill(id)
/** null: noch nicht wählbar */
export const HELD: HeldDef | null = {
  id: 'yuki',
  name: 'Yuki',
  kraft: 70,
  deck: [...mal(4, 'nassePfote'), ...mal(4, 'abschuetteln'), 'funkenschlag', 'pfuetze'],
  relikt: 'giesskanne',
  spruch: 'Wartet im Bach auf Gewitter. Es kommt immer eines.',
  mechanik: 'Mach Maschinen nass. Ein Kurzschluss trifft alle, die nass sind.',
}
