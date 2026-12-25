import { describe, expect, it } from 'vitest'
import * as zufall from '../../src/sim/zufall.ts'
import { ERWARTET, probe, SEED } from '../fixtures/zufall.ts'

const { ganz, gewichtet, mische, neuerSeed, stroeme, waehleAus, wuerfel } = zufall
const neu = (seed = 'TEST') => ({ zufall: stroeme(seed) })
const mal = <T>(n: number, tu: () => T) => Array.from({ length: n }, tu)

describe('Ströme', () => {
  it('liefern die festgeschriebene Folge', () => {
    expect(probe(zufall, SEED)).toEqual(ERWARTET)
  })

  it('beginnen verschieden, je Seed und je Strom', () => {
    const werte = ['A', 'B', 'AB', 'BA', ''].flatMap((s) => Object.values(stroeme(s)))
    expect(new Set(werte).size).toBe(20)
  })

  it('unterscheiden bei eingetippten Seeds weder Gross und Klein noch Leerzeichen am Rand', () => {
    expect(stroeme(' knp4t7x ')).toEqual(stroeme('KNP4T7X'))
  })

  it('stören einander nicht', () => {
    const a = neu()
    const b = neu()
    mal(50, () => wuerfel(b, 'kampf'))
    expect(mal(5, () => wuerfel(a, 'lohn'))).toEqual(mal(5, () => wuerfel(b, 'lohn')))
  })

  it('gehen nach Speichern und Laden gleich weiter', () => {
    const a = neu()
    mal(7, () => wuerfel(a, 'weg'))
    const b = JSON.parse(JSON.stringify(a)) as typeof a
    expect(mal(20, () => wuerfel(a, 'weg'))).toEqual(mal(20, () => wuerfel(b, 'weg')))
    for (const n of Object.values(a.zufall)) expect(n).toBe(n >>> 0)
  })
})

describe('Würfeln', () => {
  it('bleibt in [0, 1) und ist gleichmässig', () => {
    const l = neu()
    const faecher = new Array<number>(10).fill(0)
    for (const w of mal(100_000, () => wuerfel(l, 'weg'))) {
      expect(w >= 0 && w < 1).toBe(true)
      faecher[Math.floor(w * 10)]!++
    }
    for (const n of faecher) expect(Math.abs(n - 10_000)).toBeLessThan(500)
  })

  it('ganz: beide Grenzen kommen vor, nichts ausserhalb', () => {
    const l = neu()
    expect(new Set(mal(500, () => ganz(l, 'kampf', -2, 2)))).toEqual(new Set([-2, -1, 0, 1, 2]))
    expect(ganz(l, 'kampf', 5, 5)).toBe(5)
  })

  it('waehleAus: jeder Eintrag kommt vor, eine leere Liste ist ein Fehler', () => {
    const l = neu()
    expect(new Set(mal(200, () => waehleAus(l, 'orte', ['a', 'b', 'c'])))).toEqual(new Set(['a', 'b', 'c']))
    expect(() => waehleAus(l, 'orte', [])).toThrow('leere Liste')
  })

  it('gewichtet: nach Anteil, nie ein Eintrag ohne Gewicht', () => {
    const l = neu()
    const eintraege = [
      { id: 'nie', gewicht: 0 },
      { id: 'oft', gewicht: 90 },
      { id: 'selten', gewicht: 10 },
      { id: 'auch nie', gewicht: 0 },
    ]
    const ids = mal(10_000, () => gewichtet(l, 'lohn', eintraege).id)
    expect(new Set(ids)).toEqual(new Set(['oft', 'selten']))
    expect(Math.abs(ids.filter((i) => i === 'selten').length - 1000)).toBeLessThan(150)
    expect(() => gewichtet(l, 'lohn', [{ gewicht: 0 }])).toThrow('ohne Gewicht')
  })

  it('mische: neue Liste mit denselben Einträgen, jeder kommt an jede Stelle', () => {
    const l = neu()
    const liste = [1, 2, 3, 4]
    const vorn = new Set<number>()
    const hinten = new Set<number>()
    for (let i = 0; i < 100; i++) {
      const g = mische(l, 'kampf', liste)
      expect([...g].sort()).toEqual([1, 2, 3, 4])
      vorn.add(g[0]!)
      hinten.add(g[3]!)
    }
    expect(liste).toEqual([1, 2, 3, 4])
    expect([vorn.size, hinten.size]).toEqual([4, 4])
    expect(mische(l, 'kampf', [])).toEqual([])
  })
})

describe('neuerSeed', () => {
  it('ist kurz und ohne verwechselbare Zeichen', () => {
    const l = neu()
    const seeds = mal(5000, () => neuerSeed(wuerfel(l, 'weg')))
    for (const s of seeds) expect(s).toMatch(/^[CDFHJKMNPQRTWXY34679]{7}$/)
    expect(new Set(seeds).size).toBeGreaterThan(4980)
  })

  it('nimmt nur Zahlen in [0, 1)', () => {
    for (const n of [-0.1, 1, 12345, NaN]) expect(() => neuerSeed(n)).toThrow(RangeError)
  })
})
