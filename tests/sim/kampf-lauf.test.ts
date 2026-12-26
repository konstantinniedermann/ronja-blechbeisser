// Kampf, Lohn und Weg ohne Attrappen: vom ersten Schritt bis zum Sieg über den letzten Boss
import { beforeEach, describe, expect, it } from 'vitest'
import { GRUPPEN, HELDEN, RELIKTE, SPUREN } from '../../src/daten/index.ts'
import { erlaubt, neuerLauf, tu } from '../../src/sim/lauf.ts'
import type { Befehl, Ereignis, Lauf, LohnPosten, Ortsart } from '../../src/sim/typen.ts'
import { stroeme, waehleAus } from '../../src/sim/zufall.ts'
import { frist } from '../../tools/grenzen.ts'
import './hilfe-kampf.ts'

const MASCHINEN_JE_ART = {
  normal: [['toaster', 'toaster'], ['drohne'], ['waschmaschine']],
  hart: [['mikrowelle', 'toaster'], ['kuehlschrank']],
  boss: [['schnitter'], ['werk']],
} as const

beforeEach(() => {
  // Gruppen, auf die eine Spur verweist, müssen bleiben.
  const ausSpuren = JSON.stringify(SPUREN)
  for (const id of Object.keys(GRUPPEN)) if (!ausSpuren.includes(`"${id}"`)) delete GRUPPEN[id]
  for (const akt of [1, 2, 3]) {
    for (const art of ['normal', 'hart', 'boss'] as const) {
      MASCHINEN_JE_ART[art].forEach((maschinen, i) => {
        const id = `${art}${akt}${i}`
        GRUPPEN[id] = { id, akt, art, maschinen: [...maschinen] }
      })
    }
  }
  for (const id of ['werkzeugkasten', 'batterie', 'kette', 'alarmanlage']) {
    RELIKTE[id] = { ...RELIKTE[id]!, stufe: 'boss' }
  }
  stelleHeldAuf(['schnapper', 'ducken'])
})
function stelleHeldAuf(karten: string[]): void {
  HELDEN.ronja = {
    id: 'ronja',
    name: 'Ronja',
    kraft: 72,
    deck: Array.from({ length: 10 }, (_, i) => karten[i % karten.length]!),
    relikt: 'kuscheldecke',
    spruch: '',
    mechanik: '',
  }
}

const geladen = (l: Lauf) => JSON.parse(JSON.stringify(l)) as Lauf

/** Führt den Befehl am Lauf und an seinem gespeicherten und geladenen Zwilling aus: Beide müssen gleich weitergehen. */
class Reise {
  l: Lauf
  e: Ereignis[] = []
  constructor(seed: string) {
    this.l = neuerLauf({ seed, held: 'ronja', stufe: 0, frei: [] })
  }
  tu(b: Befehl): this {
    const vorher = geladen(this.l)
    const { lauf, ereignisse } = tu(this.l, b)
    if (lauf === this.l) throw new Error(`unerlaubt: ${JSON.stringify(b)} in ${this.l.phase}`)
    expect(this.l).toEqual(vorher)
    expect(tu(vorher, b)).toEqual({ lauf, ereignisse })
    expect(geladen(lauf)).toEqual(lauf)
    this.l = lauf
    this.e = ereignisse
    return this
  }
  /** Stellt den nächsten Knoten auf diese Art und geht hin. */
  gehe(art: Ortsart): this {
    const ziel = erlaubt(this.l).find((b) => b.art === 'gehe')!
    this.l = geladen(this.l)
    this.l.weg.knoten.find((k) => k.reihe === ziel.reihe && k.spalte === ziel.spalte)!.art = art
    if (art === 'boss') this.l.weg.boss = `boss${this.l.akt}0`
    return this.tu(ziel)
  }
  /** Spielt Angriffe, solange es geht, und beendet dann den Zug. */
  kaempfe(): this {
    for (let i = 0; this.l.phase === 'kampf'; i++) {
      if (i > 1000) throw new Error('Der Kampf endet nicht')
      const befehle = erlaubt(this.l)
      this.tu(befehle.find((b) => b.art === 'waehle' || b.art === 'spiele') ?? { art: 'zugEnde' })
    }
    return this
  }
  posten<A extends LohnPosten['art']>(art: A): { stelle: string; p: Extract<LohnPosten, { art: A }> } {
    const i = this.l.lohn!.posten.findIndex((p) => p?.art === art)
    if (i < 0) throw new Error(`kein Lohn «${art}»`)
    return { stelle: `${i}`, p: this.l.lohn!.posten[i] as Extract<LohnPosten, { art: A }> }
  }
}
const kampfkarten = (l: Lauf) => [l.kampf!.hand, l.kampf!.zug].flat()

describe('Kampf und Weg zusammen', () => {
  it('normaler Kampf: Sieg, Lohn nehmen, zurück auf den Weg, nächster Kampf mit der neuen Karte', () => {
    const r = new Reise('NORMAL')
    const deck = geladen(r.l).deck
    r.gehe('kampf')
    expect(r.l.kampf!.zustaende).toEqual({ decke: 1 })
    r.kaempfe()
    expect(r.e.map((e) => e.art)).toContain('kampfEnde')
    expect([r.l.phase, r.l.kampf, r.l.deck]).toEqual(['lohn', null, deck])
    expect(r.l.zaehler).toMatchObject({ kaempfeImAkt: 1, harte: 0, bosse: 0, reihen: 1 })
    expect(r.l.zaehler.karten).toBeGreaterThan(0)

    const knochen = r.posten('knochen')
    r.tu({ art: 'nimm', was: knochen.stelle })
    expect(r.l.knochen).toBe(60 + knochen.p.n)
    const karte = r.posten('karte')
    r.tu({ art: 'nimm', was: `${karte.stelle}:1` })
    expect(r.l.deck.at(-1)).toEqual({ nr: 11, ...karte.p.wahl[1] })
    r.tu({ art: 'weiter' })
    expect([r.l.phase, r.l.lohn, r.l.reihe]).toEqual(['weg', null, 1])

    r.gehe('kampf')
    const nrn = [...kampfkarten(r.l), ...r.l.kampf!.gegner].map((c) => c.nr)
    expect(new Set(nrn).size).toBe(nrn.length)
    expect(kampfkarten(r.l).map((c) => c.id)).toContain(karte.p.wahl[1]!.id)
    expect(r.l.kampf).toMatchObject({ runde: 1, schwung: 0, verbraucht: [], ablage: [], haken: {} })
  })

  it('harter Kampf: Das Relikt aus dem Lohn wirkt im nächsten Kampf', () => {
    // Nur ein Relikt im Topf, damit feststeht, welches kommt
    const alle = { ...RELIKTE }
    for (const id of Object.keys(RELIKTE))
      if (!['kuscheldecke', 'discokugel'].includes(id)) delete RELIKTE[id]
    try {
      stelleHeldAuf(['schnapper', 'ducken', 'wucht'])
      const r = new Reise('HART').gehe('hart').kaempfe()
      expect(r.l.zaehler).toMatchObject({ kaempfeImAkt: 1, harte: 1 })
      expect(r.posten('relikt').p.id).toBe('discokugel')
      r.tu({ art: 'nimm', was: r.posten('relikt').stelle })
        .tu({ art: 'weiter' })
        .gehe('kampf')
      expect(r.l.kampf!.schwung).toBe(5)
    } finally {
      Object.assign(RELIKTE, alle)
    }
  })

  it('Boss: volle Kraft, Bossrelikt, neuer Akt mit neuem Weg', () => {
    stelleHeldAuf(['schnapper', 'ducken', 'wucht'])
    const r = new Reise('BOSS')
    r.l.kraft = 60
    r.gehe('boss')
    const alterWeg = r.l.weg
    const kopie = geladen(r.l).weg
    r.kaempfe()
    expect([r.l.phase, r.l.kraft, r.l.lohn!.boss, r.l.akt]).toEqual(['lohn', 72, true, 1])
    const wahl = r.posten('reliktWahl')
    expect(wahl.p.wahl).toHaveLength(3)
    r.tu({ art: 'nimm', was: `${wahl.stelle}:0` }).tu({ art: 'weiter' })
    expect([r.l.phase, r.l.akt, r.l.reihe, r.l.zaehler.bosse]).toEqual(['weg', 2, 0, 1])
    expect(r.e).toEqual([{ art: 'aktBeginn', akt: 2 }])
    expect(r.l.weg).not.toEqual(kopie)
    // Im Kampf teilen sich die Zustände den Weg: Der alte darf dabei nicht verändert werden.
    expect(alterWeg).toEqual(kopie)
    r.gehe('kampf')
    expect(r.l.kampf!.puste).toBe(4)
  })

  it('Niederlage: Der Kampf bleibt stehen, nichts ist mehr erlaubt', () => {
    stelleHeldAuf(['ducken'])
    const r = new Reise('VERLOREN')
    r.l.kraft = 1
    r.gehe('boss').kaempfe()
    expect([r.l.phase, r.l.ende, erlaubt(r.l)]).toEqual(['niederlage', 'schnitter', []])
    expect(r.l.kampf).not.toBeNull()
    expect(tu(r.l, { art: 'zugEnde' }).lauf).toBe(r.l)
  })
})

it(
  'ganze Läufe über drei Akte mit zufälligen Befehlen ausserhalb des Kampfs',
  { timeout: frist(60_000) },
  () => {
    stelleHeldAuf(['wucht', 'schnapper', 'ducken', 'wucht'])
    const w = { zufall: stroeme('REISE') }
    const orte = new Set<string>()
    const enden = { sieg: 0, niederlage: 0 }
    for (let i = 0; i < 12; i++) {
      const r = new Reise(`R${i}`)
      for (let schritte = 0; !['sieg', 'niederlage'].includes(r.l.phase); schritte++) {
        if (schritte > 2000) throw new Error('Der Lauf endet nicht')
        orte.add(r.l.phase)
        if (r.l.phase === 'kampf') {
          orte.add(r.l.kampf!.art)
          r.kaempfe()
        } else r.tu(waehleAus(w, 'weg', erlaubt(r.l)))
        const nrn = r.l.deck.map((c) => c.nr)
        expect(new Set(nrn).size).toBe(nrn.length)
        expect(Math.max(...nrn)).toBeLessThan(r.l.naechsteNr)
        expect(r.l.kraft >= 0 && r.l.kraft <= r.l.maxKraft).toBe(true)
      }
      enden[r.l.phase as 'sieg' | 'niederlage']++
      if (r.l.phase === 'sieg') {
        expect(r.l).toMatchObject({ akt: 3, kampf: null, zaehler: { bosse: 3 } })
        expect(r.e.filter((e) => e.art === 'laufEnde')).toEqual([{ art: 'laufEnde', sieg: true }])
      }
    }
    expect(enden.sieg).toBeGreaterThan(0)
    for (const ort of ['weg', 'lohn', 'rast', 'stand', 'kiste', 'normal', 'hart', 'boss'])
      expect(orte).toContain(ort)
  },
)
