// Hera: Ballkorb mit der Zahl der liegenden Bälle. Die Bälle bei den Maschinen stehen in hera-baelle.ts.
import { MASCHINEN } from '../../../daten/index.ts'
import { rueckwegtext } from '../../../daten/kartentext.ts'
import { symbol } from '../../bild.ts'
import { kartenname } from '../../karte.ts'
import { ZEICHEN } from '../../texte.ts'
import { eintrag, zahlschild, type Zeichenbau } from './bau.ts'
import './hera.css'

export const zeichen: Zeichenbau = () => {
  const korb = zahlschild('ball')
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
      return baelle.map(({ karte, ziel }) => {
        const bei = l.kampf?.gegner.find((g) => g.nr === ziel)
        const wo = MASCHINEN[bei?.id ?? '']?.name
        const titel = wo ? ZEICHEN.hera.bei(kartenname(karte), wo) : kartenname(karte)
        return eintrag(symbol('ball'), titel, rueckwegtext(karte, l, ziel))
      })
    },
  }
}
