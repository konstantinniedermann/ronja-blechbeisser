// Hera: Bälle und Rückwege (docs/spec-hunde.md §3)
import { describe, expect, it } from 'vitest'
import { gib, schaden, z } from '../../../src/daten/bausteine.ts'
import { brauchtZiel, erlaubtKampf, kostenVon, vorschau } from '../../../src/sim/kampf.ts'
import { karte, probe } from './hilfe.ts'
import './proben.ts'

const liegend = (n: number) => Array<string>(n).fill('ball')

describe('Werfen', () => {
  it('der Ball liegt danach beim Ziel statt in der Ablage und bleibt am Zugende liegen', () => {
    const p = probe({ held: 'hera', gegner: ['puppe', 'puppe'], hand: ['ball'] })
    p.spiele('ball', p.g[1])
    expect([p.baelle(), p.ids('ablage'), p.k.baelle?.[0]?.ziel]).toEqual([['ball'], [], p.g[1]?.nr])
    expect(p.finde('ballLiegt')).toHaveLength(1)
    expect(p.zugEnde().baelle()).toEqual(['ball'])
  })

  it('braucht immer ein Ziel, auch wenn er nur Schutz gibt', () => {
    const p = probe({ held: 'hera', gegner: ['puppe', 'puppe'], hand: ['schutzball'] })
    expect(brauchtZiel(p.k.hand[0]!)).toBe(true)
    expect(erlaubtKampf(p.l).filter((b) => b.art === 'spiele')).toHaveLength(2)
  })

  it('liegende Bälle werden nicht gemischt', () => {
    const p = probe({ held: 'hera', hand: ['ball'], zug: [], ablage: ['ducken'] })
      .spiele('ball')
      .zugEnde()
    expect([p.baelle(), p.ids('hand'), p.ids('zug')]).toEqual([['ball'], ['ducken'], []])
  })

  it('zweimal wirken heisst einmal liegen', () => {
    const p = probe({ held: 'hera', hand: ['ball'], zustaende: { doppelt: 1 } }).spiele('ball')
    expect([p.verlust()[0], p.baelle()]).toEqual([10, ['ball']])
  })

  it('fällt das Ziel, liegt der Ball bei der ersten stehenden Maschine von links', () => {
    const p = probe({ held: 'hera', gegner: ['puppe', 'zwerg', 'puppe'], hand: ['ball'] })
    p.spiele('ball', p.g[1])
    expect(p.k.baelle?.[0]?.ziel).toBe(p.g[0]?.nr)
  })

  it('auch wer schon liegt, geht beim Ausfall weiter', () => {
    const p = probe({ held: 'hera', gegner: ['klein6', 'puppe'], hand: ['ball', 'schnapper'] })
    p.spiele('ball', p.g[0]).spiele('schnapper', p.g[0])
    expect(p.k.baelle?.[0]?.ziel).toBe(p.g[0]?.nr)
    expect(p.g).toHaveLength(1)
  })
})

describe('Zurückholen', () => {
  it('der älteste zuerst: Rückweg, Haken, Hand; danach kostet er wieder normal', () => {
    const p = probe({ held: 'hera', gegner: ['puppe', 'puppe'], hand: ['ball', 'doppelball', 'einenHolen'] })
    p.spiele('ball', p.g[1]).spiele('doppelball', p.g[0]).spiele('einenHolen')
    expect([p.verlust(), p.baelle(), p.ids('hand')]).toEqual([[1, 8], ['doppelball'], ['ball']])
    expect(kostenVon(p.l, p.k.hand[0]!)).toBe(1)
    expect(p.arten().filter((a) => a.startsWith('ball') || a.startsWith('karte'))).toEqual([
      'ballZurueck',
      'karteZurueck',
    ])
  })

  it('ohne Bälle geschieht nichts', () => {
    const p = probe({ held: 'hera', hand: ['alleHolen'], relikte: ['netzP'] }).spiele('alleHolen')
    expect([p.ids('hand'), p.verlust(), p.finde('ballZurueck')]).toEqual([[], [0], []])
  })

  it('ist ein Angriff, aber keine gespielte Karte', () => {
    const p = probe({ held: 'hera', hand: ['doppelball', 'alleHolen'], zustaende: { biss: 1 } })
    p.g0.zustaende.markiert = 1
    p.spiele('doppelball')
    const gespielt = p.k.gespieltImKampf
    p.g0.kraft = 100
    p.spiele('alleHolen')
    // zweimal (3 + 1) × 1.5
    expect(p.verlust()[0]).toBe(12)
    expect(p.k.gespieltImKampf).toBe(gespielt + 1)
  })

  it('verbraucht den Zuschlag des Tennisballs', () => {
    const p = probe({ held: 'hera', hand: ['schutzball', 'ball', 'alleHolen', 'schnapper'], puste: 9 })
    p.spiele('ball')
    p.k.haken = {}
    p.l.relikte = [{ id: 'tennisball', stand: 0 }]
    p.g0.kraft = 100
    p.spiele('alleHolen')
    expect(p.verlust()[0]).toBeGreaterThan(3)
    p.g0.kraft = 100
    expect(p.spiele('schnapper').verlust()[0]).toBe(6)
  })

  it('der eben gespielte Ball holt sich nicht selbst', () => {
    const p = probe({ held: 'hera', hand: ['ball', 'volltrefferP'] })
      .spiele('ball')
      .spiele('volltrefferP')
    expect([p.verlust()[0], p.baelle(), p.ids('hand')]).toEqual([5 + 9 + 3, ['volltrefferP'], ['ball']])
  })

  it('volle Hand: Der Rückweg wirkt, der Ball geht in die Ablage', () => {
    const p = probe({ held: 'hera', hand: ['ball', 'ball', 'alleHolen'], puste: 9 })
      .spiele('ball')
      .spiele('ball')
    p.k.hand.push(...Array.from({ length: 9 }, (_, i) => ({ nr: 900 + i, id: 'ducken', plus: false })))
    p.spiele('alleHolen')
    expect([p.k.hand.length, p.ids('ablage'), p.verlust()[0]]).toEqual([10, ['ball', 'alleHolen'], 16])
  })

  it('fällt das Ziel unterwegs, trifft der nächste Ball die erste stehende Maschine', () => {
    const p = probe({ held: 'hera', gegner: ['klein6', 'puppe'], hand: [...liegend(2), 'alleHolen'] })
    p.spiele('ball', p.g[0])
    p.g0.kraft = 6
    p.spiele('ball', p.g[0])
    p.g0.kraft = 2
    p.spiele('alleHolen')
    expect(p.verlust()).toEqual([6, 3])
  })

  it('gewinnt ein Rückweg, ist sofort Schluss', () => {
    const p = probe({ held: 'hera', hand: [...liegend(2), 'alleHolen'] })
      .spiele('ball')
      .spiele('ball')
    p.g0.kraft = 3
    p.spiele('alleHolen')
    expect([p.l.phase, p.finde('ballZurueck').length]).toEqual(['lohn', 1])
    expect(p.l.kampf).toBeNull()
  })

  it('Kreuzfeuer: Alle Rückwege wirken und lösen Haken aus, die Bälle bleiben', () => {
    const p = probe({ held: 'hera', hand: [...liegend(3), 'kreuzfeuerP'], relikte: ['netzP'] })
    p.spiele('ball').spiele('ball').spiele('ball').spiele('kreuzfeuerP')
    expect([p.verlust()[0], p.baelle().length, p.k.schutz, p.ids('hand')]).toEqual([24, 3, 3, []])
  })

  it('Zuschlag je Treffer im Rückweg, nicht beim Wurf', () => {
    const p = probe({ held: 'hera', hand: ['doppelball', 'alleHolen'], relikte: ['wurfarmP'] })
    expect(p.spiele('doppelball').verlust()[0]).toBe(1)
    expect(p.spiele('alleHolen').verlust()[0]).toBe(11)
  })

  it('öffnen Rückweg oder Haken eine Wahl, wartet der Rest', () => {
    const p = probe({
      held: 'hera',
      hand: ['wahlball', 'ball', 'alleHolen', 'ducken', 'schnapper'],
      relikte: ['wahlrelikt'],
    })
    p.spiele('wahlball').spiele('ball').spiele('alleHolen')
    expect([p.verlust()[0], p.ids('hand')]).toEqual([6, ['ducken', 'schnapper']])
    p.waehle('ducken')
    // Rückweg fertig (2), Haken wirft die letzte Handkarte ab, dann der zweite Ball mit seinem Haken
    expect([p.verlust()[0], p.baelle()]).toEqual([11, []])
    expect([...p.ids('hand'), ...p.ids('ablage')].sort()).toEqual([
      'alleHolen',
      'ball',
      'ducken',
      'schnapper',
      'wahlball',
    ])
    expect(p.k.rest).toEqual([])
  })
})

describe('Zähler', () => {
  it('je liegender Ball und je Handkarte, ohne die gespielte', () => {
    const p = probe({ held: 'hera', hand: ['ball', 'ball', 'jeBall'] })
      .spiele('ball')
      .spiele('ball')
    p.g0.kraft = 100
    expect(p.spiele('jeBall').verlust()[0]).toBe(8)
    expect(
      probe({ hand: ['jeHandkarte', 'ducken', 'ducken'] })
        .spiele('jeHandkarte')
        .verlust()[0],
    ).toBe(4)
  })

  it('Rabatt nur für Bälle, nie unter 0, bis Zugende', () => {
    const p = probe({ held: 'hera', hand: ['ball', 'ducken'], zustaende: { rabattP: 2 } })
    expect(p.k.hand.map((c) => kostenVon(p.l, c))).toEqual([0, 1])
    expect(p.zugEnde().k.zustaende).toEqual({})
  })

  it('die Vorschau rechnet alle Rückwege ein', () => {
    const p = probe({ held: 'hera', gegner: ['puppe', 'puppe'], hand: ['ball', 'ball', 'alleHolen'] })
    p.spiele('ball', p.g[0]).spiele('ball', p.g[1])
    expect(vorschau(p.l, p.nr('alleHolen')).gegner.map((g) => g.kraft)).toEqual([3, 3])
  })

  it('erster Rückweg je Zug zieht eine Karte', () => {
    const p = probe({
      held: 'hera',
      hand: [...liegend(2), 'alleHolen'],
      zug: ['ducken', 'ducken'],
      relikte: ['flutlichtP'],
    })
    p.spiele('ball').spiele('ball').spiele('alleHolen')
    expect(p.ids('hand').sort()).toEqual(['ball', 'ball', 'ducken'])
  })
  it('ein Zustand mit Erklärung am Rückweg kommt an', () => {
    karte('klettballP', [schaden(z(1))], { rueckweg: [gib('matt', z(1), 'eins')] })
    const p = probe({ held: 'hera', hand: ['klettballP', 'alleHolen'] })
      .spiele('klettballP')
      .spiele('alleHolen')
    expect(p.g0.zustaende).toEqual({ matt: 1 })
  })
})
