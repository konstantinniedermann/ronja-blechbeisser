// Wählt blind. Findet Abstürze, Sackgassen und Endlosschleifen, nicht gute Züge.
import { erlaubt } from '../lauf.ts'
import { type MitZufall, stroeme, waehleAus, wuerfel } from '../zufall.ts'
import type { Bot } from './spiele.ts'

/** Eigener Strom: Der Lauf selbst bleibt vom Bot unberührt. Gleicher Seed, gleiche Wahl.
 * `eifer`: So oft (0 bis 1) spielt er weiter, statt den Zug zu beenden oder etwas liegen zu lassen, wenn es geht. */
export function zufallsbot(seed: string, eifer = 0.9): Bot {
  const w: MitZufall = { zufall: stroeme(`bot:${seed}`) }
  return {
    waehle(l) {
      const alle = erlaubt(l)
      const eifrig = alle.filter((b) => !['zugEnde', 'weiter', 'leckerliWeg'].includes(b.art))
      const los = eifrig.length > 0 && wuerfel(w, 'weg') < eifer
      return waehleAus(w, 'weg', los ? eifrig : alle)
    },
  }
}
