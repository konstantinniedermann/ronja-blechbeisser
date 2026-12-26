// Der angezeigte Schaden gilt für den ganzen Gegnerzug: Was Maschinen weiter links vorher tun, zählt mit.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { KARTEN, MASCHINEN, RELIKTE } from '../../src/daten/index.ts'
import { absichtSchaden, absichten, kommtDurch } from '../../src/sim/kampf.ts'
import type { ReliktDef } from '../../src/sim/typen.ts'
import { type Aufbau, type Probe, probe } from './hilfe-kampf.ts'
import { frist } from '../../tools/grenzen.ts'

const angezeigt = (p: Probe) => p.g.map((g) => absichtSchaden(p.l, g.nr)?.schaden ?? null)

/** Beendet den Zug und vergleicht jeden Treffer (vor Schutz) mit der Anzeige davor. */
function pruefeRunde(p: Probe, was: string): void {
  const vorher = structuredClone(p.l)
  const gezeigt = new Map(p.g.map((g) => [g.nr, absichtSchaden(p.l, g.nr)]))
  const durch = kommtDurch(p.l)
  expect(p.l).toEqual(vorher)
  p.zugEnde()
  expect(Math.max(0, vorher.kraft - p.l.kraft), `${was}, Kraftverlust`).toBe(durch.verlust)
  const treffer = new Map<number, number[]>()
  p.e.forEach((e, i) => {
    if (e.art !== 'angriff' || e.wer === 'held') return
    const s = p.e[i + 1]!
    if (s.art !== 'schaden') throw new Error('Auf einen Angriff folgt sein Schaden')
    treffer.set(e.wer, [...(treffer.get(e.wer) ?? []), s.kraft + s.schutz])
  })
  for (const [nr, a] of gezeigt) {
    const soll = a ? Array<number>(a.mal).fill(a.schaden) : []
    expect(treffer.get(nr) ?? [], `${was}, Runde ${p.k.runde - 1}, Maschine ${nr}`).toEqual(soll)
  }
}
function pruefe(o: Aufbau, runden: number): void {
  const p = probe(o)
  for (let i = 0; i < runden; i++) {
    p.l.kraft = p.l.maxKraft = 5000
    pruefeRunde(p, JSON.stringify(o))
  }
}

describe('Anzeige gleich Treffer', () => {
  it('Belege aus dem Review: Drohne und Laufband wirken auf die Nachbarin rechts', () => {
    expect(angezeigt(probe({ gegner: ['drohne', 'hammer'] }))).toEqual([null, 15])
    expect(angezeigt(probe({ gegner: ['laufband', 'hammer'] }))).toEqual([null, 12])
    expect(angezeigt(probe({ gegner: ['hammer', 'laufband'] }))).toEqual([10, null])
    const p = probe({ gegner: ['laufband', 'presse'], kraft: 72 })
      .zugEnde()
      .zugEnde()
    // Aus der ersten Runde hat die Presse 2 Schnell. Was das Laufband jetzt gleich tut, entscheidet über den Rest.
    expect(p.g[1]!.zustaende).toEqual({ schnell: 2 })
    p.g0.absicht = { zug: 'band' }
    expect(angezeigt(p)).toEqual([12, 36])
    p.g0.absicht = { zug: 'tempo' }
    expect(angezeigt(p)).toEqual([null, 38])
    pruefeRunde(p, 'Laufband vor Presse')
  })

  // Alle echten Maschinen und die Proben
  const ids = Object.keys(MASCHINEN)
  it('alle Paare über sechs Runden', { timeout: frist(60_000) }, () => {
    expect(ids).toEqual(expect.arrayContaining(['laufband', 'schichtofen', 'werk', 'hammer']))
    for (const a of ids) for (const b of ids) pruefe({ gegner: [a, b] }, 6)
  })

  it(
    'Dreier- und Vierergruppen, auch mit Dickem Blech, Matt und Markiert',
    { timeout: frist(60_000) },
    () => {
      const zustaendeDesHelden: Record<string, number>[] = [
        {},
        { blech: 1 },
        { blech: 2, markiert: 1 },
        { markiert: 3, matt: 2 },
      ]
      const gruppen = [
        ['drohne', 'laufband', 'hammer'],
        ['laufband', 'laufband', 'presse'],
        ['drohne', 'waschmaschine', 'kombi'],
        ['kuehlschrank', 'drohne', 'schnitter'],
        ['backofen', 'backofen', 'backofen'],
        ['toaster', 'laufband', 'drohne', 'tumbler'],
        ['kombi', 'kombi', 'hammer'],
      ]
      for (const gegner of gruppen) {
        for (const zustaende of zustaendeDesHelden) {
          for (const seed of ['A', 'B', 'C']) pruefe({ gegner, zustaende, seed }, 9)
        }
      }
    },
  )

  it('Dickes Blech fängt das Anpeilen ab', () => {
    expect(angezeigt(probe({ gegner: ['drohne', 'hammer'], zustaende: { blech: 1 } }))).toEqual([null, 10])
    expect(angezeigt(probe({ gegner: ['drohne', 'drohne', 'hammer'], zustaende: { blech: 1 } }))[2]).toBe(15)
  })

  it('fällt die linke Maschine, sinkt die Anzeige sofort', () => {
    const p = probe({ gegner: ['drohne', 'hammer'], hand: ['wucht'] })
    p.spiele('wucht', p.g0)
    expect(angezeigt(p)).toEqual([10])
  })

  it('Doppelschicht: Fällt die linke an Struppig, trifft die rechte schon stärker', () => {
    const lage = (struppig: Record<string, number>) => {
      const p = probe({ gegner: ['schichtofen', 'schichtboiler'], zustaende: struppig })
      p.g0.kraft = 5
      return p
    }
    expect(angezeigt(lage({}))).toEqual([9, 19])
    const p = lage({ struppig: 5 })
    expect(angezeigt(p)).toEqual([9, 19 + 5])
    pruefeRunde(p, 'Doppelschicht')
    expect(p.finde('besiegt')).toHaveLength(1)
    expect(p.g.map((g) => g.id)).toEqual(['schichtboiler'])
  })

  it('rechnet weiter, auch wenn der Held vorher schon läge oder eine Wahl offen ist', () => {
    const p = probe({ gegner: ['hammer', 'drohne', 'hammer'], kraft: 1, relikte: ['notfallkeks'] })
    expect(angezeigt(p)).toEqual([10, null, 15])
    const q = probe({
      gegner: ['drohne', 'hammer'],
      hand: ['schnueffeln', 'ducken', 'ducken'],
      zug: ['ducken', 'ducken'],
    })
    expect(angezeigt(q.spiele('schnueffeln'))).toEqual([null, 15])
    expect(q.k.wahl).not.toBeNull()
  })

  it('absichten liefert dasselbe für alle auf einmal', () => {
    const p = probe({ gegner: ['drohne', 'hammer', 'puppe'] })
    expect([...absichten(p.l)]).toEqual(p.g.map((g) => [g.nr, absichtSchaden(p.l, g.nr)]))
  })
})

describe('Die Anzeige verrät nichts Verdecktes', () => {
  beforeAll(() => {
    const tut = (id: string, haken: ReliktDef['haken']) => {
      RELIKTE[id] = { id, name: id, stufe: 'klein', haken }
    }
    const z = (n: number) => ({ n })
    tut('auslosen', [
      { wann: 'zugEnde', tu: [{ t: 'waehlen', aus: 'hand', anzahl: z(2), tat: 'verbrauchen' }] },
    ])
    tut('wuehlen', [
      { wann: 'zugEnde', tu: [{ t: 'waehlen', aus: 'zug', anzahl: z(1), tat: 'verbrauchen' }] },
    ])
    tut('streuen', [{ wann: 'zugEnde', tu: [{ t: 'schaden', wert: z(5), ziel: 'zufall' }] }])
    const grund = MASCHINEN.drohne!
    const launisch = {
      art: 'wahl',
      zuege: [
        { zug: 'anpeilen', gewicht: 1 },
        { zug: 'stoss', gewicht: 1 },
      ],
    } as const
    const wahl = { ...launisch, zuege: [...launisch.zuege] }
    MASCHINEN.launisch = {
      ...grund,
      id: 'launisch',
      kraft: [30, 30],
      muster: { art: 'folge', zuege: ['stoss'] },
      phasen: [{ bis: 0.95, muster: wahl }],
    }
    MASCHINEN.zufallsdrohne = { ...grund, id: 'zufallsdrohne', muster: wahl }
    MASCHINEN.nest = {
      ...grund,
      id: 'nest',
      kraft: [2, 2],
      muster: { art: 'folge', zuege: ['ausweichen'] },
      beimKo: { tu: [{ t: 'ruf', maschine: 'zufallsdrohne', anzahl: 2 }] },
    }
  })
  afterAll(() => {
    for (const id of ['auslosen', 'wuehlen', 'streuen']) delete RELIKTE[id]
    for (const id of ['launisch', 'zufallsdrohne', 'nest']) delete MASCHINEN[id]
  })

  const foto = ['rudelfoto', 'adressbuch']
  it.each<[string, Aufbau, (number | null)[]]>([
    [
      'Adressbuch zieht am Zugende',
      { gegner: ['drohne', 'hammer'], relikte: foto, hand: ['russ'] },
      [null, 15],
    ],
    [
      'auch wenn dafür gemischt würde',
      { gegner: ['drohne', 'hammer'], relikte: foto, hand: ['russ'], zug: [] },
      [null, 15],
    ],
    [
      'ausgeloste Handkarten',
      {
        gegner: ['drohne', 'hammer'],
        relikte: ['auslosen', 'rudelfoto'],
        hand: ['ducken', 'schraube', 'russ'],
      },
      [null, 15],
    ],
    [
      'Karten aus dem Nachziehstapel',
      { gegner: ['drohne', 'hammer'], relikte: ['wuehlen', 'rudelfoto'] },
      [null, 15],
    ],
    ['zufällige Ziele', { gegner: ['drohne', 'hammer'], relikte: ['streuen'] }, [null, 15]],
    [
      'gewürfelte Handlung nach einem Phasenwechsel',
      { gegner: ['launisch', 'hammer'], relikte: ['rudelfoto'], hand: ['russ'] },
      [11, 10],
    ],
    [
      'gerufene Maschinen mit gewürfelter Handlung',
      { gegner: ['nest', 'hammer'], relikte: ['rudelfoto'], hand: ['russ'] },
      [null, 10],
    ],
  ])('%s', (_, o, erwartet) => {
    const oben = ['russ', 'ducken', 'schraube', 'kurzschluss']
    oben.forEach((karte, i) => {
      const rest = oben.filter((id) => id !== karte)
      const p = probe({ zug: [...rest, karte], ablage: [karte, ...rest], hand: [], ...o })
      // Ein Rudelfoto übersteht sie, zwei nicht.
      if (p.g0.id === 'drohne') p.g0.kraft = 3
      for (let w = 0; w < 8; w++) {
        p.l.zufall.kampf = (i * 8 + w) * 99_991
        expect(angezeigt(p)).toEqual(erwartet)
      }
    })
  })
})

it('Wechselt die Phase mitten im Mehrfachangriff, melden alle Treffer dieselbe Handlung', () => {
  const p = probe({ gegner: ['schnitter'], zustaende: { struppig: 3 } }).zugEnde()
  p.g0.kraft = 88
  p.g0.schutz = 0
  p.zugEnde()
  expect(p.arten()).toContain('gegnerPhase')
  expect(p.finde('angriff').map((e) => e.zug)).toEqual(['maehen', 'maehen', 'maehen'])
})

describe('Einsaugen und offene Wahl', () => {
  beforeAll(() => {
    const waehlen = { t: 'waehlen', aus: 'hand', anzahl: { n: 1 }, tat: 'abwerfen' } as const
    RELIKTE.fragerBeginn = {
      id: 'fragerBeginn',
      name: 'F',
      stufe: 'klein',
      haken: [{ wann: 'zugBeginn', tu: [waehlen] }],
    }
    KARTEN.fragt = { ...KARTEN.ducken!, id: 'fragt', beimZiehen: [waehlen] }
  })
  afterAll(() => {
    delete RELIKTE.fragerBeginn
    delete KARTEN.fragt
  })

  it.each([
    ['Haken am Zugbeginn', { relikte: ['fragerBeginn'], zug: Array<string>(8).fill('ducken') }],
    ['Karte beim Ziehen', { zug: ['ducken', 'fragt', ...Array<string>(4).fill('ducken')] }],
  ])('%s: Jede wählbare Karte liegt noch auf der Hand', (_, o) => {
    const p = probe({ ...o, gegner: ['kehrmaschine'], hand: [] })
    // Die Wahl vom ersten Zug interessiert hier nicht.
    p.k.wahl = null
    p.k.rest = []
    p.zugEnde()
    expect(p.k.wahl).not.toBeNull()
    const hand = p.k.hand.map((c) => c.nr)
    for (const nr of p.k.wahl!.nrn) expect(hand).toContain(nr)
    const abgeworfen = p.k.wahl!.nrn[0]!
    expect(p.tu({ art: 'waehle', nrn: [abgeworfen] })).toBe(true)
    expect(p.k.ablage.map((c) => c.nr)).toContain(abgeworfen)
  })
})

describe('Was durchkommt', () => {
  const kostet = (o: Aufbau, dazu?: number) => kommtDurch(probe({ gegner: ['hammer'], ...o }).l, dazu)
  it('Schutz und Karten auf der Hand zählen, mehr als die ganze Kraft geht nicht', () => {
    expect(kostet({ kraft: 50 })).toEqual({ verlust: 10, schlaeftEin: false })
    expect(kostet({ kraft: 50, schutz: 4 }).verlust).toBe(6)
    expect(kostet({ kraft: 50, schutz: 40 }).verlust).toBe(0)
    expect(kostet({ kraft: 50, hand: ['oelfleck'] }).verlust).toBe(12)
    expect(kostet({ kraft: 3 })).toEqual({ verlust: 3, schlaeftEin: true })
  })

  it('eine Schutzkarte rettet in der Vorschau nur, wenn sie wirklich reicht', () => {
    expect(kostet({ kraft: 3 }, 5)).toEqual({ verlust: 3, schlaeftEin: true })
    expect(kostet({ kraft: 8, gegner: ['hammer', 'hammer'] }, 5).schlaeftEin).toBe(true)
    expect(kostet({ kraft: 3 }, 8)).toEqual({ verlust: 2, schlaeftEin: false })
  })

  it('Erholung und Notfallkeks zählen mit', () => {
    expect(kostet({ kraft: 6, zustaende: { erholung: 6 } })).toEqual({ verlust: 4, schlaeftEin: false })
    expect(kostet({ kraft: 3, relikte: ['notfallkeks'] })).toEqual({ verlust: 3, schlaeftEin: false })
  })

  it('sagt das Einschlafen für alle Paare richtig voraus', { timeout: frist(60_000) }, () => {
    const ids = Object.keys(MASCHINEN)
    let schlaeft = 0
    for (const a of ids)
      for (const b of ids)
        for (const relikte of [[], ['notfallkeks']]) {
          const p = probe({ gegner: [a, b], kraft: 9, schutz: 3, relikte, zustaende: { erholung: 2 } })
          const { schlaeftEin } = kommtDurch(p.l)
          p.zugEnde()
          expect(p.l.kraft <= 0, `${a} und ${b}, ${relikte.join()}`).toBe(schlaeftEin)
          if (schlaeftEin) schlaeft++
        }
    expect(schlaeft).toBeGreaterThan(20)
  })
})
