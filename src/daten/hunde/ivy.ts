// Ivy: Karten, Relikte, Zustände, Leckerli und Pakete (docs/spec-hunde.md §5). Texte entstehen in kartentext.ts.
import type {
  Baustein,
  Haken,
  HeldDef,
  KarteDef,
  LeckerliDef,
  PaketDef,
  Regeln,
  ReliktDef,
  ZustandDef,
} from '../../sim/typen.ts'
import { ab, gib, jeZ, puste, schaden, schutz, schwelle, wenn, z, ziehen } from '../bausteine.ts'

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
  ): KarteDef => ({ id, name, held: 'ivy', art, selten, kosten, tu, ...mehr, bild: { pose, symbol } })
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

const zielGefroren = (dann: Baustein[], sonst?: Baustein[]) =>
  wenn({ art: 'zielHat', z: 'eingefroren' }, dann, sonst)
const jeFrost = (mal: number, plus: number) => jeZ('amZiel', 'frost', mal, plus)
const jeGefrorene = (mal: number, plus = 0) => jeZ('maschinenMit', 'eingefroren', mal, plus)

/** Ob ein Ziel eingefroren ist, entscheidet sich vor dem Schaden: So zählt der Lohn auch, wenn der Treffer es erledigt. */
export const KARTEN: readonly KarteDef[] = [
  start.angriff(
    'kalteSchnauze',
    'Kalte Schnauze',
    1,
    [schaden(z(5, 2)), gib('frost', z(1), 'eins')],
    ['biss', 'nase'],
  ),
  start.trick(
    'kuehlBleiben',
    'Kühl bleiben',
    1,
    [schutz(z(5, 2)), gib('frost', z(1), 'zufall')],
    ['liegen', 'schutz'],
  ),
  start.trick('eishauch', 'Eishauch', 1, [gib('frost', z(3, 1), 'eins')], ['bellen', 'zustand_frost']),
  start.angriff(
    'eispickel',
    'Eispickel',
    1,
    [zielGefroren([schaden(z(16, 5))], [schaden(z(7, 2))])],
    ['graben', 'zustand_eingefroren'],
  ),

  klein.angriff(
    'schneeball',
    'Schneeball',
    0,
    [schaden(z(2, 1), 'eins', z(2)), gib('frost', z(1), 'eins')],
    ['wurf', 'flocke'],
  ),
  klein.trick(
    'anhauchen',
    'Anhauchen',
    0,
    [gib('frost', z(2, 1), 'eins')],
    ['schmusen', 'zustand_frost'],
    WEG,
  ),
  klein.trick(
    'eisblock',
    'Eisblock',
    2,
    [schutz(z(10, 5)), gib('frost', z(2), 'eins')],
    ['wache', 'zustand_eingefroren'],
  ),
  klein.trick(
    'kaltstellen',
    'Kaltstellen',
    1,
    [schutz(z(6, 3)), schwelle(z(-1))],
    ['sitz', 'relikt_thermometer'],
  ),
  klein.angriff(
    'kaelteschock',
    'Kälteschock',
    2,
    [schaden(z(12, 4)), wenn({ art: 'zielHat', z: 'frost' }, [gib('frost', z(2), 'eins')])],
    ['stampfen', 'zustand_frost'],
  ),
  klein.angriff(
    'schneegestoeber',
    'Schneegestöber',
    2,
    [schaden(z(4, 1), 'zufall', z(3)), gib('frost', z(1), 'alle')],
    ['schuetteln', 'flocke'],
  ),
  klein.trick(
    'glatteis',
    'Glatteis',
    1,
    [gib('frost', z(2), 'eins'), gib('matt', z(1, 1), 'eins')],
    ['fall', 'zustand_matt'],
  ),
  klein.angriff('eiszapfen', 'Eiszapfen', 1, [schaden(jeFrost(3, 1))], ['biss', 'zahn']),
  klein.angriff(
    'abklopfen',
    'Abklopfen',
    1,
    [zielGefroren([schaden(z(9, 3)), schutz(z(5, 2))], [schaden(z(9, 3))])],
    ['stampfen', 'handschuh'],
  ),
  klein.angriff(
    'schlittern',
    'Schlittern',
    1,
    [zielGefroren([schaden(z(7, 2)), ziehen(z(2))], [schaden(z(7, 2))])],
    ['lauf', 'relikt_schlittschuhe'],
  ),
  klein.trick(
    'unterwolle',
    'Unterwolle',
    1,
    [schutz(z(7, 3)), ab('maschinenMit', 1, [ziehen(z(1))], undefined, 'eingefroren')],
    ['schuetteln', 'schutz'],
  ),

  mittel.angriff(
    'blitzeis',
    'Blitzeis',
    1,
    [schaden(z(5, 2)), gib('frost', z(3, 1), 'eins')],
    ['sprung', 'zustand_eingefroren'],
    WEG,
  ),
  mittel.trick(
    'frostluft',
    'Frostluft',
    1,
    [gib('frost', z(2, 1), 'alle'), schwelle(z(-1), 'alle')],
    ['heulen', 'relikt_thermometer'],
  ),
  mittel.talent(
    'frostschutz',
    'Frostschutz',
    1,
    [gib('frostschutz', z(6, 3))],
    ['sitz', 'zustand_frostschutz'],
  ),
  mittel.talent('raureif', 'Raureif', 2, [gib('raureif', z(1))], ['wache', 'zustand_raureif'], {
    kostenPlus: 1,
  }),
  mittel.trick(
    'frostbeule',
    'Frostbeule',
    1,
    [schwelle(z(3)), gib('frost', z(3, 2), 'eins')],
    ['bellen', 'zustand_frost'],
  ),
  mittel.angriff('frostbrand', 'Frostbrand', 2, [schaden(jeFrost(3, 1), 'alle')], ['heulen', 'flocke']),
  mittel.trick(
    'winterruhe',
    'Winterruhe',
    2,
    [gib('erholung', z(4, 2)), gib('frost', z(2), 'alle')],
    ['schmusen', 'zustand_erholung'],
    WEG,
  ),
  mittel.angriff('splittern', 'Splittern', 1, [schaden(jeGefrorene(7, 3), 'alle')], ['fall', 'wucht']),
  mittel.trick(
    'eisbahn',
    'Eisbahn',
    1,
    [zielGefroren([ziehen(z(3, 1))], [ziehen(z(2))])],
    ['pirouette', 'nachziehen'],
  ),
  mittel.trick('tauwetter', 'Tauwetter', 1, [puste(jeGefrorene(2))], ['liegen', 'puste'], {
    ...WEG,
    kostenPlus: 0,
  }),

  selten.trick('eiszeit', 'Eiszeit', 3, [gib('frost', z(6), 'alle')], ['heulen', 'zustand_eingefroren'], {
    ...WEG,
    kostenPlus: 2,
  }),
  selten.talent('ewigesEis', 'Ewiges Eis', 2, [gib('ewigesEis', z(3, 1))], ['liegen', 'zustand_ewigesEis']),
  selten.angriff(
    'nordwind',
    'Nordwind',
    2,
    [schaden(z(8, 3), 'alle'), gib('frost', z(2), 'alle'), schwelle(z(2), 'alle')],
    ['bellen', 'flocke'],
  ),
  selten.talent('bruchkante', 'Bruchkante', 1, [gib('bruchkante', z(5, 2))], ['biss', 'zustand_bruchkante']),
  selten.angriff(
    'schneepflug',
    'Schneepflug',
    2,
    [puste(jeGefrorene(1)), schaden(z(13, 5), 'alle')],
    ['lauf', 'schaufel'],
    WEG,
  ),
]

const von =
  (stufe: ReliktDef['stufe']) =>
  (id: string, name: string, was: Haken[] | Regeln): ReliktDef => ({
    id,
    name,
    stufe,
    held: 'ivy',
    ...(Array.isArray(was) ? { haken: was } : { regeln: was }),
  })

export const RELIKTE: readonly ReliktDef[] = [
  von('start')('kuehlakku', 'Kühlakku', [{ wann: 'eingefroren', tu: [ziehen(z(1)), schutz(z(2))] }]),
  von('klein')('schneekugel', 'Schneekugel', [
    { wann: 'karteGespielt', art: 'angriff', jede: 4, tu: [gib('frost', z(1), 'alle')] },
  ]),
  von('mittel')('thermometer', 'Thermometer', { schwellePlus: -1 }),
  von('mittel')('streusalz', 'Streusalz', { eisbruch: 2 }),
  von('selten')('gefrierbeutel', 'Gefrierbeutel', { frostRest: 2 }),
  von('selten')('schlittschuhe', 'Schlittschuhe', [{ wann: 'eingefroren', tu: [puste(z(1))] }]),
]

/** Die Höhe trägt die Zahl der Karte: so viel Schutz, Frost oder Schaden. */
const talent = (id: string, name: string, was: Haken[] | Regeln): ZustandDef => ({
  id,
  name,
  art: 'talent',
  abbau: 'nie',
  ...(Array.isArray(was) ? { haken: was } : { regeln: was }),
})
const JE_STAPEL = { n: 0, je: 'stapel', mal: 1 } as const

/** Talente und Kartenfolgen */
export const ZUSTAENDE: readonly ZustandDef[] = [
  talent('frostschutz', 'Frostschutz', [{ wann: 'eingefroren', tu: [schutz(JE_STAPEL)] }]),
  talent('raureif', 'Raureif', [{ wann: 'getroffen', tu: [gib('frost', JE_STAPEL, 'eins')] }]),
  talent('ewigesEis', 'Ewiges Eis', { frostRest: 1 }),
  talent('bruchkante', 'Bruchkante', { eisbruch: 1 }),
]

export const LECKERLI: readonly LeckerliDef[] = [
  { id: 'wassereis', name: 'Wassereis', held: 'ivy', selten: 'mittel', tu: [gib('frost', z(3), 'alle')] },
]

export const PAKETE: readonly PaketDef[] = [
  {
    id: 'kalteFuesse',
    name: 'Kalte Füsse',
    punkte: 150,
    held: 'ivy',
    karten: ['frostschutz', 'nordwind'],
    relikte: ['gefrierbeutel'],
  },
  {
    id: 'glatteSache',
    name: 'Glatte Sache',
    punkte: 500,
    held: 'ivy',
    karten: ['tauwetter', 'schneepflug'],
    relikte: ['schlittschuhe'],
  },
]

const mal = (n: number, id: string) => Array<string>(n).fill(id)
/** null: noch nicht wählbar */
export const HELD: HeldDef | null = {
  id: 'ivy',
  name: 'Ivy',
  kraft: 64,
  deck: [...mal(4, 'kalteSchnauze'), ...mal(4, 'kuehlBleiben'), 'eishauch', 'eispickel'],
  relikt: 'kuehlakku',
  spruch: 'Findet den Kühlschrank zu warm.',
  mechanik: 'Frost macht Maschinen schwächer. Bei 6 frieren sie ein und setzen aus.',
}
