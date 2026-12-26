// Maschinen aus Spec §8: Muster, Absicht und Besonderheiten
import { describe, expect, it, vi } from 'vitest'
import { absichtSchaden, kostenVon, starteKampf, vorschau } from '../../src/sim/kampf.ts'
import { maschine } from '../../src/daten/index.ts'
import { maschinenKraft, maschinenSchaden } from '../../src/sim/rechnen.ts'
import type { Kampfart } from '../../src/sim/typen.ts'
import { lauf, probe, type Probe } from './hilfe-kampf.ts'

vi.mock('../../src/sim/lohn.ts', () => ({
  nachSieg: vi.fn((l: { phase: string }) => {
    l.phase = 'lohn'
  }),
}))

/** Beendet n Züge und gibt die Handlungen der ersten Maschine zurück. */
const handlungen = (p: Probe, n: number) =>
  Array.from({ length: n }, () => {
    p.l.kraft = 72
    return p.zugEnde().finde('gegnerZug')[0]!.zug
  })
const triff = (p: Probe, n: number) => {
  p.g0.schutz = 0
  p.g0.kraft = Math.max(p.g0.kraft, 1)
  p.k.hand.push({ nr: p.k.naechsteNr++, id: 'pfotenhieb', plus: false })
  p.k.zustaende = { biss: n - 4 }
  p.spiele('pfotenhieb', p.g0)
}

describe('Muster und Absicht', () => {
  it('Folge läuft im Kreis, mit `ab` nur ab dieser Stelle', async () => {
    const p = probe({ gegner: ['presse'] })
    expect(handlungen(p, 6)).toEqual(['hoch', 'hoeher', 'runter', 'hoch', 'hoeher', 'runter'])
    const { MASCHINEN } = await import('../../src/daten/index.ts')
    const presse = MASCHINEN.presse!
    MASCHINEN.presse = { ...presse, muster: { art: 'folge', zuege: ['hoch', 'hoeher', 'runter'], ab: 1 } }
    expect(handlungen(probe({ gegner: ['presse'] }), 5)).toEqual([
      'hoch',
      'hoeher',
      'runter',
      'hoeher',
      'runter',
    ])
    MASCHINEN.presse = presse
  })

  it('gewichtete Wahl: nie dreimal dasselbe, alles kommt vor', () => {
    const p = probe({ gegner: ['wuerfler'] })
    const zuege = handlungen(p, 300)
    for (let i = 2; i < zuege.length; i++) expect(new Set(zuege.slice(i - 2, i + 1)).size).toBeGreaterThan(1)
    expect(new Set(zuege)).toEqual(new Set(['a', 'b', 'c']))
    expect(zuege.filter((z) => z === 'a').length).toBeGreaterThan(120)
  })

  it('die Absicht steht vor dem Zug fest und wird genau so ausgeführt', () => {
    const p = probe({ gegner: ['toaster', 'toaster'] })
    for (let i = 0; i < 20; i++) {
      p.l.kraft = 72
      const geplant = p.g.map((g) => g.absicht.zug)
      expect(
        p
          .zugEnde()
          .finde('gegnerZug')
          .map((e) => e.zug),
      ).toEqual(geplant)
    }
  })

  it('handelt von links nach rechts', () => {
    const p = probe({ gegner: ['hammer', 'toaster', 'drohne'] })
    const nrn = p.g.map((g) => g.nr)
    expect(
      p
        .zugEnde()
        .finde('gegnerZug')
        .map((e) => e.nr),
    ).toEqual(nrn)
  })
})

describe('Angezeigter Schaden gleich wirklicher Schaden', () => {
  const pruefe = (p: Probe) => {
    const summe = p.g.reduce((s, g) => {
      const a = absichtSchaden(p.l, g.nr)
      return s + (a ? a.schaden * a.mal : 0)
    }, 0)
    p.l.kraft = p.l.maxKraft = 500
    expect(500 - p.zugEnde().l.kraft).toBe(summe)
    return summe
  }

  it.each([
    [{}, {}, 10],
    [{ biss: 3 }, {}, 13],
    [{ biss: 3, matt: 1 }, {}, 9],
    [{}, { markiert: 2 }, 15],
    // Läuft am eigenen Zugende ab, bevor der Hammer trifft
    [{}, { markiert: 1 }, 10],
  ])('Maschine %j, Held %j: %i', (maschine, held, erwartet) => {
    const p = probe({ gegner: ['hammer'], zustaende: held as Record<string, number> })
    Object.assign(p.g0.zustaende, maschine)
    expect(pruefe(p)).toBe(erwartet)
  })

  it('zählt mit, was dieselbe Handlung vor dem Angriff auflegt', () => {
    expect(pruefe(probe({ gegner: ['kombi'] }))).toBe(10)
    expect(pruefe(probe({ gegner: ['kombi'], zustaende: { blech: 1 } }))).toBe(7)
  })

  it('ab Stufe 1 machen alle ausser den Bossen mehr Schaden, und die Absicht zeigt es', () => {
    const hammer = (stufe: number) => pruefe(probe({ gegner: ['hammer'], stufe }))
    expect([hammer(0), hammer(1), hammer(5)]).toEqual([10, 11, 11])
    // Was ein Boss ruft, ist kein Boss.
    const p = probe({ gruppe: 'bossSchnitter', stufe: 1 })
    expect(maschinenSchaden(p.l, 'schnitter', 25)).toBe(25)
    expect(maschinenSchaden(p.l, 'toaster', 25)).toBe(28)
  })

  it('verstärkte Gruppen, Stufe 2 und 3', () => {
    const p = probe({ gruppe: 'verstaerkt' })
    expect([p.g0.maxKraft, pruefe(p)]).toEqual([160, 13])
    const q = probe({ gruppe: 'verstaerkt', stufe: 3 })
    expect([q.g0.maxKraft, pruefe(q)]).toEqual([166, 14])
    const boss = (stufe: number) => {
      const b = probe({ gruppe: 'bossSchnitter', stufe }).zugEnde().zugEnde()
      return [b.g0.maxKraft, absichtSchaden(b.l, b.g0.nr)]
    }
    expect(boss(0)).toEqual([174, { schaden: 21, mal: 1 }])
    expect(boss(2)).toEqual([181, { schaden: 21, mal: 1 }])
    expect(boss(3)).toEqual([181, { schaden: 23, mal: 1 }])
  })

  it('Stufe 6: in harten Kämpfen 15 % mehr Kraft, auch wer gerufen wird', () => {
    const kraft = (art: Kampfart, stufe: number) => probe({ gegner: ['hammer'], art, stufe }).g0.maxKraft
    expect([5, 6].map((s) => kraft('hart', s))).toEqual([104, 120])
    expect([5, 6].map((s) => kraft('normal', s))).toEqual([104, 104])
    const p = probe({ gegner: ['kuehlschrank'], art: 'hart', stufe: 6 })
    p.g0.absicht = { zug: 'ausgeben' }
    const gerufen = p.zugEnde().g.slice(1)
    expect(gerufen).toHaveLength(2)
    const [von, bis] = maschine('toaster').kraft
    for (const g of gerufen) {
      expect(g.maxKraft).toBeGreaterThanOrEqual(Math.round(von * 1.04 * 1.15))
      expect(g.maxKraft).toBeLessThanOrEqual(Math.round(bis * 1.04 * 1.15))
    }
  })

  it('Stufe 8: Bosse 8 % mehr Kraft, nicht, was sie rufen', () => {
    const l = (stufe: number) => probe({ gruppe: 'bossSchnitter', stufe }).l
    expect([7, 8].map((s) => maschinenKraft(l(s), 'schnitter', 100))).toEqual([104, 112])
    expect([7, 8].map((s) => maschinenKraft(l(s), 'toaster', 100))).toEqual([104, 104])
  })

  it('Stufe 10: alle machen nochmals 10 % mehr Schaden', () => {
    const l = (stufe: number) => probe({ gruppe: 'bossSchnitter', stufe }).l
    for (const id of ['schnitter', 'toaster'])
      expect([9, 10].map((s) => maschinenSchaden(l(s), id, 100))).toEqual([110, 121])
    expect([9, 10].map((stufe) => pruefe(probe({ gegner: ['hammer'], stufe })))).toEqual([11, 12])
  })

  it('null, wenn die Absicht kein Angriff ist oder die Maschine fehlt', () => {
    const p = probe()
    expect([absichtSchaden(p.l, p.g0.nr), absichtSchaden(p.l, 999)]).toEqual([null, null])
  })
})

describe('Akt 1', () => {
  it('Toaster und Waschmaschine: Biss, Schutz, Zerzaust', () => {
    const p = probe({ gegner: ['waschmaschine'] }).zugEnde()
    expect(p.l.kraft).toBe(57)
    p.zugEnde()
    expect([p.g0.schutz, p.k.zustaende]).toEqual([8, { zerzaust: 2 }])
    p.zugEnde()
    expect(p.g0.schutz).toBe(0)
    const t = probe({ gegner: ['toaster'] })
    t.g0.absicht = { zug: 'aufheizen' }
    expect(t.zugEnde().g0.zustaende).toEqual({ biss: 2 })
  })

  it('Drohne: 2 Markiert, der nächste Angriff trifft mit 50 % mehr, danach weicht sie aus', () => {
    const p = probe({ gegner: ['drohne'] }).zugEnde()
    expect(p.k.zustaende).toEqual({ markiert: 2 })
    expect(absichtSchaden(p.l, p.g0.nr)).toEqual({ schaden: 16, mal: 1 })
    p.zugEnde()
    expect(p.l.kraft).toBe(56)
    p.zugEnde()
    expect(p.g0.zustaende).toEqual({ ausweichen: 1 })
    p.k.hand.push({ nr: 900, id: 'schnapper', plus: false })
    const vorher = p.g0.kraft
    expect(p.spiele('schnapper').g0.kraft).toBe(vorher - 3)
    expect(p.zugEnde().g0.zustaende).toEqual({})
  })

  it('Tumbler wird schneller und macht dann Pause', () => {
    const p = probe({ gegner: ['tumbler'] })
    const schaden = Array.from({ length: 6 }, () => {
      p.l.kraft = 72
      return 72 - p.zugEnde().l.kraft
    })
    expect(schaden).toEqual([6, 10, 14, 18, 0, 6])
  })

  it('Mähroboter: höchstens 9 je Karte, bis er angreift', () => {
    const p = probe({
      gegner: ['maehroboter'],
      hand: ['wucht', 'doppelschnapper+', 'wucht'],
      zustaende: { biss: 2 },
    })
    expect(p.spiele('wucht').g0.kraft).toBe(85)
    expect(p.spiele('doppelschnapper').g0.kraft).toBe(76)
    expect(p.l.kraft).toBe(72)
    p.zugEnde()
    expect([p.l.kraft, p.g0.zustaende]).toEqual([51, {}])
    p.k.zustaende = {}
    p.k.hand.push({ nr: 900, id: 'rempler', plus: false })
    expect(p.spiele('rempler').g0.kraft).toBe(63)
    expect(p.zugEnde().g0.zustaende).toEqual({ tarnung: 9 })
  })

  it('Mikrowelle zählt herunter, 28 Schaden in einem Zug beginnen den Countdown neu', () => {
    const p = probe({ gegner: ['mikrowelle'] })
    expect(handlungen(p, 4)).toEqual(['drei', 'zwei', 'eins', 'bing'])
    expect(p.l.kraft).toBe(36)
    const q = probe({ gegner: ['mikrowelle'] })
      .zugEnde()
      .zugEnde()
    triff(q, 27)
    expect([q.g0.absicht.zug, q.arten().includes('abgebrochen')]).toEqual(['eins', false])
    triff(q, 4)
    expect([q.g0.absicht.zug, q.arten().includes('abgebrochen')]).toEqual(['drei', true])
    expect(handlungen(q, 4)).toEqual(['drei', 'zwei', 'eins', 'bing'])
  })

  it('Mikrowelle: Schaden aus zwei Zügen zählt nicht zusammen, und sie schützt andere bis zu deinem Zug', () => {
    const p = probe({ gegner: ['mikrowelle', 'puppe'] })
      .zugEnde()
      .zugEnde()
    triff(p, 24)
    p.zugEnde()
    expect(p.g.map((g) => g.schutz)).toEqual([0, 8])
    triff(p, 24)
    expect(p.g0.absicht.zug).toBe('bing')
  })

  it('Schnitter: bei halber Kraft sofort das neue Muster, mitten in deinem Zug', () => {
    const p = probe({ gegner: ['schnitter'], art: 'boss' }).zugEnde()
    expect([p.g0.schutz, p.g0.zustaende, p.g0.absicht.zug]).toEqual([12, { biss: 2 }, 'maehen'])
    triff(p, 84)
    expect(p.g0.phase).toBe(0)
    triff(p, 15)
    expect([p.g0.phase, p.g0.absicht.zug, p.g0.zustaende]).toEqual([1, 'kreiseln', { biss: 3 }])
    expect(p.finde('gegnerPhase')).toEqual([{ art: 'gegnerPhase', nr: p.g0.nr, phase: 1 }])
    p.k.zustaende = {}
    expect(handlungen(p, 4)).toEqual(['kreiseln', 'wenden', 'nachtanken', 'kreiseln'])
  })

  it('Phasenwechsel im eigenen Zug der Maschine: Die neue Handlung geht nicht verloren', () => {
    const p = probe({ gegner: ['schnitter'], zustaende: { struppig: 3 } }).zugEnde()
    p.g0.kraft = 88
    p.g0.schutz = 0
    p.zugEnde()
    expect([p.g0.kraft, p.g0.phase, p.g0.absicht.zug, p.g0.stelle]).toEqual([79, 1, 'kreiseln', 0])
  })
})

describe('Akt 2', () => {
  it('Geschirrspüler: Schutz verfällt nicht, Schrauben landen in der Ablage', () => {
    const p = probe({ gegner: ['geschirrspueler'] }).zugEnde()
    expect([p.g0.schutz, p.ids('ablage').filter((id) => id === 'schraube')]).toEqual([
      20,
      ['schraube', 'schraube'],
    ])
    expect(p.zugEnde().g0.schutz).toBe(20)
  })

  it('Boiler platzt nur unter Druck', () => {
    const ohne = probe({ gegner: ['boiler', 'puppe'], hand: ['wucht'] })
    ohne.spiele('wucht', ohne.g0)
    expect([ohne.l.kraft, ohne.arten().includes('geplatzt')]).toEqual([72, false])
    const mit = probe({ gegner: ['boiler', 'puppe'] }).zugEnde()
    expect(mit.g0.zustaende).toEqual({ druck: 1 })
    mit.k.schutz = 4
    triff(mit, 96)
    expect([mit.l.kraft, mit.k.schutz]).toEqual([62, 0])
    expect(mit.arten().filter((a) => ['besiegt', 'geplatzt'].includes(a))).toEqual(['besiegt', 'geplatzt'])
    expect(
      probe({ gegner: ['boiler'] })
        .zugEnde()
        .zugEnde().g0.zustaende,
    ).toEqual({})
  })

  it('Backofen: 9 je Ölfleck im Kampf, verbrauchte zählen nicht', () => {
    const p = probe({ gegner: ['backofen'] }).zugEnde()
    expect(absichtSchaden(p.l, p.g0.nr)).toEqual({ schaden: 18, mal: 1 })
    p.k.verbraucht.push(p.k.ablage.pop()!)
    p.k.hand.push({ nr: 901, id: 'oelfleck', plus: false }, { nr: 902, id: 'oelfleck', plus: false })
    const angezeigt = absichtSchaden(p.l, p.g0.nr)!.schaden
    expect(angezeigt).toBe(27)
    expect(p.zugEnde().finde('schaden').at(-1)!.kraft).toBe(angezeigt)
  })

  it('Kühlschrank: Eisfach verteuert die erste Karte, Toaster kommen dazu, höchstens vier', () => {
    const p = probe({ gegner: ['kuehlschrank'], hand: ['schnapper', 'schnapper', 'anlauf'], puste: 3 })
    expect(p.k.hand.map((c) => kostenVon(p.l, c))).toEqual([2, 2, 1])
    p.spiele('schnapper')
    expect([p.k.puste, ...p.k.hand.map((c) => kostenVon(p.l, c))]).toEqual([1, 1, 0])
    p.zugEnde()
    expect(p.g.map((g) => g.id)).toEqual(['kuehlschrank', 'toaster', 'toaster'])
    expect(p.finde('gegnerNeu')).toHaveLength(2)
    expect(p.finde('gegnerZug')).toHaveLength(1)
    expect(handlungen(p, 3)).toEqual(['tuer', 'eiswuerfel', 'ausgeben'])
    expect(p.g).toHaveLength(4)
    expect(new Set(p.g.map((g) => g.nr)).size).toBe(4)
  })

  it('Kehrmaschine saugt nach dem Ziehen 2 Karten ein und gibt sie nach 12 Schaden zurück', () => {
    const p = probe({ gegner: ['kehrmaschine'], deck: Array<string>(12).fill('ducken') }).zugEnde()
    expect([p.k.hand.length, p.g0.eingesaugt!.karten.length]).toEqual([3, 2])
    const weg = p.g0.eingesaugt!.karten.map((c) => c.nr)
    expect(p.finde('eingesaugt')).toEqual([{ art: 'eingesaugt', nr: p.g0.nr, karten: weg }])
    triff(p, 11)
    expect(p.g0.eingesaugt!.rest).toBe(1)
    triff(p, 4)
    expect(p.g0).not.toHaveProperty('eingesaugt')
    expect(p.k.hand.map((c) => c.nr)).toEqual(expect.arrayContaining(weg))
  })

  it('Klapperkiste holt beim Mischen Eingesaugtes zurück: Die Hand bleibt bei 10, keine Karte geht verloren', () => {
    const p = probe({
      gegner: ['kehrmaschine'],
      relikte: ['klapperkiste'],
      hand: ['schwanzjagd', ...Array<string>(9).fill('ducken')],
      ablage: ['schnapper', 'schnapper', 'schnapper'],
      puste: 3,
    })
    const [a, b] = p.k.ablage.splice(0, 2)
    p.k.ablage.push({ nr: p.k.naechsteNr++, id: 'schnapper', plus: false })
    Object.assign(p.g0, { schutz: 0, eingesaugt: { karten: [a!, b!], rest: 3 } })
    const alle = () => [p.k.hand, p.k.zug, p.k.ablage, p.k.verbraucht].flat().length
    const vorher = alle() + 2
    p.spiele('schwanzjagd', p.g0)
    expect(p.finde('gemischt')).toHaveLength(1)
    expect(p.finde('karteZurueck')).toHaveLength(2)
    expect(p.k.hand).toHaveLength(10)
    expect(p.finde('handVoll')).toHaveLength(1)
    expect(alle()).toBe(vorher)
  })

  it('beendet die Klapperkiste beim Mischen den Kampf, wird nicht weitergezogen', () => {
    const p = probe({
      gegner: ['puppe'],
      relikte: ['klapperkiste'],
      hand: ['schnueffeln'],
      ablage: ['ducken', 'ducken', 'ducken'],
      puste: 3,
    })
    Object.assign(p.g0, { kraft: 4, schutz: 0 })
    p.spiele('schnueffeln')
    expect(p.finde('gemischt')).toHaveLength(1)
    expect(p.finde('gezogen')).toEqual([])
    expect(p.l.phase).toBe('lohn')
  })

  it('Kehrmaschine: Fällt sie aus, kommen die Karten zurück, bei voller Hand in die Ablage', () => {
    const p = probe({ gegner: ['kehrmaschine', 'puppe'], deck: Array<string>(12).fill('ducken') }).zugEnde()
    while (p.k.hand.length < 9) p.k.hand.push({ nr: p.k.naechsteNr++, id: 'ducken', plus: false })
    const vorher = p.k.ablage.length
    p.g0.kraft = 1
    triff(p, 4)
    expect(p.finde('karteZurueck')).toHaveLength(2)
    expect([p.k.hand.length, p.k.ablage.length]).toEqual([10, vorher + 2])
  })
})

describe('Akt 3', () => {
  it('Laufband macht andere schneller, die Presse droht zwei Runden', () => {
    const p = probe({ gegner: ['laufband', 'presse'] })
    const presse = () => absichtSchaden(p.l, p.g[1]!.nr)
    expect(presse()).toBeNull()
    p.zugEnde()
    expect(p.g.map((g) => g.zustaende)).toEqual([{}, { schnell: 2 }])
    expect(presse()).toBeNull()
    p.zugEnde()
    expect(presse()).toEqual({ schaden: 34 + 2, mal: 1 })
    p.l.kraft = 72
    expect(
      p
        .zugEnde()
        .finde('schaden')
        .map((e) => e.kraft),
    ).toEqual([8, 36])
  })

  it('Doppelschicht: Fällt eine aus, bekommt die andere 5 Biss', () => {
    const p = probe({ gegner: ['schichtofen', 'schichtboiler'], hand: ['wucht'] })
    p.spiele('wucht', p.g0)
    expect(p.g.map((g) => [g.id, g.zustaende])).toEqual([['schichtboiler', { biss: 5 }]])
  })

  it('Das Werk: Schild je Runde, dann Maschinen, dann steigender Biss', () => {
    const p = probe({ gegner: ['werk'], art: 'boss' }).zugEnde()
    expect(p.g0.schutz).toBe(10)
    triff(p, 170)
    expect([p.g0.phase, p.g0.absicht.zug]).toEqual([1, 'auswerfen'])
    p.k.zustaende = {}
    p.l.kraft = 72
    p.zugEnde()
    expect([p.g.length, p.g0.schutz]).toEqual([3, 0])
    triff(p, 150)
    expect([p.g0.phase, p.g0.zustaende]).toEqual([2, { biss: 6 }])
    p.k.zustaende = {}
    p.l.kraft = 72
    expect(p.zugEnde().g0.zustaende).toEqual({ biss: 11 })
  })

  it('ein Schlag über zwei Schwellen löst beide Phasen aus', () => {
    const p = probe({ gegner: ['werk'] })
    triff(p, 310)
    expect([p.g0.phase, p.g0.absicht.zug, p.finde('gegnerPhase').length]).toEqual([2, 'gluehen', 2])
  })
})

it('Versatz: Gleiche Maschinen handeln nicht im Gleichschritt und laufen danach im Muster weiter', () => {
  const p = probe({ gruppe: 'luftraum' })
  const drohnen = () => p.g.slice(0, 3).map((g) => g.absicht.zug)
  expect(drohnen()).toEqual(['anpeilen', 'stoss', 'ausweichen'])
  p.l.kraft = p.l.maxKraft = 5000
  p.zugEnde()
  expect(drohnen()).toEqual(['stoss', 'ausweichen', 'anpeilen'])
  // Ohne Angabe beginnt jede vorne, auch gerufene.
  expect(probe({ gegner: ['drohne', 'drohne'] }).g.map((g) => g.stelle)).toEqual([0, 0])
})

describe('Vorschau', () => {
  const o = { hand: ['doppelschnapper', 'imVorbeirennen', 'wucht', 'wirbelwind', 'einrollen'] }

  it.each([
    [{ biss: 1 }, {}, 0],
    [{ matt: 1 }, { markiert: 1 }, 5],
    [{ biss: 4 }, { ausweichen: 1 }, 3],
    [{ biss: 4 }, { tarnung: 9 }, 0],
    [{}, { struppig: 2 }, 0],
  ])('gleicht dem wirklichen Treffer: Held %j, Ziel %j, Schutz %i', (held, ziel, schutz) => {
    const p = probe({ ...o, zustaende: held as Record<string, number> })
    Object.assign(p.g0.zustaende, ziel)
    p.g0.schutz = schutz
    const eingefroren = structuredClone(p.l)
    const v = vorschau(p.l, p.nr('doppelschnapper'))
    expect(p.l).toEqual(eingefroren)
    p.spiele('doppelschnapper')
    expect(v.gegner).toEqual([
      { nr: p.g0.nr, kraft: 100 - p.g0.kraft, schutz: schutz - p.g0.schutz, ko: false },
    ])
    expect(v.gegner[0]!.kraft).toBeGreaterThan(0)
  })

  it('zeigt k.o., Schutz und nur sichere Ziele; Sieg und Kosten bleiben ohne Folgen', () => {
    const p = probe({ ...o, puste: 0, schwung: 5 })
    expect(vorschau(p.l, p.nr('wucht'))).toEqual({
      gegner: [{ nr: p.g0.nr, kraft: 100, schutz: 0, ko: true }],
      schutz: 0,
    })
    expect(vorschau(p.l, p.nr('einrollen')).schutz).toBe(12)
    expect(vorschau(p.l, p.nr('wirbelwind')).gegner[0]!.kraft).toBe(30)
    const q = probe({ ...o, gegner: ['puppe', 'puppe'], schwung: 5 })
    expect(vorschau(q.l, q.nr('wirbelwind')).gegner.map((g) => g.kraft)).toEqual([0, 0])
    expect(vorschau(q.l, q.nr('imVorbeirennen'), q.g[1]!.nr)).toMatchObject({
      gegner: [{ kraft: 0 }, { kraft: 4 }],
      schutz: 3,
    })
  })
})

it('starteKampf: Karten sind Kopien, das Deck bleibt, wie es ist', () => {
  const l = lauf({ deck: ['ducken', 'schnapper'] })
  probe()
  starteKampf(l, 'verstaerkt', [])
  l.kampf!.hand[0]!.plus = true
  expect(l.deck.every((c) => !c.plus)).toBe(true)
})
