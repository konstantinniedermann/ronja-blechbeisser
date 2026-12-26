// Ivy: Frost, Schwelle, Einfrieren (docs/spec-hunde.md §5)
import { describe, expect, it } from 'vitest'
import { gib, z } from '../../../src/daten/bausteine.ts'
import { absichttext, alsText } from '../../../src/daten/kartentext.ts'
import { absichten } from '../../../src/sim/kampf.ts'
import { schwelleVon } from '../../../src/sim/rechnen.ts'
import { karte, probe } from './hilfe.ts'
import './proben.ts'

describe('Frost', () => {
  it('senkt den Schaden je Treffer, vor Matt gerechnet, nie unter 0, und sinkt nicht von selbst', () => {
    const p = probe({ held: 'ivy', gegner: ['viermal'] })
    p.g0.zustaende.frost = 3
    expect([...absichten(p.l).values()][0]).toEqual({ schaden: 2, mal: 4 })
    expect(p.zugEnde().l.kraft).toBe(72 - 8)
    expect(p.g0.zustaende.frost).toBe(3)
    p.g0.zustaende.frost = 5
    expect(p.zugEnde().l.kraft).toBe(72 - 8)
  })

  it('je Frost am Ziel', () => {
    const p = probe({ held: 'ivy', hand: ['frost2', 'jeFrost'] })
      .spiele('frost2')
      .spiele('jeFrost')
    expect(p.verlust()).toEqual([6])
  })
})

describe('Einfrieren', () => {
  it('an der Schwelle: Frost weg, eingefroren, Schwelle +3, Haken', () => {
    const p = probe({ held: 'ivy', gegner: ['dreier'], hand: ['frost6'], relikte: ['akkuP'] }).spiele(
      'frost6',
    )
    expect(p.g0.zustaende).toEqual({ eingefroren: 1 })
    expect([schwelleVon(p.l, p.g0), p.k.schutz]).toEqual([9, 3])
    expect(p.finde('eingefroren')).toEqual([{ art: 'eingefroren', nr: p.g0.nr }])
    expect(absichten(p.l).get(p.g0.nr)).toBeNull()
  })

  it('lässt die angezeigte Handlung aus, taut auf und macht mit der nächsten weiter', () => {
    const p = probe({ held: 'ivy', gegner: ['dreier'], hand: ['frost6'] })
      .spiele('frost6')
      .zugEnde()
    expect([p.l.kraft, p.g0.zustaende, p.g0.absicht.zug]).toEqual([72, {}, 'zwei'])
    expect(p.finde('gegnerZug')).toEqual([])
    expect(p.finde('aufgetaut')).toHaveLength(1)
    expect(p.zugEnde().l.kraft).toBe(52)
  })

  it('Schutz und Zustände laufen dabei normal ab', () => {
    const p = probe({ held: 'ivy', gegner: ['dreier'], hand: ['frost6'] })
    Object.assign(p.g0, { schutz: 9, zustaende: { matt: 2, erholung: 2 }, kraft: 50 })
    p.spiele('frost6').zugEnde()
    expect([p.g0.schutz, p.g0.zustaende, p.g0.kraft]).toEqual([0, { matt: 1, erholung: 1 }, 52])
  })

  it('eingefroren sammelt sie weiter Frost, friert aber erst mit neuem Frost nach dem Auftauen wieder ein', () => {
    const p = probe({ held: 'ivy', gegner: ['dreier'], hand: ['frost6', 'frost6', 'frost6'] })
    p.spiele('frost6').spiele('frost6').spiele('frost6')
    expect([p.g0.zustaende, p.finde('eingefroren')]).toEqual([{ eingefroren: 1, frost: 12 }, []])
    p.zugEnde()
    expect(p.g0.zustaende).toEqual({ frost: 12 })
    // Die höhere Schwelle ist mit altem Frost erreicht, trotzdem handelt sie.
    expect(p.zugEnde().g0.zustaende).toEqual({ frost: 12 })
    p.k.hand = [{ nr: 999, id: 'frost2', plus: false }]
    expect(p.spiele('frost2').g0.zustaende).toEqual({ eingefroren: 1 })
    expect(p.g0.schwelle).toBe(12)
  })

  it('bei Frost an alle von links nach rechts, jede mit eigener Schwelle', () => {
    const p = probe({ held: 'ivy', gegner: ['puppe', 'puppe', 'puppe'], hand: ['frostAlle'] })
    p.g[1]!.schwelle = 9
    p.spiele('frostAlle')
    expect(p.finde('eingefroren').map((e) => e.nr)).toEqual([p.g[0]?.nr, p.g[2]?.nr])
    expect(p.g[1]?.zustaende).toEqual({ frost: 6 })
  })

  it('Rest beim Einfrieren zählt schon für die nächste Schwelle, höchstens was da war', () => {
    const p = probe({ held: 'ivy', gegner: ['dreier'], hand: ['frost6'], relikte: ['beutelP'] }).spiele(
      'frost6',
    )
    expect(p.g0.zustaende).toEqual({ frost: 2, eingefroren: 1 })
  })

  it('Dickes Blech wehrt den Frost ab', () => {
    const p = probe({ held: 'ivy', hand: ['frost6'] })
    p.g0.zustaende.blech = 1
    expect(p.spiele('frost6').g0.zustaende).toEqual({})
  })

  it('friert sie in ihrer eigenen Handlung ein, führt sie diese zu Ende und lässt die nächste aus', () => {
    const p = probe({ held: 'ivy', gegner: ['viermal'], relikte: ['raureifP'] })
    p.g0.zustaende.frost = 4
    // 5−4 = 1 und 0 (Frost 5, dann 6: eingefroren, Frost 0), danach 5 und 4
    p.zugEnde()
    expect([p.l.kraft, p.g0.zustaende]).toEqual([72 - 1 - 0 - 5 - 4, { eingefroren: 1, frost: 2 }])
    expect(p.zugEnde().l.kraft).toBe(62)
  })

  it('die Absicht nennt jeden Treffer einzeln, wenn Frost dazwischenkommt', () => {
    const p = probe({ held: 'ivy', gegner: ['viermal'], relikte: ['raureifP'] })
    const { nr } = p.g0
    expect(absichten(p.l).get(nr)).toEqual({ schaden: 5, mal: 4, treffer: [5, 4, 3, 2] })
    expect(alsText(absichttext(p.l, nr))).toBe('kratzen: macht 5, 4, 3 und 2 Schaden.')
    expect(p.zugEnde().l.kraft).toBe(72 - 14)
    // Friert sie dabei ein, ist der Frost weg, und die übrigen Treffer sitzen wieder.
    p.g0.zustaende = { frost: 4 }
    expect(absichten(p.l).get(nr)?.treffer).toEqual([1, 0, 5, 4])
    // Gleiche Treffer brauchen keine Liste.
    p.l.relikte = []
    expect(absichten(p.l).get(nr)).toEqual({ schaden: 1, mal: 4 })
  })

  it('Phasenwechsel: Sie bleibt eingefroren und lässt die erste Handlung des neuen Musters aus', () => {
    const p = probe({ held: 'ivy', gegner: ['phasig'], hand: ['frost6', 'schnapper'] }).spiele('frost6')
    p.g0.kraft = 52
    p.spiele('schnapper')
    expect([p.g0.absicht.zug, p.g0.zustaende.eingefroren]).toEqual(['c', 1])
    expect(p.zugEnde().g0.absicht.zug).toBe('d')
    expect(p.l.kraft).toBe(72)
  })

  it('Abbruch: ebenso', () => {
    const p = probe({ held: 'ivy', gegner: ['mikro'], hand: ['frost6', 'alterKnochen'] })
    Object.assign(p.g0, { stelle: 2, absicht: { zug: 'knall' } })
    p.spiele('frost6').spiele('alterKnochen')
    expect([p.g0.absicht.zug, p.g0.zustaende.eingefroren]).toEqual(['a', 1])
    expect([p.zugEnde().l.kraft, p.g0.absicht.zug]).toEqual([72, 'b'])
  })

  it('der Haken trifft die Maschine, die einfriert, und darf eine Wahl öffnen', () => {
    const p = probe({ held: 'ivy', gegner: ['puppe', 'puppe'], hand: ['frost6'], relikte: ['opferP'] })
    expect(p.spiele('frost6', p.g[1]).verlust()).toEqual([0, 2])
    const q = probe({
      held: 'ivy',
      gegner: ['puppe', 'puppe'],
      hand: ['frostAlle', 'ducken', 'schnapper'],
      relikte: ['frostwahl'],
    })
    q.spiele('frostAlle').waehle('ducken')
    expect([q.g.map((g) => g.zustaende.eingefroren), q.ids('ablage').sort()]).toEqual([
      [1, 1],
      ['ducken', 'frostAlle', 'schnapper'],
    ])
  })
})

describe('Schwelle', () => {
  it('sinkt sie auf den vorhandenen Frost, friert die Maschine sofort ein', () => {
    const p = probe({ held: 'ivy', gegner: ['puppe', 'puppe'], hand: ['tiefer'] })
    p.g0.zustaende.frost = 4
    p.spiele('tiefer', p.g0)
    expect([p.g0.zustaende, p.g0.schwelle, p.g[1]?.schwelle]).toEqual([{ eingefroren: 1 }, 7, undefined])
  })

  it('ist nie tiefer als 3 und lässt sich heben', () => {
    const p = probe({
      held: 'ivy',
      gegner: ['puppe', 'puppe'],
      hand: ['tieferAlle', 'hoeher'],
      relikte: ['thermometerP'],
    })
    p.spiele('tieferAlle')
    expect(p.g.map((g) => schwelleVon(p.l, g))).toEqual([3, 3])
    p.spiele('hoeher', p.g0)
    expect(p.g.map((g) => schwelleVon(p.l, g))).toEqual([5, 3])
  })

  it('heben friert nichts ein, auch wenn der alte Frost reicht', () => {
    const p = probe({ held: 'ivy', hand: ['hoeher'] })
    p.g0.zustaende.frost = 12
    expect(p.spiele('hoeher').g0.zustaende).toEqual({ frost: 12 })
  })

  it('eine Regel verschiebt alle; kommt sie mitten im Kampf, wird sofort geprüft', () => {
    const p = probe({ held: 'ivy', hand: ['frost2'], relikte: ['thermometerP'] })
    p.g0.zustaende.frost = 3
    expect(p.spiele('frost2').g0.zustaende).toEqual({ eingefroren: 1 })
    karte('nacht', [gib('kalteNacht', z(1))], { art: 'talent' })
    const q = probe({ held: 'ivy', hand: ['nacht'] })
    q.g0.zustaende.frost = 4
    expect(q.spiele('nacht').g0.zustaende).toEqual({ eingefroren: 1 })
  })
})

describe('Eingefrorene', () => {
  it('nehmen je Treffer aus Angriffen mehr, gerechnet wie Biss, sonst nicht', () => {
    const p = probe({ held: 'ivy', hand: ['schnapper'], leckerli: ['stock'], relikte: ['salzP'] })
    p.g0.zustaende = { eingefroren: 1, markiert: 1 }
    expect(p.spiele('schnapper').verlust()).toEqual([12])
    p.tu({ art: 'leckerli', platz: 0 })
    expect(p.verlust()).toEqual([17])
  })

  it('je eingefrorene Maschine und «ist eine eingefroren»', () => {
    const p = probe({
      held: 'ivy',
      gegner: ['puppe', 'puppe', 'puppe'],
      hand: ['jeEingefrorene', 'istEine'],
      kraft: 50,
    })
    p.g[0]!.zustaende.eingefroren = p.g[2]!.zustaende.eingefroren = 1
    expect(p.spiele('jeEingefrorene').verlust()).toEqual([14, 14, 14])
    expect(p.spiele('istEine').l.kraft).toBe(55)
  })
})
