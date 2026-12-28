// Gaius: Karten, Relikte, Zustände, Leckerli und Pakete (docs/spec-hunde.md §2). Texte entstehen in kartentext.ts.
import type {
  Baustein,
  HeldDef,
  KarteDef,
  LeckerliDef,
  PaketDef,
  Regeln,
  ReliktDef,
  Zahl,
  ZustandDef,
} from '../../sim/typen.ts'
import { ab, dazu, gib, je, jeStapel, jeZ, puste, rempeln, schaden, schutz, z, ziehen } from '../bausteine.ts'

type Mehr = Partial<KarteDef>
type Bild = [pose: string, symbol: string]
const mache =
  (art: KarteDef['art'], selten: KarteDef['selten']) =>
  (id: string, name: string, kosten: number, tu: Baustein[], bild: Bild, mehr: Mehr = {}): KarteDef => ({
    id,
    name,
    held: 'gaius',
    art,
    selten,
    kosten,
    tu,
    ...mehr,
    bild: { pose: bild[0], symbol: bild[1] },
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

const machtwort = (teiler: number) => [gib('matt', je('schutz', 1, 0, teiler), 'alle')]

export const KARTEN: readonly KarteDef[] = [
  start.angriff(
    'pranke',
    'Pranke',
    1,
    [schaden(dazu(z(5, 2), je('schutz', 1, 0, 5)))],
    ['wurf', 'handschuh'],
  ),
  start.trick(
    'hinsetzen',
    'Hinsetzen',
    1,
    [schutz(dazu(z(5, 2), je('schutz', 1, 0, 5)))],
    ['sitz', 'schutz'],
  ),
  start.angriff(
    'schulterstoss',
    'Schulterstoss',
    1,
    [rempeln(schaden(dazu(z(4, 3), je('wucht', 1))))],
    ['stampfen', 'wucht'],
  ),
  start.trick(
    'breitMachen',
    'Breit machen',
    1,
    [schutz(dazu(z(6, 2), je('maschinen', 2)))],
    ['wache', 'mauer'],
  ),

  klein.angriff(
    'kopfVoran',
    'Kopf voran',
    2,
    [rempeln(schaden(dazu(z(8, 3), je('wucht', 2))))],
    ['sprung', 'wucht'],
  ),
  klein.angriff(
    'durchmarsch',
    'Durchmarsch',
    1,
    [rempeln(schaden(dazu(z(2, 2), je('wucht', 1)), 'alle'))],
    ['lauf', 'stampfer'],
  ),
  klein.angriff('schubs', 'Schubs', 0, [rempeln(schaden(dazu(z(2, 3), je('wucht', 1))))], ['lauf', 'wucht']),
  klein.trick(
    'imWegStehen',
    'Im Weg stehen',
    1,
    [schutz(z(7, 2)), gib('markiert', z(1), 'eins')],
    ['wache', 'zustand_markiert'],
  ),
  klein.angriff(
    'anlehnen',
    'Anlehnen',
    1,
    [schaden(z(8, 3)), ab('schutz', 10, [gib('matt', z(1), 'eins')])],
    ['schmusen', 'zustand_matt'],
  ),
  klein.trick(
    'nachlegen',
    'Nachlegen',
    1,
    [schutz(z(7, 2)), ab('schutz', 15, [ziehen(z(1))])],
    ['sitz', 'mauer'],
  ),
  klein.trick(
    'sitzstreik',
    'Sitzstreik',
    2,
    [schutz(z(11, 4)), gib('matt', z(1), 'alle')],
    ['sitz', 'zustand_matt'],
  ),
  klein.trick(
    'winterspeck',
    'Winterspeck',
    1,
    [schutz(z(5, 2)), gib('erholung', z(3, 1))],
    ['liegen', 'zustand_erholung'],
    WEG,
  ),
  klein.trick(
    'querLiegen',
    'Quer liegen',
    1,
    [schutz(z(5, 2)), gib('struppig', z(1))],
    ['liegen', 'zustand_struppig'],
  ),
  klein.trick('grollen', 'Grollen', 0, [gib('struppig', z(2, 1))], ['bellen', 'zustand_struppig'], WEG),
  klein.angriff(
    'borstenhieb',
    'Borstenhieb',
    1,
    [schaden(dazu(z(5, 2), jeZ('beiDir', 'struppig', 2)))],
    ['schuetteln', 'zustand_struppig'],
  ),

  mittel.angriff(
    'abrissbirne',
    'Abrissbirne',
    2,
    [rempeln(schaden(je('wucht', 3, 1)))],
    ['stampfen', 'stampfer'],
  ),
  mittel.angriff(
    'tuerEindruecken',
    'Tür eindrücken',
    1,
    [rempeln(schaden(z(5, 3)), ziehen(je('wucht', 1, 0, 5)))],
    ['sprung', 'nachziehen'],
  ),
  mittel.talent(
    'uebergewicht',
    'Übergewicht',
    1,
    [gib('uebergewicht', z(3, 1))],
    ['stampfen', 'zustand_uebergewicht'],
  ),
  mittel.talent(
    'schwerpunkt',
    'Schwerpunkt',
    1,
    [gib('schwerpunkt', z(6, 3))],
    ['sitz', 'zustand_schwerpunkt'],
  ),
  mittel.trick(
    'massiv',
    'Massiv',
    1,
    [ab('schutz', 20, [puste(z(2)), ziehen(z(1, 1))], [schutz(z(8, 2))])],
    ['wache', 'puste'],
    WEG,
  ),
  mittel.trick(
    'winterschlaf',
    'Winterschlaf',
    2,
    [schutz(z(13, 4)), gib('nachschub', z(2))],
    ['liegen', 'nachziehen'],
    WEG,
  ),
  mittel.talent('igelfell', 'Igelfell', 2, [gib('igelfell', z(1))], ['schuetteln', 'zustand_igelfell'], {
    kostenPlus: 1,
  }),
  mittel.talent(
    'nachtragend',
    'Nachtragend',
    1,
    [gib('nachtragend', z(1, 1))],
    ['wache', 'zustand_nachtragend'],
  ),
  mittel.angriff(
    'stachelwalze',
    'Stachelwalze',
    2,
    [schaden(jeZ('beiDir', 'struppig', 3, 1), 'alle')],
    ['pirouette', 'zustand_struppig'],
  ),
  mittel.angriff(
    'festbeissen',
    'Festbeissen',
    2,
    [schaden(z(9, 3)), gib('struppig', z(2))],
    ['biss', 'zahn'],
  ),

  selten.angriff(
    'erdrutsch',
    'Erdrutsch',
    3,
    [rempeln(schaden(dazu(z(14, 5), je('wucht', 2)), 'alle'))],
    ['graben', 'stampfer'],
  ),
  selten.trick('unbeirrbar', 'Unbeirrbar', 0, [gib('unbeirrbar', z(1))], ['lauf', 'zustand_unbeirrbar'], {
    plus: { tu: [gib('unbeirrbar', z(1)), schutz(z(5))] },
  }),
  selten.talent('denkmal', 'Denkmal', 2, [gib('denkmal', z(1))], ['sitz', 'zustand_denkmal'], {
    plus: { tu: [gib('denkmalPlus', z(1))] },
  }),
  selten.trick('machtwort', 'Machtwort', 1, machtwort(8), ['bellen', 'schall'], {
    ...WEG,
    plus: { tu: machtwort(6) },
  }),
  selten.talent('mieseLaune', 'Miese Laune', 1, [gib('mieseLaune', z(1))], ['bellen', 'zustand_mieseLaune'], {
    kostenPlus: 0,
  }),
]

type Wirkung = Pick<ReliktDef, 'haken' | 'regeln'>
const relikt = (stufe: ReliktDef['stufe'], id: string, name: string, was: Wirkung): ReliktDef => ({
  id,
  name,
  stufe,
  held: 'gaius',
  ...was,
})

export const RELIKTE: readonly ReliktDef[] = [
  relikt('start', 'breitesHalsband', 'Breites Halsband', {
    haken: [{ wann: 'rempler', jede: 2, tu: [schutz(z(3))] }],
  }),
  relikt('klein', 'tuerstopper', 'Türstopper', { regeln: { wuchtPlus: 2 } }),
  relikt('mittel', 'sandsack', 'Sandsack', { regeln: { standfestPlus: 5 } }),
  relikt('mittel', 'igelkissen', 'Igelkissen', {
    haken: [{ wann: 'getroffen', jeZugEinmal: true, tu: [schaden(z(3), 'alle')] }],
  }),
  relikt('selten', 'grundstein', 'Grundstein', {
    haken: [{ wann: 'zugEnde', tu: [ab('schutz', 20, [gib('vorrat', z(1))])] }],
  }),
  relikt('selten', 'stossstange', 'Stossstange', {
    haken: [{ wann: 'rempler', jeZugEinmal: true, tu: [ziehen(z(2))] }],
  }),
]

const JE_STAPEL: Zahl = je('stapel', 1)
const talent = (id: string, name: string, was: Wirkung): ZustandDef => ({
  id,
  name,
  art: 'talent',
  abbau: 'nie',
  ...was,
})
const denkmal = (id: string, teiler: number): ZustandDef => ({
  ...talent(id, 'Denkmal', {
    haken: [{ wann: 'zugEnde', tu: [schaden(jeStapel(je('schutz', 1, 0, teiler)), 'alle')] }],
  }),
  bild: 'denkmal',
})
const bisZugende = (id: string, name: string, regeln: Regeln): ZustandDef => ({
  id,
  name,
  art: 'gut',
  abbau: 'ganzZugEnde',
  regeln,
})

/** Talente und Kartenfolgen. Die Höhe trägt die Zahl der Karte. */
export const ZUSTAENDE: readonly ZustandDef[] = [
  talent('uebergewicht', 'Übergewicht', { regeln: { wuchtPlus: 1 } }),
  talent('schwerpunkt', 'Schwerpunkt', { regeln: { standfestPlus: 1 } }),
  talent('igelfell', 'Igelfell', {
    haken: [{ wann: 'zugEnde', tu: [ab('schutz', 15, [gib('struppig', JE_STAPEL)])] }],
  }),
  talent('nachtragend', 'Nachtragend', { haken: [{ wann: 'getroffen', tu: [schutz(JE_STAPEL)] }] }),
  bisZugende('unbeirrbar', 'Unbeirrbar', { remplerGratis: 1 }),
  denkmal('denkmal', 4),
  denkmal('denkmalPlus', 3),
  talent('mieseLaune', 'Miese Laune', {
    haken: [{ wann: 'getroffen', jeZugEinmal: true, tu: [gib('biss', JE_STAPEL)] }],
  }),
]

export const LECKERLI: readonly LeckerliDef[] = [
  {
    id: 'kraftbruehe',
    name: 'Kraftbrühe',
    selten: 'mittel',
    held: 'gaius',
    tu: [schutz(z(8)), gib('unbeirrbar', z(1))],
  },
]

export const PAKETE: readonly PaketDef[] = [
  {
    id: 'mitAnlauf',
    name: 'Mit Anlauf',
    held: 'gaius',
    punkte: 150,
    karten: ['uebergewicht', 'unbeirrbar'],
    relikte: ['stossstange'],
  },
  {
    id: 'festgewachsen',
    name: 'Festgewachsen',
    held: 'gaius',
    punkte: 500,
    karten: ['igelfell', 'machtwort'],
    relikte: ['grundstein'],
  },
]

const mal = (n: number, id: string) => Array<string>(n).fill(id)
export const HELD: HeldDef = {
  id: 'gaius',
  name: 'Gaius',
  kraft: 84,
  deck: [...mal(4, 'pranke'), ...mal(4, 'hinsetzen'), 'schulterstoss', 'breitMachen'],
  relikt: 'breitesHalsband',
  spruch: 'Steht im Weg. Das ist kein Versehen.',
  mechanik: 'Bis zu 10 Schutz bleiben immer. Rempler machen die Hälfte davon zu Schaden.',
  regeln: { schutzBleibt: 10 },
}
