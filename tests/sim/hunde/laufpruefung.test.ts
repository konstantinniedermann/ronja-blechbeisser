// Was im laufenden Spiel nie vorkommt, wird beim Laden abgelehnt (docs/spec-hunde.md §17).
import { expect, it } from 'vitest'
import { pruefeLauf } from '../../../src/ui/laufpruefung.ts'
import { probe } from './hilfe.ts'
import './proben.ts'

it('Ball: Das Ziel muss es geben, auch ausgefallen', () => {
  const p = probe({ held: 'hera', hand: ['ball'] }).spiele('ball')
  expect(pruefeLauf(p.l)).toBeNull()
  p.k.baelle![0]!.ziel = 999
  expect(pruefeLauf(p.l)).toBe('beschaedigt')
})

it('Ball: Stirbt der Held an Struppig und fällt die Maschine im selben Treffer, bleibt der Stand ladbar', () => {
  const p = probe({ held: 'hera', hand: ['ball', 'ball'], kraft: 5 }).spiele('ball')
  Object.assign(p.g0, { kraft: 1, zustaende: { struppig: 50 } })
  p.spiele('ball')
  expect([p.l.phase, p.k.baelle?.length, p.g0.kraft]).toEqual(['niederlage', 1, 0])
  expect(pruefeLauf(p.l)).toBeNull()
})

it('Echo: Es wartet mindestens noch einen Zug', () => {
  const p = probe({ held: 'ava', hand: ['ruf5'] }).spiele('ruf5')
  expect(pruefeLauf(p.l)).toBeNull()
  p.k.echos![0]!.zuege = 0
  expect(pruefeLauf(p.l)).toBe('beschaedigt')
})
