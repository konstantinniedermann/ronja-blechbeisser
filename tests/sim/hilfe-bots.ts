// Gemeinsames für die Tests der Bots
import type { Lauf } from '../../src/sim/typen.ts'
import { mische, stroeme } from '../../src/sim/zufall.ts'

/** Sieht genau gleich aus, aber der Nachziehstapel liegt anders und jeder künftige Wurf fällt anders. */
export function anders(l: Lauf, n: number): Lauf {
  const w = { zufall: stroeme(`ANDERS${n}`) }
  const kampf = l.kampf && { ...l.kampf, zug: mische(w, 'kampf', l.kampf.zug) }
  return { ...l, seed: `ANDERS${n}`, zufall: w.zufall, kampf }
}
