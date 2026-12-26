// Gaius: Standfest, Rempeln und Wucht (docs/spec-hunde.md §2)
import { describe, expect, it } from 'vitest'
import { puste, schutz, z } from '../../../src/daten/bausteine.ts'
import { vorschau } from '../../../src/sim/kampf.ts'
import { karte, probe } from './hilfe.ts'
import './proben.ts'

describe('Wucht', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 0],
    [9, 5, 4],
    [10, 5, 5],
  ])('%i Schutz ergeben %i Wucht und lassen %i Schutz', (vorher, wucht, rest) => {
    const p = probe({ held: 'gaius', hand: ['stoss'], schutz: vorher }).spiele('stoss')
    expect([p.verlust()[0], p.k.schutz]).toEqual([wucht, rest])
    expect(p.finde('rempelt')).toEqual([{ art: 'rempelt', wucht }])
  })

  it('gegen mehrere wird einmal bezahlt, alle bekommen den vollen Schaden', () => {
    const p = probe({
      held: 'gaius',
      gegner: ['puppe', 'puppe'],
      hand: ['stossAlle'],
      zug: ['ducken'],
      schutz: 20,
    })
    p.spiele('stossAlle')
    expect([p.verlust(), p.k.schutz, p.ids('hand')]).toEqual([[12, 12], 10, ['ducken']])
  })

  it('Zuschläge kosten keinen Schutz', () => {
    const p = probe({ held: 'gaius', hand: ['stoss'], schutz: 6, relikte: ['stopperP'] }).spiele('stoss')
    expect([p.verlust()[0], p.k.schutz]).toEqual([5, 3])
  })

  it('ist ein Angriff: Biss zählt, und Struppig trifft den schon halbierten Schutz', () => {
    const p = probe({ held: 'gaius', hand: ['stoss'], schutz: 6, zustaende: { biss: 2 } })
    p.g0.zustaende.struppig = 5
    p.spiele('stoss')
    expect([p.verlust()[0], p.k.schutz, p.l.kraft]).toEqual([5, 0, 70])
  })

  it('bis Zugende gratis: volle Wucht, kein Schutz weg, danach wieder normal', () => {
    const p = probe({ held: 'gaius', hand: ['stoss'], schutz: 10, zustaende: { unbeirrbarP: 1 } })
    expect(vorschau(p.l, p.nr('stoss')).gegner[0]?.kraft).toBe(5)
    p.spiele('stoss')
    expect([p.verlust()[0], p.k.schutz]).toEqual([5, 10])
    expect(p.zugEnde().k.zustaende).toEqual({})
  })

  it('wirkt die Karte zweimal, gilt die Wucht vom ersten Mal und wird einmal bezahlt', () => {
    const p = probe({
      held: 'gaius',
      hand: ['stoss'],
      schutz: 10,
      zustaende: { doppelt: 1 },
      relikte: ['halsbandP'],
    })
    p.spiele('stoss')
    expect([p.verlust()[0], p.k.schutz]).toEqual([10, 5])
    // Es bleibt ein einziger Rempler.
    expect(p.ausgeloest()).toEqual([])
  })

  it('eine Wahl mitten im Rempeln hält die Wucht fest', () => {
    const p = probe({ held: 'gaius', hand: ['waehlstoss', 'ducken', 'schnapper'], schutz: 10 })
    p.spiele('waehlstoss')
    expect([p.k.schutz, p.k.wahl?.tat]).toEqual([5, 'abwerfen'])
    p.waehle('ducken')
    expect(p.verlust()[0]).toBe(5)
    expect(p.ids('ablage')).toEqual(['ducken', 'waehlstoss'])
  })

  it('Haken nach der Wirkung: jeder zweite, und der erste je Zug', () => {
    const p = probe({
      held: 'gaius',
      hand: ['stoss', 'stoss'],
      zug: [...Array<string>(7).fill('ducken')],
      schutz: 8,
      relikte: ['halsbandP', 'stangeP'],
    })
    expect(p.spiele('stoss').ausgeloest()).toEqual(['stangeP'])
    p.spiele('stoss')
    expect(p.ausgeloest()).toEqual(['halsbandP'])
    // 8 → 4 → 2, dann kommen 4 dazu
    expect(p.k.schutz).toBe(6)
  })
})

describe('Standfest', () => {
  it('10 Schutz bleiben, der Rest verfällt; bei anderen Hunden verfällt alles', () => {
    expect(probe({ held: 'gaius', schutz: 17 }).zugEnde().k.schutz).toBe(10)
    expect(probe({ held: 'gaius', schutz: 7 }).zugEnde().k.schutz).toBe(7)
    expect(probe({ schutz: 17 }).zugEnde().k.schutz).toBe(0)
  })

  it('Zuschläge und Daunenjacke zählen zusammen, mit Kuscheldecke bleibt alles', () => {
    expect(probe({ held: 'gaius', schutz: 40, relikte: ['sandsackP'] }).zugEnde().k.schutz).toBe(15)
    expect(probe({ held: 'gaius', schutz: 40, zustaende: { decke: 1 } }).zugEnde().k.schutz).toBe(40)
  })

  it('jede Quelle von Schutz zählt für «ab»', () => {
    karte('abSchutz', [
      schutz(z(5)),
      { t: 'wenn', bed: { art: 'ab', was: 'schutz', n: 15 }, dann: [puste(z(1))] },
    ])
    const mit = (n: number) =>
      probe({ held: 'gaius', hand: ['abSchutz'], schutz: n }).spiele('abSchutz').k.puste
    expect([mit(9), mit(10)]).toEqual([2, 3])
  })
})
