// Ava: Karten, Relikte, Zustände, Leckerli und Pakete (docs/spec-hunde.md §6). Texte entstehen in kartentext.ts.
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
import { ab, beginn, dazu, gib, hallen, je, puste, schaden, schutz, z, ziehen } from '../bausteine.ts'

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
  ): KarteDef => ({ id, name, held: 'ava', art, selten, kosten, tu, ...mehr, bild: { pose, symbol } })
const ECHO: Mehr = { echo: true }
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
const jeEcho = je('echos', 2)

export const KARTEN: readonly KarteDef[] = [
  start.angriff('anheulen', 'Anheulen', 1, [schaden(z(4, 2))], ['heulen', 'schall'], ECHO),
  start.trick('luftAnhalten', 'Luft anhalten', 1, [schutz(z(4, 2))], ['sitz', 'schutz'], ECHO),
  start.angriff('refrain', 'Refrain', 1, [schaden(dazu(z(6, 2), jeEcho))], ['bellen', 'echo']),
  start.trick('vorsingen', 'Vorsingen', 0, [gib('vorsingen', z(1, 1))], ['heulen', 'zustand_vorsingen']),

  klein.angriff(
    'zweiteStimme',
    'Zweite Stimme',
    1,
    [schaden(z(6, 3)), ab('echos', 2, [ziehen(z(1))])],
    ['bellen', 'nachziehen'],
  ),
  klein.trick('summen', 'Summen', 0, [schutz(z(2, 2))], ['liegen', 'schall'], ECHO),
  klein.trick('chorprobe', 'Chorprobe', 1, [schutz(dazu(z(5, 2), jeEcho))], ['heulen', 'schutz']),
  klein.trick('taktHalten', 'Takt halten', 1, [schutz(z(6, 3)), gib('nachschub', z(1))], ['wache', 'schutz']),
  klein.angriff('jaulen', 'Jaulen', 1, [schaden(z(4, 2), 'alle')], ['schuetteln', 'schall'], ECHO),
  klein.angriff('tonleiter', 'Tonleiter', 1, [schaden(z(2, 1), 'eins', z(3))], ['sprung', 'echo'], ECHO),
  klein.angriff('solo', 'Solo', 2, [schaden(z(12, 4))], ['heulen', 'stern'], ECHO),
  klein.trick(
    'katzenjammer',
    'Katzenjammer',
    1,
    [gib('matt', z(1, 1), 'alle')],
    ['fall', 'zustand_matt'],
    ECHO,
  ),
  klein.angriff(
    'klaeffen',
    'Kläffen',
    0,
    [schaden(z(4, 2)), ab('echos', 1, [gib('markiert', z(1), 'eins')])],
    ['bellen', 'zustand_markiert'],
  ),
  klein.trick('vorgreifen', 'Vorgreifen', 0, [schutz(z(3, 2)), hallen(z(1))], ['lauf', 'echo']),
  klein.angriff(
    'schallwelle',
    'Schallwelle',
    1,
    [schaden(dazu(z(3, 1), jeEcho), 'alle')],
    ['stampfen', 'schall'],
  ),

  mittel.talent('publikum', 'Publikum', 1, [gib('publikum', z(4, 2))], ['sitz', 'zustand_publikum']),
  mittel.trick(
    'luftholen',
    'Luftholen',
    0,
    [ab('echos', 3, [puste(z(2))], [ziehen(z(1, 1))])],
    ['liegen', 'puste'],
    WEG,
  ),
  mittel.talent('stimmgabel', 'Stimmgabel', 1, [gib('stimmgabel', z(1, 1))], ['wache', 'zustand_stimmgabel']),
  mittel.trick('bergecho', 'Bergecho', 1, [gib('bergecho', z(2, 1))], ['heulen', 'zustand_bergecho']),
  mittel.trick(
    'ohrwurm',
    'Ohrwurm',
    1,
    [
      { t: 'waehlen', aus: 'ablage', anzahl: z(1), tat: 'aufDieHand' },
      schutz(z(2, 3)),
      gib('vorsingen', z(1)),
    ],
    ['graben', 'ablage'],
  ),
  mittel.trick(
    'wiegenlied',
    'Wiegenlied',
    2,
    [gib('matt', z(1), 'alle'), gib('erholung', z(4, 2))],
    ['schmusen', 'zustand_erholung'],
    { ...ECHO, ...WEG },
  ),
  mittel.trick('dacapo', 'Dacapo', 1, [hallen()], ['pirouette', 'echo'], { kostenPlus: 0 }),
  mittel.angriff('paukenschlag', 'Paukenschlag', 2, [schaden(z(8, 4)), hallen()], ['stampfen', 'wucht']),
  mittel.angriff('hohesC', 'Hohes C', 1, [schaden(z(8, 3)), hallen(z(1))], ['sprung', 'schall']),
  mittel.talent(
    'mehrstimmig',
    'Mehrstimmig',
    1,
    [gib('mehrstimmig', z(1, 1))],
    ['heulen', 'zustand_mehrstimmig'],
  ),

  selten.talent(
    'doppelecho',
    'Doppelecho',
    2,
    [gib('doppelecho', z(1))],
    ['schuetteln', 'zustand_doppelecho'],
    { kostenPlus: 1 },
  ),
  selten.talent(
    'grosseBuehne',
    'Grosse Bühne',
    1,
    [gib('grosseBuehne', z(1))],
    ['sprung', 'zustand_grosseBuehne'],
    { kostenPlus: 0 },
  ),
  selten.angriff(
    'arie',
    'Arie',
    3,
    [schaden(z(10, 4), 'alle'), gib('markiert', z(2), 'alle')],
    ['heulen', 'krone'],
    ECHO,
  ),
  selten.trick('selbstbewusst', 'Selbstbewusst', 1, [gib('biss', z(2))], ['wache', 'zustand_biss'], {
    ...ECHO,
    ...WEG,
    kostenPlus: 0,
  }),
  selten.trick('schlussakkord', 'Schlussakkord', 1, [{ t: 'hallen', mal: 2 }], ['pirouette', 'stern'], {
    ...WEG,
    kostenPlus: 0,
  }),
]

const relikt = (
  stufe: ReliktDef['stufe'],
  id: string,
  name: string,
  was: { haken: Haken[] } | { regeln: Regeln },
): ReliktDef => ({ id, name, stufe, held: 'ava', ...was })
export const RELIKTE: readonly ReliktDef[] = [
  relikt('start', 'grosseMuschel', 'Grosse Muschel', {
    haken: [{ wann: 'echo', jeZugEinmal: true, tu: [schutz(z(3))] }],
  }),
  relikt('klein', 'notenheft', 'Notenheft', { haken: beginn(gib('vorsingen', z(1))) }),
  relikt('mittel', 'kopfhoerer', 'Kopfhörer', { regeln: { echoPlus: 1 } }),
  relikt('mittel', 'metronom', 'Metronom', { haken: [{ wann: 'echo', jede: 6, tu: [puste(z(1))] }] }),
  relikt('selten', 'kirchenglocke', 'Kirchenglocke', { haken: beginn(gib('bergecho', z(4))) }),
  relikt('selten', 'schallplatte', 'Schallplatte', {
    haken: [{ wann: 'echo', jede: 4, tu: [gib('biss', z(1))] }],
  }),
]

const zustand = (
  art: ZustandDef['art'],
  id: string,
  name: string,
  was: { haken: Haken[] } | { regeln: Regeln },
): ZustandDef => ({ id, name, art, abbau: 'nie', ...was })
/** Talente und Kartenfolgen. Die Höhe trägt die Zahl der Karte. */
export const ZUSTAENDE: readonly ZustandDef[] = [
  zustand('gut', 'vorsingen', 'Vorsingen', { regeln: { naechsteEcho: 1 } }),
  zustand('gut', 'bergecho', 'Bergecho', { regeln: { echoVoll: 1 } }),
  zustand('talent', 'publikum', 'Publikum', {
    haken: [{ wann: 'zugEnde', tu: [ab('echos', 2, [schutz(je('stapel', 1))])] }],
  }),
  zustand('talent', 'stimmgabel', 'Stimmgabel', { regeln: { echoPlus: 1 } }),
  zustand('talent', 'mehrstimmig', 'Mehrstimmig', {
    haken: [{ wann: 'echo', tu: [schaden(je('stapel', 1), 'alle')] }],
  }),
  zustand('talent', 'doppelecho', 'Doppelecho', { regeln: { echoDauer: 1 } }),
  zustand('talent', 'grosseBuehne', 'Grosse Bühne', {
    haken: [{ wann: 'zugBeginn', tu: [ab('echos', 3, [ziehen(je('stapel', 2))])] }],
  }),
]
export const LECKERLI: readonly LeckerliDef[] = [
  { id: 'hustenbonbon', name: 'Hustenbonbon', held: 'ava', selten: 'mittel', tu: [hallen()] },
]

export const PAKETE: readonly PaketDef[] = [
  {
    id: 'grosserAuftritt',
    name: 'Grosser Auftritt',
    punkte: 150,
    held: 'ava',
    karten: ['luftholen', 'grosseBuehne'],
    relikte: ['schallplatte'],
  },
  {
    id: 'ausVollerKehle',
    name: 'Aus voller Kehle',
    punkte: 500,
    held: 'ava',
    karten: ['bergecho', 'selbstbewusst'],
    relikte: ['kirchenglocke'],
  },
]

const mal = (n: number, id: string) => Array<string>(n).fill(id)
export const HELD: HeldDef | null = {
  id: 'ava',
  name: 'Ava',
  kraft: 74,
  deck: [...mal(4, 'anheulen'), ...mal(4, 'luftAnhalten'), 'refrain', 'vorsingen'],
  relikt: 'grosseMuschel',
  spruch: 'Übt Tonleitern. Das Tal übt mit.',
  mechanik: 'Karten mit Echo wirken im nächsten Zug nochmals mit halber Kraft.',
}
