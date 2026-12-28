// Kopfzeile während des Laufs, 88 Pixel hoch: Kraft, Knochen, Akt, Deck, Menü; darunter Relikte und Leckerli.
import { leckerli, relikt } from '../../daten/index.ts'
import { aktNummer } from '../../sim/punkte.ts'
import type { Lauf } from '../../sim/typen.ts'
import { symbol } from '../bild.ts'
import { el, knopf, verborgene } from '../dom.ts'
import { reliktbild } from '../relikt.ts'
import { KOPF } from '../texte.ts'
import { deckFenster } from './deck.ts'
import { reliktFenster, vorratFenster } from './fenster.ts'
import { menueFenster } from './menue.ts'
import { marke, type App } from './schirm.ts'

export interface Kopfwahl {
  lauf: Lauf
  deck(): void
  menue(): void
  relikt(id: string): void
  /** Tipp auf ein Leckerli, `null` auf einen leeren Platz */
  leckerli(platz: number | null): void
}

/** Ohne App benutzbar, damit auch der Kampf sie nehmen kann */
export function kopfzeile(o: Kopfwahl): HTMLElement {
  const l = o.lauf
  const relikte = el(
    'div',
    { klasse: 'kopf-relikte', sagt: KOPF.relikte, attr: { role: 'group', 'data-scroll': 'relikte' } },
    ...l.relikte.map((r) =>
      knopf(reliktbild(r.id), () => o.relikt(r.id), {
        klasse: `blank kopf-ding${r.stand < 0 ? ' verbraucht' : ''}`,
        sagt: relikt(r.id).name,
        attr: { 'data-relikt': r.id, 'data-f': `relikt-${r.id}` },
      }),
    ),
  )
  return el(
    'header',
    'kopf',
    el(
      'div',
      'kopf-oben',
      marke('kraft', `${l.kraft}/${l.maxKraft}`, KOPF.kraft(l.kraft, l.maxKraft)),
      marke('knochen', l.knochen, `${l.knochen} Knochen`),
      el('span', 'kopf-akt', l.endlos ? KOPF.akt(aktNummer(l)) : KOPF.aktVon(l.akt)),
      knopf([symbol('deck'), String(l.deck.length)], o.deck, {
        klasse: 'blank kopf-knopf',
        sagt: KOPF.deck(l.deck.length),
        attr: { 'data-f': 'deck' },
      }),
      knopf([symbol('menue'), el('span', 'ersatz', '☰')], o.menue, {
        klasse: 'blank kopf-knopf',
        sagt: KOPF.menue,
        attr: { 'data-f': 'menue' },
      }),
    ),
    el(
      'div',
      'kopf-unten',
      relikte,
      verborgene(relikte).e,
      el(
        'div',
        { klasse: 'kopf-leckerli', sagt: KOPF.leckerli, attr: { role: 'group' } },
        ...l.leckerli.map((id, platz) =>
          knopf(id ? symbol(`leckerli_${id}`) : null, () => o.leckerli(id ? platz : null), {
            klasse: `blank kopf-ding${id ? '' : ' leer'}`,
            sagt: id ? leckerli(id).name : KOPF.leer,
            attr: { 'data-leckerli': platz, 'data-f': `leckerli-${platz}` },
          }),
        ),
      ),
    ),
  )
}

export const kopf = (app: App): HTMLElement =>
  kopfzeile({
    lauf: app.lauf(),
    deck: () => deckFenster(app, { karten: app.lauf().deck }),
    menue: () => menueFenster(app),
    relikt: (id) => reliktFenster(app, id),
    leckerli: (platz) =>
      platz === null
        ? void app.fenster({ titel: KOPF.leckerli, inhalt: [el('p', '', KOPF.leerText)] })
        : vorratFenster(app, platz),
  })
