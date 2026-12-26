// Yuki: Nass und Kurzschluss (docs/spec-hunde.md §4)
import { describe, expect, it } from 'vitest'
import { kurzschluss, schutz, z } from '../../../src/daten/bausteine.ts'
import { absichten, brauchtZiel, vorschau } from '../../../src/sim/kampf.ts'
import { karte, probe } from './hilfe.ts'
import './proben.ts'

const nass = (gegner: string[], stapel: number[], mehr: Parameters<typeof probe>[0] = {}) => {
  const p = probe({ held: 'yuki', gegner, ...mehr })
  p.k.gegner.forEach((g, i) => {
    if (stapel[i]) g.zustaende.nass = stapel[i]
  })
  return p
}
const stand = (p: ReturnType<typeof probe>) => p.k.gegner.map((g) => g.zustaende.nass ?? 0)

describe('Nass', () => {
  it('sinkt nie von selbst und tut allein nichts', () => {
    const p = nass(['dreier'], [3]).zugEnde()
    expect([stand(p), p.l.kraft]).toEqual([[3], 62])
  })
  it('Dickes Blech der Maschine wehrt es ab', () => {
    const p = probe({ held: 'yuki', hand: ['nassAlle'] })
    p.g0.zustaende.blech = 1
    expect(p.spiele('nassAlle').g0.zustaende).toEqual({})
  })
})

describe('Kurzschluss', () => {
  it('verbraucht das Nass am Ziel, trifft alle nassen, die anderen bleiben nass', () => {
    const p = nass(['puppe', 'puppe', 'puppe'], [1, 4, 0], { hand: ['funke'] })
    p.spiele('funke', p.g[1])
    expect([p.verlust(), stand(p)]).toEqual([
      [12, 12, 0],
      [1, 0, 0],
    ])
    expect(p.finde('kurzschluss')).toEqual([
      { art: 'kurzschluss', ziel: p.g[1]?.nr, nass: 4, getroffen: [p.g[0]?.nr, p.g[1]?.nr] },
    ])
  })

  it('trocken: nichts, auch bei anderen nicht, und kein Haken', () => {
    const p = nass(['puppe', 'puppe'], [0, 5], { hand: ['funke'], relikte: ['schaumP'] })
    p.spiele('funke', p.g[0])
    expect([p.verlust(), stand(p), p.k.schutz]).toEqual([[0, 0], [0, 5], 0])
  })

  it('ein einziger Treffer je Maschine: Biss zählt einmal, Struppig sticht einmal je Maschine', () => {
    const p = nass(['puppe', 'puppe'], [2, 1], { hand: ['funke'], zustaende: { biss: 2 } })
    for (const g of p.g) g.zustaende.struppig = 3
    p.spiele('funke', p.g[0])
    expect([p.verlust(), p.l.kraft]).toEqual([[8, 8], 66])
  })

  it('aus Haken ist er kein Angriff', () => {
    const p = nass(['puppe'], [2], { relikte: ['hakenfunke'], zustaende: { biss: 5 } })
    p.g0.zustaende.markiert = 1
    expect(p.zugEnde().verlust()).toEqual([2])
  })

  it('Zuschlag je Nass', () => {
    const p = nass(['puppe'], [3], { hand: ['funke'], relikte: ['hochspannungP'] }).spiele('funke')
    expect(p.verlust()).toEqual([12])
  })

  it.each([
    ['die Hälfte, abgerundet', 5, 'halbfunke', [], 2],
    ['Relikt', 5, 'funke', ['regentonneP'], 2],
    ['der grössere Rest, nie die Summe', 9, 'halbfunke', ['regentonneP'], 4],
    ['das Relikt ist grösser', 3, 'halbfunke', ['regentonneP'], 2],
    ['höchstens was da war', 1, 'funke', ['regentonneP'], 1],
  ])('Rest: %s', (_, vorher, id, relikte, rest) => {
    const p = nass(['puppe'], [vorher], { hand: [id], relikte: [...relikte] }).spiele(id)
    expect(stand(p)).toEqual([rest])
  })

  it('der Haken löst auf jedem nassen Ziel aus, auch wenn alles Nass bleibt', () => {
    const p = nass(['puppe'], [2], { hand: ['funke'], relikte: ['regentonneP', 'schaumP'] }).spiele('funke')
    expect([stand(p), p.k.schutz]).toEqual([[2], 4])
  })

  it('wirkt die Karte zweimal, findet der zweite nur den Rest', () => {
    const einmal = nass(['puppe'], [4], { hand: ['funke'], zustaende: { doppelt: 1 }, relikte: ['schaumP'] })
    expect([einmal.spiele('funke').verlust(), einmal.k.schutz]).toEqual([[12], 4])
    const mitRest = nass(['puppe'], [4], {
      hand: ['halbfunke'],
      zustaende: { doppelt: 1 },
      relikte: ['schaumP'],
    })
    expect([mitRest.spiele('halbfunke').verlust(), mitRest.k.schutz, stand(mitRest)]).toEqual([[12], 8, [1]])
  })

  it('an allen: Jede vorher nasse ist einmal Ziel, alle nassen nehmen jeden Treffer, der Haken kommt einmal', () => {
    const p = nass(['puppe', 'puppe', 'puppe'], [2, 0, 3], { hand: ['front'], relikte: ['schaumP'] })
    expect(brauchtZiel(p.k.hand[0]!)).toBe(false)
    p.spiele('front')
    expect([p.verlust(), stand(p), p.k.schutz]).toEqual([[10, 0, 10], [0, 0, 0], 4])
  })

  it('an allen: Ausgefallene geben ihr Nass nicht mehr her', () => {
    const p = nass(['puppe', 'klein6', 'puppe'], [3, 5, 1], { hand: ['front'] }).spiele('front')
    // 3 × 2 fällt die mittlere, danach nur noch 1 × 2
    expect(p.verlust()).toEqual([8, 6, 8])
  })

  it('fällt das Ziel zuerst, werden die übrigen trotzdem getroffen', () => {
    const p = nass(['klein6', 'puppe'], [3, 1], { hand: ['funke'] })
    p.spiele('funke', p.g[0])
    expect(p.verlust()).toEqual([6, 9])
  })

  it('gewinnt der Kurzschluss, ist der Kampf aus', () => {
    const p = nass(['klein6', 'klein6'], [3, 1], { hand: ['funke'], relikte: ['schaumP'] })
    p.spiele('funke', p.g[0])
    expect(p.l.phase).toBe('lohn')
  })

  it('öffnet der Haken eine Wahl, geht es danach weiter', () => {
    karte('funkeDann', [kurzschluss(z(3)), schutz(z(5))])
    const p = nass(['puppe'], [1], {
      hand: ['funkeDann', 'ducken', 'schnapper'],
      relikte: ['verschlusswahl'],
    })
    p.spiele('funkeDann')
    expect(p.k.schutz).toBe(0)
    expect(p.waehle('ducken').k.schutz).toBe(5)
  })

  it('die Vorschau zeigt alle Getroffenen', () => {
    const p = nass(['puppe', 'puppe', 'puppe'], [2, 0, 1], { hand: ['funke'] })
    expect(vorschau(p.l, p.nr('funke'), p.g0.nr).gegner.map((g) => g.kraft)).toEqual([6, 0, 6])
  })
})

describe('Zähler und Regeln', () => {
  it('«am Ziel» braucht ein Ziel, auch wenn die Karte alle trifft, und zählt vorher', () => {
    const p = nass(['puppe', 'puppe'], [0, 5], { hand: ['ueberschwemmungP'] })
    expect(brauchtZiel(p.k.hand[0]!)).toBe(true)
    expect(stand(p.spiele('ueberschwemmungP', p.g[1]))).toEqual([3, 8])
  })

  it('je nasse Maschine: Karten und Trefferzahl', () => {
    const p = nass(['puppe', 'puppe', 'puppe'], [1, 9, 0], {
      hand: ['wetterleuchtenP', 'naseP'],
      zug: ['ducken', 'ducken', 'ducken'],
    })
    expect(p.spiele('wetterleuchtenP').finde('angriff')).toHaveLength(4)
    expect(p.spiele('naseP').ids('hand')).toHaveLength(2)
  })

  it('nasse Maschinen schlagen schwächer zu, vor Matt gerechnet und in der Absicht angezeigt', () => {
    const p = nass(['viermal', 'viermal'], [1, 0], { relikte: ['stiefelP'] })
    expect([...absichten(p.l).values()].map((a) => a?.schaden)).toEqual([4, 5])
    p.g0.zustaende.matt = 1
    expect([...absichten(p.l).values()][0]?.schaden).toBe(3)
    delete p.g0.zustaende.matt
    expect(p.zugEnde().l.kraft).toBe(72 - 16 - 20)
  })
})
