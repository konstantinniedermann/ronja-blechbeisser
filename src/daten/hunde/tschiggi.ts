// Tschiggi: Karten, Relikte, Zustände, Leckerli und Pakete (docs/spec-hunde.md §7). Texte entstehen in kartentext.ts.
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
import {
  ab,
  alsFundstueck,
  ausbuddeln,
  dazu,
  gib,
  je,
  puste,
  schaden,
  schutz,
  vergraben,
  z,
  ziehen,
} from '../bausteine.ts'

const mache =
  (art: KarteDef['art'], selten: KarteDef['selten']) =>
  (
    id: string,
    name: string,
    kosten: number,
    tu: Baustein[],
    [pose, symbol]: [pose: string, symbol: string],
    mehr: Partial<KarteDef> = {},
  ): KarteDef => ({
    id,
    name,
    held: 'tschiggi',
    art,
    selten,
    kosten,
    tu,
    ...mehr,
    bild: { pose, symbol },
  })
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

const TIEF: Partial<KarteDef> = { vergraebtSich: true }
const WEG: Partial<KarteDef> = { verbraucht: true }
const EINE = vergraben(z(1))

export const KARTEN: readonly KarteDef[] = [
  start.angriff(
    'schaufelhieb',
    'Schaufelhieb',
    1,
    [schaden(z(6, 2)), alsFundstueck([gib('markiert', z(1), 'eins')])],
    ['graben', 'schaufel'],
  ),
  start.trick(
    'erdwall',
    'Erdwall',
    1,
    [schutz(z(6, 3)), alsFundstueck([ziehen(z(1))])],
    ['liegen', 'schutz'],
  ),
  start.trick('einbuddeln', 'Einbuddeln', 0, [EINE], ['graben', 'huegel'], {
    plus: { tu: [EINE, schutz(z(3))] },
  }),
  start.trick('ausbuddeln', 'Ausbuddeln', 1, [ausbuddeln()], ['wurf', 'schaufel'], { kostenPlus: 0 }),

  klein.trick('erdhaufen', 'Erdhaufen', 1, [schutz(z(6, 3)), EINE], ['sitz', 'huegel']),
  klein.angriff(
    'morscherAst',
    'Morscher Ast',
    2,
    [schaden(z(13, 4)), alsFundstueck([schutz(z(6))])],
    ['biss', 'wucht'],
  ),
  klein.trick(
    'maulwurfshuegel',
    'Maulwurfshügel',
    1,
    [schutz(z(7, 3)), ab('gruben', 2, [gib('struppig', z(1))])],
    ['wache', 'huegel'],
  ),
  klein.angriff(
    'knochenhieb',
    'Knochenhieb',
    1,
    [schaden(dazu(z(5, 2), je('gruben', 2)))],
    ['stampfen', 'knochen'],
  ),
  klein.trick('lochBuddeln', 'Loch buddeln', 1, [ziehen(z(2, 1)), EINE], ['graben', 'nachziehen']),
  klein.angriff('nachgraben', 'Nachgraben', 1, [schaden(z(6, 3)), ausbuddeln(z(1))], ['graben', 'wucht']),
  klein.angriff(
    'dreckspritzer',
    'Dreckspritzer',
    0,
    [schaden(z(3, 1), 'alle'), alsFundstueck([schutz(z(3))])],
    ['schuetteln', 'huegel'],
  ),
  klein.trick('spuernase', 'Spürnase', 0, [vergraben(z(1), 'ablage')], ['lauf', 'nase'], {
    plus: { tu: [vergraben(z(1), 'ablage'), schutz(z(3))] },
  }),
  klein.angriff(
    'dreckWerfen',
    'Dreck werfen',
    1,
    [schaden(z(5, 2)), gib('matt', z(1), 'eins')],
    ['wurf', 'zustand_matt'],
    TIEF,
  ),
  klein.angriff('alterStiefel', 'Alter Stiefel', 1, [schaden(z(5, 2), 'alle')], ['wurf', 'wucht'], TIEF),
  klein.trick('blechnapf', 'Blechnapf', 1, [schutz(z(6, 2))], ['sitz', 'schutz'], TIEF),

  mittel.trick(
    'aufVorrat',
    'Auf Vorrat',
    1,
    [vergraben(z(2)), gib('nachschub', z(2))],
    ['schmusen', 'zustand_vorrat'],
    { ...WEG, kostenPlus: 0 },
  ),
  mittel.angriff(
    'erdbeben',
    'Erdbeben',
    2,
    [schaden(dazu(z(6, 2), je('gruben', 2)), 'alle')],
    ['stampfen', 'stampfer'],
  ),
  mittel.trick(
    'eiserneReserve',
    'Eiserne Reserve',
    2,
    [schutz(z(14, 4)), alsFundstueck([gib('blech', z(1))])],
    ['wache', 'zustand_blech'],
  ),
  mittel.talent(
    'tieferGraben',
    'Tiefer graben',
    1,
    [gib('tieferGraben', z(25, 25))],
    ['graben', 'zustand_tieferGraben'],
  ),
  mittel.talent('stollen', 'Stollen', 1, [gib('stollen', z(2, 1))], ['lauf', 'zustand_stollen']),
  mittel.trick(
    'schatzkarte',
    'Schatzkarte',
    0,
    [ziehen(z(1, 1)), ausbuddeln(z(1))],
    ['sitz', 'kiste_offen'],
    WEG,
  ),
  mittel.trick('umgraben', 'Umgraben', 1, [ausbuddeln(), EINE], ['pirouette', 'schaufel'], {
    kostenPlus: 0,
  }),
  mittel.angriff(
    'treuerStock',
    'Treuer Stock',
    1,
    [schaden(z(3, 1), 'eins', z(3))],
    ['sprung', 'wucht'],
    TIEF,
  ),
  mittel.trick(
    'rostigeFalle',
    'Rostige Falle',
    1,
    [gib('markiert', z(1, 1), 'alle')],
    ['liegen', 'zustand_markiert'],
    TIEF,
  ),
  mittel.angriff(
    'rohdiamant',
    'Rohdiamant',
    2,
    [schaden(z(7, 3)), alsFundstueck([gib('biss', z(1))])],
    ['biss', 'stern'],
    TIEF,
  ),

  selten.angriff('dinoknochen', 'Dinoknochen', 4, [schaden(z(36, 10))], ['fall', 'knochen']),
  selten.trick(
    'allesVerstecken',
    'Alles verstecken',
    2,
    [schutz(z(12, 4)), vergraben(z(10))],
    ['liegen', 'huegel'],
    WEG,
  ),
  selten.talent(
    'erdarbeiten',
    'Erdarbeiten',
    2,
    [gib('erdarbeiten', z(1))],
    ['stampfen', 'zustand_erdarbeiten'],
    { kostenPlus: 1 },
  ),
  selten.talent(
    'zeitkapsel',
    'Zeitkapsel',
    2,
    [gib('zeitkapsel', z(1))],
    ['schmusen', 'zustand_zeitkapsel'],
    { kostenPlus: 1 },
  ),
  selten.angriff(
    'familienerbstueck',
    'Familienerbstück',
    1,
    [alsFundstueck([schaden(z(15, 5))], [schaden(z(10, 3))])],
    ['heulen', 'krone'],
    TIEF,
  ),
]

const relikt = (
  stufe: ReliktDef['stufe'],
  id: string,
  name: string,
  was: Haken | { regeln: Regeln },
): ReliktDef => ({ id, name, stufe, held: 'tschiggi', ...('regeln' in was ? was : { haken: [was] }) })

export const RELIKTE: readonly ReliktDef[] = [
  relikt('start', 'alteSchaufel', 'Alte Schaufel', { wann: 'aufgetaucht', jede: 2, tu: [schutz(z(3))] }),
  relikt('klein', 'grabkralle', 'Grabkralle', { regeln: { fundPlus: 15 } }),
  relikt('mittel', 'wuehlkiste', 'Wühlkiste', {
    wann: 'zugEnde',
    tu: [ab('gruben', 2, [schutz(z(5))])],
  }),
  // Nur einmal je Zug: Sonst laufen Spürnasen und Ausbuddeln+ ohne Puste im Kreis.
  relikt('mittel', 'stirnlampe', 'Stirnlampe', {
    wann: 'aufgetaucht',
    jeZugEinmal: true,
    tu: [ziehen(z(1))],
  }),
  relikt('selten', 'spitzhacke', 'Spitzhacke', { wann: 'aufgetaucht', tu: [schaden(z(2), 'alle')] }),
  relikt('selten', 'schatztruhe', 'Schatztruhe', { wann: 'aufgetaucht', jede: 5, tu: [gib('biss', z(1))] }),
]

/** Talente. Die Höhe trägt die Zahl der Karte: Prozent bei Tiefer graben, Schutz bei Stollen. */
export const ZUSTAENDE: readonly ZustandDef[] = [
  { id: 'tieferGraben', name: 'Tiefer graben', art: 'talent', abbau: 'nie', regeln: { fundPlus: 1 } },
  {
    id: 'stollen',
    name: 'Stollen',
    art: 'talent',
    abbau: 'nie',
    haken: [{ wann: 'aufgetaucht', tu: [schutz(je('stapel', 1))] }],
  },
  {
    id: 'erdarbeiten',
    name: 'Erdarbeiten',
    art: 'talent',
    abbau: 'nie',
    haken: [{ wann: 'aufgetaucht', jeZugEinmal: true, tu: [puste(je('stapel', 1))] }],
  },
  // Zwei davon wirken wie eine: Früher als nach einem Zug taucht nichts auf.
  { id: 'zeitkapsel', name: 'Zeitkapsel', art: 'talent', abbau: 'nie', regeln: { grabZeit: 1 }, fest: true },
]

export const LECKERLI: readonly LeckerliDef[] = [
  { id: 'trueffel', name: 'Trüffel', selten: 'mittel', held: 'tschiggi', tu: [ausbuddeln(), puste(z(1))] },
]

export const PAKETE: readonly PaketDef[] = [
  {
    id: 'tiefUnten',
    name: 'Tief unten',
    punkte: 150,
    held: 'tschiggi',
    karten: ['tieferGraben', 'zeitkapsel'],
    relikte: ['schatztruhe'],
  },
  {
    id: 'gutVersteckt',
    name: 'Gut versteckt',
    punkte: 500,
    held: 'tschiggi',
    karten: ['rohdiamant', 'allesVerstecken'],
    relikte: ['spitzhacke'],
  },
]

const mal = (n: number, id: string) => Array<string>(n).fill(id)
/** null: noch nicht wählbar */
export const HELD: HeldDef | null = {
  id: 'tschiggi',
  name: 'Tschiggi',
  kraft: 74,
  deck: [...mal(4, 'schaufelhieb'), ...mal(4, 'erdwall'), 'einbuddeln', 'ausbuddeln'],
  relikt: 'alteSchaufel',
  spruch: 'Weiss genau, wo alles liegt. Ungefähr.',
  mechanik: 'Vergrabene Karten tauchen nach 2 Zügen auf, gratis und um die Hälfte stärker.',
}
