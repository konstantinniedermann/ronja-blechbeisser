// Hera: Karten, Relikte, Zustände, Leckerli und Pakete (docs/spec-hunde.md §3). Texte entstehen in kartentext.ts.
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
import { ab, dazu, gib, holen, je, jeStapel, puste, schaden, schutz, z, ziehen } from '../bausteine.ts'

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
  ): KarteDef => ({ id, name, held: 'hera', art, selten, kosten, tu, ...mehr, bild: { pose, symbol } })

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
/** Macht die Karte zum Ball */
const zurueck = (...rueckweg: Baustein[]): Mehr => ({ rueckweg })

export const KARTEN: readonly KarteDef[] = [
  start.angriff(
    'gelberBall',
    'Gelber Ball',
    1,
    [schaden(z(6, 2))],
    ['wurf', 'ball'],
    zurueck(schaden(z(4, 1))),
  ),
  start.trick(
    'wegducken',
    'Wegducken',
    1,
    [ab('hand', 4, [schutz(z(8, 3))], [schutz(z(6, 2))])],
    ['liegen', 'schutz'],
  ),
  start.angriff(
    'hinterherhechten',
    'Hinterherhechten',
    1,
    [schaden(dazu(z(6, 2), je('baelle', 2)))],
    ['sprung', 'baelle'],
  ),
  start.trick('bring', 'Bring!', 1, [holen()], ['bellen', 'schall'], { kostenPlus: 0 }),

  klein.angriff('flummi', 'Flummi', 0, [schaden(z(2, 2))], ['sprung', 'ball'], zurueck(schaden(z(2, 1)))),
  klein.angriff(
    'medizinball',
    'Medizinball',
    2,
    [schaden(z(12, 3))],
    ['stampfen', 'wucht'],
    zurueck(schaden(z(8, 2))),
  ),
  klein.angriff(
    'igelball',
    'Igelball',
    1,
    [schaden(z(5, 2))],
    ['wurf', 'zustand_struppig'],
    zurueck(schutz(z(4, 2))),
  ),
  klein.trick('dribbeln', 'Dribbeln', 1, [schutz(z(6, 2)), holen(z(1))], ['lauf', 'ball']),
  klein.angriff(
    'klettball',
    'Klettball',
    1,
    [schaden(z(4, 2)), gib('matt', z(1), 'eins')],
    ['wurf', 'zustand_matt'],
    zurueck(gib('matt', z(1), 'eins')),
  ),
  klein.trick(
    'slalom',
    'Slalom',
    1,
    [schutz(z(6, 3)), ab('baelle', 2, [ziehen(z(1))])],
    ['lauf', 'zustand_flink'],
  ),
  klein.angriff(
    'stolperfalle',
    'Stolperfalle',
    1,
    [schaden(dazu(z(4, 2), je('baelle', 1)), 'alle')],
    ['fall', 'baelle'],
  ),
  klein.trick('einsammeln', 'Einsammeln', 1, [ziehen(z(1, 1)), holen(z(1))], ['graben', 'nachziehen']),
  klein.angriff('maulVoll', 'Maul voll', 1, [schaden(je('hand', 2, 1))], ['biss', 'zahn']),
  klein.angriff('spurt', 'Spurt', 1, [schaden(z(7, 3)), ab('hand', 6, [schutz(z(5))])], ['lauf', 'wucht']),
  klein.trick(
    'hopser',
    'Hopser',
    0,
    [schutz(z(2, 2)), ab('hand', 6, [gib('matt', z(1), 'alle')])],
    ['sprung', 'schutz'],
  ),

  mittel.angriff(
    'leuchtball',
    'Leuchtball',
    1,
    [schaden(z(3, 2)), gib('markiert', z(1), 'eins')],
    ['wurf', 'zustand_markiert'],
    zurueck(schaden(z(6, 2))),
  ),
  mittel.angriff(
    'gummiball',
    'Gummiball',
    1,
    [schaden(z(3, 1), 'eins', z(2))],
    ['pirouette', 'ball'],
    zurueck(schaden(z(3, 1), 'eins', z(2))),
  ),
  mittel.angriff(
    'strandball',
    'Strandball',
    2,
    [schaden(z(9, 3))],
    ['stampfen', 'ball'],
    zurueck(schaden(z(6, 2), 'alle')),
  ),
  mittel.angriff('volltreffer', 'Volltreffer', 2, [schaden(z(9, 4)), holen()], ['biss', 'stern']),
  mittel.talent(
    'warmgespielt',
    'Warmgespielt',
    1,
    [gib('warmgespielt', z(2, 1))],
    ['schuetteln', 'zustand_warmgespielt'],
  ),
  mittel.talent('ballbesitz', 'Ballbesitz', 1, [gib('ballbesitz', z(1))], ['wache', 'zustand_ballbesitz'], {
    plus: { tu: [gib('ballbesitzPlus', z(1))] },
  }),
  mittel.trick(
    'baellebad',
    'Bällebad',
    1,
    [gib('matt', z(1), 'alle'), ab('baelle', 3, [gib('markiert', z(1, 1), 'alle')])],
    ['schmusen', 'baelle'],
  ),
  mittel.trick('kreuzfeuer', 'Kreuzfeuer', 2, [{ t: 'holen', bleiben: true }], ['wurf', 'baelle'], {
    kostenPlus: 1,
  }),
  mittel.trick(
    'frechdachs',
    'Frechdachs',
    0,
    [{ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'abwerfen' }, holen(z(1, 1))],
    ['sitz', 'ablage'],
  ),
  mittel.talent(
    'hamsterbacken',
    'Hamsterbacken',
    1,
    [gib('hamsterbacken', z(1))],
    ['sitz', 'zustand_hamsterbacken'],
    { plus: { tu: [gib('hamsterbackenPlus', z(1))] } },
  ),

  selten.angriff(
    'goldenerBall',
    'Goldener Ball',
    1,
    [schaden(z(5, 3))],
    ['wurf', 'krone'],
    zurueck(schaden(z(5, 3)), gib('biss', z(1))),
  ),
  selten.trick(
    'spielstunde',
    'Spielstunde',
    1,
    [holen(), gib('spielstunde', z(1))],
    ['bellen', 'zustand_spielstunde'],
    {
      kostenPlus: 0,
      verbraucht: true,
    },
  ),
  selten.talent(
    'siebzehnBaelle',
    'Siebzehn Bälle',
    2,
    [gib('siebzehnBaelle', z(1))],
    ['heulen', 'zustand_siebzehnBaelle'],
    { plus: { tu: [gib('siebzehnBaellePlus', z(1))] } },
  ),
  selten.trick(
    'ueberallBaelle',
    'Überall Bälle',
    1,
    [puste(je('baelle', 1, 1, 2))],
    ['schuetteln', 'puste'],
    {
      verbraucht: true,
    },
  ),
  selten.angriff('grosseKlappe', 'Grosse Klappe', 3, [schaden(je('hand', 4, 1), 'alle')], ['heulen', 'zahn']),
]

const relikt = (
  stufe: ReliktDef['stufe'],
  id: string,
  name: string,
  was: { haken?: Haken[]; regeln?: Regeln },
): ReliktDef => ({ id, name, stufe, held: 'hera', ...was })

export const RELIKTE: readonly ReliktDef[] = [
  relikt('start', 'ballnetz', 'Ballnetz', { haken: [{ wann: 'rueckweg', jede: 3, tu: [schutz(z(3))] }] }),
  relikt('klein', 'wurfarm', 'Wurfarm', { regeln: { rueckwegPlus: 2 } }),
  relikt('mittel', 'ballkiste', 'Ballkiste', {
    haken: [{ wann: 'zugEnde', tu: [ab('baelle', 3, [schutz(z(6))])] }],
  }),
  relikt('mittel', 'backentasche', 'Backentasche', {
    haken: [{ wann: 'zugEnde', tu: [ab('hand', 4, [schutz(z(4))])] }],
  }),
  relikt('selten', 'flutlicht', 'Flutlicht', {
    haken: [{ wann: 'rueckweg', jeZugEinmal: true, tu: [ziehen(z(1))] }],
  }),
  relikt('selten', 'ersatzball', 'Ersatzball', {
    haken: [{ wann: 'rueckweg', jede: 8, tu: [gib('biss', z(1))] }],
  }),
]

/** Talent am Zugende, die ausgebaute Fassung mit eigener Kennung. Ein zweites gleiches wirkt nochmals. */
const zugende = (id: string, name: string, wirkung: (mal: number) => Baustein, mal: number): ZustandDef[] =>
  [id, `${id}Plus`].map((kennung, i) => ({
    id: kennung,
    name,
    bild: id,
    art: 'talent',
    abbau: 'nie',
    haken: [{ wann: 'zugEnde', tu: [wirkung(mal + i)] }],
  }))

/** Talente und Kartenfolgen */
export const ZUSTAENDE: readonly ZustandDef[] = [
  { id: 'warmgespielt', name: 'Warmgespielt', art: 'talent', abbau: 'nie', regeln: { rueckwegPlus: 1 } },
  ...zugende('ballbesitz', 'Ballbesitz', (n) => schutz(jeStapel(je('baelle', n))), 1),
  ...zugende('hamsterbacken', 'Hamsterbacken', (n) => schaden(jeStapel(je('hand', n)), 'alle'), 1),
  ...zugende('siebzehnBaelle', 'Siebzehn Bälle', (n) => schaden(jeStapel(je('baelle', n)), 'alle'), 2),
  { id: 'spielstunde', name: 'Spielstunde', art: 'gut', abbau: 'ganzZugEnde', regeln: { ballRabatt: 1 } },
]

export const LECKERLI: readonly LeckerliDef[] = [
  { id: 'apportierholz', name: 'Apportierholz', held: 'hera', selten: 'mittel', tu: [holen(), ziehen(z(1))] },
]

export const PAKETE: readonly PaketDef[] = [
  {
    id: 'nochEinmal',
    name: 'Noch einmal',
    held: 'hera',
    punkte: 150,
    karten: ['warmgespielt', 'spielstunde'],
    relikte: ['ersatzball'],
  },
  {
    id: 'allesVoll',
    name: 'Alles voll',
    held: 'hera',
    punkte: 500,
    karten: ['kreuzfeuer', 'ueberallBaelle'],
    relikte: ['flutlicht'],
  },
]

const mal = (n: number, id: string) => Array<string>(n).fill(id)
export const HELD: HeldDef | null = {
  id: 'hera',
  name: 'Hera',
  kraft: 66,
  deck: [...mal(3, 'gelberBall'), ...mal(4, 'wegducken'), 'hinterherhechten', ...mal(2, 'bring')],
  relikt: 'ballnetz',
  spruch: 'Siebzehn Bälle, keiner davon geliehen.',
  mechanik: 'Bälle bleiben beim Ziel liegen. Bring! holt sie zurück, und jeder trifft dabei nochmals.',
}
