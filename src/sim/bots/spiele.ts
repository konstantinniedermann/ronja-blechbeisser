// Spielt einen Lauf mit einem Bot zu Ende. Für Tests und tools/balance.mjs.
import { erlaubt, tu } from '../lauf.ts'
import type { Befehl, Ereignis, Lauf } from '../typen.ts'

export interface Bot {
  /** Nur Befehle, die gerade erlaubt sind. Der Lauf wird nicht verändert. */
  waehle(l: Lauf): Befehl
}

export const zuEnde = (l: Lauf) => l.phase === 'sieg' || l.phase === 'niederlage'

/** Mehr Befehle braucht kein Lauf, der vorankommt: Gemessen sind es mit dem Suchbot unter 1500. */
export const HOECHSTENS = 20_000

export interface Verlauf {
  lauf: Lauf
  befehle: number
}

/** `sieh`: bekommt jeden Schritt mit Zustand davor und danach. Wirft, wenn der Lauf nicht endet oder der Bot Unerlaubtes will. */
export function spieleZuEnde(
  start: Lauf,
  bot: Bot,
  o: {
    hoechstens?: number
    sieh?: (vorher: Lauf, b: Befehl, nachher: Lauf, ereignisse: Ereignis[]) => void
  } = {},
): Verlauf {
  let lauf = start
  let befehle = 0
  const hoechstens = o.hoechstens ?? HOECHSTENS
  while (!zuEnde(lauf)) {
    if (++befehle > hoechstens)
      throw new Error(
        `Lauf ${start.seed} endet nicht nach ${hoechstens} Befehlen: ${lauf.kampf?.gruppe ?? lauf.phase}`,
      )
    const b = bot.waehle(lauf)
    const { lauf: neu, ereignisse } = tu(lauf, b)
    if (neu === lauf)
      throw new Error(
        `Lauf ${start.seed}: unerlaubt ${JSON.stringify(b)}, erlaubt sind ${JSON.stringify(erlaubt(lauf))}`,
      )
    o.sieh?.(lauf, b, neu, ereignisse)
    lauf = neu
  }
  return { lauf, befehle }
}
