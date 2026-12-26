// Ava: Sollzahlen und Proben (docs/spec-hunde.md §6). Was für alle Hunde gilt, prüft pruefung.ts.
import { describe, expect, it } from 'vitest'
import { alsText, echotext } from '../../../src/daten/kartentext.ts'
import { probe } from '../../sim/hunde/hilfe.ts'
import { pruefeHund } from './pruefung.ts'

const ava = (o: Parameters<typeof probe>[0] = {}) => probe({ held: 'ava', puste: 9, ...o })

pruefeHund('ava', {
  karten: { start: 4, klein: 11, mittel: 10, selten: 5 },
  relikte: { start: 1, klein: 1, mittel: 2, selten: 2 },
  leckerli: 0,
  pakete: { grosserAuftritt: 150, ausVollerKehle: 500 },
  deck: { anheulen: 4, luftAnhalten: 4, refrain: 1, vorsingen: 1 },
  relikteImKampf: {
    grosseMuschel: () => {
      const p = ava({ hand: ['anheulen', 'anheulen', 'dacapo'], relikte: ['grosseMuschel'] })
      p.spiele('anheulen').spiele('anheulen').spiele('dacapo')
      expect(p.k.schutz).toBe(3)
      // Das nächste Mal erst im nächsten Zug
      p.k.hand.push({ nr: 900, id: 'anheulen', plus: false })
      p.spiele('anheulen').zugEnde()
      expect([p.k.schutz, p.ausgeloest()]).toEqual([3, ['grosseMuschel']])
    },
    notenheft: () => {
      const p = ava({ hand: ['refrain', 'refrain'], relikte: ['notenheft'] })
      expect(p.k.zustaende).toEqual({ vorsingen: 1 })
      expect(p.spiele('refrain').spiele('refrain').echos()).toEqual(['refrain'])
      expect(p.k.zustaende).toEqual({})
    },
    kopfhoerer: () => {
      const p = ava({ hand: ['tonleiter', 'luftAnhalten'], relikte: ['kopfhoerer'] })
      p.spiele('tonleiter').spiele('luftAnhalten').zugEnde()
      expect([p.verlust(), p.k.schutz]).toEqual([[6 + 3 * 2], 3])
    },
    metronom: () => {
      const p = ava({ hand: [...Array<string>(6).fill('summen'), 'dacapo'], relikte: ['metronom'] })
      for (let i = 0; i < 6; i++) p.spiele('summen')
      p.spiele('dacapo')
      expect([p.k.puste, p.ausgeloest()]).toEqual([9 - 1 + 1, ['metronom']])
    },
    kirchenglocke: () => {
      const p = ava({ hand: [...Array<string>(4).fill('summen'), 'dacapo'], relikte: ['kirchenglocke'] })
      for (let i = 0; i < 4; i++) p.spiele('summen')
      p.spiele('dacapo')
      expect([p.k.schutz, p.k.zustaende]).toEqual([4 * 2 + 3 * 2 + 1, {}])
    },
    schallplatte: () => {
      const p = ava({ hand: [...Array<string>(5).fill('summen'), 'dacapo'], relikte: ['schallplatte'] })
      for (let i = 0; i < 5; i++) p.spiele('summen')
      p.spiele('dacapo')
      expect(p.k.zustaende).toEqual({ biss: 1 })
    },
  },
})

const summen = (n: number) => Array<string>(n).fill('summen')
/** Legt `n` Echos von «Summen» an, danach steht der Schutz auf 0. */
const mitEchos = (n: number, hand: string[], o: Parameters<typeof probe>[0] = {}) => {
  const p = ava({ hand: [...summen(n), ...hand], ...o })
  for (let i = 0; i < n; i++) p.spiele('summen')
  p.k.schutz = 0
  return p
}

describe('Karten mit Echo', () => {
  it.each([
    // Karte, jetzt, dazu im nächsten Zug (je zwei Maschinen)
    ['anheulen', [4, 0], [2, 0]],
    ['anheulen+', [6, 0], [3, 0]],
    ['jaulen', [4, 4], [2, 2]],
    ['tonleiter', [6, 0], [3, 0]],
    ['tonleiter+', [9, 0], [6, 0]],
    ['solo', [12, 0], [6, 0]],
    ['solo+', [16, 0], [8, 0]],
  ])('%s', (name, jetzt, spaeter) => {
    const p = ava({ gegner: ['puppe', 'puppe'], hand: [name] })
    p.spiele(name.replace('+', ''), p.g0)
    expect(p.verlust()).toEqual(jetzt)
    p.zugEnde()
    expect(p.verlust()).toEqual(jetzt.map((n, i) => n + spaeter[i]!))
  })

  it('luftAnhalten und summen: Schutz im nächsten Zug', () => {
    const p = ava({ hand: ['luftAnhalten', 'summen'] })
      .spiele('luftAnhalten')
      .spiele('summen')
    expect(p.k.schutz).toBe(6)
    expect(p.zugEnde().k.schutz).toBe(2 + 1)
  })

  it('katzenjammer: das Matt wird durch das Echo aufgefrischt', () => {
    const p = ava({ gegner: ['puppe', 'puppe'], hand: ['katzenjammer+'] }).spiele('katzenjammer')
    expect(p.g.map((g) => g.zustaende.matt)).toEqual([2, 2])
    for (const g of p.g) g.zustaende = {}
    expect(p.zugEnde().g.map((g) => g.zustaende.matt)).toEqual([1, 1])
  })

  it('arie: 2 Markiert, das Echo trifft schon Markierte', () => {
    const p = ava({ gegner: ['puppe', 'puppe'], hand: ['arie'] }).spiele('arie')
    expect([p.verlust(), p.g[0]?.zustaende]).toEqual([[10, 10], { markiert: 2 }])
    for (const g of p.g) g.zustaende = { markiert: 5 }
    p.zugEnde()
    expect(p.verlust()).toEqual([17, 17])
  })

  it('wiegenlied und selbstbewusst: verbraucht, hallen aber', () => {
    const p = ava({ kraft: 30, hand: ['wiegenlied', 'selbstbewusst+'] })
    p.spiele('wiegenlied').spiele('selbstbewusst')
    expect(p.ids('verbraucht')).toEqual(['wiegenlied', 'selbstbewusst'])
    expect(p.k.zustaende).toEqual({ erholung: 4, biss: 2 })
    p.k.zustaende = {}
    p.g0.zustaende = {}
    p.zugEnde()
    expect([p.k.zustaende, p.g0.zustaende]).toEqual([{ erholung: 2, biss: 1 }, { matt: 1 }])
  })
})

describe('Wartende Echos zählen', () => {
  it('refrain, chorprobe und schallwelle: 2 je Echo', () => {
    const p = mitEchos(3, ['refrain', 'chorprobe', 'schallwelle'], { gegner: ['puppe', 'puppe'] })
    expect(p.spiele('refrain', p.g0).verlust()).toEqual([12, 0])
    expect(p.spiele('chorprobe').k.schutz).toBe(11)
    expect(p.spiele('schallwelle').verlust()).toEqual([12 + 9, 9])
  })

  it('zweiteStimme zieht ab 2, klaeffen markiert ab 1', () => {
    const p = mitEchos(1, ['zweiteStimme', 'klaeffen', 'summen', 'zweiteStimme'], {
      zug: ['refrain', 'refrain'],
    })
    expect(p.spiele('zweiteStimme').ids('hand')).not.toContain('refrain')
    expect(p.spiele('klaeffen').g0.zustaende).toEqual({ markiert: 1 })
    expect(p.spiele('summen').spiele('zweiteStimme').ids('hand')).toEqual(['refrain'])
    const ohne = ava({ hand: ['klaeffen'] }).spiele('klaeffen')
    expect(ohne.g0.zustaende).toEqual({})
  })

  it('luftholen: ab 3 Puste, sonst Karten, nie beides', () => {
    const viele = mitEchos(3, ['luftholen+'], { zug: ['refrain', 'refrain'] }).spiele('luftholen')
    expect([viele.k.puste, viele.k.hand.length]).toEqual([11, 0])
    const wenige = mitEchos(2, ['luftholen+'], { zug: ['refrain', 'refrain'] }).spiele('luftholen')
    expect([wenige.k.puste, wenige.k.hand.length, wenige.ids('verbraucht')]).toEqual([9, 2, ['luftholen']])
  })
})

describe('Die nächste Karte', () => {
  it('vorsingen+: zwei Karten hallen, auch ohne eigenes Echo', () => {
    const p = ava({ hand: ['vorsingen+', 'refrain', 'klaeffen', 'klaeffen'] }).spiele('vorsingen')
    p.spiele('refrain').spiele('klaeffen').spiele('klaeffen')
    expect(p.echos()).toEqual(['refrain', 'klaeffen'])
  })

  it('ohrwurm: Karte aus der Ablage zurück, sie bekommt das Echo; von ihm selbst hallt nur der Schutz', () => {
    const p = ava({
      hand: ['ohrwurm+'],
      ablage: ['refrain', 'klaeffen'],
      zustaende: { vorsingen: 1 },
    }).spiele('ohrwurm')
    p.waehle('refrain')
    expect([p.k.schutz, p.ids('hand'), p.echos(), p.k.zustaende]).toEqual([
      5,
      ['refrain'],
      ['ohrwurm'],
      { vorsingen: 1 },
    ])
    expect(echotext(p.k.echos![0]!, p.l).map(alsText)).toEqual(['3 Schutz.'])
    p.spiele('refrain').zugEnde()
    expect([p.k.schutz, p.k.wahl, p.k.zustaende]).toEqual([3, null, {}])
  })

  it('taktHalten: im nächsten Zug 1 Karte mehr, aber nicht nochmals aus dem Echo', () => {
    const p = ava({
      hand: ['taktHalten'],
      zug: Array<string>(12).fill('ducken'),
      zustaende: { vorsingen: 1 },
    })
    p.spiele('taktHalten').zugEnde()
    expect([p.k.hand.length, p.k.schutz, p.k.zustaende]).toEqual([6, 3, {}])
  })
})

describe('Sofort', () => {
  it('vorgreifen und hohesC: das älteste Echo', () => {
    const p = ava({ hand: ['anheulen', 'summen', 'vorgreifen', 'hohesC'] })
    p.spiele('anheulen').spiele('summen').spiele('vorgreifen')
    expect([p.verlust(), p.k.schutz, p.echos()]).toEqual([[4 + 2], 2 + 3, ['summen']])
    p.spiele('hohesC')
    expect([p.verlust(), p.k.schutz, p.echos()]).toEqual([[6 + 8], 5 + 1, []])
  })

  it('dacapo und paukenschlag: alle, danach wartet keines mehr', () => {
    for (const [id, schadenDazu] of [
      ['dacapo', 0],
      ['paukenschlag', 8],
    ] as const) {
      const p = mitEchos(3, [id]).spiele(id)
      expect([p.k.schutz, p.echos(), p.verlust()]).toEqual([3, [], [schadenDazu]])
      expect(p.zugEnde().k.schutz).toBe(0)
    }
  })

  it('schlussakkord: alle zweimal, «Mehrstimmig» zählt jedes Mal', () => {
    const p = mitEchos(2, ['schlussakkord'], { zustaende: { mehrstimmig: 2 } }).spiele('schlussakkord')
    expect([p.k.schutz, p.verlust(), p.ids('verbraucht')]).toEqual([4, [8], ['schlussakkord']])
  })
})

describe('Talente und Folgen', () => {
  it('publikum: ab 2 Echos Schutz am Zugende', () => {
    for (const [n, soll] of [
      [1, 0],
      [2, 6],
    ] as const) {
      const p = mitEchos(n, ['publikum+']).spiele('publikum').zugEnde()
      expect(p.finde('schutz').find((e) => e.wer === 'held' && e.n === 6) ? 6 : 0).toBe(soll)
    }
  })

  it('stimmgabel: je Treffer und auf Schutz, zweimal gespielt doppelt', () => {
    const p = ava({ hand: ['stimmgabel', 'stimmgabel+', 'tonleiter', 'summen'] })
    p.spiele('stimmgabel').spiele('stimmgabel').spiele('tonleiter').spiele('summen')
    expect(p.k.zustaende).toEqual({ stimmgabel: 5 })
    p.zugEnde()
    expect([p.verlust(), p.k.schutz]).toEqual([[6 + 3 * 6], 6])
  })

  it('bergecho zählt je Hallen, auch bei sofortigem', () => {
    const p = mitEchos(3, ['bergecho', 'vorgreifen']).spiele('bergecho').spiele('vorgreifen')
    expect([p.k.schutz, p.k.zustaende]).toEqual([3 + 2, { bergecho: 1 }])
    p.zugEnde()
    expect([p.k.schutz, p.k.zustaende]).toEqual([2 + 1, {}])
  })

  it('mehrstimmig: je Echo Schaden an alle', () => {
    const p = mitEchos(3, ['mehrstimmig'], { gegner: ['puppe', 'puppe'] })
    expect(p.spiele('mehrstimmig').zugEnde().verlust()).toEqual([3, 3])
  })

  it('doppelecho: zwei Züge lang, «sofort» verbraucht einen davon', () => {
    const p = ava({ hand: ['doppelecho', 'solo', 'dacapo'] })
    p.spiele('doppelecho').spiele('solo')
    expect(p.k.echos?.[0]?.zuege).toBe(2)
    expect(p.spiele('dacapo').verlust()).toEqual([18])
    expect([p.zugEnde().verlust(), p.echos()]).toEqual([[24], []])
    expect(p.zugEnde().verlust()).toEqual([24])
  })

  it('grosseBuehne: ab 3 Echos 2 Karten mehr, zweimal gespielt 4', () => {
    const zug = Array<string>(14).fill('ducken')
    const p = mitEchos(3, ['grosseBuehne'], { zug })
    expect(p.spiele('grosseBuehne').zugEnde().k.hand).toHaveLength(7)
    expect(p.zugEnde().k.hand).toHaveLength(5)
    const zwei = mitEchos(3, [], { zug, zustaende: { grosseBuehne: 2 } })
    expect(zwei.zugEnde().k.hand).toHaveLength(9)
  })
})
