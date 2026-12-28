// Baut Läufe mitten im Kampf für die Musterseite: feste Hand, feste Maschinen, sonst die echte Simulation.
import { GRUPPEN } from '../../src/daten/index.ts'
import { starteKampf } from '../../src/sim/kampf.ts'
import { FASSUNG } from '../../src/sim/lauf.ts'
import type { HeldId, Kampfart, Karte, Lauf } from '../../src/sim/typen.ts'
import { stroeme } from '../../src/sim/zufall.ts'
import './hunde.ts'

export interface Muster {
  held?: HeldId
  /** Karte bei der Maschine an dieser Stelle */
  baelle?: [id: string, stelle: number][]
  echos?: string[]
  /** Karte und Züge bis zum Auftauchen */
  gruben?: [id: string, zuege: number][]
  /** Stellen der Fundstücke auf der Hand */
  fund?: number[]
  gegner?: string[]
  /** Echte Gruppe statt `gegner`, mit Verstärkung, Versatz und Hintergrund */
  gruppe?: string
  gebiet?: string
  art?: Kampfart
  akt?: number
  kraft?: number
  relikte?: string[]
  leckerli?: string[]
  /** «id+» ist ausgebaut. Ohne Angabe wird normal gezogen. */
  hand?: string[]
  zug?: string[]
  ablage?: string[]
  verbraucht?: string[]
  schwung?: number
  puste?: number
  schutz?: number
  gespieltImZug?: number
  zustaende?: Record<string, number>
  /** Attribute je Maschine, von links */
  attribute?: string[][]
  /** Abweichungen je Maschine, von links */
  maschinen?: {
    kraft?: number
    schutz?: number
    schwelle?: number
    zustaende?: Record<string, number>
    absicht?: { zug: string }
  }[]
  schnell?: boolean
  wenigerBewegung?: 'system' | 'an' | 'aus'
  hinweise?: boolean
  /** Erklärungen bei Bedarf: alle oder nur diese */
  tipps?: true | string[]
}

const START = [
  ...Array<string>(4).fill('schnapper'),
  ...Array<string>(4).fill('ducken'),
  'pirouette',
  'anlauf',
]
const karteAus = (id: string, nr: number): Karte => ({ nr, id: id.replace('+', ''), plus: id.endsWith('+') })

/** Die Gruppe der Musterseite steht nicht in den Daten. */
export function tragGruppeEin(m: Muster): void {
  const echt = GRUPPEN[m.gruppe ?? '']
  if (echt) {
    GRUPPEN.muster = { ...echt, id: 'muster' }
    return
  }
  GRUPPEN.muster = {
    id: 'muster',
    akt: m.akt ?? 1,
    art: m.art ?? 'normal',
    maschinen: m.gegner ?? ['toaster', 'waschmaschine'],
  }
}

export function baueLauf(m: Muster): Lauf {
  const deck = START.map((id, i) => karteAus(id, i + 1))
  const l: Lauf = {
    v: FASSUNG,
    seed: 'MUSTER',
    eigenerSeed: false,
    zufall: stroeme('MUSTER'),
    held: m.held ?? 'ronja',
    stufe: 0,
    frei: [],
    akt: m.akt ?? 1,
    weg: { knoten: [{ reihe: 1, spalte: 0, art: 'kampf', nach: [0] }], boss: 'muster' },
    reihe: 1,
    spalte: 0,
    kraft: m.kraft ?? 58,
    maxKraft: 72,
    knochen: 123,
    deck,
    naechsteNr: deck.length + 1,
    relikte: (m.relikte ?? ['kuscheldecke']).map((id) => ({ id, stand: 0 })),
    leckerli: [0, 1, 2].map((i) => m.leckerli?.[i] ?? null),
    phase: 'weg',
    kampf: null,
    lohn: null,
    stand: null,
    kiste: null,
    spur: null,
    rast: null,
    wahl: null,
    seltenPlus: 0,
    leckerliChance: 40,
    entfernPreis: 75,
    gesehen: { gruppen: [], spuren: [], relikte: [] },
    zaehler: { karten: 0, reihen: 0, harte: 0, bosse: 0, kaempfeImAkt: 0, zuege: 0 },
    ende: null,
  }
  if (m.gebiet) l.gebiet = m.gebiet
  tragGruppeEin(m)
  starteKampf(l, 'muster', [], m.attribute)
  const k = l.kampf!
  for (const stapel of ['hand', 'zug', 'ablage', 'verbraucht'] as const) {
    const ids = m[stapel]
    if (ids) k[stapel] = ids.map((id) => karteAus(id, k.naechsteNr++))
  }
  for (const feld of ['schwung', 'puste', 'schutz', 'gespieltImZug'] as const)
    if (m[feld] !== undefined) k[feld] = m[feld]
  Object.assign(k.zustaende, m.zustaende)
  m.maschinen?.forEach((g, i) => {
    const da = k.gegner[i]
    if (da) Object.assign(da, g, { zustaende: { ...da.zustaende, ...g.zustaende } })
  })
  const stelle = (i: number) => k.gegner[i]?.nr ?? 1
  if (m.baelle)
    k.baelle = m.baelle.map(([id, i]) => ({ karte: karteAus(id, k.naechsteNr++), ziel: stelle(i) }))
  if (m.echos)
    k.echos = m.echos.map((id) => ({ nr: k.naechsteNr++, id, plus: false, ziel: stelle(0), zuege: 1 }))
  if (m.gruben) k.gruben = m.gruben.map(([id, zuege]) => ({ karte: karteAus(id, k.naechsteNr++), zuege }))
  for (const i of m.fund ?? []) if (k.hand[i]) k.hand[i].fund = true
  return l
}
