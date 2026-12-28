// Gaius: Sollzahlen und Proben (docs/spec-hunde.md §2). Was für alle Hunde gilt, prüft pruefung.ts.
import { describe, expect, it } from 'vitest'
import { alsText, zustandstext } from '../../../src/daten/kartentext.ts'
import { kostenVon } from '../../../src/sim/kampf.ts'
import { standfest, wuchtJetzt } from '../../../src/sim/rechnen.ts'
import type { Aufbau } from '../../sim/hilfe-kampf.ts'
import { type Hundeprobe, probe } from '../../sim/hunde/hilfe.ts'
import { pruefeHund } from './pruefung.ts'

const gaius = (o: Aufbau): Hundeprobe => probe({ held: 'gaius', puste: 9, ...o })
/** Spielt eine Karte allein auf der Hand */
const nach = (id: string, o: Aufbau = {}): Hundeprobe => {
  const p = gaius({ hand: [id], ...o })
  return p.spiele(id.replace('+', ''), p.g0)
}
const DREI = { gegner: ['puppe', 'puppe', 'puppe'] }
const SECHS = Array<string>(6).fill('ducken')

pruefeHund('gaius', {
  karten: { start: 4, klein: 11, mittel: 10, selten: 5 },
  relikte: { start: 1, klein: 1, mittel: 2, selten: 2 },
  leckerli: 1,
  pakete: { mitAnlauf: 150, festgewachsen: 500 },
  deck: { pranke: 4, hinsetzen: 4, schulterstoss: 1, breitMachen: 1 },
  relikteImKampf: {
    breitesHalsband: () => {
      const p = gaius({ relikte: ['breitesHalsband'], hand: ['schubs', 'schubs', 'schubs'], schutz: 8 })
      expect(p.spiele('schubs').k.schutz).toBe(4)
      // 4 → 2, dazu 3
      expect(p.spiele('schubs').k.schutz).toBe(5)
      expect(p.spiele('schubs').k.schutz).toBe(2)
    },
    tuerstopper: () => {
      const p = nach('schulterstoss', { relikte: ['tuerstopper'], schutz: 10 })
      expect([p.verlust(), p.k.schutz]).toEqual([[11], 5])
    },
    sandsack: () => {
      expect(gaius({ relikte: ['sandsack'], schutz: 40 }).zugEnde().k.schutz).toBe(15)
    },
    igelkissen: () => {
      const p = gaius({ relikte: ['igelkissen'], gegner: ['viermal', 'puppe'], schutz: 40 })
      expect(p.zugEnde().verlust()).toEqual([3, 3])
      expect(p.zugEnde().verlust()).toEqual([6, 6])
    },
    grundstein: () => {
      const puste = (schutz: number) => gaius({ relikte: ['grundstein'], schutz, puste: 0 }).zugEnde().k.puste
      expect([puste(19), puste(20)]).toEqual([3, 4])
    },
    stossstange: () => {
      const p = gaius({ relikte: ['stossstange'], hand: ['schubs', 'schubs'], zug: SECHS })
      expect(p.spiele('schubs').ids('hand')).toEqual(['schubs', 'ducken', 'ducken'])
      expect(p.spiele('schubs').ids('hand')).toEqual(['ducken', 'ducken'])
    },
  },
})

describe('Rempler: [Karte, Schutz, Schaden je Maschine, Schutz danach]', () => {
  it.each([
    ['schulterstoss', 10, [9, 0, 0], 5],
    ['schulterstoss+', 10, [12, 0, 0], 5],
    ['schulterstoss', 0, [4, 0, 0], 0],
    ['kopfVoran', 10, [18, 0, 0], 5],
    ['kopfVoran+', 10, [21, 0, 0], 5],
    ['durchmarsch', 11, [8, 8, 8], 5],
    ['durchmarsch+', 11, [10, 10, 10], 5],
    ['schubs', 10, [7, 0, 0], 5],
    ['schubs+', 10, [10, 0, 0], 5],
    ['abrissbirne', 20, [30, 0, 0], 10],
    ['abrissbirne+', 20, [40, 0, 0], 10],
    ['erdrutsch', 10, [24, 24, 24], 5],
    ['erdrutsch+', 10, [29, 29, 29], 5],
  ])('%s bei %i Schutz', (id, schutz, verlust, rest) => {
    const p = nach(id, { ...DREI, schutz })
    expect([p.verlust(), p.k.schutz]).toEqual([verlust, rest])
  })

  it('Tür eindrücken zieht je 5 Wucht', () => {
    const karten = (schutz: number) => nach('tuerEindruecken', { schutz, zug: SECHS }).ids('hand').length
    expect([karten(8), karten(9), karten(20)]).toEqual([0, 1, 2])
  })

  it('Übergewicht stapelt, der Zuschlag kostet keinen Schutz', () => {
    const p = gaius({ hand: ['uebergewicht', 'uebergewicht+', 'schulterstoss'], schutz: 10 })
    p.spiele('uebergewicht').spiele('uebergewicht')
    expect(wuchtJetzt(p.l)).toEqual({ schutz: 5, wucht: 12 })
    p.spiele('schulterstoss')
    expect([p.verlust(), p.k.schutz]).toEqual([[16], 5])
  })

  it('Unbeirrbar gilt für alle Rempler dieses Zugs, danach nicht mehr; ausgebaut dazu 5 Schutz', () => {
    const p = gaius({ hand: ['unbeirrbar+', 'schubs', 'schubs'], schutz: 10 })
    expect(kostenVon(p.l, p.k.hand[0]!)).toBe(0)
    p.spiele('unbeirrbar').spiele('schubs').spiele('schubs')
    expect([p.verlust(), p.k.schutz, p.ids('verbraucht')]).toEqual([[20], 15, []])
    expect(wuchtJetzt(p.zugEnde().l)).toEqual({ schutz: 5, wucht: 5 })
  })

  it('Kraftbrühe: 8 Schutz und Rempler gratis', () => {
    const p = gaius({ hand: ['schulterstoss'], leckerli: ['kraftbruehe'] })
    p.tu({ art: 'leckerli', platz: 0 })
    p.spiele('schulterstoss')
    expect([p.verlust(), p.k.schutz]).toEqual([[8], 8])
  })
})

describe('Schutz', () => {
  it.each([
    ['pranke', 14, 7],
    ['pranke', 15, 8],
    ['pranke+', 15, 10],
  ])('%s bei %i Schutz: %i Schaden, kein Schutz weg', (id, schutz, schaden) => {
    const p = nach(id, { schutz })
    expect([p.verlust(), p.k.schutz]).toEqual([[schaden], schutz])
  })

  it.each([
    ['hinsetzen', 14, 7],
    ['hinsetzen+', 15, 10],
    ['breitMachen', 0, 12],
    ['breitMachen+', 0, 14],
  ])('%s bei %i Schutz gibt %i dazu', (id, schutz, mehr) => {
    expect(nach(id, { ...DREI, schutz }).k.schutz).toBe(schutz + mehr)
  })

  it('Anlehnen macht erst ab 10 Schutz matt', () => {
    expect(nach('anlehnen', { schutz: 9 }).g0.zustaende).toEqual({})
    expect(nach('anlehnen', { schutz: 10 }).g0.zustaende).toEqual({ matt: 1 })
  })

  it('Nachlegen zählt den eben erhaltenen Schutz mit', () => {
    const karten = (schutz: number) => nach('nachlegen', { schutz, zug: SECHS }).ids('hand').length
    expect([karten(7), karten(8)]).toEqual([0, 1])
  })

  it('Massiv: ab 20 Schutz Puste und Karten, sonst Schutz', () => {
    const stand = (id: string, schutz: number) => {
      const p = nach(id, { schutz, zug: SECHS, puste: 1 })
      return [p.k.puste, p.k.schutz, p.ids('hand').length, p.ids('verbraucht').length]
    }
    expect(stand('massiv', 19)).toEqual([0, 27, 0, 1])
    expect(stand('massiv', 20)).toEqual([2, 20, 1, 1])
    expect(stand('massiv+', 20)).toEqual([2, 20, 2, 1])
  })

  it('Winterschlaf: im nächsten Zug zwei Karten mehr, danach wieder fünf', () => {
    const p = nach('winterschlaf', { zug: Array<string>(20).fill('ducken') })
    expect([p.k.schutz, p.zugEnde().k.hand.length, p.zugEnde().k.hand.length]).toEqual([13, 7, 5])
  })

  it('Winterspeck: 3 Erholung heilen am Zugende', () => {
    const p = nach('winterspeck', { kraft: 40 })
    expect([p.k.schutz, p.zugEnde().l.kraft]).toEqual([5, 43])
  })

  it('Schwerpunkt hebt Standfest an und stapelt', () => {
    const p = gaius({ hand: ['schwerpunkt', 'schwerpunkt+'], schutz: 40 })
    p.spiele('schwerpunkt').spiele('schwerpunkt')
    expect([standfest(p.l), p.zugEnde().k.schutz]).toEqual([25, 25])
  })

  it.each([
    ['denkmal', 5],
    ['denkmal+', 7],
  ])('%s: bei 22 Schutz %i Schaden an alle, der Schutz bleibt dabei', (id, schaden) => {
    const p = nach(id, { ...DREI, schutz: 22 }).zugEnde()
    expect([p.verlust(), p.k.schutz]).toEqual([[schaden, schaden, schaden], 10])
  })

  it('Zwei Denkmäler wirken doppelt, gerundet wird je Denkmal; ausgebaut zählt es für sich', () => {
    const schaden = (...hand: string[]) => {
      const p = gaius({ hand, schutz: 23 })
      for (const id of hand) p.spiele(id.replace('+', ''))
      return p.zugEnde().verlust()
    }
    // 23 Schutz: 5 je Denkmal, 7 je ausgebautes
    expect(schaden('denkmal', 'denkmal')).toEqual([10])
    expect(schaden('denkmal+', 'denkmal+')).toEqual([14])
    expect(schaden('denkmal', 'denkmal+')).toEqual([12])
    expect(alsText(zustandstext('denkmal', 2))).toBe('Zugende: 2 Schaden je 4 Schutz an alle.')
  })

  it('Machtwort: je 8, ausgebaut je 6 Schutz', () => {
    const matt = (id: string, schutz: number) =>
      nach(id, { ...DREI, schutz }).k.gegner.map((g) => g.zustaende.matt ?? 0)
    expect([matt('machtwort', 7), matt('machtwort', 24), matt('machtwort+', 24)]).toEqual([
      [0, 0, 0],
      [3, 3, 3],
      [4, 4, 4],
    ])
  })

  it('Sitzstreik macht alle matt, Im Weg stehen markiert das Ziel', () => {
    const p = nach('sitzstreik', DREI)
    expect([p.k.schutz, p.g.map((g) => g.zustaende)]).toEqual([11, [{ matt: 1 }, { matt: 1 }, { matt: 1 }]])
    const q = nach('imWegStehen', DREI)
    expect([q.k.schutz, q.g.map((g) => g.zustaende)]).toEqual([7, [{ markiert: 1 }, {}, {}]])
  })
})

describe('Struppig', () => {
  it.each([
    ['borstenhieb', [11, 0, 0]],
    ['borstenhieb+', [13, 0, 0]],
    ['stachelwalze', [9, 9, 9]],
    ['stachelwalze+', [12, 12, 12]],
  ])('%s bei 3 Struppig', (id, verlust) => {
    expect(nach(id, { ...DREI, zustaende: { struppig: 3 } }).verlust()).toEqual(verlust)
  })

  it('Quer liegen, Grollen und Festbeissen geben es', () => {
    const struppig = (id: string) => nach(id).k.zustaende.struppig
    expect(['querLiegen', 'grollen', 'grollen+', 'festbeissen'].map(struppig)).toEqual([1, 2, 3, 2])
  })

  it('Igelfell: am Zugende erst ab 15 Schutz', () => {
    const struppig = (schutz: number) => nach('igelfell', { schutz }).zugEnde().k.zustaende.struppig
    expect([struppig(14), struppig(15)]).toEqual([undefined, 1])
  })

  it('Nachtragend: Schutz bei jedem Treffer, auch wenn der Schutz alles abfängt', () => {
    const p = nach('nachtragend', { gegner: ['viermal'], schutz: 30 }).zugEnde()
    // 30 − 4 × 5 + 4 × 1 = 14, davon hält Standfest 10
    expect(p.finde('schutz').map((e) => e.n)).toEqual([1, 1, 1, 1])
    expect([p.l.kraft, p.k.schutz]).toEqual([72, 10])
  })

  it('Miese Laune: Biss nur beim ersten Treffer je Zug, in jedem Zug wieder', () => {
    const p = nach('mieseLaune', { gegner: ['viermal'] })
    expect([p.zugEnde().k.zustaende.biss, p.zugEnde().k.zustaende.biss]).toEqual([1, 2])
  })
})
