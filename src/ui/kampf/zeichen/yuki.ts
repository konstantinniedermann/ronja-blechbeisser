// Yuki: Wetterwolke mit der Zahl nasser Maschinen. Die Funken stehen in yuki-funken.ts.
import { MASCHINEN } from '../../../daten/index.ts'
import { begriff } from '../../../daten/kartentext.ts'
import type { Lauf } from '../../../sim/typen.ts'
import { symbol } from '../../bild.ts'
import { ZEICHEN } from '../../texte.ts'
import { eintrag, zahlschild, type Zeichenbau } from './bau.ts'
import './yuki.css'

const nasse = (l: Lauf) => (l.kampf?.gegner ?? []).filter((g) => g.kraft > 0 && (g.zustaende.nass ?? 0) > 0)

export const zeichen: Zeichenbau = () => {
  const wolke = zahlschild('gewitter')
  return {
    schild: wolke.e,
    vorn: 'nass',
    zeichne(l) {
      const n = nasse(l).length
      wolke.setze(n)
      return ZEICHEN.yuki.sagt(n)
    },
    fenster: (l) => [
      eintrag(
        symbol('gewitter'),
        ZEICHEN.yuki.sagt(nasse(l).length),
        ...nasse(l).map((g) => ZEICHEN.yuki.nass(MASCHINEN[g.id]?.name ?? g.id, g.zustaende.nass ?? 0)),
        begriff('kurzschluss').text,
        ZEICHEN.yuki.marke,
      ),
    ],
  }
}
