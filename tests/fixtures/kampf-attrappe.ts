// Ersatz für src/sim/kampf.ts in den Tests zu Weg und Orten: `zugEnde` gewinnt jeden Kampf sofort.
// Lädt lauf.ts bewusst nicht, sonst wartet vi.mock auf sich selbst.
import { gruppe } from '../../src/daten/index.ts'
import { nachSieg } from '../../src/sim/lohn.ts'
import type { Befehl, Ereignis, Kampf, Lauf } from '../../src/sim/typen.ts'

export function starteKampf(l: Lauf, id: string, e: Ereignis[]): void {
  l.phase = 'kampf'
  l.kampf = { art: gruppe(id).art, gruppe: id } as Kampf
  e.push({ art: 'kampfBeginn', gruppe: id })
}
export function befehlKampf(l: Lauf, b: Befehl, e: Ereignis[]): boolean {
  if (b.art !== 'zugEnde') return false
  nachSieg(l, e)
  return true
}
export const erlaubtKampf = (): Befehl[] => [{ art: 'zugEnde' }]
