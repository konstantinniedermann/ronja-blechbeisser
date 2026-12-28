// Wirkt ein Attribut am Rundenende, meldet die Simulation davor, von welcher Maschine es kommt.
import { describe, expect, it } from 'vitest'
import type { Ereignis } from '../../src/sim/typen.ts'
import { kommtDurch } from '../../src/sim/kampf.ts'
import { tu } from '../../src/sim/lauf.ts'
import { probe, type Probe } from './hilfe-kampf.ts'

/** Beendet den Zug und nennt je Meldung Stelle und Attribut der Maschine und wen das nächste Ereignis trifft */
function meldet(attribute: string[][], vorher?: (p: Probe) => void, gegner = attribute.map(() => 'puppe')) {
  const p = probe({ gegner, attribute })
  const nrn = p.k.gegner.map((g) => g.nr)
  vorher?.(p)
  const { ereignisse } = tu(p.l, { art: 'zugEnde' })
  const wen = (e?: Ereignis) => (e && 'wer' in e ? nrn.indexOf(Number(e.wer)) : null)
  return ereignisse.flatMap((e, i) =>
    e.art === 'attribut' ? [[nrn.indexOf(e.nr), e.attribut, wen(ereignisse[i + 1])]] : [],
  )
}

describe('Meldung am Rundenende', () => {
  it('einmal je Maschine und Attribut, direkt vor der Wirkung', () => {
    expect(meldet([[], []])).toEqual([])
    expect(meldet([['fuersorglich', 'anfeuernd'], [], ['anfeuernd', 'ueberhitzt']])).toEqual([
      [0, 'fuersorglich', 1],
      [0, 'anfeuernd', 1],
      [2, 'anfeuernd', 0],
      [2, 'ueberhitzt', 2],
    ])
  })

  it('nur, wenn etwas geschieht', () => {
    expect(meldet([['verbeult', 'stachlig']])).toEqual([])
    expect(meldet([['reparierend'], []])).toEqual([])
    expect(meldet([['reparierend'], [], []], (p) => (p.k.gegner[2]!.kraft -= 9))).toEqual([
      [0, 'reparierend', 2],
    ])
    expect(meldet([['anfeuernd'], [], ['anfeuernd']], (p) => (p.g0.kraft = 0))).toEqual([[2, 'anfeuernd', 1]])
    // Undicht nimmt ihr die letzte Kraft, bevor sie den anderen hilft.
    expect(meldet([[], ['undicht', 'anfeuernd']], (p) => (p.k.gegner[1]!.kraft = 2))).toEqual([
      [1, 'undicht', 1],
    ])
  })

  it.each([
    ['fuersorglich', 'waschmaschine', 'einweichen', 'schutz', [8, 5]],
    ['anfeuernd', 'toaster', 'aufheizen', 'zustand', [2, 1]],
  ] as const)('%s nach der eigenen Handlung der letzten Maschine (%s, %s)', (id, letzte, zug, art, werte) => {
    const p = probe({ gegner: ['toaster', letzte], attribute: [[id], []] })
    const [a, b] = p.k.gegner
    b!.absicht = { zug }
    const { ereignisse } = tu(p.l, { art: 'zugEnde' })
    const verlauf = ereignisse.flatMap<string | number>((e) =>
      e.art === 'attribut' ? [`${e.attribut} ${e.nr}`] : e.art === art && e.wer === b!.nr ? [e.n] : [],
    )
    expect(verlauf).toEqual([werte[0], `${id} ${a!.nr}`, werte[1]])
  })

  it('die Vorschau aufs Zugende rechnet gleich, auch wenn dabei ein Boiler platzt', () => {
    for (const attribute of [
      [['anfeuernd'], ['undicht']],
      [['fuersorglich', 'ueberhitzt'], ['undicht']],
    ]) {
      const p = probe({ gegner: ['toaster', 'boiler'], attribute })
      p.k.gegner[1]!.kraft = 2
      p.k.gegner[1]!.zustaende.druck = 1
      const { verlust } = kommtDurch(p.l)
      const { lauf, ereignisse } = tu(p.l, { art: 'zugEnde' })
      expect(p.l.kraft - lauf.kraft).toBe(verlust)
      expect(ereignisse.some((e) => e.art === 'geplatzt')).toBe(true)
      expect(verlust).toBeGreaterThan(0)
    }
  })
})
