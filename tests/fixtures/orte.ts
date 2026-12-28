// Kleiner Inhalt für die Tests zu Weg, Lohn und Orten. Ersetzt die echten Tabellen ganz: Die Tests hängen nicht an Spielzahlen.
import { GRUPPEN, HELDEN, KARTEN, LECKERLI, PAKETE, RELIKTE, SPUREN, gruppe } from '../../src/daten/index.ts'
import { neuerLauf } from '../../src/sim/lauf.ts'
import { nachSieg } from '../../src/sim/lohn.ts'
import type {
  Befehl,
  Ereignis,
  Folge,
  Kampf,
  Kampfart,
  KarteDef,
  Lauf,
  LeckerliDef,
  Moeglichkeit,
  ReliktDef,
  SpurDef,
} from '../../src/sim/typen.ts'

const setze = <T extends { id: string }>(tafel: Record<string, T>, liste: T[]) => {
  for (const id of Object.keys(tafel)) delete tafel[id]
  for (const d of liste) tafel[d.id] = d
}
export const probekarte = (id: string, d: Partial<KarteDef> = {}): KarteDef => ({
  id,
  name: id,
  held: 'ronja',
  art: 'angriff',
  selten: 'klein',
  kosten: 1,
  tu: [],
  bild: { pose: 'sitz' },
  ...d,
})
const mal = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i))
const relikte = (n: number, stufe: ReliktDef['stufe']) =>
  mal(n, (i): ReliktDef => ({ id: `${stufe}R${i}`, name: 'R', stufe }))
const leckerli = (id: string, d: Partial<LeckerliDef> = {}): LeckerliDef => ({
  id,
  name: id,
  tu: [],
  selten: 'klein',
  ...d,
})
export const moeglichkeit = (folgen: Folge[], d: Partial<Moeglichkeit> = {}): Moeglichkeit => ({
  text: 'T',
  folgen,
  danach: 'Gut.',
  ...d,
})
const spur = (id: string, akte: number[], wahl: Moeglichkeit[]): SpurDef => ({
  id,
  name: id,
  text: 'T',
  akte,
  wahl,
})

export function probeInhalt(): void {
  setze(KARTEN, [
    probekarte('start', { selten: 'start' }),
    ...mal(12, (i) => probekarte(`klein${i}`)),
    ...mal(10, (i) => probekarte(`mittel${i}`, { selten: 'mittel' })),
    ...mal(5, (i) => probekarte(`selten${i}`, { selten: 'selten' })),
    probekarte('gesperrt', { selten: 'selten' }),
    probekarte('fremd', { held: 'gaius' }),
    ...mal(3, (i) => probekarte(`neutral${i}`, { held: 'neutral' })),
    probekarte('fluch', { held: 'fluch', art: 'fluch', kosten: null }),
    probekarte('schlechtesGewissen', { held: 'fluch', art: 'fluch', kosten: null, fest: true }),
  ])
  setze(RELIKTE, [
    { id: 'startR', name: 'S', stufe: 'start' },
    ...relikte(14, 'klein'),
    ...relikte(8, 'mittel'),
    ...relikte(5, 'selten'),
    ...relikte(5, 'boss'),
    ...relikte(9, 'stand'),
    { id: 'ereignisR', name: 'E', stufe: 'ereignis', regeln: { maxKraft: 8 }, karten: ['fluch'] },
    { id: 'gesperrtR', name: 'G', stufe: 'klein' },
    { id: 'fremdR', name: 'F', stufe: 'klein', held: 'gaius' },
  ])
  setze(LECKERLI, [
    leckerli('wurst', { ueberall: true, tu: [{ t: 'heilen', wert: { n: 15 } }] }),
    leckerli('keks', { selten: 'mittel' }),
    leckerli('knochen', { selten: 'selten' }),
    leckerli('erbse'),
    leckerli('fremdL', { held: 'gaius' }),
  ])
  setze(
    GRUPPEN,
    [1, 2, 3].flatMap((akt) => [
      ...mal(3, (i) => ({ id: `l${akt}${i}`, akt, art: 'normal' as const, maschinen: [], leicht: true })),
      ...mal(4, (i) => ({ id: `n${akt}${i}`, akt, art: 'normal' as const, maschinen: [] })),
      ...mal(2, (i) => ({ id: `h${akt}${i}`, akt, art: 'hart' as const, maschinen: [] })),
      ...mal(2, (i) => ({ id: `b${akt}${i}`, akt, art: 'boss' as const, maschinen: [] })),
    ]),
  )
  const deck = (tat: 'entfernen' | 'ausbauen' | 'verwandeln' | 'verdoppeln', anzahl: number) =>
    moeglichkeit([{ t: 'deck', tat, anzahl }])
  setze(SPUREN, [
    spur('s1', [1, 2, 3], [deck('entfernen', 2), deck('ausbauen', 1)]),
    spur('s2', [1, 2, 3], [deck('verwandeln', 2), deck('verdoppeln', 1)]),
    spur(
      's3',
      [1],
      [moeglichkeit([{ t: 'knochen', n: -40 }, { t: 'relikt' }], { braucht: { knochen: 40 } })],
    ),
    spur(
      's4',
      [2, 3],
      [moeglichkeit([{ t: 'kampf', gruppe: 'h20' }]), moeglichkeit([{ t: 'kraft', n: -9 }])],
    ),
  ])
  setze(HELDEN as Record<string, NonNullable<(typeof HELDEN)['ronja']>>, [
    {
      id: 'ronja',
      name: 'Ronja',
      kraft: 72,
      deck: mal(10, () => 'start'),
      relikt: 'startR',
      spruch: '',
      mechanik: '',
    },
  ])
  PAKETE.splice(0, PAKETE.length, {
    id: 'p1',
    name: 'P',
    punkte: 100,
    karten: ['gesperrt'],
    relikte: ['gesperrtR'],
  })
}

export const lauf = (seed = 'TEST', d: { stufe?: number; frei?: string[] } = {}): Lauf =>
  neuerLauf({ seed, held: 'ronja', stufe: d.stufe ?? 0, frei: d.frei ?? [] })

/** Gewinnt einen Kampf, ohne ihn zu spielen */
export function siege(l: Lauf, art: Kampfart): Ereignis[] {
  const id = Object.values(GRUPPEN).find((g) => g.akt === l.akt && g.art === art)!.id
  l.phase = 'kampf'
  l.kampf = { art: gruppe(id).art, gruppe: id } as Kampf
  const e: Ereignis[] = []
  nachSieg(l, e)
  return e
}

/** Stellt den Lauf unmittelbar vor einen Ort dieser Art. */
export function vor(l: Lauf, art: Lauf['weg']['knoten'][number]['art']): Befehl {
  l.phase = 'weg'
  l.reihe = 5
  l.spalte = 0
  l.weg = {
    boss: l.weg.boss,
    knoten: [
      { reihe: 5, spalte: 0, art: 'kiste', nach: [0] },
      { reihe: 6, spalte: 0, art, nach: [0] },
      { reihe: 7, spalte: 0, art: 'kampf', nach: [0] },
    ],
  }
  return { art: 'gehe', reihe: 6, spalte: 0 }
}
