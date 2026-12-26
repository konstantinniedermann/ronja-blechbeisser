// Ivy: das Thermometer einer Maschine. Aussehen und Eisblock (.gegner.eis) in ivy.css.
import { ZUSTAENDE } from '../../../daten/index.ts'
import { symbol } from '../../bild.ts'
import { el } from '../../dom.ts'

/** So viel Frost bringt eine einzelne Karte leicht: Ab hier lohnt es sich, ans Einfrieren zu denken. */
const BALD = 2

/** Frost einer Maschine, gefüllt bis zur Schwelle. So breit wie zwei Zustände. */
export function thermometer(frost: number, schwelle: number): HTMLElement {
  const bald = frost > 0 && schwelle - frost <= BALD
  const text = `${frost}/${schwelle}`
  return el(
    'span',
    {
      klasse: `thermometer${bald ? ' bald' : ''}${text.length > 4 ? ' lang' : ''}`,
      attr: { 'data-z': 'frost' },
    },
    symbol('zustand_frost', '', ZUSTAENDE.frost?.name ?? ''),
    el(
      'span',
      'thermometer-rohr',
      el('i', { stil: { transform: `translateX(${Math.min(1, frost / schwelle) * 100 - 100}%)` } }),
      el('b', '', text),
    ),
  )
}
/** Marken, deren Platz das Thermometer braucht */
export const THERMOMETER = 2
