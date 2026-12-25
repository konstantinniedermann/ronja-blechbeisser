// Helden. Etappe 1: nur Ronja.
import type { HeldDef } from '../sim/typen.ts'

const mal = (n: number, id: string) => Array<string>(n).fill(id)

export const HELDENLISTE: readonly HeldDef[] = [
  {
    id: 'ronja',
    name: 'Ronja',
    kraft: 72,
    deck: [...mal(4, 'schnapper'), ...mal(4, 'ducken'), 'pirouette', 'anlauf'],
    relikt: 'kuscheldecke',
    spruch: 'Dreht sich dreimal im Kreis, bevor sie sich hinlegt. Oder jemanden umwirft.',
    mechanik: 'Jede Karte gibt 1 Schwung. Pirouetten entladen ihn auf einen Schlag.',
  },
]
