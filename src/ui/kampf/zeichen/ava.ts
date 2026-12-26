// Ava: eine Notenzeile, darauf je wartendem Echo ein kleines Kartenbild
import { karte } from '../../../daten/index.ts'
import { echotext } from '../../../daten/kartentext.ts'
import type { Echo } from '../../../sim/typen.ts'
import { symbol } from '../../bild.ts'
import { el } from '../../dom.ts'
import { kartenname } from '../../karte.ts'
import { ZEICHEN } from '../../texte.ts'
import { bildchen, dingreihe, eintrag, type Zeichenbau } from './bau.ts'
import './ava.css'

/** `zuege` steht nur da, wenn es mehr als einmal hallt. */
const note = (e: Echo) =>
  el(
    'span',
    'note',
    bildchen(karte(e.id, e.plus)),
    e.zuege > 1 ? el('b', 'note-zuege', String(e.zuege)) : null,
  )

export const zeichen: Zeichenbau = () => {
  const zeile = dingreihe()
  zeile.e.classList.add('noten')
  return {
    schild: zeile.e,
    zeichne(l) {
      const echos = l.kampf?.echos ?? []
      zeile.setze(echos.map(note))
      return ZEICHEN.ava.sagt(echos.length)
    },
    fenster(l) {
      const echos = l.kampf?.echos ?? []
      if (!echos.length) return [eintrag(symbol('echo'), ZEICHEN.ava.sagt(0), ZEICHEN.ava.leer)]
      return echos.map((e) => {
        const texte = echotext(e, l)
        const titel = kartenname(e) + (e.zuege > 1 ? ZEICHEN.ava.mal(e.zuege) : '')
        return eintrag(bildchen(karte(e.id, e.plus)), titel, ...(texte.length ? texte : [ZEICHEN.ava.stumm]))
      })
    },
  }
}
