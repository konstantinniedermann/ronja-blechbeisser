// Titel
import { HELDEN } from '../../daten/index.ts'
import { aktNummer } from '../../sim/punkte.ts'
import type { Lauf } from '../../sim/typen.ts'
import { bild, bildpfad, symbol } from '../bild.ts'
import { el, knopf } from '../dom.ts'
import { HUNDEFOLGE, leiste, naechsterHund, neueHundeGezeigt, tagGespielt } from '../fortschritt.ts'
import { homescreenTipp } from '../homescreen.ts'
import { ALLG, ENDE, ENDLOS, HUNDE, MODUS, TAG, TITEL } from '../texte.ts'
import { frage } from './fenster.ts'
import { hundename, tagesdatum } from './logik.ts'
import type { Ansicht, App, Schirmbau } from './schirm.ts'

/** Ein offener Lauf endet, wenn ein neuer beginnt: einmal nachfragen. */
export const frageNeu = (app: App, offen: Lauf, tu: () => void): void =>
  frage(app, {
    titel: TITEL.frageNeu,
    text:
      offen.modus === 'endlos'
        ? ENDLOS.frageNeuText
        : offen.eigenerSeed
          ? TITEL.frageNeuTextEigen
          : TITEL.frageNeuText,
    ja: TITEL.frageNeuJa,
    nein: TITEL.frageNeuNein,
    tu,
  })

/** Neue Hunde, die noch kein Schlussbild gezeigt hat: einmal vorstellen. Wer noch nicht wählbar ist, wartet damit. */
function stelleVor(app: App): void {
  const neue = app.speicher.fortschritt().neueHunde
  const da = HUNDEFOLGE.filter((h) => neue.includes(h) && HELDEN[h])
  if (da.length === 0) return
  app.speicher.aendereFortschritt((f) => neueHundeGezeigt(f, da))
  const fenster = app.fenster({
    titel: HUNDE.neue(da.length),
    inhalt: [
      el('div', 'hundereihe', ...da.map((h) => bild(bildpfad('karten', `${h}_sitz`)))),
      el('p', '', HUNDE.neueText(da.map(hundename))),
    ],
    fuss: [
      knopf(ALLG.schliessen, () => fenster.schliesse()),
      knopf(
        HUNDE.ansehen,
        () => {
          fenster.schliesse()
          app.geh('neu')
        },
        { klasse: 'knopf haupt' },
      ),
    ],
  })
}

/** Worum es geht, und was als Nächstes dazukommt */
function aussicht(app: App): HTMLElement {
  const f = app.speicher.fortschritt()
  const hund = naechsterHund(f)
  const paket = leiste(f)
  const text = hund
    ? HUNDE.titelBald(hundename(hund.held), hund.laeufe)
    : paket
      ? `${ENDE.naechstes(paket.paket.name)}, ${ENDE.noch(Math.max(0, paket.bis - paket.stand))}`
      : null
  return el(
    'div',
    'aussicht',
    hund ? bild(bildpfad('karten', `${hund.held}_wache`), 'umrissbild') : symbol('stern'),
    el('p', '', TITEL.ziel, text ? el('small', '', text) : null),
  )
}

export function titelSchirm(app: App): Schirmbau {
  const l = app.offen()
  const heute = tagGespielt(app.speicher.fortschritt(), tagesdatum(new Date()))
  const neu = () => (l ? frageNeu(app, l, () => app.geh('neu', true)) : app.geh('neu'))
  const klein = (name: string, text: string, a: Ansicht) =>
    knopf([symbol(name), text], () => app.geh(a), { klasse: 'knopf klein-hoch' })
  return {
    ort: 'titel',
    dunkel: 'kaum',
    musik: 'menue',
    gezeigt: () => stelleVor(app),
    e: el(
      'main',
      'schirm titel',
      el('h1', { attr: { tabindex: -1 } }, `${TITEL.name} `, el('small', '', TITEL.untertitel)),
      el(
        'div',
        'titel-unten',
        homescreenTipp(),
        aussicht(app),
        l
          ? knopf(
              el('span', '', TITEL.weiter, el('small', '', TITEL.stand(aktNummer(l), l.kraft, l.maxKraft))),
              () => app.geh('lauf'),
              { klasse: 'knopf haupt' },
            )
          : null,
        knopf(TITEL.neu, neu, { klasse: l ? 'knopf' : 'knopf haupt' }),
        el(
          'div',
          'reihe',
          knopf(el('span', '', MODUS.tag, el('small', '', heute ? MODUS.uebung : TAG.zaehlt)), () =>
            app.geh('tag'),
          ),
          knopf(MODUS.eigen, () => app.geh('eigen')),
        ),
        el(
          'div',
          'reihe',
          klein('stern', TITEL.sammlung, 'sammlung'),
          klein('krone', TITEL.letzte, 'letzte'),
          klein('ort_kampf', TITEL.einstellungen, 'einstellungen'),
        ),
      ),
    ),
  }
}
