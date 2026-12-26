// Ivy: Jede Maschine zeigt ihr Thermometer, auch ohne Frost. Gezeichnet wird es in ivy-frost.ts, der Eisblock in ivy.css.
import { begriff } from '../../../daten/kartentext.ts'
import { hatZustand, schwelleVon } from '../../../sim/rechnen.ts'
import { symbol } from '../../bild.ts'
import { ZEICHEN } from '../../texte.ts'
import { eintrag, maschinenname, type Zeichenbau } from './bau.ts'
import './ivy.css'

export const zeichen: Zeichenbau = () => ({
  thermometer: true,
  fenster: (l) => [
    eintrag(
      symbol('zustand_frost'),
      begriff('schwelle').name,
      ...(l.kampf?.gegner ?? [])
        .filter((g) => g.kraft > 0)
        .map((g) =>
          ZEICHEN.ivy.stand(
            maschinenname(l, g),
            g.zustaende.frost ?? 0,
            schwelleVon(l, g),
            hatZustand(g, 'eingefroren'),
          ),
        ),
      begriff('schwelle').text,
    ),
  ],
})
