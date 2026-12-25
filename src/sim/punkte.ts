// Punkte eines Laufs (Spec §10).
import type { Lauf } from './typen.ts'

export interface PunkteTeile {
  reihen: number
  harte: number
  bosse: number
  sieg: number
  /** Zuschlag der Stufe */
  stufe: number
  summe: number
}

export function punkteTeile(l: Lauf): PunkteTeile {
  const reihen = l.zaehler.reihen * 5
  const harte = l.zaehler.harte * 15
  const bosse = l.zaehler.bosse * 50
  const sieg = l.phase === 'sieg' ? 100 : 0
  const grund = reihen + harte + bosse + sieg
  const stufe = Math.round((grund * l.stufe) / 10)
  return { reihen, harte, bosse, sieg, stufe, summe: grund + stufe }
}

export const punkte = (l: Lauf): number => punkteTeile(l).summe
