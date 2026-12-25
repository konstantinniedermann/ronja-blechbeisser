// Grundregeln aus Spec §4
import { describe, expect, it, vi } from 'vitest'
import { probe } from './hilfe-kampf.ts'

vi.mock('../../src/sim/lohn.ts', () => ({
  nachSieg: vi.fn((l: { phase: string }) => {
    l.phase = 'lohn'
  }),
}))

const acht = Array<string>(8).fill('ducken')

describe('Zug', () => {
  it('beginnt mit 3 Puste und 5 Karten; Puste verfällt, die Hand geht in die Ablage', () => {
    const p = probe({ deck: Array<string>(12).fill('ducken') })
    expect([p.k.puste, p.k.hand.length, p.k.zug.length, p.k.runde]).toEqual([3, 5, 7, 1])
    p.spiele('ducken').zugEnde()
    expect([p.k.puste, p.k.hand.length, p.k.zug.length, p.k.ablage.length, p.k.runde]).toEqual([
      3, 5, 2, 5, 2,
    ])
  })

  it('mischt die Ablage, wenn der Nachziehstapel leer ist', () => {
    const p = probe({ hand: ['schwanzjagd', 'schraube'], ablage: ['ducken', 'schnapper'] }).spiele(
      'schwanzjagd',
    )
    expect(p.arten()).toContain('gemischt')
    expect(p.k.hand).toHaveLength(2)
    expect([...p.ids('zug'), ...p.ids('hand')].sort()).toEqual(['ducken', 'schnapper', 'schraube'])
    expect([p.ids('ablage'), p.ids('verbraucht')]).toEqual([[], ['schwanzjagd']])
  })

  it('hört bei 10 Handkarten auf zu ziehen', () => {
    const p = probe({
      leckerli: ['traubenzucker'],
      hand: [...acht, 'ducken'],
      zug: ['ducken', 'ducken', 'ducken'],
    })
    p.tu({ art: 'leckerli', platz: 0 })
    expect([p.k.hand.length, p.k.zug.length]).toEqual([10, 2])
    expect(p.arten()).toContain('handVoll')
  })

  it('zieht nichts, wenn beide Stapel leer sind', () => {
    const p = probe({ hand: ['schwanzjagd'] }).spiele('schwanzjagd')
    expect(p.k.hand).toEqual([])
  })

  it('Angeboren ist in der ersten Hand, Bleibt bleibt, Flüchtig wird am Zugende verbraucht', () => {
    for (const seed of ['A', 'B', 'C', 'D']) {
      expect(probe({ seed, deck: [...acht, ...acht, 'zuerst'] }).ids('hand')).toContain('zuerst')
    }
    const p = probe({
      relikte: ['rudelfoto'],
      hand: ['bleibtHier', 'russ', 'ausreisser', 'ducken'],
      zug: [...acht],
    })
    p.zugEnde()
    expect(p.ids('hand')).toEqual(['bleibtHier', ...Array<string>(5).fill('ducken')])
    expect(p.ids('verbraucht')).toEqual(['russ', 'ausreisser'])
    expect(p.ids('ablage')).toEqual(['ducken'])
    expect(p.g0.kraft).toBe(96)
  })

  it('Schutz verfällt erst zu Beginn des nächsten eigenen Zugs', () => {
    const p = probe({ gegner: ['hammer'], schutz: 12 }).zugEnde()
    expect(p.l.kraft).toBe(72)
    expect(p.k.schutz).toBe(0)
    expect(p.finde('schutzWeg')).toEqual([{ art: 'schutzWeg', wer: 'held', n: 2 }])
  })
})

describe('Schaden und Schutz', () => {
  it.each([
    ['nur Biss', { biss: 3 }, {}, 9],
    ['Matt rundet ab', { matt: 1 }, {}, 4],
    ['Markiert', {}, { markiert: 1 }, 9],
    ['alles zusammen rundet erst am Schluss', { biss: 1, matt: 1 }, { markiert: 1 }, 7],
    ['Ausweichen halbiert', { biss: 1 }, { ausweichen: 1 }, 3],
  ])('%s', (_, held, ziel, erwartet) => {
    const p = probe({ hand: ['schnapper'], zustaende: held })
    Object.assign(p.g0.zustaende, ziel)
    p.spiele('schnapper')
    expect(p.g0.kraft).toBe(100 - erwartet)
  })

  it('geht zuerst auf den Schutz', () => {
    const p = probe({ hand: ['schnapper', 'schnapper'] })
    p.g0.schutz = 8
    p.spiele('schnapper')
    expect([p.g0.schutz, p.g0.kraft]).toEqual([2, 100])
    p.spiele('schnapper')
    expect([p.g0.schutz, p.g0.kraft]).toEqual([0, 96])
    expect(p.finde('schaden')).toEqual([
      { art: 'schaden', wer: p.g0.nr, kraft: 4, schutz: 2, quelle: 'angriff' },
    ])
  })

  it('Flink und Zerzaust zählen für Karten, nicht für Relikte und Leckerli', () => {
    const p = probe({
      hand: ['ducken'],
      leckerli: ['kauknochen'],
      zustaende: { flink: 2, zerzaust: 1 },
    }).spiele('ducken')
    expect(p.k.schutz).toBe(5)
    p.tu({ art: 'leckerli', platz: 0 })
    expect(p.k.schutz).toBe(15)
  })
})

describe('Zustände', () => {
  it('Matt, Markiert und Zerzaust sinken am eigenen Zugende um 1, bei Held und Maschine', () => {
    const p = probe({ zustaende: { matt: 2, markiert: 1, zerzaust: 3, biss: 2, flink: 1, struppig: 1 } })
    Object.assign(p.g0.zustaende, { matt: 1, markiert: 2, biss: 4 })
    p.zugEnde()
    expect(p.k.zustaende).toEqual({ matt: 1, zerzaust: 2, biss: 2, flink: 1, struppig: 1 })
    expect(p.g0.zustaende).toEqual({ markiert: 1, biss: 4 })
  })

  it('Matt an der Maschine schwächt noch ihren nächsten Angriff', () => {
    const p = probe({ gegner: ['hammer'], hand: ['anknurren'] }).spiele('anknurren')
    p.zugEnde()
    expect(p.l.kraft).toBe(72 - 7)
    expect(p.zugEnde().l.kraft).toBe(72 - 7 - 10)
  })

  it('Struppig trifft je Treffer zurück', () => {
    const p = probe({ gegner: ['waschmaschine'], zustaende: { struppig: 3 } })
    const vorher = p.g0.kraft
    p.zugEnde()
    expect(p.g0.kraft).toBe(vorher - 9)
  })

  it('Struppig des Gegners trifft den Angreifer, zuerst den Schutz', () => {
    const p = probe({ gegner: ['igel', 'puppe'], hand: ['doppelschnapper'], schutz: 2 })
    p.g0.kraft = 60
    p.spiele('doppelschnapper', p.g0)
    expect([p.k.schutz, p.l.kraft]).toEqual([0, 72 - 8])
  })

  it('Erholung heilt am Zugende und sinkt danach, auch an Maschinen', () => {
    const p = probe({ kraft: 50, zustaende: { erholung: 3 }, gegner: ['schlaefer'] })
    p.g0.kraft = 40
    p.zugEnde()
    expect([p.l.kraft, p.k.zustaende.erholung]).toEqual([53, 2])
    expect([p.g0.kraft, p.g0.zustaende.erholung]).toEqual([43, 2])
    p.zugEnde().zugEnde()
    expect([p.l.kraft, p.k.zustaende]).toEqual([56, {}])
  })

  it('Kuscheldecke hält den Schutz und sinkt je Zugbeginn', () => {
    const p = probe({ schutz: 9, zustaende: { decke: 2 } }).zugEnde()
    expect([p.k.schutz, p.k.zustaende.decke]).toEqual([9, 1])
    p.zugEnde()
    expect([p.k.schutz, p.k.zustaende.decke]).toEqual([9, undefined])
    expect(p.zugEnde().k.schutz).toBe(0)
  })

  it('Dickes Blech wehrt einen schlechten Zustand ab, gute lässt es durch', () => {
    const p = probe({ gegner: ['drohne'], hand: ['sturkopf', 'kurzAntaeuschen'], zustaende: { blech: 1 } })
    p.spiele('kurzAntaeuschen')
    expect(p.k.zustaende).toEqual({ blech: 1, taeuschung: 1 })
    p.zugEnde()
    expect(p.k.zustaende).toEqual({ taeuschung: 1 })
    expect(p.finde('abgewehrt')).toEqual([{ art: 'abgewehrt', wer: 'held', z: 'markiert' }])
  })

  it('Was eine Maschine auflegt, wirkt im nächsten eigenen Zug voll', () => {
    const p = probe({ gegner: ['waschmaschine'], deck: [...acht] })
      .zugEnde()
      .zugEnde()
    expect(p.k.zustaende).toEqual({ zerzaust: 2 })
    expect(p.spiele('ducken').k.schutz).toBe(3)
    p.zugEnde()
    expect(p.k.zustaende).toEqual({ zerzaust: 1 })
    expect(p.spiele('ducken').k.schutz).toBe(3)
  })
})

describe('Ziele', () => {
  it('eine einzige Maschine muss man nicht nennen, bei mehreren braucht es ein gültiges Ziel', () => {
    expect(probe({ hand: ['schnapper'] }).spiele('schnapper').g0.kraft).toBe(94)
    const p = probe({ gegner: ['zwerg', 'puppe', 'puppe'], hand: ['schnapper', 'schnapper'] })
    const nr = p.nr('schnapper')
    const tot = p.g0.nr
    expect(p.tu({ art: 'spiele', nr })).toBe(false)
    expect(p.tu({ art: 'spiele', nr, ziel: 999 })).toBe(false)
    p.spiele('schnapper', p.g0)
    expect(p.tu({ art: 'spiele', nr: p.nr('schnapper'), ziel: tot })).toBe(false)
    expect(p.k.puste).toBe(2)
  })

  it('Mehrfachtreffer auf ein gefallenes Ziel verpuffen', () => {
    const p = probe({ gegner: ['zwerg', 'puppe'], hand: ['doppelschnapper+'] })
    p.spiele('doppelschnapper', p.g0)
    expect(p.finde('angriff')).toHaveLength(1)
    expect(p.g[0]!.kraft).toBe(100)
  })

  it('zufällige Treffer wählen nur Stehende', () => {
    const p = probe({ gegner: ['zwerg', 'puppe', 'zwerg'], hand: ['wirbelwind'], schwung: 10 }).spiele(
      'wirbelwind',
    )
    expect(p.finde('angriff')).toHaveLength(10)
    expect(p.k.gegner.every((g) => g.kraft >= 0)).toBe(true)
  })
})

describe('Unerlaubtes verändert nichts', () => {
  it.each([
    ['zu teuer', 'einrollen', 1],
    ['unspielbar', 'schraube', 3],
  ])('%s', (_, id, puste) => {
    const p = probe({ hand: [id], puste })
    const vorher = structuredClone(p.l)
    expect(p.tu({ art: 'spiele', nr: p.nr(id) })).toBe(false)
    expect(p.l).toEqual(vorher)
    expect(p.e).toEqual([])
  })

  it('fremde Befehle, leere Plätze und Karten, die nicht da sind', () => {
    const p = probe()
    expect(p.tu({ art: 'spiele', nr: 999 })).toBe(false)
    expect(p.tu({ art: 'waehle', nrn: [] })).toBe(false)
    expect(p.tu({ art: 'leckerli', platz: 0 })).toBe(false)
    expect(p.tu({ art: 'leckerliWeg', platz: 7 })).toBe(false)
    expect(p.tu({ art: 'weiter' })).toBe(false)
  })
})
