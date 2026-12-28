// Vergleicht die Anzeige mit dem, was danach wirklich geschieht.
import { expect } from 'vitest'
import { absichtSchaden, kommtDurch } from '../../src/sim/kampf.ts'
import type { Probe } from './hilfe-kampf.ts'

/** Beendet den Zug und vergleicht jeden Treffer (vor Schutz) mit der Anzeige davor. */
export function pruefeRunde(p: Probe, was: string): void {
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
    expect(treffer.get(nr) ?? [], `${was}, Runde ${vorher.kampf!.runde}, Maschine ${nr}`).toEqual(soll)
  }
}
