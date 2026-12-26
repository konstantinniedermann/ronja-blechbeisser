// Tschiggi: eine Reihe Erdhügel, je vergrabener Karte einer, mit den Zügen bis zum Auftauchen
import { karte } from '../../../daten/index.ts'
import { kartentext } from '../../../daten/kartentext.ts'
import type { Grube, Lauf, Textzeile } from '../../../sim/typen.ts'
import { symbol } from '../../bild.ts'
import { el } from '../../dom.ts'
import { kartenname } from '../../karte.ts'
import { ZEICHEN } from '../../texte.ts'
import { bildchen, dingreihe, eintrag, type Zeichenbau } from './bau.ts'
import './tschiggi.css'

/** Was die Karte im Boden als Fundstück tun wird. Dann liegt sie selbst nicht mehr dort und zählt nicht mit. */
export function grubentext({ karte: c }: Grube, l: Lauf): Textzeile[] {
  const k = l.kampf
  const danach = k && { ...l, kampf: { ...k, gruben: (k.gruben ?? []).filter((g) => g.karte.nr !== c.nr) } }
  return kartentext(c, c.plus, danach, null, { fund: true })
}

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
      return gruben.map((g) =>
        eintrag(
          bildchen(karte(g.karte.id, g.karte.plus)),
          `${kartenname(g.karte)}, ${ZEICHEN.tschiggi.in(g.zuege)}`,
          ...grubentext(g, l),
        ),
      )
    },
  }
}
