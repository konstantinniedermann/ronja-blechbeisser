// Ava: Sollzahlen und Proben (docs/spec-hunde.md §6). Was für alle Hunde gilt, prüft pruefung.ts.
import { describe, expect, it } from 'vitest'
import { KARTEN } from '../../../src/daten/index.ts'
import { alsText, echotext } from '../../../src/daten/kartentext.ts'
import { hallendes } from '../../../src/sim/echo.ts'
import type { Ereignis } from '../../../src/sim/typen.ts'
import { probe } from '../../sim/hunde/hilfe.ts'
import { pruefeHund } from './pruefung.ts'

const ava = (o: Parameters<typeof probe>[0] = {}) => probe({ held: 'ava', puste: 9, ...o })

pruefeHund('ava', {
  karten: { start: 4, klein: 11, mittel: 10, selten: 5 },
  relikte: { start: 1, klein: 1, mittel: 2, selten: 2 },
  leckerli: 1,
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
      expect([p.k.schutz, p.k.zustaende]).toEqual([4 * 2 + 4 * 2, {}])
    },
    schallplatte: () => {
      const p = ava({ hand: [...Array<string>(4).fill('summen'), 'dacapo'], relikte: ['schallplatte'] })
      for (let i = 0; i < 4; i++) p.spiele('summen')
      expect(p.k.zustaende).toEqual({})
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
    expect(p.verlust()).toEqual([10 + 7, 10 + 7])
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
    expect(p.k.zustaende).toEqual({ stimmgabel: 3 })
    p.zugEnde()
    expect([p.verlust(), p.k.schutz]).toEqual([[6 + 3 * 4], 4])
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

describe('Das Fenster nennt, was beim Hallen geschieht', () => {
  type Wartend = [name: string, zuege?: number]
  const mitWartenden = (warten: Wartend[], zustaende: Record<string, number> = {}) => {
    const p = ava({ kraft: 30, hand: [], zustaende })
    p.g0.kraft = p.g0.maxKraft = 9000
    p.k.echos = warten.map(([name, zuege = 1]) => {
      const nr = p.k.naechsteNr++
      return { nr, id: name.replace('+', ''), plus: name.endsWith('+'), ziel: p.g0.nr, zuege }
    })
    return p
  }
  const texte = (p: ReturnType<typeof mitWartenden>) =>
    p.k.echos!.map((e) => echotext(e, p.l).map(alsText).join(' '))
  const viele = (n: number, ...danach: string[]): Wartend[] =>
    [...Array<string>(n).fill('summen'), ...danach].map((name): Wartend => [name])

  it.each<[string, Wartend[], number, string]>([
    ['Refrain allein', viele(0, 'refrain'), 0, '3 Schaden.'],
    ['Chorprobe allein', viele(0, 'chorprobe'), 0, '3 Schutz.'],
    ['Kläffen allein', viele(0, 'klaeffen'), 0, '2 Schaden.'],
    ['Kläffen vor einem jüngeren', viele(0, 'klaeffen', 'summen'), 0, '2 Schaden und 1 Markiert.'],
    ['Refrain als zehntes von zwölf', viele(9, 'refrain', 'summen', 'summen'), 9, '5 Schaden.'],
    ['Refrain, noch zwei Züge', [['refrain', 2]], 0, '4 Schaden.'],
    ['Refrain nach einem, das noch bleibt', [['summen', 2], ['refrain']], 1, '4 Schaden.'],
  ])('%s', (_, warten, stelle, soll) => {
    expect(texte(mitWartenden(warten))[stelle]).toBe(soll)
  })

  /** Summen je Art: aus dem Text und aus den Ereignissen */
  const ausText = (text: string) => {
    const n: Record<string, number> = {}
    // 30 von 72 Kraft und noch nichts gespielt: Bei den neutralen Karten mit «Sonst» gilt der erste Zweig.
    const gilt = text.replace(/ Sonst: [^.]*\./gu, '')
    for (const [, mal, wert, was] of gilt.matchAll(/(?:(\d+)× )?(\d+) (Dickes Blech|\p{Lu}\p{L}+)/gu))
      n[was!] = (n[was!] ?? 0) + Number(mal ?? 1) * Number(wert)
    return n
  }
  const NAMEN: Record<string, string> = {
    ...{ matt: 'Matt', markiert: 'Markiert', erholung: 'Erholung', biss: 'Biss', blech: 'Dickes Blech' },
    ...{ struppig: 'Struppig', flink: 'Flink' },
  }
  const ausEreignissen = (liste: Ereignis[]) => {
    const n: Record<string, number> = {}
    const dazu = (was: string, wert: number) => (n[was] = (n[was] ?? 0) + wert)
    for (const e of liste) {
      if (e.art === 'schaden') dazu('Schaden', e.kraft + e.schutz)
      if (e.art === 'schutz') dazu('Schutz', e.n)
      if (e.art === 'heilen') dazu('Kraft', e.n)
      if (e.art === 'zustand' && e.n > 0) dazu(NAMEN[e.z] ?? e.z, e.n)
    }
    return n
  }

  const hallende = Object.values(KARTEN).filter(
    (k) =>
      (k.held === 'ava' || k.held === 'neutral') &&
      ['angriff', 'trick'].includes(k.art) &&
      hallendes(k).length > 0,
  )
  // Was sich erst beim Hallen entscheidet, nennt das Fenster mit beiden Zweigen.
  const verzweigt = hallende.filter((k) =>
    hallendes(k).some((b) => b.t === 'wenn' && !(b.bed.art === 'ab' && b.bed.was === 'echos')),
  )
  it('jede hallende Karte, 1 bis 12 Echos, auch mit Bergecho, stummen und längeren dazwischen', () => {
    expect(hallende.length).toBeGreaterThan(22)
    for (const { id } of hallende.filter((k) => !verzweigt.includes(k)))
      for (const name of [id, `${id}+`])
        for (let n = 1; n <= 12; n++)
          for (const stelle of new Set([0, n >> 1, n - 1])) {
            const warten = Array.from({ length: n }, (_, i): Wartend => {
              if (i === stelle) return [name, 1 + (n % 2)]
              return i % 3 === 1 ? ['vorsingen'] : ['summen', i % 4 === 2 ? 2 : 1]
            })
            const p = mitWartenden(warten, n % 4 ? { bergecho: n % 4 } : {})
            const { nr } = p.k.echos![stelle]!
            const text = texte(p)[stelle]!
            const wo = `${name}, ${stelle + 1}. von ${n}: ${text}`
            expect(text, wo).not.toMatch(/Echo|jetzt/)
            p.zugEnde()
            const von = p.e.findIndex((e) => e.art === 'echoHallt' && e.nr === nr)
            const bis = p.e.findIndex((e, i) => i > von && e.art === 'echoHallt')
            const teil = p.e.slice(von + 1, bis < 0 ? undefined : bis)
            // Bergecho verliert dabei einen Stapel, das zählt nicht als Wirkung.
            expect(ausEreignissen(teil), wo).toEqual(ausText(text))
          }
  }, 60_000)

  it('Bedingungen, die erst beim Hallen feststehen: Der genannte Zweig geschieht, in beiden Fällen', () => {
    expect(verzweigt.map((k) => k.id).sort()).toEqual(['ersterSein', 'halbePortion'])
    const gesehen = new Set<string>()
    for (const { id } of verzweigt)
      for (const name of [id, `${id}+`])
        for (const kraft of [20, 60])
          for (const gespielt of [0, 1])
            for (const bergecho of [0, 1]) {
              const p = mitWartenden([[name]], bergecho ? { bergecho } : {})
              p.l.kraft = kraft
              p.k.gespieltImZug = gespielt
              p.k.hand = [{ nr: p.k.naechsteNr++, id: 'dacapo', plus: false }]
              const text = texte(p)[0]!
              const [, wann, ja, nein] = /^(.+?): (.+) Sonst: (.+)$/.exec(text)!
              const gilt = { 'Unter 50 % Kraft': kraft < 36, 'Als erste Karte im Zug': gespielt === 0 }[wann!]
              expect(gilt, text).toBeDefined()
              // «Alle Echos wirken sofort» hallt mitten im Zug.
              p.spiele('dacapo')
              const teil = p.e.slice(p.e.findIndex((e) => e.art === 'echoHallt') + 1)
              const wo = `${name}, Kraft ${kraft}, gespielt ${gespielt}: ${text}`
              expect(ausEreignissen(teil), wo).toEqual(ausText(gilt ? ja! : nein!))
              gesehen.add(`${id} ${gilt}`)
            }
    expect(gesehen.size).toBe(4)
  })

  it('stumme Echos verbrauchen kein Bergecho, erst das nächste mit Wirkung', () => {
    const p = mitWartenden([['vorsingen'], ['bergecho'], ['solo'], ['solo']], { bergecho: 1 })
    expect(texte(p)).toEqual(['', '', '12 Schaden.', '6 Schaden.'])
    p.zugEnde()
    expect([p.verlust(), p.k.zustaende]).toEqual([[18], {}])
  })
})

describe('Hustenbonbon', () => {
  it('lässt alle Echos sofort wirken, jedes mit halber Kraft und nur einmal', () => {
    const p = ava({ hand: ['anheulen', 'luftAnhalten', 'summen'], leckerli: ['hustenbonbon'] })
    p.spiele('anheulen').spiele('luftAnhalten').spiele('summen')
    const warten = p.k.echos!.map((e) => e.nr)
    expect([warten.length, p.verlust(), p.k.schutz]).toEqual([3, [4], 4 + 2])
    const gespielt = p.k.gespieltImZug
    expect(p.tu({ art: 'leckerli', platz: 0 })).toBe(true)
    expect(p.finde('echoHallt').map((e) => e.nr)).toEqual(warten)
    expect([p.verlust(), p.k.schutz]).toEqual([[4 + 2], 6 + 2 + 1])
    expect([p.echos(), p.k.gespieltImZug, p.l.leckerli[0]]).toEqual([[], gespielt, null])
    expect(p.zugEnde().finde('echoHallt')).toEqual([])
  })

  it('ohne wartendes Echo geschieht nichts, das nächste hallt wie sonst', () => {
    const p = ava({ hand: ['anheulen'], leckerli: ['hustenbonbon'] })
    p.tu({ art: 'leckerli', platz: 0 })
    expect([p.finde('echoHallt'), p.verlust()]).toEqual([[], [0]])
    expect(p.spiele('anheulen').echos()).toEqual(['anheulen'])
  })
})
