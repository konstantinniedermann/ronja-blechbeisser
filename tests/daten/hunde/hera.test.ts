// Hera: Sollzahlen und Proben (docs/spec-hunde.md §3). Was für alle Hunde gilt, prüft pruefung.ts.
import { describe, expect, it } from 'vitest'
import { karte, KARTEN } from '../../../src/daten/index.ts'
import { alsText, kartentext, rueckwegtext } from '../../../src/daten/kartentext.ts'
import { istBall } from '../../../src/sim/kartenart.ts'
import { kostenVon, vorschau } from '../../../src/sim/kampf.ts'
import { type Hundeprobe, probe } from '../../sim/hunde/hilfe.ts'
import type { Aufbau } from '../../sim/hilfe-kampf.ts'
import { pruefeHund } from './pruefung.ts'

/** Hera gegen Maschinen, die viel aushalten. `liegt`: Bälle vor den Maschinen, der älteste zuerst. */
function hera({ liegt = [], ...o }: Aufbau & { liegt?: [id: string, bei: number][] }): Hundeprobe {
  const p = probe({ held: 'hera', puste: 9, zug: Array<string>(8).fill('ducken'), ...o })
  for (const g of p.k.gegner) g.kraft = g.maxKraft = 500
  if (liegt.length)
    p.k.baelle = liegt.map(([id, bei]) => ({
      karte: { nr: p.k.naechsteNr++, id: id.replace('+', ''), plus: id.endsWith('+') },
      ziel: p.g[bei]!.nr,
    }))
  return p
}
const gelb = (n: number, bei = 0) => Array.from({ length: n }, (): [string, number] => ['gelberBall', bei])
const voll = (n: number) => Array<string>(n).fill('ducken')
const ZWEI = ['puppe', 'puppe']

pruefeHund('hera', {
  karten: { start: 4, klein: 11, mittel: 10, selten: 5 },
  relikte: { start: 1, klein: 1, mittel: 2, selten: 2 },
  leckerli: 1,
  pakete: { nochEinmal: 150, allesVoll: 500 },
  deck: { gelberBall: 3, wegducken: 4, hinterherhechten: 1, bring: 2 },
  relikteImKampf: {
    ballnetz: () => {
      const p = hera({ hand: ['bring'], relikte: ['ballnetz'], liegt: gelb(4) }).spiele('bring')
      expect([p.k.schutz, p.l.relikte[0]?.stand]).toEqual([3, 1])
    },
    wurfarm: () => {
      const p = hera({ hand: ['gelberBall', 'bring'], relikte: ['wurfarm'] }).spiele('gelberBall')
      expect(p.verlust()).toEqual([6])
      expect(p.spiele('bring').verlust()).toEqual([6 + 6])
    },
    ballkiste: () => {
      const schutz = (n: number) => {
        const p = hera({ hand: [], relikte: ['ballkiste'], liegt: gelb(n) }).zugEnde()
        return p
          .finde('schutz')
          .filter((e) => e.wer === 'held')
          .map((e) => e.n)
      }
      expect([schutz(2), schutz(3)]).toEqual([[], [6]])
    },
    backentasche: () => {
      const schutz = (n: number) => {
        const p = hera({ hand: voll(n), relikte: ['backentasche'] }).zugEnde()
        return p
          .finde('schutz')
          .filter((e) => e.wer === 'held')
          .map((e) => e.n)
      }
      expect([schutz(3), schutz(4)]).toEqual([[], [4]])
    },
    flutlicht: () => {
      const p = hera({ hand: ['bring', 'dribbeln'], relikte: ['flutlicht'], liegt: gelb(3) })
      p.spiele('dribbeln').spiele('bring')
      expect(p.ids('hand').filter((id) => id === 'ducken')).toHaveLength(2)
    },
    ersatzball: () => {
      const biss = (n: number) =>
        hera({ hand: ['bring'], relikte: ['ersatzball'], liegt: gelb(n) }).spiele('bring').k.zustaende.biss ??
        0
      expect([5, 6, 8].map(biss)).toEqual([0, 1, 1])
    },
  },
})

describe('Bälle mit eigenem Rückweg', () => {
  it.each([
    ['gelberBall', 6, 4],
    ['gelberBall+', 8, 5],
    ['flummi', 2, 2],
    ['flummi+', 4, 3],
    ['medizinball', 12, 8],
    ['medizinball+', 15, 10],
    ['gummiball', 6, 6],
    ['gummiball+', 8, 8],
  ])('%s: %i beim Wurf, %i auf dem Rückweg', (name, wurf, rueckweg) => {
    const p = hera({ gegner: ZWEI, hand: [name, 'bring'] })
    p.spiele(name.replace('+', ''), p.g[1])
    expect([p.verlust(), p.baelle(), p.ids('ablage')]).toEqual([[0, wurf], [name.replace('+', '')], []])
    p.spiele('bring')
    expect([p.verlust(), p.baelle(), p.ids('hand')]).toEqual([
      [0, wurf + rueckweg],
      [],
      [name.replace('+', '')],
    ])
  })

  it('Igelball gibt auf dem Rückweg Schutz, kein Schaden', () => {
    const p = hera({
      hand: ['bring'],
      liegt: [
        ['igelball', 0],
        ['igelball+', 0],
      ],
    }).spiele('bring')
    expect([p.k.schutz, p.verlust()]).toEqual([4 + 6, [0]])
  })

  it('Klettball macht hin und zurück Matt', () => {
    const p = hera({ hand: ['klettball', 'bring'] }).spiele('klettball')
    expect(p.g0.zustaende).toEqual({ matt: 1 })
    expect(p.spiele('bring').g0.zustaende).toEqual({ matt: 2 })
  })

  it('Leuchtball: Der Rückweg trifft das markierte Ziel härter', () => {
    const p = hera({ hand: ['leuchtball', 'bring'] }).spiele('leuchtball')
    expect(p.verlust()).toEqual([3])
    expect(p.spiele('bring').verlust()).toEqual([3 + 9])
  })

  it('Strandball trifft beim Wurf eine, auf dem Rückweg alle', () => {
    const p = hera({ gegner: ZWEI, hand: ['strandball', 'bring'] })
    p.spiele('strandball', p.g[0]).spiele('bring')
    expect(p.verlust()).toEqual([9 + 6, 6])
  })

  it('Goldener Ball gibt Biss, der nächste Rückweg nutzt ihn schon', () => {
    const p = hera({
      hand: ['bring'],
      liegt: [
        ['goldenerBall', 0],
        ['gelberBall', 0],
      ],
    }).spiele('bring')
    expect([p.verlust(), p.k.zustaende]).toEqual([[7 + 5], { biss: 1 }])
  })
})

describe('Der Text des Rückwegs nennt, was er tut', () => {
  const baelle = Object.values(KARTEN).filter((d) => d.held === 'hera' && istBall(d))
  const faelle = baelle.flatMap(({ id }) =>
    [id, `${id}+`].flatMap((name) =>
      [false, true].flatMap((tennisball) =>
        ['vor', 'nach'].map((wann) => [name, tennisball ? 'mit' : 'ohne', wann] as const),
      ),
    ),
  )
  it('alle Bälle sind dabei', () => expect(baelle.length).toBeGreaterThanOrEqual(9))

  it.each(faelle)('%s, %s Tennisball, geworfen %s dem ersten Angriff', (name, tennisball, wann) => {
    const id = name.replace('+', '')
    const p = hera({
      gegner: ZWEI,
      hand: ['schnapper', name, 'bring'],
      relikte: tennisball === 'mit' ? ['tennisball'] : [],
    })
    if (wann === 'nach') p.spiele('schnapper', p.g[1])
    const ball = p.k.hand.find((c) => c.id === id)!
    const rueckweg = (l?: typeof p.l) =>
      kartentext(ball, ball.plus, l, p.g0.nr)
        .map(alsText)
        .find((t) => t.startsWith('Rückweg: '))
    const aufDerHand = rueckweg(p.l)
    p.spiele(id, p.g0)
    const liegend = alsText(rueckwegtext(ball, p.l, p.g0.nr))
    // Nur der Leuchtball ändert mit dem Wurf selbst, was sein Rückweg macht: Er markiert das Ziel.
    expect(aufDerHand).toBe(id === 'leuchtball' ? rueckweg() : liegend)

    const vorher = { verlust: p.verlust(), schutz: p.k.schutz, matt: p.g0.zustaende.matt ?? 0 }
    p.spiele('bring')
    const zahl = (muster: RegExp) => Number(muster.exec(liegend)?.[1] ?? 0)
    const schaden = zahl(/(\d+) Schaden/) * (zahl(/(\d+)× /) || 1)
    expect({
      verlust: p.verlust().map((n, i) => n - vorher.verlust[i]!),
      schutz: p.k.schutz - vorher.schutz,
      matt: (p.g0.zustaende.matt ?? 0) - vorher.matt,
      biss: p.k.zustaende.biss ?? 0,
    }).toEqual({
      verlust: [schaden, liegend.includes('an alle') ? schaden : 0],
      schutz: zahl(/(\d+) Schutz/),
      matt: zahl(/(\d+) Matt/),
      biss: zahl(/(\d+) Biss/),
    })
    expect(liegend).toMatch(/\d/)
  })
})

describe('Holen', () => {
  it.each([
    ['dribbeln', 1],
    ['einsammeln', 1],
    ['bring', 3],
    ['volltreffer', 3],
    ['spielstunde', 3],
  ])('%s holt %i von 3 Bällen, den ältesten zuerst', (name, n) => {
    const liegt: [string, number][] = [
      ['flummi', 0],
      ['gelberBall', 0],
      ['gelberBall', 0],
    ]
    const p = hera({ hand: [name], liegt })
    p.spiele(name)
    expect(p.baelle()).toEqual(liegt.slice(n).map(([id]) => id))
    expect(p.ids('hand').filter((id) => id !== 'ducken')).toEqual(liegt.slice(0, n).map(([id]) => id))
  })

  it('Frechdachs holt erst nach dem Abwerfen, ausgebaut zwei', () => {
    for (const [name, n] of [
      ['frechdachs', 1],
      ['frechdachs+', 2],
    ] as const) {
      const p = hera({ hand: [name, 'ducken', 'schnapper'], liegt: gelb(3) }).spiele('frechdachs')
      expect(p.baelle()).toHaveLength(3)
      p.waehle('ducken')
      expect([p.baelle().length, p.ids('hand').length]).toEqual([3 - n, 1 + n])
    }
  })

  it('Frechdachs ohne andere Handkarte holt trotzdem', () => {
    expect(
      hera({ hand: ['frechdachs'], liegt: gelb(1) })
        .spiele('frechdachs')
        .ids('hand'),
    ).toEqual(['gelberBall'])
  })

  it('Volltreffer trifft zuerst selbst, dann die Rückwege', () => {
    const p = hera({ hand: ['volltreffer'], liegt: gelb(2) }).spiele('volltreffer')
    expect(p.finde('schaden').map((e) => e.kraft)).toEqual([9, 4, 4])
  })

  it('Kreuzfeuer lässt alles liegen und zählt fürs Ballnetz', () => {
    const p = hera({
      gegner: ZWEI,
      hand: ['kreuzfeuer'],
      relikte: ['ballnetz'],
      liegt: [...gelb(2), ...gelb(1, 1)],
    })
    p.spiele('kreuzfeuer')
    expect([p.verlust(), p.baelle().length, p.k.schutz, p.ids('hand')]).toEqual([[8, 4], 3, 3, []])
  })

  it('Spielstunde macht Bälle für diesen Zug billiger und ist verbraucht', () => {
    const p = hera({ hand: ['spielstunde', 'medizinball', 'flummi', 'ducken'], liegt: gelb(1) })
    p.spiele('spielstunde')
    expect(p.k.hand.map((c) => [c.id, kostenVon(p.l, c)])).toEqual([
      ['medizinball', 1],
      ['flummi', 0],
      ['ducken', 1],
      ['gelberBall', 0],
    ])
    expect(p.ids('verbraucht')).toEqual(['spielstunde'])
    expect(p.zugEnde().k.zustaende).toEqual({})
  })

  it('Apportierholz holt alle und zieht eine Karte', () => {
    const p = hera({ hand: [], leckerli: ['apportierholz'], liegt: gelb(2) })
    expect(p.tu({ art: 'leckerli', platz: 0 })).toBe(true)
    expect([p.verlust(), p.ids('hand')]).toEqual([[8], ['gelberBall', 'gelberBall', 'ducken']])
  })
})

describe('Bälle liegen lassen', () => {
  it('Hinterherhechten und Stolperfalle zählen liegende Bälle', () => {
    const p = hera({ gegner: ZWEI, hand: ['hinterherhechten', 'stolperfalle'], liegt: gelb(3) })
    expect(p.spiele('hinterherhechten', p.g[1]).verlust()).toEqual([0, 6 + 6])
    expect(p.spiele('stolperfalle').verlust()).toEqual([7, 12 + 7])
  })

  it('Slalom zieht ab 2 Bällen, Bällebad markiert ab 3', () => {
    const hand = (n: number) =>
      hera({ hand: ['slalom'], liegt: gelb(n) })
        .spiele('slalom')
        .ids('hand').length
    expect([hand(1), hand(2)]).toEqual([0, 1])
    const bad = (n: number) => hera({ hand: ['baellebad+'], liegt: gelb(n) }).spiele('baellebad').g0.zustaende
    expect([bad(2), bad(3)]).toEqual([{ matt: 1 }, { matt: 1, markiert: 2 }])
  })

  it('Überall Bälle: Puste je 2 Bälle, abgerundet', () => {
    const puste = (name: string, n: number) => {
      const p = hera({ hand: [name], puste: 1, liegt: gelb(n) }).spiele('ueberallBaelle')
      expect(p.ids('verbraucht')).toEqual(['ueberallBaelle'])
      return p.k.puste
    }
    expect([puste('ueberallBaelle', 1), puste('ueberallBaelle', 5), puste('ueberallBaelle+', 5)]).toEqual([
      1, 3, 5,
    ])
  })

  it('Ballbesitz und Siebzehn Bälle zählen am Zugende, normal und ausgebaut', () => {
    const ende = (name: string) => {
      const p = hera({ gegner: ZWEI, hand: [name], liegt: gelb(3) })
      p.spiele(name.replace('+', '')).zugEnde()
      return [
        p
          .finde('schutz')
          .filter((e) => e.wer === 'held')
          .map((e) => e.n),
        p.verlust(),
      ]
    }
    expect(ende('ballbesitz')).toEqual([[3], [0, 0]])
    expect(ende('ballbesitz+')).toEqual([[6], [0, 0]])
    expect(ende('siebzehnBaelle')).toEqual([[], [9, 9]])
    expect(ende('siebzehnBaelle+')).toEqual([[], [12, 12]])
  })

  it('ohne Ball oder mit leerer Hand trifft das Zugende niemanden, auch nicht mit 0', () => {
    for (const name of [
      'ballbesitz',
      'siebzehnBaelle',
      'siebzehnBaelle+',
      'hamsterbacken',
      'hamsterbacken+',
    ]) {
      const p = hera({ gegner: ZWEI, hand: [name] })
        .spiele(name.replace('+', ''))
        .zugEnde()
      expect([name, p.finde('schaden').filter((e) => e.wer !== 'held')]).toEqual([name, []])
    }
  })

  it('zwei gleiche Talente wirken doppelt, normal und ausgebaut nebeneinander', () => {
    const p = hera({ hand: ['siebzehnBaelle', 'siebzehnBaelle', 'siebzehnBaelle+'], liegt: gelb(3) })
    p.spiele('siebzehnBaelle').spiele('siebzehnBaelle').spiele('siebzehnBaelle')
    expect(p.zugEnde().verlust()).toEqual([2 * 9 + 12])
    const q = hera({ hand: ['ballbesitz', 'ballbesitz'], liegt: gelb(3) })
    q.spiele('ballbesitz').spiele('ballbesitz').zugEnde()
    expect(
      q
        .finde('schutz')
        .filter((e) => e.wer === 'held')
        .map((e) => e.n),
    ).toEqual([6])
    const r = hera({ hand: ['hamsterbacken', 'hamsterbacken', 'ducken'] })
    expect(r.spiele('hamsterbacken').spiele('hamsterbacken').zugEnde().verlust()).toEqual([2])
  })

  it('Warmgespielt wirkt je Treffer und nur auf Rückwege mit Schaden', () => {
    const p = hera({ hand: ['warmgespielt+', 'gummiball', 'bring'], liegt: [['igelball', 0]] })
    p.spiele('warmgespielt').spiele('gummiball')
    expect(p.verlust()).toEqual([6])
    expect([p.spiele('bring').verlust(), p.k.schutz]).toEqual([[6 + 12], 4])
  })
})

describe('Volle Schnauze', () => {
  it('Wegducken zählt sich selbst nicht mit', () => {
    const schutz = (n: number) => hera({ hand: ['wegducken', ...voll(n)] }).spiele('wegducken').k.schutz
    expect([schutz(3), schutz(4)]).toEqual([6, 8])
  })

  it('Maul voll und Grosse Klappe je Handkarte', () => {
    const p = hera({ gegner: ZWEI, hand: ['maulVoll', 'grosseKlappe', ...voll(3)] })
    expect(p.spiele('maulVoll', p.g[0]).verlust()).toEqual([8, 0])
    expect(p.spiele('grosseKlappe').verlust()).toEqual([8 + 15, 15])
  })

  it('Spurt und Hopser ab 6 Handkarten', () => {
    const spurt = (n: number) => hera({ hand: ['spurt', ...voll(n)] }).spiele('spurt').k.schutz
    expect([spurt(5), spurt(6)]).toEqual([0, 5])
    const hopser = (n: number) => hera({ hand: ['hopser', ...voll(n)] }).spiele('hopser').g0.zustaende
    expect([hopser(5), hopser(6)]).toEqual([{}, { matt: 1 }])
  })

  it('Hamsterbacken zählt die Hand, bevor sie abgelegt wird', () => {
    const p = hera({ gegner: ZWEI, hand: ['hamsterbacken', ...voll(4)] })
      .spiele('hamsterbacken')
      .zugEnde()
    expect(p.verlust()).toEqual([4, 4])
  })
})

it('zehn Bälle auf einmal: Die Vorschau stimmt, jeder Rückweg trifft', () => {
  const p = hera({ gegner: ZWEI, hand: ['bring'], liegt: [...gelb(6), ...gelb(4, 1)] })
  const soll = vorschau(p.l, p.nr('bring')).gegner.map((g) => g.kraft)
  p.spiele('bring')
  expect([p.verlust(), soll]).toEqual([
    [24, 16],
    [24, 16],
  ])
  expect(p.ids('hand')).toHaveLength(10)
})

it('der Ball des Startdecks heisst, wie er aussieht: Im Bild ist er rot und weiss', () => {
  expect(karte('gelberBall').name).toBe('Alter Ball')
})
