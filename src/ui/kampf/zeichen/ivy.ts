// Ivy: Jede Maschine zeigt ihr Thermometer, auch ohne Frost. Thermometer und Eisblock zeichnet die Bühne.
import { MASCHINEN } from '../../../daten/index.ts'
import { begriff } from '../../../daten/kartentext.ts'
import { schwelleVon } from '../../../sim/rechnen.ts'
import { symbol } from '../../bild.ts'
import { ZEICHEN } from '../../texte.ts'
import { eintrag, type Zeichenbau } from './bau.ts'

export const zeichen: Zeichenbau = () => ({
  thermometer: true,
  fenster: (l) => [
    eintrag(
      symbol('zustand_frost'),
      begriff('schwelle').name,
      ...(l.kampf?.gegner ?? [])
        .filter((g) => g.kraft > 0)
        .map((g) =>
          ZEICHEN.ivy.stand(MASCHINEN[g.id]?.name ?? g.id, g.zustaende.frost ?? 0, schwelleVon(l, g)),
        ),
      begriff('schwelle').text,
    ),
  ],
})
