import { symbol } from '../bild.ts'
import { el, knopf } from '../dom.ts'
import { leererFortschritt } from '../fortschritt.ts'
import type { Einstellungen } from '../speicher.ts'
import { EINSTELLUNGEN } from '../texte.ts'
import { frage } from './fenster.ts'
import { menueschirm, type App, type Schirmbau } from './schirm.ts'

type Schaltbar = 'musik' | 'klaenge' | 'schnell'

function schalter(app: App, was: Schaltbar, text: string, dazu?: string): HTMLElement {
  const k = knopf(
    [
      el('span', '', text, dazu ? el('small', '', dazu) : null),
      el('span', { klasse: 'wippe', attr: { 'aria-hidden': true } }),
    ],
    () => {
      const an = !app.einstellungen()[was]
      app.setze({ [was]: an })
      k.setAttribute('aria-checked', String(an))
    },
    {
      klasse: 'blank zeile schaltzeile',
      attr: { role: 'switch', 'aria-checked': String(app.einstellungen()[was]), 'data-schalter': was },
    },
  )
  return k
}

function bewegungswahl(app: App): HTMLElement {
  const werte = ['system', 'an', 'aus'] as const
  const jetzt = app.einstellungen().wenigerBewegung
  const knoepfe = werte.map((w: Einstellungen['wenigerBewegung']) =>
    knopf(
      EINSTELLUNGEN.bewegungArt[w],
      () => {
        app.setze({ wenigerBewegung: w })
        knoepfe.forEach((k, i) => k.setAttribute('aria-checked', String(werte[i] === w)))
      },
      { klasse: 'reiter', attr: { role: 'radio', 'aria-checked': String(w === jetzt), 'data-bewegung': w } },
    ),
  )
  return el(
    'div',
    'zeile hoch',
    el('span', '', EINSTELLUNGEN.bewegung, el('small', '', EINSTELLUNGEN.bewegungText)),
    el(
      'div',
      { klasse: 'reiterleiste', sagt: EINSTELLUNGEN.bewegung, attr: { role: 'radiogroup' } },
      ...knoepfe,
    ),
  )
}

/** Auch im Pausenmenü */
export const schalterliste = (app: App): HTMLElement =>
  el(
    'div',
    'liste',
    schalter(app, 'musik', EINSTELLUNGEN.musik),
    schalter(app, 'klaenge', EINSTELLUNGEN.klaenge),
    schalter(app, 'schnell', EINSTELLUNGEN.schnell, EINSTELLUNGEN.schnellText),
    bewegungswahl(app),
  )

export function einstellungenSchirm(app: App): Schirmbau {
  const einfuehrung = knopf([symbol('ort_spur'), EINSTELLUNGEN.einfuehrung], () => {
    app.speicher.aendereFortschritt((f) => (f.einfuehrung ? { ...f, einfuehrung: false } : f))
    app.melde(EINSTELLUNGEN.einfuehrungDann)
  })
  const loeschen = knopf(EINSTELLUNGEN.loeschen, () =>
    frage(app, {
      titel: EINSTELLUNGEN.frage,
      text: EINSTELLUNGEN.frageText,
      ja: EINSTELLUNGEN.frageJa,
      nein: EINSTELLUNGEN.frageNein,
      tu: () => {
        app.speicher.aendereFortschritt(() => leererFortschritt())
        app.vergissLauf()
        app.melde(EINSTELLUNGEN.geloescht)
      },
    }),
  )
  return {
    ort: 'titel',
    dunkel: 'stark',
    musik: 'menue',
    e: menueschirm(
      app,
      EINSTELLUNGEN.titel,
      schalterliste(app),
      einfuehrung,
      loeschen,
      el('p', 'leise mitte', EINSTELLUNGEN.fassung(__BAU__)),
    ),
  }
}
