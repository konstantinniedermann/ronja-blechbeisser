import { beforeAll, expect, it, vi } from 'vitest'
import { punkte, punkteTeile } from '../../src/sim/punkte.ts'
import { lauf, probeInhalt } from '../fixtures/orte.ts'

vi.mock('../../src/sim/kampf.ts', () => import('../fixtures/kampf-attrappe.ts'))
beforeAll(probeInhalt)

it('Reihen × 5 + harte × 15 + Bosse × 50 + Sieg 100, mal Stufe', () => {
  const l = lauf()
  expect(punkte(l)).toBe(0)
  Object.assign(l.zaehler, { reihen: 13, harte: 2, bosse: 1 })
  expect(punkteTeile(l)).toEqual({ reihen: 65, harte: 30, bosse: 50, sieg: 0, stufe: 0, summe: 145 })
  l.phase = 'sieg'
  l.stufe = 3
  expect(punkteTeile(l)).toEqual({ reihen: 65, harte: 30, bosse: 50, sieg: 100, stufe: 74, summe: 319 })
  expect(punkte(l)).toBe(319) // 245 × 1.3 = 318.5
})
