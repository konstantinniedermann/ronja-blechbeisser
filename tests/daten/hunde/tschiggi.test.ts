// Tschiggi: Sollzahlen und Proben (docs/spec-hunde.md §7). Was für alle Hunde gilt, prüft pruefung.ts.
import { describe, expect, it } from 'vitest'
import { ausbuddeln, z } from '../../../src/daten/bausteine.ts'
import { KARTEN } from '../../../src/daten/index.ts'
import { alsText, kartentext, relikttext } from '../../../src/daten/kartentext.ts'
import { kostenVon } from '../../../src/sim/kampf.ts'
import type { Karte } from '../../../src/sim/typen.ts'
import { grubentext } from '../../../src/ui/kampf/zeichen/tschiggi.ts'
import { type Hundeprobe, karte, probe } from '../../sim/hunde/hilfe.ts'
import { pruefeHund } from './pruefung.ts'

type Aufbau = NonNullable<Parameters<typeof probe>[0]>
const viele = (n: number) => Array<string>(n).fill('ducken')
const tsch = (o: Aufbau = {}) => probe({ held: 'tschiggi', puste: 9, zug: viele(20), ...o })
let nr = 900
const neu = (id: string): Karte => ({ nr: nr++, id: id.replace('+', ''), plus: id.endsWith('+') })
/** Legt Karten in den Boden, das älteste zuerst. */
function lege(p: Hundeprobe, ...ids: string[]): Hundeprobe {
  p.k.gruben = ids.map((id) => ({ karte: neu(id), zuege: 2 }))
  return p
}
/** Eine einzige Handkarte, als Fundstück oder nicht */
function mit(id: string, fund: boolean, o: Aufbau = {}): Hundeprobe {
  const p = tsch({ hand: [id], ...o })
  if (fund) p.k.hand[0]!.fund = true
  return p
}
const kurz = (id: string) => id.replace('+', '')
const spiele = (id: string, fund = false, o: Aufbau = {}) => mit(id, fund, o).spiele(kurz(id))
/** Buddelt `n` Karten aus, die in der Hand Platz haben. */
const grabe = (n: number, o: Aufbau) =>
  lege(tsch({ hand: ['ausbuddeln'], ...o }), ...viele(n)).spiele('ausbuddeln')

pruefeHund('tschiggi', {
  karten: { start: 4, klein: 11, mittel: 10, selten: 5 },
  relikte: { start: 1, klein: 1, mittel: 2, selten: 2 },
  leckerli: 1,
  pakete: { tiefUnten: 150, gutVersteckt: 500 },
  deck: { schaufelhieb: 4, erdwall: 4, einbuddeln: 1, ausbuddeln: 1 },
  relikteImKampf: {
    alteSchaufel: () => {
      expect(grabe(1, { relikte: ['alteSchaufel'] }).k.schutz).toBe(0)
      const p = grabe(5, { relikte: ['alteSchaufel'] })
      expect([p.k.schutz, p.l.relikte[0]?.stand]).toEqual([6, 1])
    },
    grabkralle: () => {
      // 6 × 1.65 = 9.9
      expect(spiele('schaufelhieb', true, { relikte: ['grabkralle'] }).verlust()).toEqual([10])
      expect(spiele('schaufelhieb', false, { relikte: ['grabkralle'] }).verlust()).toEqual([6])
    },
    wuehlkiste: () => {
      const schutz = (n: number) =>
        lege(tsch({ hand: [], relikte: ['wuehlkiste'] }), ...viele(n))
          .zugEnde()
          .finde('schutz')
          .filter((e) => e.wer === 'held')
          .map((e) => e.n)
      expect([schutz(1), schutz(2)]).toEqual([[], [5]])
    },
    stirnlampe: () => {
      const p = grabe(4, { relikte: ['stirnlampe'], hand: ['ausbuddeln', 'ausbuddeln'] })
      expect(p.finde('gezogen')).toHaveLength(1)
      // Im selben Zug nie wieder, im nächsten schon
      lege(p, 'ducken').spiele('ausbuddeln')
      expect(p.finde('gezogen')).toHaveLength(0)
      p.zugEnde()
      p.k.hand = [neu('ausbuddeln')]
      expect(lege(p, 'ducken').spiele('ausbuddeln').finde('gezogen')).toHaveLength(1)
    },
    spitzhacke: () => {
      expect(grabe(3, { relikte: ['spitzhacke'], gegner: ['puppe', 'puppe'] }).verlust()).toEqual([6, 6])
    },
    schatztruhe: () => {
      const p = grabe(4, { relikte: ['schatztruhe'] })
      expect(p.k.zustaende.biss).toBeUndefined()
      p.k.hand = [neu('ausbuddeln')]
      expect(lege(p, 'ducken').spiele('ausbuddeln').k.zustaende.biss).toBe(1)
    },
  },
})

describe('Startdeck', () => {
  it('Schaufelhieb und Erdwall können als Fundstück mehr', () => {
    const p = spiele('schaufelhieb', true)
    // 1 Markiert × 1.5 = 2, und zwar erst nach dem Schaden
    expect([p.verlust(), p.g0.zustaende]).toEqual([[9], { markiert: 2 }])
    expect(spiele('schaufelhieb').g0.zustaende).toEqual({})
    const q = spiele('erdwall', true)
    expect([q.k.schutz, q.k.hand.length]).toEqual([9, 1])
    expect(spiele('erdwall').k.hand).toEqual([])
  })

  it('Einbuddeln und Ausbuddeln spielen zusammen', () => {
    const p = tsch({ hand: ['einbuddeln+', 'ausbuddeln+', 'dinoknochen'], puste: 4 }).spiele('einbuddeln')
    p.waehle('dinoknochen')
    expect([p.gruben(), p.k.schutz]).toEqual([[['dinoknochen', 2]], 3])
    p.spiele('ausbuddeln')
    // Ausgebuddelt kostet sie den normalen Preis.
    expect(kostenVon(p.l, p.k.hand[0]!)).toBe(4)
    expect(p.spiele('dinoknochen').verlust()).toEqual([54])
  })
})

describe('Karten mit besonderer Regel', () => {
  it('Dinoknochen: unbezahlbar, ausser er taucht von selbst auf', () => {
    const p = tsch({ hand: ['einbuddeln', 'dinoknochen'], puste: 3 })
    expect(p.tu({ art: 'spiele', nr: p.nr('dinoknochen') })).toBe(false)
    p.spiele('einbuddeln').zugEnde().zugEnde()
    expect(p.spiele('dinoknochen').verlust()).toEqual([54])
    expect(p.k.puste).toBe(3)
  })

  it('Familienerbstück: 10, als Fundstück 23; auf der Karte steht 23', () => {
    expect(spiele('familienerbstueck').verlust()).toEqual([10])
    expect(spiele('familienerbstueck+', true).verlust()).toEqual([30])
    const p = mit('familienerbstueck', true)
    expect(alsText(kartentext(p.k.hand[0]!, false, p.l)[0]!)).toContain('23 Schaden')
    expect([p.spiele('familienerbstueck').verlust(), p.gruben()]).toEqual([[23], [['familienerbstueck', 2]]])
  })

  it('Morscher Ast, Dreckspritzer, Eiserne Reserve, Rohdiamant', () => {
    expect([spiele('morscherAst').k.schutz, spiele('morscherAst', true).k.schutz]).toEqual([0, 9])
    expect([spiele('dreckspritzer').k.schutz, spiele('dreckspritzer', true).k.schutz]).toEqual([0, 5])
    expect(spiele('eiserneReserve').k.zustaende).toEqual({})
    expect(spiele('eiserneReserve', true).k.zustaende).toEqual({ blech: 2 })
    expect(spiele('rohdiamant').k.zustaende).toEqual({})
    // Aus 1 Biss werden 2, der eigene Treffer hat ihn noch nicht.
    const p = spiele('rohdiamant', true)
    expect([p.k.zustaende, p.verlust(), p.gruben()]).toEqual([{ biss: 2 }, [11], [['rohdiamant', 2]]])
  })

  it('je vergrabene Karte: Knochenhieb, Erdbeben, Maulwurfshügel', () => {
    const auf = (id: string, n: number, o: Aufbau = {}) => lege(mit(id, false, o), ...viele(n)).spiele(id)
    expect([auf('knochenhieb', 0).verlust(), auf('knochenhieb', 3).verlust()]).toEqual([[5], [11]])
    expect(auf('erdbeben', 2, { gegner: ['puppe', 'puppe'] }).verlust()).toEqual([10, 10])
    expect(auf('maulwurfshuegel', 1).k.zustaende).toEqual({})
    expect(auf('maulwurfshuegel', 2).k.zustaende).toEqual({ struppig: 1 })
  })

  it('Spürnase vergräbt aus der Ablage, Nachgraben und Schatzkarte holen das älteste', () => {
    const p = tsch({ hand: ['spuernase+'], ablage: ['ducken', 'schnapper'] }).spiele('spuernase')
    p.waehle('schnapper')
    expect([p.gruben(), p.k.schutz]).toEqual([[['schnapper', 2]], 3])
    const q = lege(tsch({ hand: ['nachgraben', 'schatzkarte'] }), 'schnapper', 'ducken').spiele('nachgraben')
    expect([q.ids('hand'), q.gruben()]).toEqual([['schatzkarte', 'schnapper'], [['ducken', 2]]])
    q.spiele('schatzkarte')
    expect([q.k.hand.length, q.gruben(), q.ids('verbraucht')]).toEqual([3, [], ['schatzkarte']])
  })

  it('Umgraben holt alles und fragt dann, was wieder hineinkommt', () => {
    const p = lege(tsch({ hand: ['umgraben'] }), 'schnapper', 'dinoknochen').spiele('umgraben')
    expect([p.ids('hand'), p.k.wahl?.tat]).toEqual([['schnapper', 'dinoknochen'], 'vergraben'])
    p.waehle('dinoknochen')
    // Im Boden ist sie kein Fundstück mehr, auftauchen macht sie wieder dazu.
    expect(p.k.gruben).toEqual([
      { karte: { nr: expect.any(Number), id: 'dinoknochen', plus: false }, zuege: 2 },
    ])
  })

  it('Alles verstecken fragt nicht; Auf Vorrat bringt im nächsten Zug 2 Karten mehr', () => {
    const p = tsch({ hand: ['allesVerstecken', 'ducken', 'schnapper'] }).spiele('allesVerstecken')
    expect([p.k.wahl, p.k.gruben?.length, p.k.schutz, p.ids('verbraucht')]).toEqual([
      null,
      2,
      12,
      ['allesVerstecken'],
    ])
    const q = tsch({ hand: ['aufVorrat', 'ducken', 'schnapper'] }).spiele('aufVorrat')
    expect([q.k.gruben?.length, q.zugEnde().k.hand.length]).toEqual([2, 7])
  })

  it('was sich vergräbt, kommt alle 2 Züge gratis und verstärkt wieder', () => {
    for (const id of ['dreckWerfen', 'alterStiefel', 'blechnapf', 'treuerStock', 'rostigeFalle']) {
      const p = spiele(id)
      expect([p.gruben(), p.ids('ablage')], id).toEqual([[[id, 2]], []])
      const c = p.zugEnde().zugEnde().k.hand.at(-1)!
      expect([c.id, c.fund, kostenVon(p.l, c)], id).toEqual([id, true, 0])
    }
    // 3 × 1.5 = 5 je Treffer, die Zahl der Treffer bleibt
    expect(spiele('treuerStock', true).verlust()).toEqual([15])
    expect(spiele('rostigeFalle+', true, { gegner: ['puppe', 'puppe'] }).g.map((g) => g.zustaende)).toEqual([
      { markiert: 3 },
      { markiert: 3 },
    ])
  })
})

describe('Talente und Leckerli', () => {
  it('Tiefer graben zählt zum Faktor, auch zweimal', () => {
    const fund = (hoehe: number) =>
      spiele('schaufelhieb', true, { zustaende: { tieferGraben: hoehe } }).verlust()
    // 6 × 1.75 und 6 × 2
    expect([fund(25), fund(50)]).toEqual([[11], [12]])
    expect(spiele('tieferGraben+').k.zustaende).toEqual({ tieferGraben: 50 })
  })

  it('Stollen je Karte, Erdarbeiten nur für die erste je Zug', () => {
    expect(grabe(3, { zustaende: { stollen: 2 } }).k.schutz).toBe(6)
    const p = grabe(3, { zustaende: { erdarbeiten: 1 }, puste: 1 })
    expect(p.k.puste).toBe(1)
    lege(p, 'ducken').k.hand = [neu('ausbuddeln+')]
    expect(p.spiele('ausbuddeln').k.puste).toBe(1)
  })

  it('Zeitkapsel: nach 1 Zug, auch mit zweien', () => {
    for (const hoehe of [1, 2]) {
      const p = tsch({ hand: ['einbuddeln', 'schnapper'], zustaende: { zeitkapsel: hoehe } })
      expect(p.spiele('einbuddeln').gruben()).toEqual([['schnapper', 1]])
      expect(p.zugEnde().ids('hand')).toContain('schnapper')
    }
  })

  it('Trüffel holt alles und gibt 1 Puste', () => {
    const p = lege(tsch({ hand: [], leckerli: ['trueffel'], puste: 0 }), 'schnapper', 'ducken')
    expect(p.tu({ art: 'leckerli', platz: 0 })).toBe(true)
    expect([p.ids('hand'), p.k.puste]).toEqual([['schnapper', 'ducken'], 1])
  })
})

it('Stirnlampe sagt, dass sie nur einmal je Zug wirkt', () => {
  expect(alsText(relikttext('stirnlampe'))).toBe('Taucht je Zug die erste Karte auf: Ziehe 1 Karte.')
})

describe('Fenster der Hügel', () => {
  const formen = Object.values(KARTEN)
    .filter((k) => k.held === 'tschiggi' || k.held === 'neutral')
    .filter((k) => k.kosten !== null && (!k.nurHeld || k.nurHeld === 'tschiggi'))
    .flatMap((k) => [k.id, `${k.id}+`])
  karte('grabeEine', [ausbuddeln(z(1))], { art: 'trick', kosten: 0 })
  const lies = (zeilen: ReturnType<typeof kartentext>) => zeilen.map(alsText).join(' ')

  it('Knochenhieb und Erdbeben zählen sich selbst nicht mit', () => {
    const text = (id: string, ...dazu: string[]) => {
      const p = lege(tsch({ hand: [] }), id, ...dazu)
      return lies(grubentext(p.k.gruben![0]!, p.l))
    }
    expect(text('knochenhieb')).toContain('(jetzt 8)')
    expect(text('knochenhieb', 'ducken')).toContain('(jetzt 11)')
    expect(text('erdbeben')).toContain('(jetzt 9)')
  })

  it.each([1, 2, 3, 4])('zeigt bei %i Gruben genau, was die Karte nach dem Auftauchen tut', (n) => {
    let geprueft = 0
    for (const id of formen)
      for (const zustaende of [{}, { tieferGraben: 25, biss: 1, flink: 1 }] as Record<string, number>[]) {
        const p = lege(tsch({ hand: [], zustaende, kraft: 20 }), id, ...viele(n - 1))
        p.g0.kraft = p.g0.maxKraft = 1000
        const fenster = lies(grubentext(p.k.gruben![0]!, p.l))
        const wo = `${id}, ${n} Gruben: ${fenster}`
        p.k.hand = [neu('grabeEine')]
        p.spiele('grabeEine')
        p.k.gespieltImZug = 0
        p.k.puste = 9
        expect(lies(kartentext(p.k.hand[0]!, undefined, p.l)), wo).toBe(fenster)
        p.spiele(kurz(id))
        const steht = (was: string) =>
          Number((/\(jetzt (\d+)\)/.exec(fenster) ?? new RegExp(`(\\d+) ${was}`).exec(fenster))?.[1])
        const hieb = p.finde('schaden').find((e) => e.wer !== 'held')
        if (hieb) expect(hieb.kraft + hieb.schutz, wo).toBe(steht('Schaden'))
        const deckt = p.finde('schutz').find((e) => e.wer === 'held')
        if (deckt && !hieb) expect(deckt.n, wo).toBe(steht('Schutz'))
        if (hieb || deckt) geprueft++
      }
    expect(geprueft).toBeGreaterThan(60)
  })
})
