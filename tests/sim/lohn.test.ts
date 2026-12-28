import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KARTEN, LECKERLI, RELIKTE } from '../../src/daten/index.ts'
import { tu } from '../../src/sim/lauf.ts'
import type { Lauf, LohnPosten } from '../../src/sim/typen.ts'
import { lauf, probeInhalt, siege } from '../fixtures/orte.ts'

vi.mock('../../src/sim/kampf.ts', () => import('../fixtures/kampf-attrappe.ts'))
beforeEach(probeInhalt)
afterEach(() => vi.restoreAllMocks())

const posten = <A extends LohnPosten['art']>(l: Lauf, art: A) =>
  l.lohn?.posten.find((p) => p?.art === art) as Extract<LohnPosten, { art: A }> | undefined
const viele = (n: number, f: (l: Lauf) => void) => {
  for (let i = 0; i < n; i++) f(lauf(`L${i}`))
}

describe('Lohn', () => {
  it('normaler Kampf: 10 bis 20 Knochen, 3 verschiedene Karten, kein Relikt', () => {
    const knochen = new Set<number>()
    viele(400, (l) => {
      siege(l, 'normal')
      expect([l.phase, l.kampf, l.lohn!.boss]).toEqual(['lohn', null, false])
      knochen.add(posten(l, 'knochen')!.n)
      const ids = posten(l, 'karte')!.wahl.map((k) => k.id)
      expect(new Set(ids).size).toBe(3)
      for (const id of ids) {
        expect(KARTEN[id]).toMatchObject({ held: 'ronja' })
        expect(KARTEN[id]!.selten).not.toBe('start')
        expect(id).not.toBe('gesperrt')
      }
      expect(posten(l, 'relikt')).toBeUndefined()
      expect(l.zaehler).toMatchObject({ kaempfeImAkt: 1, harte: 0, bosse: 0 })
    })
    expect([Math.min(...knochen), Math.max(...knochen)]).toEqual([10, 20])
  })

  it('harter Kampf: 25 bis 35 Knochen und ein Relikt, 55/35/10', () => {
    const stufen: Record<string, number> = {}
    viele(2000, (l) => {
      siege(l, 'hart')
      const n = posten(l, 'knochen')!.n
      expect(n >= 25 && n <= 35).toBe(true)
      const id = posten(l, 'relikt')!.id
      expect(['gesperrtR', 'fremdR']).not.toContain(id)
      stufen[RELIKTE[id]!.stufe] = (stufen[RELIKTE[id]!.stufe] ?? 0) + 1 / 20
      expect(l.zaehler.harte).toBe(1)
    })
    for (const [s, n] of Object.entries({ klein: 55, mittel: 35, selten: 10 }))
      expect(Math.abs(stufen[s]! - n)).toBeLessThan(4)
  })

  it('Pakete öffnen Karten und Relikte', () => {
    const gefunden = new Set<string>()
    for (let i = 0; i < 1500; i++) {
      const l = lauf(`P${i}`, { frei: ['gesperrt', 'gesperrtR'] })
      siege(l, 'hart')
      for (const k of posten(l, 'karte')!.wahl) gefunden.add(k.id)
      gefunden.add(posten(l, 'relikt')!.id)
    }
    expect(gefunden).toContain('gesperrt')
    expect(gefunden).toContain('gesperrtR')
    expect(gefunden).not.toContain('fremdR')
  })

  it('Seltenheit 62/34/4; die Chance steigt je Karte um 1 und fällt mit einer seltenen zurück', () => {
    const zahl: Record<string, number> = {}
    viele(3000, (l) => {
      siege(l, 'normal')
      const s = posten(l, 'karte')!.wahl.map((k) => KARTEN[k.id]!.selten)
      zahl[s[0]!] = (zahl[s[0]!] ?? 0) + 1 / 30
      expect(l.seltenPlus).toBe(2 - s.lastIndexOf('selten'))
    })
    for (const [s, n] of Object.entries({ klein: 62, mittel: 34, selten: 4 }))
      expect(Math.abs(zahl[s]! - n)).toBeLessThan(3)
    const l = lauf()
    l.seltenPlus = 96
    siege(l, 'normal')
    expect(KARTEN[posten(l, 'karte')!.wahl[0]!.id]!.selten).toBe('selten')
  })

  it('ohne erreichbare seltene Karten steigt nichts und kleine bleiben häufig', () => {
    for (const k of Object.values(KARTEN)) if (k.selten === 'selten') delete KARTEN[k.id]
    let klein = 0
    viele(100, (l) => {
      // Zuschlag aus der Zeit, als es noch seltene gab
      l.seltenPlus = 50
      for (let i = 0; i < 20; i++) {
        siege(l, 'normal')
        if (KARTEN[posten(l, 'karte')!.wahl[0]!.id]!.selten === 'klein') klein += 1 / 20
      }
      expect(l.seltenPlus).toBe(50)
    })
    // 62 zu 34 ohne die seltenen
    expect(Math.abs(klein - 64.6)).toBeLessThan(4)
  })

  it('ausgebaute Karten: Akt 1 nie, Akt 2 20 %, Akt 3 35 %', () => {
    for (const [akt, soll] of [
      [1, 0],
      [2, 20],
      [3, 35],
    ] as const) {
      let plus = 0
      viele(1000, (l) => {
        l.akt = akt
        siege(l, 'normal')
        plus += posten(l, 'karte')!.wahl.filter((k) => k.plus).length / 30
      })
      expect(Math.abs(plus - soll)).toBeLessThan(akt === 1 ? 0.001 : 3)
    }
  })

  it('ab Stufe 7 ist nach Kämpfen keine Karte schon ausgebaut', () => {
    for (const [stufe, mitPlus] of [
      [6, true],
      [7, false],
      [10, false],
    ] as const)
      for (const art of ['normal', 'hart', 'boss'] as const) {
        let plus = 0
        for (let i = 0; i < 100; i++) {
          const l = lauf(`S${i}`, { stufe })
          l.akt = 2
          siege(l, art)
          plus += posten(l, 'karte')!.wahl.filter((k) => k.plus).length
        }
        expect(plus > 0, `${stufe} ${art}`).toBe(mitPlus)
      }
  })

  it('Leckerli mit 40 %, danach 10 weniger, sonst 10 mehr, nie fremde', () => {
    let kam = 0
    viele(2000, (l) => {
      expect(l.leckerliChance).toBe(40)
      siege(l, 'normal')
      const p = posten(l, 'leckerli')
      if (p) kam++
      expect(l.leckerliChance).toBe(p ? 30 : 50)
      expect(p?.id).not.toBe('fremdL')
    })
    expect(Math.abs(kam / 20 - 40)).toBeLessThan(4)
  })

  it('Relikte kommen nie doppelt, danach 25 Knochen', () => {
    const l = lauf()
    const ids: string[] = []
    for (let i = 0; i < 27; i++) {
      siege(l, 'hart')
      ids.push(posten(l, 'relikt')!.id)
    }
    expect(new Set(ids).size).toBe(27)
    siege(l, 'hart')
    expect(posten(l, 'relikt')).toBeUndefined()
    expect(l.lohn!.posten).toContainEqual({ art: 'knochen', n: 25 })
  })

  it('Relikte vom Marktstand kommen in keinem Lohn vor, auch nicht, wenn sonst keines mehr da ist', () => {
    for (const art of ['hart', 'boss'] as const) {
      const l = lauf()
      for (let i = 0; i < 40; i++) {
        siege(l, art)
        for (const p of l.lohn!.posten) {
          const ids = p?.art === 'relikt' ? [p.id] : p?.art === 'reliktWahl' ? p.wahl : []
          for (const id of ids) expect(RELIKTE[id]!.stufe).not.toBe('stand')
        }
      }
    }
  })

  it('leere Töpfe geben weniger Karten statt eines Absturzes', () => {
    for (const id of Object.keys(KARTEN)) if (id !== 'start' && id !== 'klein0') delete KARTEN[id]
    for (const id of Object.keys(LECKERLI)) delete LECKERLI[id]
    for (const art of ['normal', 'boss'] as const) {
      const l = lauf()
      l.leckerliChance = 100
      siege(l, art)
      expect(posten(l, 'karte')!.wahl.map((k) => k.id)).toEqual(['klein0'])
      expect(posten(l, 'leckerli')).toBeUndefined()
    }
    delete KARTEN.klein0
    const l = lauf()
    siege(l, 'normal')
    expect(posten(l, 'karte')).toBeUndefined()
  })

  it('Relikte verändern den Lohn: mehr Knochen, Kraft, keine Knochen', () => {
    RELIKTE.beutel = { id: 'beutel', name: 'B', stufe: 'klein', regeln: { knochenNachKampf: 8 } }
    RELIKTE.napf = { id: 'napf', name: 'N', stufe: 'klein', regeln: { heilenNachKampf: 4 } }
    RELIKTE.magnet = { id: 'magnet', name: 'M', stufe: 'boss', regeln: { keineKnochen: 1 } }
    const ohne = lauf()
    siege(ohne, 'normal')
    const l = lauf()
    l.relikte.push({ id: 'beutel', stand: 0 }, { id: 'napf', stand: 0 })
    l.kraft = 70
    const e = siege(l, 'normal')
    expect(posten(l, 'knochen')!.n).toBe(posten(ohne, 'knochen')!.n + 8)
    expect(l.kraft).toBe(72)
    expect(e).toContainEqual({ art: 'heilen', wer: 'held', n: 2 })
    l.relikte.push({ id: 'magnet', stand: 0 })
    for (const art of ['normal', 'hart', 'boss'] as const) {
      siege(l, art)
      expect(posten(l, 'knochen')).toBeUndefined()
    }
  })
})

describe('Boss', () => {
  it('100 Knochen, 3 seltene Karten, 3 Bossrelikte, volle Kraft, danach der nächste Akt', () => {
    let l = lauf()
    Object.assign(l, { kraft: 5, reihe: 10, spalte: 2 })
    l.gesehen.gruppen = ['l10']
    siege(l, 'boss')
    expect(l).toMatchObject({ phase: 'lohn', kraft: 72, akt: 1, lohn: { boss: true } })
    expect(posten(l, 'knochen')!.n).toBe(100)
    expect(posten(l, 'karte')!.wahl.map((k) => KARTEN[k.id]!.selten)).toEqual(['selten', 'selten', 'selten'])
    const wahl = posten(l, 'reliktWahl')!.wahl
    expect(new Set(wahl).size).toBe(3)
    const i = l.lohn!.posten.findIndex((p) => p?.art === 'reliktWahl')
    expect(tu(l, { art: 'nimm', was: `${i}` }).lauf).toBe(l)
    l = tu(l, { art: 'nimm', was: `${i}:1` }).lauf
    expect(l.relikte.at(-1)).toEqual({ id: wahl[1], stand: 0 })
    const alt = l.weg
    const { lauf: n, ereignisse } = tu(l, { art: 'weiter' })
    expect(n).toMatchObject({ akt: 2, reihe: 0, phase: 'weg', lohn: null })
    // Nur der neue Boss, die Gruppen aus Akt 1 sind vergessen
    expect(n.gesehen.gruppen).toEqual([n.weg.boss])
    expect(n.zaehler).toMatchObject({ bosse: 1, kaempfeImAkt: 0 })
    expect(n.weg).not.toEqual(alt)
    expect(ereignisse).toContainEqual({ art: 'aktBeginn', akt: 2 })
    siege(n, 'boss')
    expect(posten(n, 'reliktWahl')!.wahl).toHaveLength(3)
    expect(posten(n, 'reliktWahl')!.wahl).not.toContain(wahl[1])
  })

  it('nach Akt 3 ist der Lauf gewonnen, ohne Lohn', () => {
    const l = lauf()
    l.akt = 3
    const e = siege(l, 'boss')
    expect(l).toMatchObject({ phase: 'sieg', lohn: null, kampf: null, zaehler: { bosse: 1 } })
    expect(e).toContainEqual({ art: 'laufEnde', sieg: true })
  })
})
