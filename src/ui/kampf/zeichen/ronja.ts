// Ronja: Schwungleiste
import { begriff } from '../../../daten/kartentext.ts'
import { symbol } from '../../bild.ts'
import { erstelleSchwungleiste } from '../teile.ts'
import { eintrag, type Zeichenbau } from './bau.ts'

export const zeichen: Zeichenbau = () => {
  const leiste = erstelleSchwungleiste()
  return {
    leiste: leiste.e,
    laufend: ({ schwung }) => leiste.setze(schwung),
    fenster: (l) => {
      const { name, text } = begriff('schwung')
      return [eintrag(symbol('schwung'), `${name} ${l.kampf?.schwung ?? 0}`, text)]
    },
  }
}
