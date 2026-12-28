// Seltenheit sichtbar: Jede Karte und jedes Relikt trägt die Klasse seiner Stufe, und jede Stufe hat ihren Rahmen.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { karte, KARTEN, RELIKTE } from '../../src/daten/index.ts'
import { kartenklassen } from '../../src/ui/karte.ts'
import { reliktrahmen } from '../../src/ui/relikt.ts'
import { KARTE, RELIKTTEXT } from '../../src/ui/texte.ts'

const css = readFileSync(new URL('../../src/ui/stil/karte.css', import.meta.url), 'utf8')
const regel = (klasse: string) => new RegExp(`\\.${klasse}[,\\s][^}]*--metall:`).test(css)

describe('Karten', () => {
  it('tragen Art und Seltenheit als Klasse, ausgebaut nur mit «+»', () => {
    for (const { id } of Object.values(KARTEN))
      for (const plus of [false, true]) {
        const d = karte(id, plus)
        const klassen = kartenklassen(d, { id, plus }, 'klein').split(' ')
        expect(klassen).toContain(`art-${d.art}`)
        expect(klassen.filter((k) => k.startsWith('selten-'))).toEqual([`selten-${d.selten}`])
        expect(klassen.includes('ausgebaut')).toBe(plus)
      }
  })
  it('jede Seltenheit über Start hat einen eigenen Rahmen, jede ein Wort', () => {
    for (const selten of new Set(Object.values(KARTEN).map((d) => d.selten))) {
      expect(KARTE.selten[selten]).toBeTruthy()
      if (selten !== 'start') expect(regel(`selten-${selten}`), selten).toBe(true)
    }
  })
})

describe('Relikte', () => {
  it('jede Stufe hat Rahmen und Wort, auch die Ware vom Marktstand', () => {
    for (const stufe of new Set(['stand', 'ereignis', ...Object.values(RELIKTE).map((d) => d.stufe)])) {
      expect(RELIKTTEXT[stufe as keyof typeof RELIKTTEXT], stufe).toBeTruthy()
      if (stufe !== 'start') expect(regel(`stufe-${stufe}`), stufe).toBe(true)
    }
  })
  it('die Klasse entsteht allein aus der Stufe', () => {
    for (const d of Object.values(RELIKTE)) expect(reliktrahmen(d)).toBe(`reliktrahmen stufe-${d.stufe}`)
  })
})
