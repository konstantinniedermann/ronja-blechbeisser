// Zugang für E2E und tools/schau.mjs, nur mit `?test` in der Adresse: window.__blech
import { kopiere } from '../../sim/kopie.ts'
import { nachSieg } from '../../sim/lohn.ts'
import type { Befehl, HeldId, Lauf } from '../../sim/typen.ts'

export interface Testzugang {
  /** Kopie des offenen Laufs */
  lauf(): Lauf | null
  /** Führt einen Befehl aus wie ein Tipp; false: unerlaubt */
  tu(b: Befehl): boolean
  /** Ersetzt den Lauf ganz, speichert und zeigt ihn */
  setze(l: Lauf): void
  /** Beginnt einen Lauf mit diesem Seed; er zählt wie ein gewöhnlicher */
  neu(o: { seed: string; stufe?: number; held?: HeldId; frei?: string[] }): Lauf
  gewinne(): void
  verliere(): void
}
declare global {
  interface Window {
    __blech?: Testzugang
  }
}

export const testlauf = () => new URLSearchParams(location.search).has('test')

/** Der laufende Kampf ist gewonnen, mit dem Lohn der Simulation. */
export function gewonnen(l: Lauf): Lauf {
  if (!l.kampf) return l
  const neu = kopiere(l)
  nachSieg(neu, [])
  return neu
}
export function verloren(l: Lauf): Lauf {
  if (!l.kampf) return l
  return { ...kopiere(l), phase: 'niederlage', kraft: 0, ende: l.kampf.gegner[0]?.id ?? null }
}
