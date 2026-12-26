// Ava: je wartendem Echo ein kleines Kartenbild
import { karte } from '../../../daten/index.ts'
import { echotext } from '../../../daten/kartentext.ts'
import { symbol } from '../../bild.ts'
import { kartenname } from '../../karte.ts'
import { ZEICHEN } from '../../texte.ts'
import { bildchen, dingreihe, eintrag, type Zeichenbau } from './bau.ts'
import './ava.css'

export const zeichen: Zeichenbau = () => {
  const zeile = dingreihe()
  return {
    schild: zeile.e,
    zeichne(l) {
      const echos = l.kampf?.echos ?? []
      zeile.setze(echos.map((e) => bildchen(karte(e.id, e.plus))))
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
