// Tschiggi: Vergraben, Ausbuddeln, Fundstücke (docs/spec-hunde.md §7)
import { describe, expect, it } from 'vitest'
import { schaden, z } from '../../../src/daten/bausteine.ts'
import { kostenVon, vorschau } from '../../../src/sim/kampf.ts'
import { karte, maschine, probe, relikt } from './hilfe.ts'
import './proben.ts'

const tsch = (o: Parameters<typeof probe>[0] = {}) => probe({ held: 'tschiggi', ...o })
const viele = (n: number) => Array<string>(n).fill('ducken')

describe('Vergraben', () => {
  it('taucht nach 2 Zügen nach dem Ziehen auf, kostet 0 und ist ein Fundstück', () => {
    const p = tsch({ hand: ['einbuddelnP', 'hieb'], zug: viele(20) }).spiele('einbuddelnP')
    expect([p.gruben(), p.ids('hand')]).toEqual([[['hieb', 2]], []])
    expect(p.zugEnde().gruben()).toEqual([['hieb', 1]])
    p.zugEnde()
    expect([p.gruben(), p.ids('hand').at(-1)]).toEqual([[], 'hieb'])
    const c = p.k.hand.at(-1)!
    expect([c.fund, kostenVon(p.l, c)]).toEqual([true, 0])
    expect(p.finde('aufgetaucht')).toHaveLength(1)
    p.spiele('hieb')
    // 5 × 1.5 und 3 × 1.5, aufgerundet
    expect([p.verlust(), p.k.schutz]).toEqual([[8], 5])
    expect(p.k.ablage.at(-1)).toEqual({ nr: c.nr, id: 'hieb', plus: false })
  })

  it('aus der Hand fragt nach der Karte, die Wahl übersteht Speichern', () => {
    const p = tsch({ hand: ['zweiBuddeln', 'hieb', 'ducken', 'schnapper'] }).spiele('zweiBuddeln')
    expect([p.k.wahl?.tat, p.k.schutz]).toEqual(['vergraben', 0])
    p.waehle('hieb', 'schnapper')
    expect([p.gruben().map(([id]) => id), p.ids('hand'), p.k.schutz]).toEqual([
      ['hieb', 'schnapper'],
      ['ducken'],
      1,
    ])
  })

  it('10 aus der Hand heisst alle und fragt nicht; aus der Ablage geht auch', () => {
    const p = tsch({ hand: ['alleVerstecken', 'russ', 'flohstich', 'hieb'] }).spiele('alleVerstecken')
    expect([p.k.wahl, p.k.gruben?.length]).toEqual([null, 3])
    const q = tsch({ hand: ['ausAblage'], ablage: ['hieb'] }).spiele('ausAblage')
    expect(q.gruben()).toEqual([['hieb', 2]])
  })

  it('im Boden wirkt nichts: Flohstich sticht nicht, Ölflecke zählen nicht, Flüchtige bleiben', () => {
    maschine('ofen', 100, { back: [{ t: 'angriff', schaden: 0, je: { zaehler: 'oelfleck', schaden: 7 } }] })
    const p = tsch({
      gegner: ['ofen'],
      hand: ['alleVerstecken', 'russ', 'flohstich', 'oelfleck'],
      zug: viele(9),
    })
    p.spiele('alleVerstecken').zugEnde()
    expect([p.l.kraft, p.k.gruben?.length]).toEqual([72, 3])
  })

  it('leerer Stapel: Vergrabenes wird nicht mitgemischt', () => {
    const p = tsch({ hand: ['einbuddelnP', 'hieb'], zug: [], ablage: ['ducken'] })
      .spiele('einbuddelnP')
      .zugEnde()
    expect([p.gruben(), p.ids('hand').sort()]).toEqual([[['hieb', 1]], ['ducken', 'einbuddelnP']])
  })

  it('volle Hand: Von selbst taucht es einen Zug später auf', () => {
    const p = tsch({ hand: ['einbuddelnP', 'hieb'], zug: viele(30) })
      .spiele('einbuddelnP')
      .zugEnde()
    p.l.relikte = [{ id: 'halbvoll', stand: 0 }]
    relikt('halbvoll', [], { kartenJeZug: 5 })
    p.zugEnde()
    expect([p.k.hand.length, p.gruben()]).toEqual([10, [['hieb', 1]]])
    p.l.relikte = []
    expect(p.zugEnde().ids('hand')).toContain('hieb')
  })

  it('ungespielt geht das Fundstück als gewöhnliche Karte in die Ablage', () => {
    const p = tsch({ hand: ['einsAus', 'einbuddelnP', 'hieb'], zug: viele(9) }).spiele('einbuddelnP')
    // nur «hieb» und «einsAus» standen zur Wahl
    p.waehle('hieb').spiele('einsAus').zugEnde()
    expect(p.k.ablage.find((c) => c.id === 'hieb')).toEqual({
      nr: expect.any(Number),
      id: 'hieb',
      plus: false,
    })
  })

  it('unspielbar bleibt unspielbar', () => {
    const p = tsch({ hand: ['einbuddelnP', 'russ'], zug: viele(20) })
      .spiele('einbuddelnP')
      .zugEnde()
      .zugEnde()
    expect(
      kostenVon(
        p.l,
        p.k.hand.find((c) => c.id === 'russ')!,
      ),
    ).toBeNull()
  })

  it('am Kampfende ist alles weg, das Deck bleibt', () => {
    const p = tsch({ hand: ['einbuddelnP', 'hieb', 'wucht'] })
    const deck = p.l.deck
    p.spiele('einbuddelnP').waehle('hieb').spiele('wucht')
    expect([p.l.phase, p.l.kampf, p.l.deck]).toEqual(['lohn', null, deck])
  })
})

describe('Ausbuddeln', () => {
  it('das älteste zuerst, als Fundstück zum normalen Preis', () => {
    const p = tsch({ hand: ['einbuddelnP', 'hieb'] }).spiele('einbuddelnP')
    p.k.hand = [
      { nr: 901, id: 'einbuddelnP', plus: false },
      { nr: 902, id: 'schnapper', plus: false },
    ]
    p.spiele('einbuddelnP')
    p.k.hand = [{ nr: 903, id: 'einsAus', plus: false }]
    p.spiele('einsAus')
    expect([p.ids('hand'), p.gruben()]).toEqual([['hieb'], [['schnapper', 2]]])
    expect([p.k.hand[0]?.fund, kostenVon(p.l, p.k.hand[0]!)]).toEqual([true, 1])
  })

  it('bei voller Hand bleibt der Rest liegen', () => {
    const p = tsch({ hand: ['alleVerstecken', 'hieb', 'hieb', 'hieb'] }).spiele('alleVerstecken')
    p.k.hand = [...viele(8), 'ausbuddelnP'].map((id, i) => ({ nr: 900 + i, id, plus: false }))
    p.spiele('ausbuddelnP')
    expect([p.k.hand.length, p.gruben()]).toEqual([10, [['hieb', 2]]])
    expect(p.finde('aufgetaucht')).toHaveLength(2)
  })

  it('Haken je Karte, sobald sie auf der Hand ist; eine Wahl hält die übrigen an', () => {
    const p = tsch({ hand: ['alleVerstecken', 'hieb', 'schnapper'], relikte: ['schaufelP'] }).spiele(
      'alleVerstecken',
    )
    p.k.hand = [{ nr: 900, id: 'ausbuddelnP', plus: false }]
    expect(p.spiele('ausbuddelnP').k.schutz).toBe(3)
    const q = tsch({ hand: ['alleVerstecken', 'hieb', 'schnapper'], relikte: ['auftauchwahl'] }).spiele(
      'alleVerstecken',
    )
    q.k.hand = ['ausbuddelnP', 'ducken'].map((id, i) => ({ nr: 900 + i, id, plus: false }))
    q.spiele('ausbuddelnP')
    expect([q.ids('hand'), q.k.gruben?.length]).toEqual([['ducken', 'hieb'], 1])
    q.waehle('ducken')
    expect([q.ids('hand'), q.k.gruben?.length]).toEqual([['hieb', 'schnapper'], 0])
    q.waehle('hieb')
    // Abgeworfen ist es kein Fundstück mehr.
    expect([q.k.ablage.find((c) => c.id === 'hieb')?.fund, q.k.rest]).toEqual([undefined, []])
  })

  it('auch von selbst Aufgetauchtes hält eine Wahl an', () => {
    const p = tsch({
      hand: ['alleVerstecken', 'hieb', 'schnapper'],
      zug: viele(20),
      relikte: ['auftauchwahl'],
    })
    p.spiele('alleVerstecken').zugEnde().zugEnde()
    expect([p.k.wahl?.tat, p.k.gruben?.length]).toEqual(['abwerfen', 1])
    p.waehle('ducken').waehle('ducken')
    expect([p.k.gruben, p.ids('hand').filter((id) => id !== 'ducken')]).toEqual([[], ['hieb', 'schnapper']])
  })

  it('zieht der Haken die Hand voll, wartet der Rest', () => {
    const p = tsch({ hand: ['alleVerstecken', 'hieb', 'hieb'], zug: viele(20), relikte: ['lampeP'] })
    p.spiele('alleVerstecken')
    p.k.hand = [...viele(8), 'ausbuddelnP'].map((id, i) => ({ nr: 900 + i, id, plus: false }))
    p.spiele('ausbuddelnP')
    expect([p.k.hand.length, p.k.gruben?.length]).toEqual([10, 1])
  })
})

describe('Vergräbt sich', () => {
  it('geht nach dem Spielen in den Boden und kommt alle 2 Züge gratis und verstärkt wieder', () => {
    const p = tsch({ hand: ['selbstP'], zug: viele(30) }).spiele('selbstP')
    expect([p.verlust(), p.gruben(), p.ids('ablage')]).toEqual([[9], [['selbstP', 2]], []])
    p.zugEnde().zugEnde().spiele('selbstP')
    // 3 × 1.5 = 5 je Treffer; die Zahl der Treffer bleibt
    expect([p.verlust(), p.gruben(), p.k.puste]).toEqual([[24], [['selbstP', 2]], 3])
  })

  it('wirkt sie zweimal, vergräbt sie sich einmal', () => {
    const p = tsch({ hand: ['selbstP'], zustaende: { doppelt: 1 } }).spiele('selbstP')
    expect([p.verlust(), p.k.gruben?.length]).toEqual([[18], 1])
  })
})

describe('Fundstück', () => {
  const fund = (id: string, relikte: string[] = []) => {
    const p = tsch({ hand: [id], relikte, zug: viele(9) })
    p.k.hand[0]!.fund = true
    return p
  }
  it('verstärkt Zustände mit eigener Erklärung, nicht Karten, Puste und Folgen', () => {
    const p = fund('bunt').spiele('bunt')
    expect([p.g0.zustaende, p.k.zustaende, p.k.hand.length, p.k.puste]).toEqual([
      { markiert: 2 },
      { biss: 2, vorrat: 1 },
      1,
      3,
    ])
  })

  it('Faktor nach den «je»-Zuschlägen und vor Biss und Markiert', () => {
    const p = fund('jeGrube')
    p.k.gruben = [{ karte: { nr: 900, id: 'ducken', plus: false }, zuege: 2 }]
    p.k.zustaende.biss = 1
    p.g0.zustaende.markiert = 1
    // (5 + 2) × 1.5 = 11, (11 + 1) × 1.5
    expect(vorschau(p.l, p.nr('jeGrube')).gegner[0]?.kraft).toBe(18)
    expect(p.spiele('jeGrube').verlust()).toEqual([18])
  })

  it('Prozentpunkte kommen dazu, ohne Rundungsfehler', () => {
    karte('zwanzig', [schaden(z(20))])
    expect(fund('zwanzig', ['kralleP']).spiele('zwanzig').verlust()).toEqual([33])
  })

  it('verkürzt gilt nur für danach Vergrabenes, frühestens nach 1 Zug', () => {
    const p = tsch({ hand: ['einbuddelnP', 'hieb'], zug: viele(20) }).spiele('einbuddelnP')
    p.l.relikte = [
      { id: 'kapselP', stand: 0 },
      { id: 'kapselP', stand: 0 },
    ]
    p.k.hand = ['einbuddelnP', 'schnapper'].map((id, i) => ({ nr: 900 + i, id, plus: false }))
    expect(p.spiele('einbuddelnP').gruben()).toEqual([
      ['hieb', 2],
      ['schnapper', 1],
    ])
    expect(p.zugEnde().ids('hand')).toContain('schnapper')
  })
})
