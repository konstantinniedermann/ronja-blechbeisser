// Ein zweites gleiches Talent wirkt nochmals, auch wenn sein Haken mit «je» zählt (docs/spec-hunde.md §8).
import { expect, it } from 'vitest'
import { je, jeStapel, jeZ, schaden, schutz } from '../../../src/daten/bausteine.ts'
import { probe, zustand } from './hilfe.ts'
import './proben.ts'

zustand('denkmalP', {
  haken: [{ wann: 'zugEnde', tu: [schaden(jeStapel(je('schutz', 1, 0, 3)), 'alle')] }],
})
zustand('denkmalPlusP', {
  haken: [{ wann: 'zugEnde', tu: [schaden(jeStapel(je('schutz', 1, 0, 2)), 'alle')] }],
})
zustand('backenP', { haken: [{ wann: 'zugEnde', tu: [schaden(jeStapel(je('hand', 1)), 'alle')] }] })
zustand('schaumP', {
  haken: [{ wann: 'zugBeginn', tu: [schutz(jeStapel(jeZ('maschinenMit', 'nass', 3)))] }],
})

it.each([
  [{ denkmalP: 1 }, 3],
  // Erst abrunden, dann mal die Höhe: 11 Schutz sind drei volle Dreier.
  [{ denkmalP: 2 }, 6],
  [{ denkmalP: 2, denkmalPlusP: 1 }, 6 + 5],
  [{ backenP: 3 }, 3 * 2],
])('%o: %i Schaden', (zustaende, n) => {
  const p = probe({ hand: ['ducken', 'ducken'], schutz: 11, zustaende })
  expect(p.zugEnde().verlust()).toEqual([n])
})

it('mit Zustand: 3 Schutz je nasse Maschine, zweimal', () => {
  const p = probe({ gegner: ['puppe', 'puppe'], zustaende: { schaumP: 2 } })
  for (const g of p.g) g.zustaende.nass = 1
  expect(p.zugEnde().k.schutz).toBe(12)
})
