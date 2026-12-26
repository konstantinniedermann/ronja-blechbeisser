// Relikte und Leckerli: Haken, Zähler, Regeln
import { describe, expect, it, vi } from 'vitest'
import { probe } from './hilfe-kampf.ts'

vi.mock('../../src/sim/lohn.ts', () => ({
  nachSieg: vi.fn((l: { phase: string }) => {
    l.phase = 'lohn'
  }),
}))

const mit = (id: string, o: Parameters<typeof probe>[0] = {}) => probe({ relikte: [id], ...o })
const zehn = (id: string) => Array<string>(10).fill(id)

describe('Kampfbeginn', () => {
  it.each([
    ['zeckenzange', { blech: 1 }],
    ['klettenkranz', { struppig: 2 }],
    ['kirschkernkissen', { decke: 2 }],
    ['napfgold', { biss: 1, flink: 1 }],
  ])('%s', (id, zustaende) => {
    expect(mit(id).k.zustaende).toEqual(zustaende)
  })

  it('Alte Kuscheldecke: Der Schutz übersteht genau den ersten Wechsel', () => {
    const p = mit('kuscheldecke')
    expect([p.k.schutz, p.k.zustaende]).toEqual([6, { decke: 1 }])
    p.zugEnde()
    expect([p.k.schutz, p.k.zustaende]).toEqual([6, {}])
    expect(p.zugEnde().k.schutz).toBe(0)
  })

  it('Quietschball, Thermosflasche, Discokugel, Hundepfeife', () => {
    expect([mit('quietschball').k.hand.length, mit('quietschball').k.schutz]).toEqual([6, 3])
    const t = mit('thermosflasche')
    const zuege = [1, 2, 3].map((n) => {
      if (n > 1) t.zugEnde()
      return [t.k.puste, t.k.hand.length]
    })
    expect(zuege).toEqual([
      ...[
        [3, 5],
        [4, 6],
        [3, 5],
      ],
    ])
    expect(mit('discokugel').k.schwung).toBe(5)
    expect(mit('hundepfeife', { gegner: ['puppe', 'puppe'] }).g.map((g) => g.zustaende)).toEqual([
      { matt: 1 },
      { matt: 1 },
    ])
  })

  it('Bossrelikte: Puste gegen Nachteil', () => {
    expect(mit('werkzeugkasten').k.puste).toBe(4)
    const kette = mit('kette')
    expect([kette.k.puste, kette.k.hand.length]).toEqual([4, 4])
    expect(mit('alarmanlage').g0.zustaende).toEqual({ struppig: 1 })
    expect(mit('strenge').g0.zustaende).toEqual({ biss: 1 })
    const w = mit('werkzeugkasten')
    expect([...w.ids('zug'), ...w.ids('hand')].filter((id) => id === 'oelfleck')).toHaveLength(2)
    const b = mit('batterie', { seed: 'B' })
    expect([...b.ids('zug'), ...b.ids('hand')].filter((id) => id === 'kurzschluss')).toHaveLength(1)
  })
})

describe('Haken mit Zähler', () => {
  it('Kauseil: jeder 8. Angriff, Tricks zählen nicht', () => {
    const p = mit('kauseil', { hand: [...zehn('pfotenhieb').slice(2), 'anlauf'] }).spiele('anlauf')
    for (let i = 0; i < 7; i++) p.spiele('pfotenhieb')
    expect([p.k.zustaende, p.l.relikte[0]!.stand]).toEqual([{}, 7])
    p.spiele('pfotenhieb')
    expect([p.k.zustaende, p.l.relikte[0]!.stand]).toEqual([{ biss: 1 }, 0])
  })

  it('Trillerpfeife, Brummkreisel, Nähkorb', () => {
    const p = probe({
      relikte: ['trillerpfeife', 'brummkreisel', 'naehkorb'],
      hand: [...zehn('pirouette').slice(7), ...zehn('anlauf').slice(4)],
    })
    p.spiele('pirouette').spiele('pirouette').spiele('pirouette')
    expect([p.k.puste, p.k.schutz]).toEqual([1, 6])
    for (let i = 0; i < 5; i++) p.spiele('anlauf')
    expect(p.k.zustaende).toEqual({})
    expect(p.spiele('anlauf').k.zustaende).toEqual({ decke: 1 })
  })

  it('Geflochtenes Halsband: jeder 7. Trick, auch über mehrere Züge', () => {
    const p = mit('halsband', { hand: ['anlauf', 'anlauf', 'anlauf', 'schnapper'], zug: zehn('anlauf') })
    p.spiele('anlauf').spiele('anlauf').spiele('anlauf').spiele('schnapper').zugEnde()
    for (let i = 0; i < 3; i++) p.spiele('anlauf')
    expect(p.k.zustaende).toEqual({})
    expect(p.spiele('anlauf').k.zustaende).toEqual({ flink: 1 })
  })

  it('Adressbuch: einmal je Zug', () => {
    const p = mit('adressbuch', { hand: ['anknurren', 'anknurren'], zug: zehn('anknurren') })
    p.spiele('anknurren').spiele('anknurren')
    expect(p.k.hand).toHaveLength(1)
    p.zugEnde().spiele('anknurren')
    expect(p.k.hand).toHaveLength(5)
  })

  it('nur das erste Mal, besiegt, gemischt', () => {
    const p = mit('buch', { gegner: ['hammer', 'zwerg'], hand: ['schnapper'], kraft: 50 })
    p.spiele('schnapper', p.g[1]!)
    expect(p.l.kraft).toBe(52)
    p.zugEnde()
    expect([p.l.kraft, p.k.schutz]).toEqual([43, 1])
    expect(p.zugEnde().l.kraft).toBe(33 + 1)
  })
})

describe('Zugende und Zugbeginn', () => {
  it('Wärmflasche nur ohne Schutz, Flickendecke jedes 2. Mal mit Schutz', () => {
    const o = { gegner: ['hammer'], deck: [...zehn('ducken'), ...zehn('ducken')] }
    const ohne = probe({ ...o, relikte: ['waermflasche'] }).zugEnde()
    expect([ohne.l.kraft, ohne.k.schwung]).toEqual([65, 1])
    const mitSchutz = probe({ ...o, relikte: ['waermflasche', 'flickendecke'], schutz: 1 }).zugEnde()
    expect(mitSchutz.k.hand).toHaveLength(5)
    mitSchutz.k.schutz = 1
    mitSchutz.zugEnde()
    expect([mitSchutz.l.kraft, mitSchutz.k.hand.length]).toEqual([54, 6])
    expect(mitSchutz.k.zustaende).toEqual({})
    // Ohne erfüllte Bedingung löst nichts aus.
    expect(mitSchutz.finde('ausgeloest').map((e) => e.id)).toEqual(['flickendecke', 'nachschub'])
  })

  it('Windrad zieht nur in Fahrt, Daunenjacke hält 5 Schutz', () => {
    expect(mit('windrad', { schwung: 4 }).zugEnde().k.hand).toHaveLength(5)
    expect(mit('windrad', { schwung: 5 }).zugEnde().k.hand).toHaveLength(6)
    expect(mit('daunenjacke', { schutz: 15 }).zugEnde().k.schutz).toBe(4)
  })
})

describe('Regeln', () => {
  it('Tennisball: 10 mehr, nur beim ersten Treffer des ersten Angriffs', () => {
    const p = mit('tennisball', { hand: ['ducken', 'doppelschnapper', 'schnapper'] })
    p.spiele('ducken').spiele('doppelschnapper')
    expect(p.g0.kraft).toBe(100 - 14 - 4)
    expect(p.spiele('schnapper').g0.kraft).toBe(76)
  })

  it('Tennisball: Schaden aus Relikten verbraucht den Zuschlag nicht', () => {
    const p = probe({ relikte: ['tennisball', 'rudelfoto'], hand: ['anknurren', 'schnapper'] })
    p.spiele('anknurren').spiele('schnapper')
    expect(p.g0.kraft).toBe(100 - 2 - 16)
  })

  it('Megafon senkt nur Rufkarten, nie unter 0', () => {
    const p = mit('megafon', {
      hand: ['rufGaius', 'rufTschiggi+', 'einrollen'],
      ablage: ['ducken'],
      puste: 3,
    })
    p.spiele('rufTschiggi').spiele('rufGaius').spiele('einrollen')
    expect(p.k.puste).toBe(0)
  })

  it('Rudelfoto: kein Biss, kein Markiert', () => {
    const p = mit('rudelfoto', { hand: ['anknurren'], zustaende: { biss: 5 } })
    p.g0.zustaende.markiert = 1
    expect(p.spiele('anknurren').g0.kraft).toBe(98)
  })

  it('Notfallkeks: einmal je Lauf aufstehen', () => {
    const p = mit('notfallkeks', { gegner: ['hammer'], kraft: 5 }).zugEnde()
    expect([p.l.kraft, p.l.relikte[0]!.stand, p.l.phase]).toEqual([21, -1, 'kampf'])
    expect(p.finde('aufgestanden')).toEqual([{ art: 'aufgestanden', kraft: 21 }])
    p.l.kraft = 5
    expect(p.zugEnde().l.phase).toBe('niederlage')
  })

  it('Trinknapf heilt nach dem Sieg', () => {
    const p = mit('trinknapf', { gegner: ['zwerg'], hand: ['schnapper'], kraft: 40 }).spiele('schnapper')
    expect(p.l.kraft).toBe(44)
  })
})

describe('Leckerli', () => {
  it.each([
    ['kauknochen', (p: ReturnType<typeof probe>) => p.k.schutz, 10],
    ['quietschente', (p: ReturnType<typeof probe>) => p.g0.zustaende.matt, 3],
    ['rinderohr', (p: ReturnType<typeof probe>) => p.k.puste, 4],
    ['wurstzipfel', (p: ReturnType<typeof probe>) => p.l.kraft, 55],
    ['knallerbse', (p: ReturnType<typeof probe>) => p.g0.kraft, 88],
    ['traubenzucker', (p: ReturnType<typeof probe>) => p.k.hand.length, 7],
    ['drehwurm', (p: ReturnType<typeof probe>) => p.k.schwung, 6],
    ['pfefferkeks', (p: ReturnType<typeof probe>) => p.k.zustaende.biss, 1],
    ['buerste', (p: ReturnType<typeof probe>) => p.k.zustaende.blech, 2],
    ['klette', (p: ReturnType<typeof probe>) => p.k.zustaende.struppig, 4],
    ['stock', (p: ReturnType<typeof probe>) => p.g0.kraft, 95],
  ])('%s', (id, was, erwartet) => {
    const p = probe({ leckerli: [id], kraft: 40 })
    expect(p.tu({ art: 'leckerli', platz: 0 })).toBe(true)
    expect(was(p)).toBe(erwartet)
    expect(p.l.leckerli).toEqual([null, null, null])
  })

  it('wegwerfen leert nur den Platz; mit Ziel braucht es bei mehreren eines', () => {
    const p = probe({ leckerli: ['knallerbse', 'stock'], gegner: ['puppe', 'puppe'] })
    expect(p.tu({ art: 'leckerliWeg', platz: 0 })).toBe(true)
    expect([p.l.leckerli[0], p.g0.kraft]).toEqual([null, 100])
    expect(p.tu({ art: 'leckerli', platz: 1 })).toBe(false)
    expect(p.tu({ art: 'leckerli', platz: 1, ziel: p.g[1]!.nr })).toBe(true)
    expect(p.g[1]!.kraft).toBe(95)
  })
})
