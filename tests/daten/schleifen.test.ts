// Kein Deck darf mit begrenzter Puste unbegrenzt viele Karten spielen.
import { describe, expect, it } from 'vitest'
import { KARTEN, LECKERLI, RELIKTE, ZUSTAENDE } from '../../src/daten/index.ts'
import type { Aufbau } from '../sim/hilfe-kampf.ts'
import { frist } from '../../tools/grenzen.ts'
import { gemeinsame } from './herkunft.ts'
import {
  bringt,
  def,
  gratisNachschub,
  hakenBegrenzt,
  kartenJeZug,
  laeuftWeiter,
  NOTBREMSE,
  oft,
  pusteKommtWieder,
  treibt,
} from './schleifenhilfe.ts'

const formen = gemeinsame(KARTEN).flatMap((k) => [k.id, `${k.id}+`])

describe('Bauregeln', () => {
  it('was Karten bringt und wiederkommt, kostet Puste, auch mit Megafon', () => {
    for (const name of formen) expect(gratisNachschub(name), name).toBe(false)
  })

  it('was Puste bringt oder Karten verbilligt, kommt nicht wieder', () => {
    for (const name of formen) expect(pusteKommtWieder(name), name).toBe(false)
  })

  it('Haken mit Puste oder Karten: einmal je Zug, zu festen Zeiten, oder nur nach bezahlten Pirouetten', () => {
    for (const d of [...gemeinsame(RELIKTE), ...gemeinsame(ZUSTAENDE)])
      for (const h of d.haken ?? []) expect(hakenBegrenzt(h), d.id).toBe(true)
    for (const name of formen)
      if (bringt(def(name).tu, (b) => b.t === 'entladen')) expect(def(name).kosten, name).toBeGreaterThan(0)
    for (const l of gemeinsame(LECKERLI)) expect(l.tu.length).toBeGreaterThan(0)
  })
})

describe('Kleine Decks', () => {
  it.each([
    ['Schwanzjagd', oft(6, 'schwanzjagd')],
    ['Schwanzjagd mit Pfotenhieb', oft(5, 'schwanzjagd+', 'pfotenhieb')],
    ['Freudentanz mit Anlauf', oft(4, 'freudentanz+', 'anlauf+')],
    ['Freudentanz mit Schwanzjagd', oft(4, 'freudentanz+', 'schwanzjagd+')],
    ['Schnüffeln', oft(6, 'schnueffeln+')],
    ['Schnüffeln mit Pfotenhieb', oft(4, 'schnueffeln+', 'pfotenhieb')],
  ])('%s läuft nicht im Kreis', (_, deck) => {
    for (const zuerst of [true, false])
      expect(kartenJeZug(deck, zuerst).filter((n) => n > 25).length).toBeLessThanOrEqual(1)
  })

  it('Ruf: Ava+ mit Freudentanz+, Anlauf+ und sechs Relikten läuft nicht im Kreis', () => {
    const relikte = ['megafon', 'trillerpfeife', 'adressbuch', 'windrad', 'batterie', 'kette']
    for (const zuerst of [true, false]) {
      const n = kartenJeZug(oft(4, 'rufAva+', 'freudentanz+', 'anlauf+'), zuerst, { relikte })
      // 5 Puste und die Trillerpfeife erlauben rund 32 Karten je Zug, auch ohne Ava. Mehr darf es nicht werden.
      expect(Math.max(...n), n.join(' ')).toBeLessThan(40)
    }
  })

  // Alles, was nichts kostet (Rufkarten: mit Megafon) oder Karten und Puste bringt
  const pool = formen.filter(treibt)

  // Unter halber Kraft geben manche Karten Puste statt Karten.
  it.each([72, 20])(
    'Suche mit %i Kraft: in zehn Zügen höchstens einmal mehr als 25 Karten in einem Zug',
    { timeout: frist(120_000) },
    (kraft) => {
      expect(pool.length).toBeGreaterThan(15)
      const schlimm: string[] = []
      for (let a = 0; a < pool.length; a++)
        for (let b = a; b < pool.length; b++)
          for (let c = b; c < pool.length; c++) {
            const deck = oft(4, pool[a]!, pool[b]!, pool[c]!)
            const n = kartenJeZug(deck, true, { kraft })
            if (n.filter((x) => x > 25).length > 1) schlimm.push(`${deck.join()}: ${n.join(' ')}`)
          }
      expect(schlimm).toEqual([])
    },
  )

  it.each([72, 20])(
    'mit %i Kraft, allen passenden Relikten und Talenten: höchstens ein Zug erreicht die Notbremse, und er endet von selbst',
    { timeout: frist(120_000) },
    (kraft) => {
      const o: Aufbau = {
        kraft,
        relikte: [
          'trillerpfeife',
          'adressbuch',
          'windrad',
          'megafon',
          'discokugel',
          'thermosflasche',
          'batterie',
          'baustrahler',
          'wanderrucksack',
          'fotokopie',
          'klapperkiste',
        ],
        zustaende: { dauerdreher: 1, leitwoelfin: 5, nichtZuBremsen: 1 },
      }
      const schlimm: string[] = []
      for (let a = 0; a < pool.length; a++)
        for (let b = a; b < pool.length; b++)
          for (const zuerst of [true, false]) {
            const n = laeuftWeiter(oft(5, pool[a]!, pool[b]!), zuerst, o)
            if (n) schlimm.push(`${pool[a]}, ${pool[b]}: ${n}`)
          }
      // Alle Dreier dauern zu lange. Diese beiden treiben am stärksten.
      for (const c of ['freudentanz+', 'letzteReserve+'])
        for (let a = 0; a < pool.length; a++)
          for (let b = a; b < pool.length; b++) {
            const n = laeuftWeiter(oft(4, pool[a]!, pool[b]!, c), true, o)
            if (n) schlimm.push(`${pool[a]}, ${pool[b]}, ${c}: ${n}`)
          }
      expect(schlimm).toEqual([])
      // Die Ausnahme kommt wirklich vor, sonst prüfte das nichts.
      const einmal = kartenJeZug(oft(4, 'anlauf', 'anlauf+', 'freudentanz+'), true, o)
      expect(einmal.filter((n) => n >= NOTBREMSE)).toHaveLength(1)
    },
  )
})
