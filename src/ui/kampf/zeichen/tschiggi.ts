// Tschiggi: eine Reihe Erdhügel, je vergrabener Karte einer, mit den Zügen bis zum Auftauchen
import { karte } from '../../../daten/index.ts'
import { kartentext } from '../../../daten/kartentext.ts'
import { symbol } from '../../bild.ts'
import { el } from '../../dom.ts'
import { kartenname } from '../../karte.ts'
import { ZEICHEN } from '../../texte.ts'
import { bildchen, dingreihe, eintrag, type Zeichenbau } from './bau.ts'
import './tschiggi.css'

export const zeichen: Zeichenbau = () => {
  const zeile = dingreihe()
  return {
    schild: zeile.e,
    zeichne(l) {
      const gruben = l.kampf?.gruben ?? []
      zeile.setze(
        gruben.map((g) =>
          el('span', g.zuege <= 1 ? 'huegel bald' : 'huegel', symbol('huegel'), el('b', '', g.zuege)),
        ),
      )
      const { sagt, naechste } = ZEICHEN.tschiggi
      return sagt(gruben.length) + (gruben.length ? naechste(Math.min(...gruben.map((g) => g.zuege))) : '')
    },
    fenster(l) {
      const gruben = l.kampf?.gruben ?? []
      if (!gruben.length) return [eintrag(symbol('huegel'), ZEICHEN.tschiggi.sagt(0), ZEICHEN.tschiggi.leer)]
      return gruben.map(({ karte: c, zuege }) =>
        eintrag(
          bildchen(karte(c.id, c.plus)),
          `${kartenname(c)}, ${ZEICHEN.tschiggi.in(zuege)}`,
          ...kartentext(c, c.plus, l, null, { fund: true }),
        ),
      )
    },
  }
}
