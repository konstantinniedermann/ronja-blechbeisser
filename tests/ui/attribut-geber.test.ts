// Wer am Rundenende den anderen hilft: aus den Ereignissen abgeleitet, damit die Bühne auf die richtige Maschine zeigt.
import { describe, expect, it } from 'vitest'
import { tu } from '../../src/sim/lauf.ts'
import type { Gegner } from '../../src/sim/typen.ts'
import { geberAmRundenende } from '../../src/ui/kampf/attribute.ts'
import { probe, type Probe } from '../sim/hilfe-kampf.ts'

/** Beendet den Zug und nennt je Hilfe Geber, Attribut und Empfänger als Stellen von links */
function hilft(attribute: string[][], vorher?: (p: Probe) => void, stellen = attribute.map(() => 'puppe')) {
  const p = probe({ gegner: stellen, attribute })
  vorher?.(p)
  const alt: Gegner[] = structuredClone(p.k.gegner)
  const { ereignisse } = tu(p.l, { art: 'zugEnde' })
  const stelle = (nr: unknown) => alt.findIndex((g) => g.nr === nr)
  return [...geberAmRundenende(alt, ereignisse)].map(([i, g]) => {
    const e = ereignisse[i]!
    return [stelle(g.nr), g.attribut, 'wer' in e ? stelle(e.wer) : null]
  })
}

describe('Geber am Rundenende', () => {
  it('ohne Gruppen-Attribut niemand, auch wenn Eigenes wirkt', () => {
    expect(hilft([[], []])).toEqual([])
    expect(hilft([['ueberhitzt', 'geoelt'], ['undicht']], (p) => (p.g0.kraft -= 9))).toEqual([])
  })

  it('jede Hilfe kommt von der Maschine mit dem Attribut', () => {
    expect(hilft([[], ['fuersorglich'], []])).toEqual([
      [1, 'fuersorglich', 0],
      [1, 'fuersorglich', 2],
    ])
    expect(hilft([['fuersorglich', 'anfeuernd'], []])).toEqual([
      [0, 'fuersorglich', 1],
      [0, 'anfeuernd', 1],
    ])
  })

  it('zwei Geber mit demselben Attribut bleiben getrennt', () => {
    expect(hilft([['anfeuernd'], [], ['anfeuernd']])).toEqual([
      [0, 'anfeuernd', 1],
      [0, 'anfeuernd', 2],
      [2, 'anfeuernd', 0],
      [2, 'anfeuernd', 1],
    ])
  })

  it('eigener Biss und eigene Erholung zählen nicht als Hilfe', () => {
    expect(hilft([['anfeuernd'], ['ueberhitzt']])).toEqual([[0, 'anfeuernd', 1]])
    const verletzt = (p: Probe) => p.k.gegner.forEach((g) => (g.kraft -= 12))
    expect(hilft([['reparierend'], ['geoelt']], verletzt)).toEqual([[0, 'reparierend', 1]])
  })

  it('wer voll ist, wird nicht geheilt, wer nicht mehr steht, hilft nicht', () => {
    expect(hilft([['reparierend'], [], []], (p) => (p.k.gegner[2]!.kraft -= 9))).toEqual([
      [0, 'reparierend', 2],
    ])
    expect(hilft([['anfeuernd'], [], ['anfeuernd']], (p) => (p.g0.kraft = 0))).toEqual([[2, 'anfeuernd', 1]])
    // Undicht nimmt ihr die letzte Kraft, bevor sie an die Reihe kommt.
    expect(hilft([['anfeuernd'], [], ['undicht', 'anfeuernd']], (p) => (p.k.gegner[2]!.kraft = 2))).toEqual([
      [0, 'anfeuernd', 1],
      [0, 'anfeuernd', 2],
    ])
  })
})
