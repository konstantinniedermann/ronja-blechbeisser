// Karten im Raster: Deckansicht als Fenster und Wahl aus dem Deck als Schirm.
import { aktNummer } from '../../sim/punkte.ts'
import type { DeckWahl } from '../../sim/typen.ts'
import { el, knopf } from '../dom.ts'
import { kleineKarte } from '../karte.ts'
import { ALLG, DECK, DECKWAHL } from '../texte.ts'
import { kartenFenster } from './fenster.ts'
import { kopf } from './kopf.ts'
import { ausbaubar, ordne, type Deckkarte, type Ordnung } from './logik.ts'
import { aktmusik, aktort, ueberschrift, type App, type Schirmbau } from './schirm.ts'

/** Zuletzt gewählte Ordnung, bis zum Neuladen */
let ordnung: Ordnung = 'erhalten'

export function reiterleiste<T extends string>(o: {
  sagt: string
  werte: Record<T, string>
  jetzt: T
  tipp(w: T): void
}): HTMLElement {
  const alle = Object.keys(o.werte) as T[]
  const knoepfe = alle.map((w) =>
    knopf(
      o.werte[w],
      () => {
        knoepfe.forEach((k, i) => k.setAttribute('aria-checked', String(alle[i] === w)))
        o.tipp(w)
      },
      { klasse: 'reiter', attr: { role: 'radio', 'aria-checked': String(w === o.jetzt), 'data-reiter': w } },
    ),
  )
  return el('div', { klasse: 'reiterleiste', sagt: o.sagt, attr: { role: 'radiogroup' } }, ...knoepfe)
}

export function deckFenster(app: App, o: { titel?: string; karten: readonly Deckkarte[] }): void {
  let plus = false
  const raster = el('div', 'raster')
  const fuelle = () =>
    raster.replaceChildren(
      ...ordne(o.karten, ordnung).map((k) => {
        const karte = { ...k, plus: k.plus || (plus && ausbaubar(k.id)) }
        return kleineKarte({ karte, tipp: () => kartenFenster(app, karte) })
      }),
    )
  fuelle()
  const schalter = knopf(
    DECK.ausgebaut,
    () => {
      plus = !plus
      schalter.setAttribute('aria-pressed', String(plus))
      fuelle()
    },
    { klasse: 'knopf schalter', attr: { 'aria-pressed': 'false' } },
  )
  app.fenster({
    titel: `${o.titel ?? DECK.titel}: ${ALLG.karten(o.karten.length)}`,
    klasse: 'hoch',
    inhalt: [
      reiterleiste({
        sagt: DECK.ordnen,
        werte: DECK.ordnung,
        jetzt: ordnung,
        tipp: (w) => {
          ordnung = w
          fuelle()
        },
      }),
      el('div', 'scroll rasterplatz', o.karten.length ? raster : el('p', '', DECK.leer)),
      schalter,
    ],
  })
}

/** Offene Wahl aus dem Deck. Antippen liest zuerst; gewählt wird im Fenster. */
let gewaehlt: { wahl: string; nrn: number[] } = { wahl: '', nrn: [] }

export function deckwahlSchirm(app: App, w: DeckWahl): Schirmbau {
  const l = app.lauf()
  const kennung = JSON.stringify([l.kennung, aktNummer(l), l.reihe, w])
  if (gewaehlt.wahl !== kennung) gewaehlt = { wahl: kennung, nrn: [] }
  const { nrn } = gewaehlt
  const karten = ordne(
    l.deck.filter((k) => w.nrn.includes(k.nr)),
    'art',
  )
  const mehrere = w.anzahl > 1
  const tippe = (k: (typeof karten)[number]) => {
    const drin = nrn.includes(k.nr)
    kartenFenster(app, k, {
      vergleich: w.tat === 'ausbauen',
      handlungen: [
        mehrere
          ? {
              text: drin ? DECKWAHL.abwaehlen : DECKWAHL.waehlen,
              tipp: () => {
                // Ist schon alles gewählt, macht die erste Karte Platz.
                gewaehlt.nrn = drin ? nrn.filter((n) => n !== k.nr) : [...nrn, k.nr].slice(-w.anzahl)
                app.zeichne()
              },
            }
          : { text: DECKWAHL.tat[w.tat], tipp: () => app.tu({ art: 'waehle', nrn: [k.nr] }) },
      ],
    })
  }
  return {
    ort: aktort(l),
    dunkel: 'stark',
    musik: aktmusik(l),
    e: el(
      'main',
      'schirm laufschirm',
      kopf(app),
      el('div', 'ortskopf', ueberschrift(DECKWAHL.titel[w.tat](w.anzahl))),
      el(
        'div',
        { klasse: 'scroll rasterplatz fuellt', attr: { 'data-scroll': 'wahl' } },
        el(
          'div',
          'raster',
          ...karten.map((k) => {
            const e = kleineKarte({ karte: k, tipp: () => tippe(k) })
            e.classList.toggle('gewaehlt', nrn.includes(k.nr))
            e.dataset.f = `karte-${k.nr}`
            return e
          }),
        ),
      ),
      mehrere || w.abbrechbar
        ? el(
            'footer',
            'fuss',
            w.abbrechbar ? knopf(ALLG.abbrechen, () => app.tu({ art: 'weiter' })) : null,
            mehrere
              ? knopf(
                  `${DECKWAHL.tat[w.tat]} (${DECKWAHL.gewaehlt(nrn.length, w.anzahl)})`,
                  () => app.tu({ art: 'waehle', nrn: [...nrn] }),
                  { klasse: 'knopf haupt', attr: { disabled: nrn.length !== w.anzahl } },
                )
              : null,
          )
        : null,
    ),
  }
}
