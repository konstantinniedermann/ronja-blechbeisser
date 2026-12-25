// Pause während des Laufs
import { el, knopf } from '../dom.ts'
import { MENUE } from '../texte.ts'
import { schalterliste } from './einstellungen.ts'
import { frage } from './fenster.ts'
import type { App } from './schirm.ts'

export function menueFenster(app: App): void {
  const l = app.lauf()
  const f = app.fenster({
    titel: MENUE.titel,
    inhalt: [
      el(
        'div',
        'scroll stapel',
        el('p', 'leise', MENUE.gespeichert),
        schalterliste(app),
        el('p', 'leise seedzeile', `${MENUE.stufe(l.stufe)}, ${MENUE.seed} `, el('b', 'seed', l.seed)),
        el(
          'div',
          'reihe',
          knopf(MENUE.aufgeben, () =>
            frage(app, {
              titel: MENUE.frage,
              text: l.eigenerSeed ? MENUE.frageTextEigen : MENUE.frageText,
              ja: MENUE.frageJa,
              nein: MENUE.frageNein,
              tu: () => {
                f.schliesse()
                app.gibAuf()
              },
            }),
          ),
          knopf(MENUE.zumTitel, () => {
            f.schliesse()
            app.geh('titel')
          }),
        ),
      ),
    ],
    fuss: [knopf(MENUE.weiter, () => f.schliesse(), { klasse: 'knopf haupt' })],
  })
}
