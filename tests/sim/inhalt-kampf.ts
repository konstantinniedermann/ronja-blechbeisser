// Proben für die Kampftests: Karten, Relikte und Maschinen, die es im Spiel nicht gibt. Alle echten Inhalte kommen aus
// src/daten.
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
  ZugDef,
} from '../../src/sim/typen.ts'
import { schaden, schutz, z } from '../../src/daten/bausteine.ts'
import { folge, hau, setz } from '../../src/daten/maschinen/bau.ts'

// ---------- Kurzschreibweisen ----------
const einfach = (t: 'ziehen' | 'puste' | 'heilen' | 'schwung', wert: Zahl): Baustein => ({ t, wert })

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

// ---------- Karten ----------
/** Gibt es im Spiel nicht: prüft Bausteine und Eigenschaften, die keine echte Karte benutzt. */
export const KARTENLISTE: KarteDef[] = [
  trick('ewig', 0, [einfach('ziehen', z(1)), einfach('puste', z(1))]),
  trick('ausbau', 0, [{ t: 'waehlen', aus: 'hand', anzahl: z(1), tat: 'ausbauen' }]),
  trick('ausmisten', 0, [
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
  angriff('aufreissen', 0, [{ t: 'schutzWeg', ziel: 'eins' }, schaden(z(8))]),
  angriff('wucht', 0, [schaden(z(500))]),
  angriff('wuchtAlle', 0, [schaden(z(500), 'alle'), { t: 'selbstschaden', wert: z(500) }]),
]

// ---------- Relikte ----------
const relikt = (id: string, haken?: Haken[], regeln?: Regeln): ReliktDef => ({
  id,
  name: id,
  stufe: 'klein',
  ...(haken ? { haken } : {}),
  ...(regeln ? { regeln } : {}),
})
export const RELIKTLISTE: ReliktDef[] = [
  // Gibt es im Spiel nicht: Haken, die kein echtes Relikt benutzt
  relikt('kreis', [
    {
      wann: 'verbraucht',
      tu: [einfach('ziehen', z(1)), { t: 'karte', id: 'russ', anzahl: z(1), nach: 'hand' }],
    },
    { wann: 'verbraucht', tu: [{ t: 'waehlen', aus: 'hand', anzahl: z(9), tat: 'verbrauchen' }] },
  ]),
  relikt('strenge', undefined, { maschinenBiss: 1 }),
  relikt('buch', [
    { wann: 'getroffen', nurErste: true, tu: [einfach('heilen', z(1))] },
    { wann: 'gegnerBesiegt', tu: [einfach('heilen', z(2))] },
    { wann: 'gemischt', tu: [schutz(z(1))] },
  ]),
]

// ---------- Leckerli ----------
const leckerli = (id: string, ...tu: Baustein[]): LeckerliDef => ({ id, name: id, tu, selten: 'klein' })
export const LECKERLILISTE: LeckerliDef[] = [leckerli('stock', schaden(z(5)))]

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
  geschlecht: 'm',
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
const wahl = (...paare: [string, number][]): MaschineDef['muster'] => ({
  art: 'wahl',
  zuege: paare.map(([zug, gewicht]) => ({ zug, gewicht })),
})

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
]

export const GRUPPENLISTE: GruppeDef[] = [
  { id: 'verstaerkt', akt: 3, art: 'normal', maschinen: ['hammer'], staerke: 1.6 },
]
