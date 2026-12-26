// Auffangnetz: Ein gespeicherter Lauf lässt sich nicht zeichnen. Der Schirm braucht darum nichts vom Lauf.
import { el, knopf } from '../dom.ts'
import { ABSTURZ } from '../texte.ts'
import { ueberschrift, type Schirmbau } from './schirm.ts'

export const absturzSchirm = (o: { verwirf(): void; zumTitel(): void }): Schirmbau => ({
  ort: 'titel',
  dunkel: 'stark',
  musik: 'menue',
  e: el(
    'main',
    { klasse: 'schirm absturz', attr: { 'data-absturz': true } },
    el(
      'div',
      'scroll',
      el(
        'div',
        'tafel erzaehlt',
        ueberschrift(ABSTURZ.titel),
        el('p', '', ABSTURZ.text),
        el('p', 'leise', ABSTURZ.rat),
      ),
    ),
    el(
      'footer',
      'fuss',
      knopf(ABSTURZ.verwerfen, o.verwirf),
      knopf(ABSTURZ.zumTitel, o.zumTitel, { klasse: 'knopf haupt' }),
    ),
  ),
})
