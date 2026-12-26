// Zufallsbot: Kein Weg durch das Spiel führt in einen Fehler oder eine Sackgasse (Spec §13.3)
import { describe, expect, it } from 'vitest'
import { PAKETE } from '../../src/daten/index.ts'
import { spieleZuEnde } from '../../src/sim/bots/spiele.ts'
import { zufallsbot } from '../../src/sim/bots/zufallsbot.ts'
import { neuerLauf } from '../../src/sim/lauf.ts'

const alleFrei = PAKETE.flatMap((p) => [...p.karten, ...p.relikte])
/** Zufall allein kommt selten über Akt 1 hinaus: Jeder vierte Lauf ist zäh genug für das ganze Spiel. */
const start = (i: number) => {
  const l = neuerLauf({ seed: `R${i}`, held: 'ronja', stufe: i % 11, frei: i % 2 ? alleFrei : [] })
  return i % 4 === 0 ? { ...l, kraft: 5000, maxKraft: 5000 } : l
}

describe('Zufallsbot', () => {
  it('2000 Läufe enden ohne Fehler und unter der Obergrenze an Befehlen', () => {
    const enden = { sieg: 0, niederlage: 0 }
    for (let i = 0; i < 2000; i++) {
      const { lauf } = spieleZuEnde(start(i), zufallsbot(`R${i}`, i % 3 ? 0.9 : 0.6))
      enden[lauf.phase as keyof typeof enden]++
    }
    expect(enden.sieg).toBeGreaterThan(200)
    expect(enden.niederlage).toBeGreaterThan(1000)
    expect(enden.sieg + enden.niederlage).toBe(2000)
  }, 300_000)

  it('gleicher Seed, gleicher Lauf', () => {
    const spiele = (bot: string) => spieleZuEnde(start(7), zufallsbot(bot)).lauf
    expect(spiele('X')).toEqual(spiele('X'))
    expect(spiele('X')).not.toEqual(spiele('Y'))
  })

  it('zu viele oder unerlaubte Befehle fallen auf', () => {
    expect(() => spieleZuEnde(start(0), zufallsbot('X'), { hoechstens: 20 })).toThrow('endet nicht')
    expect(() => spieleZuEnde(start(0), { waehle: () => ({ art: 'zugEnde' }) })).toThrow('unerlaubt')
  })
})
