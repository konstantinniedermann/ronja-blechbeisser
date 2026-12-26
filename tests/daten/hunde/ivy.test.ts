// Ivy: Sollzahlen und Proben (docs/spec-hunde.md §5). Was für alle Hunde gilt, prüft pruefung.ts.
import { describe, expect, it } from 'vitest'
import { spielerin } from '../../../src/sim/bots/spielerin.ts'
import { suchbot } from '../../../src/sim/bots/suchbot.ts'
import { erlaubt } from '../../../src/sim/lauf.ts'
import { schwelleVon } from '../../../src/sim/rechnen.ts'
import type { Befehl, Lauf } from '../../../src/sim/typen.ts'
import { frist } from '../../../tools/grenzen.ts'
import { type Hundeprobe, probe } from '../../sim/hunde/hilfe.ts'
import { Probe } from '../../sim/hilfe-kampf.ts'
import { pruefeHund } from './pruefung.ts'

type Aufbau = NonNullable<Parameters<typeof probe>[0]>
/** Alle Maschinen mit reichlich Kraft, damit keine vorzeitig ausfällt */
const ivy = (hand: string[], o: Aufbau = {}): Hundeprobe => {
  const p = probe({ held: 'ivy', puste: 9, hand, zug: Array<string>(9).fill('ducken'), ...o })
  for (const g of p.k.gegner) g.kraft = g.maxKraft = 500
  return p
}
const zwei = { gegner: ['puppe', 'puppe'] }
const drei = { gegner: ['puppe', 'puppe', 'puppe'] }
const gefroren = (p: Hundeprobe, ...stellen: number[]) => {
  for (const i of stellen) p.k.gegner[i]!.zustaende.eingefroren = 1
  return p
}
const frost = (p: Hundeprobe) => p.k.gegner.map((g) => g.zustaende.frost ?? 0)
const eis = (p: Hundeprobe) => p.k.gegner.map((g) => g.zustaende.eingefroren ?? 0)
const schwellen = (p: Hundeprobe) => p.k.gegner.map((g) => schwelleVon(p.l, g))

pruefeHund('ivy', {
  karten: { start: 4, klein: 11, mittel: 10, selten: 5 },
  relikte: { start: 1, klein: 1, mittel: 2, selten: 2 },
  leckerli: 1,
  pakete: { kalteFuesse: 150, glatteSache: 500 },
  deck: { kalteSchnauze: 4, kuehlBleiben: 4, eishauch: 1, eispickel: 1 },
  relikteImKampf: {
    kuehlakku: () => {
      const p = ivy(['eishauch', 'eishauch'], { relikte: ['kuehlakku'] })
      p.spiele('eishauch')
      expect([p.k.schutz, p.k.hand.length]).toEqual([0, 1])
      p.spiele('eishauch')
      expect([p.k.schutz, p.ids('hand')]).toEqual([2, ['ducken']])
    },
    schneekugel: () => {
      const p = ivy(Array<string>(4).fill('schneeball'), { ...zwei, relikte: ['schneekugel'] })
      for (let i = 0; i < 3; i++) p.spiele('schneeball', p.g[0])
      expect(frost(p)).toEqual([3, 0])
      p.spiele('schneeball', p.g[0])
      expect(frost(p)).toEqual([5, 1])
    },
    thermometer: () => {
      const p = ivy(['eishauch+', 'schneeball'], { relikte: ['thermometer'] })
      expect(schwellen(p)).toEqual([5])
      p.spiele('eishauch').spiele('schneeball')
      expect([eis(p), schwellen(p)]).toEqual([[1], [8]])
    },
    streusalz: () => {
      const p = ivy(['schneeball', 'schneeball'], { relikte: ['streusalz'] })
      expect(p.spiele('schneeball').verlust()).toEqual([4])
      expect(gefroren(p, 0).spiele('schneeball').verlust()).toEqual([4 + 2 * 4])
    },
    gefrierbeutel: () => {
      const p = ivy(['eishauch', 'eishauch'], { relikte: ['gefrierbeutel'] })
      p.spiele('eishauch').spiele('eishauch')
      expect([frost(p), eis(p)]).toEqual([[2], [1]])
    },
    schlittschuhe: () => {
      const p = ivy(['eishauch', 'eishauch'], { relikte: ['schlittschuhe'], puste: 2 })
      expect(p.spiele('eishauch').k.puste).toBe(1)
      expect(p.spiele('eishauch').k.puste).toBe(1)
    },
  },
})

describe('Karten mit besonderer Regel', () => {
  it('Kühl bleiben: Der Frost trifft irgendeine stehende Maschine', () => {
    const p = ivy(['kuehlBleiben'], drei).spiele('kuehlBleiben')
    expect([p.k.schutz, frost(p).reduce((a, b) => a + b)]).toEqual([5, 1])
  })

  it.each([
    ['eispickel', 7, 16],
    ['eispickel+', 9, 21],
  ])('%s: mehr Schaden an Eingefrorenen', (name, normal, eisig) => {
    const id = name.replace('+', '')
    expect(ivy([name]).spiele(id).verlust()).toEqual([normal])
    expect(
      gefroren(ivy([name]), 0)
        .spiele(id)
        .verlust(),
    ).toEqual([eisig])
  })

  it('Kaltstellen senkt nur die Schwelle am Ziel und friert sofort ein, wenn der Frost reicht', () => {
    const p = ivy(['kaltstellen', 'kaltstellen'], zwei)
    p.spiele('kaltstellen', p.g[1])
    expect([schwellen(p), eis(p), p.k.schutz]).toEqual([[6, 5], [0, 0], 6])
    p.g[1]!.zustaende.frost = 4
    p.spiele('kaltstellen', p.g[1])
    expect([schwellen(p), eis(p)]).toEqual([
      [6, 7],
      [0, 1],
    ])
  })

  it('Kälteschock gibt nur Frost, wo schon welcher liegt', () => {
    expect(frost(ivy(['kaelteschock']).spiele('kaelteschock'))).toEqual([0])
    const p = ivy(['kaelteschock'])
    p.g0.zustaende.frost = 1
    expect(frost(p.spiele('kaelteschock'))).toEqual([3])
  })

  it('Schneegestöber: drei zufällige Treffer, Frost an alle', () => {
    const p = ivy(['schneegestoeber'], drei).spiele('schneegestoeber')
    expect([p.verlust().reduce((a, b) => a + b), frost(p)]).toEqual([12, [1, 1, 1]])
  })

  it('Eiszapfen zählt den Frost am Ziel, Frostbrand trägt ihn zu allen', () => {
    const p = ivy(['eiszapfen', 'eiszapfen+', 'frostbrand'], zwei)
    p.g[0]!.zustaende.frost = 5
    p.spiele('eiszapfen', p.g[0])
    expect(p.verlust()).toEqual([15, 0])
    p.spiele('eiszapfen', p.g[0])
    expect(p.verlust()).toEqual([35, 0])
    p.spiele('frostbrand', p.g[0])
    expect([p.verlust(), frost(p)]).toEqual([
      [50, 15],
      [5, 0],
    ])
  })

  it('Abklopfen und Schlittern belohnen nur Treffer auf Eingefrorene', () => {
    const karten = ['abklopfen', 'abklopfen', 'schlittern', 'schlittern']
    const p = gefroren(ivy(karten, zwei), 1)
    p.spiele('abklopfen', p.g[0]).spiele('schlittern', p.g[0])
    expect([p.k.schutz, p.k.hand.length]).toEqual([0, 2])
    p.spiele('abklopfen', p.g[1])
    expect(p.k.schutz).toBe(5)
    p.spiele('schlittern', p.g[1])
    expect(p.ids('hand')).toEqual(['ducken', 'ducken'])
  })

  it.each(['abklopfen', 'schlittern', 'schneepflug'])(
    '%s: Der Lohn zählt den Zustand vor dem Treffer, auch wenn er die Maschine erledigt',
    (id) => {
      const p = gefroren(ivy([id], drei), 0, 1)
      p.g[0]!.kraft = p.g[1]!.kraft = 1
      p.spiele(id, id === 'schneepflug' ? undefined : p.g[0])
      const [weg, schutz, hand, puste] = {
        abklopfen: [1, 5, 0, 8],
        schlittern: [1, 0, 2, 8],
        schneepflug: [2, 0, 0, 9 - 2 + 2],
      }[id]!
      expect(3 - p.g.length).toBe(weg)
      expect([p.k.schutz, p.k.hand.length, p.k.puste]).toEqual([schutz, hand, puste])
    },
  )

  it('Unterwolle fragt nach irgendeiner Eingefrorenen', () => {
    const p = ivy(['unterwolle', 'unterwolle'], zwei).spiele('unterwolle')
    expect([p.k.schutz, p.k.hand.length]).toEqual([7, 1])
    gefroren(p, 1).spiele('unterwolle')
    expect(p.ids('hand')).toEqual(['ducken'])
  })

  it('Frostluft: zuerst Frost, dann sinken alle Schwellen und frieren ein', () => {
    const p = ivy(['frostluft'], zwei)
    p.g[0]!.zustaende.frost = 3
    p.spiele('frostluft')
    expect([frost(p), eis(p), schwellen(p)]).toEqual([
      [0, 2],
      [1, 0],
      [8, 5],
    ])
  })

  it('Frostbeule hebt zuerst die Schwelle: Der Frost bricht nicht', () => {
    const p = ivy(['frostbeule+', 'frostbeule'])
    p.spiele('frostbeule')
    expect([frost(p), eis(p), schwellen(p)]).toEqual([[5], [0], [9]])
    p.spiele('frostbeule')
    expect([frost(p), eis(p), schwellen(p)]).toEqual([[8], [0], [12]])
    // Vorher hätten 4 und 3 Frost die Schwelle 6 erreicht.
    const q = ivy(['frostbeule'])
    q.g0.zustaende.frost = 4
    q.spiele('frostbeule')
    expect([frost(q), eis(q), schwellen(q)]).toEqual([[7], [0], [9]])
  })

  it('Nordwind: Schaden, Frost, dann steigen alle Schwellen', () => {
    const p = ivy(['nordwind'], zwei).spiele('nordwind')
    expect([p.verlust(), frost(p), schwellen(p)]).toEqual([
      [6, 6],
      [2, 2],
      [8, 8],
    ])
  })

  it('Winterruhe: Erholung für Ivy, Frost für alle', () => {
    const p = ivy(['winterruhe'], { ...zwei, kraft: 40 }).spiele('winterruhe')
    expect([p.k.zustaende.erholung, frost(p)]).toEqual([4, [2, 2]])
    expect(p.zugEnde().l.kraft).toBe(44)
  })

  it('Splittern, Tauwetter und Schneepflug zählen alle Eingefrorenen', () => {
    const p = ivy(['splittern', 'tauwetter', 'schneepflug'], drei)
    gefroren(p, 0, 2).spiele('splittern')
    expect(p.verlust()).toEqual([14, 14, 14])
    p.spiele('tauwetter')
    expect(p.k.puste).toBe(9 - 1 - 1 + 4)
    p.spiele('schneepflug')
    expect([p.verlust(), p.k.puste]).toEqual([[24, 24, 24], 11 - 2 + 2])
    expect(p.ids('verbraucht')).toEqual(['tauwetter', 'schneepflug'])
  })

  it('Ohne Eingefrorene tun Splittern und Tauwetter nichts', () => {
    const p = ivy(['splittern', 'tauwetter']).spiele('splittern').spiele('tauwetter')
    expect([p.verlust(), p.k.puste]).toEqual([[0], 7])
  })

  it('Eisbahn: 2 Karten, bei einem Eingefrorenen 3, ausgebaut 4', () => {
    expect(ivy(['eisbahn']).spiele('eisbahn').k.hand).toHaveLength(2)
    expect(gefroren(ivy(['eisbahn']), 0).spiele('eisbahn').k.hand).toHaveLength(3)
    expect(gefroren(ivy(['eisbahn+']), 0).spiele('eisbahn').k.hand).toHaveLength(4)
  })

  it('Eiszeit friert alle mit der ersten Schwelle ein, eine höhere hält stand', () => {
    const p = ivy(['eiszeit'], drei)
    p.g[1]!.schwelle = 9
    p.spiele('eiszeit')
    expect([eis(p), frost(p)]).toEqual([
      [1, 0, 1],
      [0, 6, 0],
    ])
  })
})

describe('Talente', () => {
  it('Frostschutz: je Einfrieren einmal, zwei Stück zählen zusammen', () => {
    const p = ivy(['frostschutz', 'frostschutz+', 'eiszeit'], zwei)
    p.spiele('frostschutz').spiele('frostschutz').spiele('eiszeit')
    expect(p.k.schutz).toBe(2 * (6 + 9))
  })

  it('Raureif: Frost je Treffer, der laufende Angriff wird schon schwächer', () => {
    const p = ivy(['raureif'], { gegner: ['viermal'] })
      .spiele('raureif')
      .zugEnde()
    // 5, 4, 3, 2
    expect([p.l.kraft, frost(p)]).toEqual([72 - 14, [4]])
  })

  it('Raureif friert mitten im Angriff ein: Der läuft zu Ende, der nächste fällt aus', () => {
    const p = ivy(['raureif'], { gegner: ['viermal'] })
    p.g0.zustaende.frost = 5
    p.spiele('raureif').zugEnde()
    expect([eis(p), frost(p)]).toEqual([[1], [3]])
    const kraft = p.l.kraft
    expect(p.zugEnde().l.kraft).toBe(kraft)
  })

  it('Ewiges Eis: Der Rest zählt für die nächste Schwelle, mit Gefrierbeutel zusammen', () => {
    const p = ivy(['ewigesEis', 'eiszeit']).spiele('ewigesEis').spiele('eiszeit')
    expect([frost(p), schwellen(p)]).toEqual([[3], [9]])
    const q = ivy(['ewigesEis+', 'eiszeit'], { relikte: ['gefrierbeutel'] })
    expect(frost(q.spiele('ewigesEis').spiele('eiszeit'))).toEqual([6])
  })

  it('Bruchkante: je Treffer mehr, nur an Eingefrorenen, zusammen mit Streusalz', () => {
    const p = ivy(['bruchkante', 'schneeball', 'schneeball'], { ...zwei, relikte: ['streusalz'] })
    gefroren(p, 0).spiele('bruchkante')
    p.spiele('schneeball', p.g[0]).spiele('schneeball', p.g[1])
    expect(p.verlust()).toEqual([2 * (2 + 4 + 2), 4])
  })
})

it('Wassereis: 3 Frost an alle', () => {
  const p = ivy([], { ...drei, leckerli: ['wassereis'] })
  p.tu({ art: 'leckerli', platz: 0 })
  expect(frost(p)).toEqual([3, 3, 3])
})

/** Immer die Karte mit dem meisten Frost, sonst irgendeine */
function nurFrost(l: Lauf): Befehl {
  const wert: Record<string, number> = { frostluft: 9, eishauch: 8, blitzeis: 7, anhauchen: 6, eisblock: 5 }
  const k = l.kampf!
  const offen = erlaubt(l).filter((b) => b.art === 'spiele')
  const rang = (b: (typeof offen)[number]) => wert[k.hand.find((c) => c.nr === b.nr)!.id] ?? 1
  return offen.sort((a, b) => rang(b) - rang(a))[0] ?? { art: 'zugEnde' }
}

it(
  'Kein Dauerfrost: Auch ein schlankes Frostdeck hält das Werk nie lange still',
  { timeout: frist(120_000) },
  () => {
    const laengste: number[] = []
    for (let i = 0; i < 24; i++) {
      const p = new Probe({
        held: 'ivy',
        gruppe: 'bossWerk',
        seed: `FROST${i}`,
        deck: [
          ...['frostluft+', 'frostluft+', 'eishauch+', 'eishauch+', 'anhauchen+', 'blitzeis+', 'eisblock+'],
          ...['kalteSchnauze+', 'kalteSchnauze+', 'kuehlBleiben+'],
        ],
        relikte: ['kuehlakku', 'gefrierbeutel', 'thermometer'],
      })
      p.l.kraft = p.l.maxKraft = 5000
      const bots = [{ waehle: nurFrost }, suchbot('frei', `${i}`), spielerin('umsichtig', `${i}`)]
      const bot = bots[i % bots.length]!
      let folge = 0
      let hoechste = 0
      for (let n = 0; p.l.phase === 'kampf'; n++) {
        expect(n, 'Der Kampf nimmt kein Ende').toBeLessThan(3000)
        expect(p.tu(bot.waehle(p.l))).toBe(true)
        for (const e of p.e) {
          if (e.art === 'aufgetaut') hoechste = Math.max(hoechste, ++folge)
          if (e.art === 'gegnerZug') folge = 0
        }
      }
      laengste.push(hoechste)
    }
    // Mit diesen Seeds sind es höchstens 8, mit einem Bot, der nur auf Frost achtet. Null hiesse: Das Deck friert nichts ein, und der Test prüft nichts.
    expect(Math.max(...laengste), laengste.join()).toBeLessThanOrEqual(8)
    expect(Math.min(...laengste), laengste.join()).toBeGreaterThanOrEqual(1)
  },
)
