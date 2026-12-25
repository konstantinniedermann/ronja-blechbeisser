import { beforeAll, describe, expect, it, vi } from 'vitest'
import { GRUPPEN } from '../../src/daten/index.ts'
import type { Kampfart, Knoten, Ortsart, Weg } from '../../src/sim/typen.ts'
import { baueWeg, waehleGruppe } from '../../src/sim/weg.ts'
import { lauf, probeInhalt } from '../fixtures/orte.ts'

vi.mock('../../src/sim/kampf.ts', () => import('../fixtures/kampf-attrappe.ts'))
beforeAll(probeInhalt)

const ANZAHL = 1000
function karten(akt: number, stufe = 0): Weg[] {
  return Array.from({ length: ANZAHL }, (_, i) => {
    const l = lauf(`${akt}-${i}`, { stufe })
    l.akt = akt
    return baueWeg(l)
  })
}
const finde = (w: Weg, reihe: number, spalte: number) =>
  w.knoten.find((k) => k.reihe === reihe && k.spalte === spalte)
const folger = (w: Weg, k: Knoten) => k.nach.map((s) => finde(w, k.reihe + 1, s)!)
/** Gibt es einen Weg bis zum Boss, der nur über erlaubte Knoten führt? */
function kommtDurch(w: Weg, darf: (k: Knoten) => boolean): boolean {
  const weiter = (k: Knoten): boolean => darf(k) && (k.art === 'boss' || folger(w, k).some(weiter))
  return w.knoten.filter((k) => k.reihe === 1).some(weiter)
}
function anteile(wege: Weg[]): Record<string, number> {
  const frei = wege.flatMap((w) => w.knoten.filter((k) => ![1, 5, 9, 10].includes(k.reihe)))
  const zahl: Record<string, number> = {}
  for (const k of frei) zahl[k.art] = (zahl[k.art] ?? 0) + 100 / frei.length
  return zahl
}

describe.each([1, 2, 3])('Wegkarten in Akt %i', (akt) => {
  const wege: Weg[] = []
  beforeAll(() => void wege.push(...karten(akt)))

  it('haben 9 Reihen und den Boss, jeder Knoten ist erreichbar und führt weiter', () => {
    for (const w of wege) {
      for (let r = 1; r <= 10; r++) expect(w.knoten.some((k) => k.reihe === r)).toBe(true)
      expect(w.knoten.filter((k) => k.reihe === 10).map((k) => k.art)).toEqual(['boss'])
      const stellen = w.knoten.map((k) => `${k.reihe}:${k.spalte}`)
      expect(new Set(stellen).size).toBe(stellen.length)
      const ziele = new Set(w.knoten.flatMap((k) => k.nach.map((s) => `${k.reihe + 1}:${s}`)))
      for (const k of w.knoten) {
        expect(k.spalte >= 0 && k.spalte <= 4).toBe(true)
        if (k.reihe > 1) expect(ziele.has(`${k.reihe}:${k.spalte}`)).toBe(true)
        if (k.reihe < 10) expect(k.nach.length).toBeGreaterThan(0)
        expect(folger(w, k).every(Boolean)).toBe(true)
      }
      expect(GRUPPEN[w.boss]).toMatchObject({ akt, art: 'boss' })
    }
  })

  it('haben keine Kreuzungen und verzweigen sich', () => {
    let verzweigt = 0
    for (const w of wege) {
      if (w.knoten.some((k) => k.nach.length > 1)) verzweigt++
      for (const a of w.knoten)
        for (const b of w.knoten)
          if (a.reihe === b.reihe && a.spalte < b.spalte)
            expect(Math.max(...a.nach)).toBeLessThanOrEqual(Math.min(...b.nach))
    }
    expect(verzweigt).toBe(ANZAHL)
  })

  it('halten die Regeln für Orte ein', () => {
    const fest: Record<number, Ortsart> = { 1: 'kampf', 5: 'kiste', 9: 'rast', 10: 'boss' }
    for (const w of wege) {
      for (const k of w.knoten) {
        if (fest[k.reihe]) expect(k.art).toBe(fest[k.reihe])
        if (k.art === 'hart' || k.art === 'rast') expect(k.reihe).toBeGreaterThanOrEqual(4)
        if (k.reihe === 8) expect(k.art).not.toBe('rast')
        if (k.art !== 'kampf' && k.art !== 'spur') for (const n of folger(w, k)) expect(n.art).not.toBe(k.art)
      }
      expect(w.knoten.some((k) => k.art === 'stand')).toBe(true)
      expect(kommtDurch(w, (k) => k.art !== 'hart')).toBe(true)
    }
  })

  it('treffen die Anteile', () => {
    const a = anteile(wege)
    const soll = { kampf: 45, spur: 22, hart: 14, rast: 12, stand: 7 }
    for (const [art, n] of Object.entries(soll)) expect(Math.abs(a[art]! - n), art).toBeLessThan(2)
  })
})

it('ab Stufe 1 gibt es mehr harte Kämpfe, immer noch mit einem Weg ohne', () => {
  const wege = karten(1, 1)
  expect(Math.abs(anteile(wege).hart! - 22)).toBeLessThan(2)
  for (const w of wege) expect(kommtDurch(w, (k) => k.art !== 'hart')).toBe(true)
})

it('gleicher Seed gibt den gleichen Weg, auch nach Speichern und Laden', () => {
  const a = lauf('X')
  const b = JSON.parse(JSON.stringify(a)) as typeof a
  expect(lauf('X')).toEqual(a)
  expect(baueWeg(b)).toEqual(baueWeg(a))
})

describe('Gruppen', () => {
  const zieh = (n: number, art: Kampfart, kaempfe: number, seed = 'G') => {
    const l = lauf(seed)
    l.zaehler.kaempfeImAkt = kaempfe
    return Array.from({ length: n }, () => waehleGruppe(l, art))
  }
  it('sind in den ersten drei Kämpfen leicht, danach nicht mehr', () => {
    expect(zieh(3, 'normal', 2).every((g) => GRUPPEN[g]!.leicht)).toBe(true)
    expect(zieh(8, 'normal', 3).some((g) => GRUPPEN[g]!.leicht)).toBe(false)
  })
  it('kommen erst wieder, wenn alle dran waren, und nie zweimal nacheinander', () => {
    for (let s = 0; s < 100; s++) {
      const g = zieh(12, 'normal', 3, `g${s}`)
      expect(new Set(g.slice(0, 4)).size).toBe(4)
      for (let i = 1; i < g.length; i++) expect(g[i]).not.toBe(g[i - 1])
    }
  })
  it('weichen aus, wenn es keine passenden gibt', () => {
    const l = lauf()
    l.akt = 4
    expect(() => waehleGruppe(l, 'normal')).toThrow('Akt 4')
    GRUPPEN.einzig = { id: 'einzig', akt: 4, art: 'normal', maschinen: [] }
    expect([waehleGruppe(l, 'normal'), waehleGruppe(l, 'normal')]).toEqual(['einzig', 'einzig'])
    delete GRUPPEN.einzig
  })
})
