// Punkte eines Laufs (Spec §10) und wie weit er kam.
import { GRUPPEN } from '../daten/index.ts'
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

// ---------- Wie weit ----------
const AKTE = 3
const REIHEN_JE_AKT = 10
/** Akt, wie ihn der Spieler zählt: Im Endlos folgen 4, 5, 6. */
export const aktNummer = (l: Lauf): number => (l.endlos ? AKTE + l.endlos : l.akt)
/** Reihen im Endlos, gezählt wie bei den Punkten: Betreten genügt. */
export const endlosReihen = (l: Lauf): number => (l.endlos ? (l.endlos - 1) * REIHEN_JE_AKT + l.reihe : 0)

/** Boss im gewohnten Gebiet dieses Akts */
export const gewohnterBoss = (akt: number): string | undefined =>
  Object.values(GRUPPEN).find((g) => g.akt === akt && g.art === 'boss' && g.gebiet === undefined)?.id
/** Gruppen der besiegten Bosse. In Etappe 1 zählte der Lauf sie nur, und es gab je Akt einen. */
export function besiegteBosse(l: Lauf): string[] {
  const bekannt = l.bosse ?? []
  const fehlen = Math.min(AKTE, l.zaehler.bosse) - bekannt.length
  const alte = Array.from({ length: Math.max(0, fehlen) }, (_, i) => gewohnterBoss(i + 1) ?? [])
  return [...alte.flat(), ...bekannt]
}
