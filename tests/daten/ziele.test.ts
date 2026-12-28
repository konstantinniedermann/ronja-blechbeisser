import { expect, it } from 'vitest'
import { imBand, spielraum, zielwert } from '../../src/daten/ziele.ts'

it('Zielwerte an den Stützen, dazwischen eine gerade Linie', () => {
  const normal = (akt: number) => [1, 4, 8].map((r) => zielwert(akt, r, 'normal'))
  const hart = (akt: number) => [4, 8].map((r) => zielwert(akt, r, 'hart'))
  expect([1, 2, 3].map(normal)).toEqual([
    [5, 12, 18],
    [14, 20, 26],
    [22, 28, 34],
  ])
  expect([1, 2, 3].map(hart)).toEqual([
    [24, 32],
    [34, 42],
    [42, 50],
  ])
  expect([1, 2, 3].map((akt) => zielwert(akt, 10, 'boss'))).toEqual([45, 50, 65])
  expect(zielwert(1, 6, 'normal')).toBe(15)
  expect(zielwert(2, 2, 'normal')).toBe(16)
  expect(zielwert(3, 5, 'hart')).toBe(44)
})

it('ausserhalb der Stützen gilt der Rand, einen vierten Akt gibt es nicht', () => {
  expect([zielwert(1, 0, 'normal'), zielwert(1, 9, 'normal'), zielwert(1, 2, 'hart')]).toEqual([5, 18, 24])
  expect(() => zielwert(4, 1, 'normal')).toThrow('Akt 4')
})

it('das Band: 15 % des Zielwerts, mindestens 2 Punkte, Rand eingeschlossen', () => {
  expect([5, 12, 20, 50].map(spielraum)).toEqual([2, 2, 3, 7.5])
  expect([2.9, 3, 7, 7.1].map((w) => imBand(w, 5))).toEqual([false, true, true, false])
  expect([16.9, 17, 23, 23.1].map((w) => imBand(w, 20))).toEqual([false, true, true, false])
})
