import { afterEach, beforeEach, expect, it } from 'vitest'
import { karte, KARTEN } from '../../src/daten/index.ts'
import type { KarteDef } from '../../src/sim/typen.ts'

const PROBE: KarteDef = {
  id: 'probe',
  name: 'Probe',
  held: 'neutral',
  art: 'trick',
  selten: 'klein',
  kosten: 2,
  tu: [],
  verbraucht: true,
  bild: { pose: 'stand' },
}
beforeEach(() => {
  KARTEN.probe = PROBE
})
afterEach(() => {
  delete KARTEN.probe
})

it('ohne Ausbau gilt die Karte, wie sie ist', () => {
  KARTEN.probe = { ...PROBE, kostenPlus: 0, plus: { verbraucht: false } }
  expect(karte('probe')).toMatchObject({ kosten: 2, verbraucht: true })
})

it('ausgebaut gelten kostenPlus (auch 0) und die Abweichungen aus plus, der Rest bleibt', () => {
  KARTEN.probe = { ...PROBE, kostenPlus: 0, plus: { verbraucht: false } }
  expect(karte('probe', true)).toMatchObject({ kosten: 0, verbraucht: false, name: 'Probe', art: 'trick' })
  expect(KARTEN.probe).toMatchObject({ kosten: 2, verbraucht: true })
})

it('ausgebaut ohne Abweichung bleiben die Kosten', () => {
  expect(karte('probe', true)).toMatchObject({ kosten: 2, verbraucht: true })
})

it('unbekannte Karten sind ein Fehler', () => {
  expect(() => karte('gibtsnicht', true)).toThrow('Karte «gibtsnicht» gibt es nicht')
})
