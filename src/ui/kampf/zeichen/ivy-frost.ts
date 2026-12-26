// Ivy: das Thermometer einer Maschine. Aussehen und Eisblock (.gegner.eis) in ivy.css.
import { ZUSTAENDE } from '../../../daten/index.ts'
import { symbol } from '../../bild.ts'
import { el } from '../../dom.ts'

/** Frost einer Maschine, gefüllt bis zur Schwelle. So breit wie zwei Zustände. */
export function thermometer(frost: number, schwelle: number): HTMLElement {
  return el(
    'span',
    { klasse: 'thermometer', attr: { 'data-z': 'frost' } },
    symbol('zustand_frost', '', ZUSTAENDE.frost?.name ?? ''),
    el(
      'span',
      'thermometer-rohr',
      el('i', { stil: { transform: `translateX(${Math.min(1, frost / schwelle) * 100 - 100}%)` } }),
      el('b', '', `${frost}/${schwelle}`),
    ),
  )
}
/** Marken, deren Platz das Thermometer braucht */
export const THERMOMETER = 2
