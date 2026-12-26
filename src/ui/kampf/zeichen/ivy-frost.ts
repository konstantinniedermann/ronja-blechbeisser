// Ivy: das Thermometer einer Maschine, eigene Zeile unter ihrer Tafel. Aussehen und Eisblock (.gegner.eis) in ivy.css.
import { ZUSTAENDE } from '../../../daten/index.ts'
import { symbol } from '../../bild.ts'
import { el } from '../../dom.ts'

/** So viel Höhe nimmt es unter der Tafel ein. */
export const THERMOMETER_H = 18

/** So viel Frost bringt eine einzelne Karte leicht: Ab hier lohnt es sich, ans Einfrieren zu denken. */
const BALD = 2

/** Frost, gefüllt bis zur Schwelle; null räumt es weg. */
export function zeichneThermometer(e: HTMLElement, frost: number | null, schwelle: number): void {
  const stand = frost === null ? '' : `${frost}/${schwelle}`
  if (e.dataset.stand === stand) return
  e.dataset.stand = stand
  e.classList.toggle('bald', frost !== null && frost > 0 && schwelle - frost <= BALD)
  if (frost === null) return e.replaceChildren()
  e.replaceChildren(
    symbol('zustand_frost', '', ZUSTAENDE.frost?.name ?? ''),
    el(
      'span',
      'thermometer-rohr',
      el('i', { stil: { transform: `translateX(${Math.min(1, frost / schwelle) * 100 - 100}%)` } }),
      el('b', '', stand),
    ),
  )
}
