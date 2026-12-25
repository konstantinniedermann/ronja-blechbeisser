// Spielt wie ein ordentlicher, nicht perfekter Mensch: rechnet einen Zug durch, schätzt den Rest.
import type { Bot } from './spiele.ts'
import { unterwegs } from './unterwegs.ts'
import type { Neigung } from './wert.ts'
import { kampfspieler } from './zugsuche.ts'

/** `neigung`: bevorzugt Karten und Relikte einer Spielweise; 'frei' folgt dem, was das Deck hergibt.
 * `geschmack`: beliebiger Text, gleicher Text heisst gleiche Vorlieben. */
export function suchbot(neigung: Neigung = 'frei', geschmack = ''): Bot {
  const kaempfe = kampfspieler()
  return { waehle: (l) => (l.phase === 'kampf' ? kaempfe(l) : unterwegs(l, { neigung, geschmack })) }
}
