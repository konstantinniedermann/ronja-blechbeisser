// Yuki: Sollzahlen und Proben (docs/spec-hunde.md §4). Was für alle Hunde gilt, prüft pruefung.ts.
import { describe, expect, it } from 'vitest'
import { brauchtZiel, vorschau } from '../../../src/sim/kampf.ts'
import { karte } from '../../../src/daten/index.ts'
import { probe } from '../../sim/hunde/hilfe.ts'
import { pruefeHund } from './pruefung.ts'

/** Kampf mit so viel Nass je Maschine, von links */
function yuki(stapel: number[], o: Parameters<typeof probe>[0] = {}) {
  const p = probe({ held: 'yuki', gegner: stapel.map(() => 'puppe'), puste: 9, ...o })
  p.k.gegner.forEach((g, i) => {
    g.kraft = g.maxKraft = 1000
    if (stapel[i]) g.zustaende.nass = stapel[i]
    else delete g.zustaende.nass
  })
  return p
}
type P = ReturnType<typeof yuki>
const nass = (p: P) => p.k.gegner.map((g) => g.zustaende.nass ?? 0)
const kurz = ['funkenschlag', 'funkenschlag', 'funkenschlag']

pruefeHund('yuki', {
  karten: { start: 4, klein: 11, mittel: 10, selten: 5 },
  relikte: { start: 1, klein: 1, mittel: 2, selten: 2 },
  leckerli: 1,
  pakete: { unterStrom: 150, dauerregen: 500 },
  deck: { nassePfote: 4, abschuetteln: 4, funkenschlag: 1, pfuetze: 1 },
  relikteImKampf: {
    giesskanne: () => {
      const p = probe({ held: 'yuki', gegner: ['puppe', 'puppe'], relikte: ['giesskanne'] })
      expect(nass(p)).toEqual([2, 2])
    },
    badeente: () => {
      const p = yuki([0, 0], { relikte: ['badeente'], hand: Array<string>(5).fill('ducken') })
      for (let i = 0; i < 4; i++) p.spiele('ducken')
      expect(nass(p)).toEqual([0, 0])
      expect(nass(p.spiele('ducken'))).toEqual([2, 2])
    },
    gummistiefel: () => {
      const verlust = (stapel: number, relikte: string[]) => {
        const p = yuki([stapel], { gegner: ['viermal'], relikte })
        return 72 - p.zugEnde().l.kraft
      }
      expect([verlust(1, ['gummistiefel']), verlust(0, ['gummistiefel']), verlust(1, [])]).toEqual([
        16, 20, 20,
      ])
    },
    kupferdraht: () => {
      const p = yuki([3, 0], { relikte: ['kupferdraht'], hand: kurz })
      expect(nass(p.spiele('funkenschlag', p.g[1]))).toEqual([3, 0])
      expect(nass(p.spiele('funkenschlag', p.g[0]))).toEqual([1, 1])
    },
    blitzableiter: () => {
      const p = yuki([1, 1, 1], { relikte: ['blitzableiter'], hand: kurz })
      p.spiele('funkenschlag', p.g[0]).spiele('funkenschlag', p.g[1])
      expect(p.k.puste).toBe(7)
      expect(p.spiele('funkenschlag', p.g[2]).k.puste).toBe(7)
    },
    regentonne: () => {
      const p = yuki([5, 1], { relikte: ['regentonne'], hand: kurz })
      expect(nass(p.spiele('funkenschlag', p.g[0]))).toEqual([2, 1])
      expect(nass(p.spiele('funkenschlag', p.g[1]))).toEqual([2, 1])
    },
  },
})

describe('Karten mit eigener Regel', () => {
  /** Spielt die Karte auf die Maschine an der Stelle, normal oder mit «+» */
  const spiele = (name: string, stapel: number[], ziel = 0, o: Parameters<typeof probe>[0] = {}) => {
    const p = yuki(stapel, { hand: [name, 'ducken'], zug: Array<string>(9).fill('ducken'), ...o })
    const c = p.k.hand[0]!
    return p.spiele(c.id, brauchtZiel(c) ? p.g[ziel] : undefined)
  }

  it.each([
    ['funkenschlag', [4, 1, 0], [12, 12, 0], [0, 1, 0]],
    ['funkenschlag+', [4, 1, 0], [16, 16, 0], [0, 1, 0]],
    ['funkenschlag', [0, 5, 0], [0, 0, 0], [0, 5, 0]],
    ['kabelsalat', [4, 1, 0], [10, 4, 0], [0, 1, 0]],
    ['kabelsalat+', [4, 1, 0], [15, 8, 0], [0, 1, 0]],
    ['volleLadung', [4, 1, 0], [20, 20, 0], [0, 1, 0]],
    ['ueberspannung', [5, 1, 0], [10, 10, 0], [2, 1, 0]],
    ['gewitterfront', [2, 0, 3], [10, 0, 10], [0, 0, 0]],
    ['nassforsch', [5, 1, 0], [9, 0, 0], [5, 1, 0]],
    ['nassePfote', [1, 0, 0], [4, 0, 0], [3, 0, 0]],
    ['reinspringen', [1, 0, 0], [5, 5, 5], [2, 1, 1]],
    ['donnerwetter', [8, 0, 0], [30, 0, 0], [8, 0, 0]],
    ['donnerwetter+', [8, 0, 0], [40, 0, 0], [8, 0, 0]],
    ['donnerwetter', [7, 0, 0], [0, 0, 0], [12, 0, 0]],
    ['ueberschwemmung', [5, 1, 0], [0, 0, 0], [8, 4, 3]],
    ['ueberschwemmung+', [5, 1, 0], [0, 0, 0], [9, 5, 4]],
  ])('%s auf %j: Schaden %j, danach Nass %j', (name, vorher, schaden, nachher) => {
    const p = spiele(name, vorher)
    expect([p.verlust(), nass(p)]).toEqual([schaden, nachher])
  })

  it.each([
    ['trockenschuetteln', [1, 9, 0], 8],
    ['trockenschuetteln+', [1, 9, 0], 12],
    ['aufwischen', [5, 0, 0], 8],
    ['einseifen', [0, 0, 0], 6],
  ])('%s auf %j: %d Schutz', (name, stapel, schutz) => expect(spiele(name, stapel).k.schutz).toBe(schutz))

  it('Nasse Nase zieht je nasse Maschine', () => {
    expect(
      [
        [0, 0, 0],
        [1, 0, 0],
        [1, 2, 3],
      ].map((s) => spiele('nasseNase', s).k.hand.length),
    ).toEqual([1, 2, 4])
  })

  it('Nasser Lappen und Rutschpartie wirken nur am nassen Ziel zusätzlich', () => {
    const am = (name: string, z: string) => [[1], [0]].map((s) => spiele(name, s).g0.zustaende[z] ?? 0)
    expect([am('nasserLappen', 'markiert'), am('rutschpartie', 'matt')]).toEqual([
      [1, 0],
      [1, 0],
    ])
  })

  it('Wetterleuchten trifft zweimal je nasse Maschine, trocken nie', () => {
    const treffer = [
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 1],
    ].map((s) => spiele('wetterleuchten', s).finde('angriff').length)
    expect(treffer).toEqual([0, 2, 6])
  })

  it('Regentanz gibt erst ab drei nassen Maschinen Puste, gezählt nach dem Regen', () => {
    const puste = (n: number) => spiele('regentanz', Array<number>(n).fill(0)).k.puste
    expect([puste(2), puste(3)]).toEqual([8, 10])
    expect(karte('regentanz', true).verbraucht).toBe(true)
  })

  it('Vollbad heilt über Erholung und ist verbraucht, Seifenblase gibt Dickes Blech', () => {
    const bad = spiele('vollbad', [0, 0])
    expect([bad.k.zustaende.erholung, nass(bad), bad.ids('verbraucht')]).toEqual([3, [2, 2], ['vollbad']])
    const blase = spiele('seifenblase+', [0, 0])
    expect([blase.k.zustaende.blech, nass(blase)]).toEqual([1, [5, 0]])
  })
})

describe('Talente', () => {
  it('Undicht: jeder dritte Trick, Angriffe zählen nicht', () => {
    const p = yuki([0, 0], { hand: ['undicht+', 'ducken', 'schnapper', 'ducken', 'ducken'] })
    p.spiele('undicht').spiele('ducken').spiele('schnapper', p.g0).spiele('ducken')
    expect(nass(p)).toEqual([0, 0])
    expect(nass(p.spiele('ducken'))).toEqual([3, 3])
  })

  it('Schaumbad: Schutz je Kurzschluss, bei Gewitterfront einmal, trocken nie; mehrere stapeln sich', () => {
    const p = yuki([2, 2], { hand: ['schaumbad', 'schaumbad+', 'gewitterfront', 'funkenschlag'] })
    p.spiele('schaumbad').spiele('schaumbad').spiele('gewitterfront')
    expect(p.k.schutz).toBe(10)
    expect(p.spiele('funkenschlag', p.g0).k.schutz).toBe(10)
  })

  it('Glatt und Gummistiefel zählen zusammen', () => {
    const p = yuki([1], { gegner: ['viermal'], hand: ['glatt+'], relikte: ['gummistiefel'] })
    expect(p.spiele('glatt').zugEnde().l.kraft).toBe(72 - 4 * 2)
  })

  it('Hochspannung: je Nass 1 mehr, auch am Rest der Nassen', () => {
    const p = yuki([3, 1], { hand: ['hochspannung', 'funkenschlag'] })
    expect(p.spiele('hochspannung').spiele('funkenschlag', p.g0).verlust()).toEqual([12, 12])
  })

  it.each([
    [['ueberschaeumen'], 6],
    [['ueberschaeumen+'], 8],
    [['ueberschaeumen', 'ueberschaeumen+'], 14],
  ])('Überschäumen %j: %d Schutz bei zwei nassen Maschinen', (hand, schutz) => {
    const p = yuki([1, 4, 0], { hand })
    while (p.k.hand.length) p.spiele('ueberschaeumen')
    p.zugEnde()
    expect(p.finde('schutz').find((e) => e.wer === 'held')?.n).toBe(schutz)
  })
})

it('Vorschau: Wen ein Kurzschluss trifft und wie stark, stimmt mit der Wirkung überein', () => {
  for (const name of ['funkenschlag', 'kabelsalat+', 'volleLadung', 'ueberspannung', 'gewitterfront'])
    for (const ziel of [0, 1, 2]) {
      const p = yuki([4, 1, 0], {
        hand: [name],
        relikte: ['kupferdraht', 'regentonne'],
        zustaende: { biss: 2 },
      })
      const c = p.k.hand[0]!
      const g = brauchtZiel(c) ? p.g[ziel] : undefined
      const v = vorschau(p.l, c.nr, g?.nr).gegner.map((x) => x.kraft)
      expect(p.spiele(c.id, g).verlust(), `${name} auf ${ziel}`).toEqual(v)
    }
})

it('Badesalz: 4 Nass an alle, auch auf vorhandenes, und ein Kurzschluss rechnet damit', () => {
  const p = yuki([3, 0, 1], { leckerli: ['badesalz'], hand: ['funkenschlag'] })
  expect(p.tu({ art: 'leckerli', platz: 0 })).toBe(true)
  expect([nass(p), p.verlust(), p.l.leckerli[0]]).toEqual([[7, 4, 5], [0, 0, 0], null])
  const v = vorschau(p.l, p.k.hand[0]!.nr, p.g[1]!.nr).gegner.map((x) => x.kraft)
  expect(v.every((n) => n > 0)).toBe(true)
  expect(p.spiele('funkenschlag', p.g[1]).verlust()).toEqual(v)
})
