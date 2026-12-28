// Baut einen Lauf mitten im Kampf, ohne Weg und Orte. Trägt die Testinhalte in die Tabellen ein.
import { GRUPPEN, KARTEN, LECKERLI, MASCHINEN, RELIKTE } from '../../src/daten/index.ts'
import { starteKampf } from '../../src/sim/kampf.ts'
import { lebende } from '../../src/sim/lage.ts'
import { FASSUNG, tu } from '../../src/sim/lauf.ts'
import type { Befehl, Ereignis, Gegner, HeldId, Kampf, Kampfart, Karte, Lauf } from '../../src/sim/typen.ts'
import { stroeme } from '../../src/sim/zufall.ts'
import { GRUPPENLISTE, KARTENLISTE, LECKERLILISTE, MASCHINENLISTE, RELIKTLISTE } from './inhalt-kampf.ts'

for (const d of KARTENLISTE) KARTEN[d.id] = d
for (const d of RELIKTLISTE) RELIKTE[d.id] = d
for (const d of LECKERLILISTE) LECKERLI[d.id] = d
for (const d of MASCHINENLISTE) MASCHINEN[d.id] = d
for (const d of GRUPPENLISTE) GRUPPEN[d.id] = d

export interface Aufbau {
  /** Maschinen oder der Name einer Gruppe mit `gruppe` */
  gegner?: string[]
  gruppe?: string
  /** Attribute je Maschine */
  attribute?: string[][]
  art?: Kampfart
  held?: HeldId
  stufe?: number
  kraft?: number
  relikte?: string[]
  leckerli?: string[]
  deck?: string[]
  seed?: string
  /** Ersetzt nach dem Kampfbeginn, was die Stapel enthalten. «id+» ist ausgebaut. */
  hand?: string[]
  zug?: string[]
  ablage?: string[]
  schwung?: number
  puste?: number
  schutz?: number
  zustaende?: Record<string, number>
}

export function lauf(o: Aufbau): Lauf {
  const deck = (o.deck ?? Array<string>(10).fill('ducken')).map((id, i) => karteAus(id, i + 1))
  return {
    v: FASSUNG,
    seed: o.seed ?? 'TEST',
    eigenerSeed: false,
    zufall: stroeme(o.seed ?? 'TEST'),
    held: o.held ?? 'ronja',
    stufe: o.stufe ?? 0,
    frei: [],
    akt: 1,
    weg: { knoten: [{ reihe: 1, spalte: 0, art: 'kampf', nach: [0] }], boss: 'boss' },
    reihe: 1,
    spalte: 0,
    kraft: o.kraft ?? 72,
    maxKraft: 72,
    knochen: 60,
    deck,
    naechsteNr: deck.length + 1,
    relikte: (o.relikte ?? []).map((id) => ({ id, stand: 0 })),
    leckerli: [0, 1, 2].map((i) => o.leckerli?.[i] ?? null),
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
}
const karteAus = (id: string, nr: number): Karte => ({ nr, id: id.replace('+', ''), plus: id.endsWith('+') })

/** Führt Befehle über `tu` aus und merkt sich den Lauf und die letzten Ereignisse. */
export class Probe {
  l: Lauf
  e: Ereignis[] = []

  constructor(o: Aufbau) {
    this.l = lauf(o)
    const gruppe = o.gruppe ?? 'probe'
    if (!o.gruppe) {
      GRUPPEN.probe = { id: 'probe', akt: 1, art: o.art ?? 'normal', maschinen: o.gegner ?? ['puppe'] }
    }
    starteKampf(this.l, gruppe, this.e, o.attribute)
    const { k } = this
    for (const stapel of ['hand', 'zug', 'ablage'] as const) {
      const ids = o[stapel] ?? (o.hand ? [] : null)
      if (ids) k[stapel] = ids.map((id) => karteAus(id, k.naechsteNr++))
    }
    for (const feld of ['schwung', 'puste', 'schutz'] as const) if (o[feld] !== undefined) k[feld] = o[feld]
    Object.assign(k.zustaende, o.zustaende)
  }

  get k(): Kampf {
    if (!this.l.kampf) throw new Error('kein Kampf')
    return this.l.kampf
  }
  /** Noch stehende Maschinen */
  get g(): Gegner[] {
    return lebende(this.k)
  }
  get g0(): Gegner {
    return this.k.gegner[0]!
  }
  nr(id: string): number {
    const c = this.k.hand.find((h) => h.id === id)
    if (!c) throw new Error(`${id} ist nicht auf der Hand`)
    return c.nr
  }
  /** false: unerlaubt */
  tu(b: Befehl): boolean {
    const vorher = this.l
    const { lauf: neu, ereignisse } = tu(this.l, b)
    this.l = neu
    this.e = ereignisse
    return neu !== vorher
  }
  /** Spielt eine Karte von der Hand; scheitert laut, wenn sie nicht spielbar ist. */
  spiele(id: string, ziel?: Gegner): this {
    const b: Befehl = { art: 'spiele', nr: this.nr(id) }
    if (ziel) b.ziel = ziel.nr
    if (!this.tu(b)) throw new Error(`${id} ist nicht spielbar`)
    return this
  }
  zugEnde(): this {
    if (!this.tu({ art: 'zugEnde' })) throw new Error('Zugende unerlaubt')
    return this
  }
  waehle(...ids: string[]): this {
    const w = this.k.wahl
    const nrn = ids.map((id) => this.k[w?.aus ?? 'hand'].find((c) => c.id === id)?.nr ?? -1)
    if (!this.tu({ art: 'waehle', nrn })) throw new Error('Wahl unerlaubt')
    return this
  }
  ids(stapel: 'hand' | 'zug' | 'ablage' | 'verbraucht'): string[] {
    return this.k[stapel].map((c) => c.id)
  }
  arten(): string[] {
    return this.e.map((e) => e.art)
  }
  finde<A extends Ereignis['art']>(art: A): Extract<Ereignis, { art: A }>[] {
    return this.e.filter((e): e is Extract<Ereignis, { art: A }> => e.art === art)
  }
}

export const probe = (o: Aufbau = {}) => new Probe(o)
