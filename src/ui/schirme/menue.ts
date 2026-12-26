// Pause während des Laufs
import { el, knopf } from '../dom.ts'
import { SCHALTER } from '../../daten/index.ts'
import type { Lauf } from '../../sim/typen.ts'
import { symbol } from '../bild.ts'
import { ENDLOS, fuerHund, HILFE, MENUE, TAG } from '../texte.ts'
import { schalterliste } from './einstellungen.ts'
import { frage } from './fenster.ts'
import { hilfeFenster } from './hinweise.ts'
import { datumstext, hundename, modusname } from './logik.ts'
import type { App } from './schirm.ts'

/** Modus und Schalter dieses Laufs; null: ein gewöhnlicher */
function regeln(l: Lauf): HTMLElement | null {
  const name = l.modus === 'tag' ? TAG.vom(datumstext(l.seed.replace('tag-', ''))) : modusname(l)
  if (!name) return null
  const an = (l.schalter ?? []).map((id) => SCHALTER[id]?.name ?? id)
  return el('p', { klasse: 'leise', attr: { 'data-modus': l.modus ?? '' } }, [name, ...an].join(', '))
}
const frageText = (l: Lauf): string =>
  l.modus === 'endlos'
    ? ENDLOS.frageText
    : l.modus === 'tag' && l.eigenerSeed
      ? MENUE.frageTextUebung
      : l.modus === 'eigen'
        ? MENUE.frageTextRegeln
        : l.eigenerSeed
          ? MENUE.frageTextEigen
          : MENUE.frageText

export function menueFenster(app: App): void {
  const l = app.lauf()
  const f = app.fenster({
    titel: MENUE.titel,
    inhalt: [
      el(
        'div',
        'scroll stapel',
        el('p', 'leise', MENUE.gespeichert),
        knopf([symbol('ort_spur'), HILFE.knopf], () => hilfeFenster(app)),
        schalterliste(app),
        regeln(l),
        el('p', 'leise seedzeile', `${MENUE.stufe(l.stufe)}, ${MENUE.seed} `, el('b', 'seed', l.seed)),
        el(
          'div',
          'reihe',
          knopf(MENUE.aufgeben, () =>
            frage(app, {
              titel: MENUE.frage,
              text: fuerHund(frageText(l), hundename(l.held)),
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
