// Hera: Ballkorb mit der Zahl der liegenden Bälle. Die Bälle bei den Maschinen stehen in hera-baelle.ts.
import { karte as karteDef, MASCHINEN } from '../../../daten/index.ts'
import { rueckwegtext } from '../../../daten/kartentext.ts'
import { symbol } from '../../bild.ts'
import { el, schreibe } from '../../dom.ts'
import { kartenname } from '../../karte.ts'
import { ZEICHEN } from '../../texte.ts'
import { bildchen, eintrag, type Zeichenbau } from './bau.ts'
import './hera.css'

/** Mehr Bälle haben im Korb nicht Platz, die Zahl nennt alle. */
const IM_KORB = 3

/** Korb mit den liegenden Bällen. Leer ist er leer. */
function ballkorb() {
  const baelle = el('span', 'ballkorb-baelle')
  const zahl = el('b', '')
  return {
    e: el('span', 'zahlschild ballkorb', baelle, el('span', 'ballkorb-korb'), zahl),
    setze(n: number) {
      const drin = Math.min(n, IM_KORB)
      if (baelle.childElementCount !== drin)
        baelle.replaceChildren(...Array.from({ length: drin }, () => symbol('ball')))
      schreibe(zahl, n)
    },
  }
}

export const zeichen: Zeichenbau = () => {
  const korb = ballkorb()
  return {
    schild: korb.e,
    zeichne(l) {
      const n = l.kampf?.baelle?.length ?? 0
      korb.setze(n)
      return ZEICHEN.hera.sagt(n)
    },
    fenster(l) {
      const baelle = l.kampf?.baelle ?? []
      if (!baelle.length) return [eintrag(symbol('ball'), ZEICHEN.hera.sagt(0), ZEICHEN.hera.leer)]
      const liste = baelle.map(({ karte, ziel }) => {
        const bei = l.kampf?.gegner.find((g) => g.nr === ziel)
        const wo = MASCHINEN[bei?.id ?? '']?.name
        const titel = wo ? ZEICHEN.hera.bei(kartenname(karte), wo) : kartenname(karte)
        return eintrag(bildchen(karteDef(karte.id, karte.plus)), titel, rueckwegtext(karte, l, ziel))
      })
      return liste.length > 1 ? [el('p', '', ZEICHEN.hera.reihenfolge), ...liste] : liste
    },
  }
}
