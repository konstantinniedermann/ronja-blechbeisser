// Offene Wahl, Tod und Sieg im selben Moment, Grenzen gegen Endlosschleifen, erlaubte Befehle, Zahlen für Texte
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { erlaubtKampf } from '../../src/sim/kampf.ts'
import { nachSieg } from '../../src/sim/lohn.ts'
import type { Lauf } from '../../src/sim/typen.ts'
import { schadenGerechnet, schutzGerechnet, zahlWert } from '../../src/sim/wirkung.ts'
import { type Probe, probe } from './hilfe-kampf.ts'

vi.mock('../../src/sim/lohn.ts', () => ({
  nachSieg: vi.fn((l: { phase: string }) => {
    l.phase = 'lohn'
  }),
}))
beforeEach(() => {
  vi.mocked(nachSieg).mockClear()
})

const viele = (n: number, id = 'ducken') => Array<string>(n).fill(id)
const geladen = (p: Probe): Probe => {
  const neu = Object.assign(Object.create(Object.getPrototypeOf(p) as object) as Probe, p)
  neu.l = JSON.parse(JSON.stringify(p.l)) as Lauf
  return neu
}

describe('Offene Wahl', () => {
  it('Schnüffeln: hält an, wirft ab, zieht und schliesst erst dann ab', () => {
    const p = probe({ hand: ['schnueffeln', 'schnapper', 'anlauf'], zug: ['ducken', 'ducken'] }).spiele(
      'schnueffeln',
    )
    expect(p.arten().at(-1)).toBe('wahlOffen')
    expect(p.k.wahl).toMatchObject({ aus: 'hand', anzahl: 1, tat: 'abwerfen' })
    expect([p.k.schwung, p.ids('ablage')]).toEqual([0, []])
    expect(p.tu({ art: 'zugEnde' })).toBe(false)
    expect(p.tu({ art: 'spiele', nr: p.nr('schnapper') })).toBe(false)
    expect(p.tu({ art: 'waehle', nrn: [] })).toBe(false)
    expect(p.tu({ art: 'waehle', nrn: [999] })).toBe(false)
    p.waehle('anlauf')
    expect([p.k.wahl, p.k.rest, p.k.schwung, p.ids('ablage')]).toEqual([
      null,
      [],
      3,
      ['anlauf', 'schnueffeln'],
    ])
  })

  it('geht nach Speichern und Laden mitten in der Wahl identisch weiter', () => {
    const p = probe({
      hand: ['aufraeumen', 'ducken', 'schnapper', 'anlauf', 'russ', 'pfotenhieb'],
      zug: viele(4),
      relikte: ['adressbuch', 'rudelfoto'],
      zustaende: { doppelt: 1, leitwoelfin: 5 },
    }).spiele('aufraeumen')
    const q = geladen(p)
    expect(q.l).toEqual(p.l)
    for (const wer of [p, q]) {
      wer.waehle('ducken', 'russ')
      // Die Karte wirkt zweimal, also fragt sie nochmals.
      expect(wer.k.wahl).not.toBeNull()
    }
    expect(q.l).toEqual(p.l)
    const r = geladen(q)
    for (const wer of [p, r]) wer.waehle('schnapper', 'anlauf')
    expect(r.l).toEqual(p.l)
    expect(r.e).toEqual(p.e)
    expect([p.k.wahl, p.k.rest, p.ids('ablage')]).toEqual([null, [], ['aufraeumen']])
    // Viermal 1 aus dem Rudelfoto, zweimal 1 aus der Karte
    expect([p.k.schutz, p.g0.kraft, p.k.verbrauchtImKampf]).toEqual([6, 92, 4])
  })

  it('gibt es höchstens so viele Karten wie verlangt, fragt sie nicht', () => {
    const p = probe({ hand: ['schnueffeln', 'ducken'] }).spiele('schnueffeln')
    expect([p.k.wahl, p.ids('ablage')]).toEqual([null, ['schnueffeln']])
    expect(p.ids('hand')).toEqual(['ducken'])
    const q = probe({ hand: ['rufTschiggi'], ablage: ['einrollen'] }).spiele('rufTschiggi')
    expect([q.k.wahl, q.ids('hand')]).toEqual([null, ['einrollen']])
    const leer = probe({ hand: ['rufTschiggi'] }).spiele('rufTschiggi')
    expect([leer.k.wahl, leer.ids('verbraucht')]).toEqual([null, ['rufTschiggi']])
  })

  it('Gute Nase zeigt den Nachziehstapel, ohne die Reihenfolge zu verraten', () => {
    const p = probe({ hand: ['guteNase'], zug: ['ducken', 'schnapper', 'anlauf'] })
    p.k.zug.reverse()
    p.spiele('guteNase')
    expect(p.k.wahl!.nrn).toEqual([...p.k.wahl!.nrn].sort((a, b) => a - b))
    p.waehle('schnapper')
    expect([p.ids('hand'), p.ids('zug')]).toEqual([['schnapper'], ['anlauf', 'ducken']])
  })

  it('ausbauen gilt nur im Kampf und nur für Karten, die es zulassen', () => {
    const p = probe({ hand: ['ausbau', 'schnapper', 'schnapper+', 'schraube'] }).spiele('ausbau')
    expect(p.k.wahl).toBeNull()
    expect(p.k.hand.map((c) => c.plus)).toEqual([true, true, false])
  })
})

describe('Ende', () => {
  it('Sieg: Rest verpufft, dann übernimmt nachSieg genau einmal', () => {
    const p = probe({ gegner: ['zwerg', 'zwerg'], hand: ['wuchtAlle'] }).spiele('wuchtAlle')
    expect([p.l.kraft, p.l.phase]).toEqual([72, 'lohn'])
    expect(nachSieg).toHaveBeenCalledTimes(1)
    expect(p.arten().slice(-2)).toEqual(['besiegt', 'kampfEnde'])
    expect(p.finde('kampfEnde')).toEqual([{ art: 'kampfEnde', sieg: true }])
    expect(p.arten()).not.toContain('laufEnde')
  })

  const verloren = (p: Probe, ende: string) => {
    expect([p.l.phase, p.l.ende, p.l.kraft]).toEqual(['niederlage', ende, 0])
    expect(p.l.kampf).not.toBeNull()
    expect([p.k.wahl, p.k.rest]).toEqual([null, []])
    expect(nachSieg).not.toHaveBeenCalled()
    expect(p.arten().slice(-2)).toEqual(['kampfEnde', 'laufEnde'])
    expect(erlaubtKampf(p.l)).toEqual([])
  }

  it('Struppig: Der letzte Gegner und der Held fallen gleichzeitig – verloren', () => {
    const p = probe({ gegner: ['igel'], hand: ['schnapper'], kraft: 5 }).spiele('schnapper')
    verloren(p, 'igel')
    expect(p.g0.kraft).toBe(0)
    expect(p.arten()).not.toContain('besiegt')
  })

  it('platzender Boiler im eigenen Zug, auch als Letzter', () => {
    const p = probe({ gegner: ['boiler'], hand: ['wucht'], kraft: 10 })
    p.g0.zustaende.druck = 1
    verloren(p.spiele('wucht'), 'boiler')
  })

  it('Boiler platzt, der Held überlebt: gewonnen', () => {
    const p = probe({ gegner: ['boiler'], hand: ['wucht'], kraft: 15 })
    p.g0.zustaende.druck = 1
    p.spiele('wucht')
    expect([p.l.phase, p.l.kraft]).toEqual(['lohn', 1])
  })

  it('Ölfleck am eigenen Zugende: Danach handelt niemand mehr', () => {
    const p = probe({ gegner: ['hammer'], hand: ['oelfleck', 'oelfleck'], kraft: 2 })
    p.g0.schutz = 7
    p.zugEnde()
    expect(p.g0.schutz).toBe(7)
    verloren(p, 'hammer')
    expect(p.finde('schaden')).toHaveLength(1)
    expect(p.finde('gegnerZug')).toEqual([])
  })

  it('Tod mitten in Mehrfachtreffern: Weitere Treffer und Maschinen bleiben aus', () => {
    const p = probe({ gegner: ['waschmaschine', 'hammer'], kraft: 6, zustaende: { struppig: 1 } })
    const vorher = p.g0.kraft
    verloren(p.zugEnde(), 'waschmaschine')
    expect([p.finde('schaden').filter((e) => e.wer === 'held').length, p.g0.kraft]).toEqual([2, vorher - 1])
  })

  it('Struppig des Helden: Fällt die Maschine im Angriff, hört sie auf; war es die letzte, ist gewonnen', () => {
    const p = probe({ gegner: ['waschmaschine'], zustaende: { struppig: 5 } })
    p.g0.kraft = 5
    p.zugEnde()
    expect([p.l.kraft, p.l.phase]).toEqual([67, 'lohn'])
    expect(p.finde('zugBeginn')).toEqual([])
  })

  it('Sieg am Zugende durch einen Haken: Die Maschinen handeln nicht mehr', () => {
    const p = probe({ gegner: ['zwerg'], hand: ['russ'], relikte: ['rudelfoto'], kraft: 1 })
    p.g0.kraft = 2
    expect(p.zugEnde().l.phase).toBe('lohn')
  })
})

describe('Grenzen', () => {
  it('nach 60 Karten endet der Zug von selbst', () => {
    const p = probe({ hand: viele(5, 'ewig'), zug: viele(5, 'ewig') })
    for (let i = 0; i < 59; i++) p.spiele('ewig')
    expect([p.k.gespieltImZug, p.k.runde]).toEqual([59, 1])
    p.spiele('ewig')
    expect(p.arten()).toContain('zugObergrenze')
    expect([p.k.gespieltImZug, p.k.runde]).toEqual([0, 2])
    expect(p.l.zaehler).toMatchObject({ karten: 60, zuege: 2 })
  })

  it('Haken, die sich selbst auslösen, laufen nicht ewig', () => {
    const p = probe({
      hand: ['anknurren', ...viele(8)],
      zug: viele(30, 'russ'),
      relikte: ['kreis', 'adressbuch'],
    })
    p.spiele('anknurren')
    expect(p.e.length).toBeLessThan(5000)
    for (let i = 0; i < 50 && p.k.wahl; i++) p.tu(erlaubtKampf(p.l)[0]!)
    p.zugEnde()
    expect(p.k.runde).toBe(2)
  })
})

describe('erlaubtKampf', () => {
  it('je Karte und Ziel ein Befehl, dazu Leckerli und Zugende', () => {
    const p = probe({
      gegner: ['puppe', 'zwerg', 'puppe'],
      hand: ['schnapper', 'ducken', 'schraube', 'letzteRunde'],
      leckerli: ['kauknochen'],
      puste: 2,
    })
    p.k.gegner[1]!.kraft = 0
    const [a, , b] = p.k.gegner.map((g) => g.nr)
    expect(erlaubtKampf(p.l)).toEqual([
      { art: 'spiele', nr: p.nr('schnapper'), ziel: a },
      { art: 'spiele', nr: p.nr('schnapper'), ziel: b },
      { art: 'spiele', nr: p.nr('ducken') },
      { art: 'leckerli', platz: 0 },
      { art: 'leckerliWeg', platz: 0 },
      { art: 'zugEnde' },
    ])
  })

  it('bei offener Wahl je Karte ein gültiges Beispiel', () => {
    const p = probe({ hand: ['aufraeumen', 'ducken', 'schnapper', 'anlauf'] }).spiele('aufraeumen')
    const befehle = erlaubtKampf(p.l)
    expect(befehle).toHaveLength(3)
    for (const b of befehle) expect(geladen(p).tu(b)).toBe(true)
  })
})

describe('Zahlen für Kartentexte', () => {
  it('ohne Kampf der Grundwert, im Kampf mit allen Zuschlägen', () => {
    const p = probe({ schwung: 6, schutz: 9, zustaende: { biss: 2, flink: 1 }, relikte: ['tennisball'] })
    const jeSchwung = { n: 1, plus: 2, je: 'schwung', mal: 2, malPlus: 1, teiler: 4 } as const
    expect(zahlWert(null, jeSchwung, false)).toBe(1)
    expect([zahlWert(p.l, jeSchwung, false), zahlWert(p.l, jeSchwung, true)]).toEqual([3, 6])
    expect(zahlWert(p.l, { n: 0, je: 'schutz' }, false)).toBe(9)
    expect(zahlWert(p.l, { n: 0, je: 'fehlendeKraft', teiler: 10 }, false)).toBe(0)
    expect([schadenGerechnet(null, 6), schutzGerechnet(null, 5)]).toEqual([6, 5])
    expect([
      schadenGerechnet(p.l, 6),
      schadenGerechnet(p.l, 6, undefined, true),
      schutzGerechnet(p.l, 5),
    ]).toEqual([...[8, 18, 6]])
    p.g0.zustaende.markiert = 1
    expect(schadenGerechnet(p.l, 6, p.g0)).toBe(12)
  })
})
