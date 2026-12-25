// Inhalte für die Kampftests: alle Karten aus Spec §5, dazu Relikte, Leckerli und Maschinen aus Spec §7, §8 und
// docs/inhalt.md. Der Beleg, dass sich alles rein durch Daten ausdrücken lässt.
import type {
  Baustein,
  GruppeDef,
  Haken,
  KarteDef,
  LeckerliDef,
  MaschineDef,
  MaschinenBaustein,
  Regeln,
  ReliktDef,
  Zahl,
  Ziel,
  ZugDef,
  Zustand,
} from '../../src/sim/typen.ts'

// ---------- Kurzschreibweisen ----------
const z = (n: number, plus = 0): Zahl => (plus ? { n, plus } : { n })
const je = (je: Zahl['je'], mal: number, malPlus = 0, teiler = 1): Zahl => ({
  n: 0,
  je,
  mal,
  malPlus,
  teiler,
})
const schaden = (wert: Zahl, ziel: Ziel = 'eins', mal?: Zahl): Baustein =>
  mal ? { t: 'schaden', wert, ziel, mal } : { t: 'schaden', wert, ziel }
const schutz = (wert: Zahl): Baustein => ({ t: 'schutz', wert })
const gib = (name: Zustand, wert: Zahl, ziel: Ziel = 'selbst'): Baustein => ({
  t: 'zustand',
  z: name,
  wert,
  ziel,
})
const einfach = (t: 'ziehen' | 'puste' | 'heilen' | 'schwung', wert: Zahl): Baustein => ({ t, wert })
const entladen = (...tu: Baustein[]): Baustein => ({ t: 'entladen', tu })
const inFahrt = (dann: Baustein[], sonst?: Baustein[]): Baustein =>
  sonst ? { t: 'wenn', bed: { art: 'inFahrt' }, dann, sonst } : { t: 'wenn', bed: { art: 'inFahrt' }, dann }

type Mehr = Partial<KarteDef>
const karte = (
  art: KarteDef['art'],
  id: string,
  kosten: number | null,
  tu: Baustein[],
  mehr: Mehr = {},
): KarteDef => ({
  id,
  name: id,
  held: 'ronja',
  art,
  selten: 'klein',
  kosten,
  tu,
  bild: { pose: 'sitz' },
  ...mehr,
})
const angriff = (id: string, kosten: number, tu: Baustein[], mehr?: Mehr) =>
  karte('angriff', id, kosten, tu, mehr)
const trick = (id: string, kosten: number, tu: Baustein[], mehr?: Mehr) =>
  karte('trick', id, kosten, tu, mehr)
const talent = (id: string, kosten: number, tu: Baustein[], mehr?: Mehr) =>
  karte('talent', id, kosten, tu, mehr)
const WEG = { verbraucht: true }
const RUF = { verbraucht: true, ruf: true }

// ---------- Karten ----------
export const RONJA: KarteDef[] = [
  angriff('schnapper', 1, [schaden(z(6, 3))]),
  trick('ducken', 1, [schutz(z(5, 3))]),
  angriff('pirouette', 1, [entladen(schaden(je('schwung', 2, 1), 'alle'))]),
  trick('anlauf', 0, [einfach('schwung', z(2, 1))]),
  angriff('doppelschnapper', 1, [schaden(z(4, 1), 'eins', z(2))]),
  angriff('rempler', 2, [schaden(z(13, 4)), gib('markiert', z(1, 1), 'eins')]),
  angriff('pfotenhieb', 0, [schaden(z(4, 2))]),
  angriff('wadenbeisser', 1, [schaden(z(6, 2)), gib('matt', z(1, 1), 'eins')]),
  angriff('ausVollemLauf', 1, [schaden(z(7, 2)), inFahrt([einfach('ziehen', z(1))])]),
  angriff('imVorbeirennen', 1, [schaden(z(5, 2)), schutz(z(5, 2))]),
  angriff('schuetteln', 1, [schaden(z(6, 3), 'alle')]),
  angriff('zerren', 1, [{ t: 'schutzWeg', ziel: 'eins' }, schaden(z(8, 3))]),
  trick('hakenSchlagen', 1, [inFahrt([schutz(z(10, 3))], [schutz(z(7, 3))])]),
  trick(
    'schnueffeln',
    1,
    [einfach('ziehen', z(2)), { t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'abwerfen' }],
    { kostenPlus: 0 },
  ),
  trick('schwanzjagd', 0, [einfach('ziehen', z(1)), einfach('schwung', z(1, 1))]),
  trick('einrollen', 2, [schutz(z(12, 4)), gib('vorrat', z(1))]),
  trick('unterDieDecke', 1, [schutz(z(6, 3)), gib('decke', z(1))]),
  trick('anknurren', 0, [gib('matt', z(1, 1), 'eins')], WEG),
  trick('rueckwaertsdreh', 1, [entladen(schutz(je('schwung', 2, 1)))]),
  trick('freudentanz', 1, [entladen(einfach('ziehen', je('schwung', 1, 0, 2)))], { kostenPlus: 0 }),
  angriff('wirbelwind', 2, [entladen(schaden(z(3, 1), 'zufall', je('schwung', 1)))]),
  trick('kurzAntaeuschen', 1, [schutz(z(5, 2)), gib('taeuschung', z(1))]),
  angriff('ueberschlag', 1, [schaden(z(9, 3)), inFahrt([einfach('puste', z(2))])], WEG),
  angriff('deckenwurf', 1, [schaden(je('schutz', 1))], { kostenPlus: 0 }),
  trick('deckenburg', 2, [schutz(z(14, 4)), gib('decke', z(2))]),
  talent('zottelfell', 1, [gib('struppig', z(3, 2))]),
  angriff('rufHera', 1, [schaden(z(5, 2), 'zufall', z(3))], RUF),
  trick('rufGaius', 2, [schutz(z(20, 6))], RUF),
  angriff('rufYuki', 1, [schaden(z(8, 4), 'alle'), gib('markiert', z(2), 'alle')], RUF),
  trick('rufIvy', 1, [gib('matt', z(3, 1), 'alle')], RUF),
  trick('rufTschiggi', 1, [{ t: 'waehlen', aus: 'ablage', anzahl: z(1), tat: 'aufDieHand', gratis: true }], {
    ...RUF,
    kostenPlus: 0,
  }),
  trick('rufAva', 1, [gib('doppelt', z(1))], { ...RUF, plus: { verbraucht: false } }),
  talent('leitwoelfin', 2, [gib('leitwoelfin', z(5, 2))]),
  talent('dauerdreher', 2, [gib('dauerdreher', z(1))], { kostenPlus: 1 }),
  talent('nichtZuBremsen', 3, [gib('nichtZuBremsen', z(1))], { kostenPlus: 2 }),
  talent('zugluft', 1, [gib('zugluft', z(1))], { plus: { tu: [gib('zugluftPlus', z(1))] } }),
  talent('kuschelkoenigin', 2, [gib('kuschelkoenigin', z(4, 2))]),
  angriff('letzteRunde', 3, [entladen(schaden(je('schwung', 5, 2)))], WEG),
]
export const NEUTRAL: KarteDef[] = [
  trick('leckerliTeilen', 0, [einfach('heilen', z(3, 2))], WEG),
  trick('bellen', 1, [gib('matt', z(1, 1), 'eins'), gib('markiert', z(1, 1), 'eins')]),
  trick('tiefDurchatmen', 0, [einfach('puste', z(1, 1))], WEG),
  angriff('alterKnochen', 1, [schaden(z(9, 3))]),
  trick('guteNase', 1, [{ t: 'waehlen', aus: 'zug', anzahl: z(1), tat: 'aufDieHand' }], {
    ...WEG,
    kostenPlus: 0,
  }),
  trick('sturkopf', 1, [gib('blech', z(2, 1))]),
  trick('mittagsschlaf', 1, [gib('erholung', z(4, 2))], WEG),
  angriff('ausreisser', 0, [schaden(z(8, 3))], { ...WEG, fluechtig: true }),
]
const PLUNDER: KarteDef[] = [
  karte('schrott', 'schraube', null, []),
  karte('schrott', 'russ', null, [], { fluechtig: true }),
  karte('schrott', 'oelfleck', null, [], { zugEndeHand: [{ t: 'selbstschaden', wert: z(2) }] }),
  karte('schrott', 'kurzschluss', null, [], { beimZiehen: [einfach('puste', z(-1))] }),
  karte('fluch', 'flohstich', null, [], {
    zugEndeHand: [{ t: 'selbstschaden', wert: z(1), durchSchutz: true }],
  }),
  karte('fluch', 'verfilzt', null, []),
]
/** Gibt es im Spiel nicht: prüft Bausteine und Eigenschaften, die keine echte Karte benutzt. */
const PROBEN: KarteDef[] = [
  trick('ewig', 0, [einfach('ziehen', z(1)), einfach('puste', z(1))]),
  trick('ausbau', 0, [{ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'ausbauen' }]),
  trick('aufraeumen', 0, [
    { t: 'waehlen', aus: 'hand', anzahl: z(2), tat: 'verbrauchen' },
    { t: 'wenn', bed: { art: 'inFahrt' }, dann: [schutz(z(1))], sonst: [schutz(z(3))] },
    einfach('ziehen', z(1)),
  ]),
  trick('zuerst', 0, [], { angeboren: true }),
  trick('bleibtHier', 1, [schutz(z(1))], { bleibt: true }),
  angriff('jagd', 0, [
    { t: 'wenn', bed: { art: 'zielHat', z: 'markiert' }, dann: [schaden(z(10))], sonst: [schaden(z(1))] },
    { t: 'wenn', bed: { art: 'ersteKarte' }, dann: [einfach('puste', z(1))] },
    { t: 'wenn', bed: { art: 'kraftUnter', anteil: 0.5 }, dann: [einfach('heilen', z(2))] },
  ]),
  trick('muell', 0, [{ t: 'karte', id: 'schraube', anzahl: z(2), nach: 'hand' }]),
  angriff('wucht', 0, [schaden(z(500))]),
  angriff('wuchtAlle', 0, [schaden(z(500), 'alle'), { t: 'selbstschaden', wert: z(500) }]),
]
export const KARTENLISTE = [...RONJA, ...NEUTRAL, ...PLUNDER, ...PROBEN]

// ---------- Relikte ----------
const relikt = (id: string, haken?: Haken[], regeln?: Regeln): ReliktDef => ({
  id,
  name: id,
  stufe: 'klein',
  ...(haken ? { haken } : {}),
  ...(regeln ? { regeln } : {}),
})
const beginn = (...tu: Baustein[]): Haken[] => [{ wann: 'kampfBeginn', tu }]
export const RELIKTLISTE: ReliktDef[] = [
  relikt('kuscheldecke', beginn(schutz(z(6)), gib('decke', z(1)))),
  relikt('tennisball', undefined, { ersterAngriff: 8 }),
  relikt('trinknapf', [{ wann: 'kampfEnde', tu: [einfach('heilen', z(4))] }]),
  relikt('quietschball', beginn(einfach('ziehen', z(2)))),
  relikt('halsband', beginn(gib('flink', z(1)))),
  relikt('zeckenzange', beginn(gib('blech', z(1)))),
  relikt('klettenkranz', beginn(gib('struppig', z(3)))),
  relikt('thermosflasche', beginn(einfach('puste', z(1)))),
  relikt('waermflasche', [
    { wann: 'zugEnde', tu: [{ t: 'wenn', bed: { art: 'keinSchutz' }, dann: [schutz(z(5))] }] },
  ]),
  relikt('hundepfeife', beginn(gib('markiert', z(1), 'alle'))),
  relikt('kauseil', [{ wann: 'karteGespielt', art: 'angriff', jede: 6, tu: [gib('biss', z(1))] }]),
  relikt('discokugel', beginn(einfach('schwung', z(3)))),
  relikt('trillerpfeife', [{ wann: 'pirouette', jede: 3, tu: [einfach('puste', z(1))] }]),
  relikt('brummkreisel', [{ wann: 'pirouette', tu: [schutz(z(4))] }]),
  relikt('flickendecke', [
    { wann: 'zugEnde', tu: [{ t: 'wenn', bed: { art: 'schutzUebrig' }, dann: [gib('nachschub', z(1))] }] },
  ]),
  relikt('kirschkernkissen', beginn(gib('decke', z(2)))),
  relikt('naehkorb', [{ wann: 'karteGespielt', art: 'trick', jede: 4, tu: [gib('decke', z(1))] }]),
  relikt('megafon', undefined, { rufRabatt: 1 }),
  relikt('rudelfoto', [{ wann: 'verbraucht', tu: [schaden(z(3), 'alle')] }]),
  relikt('adressbuch', [{ wann: 'verbraucht', jeZugEinmal: true, tu: [einfach('ziehen', z(1))] }]),
  relikt('windrad', [{ wann: 'zugBeginn', tu: [inFahrt([einfach('ziehen', z(1))])] }]),
  relikt('daunenjacke', undefined, { schutzBleibt: 8 }),
  relikt('napfgold', beginn(gib('biss', z(1)), gib('flink', z(1)))),
  relikt('notfallkeks', undefined, { aufstehen: 30 }),
  relikt('werkzeugkasten', undefined, { pusteJeZug: 1, keinUeben: 1 }),
  relikt('batterie', beginn({ t: 'karte', id: 'kurzschluss', anzahl: z(1), nach: 'zug' }), { pusteJeZug: 1 }),
  relikt('kette', undefined, { pusteJeZug: 1, kartenJeZug: -1 }),
  relikt('alarmanlage', undefined, { pusteJeZug: 1, maschinenBiss: 1 }),
  // Gibt es im Spiel nicht: Haken, die kein echtes Relikt benutzt
  relikt('kreis', [
    {
      wann: 'verbraucht',
      tu: [einfach('ziehen', z(1)), { t: 'karte', id: 'russ', anzahl: z(1), nach: 'hand' }],
    },
    { wann: 'verbraucht', tu: [{ t: 'waehlen', aus: 'hand', anzahl: z(9), tat: 'verbrauchen' }] },
  ]),
  relikt('buch', [
    { wann: 'getroffen', nurErste: true, tu: [einfach('heilen', z(1))] },
    { wann: 'gegnerBesiegt', tu: [einfach('heilen', z(2))] },
    { wann: 'gemischt', tu: [schutz(z(1))] },
  ]),
]

// ---------- Leckerli ----------
const leckerli = (id: string, ...tu: Baustein[]): LeckerliDef => ({ id, name: id, tu, selten: 'klein' })
export const LECKERLILISTE: LeckerliDef[] = [
  leckerli('kauknochen', schutz(z(10))),
  leckerli('quietschente', gib('matt', z(3), 'alle')),
  leckerli('rinderohr', einfach('puste', z(2))),
  leckerli('wurstzipfel', einfach('heilen', z(15))),
  leckerli('knallerbse', schaden(z(12), 'alle')),
  leckerli('traubenzucker', einfach('ziehen', z(3))),
  leckerli('drehwurm', einfach('schwung', z(6))),
  leckerli('pfefferkeks', gib('biss', z(2))),
  leckerli('buerste', gib('blech', z(2))),
  leckerli('klette', gib('struppig', z(4))),
  leckerli('stock', schaden(z(5))),
]

// ---------- Maschinen ----------
type Zuege = Record<string, [ZugDef['absicht'][number] | ZugDef['absicht'], ...MaschinenBaustein[]]>
const maschine = (
  id: string,
  kraft: number | [number, number],
  zuege: Zuege,
  muster?: MaschineDef['muster'],
  mehr: Partial<MaschineDef> = {},
): MaschineDef => ({
  id,
  name: id,
  kraft: typeof kraft === 'number' ? [kraft, kraft] : kraft,
  groesse: 'mittel',
  zuege: Object.fromEntries(
    Object.entries(zuege).map(([zug, [absicht, ...tu]]) => [
      zug,
      { id: zug, name: zug, absicht: Array.isArray(absicht) ? absicht : [absicht], tu },
    ]),
  ),
  muster: muster ?? folge(...Object.keys(zuege)),
  ...mehr,
})
const folge = (...zuege: string[]): MaschineDef['muster'] => ({ art: 'folge', zuege })
const wahl = (...paare: [string, number][]): MaschineDef['muster'] => ({
  art: 'wahl',
  zuege: paare.map(([zug, gewicht]) => ({ zug, gewicht })),
})
const hau = (n: number, mal?: number): MaschinenBaustein =>
  mal ? { t: 'angriff', schaden: n, mal } : { t: 'angriff', schaden: n }
const panzer = (n: number, ziel: 'selbst' | 'andere' = 'selbst'): MaschinenBaustein => ({
  t: 'schutz',
  n,
  ziel,
})
const setz = (
  name: Zustand,
  n: number,
  ziel: 'selbst' | 'held' | 'andere' = 'selbst',
): MaschinenBaustein => ({
  t: 'zustand',
  z: name,
  n,
  ziel,
})
const wirf = (id: string, anzahl: number, nach: 'ablage' | 'zug' = 'ablage'): MaschinenBaustein => ({
  t: 'karte',
  id,
  anzahl,
  nach,
})
const ruf = (id: string, anzahl: number): MaschinenBaustein => ({ t: 'ruf', maschine: id, anzahl })

export const MASCHINENLISTE: MaschineDef[] = [
  // Gibt es im Spiel nicht
  maschine('puppe', 100, { nichts: ['pause'] }),
  maschine('zwerg', 5, { nichts: ['pause'] }),
  maschine('igel', 6, { nichts: ['pause'] }, undefined, { start: { zustaende: { struppig: 5 } } }),
  maschine('hammer', 100, { hau: ['angriff', hau(10)] }),
  maschine('kombi', 100, {
    alles: [['staerken', 'angriff'], setz('biss', 2), setz('markiert', 1, 'held'), hau(5)],
  }),
  maschine('schlaefer', 100, { nichts: ['pause'] }, undefined, { start: { zustaende: { erholung: 3 } } }),
  maschine(
    'wuerfler',
    100,
    { a: ['pause'], b: ['pause'], c: ['pause'] },
    wahl(['a', 80], ['b', 15], ['c', 5]),
  ),
  // Akt 1
  maschine(
    'toaster',
    [11, 15],
    { toasten: ['angriff', hau(5)], aufheizen: ['staerken', setz('biss', 2)] },
    wahl(['toasten', 70], ['aufheizen', 30]),
  ),
  maschine('waschmaschine', [42, 46], {
    schleudern: ['angriff', hau(3, 3)],
    einweichen: [['schutz', 'schwaechen'], panzer(8), setz('zerzaust', 2, 'held')],
  }),
  maschine('drohne', [26, 30], {
    anpeilen: ['schwaechen', setz('markiert', 2, 'held')],
    stoss: ['angriff', hau(7)],
    ausweichen: ['schutz', setz('ausweichen', 1)],
  }),
  maschine('tumbler', [36, 40], {
    gang1: ['angriff', hau(4)],
    gang2: ['angriff', hau(7)],
    gang3: ['angriff', hau(10)],
    gang4: ['angriff', hau(13)],
    pause: ['pause'],
  }),
  maschine(
    'maehroboter',
    78,
    {
      lauern: ['laden', setz('tarnung', 9)],
      maehen: ['angriff', setz('tarnung', -99), hau(16)],
    },
    folge('maehen', 'lauern'),
    { start: { zustaende: { tarnung: 9 } } },
  ),
  maschine(
    'mikrowelle',
    72,
    { drei: ['laden'], zwei: ['laden'], eins: ['laden', panzer(8, 'andere')], bing: ['angriff', hau(28)] },
    undefined,
    { abbruchAb: 24 },
  ),
  maschine(
    'schnitter',
    150,
    {
      anlassen: [['schutz', 'staerken'], panzer(12), setz('biss', 2)],
      maehen: ['angriff', hau(5, 3)],
      sprint: ['angriff', hau(20)],
      kreiseln: ['angriff', hau(4, 5)],
    },
    folge('anlassen', 'maehen', 'sprint'),
    { phasen: [{ bis: 0.5, muster: folge('kreiseln', 'sprint'), tu: [setz('biss', 1)] }] },
  ),
  // Akt 2
  maschine(
    'geschirrspueler',
    58,
    { schrauben: ['schrott', wirf('schraube', 2)], spuelen: ['angriff', hau(12)] },
    undefined,
    {
      start: { schutz: 20, zustaende: { blechpanzer: 1 } },
    },
  ),
  maschine(
    'boiler',
    64,
    { druck: ['laden', setz('druck', 1)], dampf: ['angriff', hau(11), setz('druck', -99)] },
    undefined,
    {
      beimKo: { z: 'druck', schaden: 10 },
    },
  ),
  maschine('backofen', 70, {
    tropfen: ['schrott', wirf('oelfleck', 2)],
    backen: ['angriff', { t: 'angriff', schaden: 0, je: { zaehler: 'oelfleck', schaden: 6 } }],
  }),
  maschine(
    'kuehlschrank',
    135,
    { ausgeben: ['ruf', ruf('toaster', 2)], tuer: ['angriff', hau(14)] },
    undefined,
    {
      start: { zustaende: { eisfach: 1 } },
    },
  ),
  maschine('kehrmaschine', 270, {
    saugen: ['schwaechen', { t: 'einsaugen', anzahl: 2, bis: 25 }],
    kehren: ['angriff', hau(12)],
    rufen: ['ruf', ruf('toaster', 1)],
  }),
  // Akt 3
  maschine('laufband', 80, { tempo: ['staerken', setz('schnell', 3, 'andere')], band: ['angriff', hau(9)] }),
  maschine('presse', 110, { hoch: ['laden'], hoeher: ['laden'], runter: ['angriff', hau(32)] }),
  ...['schichtofen', 'schichtboiler'].map((id) =>
    maschine(id, 105, { schlag: ['angriff', hau(10)] }, undefined, {
      start: { zustaende: { bund: 5 } },
      wennAndereFaellt: [setz('bund', -99), setz('biss', 5)],
    }),
  ),
  maschine(
    'werk',
    420,
    {
      schild: [['schutz', 'angriff'], hau(8), panzer(30)],
      auswerfen: ['ruf', ruf('toaster', 2)],
      stampfen: ['angriff', hau(15)],
      gluehen: [['angriff', 'staerken'], hau(12), setz('biss', 2)],
    },
    folge('schild'),
    {
      phasen: [
        { bis: 0.66, muster: folge('auswerfen', 'stampfen') },
        { bis: 0.33, muster: folge('gluehen'), tu: [setz('biss', 2)] },
      ],
    },
  ),
]

export const GRUPPENLISTE: GruppeDef[] = [
  { id: 'verstaerkt', akt: 3, art: 'normal', maschinen: ['hammer'], staerke: 1.6 },
  { id: 'bossSchnitter', akt: 1, art: 'boss', maschinen: ['schnitter'] },
]
