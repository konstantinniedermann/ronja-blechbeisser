// Platzhalter hinter der Schnittstelle des Kampfschirms (Task 6). Gewinnen und verlieren kann man nur in Entwicklung
// und Tests; `greifEin` ersetzt dort den Zustand am Befehl vorbei.
import type { Lauf } from '../../sim/typen.ts'
import { gruppe, maschine } from '../../daten/index.ts'
import { bild, maschinenbild } from '../bild.ts'
import { el, knopf } from '../dom.ts'
import { KAMPFERSATZ, KOPF } from '../texte.ts'
import { gewonnen, verloren } from './testzugang.ts'
import { ueberschrift, type ZeigeKampf } from './schirm.ts'

export const kampfersatz =
  (greifEin: ((neu: Lauf) => void) | null): ZeigeKampf =>
  (wurzel, { lauf, beendet, menue }) => {
    const ids = gruppe(lauf.kampf!.gruppe).maschinen
    const ende = (wie: (l: Lauf) => Lauf) => () => {
      greifEin?.(wie(lauf))
      beendet()
    }
    const e = el(
      'main',
      'schirm kampfersatz',
      ueberschrift([...new Set(ids)].map((id) => maschine(id).name).join(', ')),
      el('div', 'ersatzbilder', ...ids.map((id) => bild(maschinenbild({ id, phase: 0 }, '0')))),
      el('p', '', KAMPFERSATZ.text),
      greifEin ? knopf(KAMPFERSATZ.gewinnen, ende(gewonnen), { klasse: 'knopf haupt' }) : null,
      greifEin ? knopf(KAMPFERSATZ.verlieren, ende(verloren)) : null,
      menue ? knopf(KOPF.menue, menue) : null,
    )
    wurzel.append(e)
    return { schliesse: () => e.remove() }
  }
