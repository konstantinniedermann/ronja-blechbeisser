// Findet die Schleifensuche, was sie finden soll? Proben nach den billigsten Karten der Hunde (docs/spec-hunde.md §2 bis §7).
import { describe, expect, it } from 'vitest'
import {
  ausbuddeln,
  hallen,
  holen,
  je,
  kurzschluss,
  puste,
  rempeln,
  schaden,
  schutz,
  vergraben,
  z,
  ziehen,
} from '../../src/daten/bausteine.ts'
import type { Anlass, Haken, HeldId } from '../../src/sim/typen.ts'
import { karte, relikt, zustand } from '../sim/hunde/hilfe.ts'
import { ENDLOS, gratisAusloeser, hakenBegrenzt, kartenJeZug, NOTBREMSE, oft } from './schleifenhilfe.ts'

const trick = { kosten: 0, art: 'trick' } as const
karte('schubsS', [rempeln(schaden(je('wucht', 1)))], { kosten: 0 })
karte('tuerS', [rempeln(schaden(z(5)), ziehen(je('wucht', 1, 0, 5)))])
karte('flummiS', [schaden(z(2))], { kosten: 0, rueckweg: [schaden(z(2))] })
karte('bringS', [holen()], trick)
karte('summenS', [schutz(z(2))], { ...trick, echo: true })
karte('dacapoS', [hallen()], trick)
karte('spuernaseS', [vergraben(z(1), 'ablage')], trick)
karte('ausbuddelnS', [ausbuddeln()], trick)
karte('funkeS', [kurzschluss(z(1))], { kosten: 0 })
/** Unbeirrbar mit viel Schutz */
zustand('unbeirrbarS', { regeln: { remplerGratis: 1, standfestPlus: 40 } })
zustand('doppelechoS', { regeln: { echoDauer: 1 } })

const KARTE = [ziehen(z(1))]
const PUSTE = [puste(z(1))]
let nr = 0
const meiste = (held: HeldId, deck: string[], h: Haken, zustaende: Record<string, number> = {}) => {
  const relikte = [relikt(`schleife${nr++}`, [h])]
  return Math.max(...kartenJeZug(deck, true, { held, relikte, zustaende, schutz: 40 }, true))
}

describe('Was die Bauregel verbietet, läuft wirklich im Kreis', () => {
  it.each<[string, HeldId, string[], Haken, Record<string, number>?]>([
    [
      'Spürnase und Ausbuddeln, jede 3. aufgetauchte Karte',
      'tschiggi',
      ['spuernaseS', 'ausbuddelnS'],
      { wann: 'aufgetaucht', jede: 3, tu: KARTE },
    ],
    [
      'Flummi und Bring!, jeder 3. Rückweg',
      'hera',
      ['flummiS', 'bringS'],
      { wann: 'rueckweg', jede: 3, tu: KARTE },
    ],
    [
      'Tür eindrücken mit Unbeirrbar, jeder 3. Rempler gibt Puste',
      'gaius',
      ['schubsS', 'tuerS'],
      { wann: 'rempler', jede: 3, tu: PUSTE },
      { unbeirrbarS: 1 },
    ],
    [
      'Summen und Dacapo mit drei Doppelechos, jedes 3. Echo',
      'ava',
      ['summenS', 'summenS', 'dacapoS'],
      { wann: 'echo', jede: 3, tu: KARTE },
      { doppelechoS: 3 },
    ],
  ])('%s', (_, held, karten, h, zustaende) => {
    expect(meiste(held, oft(5, ...karten), h, zustaende)).toBeGreaterThanOrEqual(NOTBREMSE)
    expect(hakenBegrenzt(h)).toBe(false)
  })

  it('ohne Notbremse hört es nie auf', () => {
    const relikte = [relikt('schleifeOhne', [{ wann: 'aufgetaucht', jede: 3, tu: KARTE }])]
    const deck = oft(5, 'spuernaseS', 'ausbuddelnS')
    expect(kartenJeZug(deck, true, { held: 'tschiggi', relikte }, true, false)).toContain(ENDLOS)
  })
})

describe('Was sie erlaubt, endet', () => {
  it.each<[string, HeldId, string[], Haken, Record<string, number>?]>([
    [
      'Stirnlampe',
      'tschiggi',
      ['spuernaseS', 'ausbuddelnS'],
      { wann: 'aufgetaucht', jeZugEinmal: true, tu: KARTE },
    ],
    ['Flutlicht', 'hera', ['flummiS', 'bringS'], { wann: 'rueckweg', jeZugEinmal: true, tu: KARTE }],
    [
      'jeder 3. Rempler zieht',
      'gaius',
      ['schubsS', 'tuerS'],
      { wann: 'rempler', jede: 3, tu: KARTE },
      { unbeirrbarS: 1 },
    ],
    [
      'Metronom mit drei Doppelechos',
      'ava',
      ['summenS', 'summenS', 'dacapoS'],
      { wann: 'echo', jede: 6, tu: PUSTE },
      { doppelechoS: 3 },
    ],
    [
      'jedes 6. Echo zieht, mit drei Doppelechos',
      'ava',
      ['summenS', 'summenS', 'dacapoS'],
      { wann: 'echo', jede: 6, tu: KARTE },
      { doppelechoS: 3 },
    ],
  ])('%s', (_, held, karten, h, zustaende) => {
    expect(meiste(held, oft(5, ...karten), h, zustaende)).toBeLessThan(NOTBREMSE)
    expect(hakenBegrenzt(h)).toBe(true)
  })
})

it('Pirouette und Kurzschluss: Die Bauregel gilt nur, weil ihre Karten Puste kosten', () => {
  for (const wann of ['pirouette', 'kurzschluss'] satisfies Anlass[])
    expect(hakenBegrenzt({ wann, jede: 3, tu: PUSTE })).toBe(true)
  expect(gratisAusloeser('funkeS')).toBe(true)
  expect(gratisAusloeser('schubsS')).toBe(false)
})
