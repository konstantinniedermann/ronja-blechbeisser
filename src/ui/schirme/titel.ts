// Titel und Wahl von Held, Stufe und Seriennummer
import { heldDef, relikt } from '../../daten/index.ts'
import { relikttext } from '../../daten/kartentext.ts'
import type { Lauf } from '../../sim/typen.ts'
import { bild, bildpfad, symbol } from '../bild.ts'
import { el, knopf } from '../dom.ts'
import { hoechsteStufe } from '../fortschritt.ts'
import { homescreenTipp } from '../homescreen.ts'
import { kleineKarte, textzeile } from '../karte.ts'
import { TITEL, WAHL } from '../texte.ts'
import { frage, kartenFenster, reliktFenster } from './fenster.ts'
import { startkarten } from './logik.ts'
import { marke, menueschirm, type Ansicht, type App, type Schirmbau } from './schirm.ts'

/** Ein offener Lauf endet, wenn ein neuer beginnt: einmal nachfragen. */
export const frageNeu = (app: App, offen: Lauf, tu: () => void): void =>
  frage(app, {
    titel: TITEL.frageNeu,
    text: offen.eigenerSeed ? TITEL.frageNeuTextEigen : TITEL.frageNeuText,
    ja: TITEL.frageNeuJa,
    nein: TITEL.frageNeuNein,
    tu,
  })

export function titelSchirm(app: App): Schirmbau {
  const l = app.offen()
  const neu = () => (l ? frageNeu(app, l, () => app.geh('neu')) : app.geh('neu'))
  const klein = (name: string, text: string, a: Ansicht) =>
    knopf([symbol(name), text], () => app.geh(a), { klasse: 'knopf klein-hoch' })
  return {
    ort: 'titel',
    dunkel: 'kaum',
    musik: 'menue',
    e: el(
      'main',
      'schirm titel',
      el('h1', { attr: { tabindex: -1 } }, `${TITEL.name} `, el('small', '', TITEL.untertitel)),
      el(
        'div',
        'titel-unten',
        homescreenTipp(),
        l
          ? knopf(
              el('span', '', TITEL.weiter, el('small', '', TITEL.stand(l.akt, l.kraft, l.maxKraft))),
              () => app.geh('lauf'),
              { klasse: 'knopf haupt' },
            )
          : null,
        knopf(TITEL.neu, neu, { klasse: l ? 'knopf' : 'knopf haupt' }),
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

/** Nur Seriennummern aus Buchstaben und Ziffern, höchstens so lang */
const SEED_LAENGE = 12
const saeubere = (s: string) =>
  s
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, SEED_LAENGE)

export function heldenwahlSchirm(app: App): Schirmbau {
  const held = 'ronja'
  const d = heldDef(held)
  const f = app.speicher.fortschritt()
  const hoechste = hoechsteStufe(f, held)
  let stufe = f.letzte.find((e) => e.held === held)?.stufe ?? 0
  const aufKnopf = el('small', '')
  const zahl = el('b', { attr: { 'aria-live': 'polite', 'data-stufe': true } })
  const text = el('p', '')
  const zusatz = el('p', 'leise')
  const tiefer = knopf('−', () => setze(stufe - 1), { klasse: 'knopf rund', sagt: WAHL.leichter })
  const hoeher = knopf('+', () => setze(stufe + 1), { klasse: 'knopf rund', sagt: WAHL.schwerer })
  function setze(n: number) {
    stufe = Math.max(0, Math.min(hoechste, n))
    zahl.textContent = aufKnopf.textContent = WAHL.stufe(stufe)
    text.textContent = WAHL.stufen[stufe] ?? ''
    zusatz.textContent =
      stufe > 1
        ? WAHL.dazu
        : stufe === hoechste && stufe < WAHL.stufen.length - 1
          ? WAHL.naechste(stufe + 1)
          : ''
    zusatz.hidden = !zusatz.textContent
    tiefer.disabled = stufe === 0
    hoeher.disabled = stufe === hoechste
  }
  setze(stufe)

  const feld = el('input', {
    klasse: 'seedfeld',
    sagt: WAHL.seedFeld,
    attr: {
      type: 'text',
      id: 'seed',
      autocomplete: 'off',
      autocapitalize: 'characters',
      spellcheck: 'false',
      enterkeyhint: 'done',
      maxlength: SEED_LAENGE,
    },
  })
  feld.addEventListener('input', () => {
    const sauber = saeubere(feld.value)
    if (sauber !== feld.value) feld.value = sauber
  })
  feld.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') feld.blur()
  })
  const seedteil = el(
    'div',
    { klasse: 'stapel', attr: { hidden: true } },
    feld,
    el('p', 'leise', WAHL.seedText),
  )
  const auf = knopf(
    WAHL.seed,
    () => {
      seedteil.hidden = !seedteil.hidden
      auf.setAttribute('aria-expanded', String(!seedteil.hidden))
      if (seedteil.hidden) feld.value = ''
      else {
        feld.focus()
        seedteil.scrollIntoView({ block: 'nearest' })
      }
    },
    { klasse: 'knopf leise', attr: { 'aria-expanded': 'false' } },
  )

  const e = menueschirm(
    app,
    WAHL.titel,
    el(
      'section',
      'tafel held',
      bild(bildpfad('karten', `${held}_wache`), 'held-bild'),
      el('div', '', el('h2', '', d.name), marke('kraft', WAHL.kraft(d.kraft)), el('p', 'leise', d.spruch)),
      el('p', 'held-mechanik', symbol('schwung'), d.mechanik),
    ),
    el('h2', '', WAHL.relikt),
    knopf(
      [
        symbol(`relikt_${d.relikt}`, 'zeilenbild'),
        el('span', '', relikt(d.relikt).name, el('small', '', ...textzeile(relikttext(d.relikt)))),
      ],
      () => reliktFenster(app, d.relikt),
      { klasse: 'blank zeile' },
    ),
    el('h2', '', WAHL.deck),
    el(
      'div',
      'rasterplatz',
      el(
        'div',
        'raster vier',
        ...startkarten(held).map(({ id, anzahl }) =>
          el(
            'div',
            'mit-schild',
            kleineKarte({ karte: { id, plus: false }, tipp: () => kartenFenster(app, { id, plus: false }) }),
            el('span', 'schild', WAHL.mal(anzahl)),
          ),
        ),
      ),
    ),
    el('section', 'tafel stufen', el('div', 'stufenwahl', tiefer, zahl, hoeher), text, zusatz),
    auf,
    seedteil,
  )
  e.append(
    el(
      'footer',
      'fuss',
      knopf(
        el('span', '', `${WAHL.los} `, aufKnopf),
        () => app.starte({ held, stufe, seed: feld.value.trim() || null }),
        {
          klasse: 'knopf haupt',
        },
      ),
    ),
  )
  return { ort: 'titel', dunkel: 'stark', musik: 'menue', e }
}
