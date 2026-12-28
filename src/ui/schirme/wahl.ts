// Vor dem Lauf: Hund, Stufe und Seriennummer, Eigene Regeln, Tageslauf
import { HELDEN, PAKETE, relikt, SCHALTER } from '../../daten/index.ts'
import { relikttext, schaltertext } from '../../daten/kartentext.ts'
import { TAG_STUFE, tageswahl } from '../../sim/lauf.ts'
import type { HeldDef, HeldId } from '../../sim/typen.ts'
import { bild, bildpfad, symbol } from '../bild.ts'
import { el, knopf, type Kind } from '../dom.ts'
import {
  HOECHSTE_STUFE,
  hoechsteStufe,
  HUNDEFOLGE,
  istOffen,
  leiste,
  tagGespielt,
  tagSeed,
  type Fortschritt,
} from '../fortschritt.ts'
import { kleineKarte, textzeile } from '../karte.ts'
import { reliktbild } from '../relikt.ts'
import { EIGEN, HUNDE, MODUS, TAG, WAHL } from '../texte.ts'
import { kartenFenster, reliktFenster } from './fenster.ts'
import { datumstext, hundename, startkarten, tagesdatum } from './logik.ts'
import { marke, menueschirm, type App, type Schirmbau } from './schirm.ts'

const ALLE: readonly HeldId[] = ['ronja', ...HUNDEFOLGE]
/** Zeichen der Spielweise */
const ZEICHEN: Record<HeldId, string> = {
  ronja: 'schwung',
  gaius: 'wucht',
  hera: 'ball',
  yuki: 'gewitter',
  ivy: 'flocke',
  ava: 'echo',
  tschiggi: 'huegel',
}

// ---------- Hund ----------
/** Wie ein gesperrter Hund dazukommt */
function wieOffen(f: Fortschritt, held: HeldId): string {
  const naechster = HUNDEFOLGE.find((h) => !istOffen(f, h))
  if (held === naechster) return HUNDE.naechster
  return HUNDE.nach(hundename(HUNDEFOLGE[HUNDEFOLGE.indexOf(held) - 1] ?? 'ronja'))
}

function hundetafel(held: HeldId, d: HeldDef | undefined, gesperrt: string | null): HTMLElement {
  return el(
    'section',
    { klasse: `tafel held${gesperrt ? ' gesperrt' : ''}`, attr: { 'data-held': held } },
    bild(bildpfad('karten', `${held}_wache`), 'held-bild'),
    el(
      'div',
      '',
      el('h2', '', hundename(held)),
      d ? marke('kraft', WAHL.kraft(d.kraft)) : null,
      d ? el('p', 'leise', d.spruch) : null,
    ),
    d ? el('p', 'held-mechanik', symbol(ZEICHEN[held]), d.mechanik) : null,
    gesperrt ? el('p', 'held-mechanik grund', gesperrt) : null,
  )
}

/** Startrelikt und Startkarten */
const ausruestung = (app: App, d: HeldDef): Kind[] => [
  el('h2', '', WAHL.relikt),
  knopf(
    [
      reliktbild(d.relikt),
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
      ...startkarten(d.id).map(({ id, anzahl }) =>
        el(
          'div',
          'mit-schild',
          kleineKarte({ karte: { id, plus: false }, tipp: () => kartenFenster(app, { id, plus: false }) }),
          el('span', 'schild', WAHL.mal(anzahl)),
        ),
      ),
    ),
  ),
]

/** Was zu Ronjas Paketen gehört, zeigt das Schlussbild; hier nur die eigenen des Hundes. */
function eigenesPaket(f: Fortschritt, held: HeldId): Kind {
  if (!PAKETE.some((p) => p.held === held)) return null
  const l = leiste(f, held)
  return l
    ? el('p', 'leise mitte', HUNDE.paket(l.paket.name, Math.max(0, l.bis - l.stand), hundename(held)))
    : null
}

// ---------- Seriennummer ----------
/** Nur Seriennummern aus Buchstaben und Ziffern, höchstens so lang */
const SEED_LAENGE = 12
const saeubere = (s: string) =>
  s
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, SEED_LAENGE)

function seedfeld(): { teile: HTMLElement[]; wert(): string | null } {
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
  return { teile: [auf, seedteil], wert: () => feld.value.trim() || null }
}

// ---------- Neuer Lauf und Eigene Regeln ----------
/** Bleibt bis zum Neuladen, damit «Nochmals» beim selben Hund und denselben Schaltern beginnt. */
const gemerkt: { held?: HeldId; stufe?: number; schalter: Set<string> } = { schalter: new Set() }

/** `eigen`: Eigene Regeln, alles wählbar */
export function heldenwahlSchirm(app: App, eigen = false): Schirmbau {
  const f = app.speicher.fortschritt()
  const letzte = f.letzte.filter((e) => e.modus === undefined)
  const offen = (h: HeldId) => eigen || istOffen(f, h)
  const waehlbar = (h: HeldId | undefined) => h !== undefined && HELDEN[h] !== undefined && offen(h)
  let held: HeldId = [gemerkt.held, letzte[0]?.held].find(waehlbar) ?? 'ronja'
  let stufe = 0
  let hoechste = 0

  // ---------- Stufe ----------
  const aufKnopf = el('small', '')
  const zahl = el('b', { attr: { 'aria-live': 'polite', 'data-stufe': true } })
  const text = el('p', '')
  const zusatz = el('p', 'leise')
  const tiefer = knopf('−', () => setze(stufe - 1), { klasse: 'knopf rund', sagt: WAHL.leichter })
  const hoeher = knopf('+', () => setze(stufe + 1), { klasse: 'knopf rund', sagt: WAHL.schwerer })
  function setze(n: number) {
    stufe = Math.max(0, Math.min(hoechste, n))
    if (eigen) gemerkt.stufe = stufe
    zahl.textContent = aufKnopf.textContent = WAHL.stufe(stufe)
    text.textContent = WAHL.stufen[stufe] ?? ''
    zusatz.textContent =
      stufe > 1
        ? WAHL.dazu
        : !eigen && stufe === hoechste && stufe < WAHL.stufen.length - 1
          ? WAHL.naechste(stufe + 1)
          : ''
    zusatz.hidden = !zusatz.textContent
    tiefer.disabled = stufe === 0
    hoeher.disabled = stufe === hoechste
  }

  // ---------- Hund ----------
  const seed = seedfeld()
  const seedteil = el('div', 'stapel', ...seed.teile)
  const los = knopf(
    el('span', '', `${WAHL.los} `, aufKnopf),
    () =>
      app.starte({
        held,
        stufe,
        seed: seed.wert(),
        ...(eigen ? { schalter: Object.keys(SCHALTER).filter((id) => gemerkt.schalter.has(id)) } : {}),
      }),
    { klasse: 'knopf haupt' },
  )
  const tafel = el('div', { klasse: 'stapel', attr: { 'aria-live': 'polite' } })
  const dazu = el('div', 'stapel')
  const stufenteil = el(
    'section',
    'tafel stufen',
    el('div', 'stufenwahl', tiefer, zahl, hoeher),
    text,
    zusatz,
  )
  const koepfe = ALLE.map((h) =>
    knopf(bild(bildpfad('karten', `${h}_wache`)), () => waehle(h), {
      klasse: `blank hundekopf${waehlbar(h) ? '' : ' gesperrt'}`,
      attr: { role: 'radio', 'data-hund': h, 'data-f': `hund-${h}` },
      sagt: waehlbar(h) ? hundename(h) : HUNDE.gesperrt(hundename(h)),
    }),
  )
  function waehle(h: HeldId) {
    held = h
    const geht = waehlbar(h)
    if (geht) gemerkt.held = h
    const d = HELDEN[h]
    koepfe.forEach((k, i) => k.setAttribute('aria-checked', String(ALLE[i] === h)))
    const grund = !offen(h) ? wieOffen(f, h) : d ? null : HUNDE.unterwegs
    tafel.replaceChildren(hundetafel(h, d, grund))
    dazu.replaceChildren(
      ...((d ? [offen(h) ? eigenesPaket(f, h) : null, ...ausruestung(app, d)] : []).filter(
        Boolean,
      ) as Node[]),
    )
    hoechste = eigen ? HOECHSTE_STUFE : hoechsteStufe(f, h)
    setze(eigen ? (gemerkt.stufe ?? 0) : (letzte.find((e) => e.held === h)?.stufe ?? 0))
    for (const teil of [stufenteil, seedteil]) teil.hidden = !geht
    los.disabled = !geht
  }
  waehle(held)

  const schalter = (id: string, name: string): HTMLElement => {
    const k = knopf(
      [
        el('span', '', name, el('small', '', ...textzeile(schaltertext(id)))),
        el('span', { klasse: 'wippe', attr: { 'aria-hidden': true } }),
      ],
      () => {
        if (!gemerkt.schalter.delete(id)) gemerkt.schalter.add(id)
        k.setAttribute('aria-checked', String(gemerkt.schalter.has(id)))
      },
      {
        klasse: 'blank zeile schaltzeile',
        attr: { role: 'switch', 'aria-checked': String(gemerkt.schalter.has(id)), 'data-regel': id },
      },
    )
    return k
  }
  const e = menueschirm(
    app,
    eigen ? MODUS.eigen : WAHL.titel,
    eigen ? el('p', 'leise mitte', EIGEN.text) : null,
    el('div', { klasse: 'hundewahl', sagt: HUNDE.wahl, attr: { role: 'radiogroup' } }, ...koepfe),
    tafel,
    ...(eigen
      ? [
          stufenteil,
          el('h2', '', EIGEN.schalter),
          el('div', 'liste', ...Object.values(SCHALTER).map((s) => schalter(s.id, s.name))),
          dazu,
        ]
      : [dazu, stufenteil]),
    seedteil,
  )
  e.append(el('footer', 'fuss', los))
  return { ort: 'titel', dunkel: 'stark', musik: 'menue', e }
}

// ---------- Tageslauf ----------
export function tagSchirm(app: App): Schirmbau {
  const f = app.speicher.fortschritt()
  const datum = tagesdatum(new Date())
  const { held, schalter } = tageswahl(tagSeed(datum))
  const d = HELDEN[held]
  const gespielt = tagGespielt(f, datum)
  const e = menueschirm(
    app,
    MODUS.tag,
    el(
      'p',
      { klasse: 'mitte', attr: { 'data-tag': datum } },
      gespielt ? TAG.gezaehlt(f.tage[datum] ?? 0) : TAG.vom(datumstext(datum)),
    ),
    hundetafel(held, d, null),
    el('h2', '', TAG.regel),
    el(
      'div',
      'liste',
      ...schalter.map((id) =>
        el(
          'div',
          { klasse: 'zeile', attr: { 'data-regel': id } },
          el('span', '', SCHALTER[id]?.name ?? id, el('small', '', ...textzeile(schaltertext(id)))),
        ),
      ),
    ),
    el('p', 'leise', TAG.text),
    el('p', 'leise', TAG.offen),
    ...(d ? ausruestung(app, d) : []),
  )
  e.append(
    el(
      'footer',
      'fuss',
      knopf(
        el('span', '', `${gespielt ? TAG.ueben : TAG.los} `, el('small', '', WAHL.stufe(TAG_STUFE))),
        () => app.starteTag(datum),
        { klasse: 'knopf haupt' },
      ),
    ),
  )
  return { ort: 'titel', dunkel: 'stark', musik: 'menue', e }
}
