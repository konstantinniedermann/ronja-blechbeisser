// Kopfzeile im Kampf: Kraft, Knochen, Deck, Menü, darunter Relikte und Leckerli.
import { GEBIETE, leckerli, RELIKTE } from '../../daten/index.ts'
import type { Lauf } from '../../sim/typen.ts'
import { symbol } from '../bild.ts'
import { el, knopf, schreibe, verborgene } from '../dom.ts'
import { reliktbild } from '../relikt.ts'
import { KAMPF, ORTSREGEL } from '../texte.ts'
import { ortWirktIn, zeigeKarten, zeigeOrt, zeigeRelikt } from './fenster.ts'

export function erstelleKopfzeile(
  schirm: HTMLElement,
  o: {
    /** Immer der neuste Zustand */
    lauf(): Lauf
    menue?: (() => void) | undefined
    tippLeckerli(id: string, platz: number): void
  },
) {
  const kraft = el('span', '')
  const knochen = el('span', '')
  const deckzahl = el('span', '')
  const kraftmarke = el('span', 'marke', symbol('kraft'), kraft)
  const deck = knopf(
    [symbol('deck'), deckzahl],
    () => zeigeKarten(schirm, { titel: KAMPF.deck, karten: o.lauf().deck }),
    { klasse: 'blank marke tippbar' },
  )
  const relikte = el('div', { klasse: 'k-relikte', sagt: KAMPF.relikte, attr: { role: 'group' } })
  const mehr = verborgene(relikte)
  const taschen = el('div', { klasse: 'k-leckerli', sagt: KAMPF.leckerli, attr: { role: 'group' } })
  const e = el(
    'header',
    'k-kopf',
    el(
      'div',
      'k-leiste',
      kraftmarke,
      el('span', 'marke', symbol('knochen'), knochen),
      deck,
      o.menue
        ? knopf([symbol('menue'), el('span', 'ersatz', '☰')], o.menue, {
            klasse: 'blank tippbar',
            sagt: KAMPF.menue,
          })
        : null,
    ),
    el('div', 'k-taschen', relikte, mehr.e, taschen),
  )
  let gezeichnet = ''

  return {
    e,
    relikt: (id: string) => relikte.querySelector(`[data-relikt="${id}"]`),
    /** `ganz`: auch die Kraft; im Zug der Maschinen folgt sie erst danach. */
    zeichne(ganz = true) {
      const lauf = o.lauf()
      if (ganz) {
        schreibe(kraft, `${lauf.kraft}/${lauf.maxKraft}`)
        kraftmarke.setAttribute('aria-label', KAMPF.kraft(lauf.kraft, lauf.maxKraft))
      }
      schreibe(knochen, lauf.knochen)
      schreibe(deckzahl, lauf.deck.length)
      deck.setAttribute('aria-label', KAMPF.deckOeffnen(lauf.deck.length))
      const zuege = ortWirktIn(lauf)
      const stand = JSON.stringify([lauf.relikte, lauf.leckerli, zuege])
      if (stand === gezeichnet) return
      gezeichnet = stand
      const gebiet = GEBIETE[lauf.gebiet ?? '']
      relikte.replaceChildren(
        // Ein Ort mit eigener Regel steht als Schild zuvorderst.
        ...(gebiet?.haken
          ? [
              knopf(
                [symbol(`gebiet_${gebiet.id}`), zuege === null ? null : el('b', '', zuege)],
                () => zeigeOrt(schirm, o.lauf()),
                {
                  klasse: 'blank tippbar',
                  sagt: [
                    ORTSREGEL.titel(gebiet.name, gebiet.regel ?? ''),
                    ...(zuege === null ? [] : [ORTSREGEL.wieder(zuege)]),
                  ].join('. '),
                  attr: { 'data-ort': gebiet.id },
                },
              ),
            ]
          : []),
        ...lauf.relikte.map((r) =>
          knopf(
            [reliktbild(r.id), r.stand > 0 ? el('b', '', r.stand) : null],
            () => zeigeRelikt(schirm, r.id),
            {
              klasse: `blank tippbar${r.stand < 0 ? ' leer' : ''}`,
              sagt: RELIKTE[r.id]?.name ?? r.id,
              attr: { 'data-relikt': r.id },
            },
          ),
        ),
      )
      mehr.zaehle()
      taschen.replaceChildren(
        ...lauf.leckerli.map((id, platz) => {
          if (!id) return el('span', { klasse: 'fach', sagt: KAMPF.leckerliLeer, attr: { role: 'img' } })
          return knopf(symbol(`leckerli_${id}`), () => o.tippLeckerli(id, platz), {
            klasse: 'blank tippbar fach voll',
            sagt: leckerli(id).name,
          })
        }),
      )
    },
  }
}
