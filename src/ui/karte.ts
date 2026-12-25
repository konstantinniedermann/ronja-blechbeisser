// Karten in zwei Grössen: klein für Hand und Listen, gross zum Lesen. Masse kommen aus der Breite `--kb` (karte.css).
import { karte as karteDef } from '../daten/index.ts'
import type { Kartenart, KarteDef, Lauf, Seltenheit, Textzeile } from '../sim/typen.ts'
import { bild, kartenbild, symbol } from './bild.ts'
import { el, type Kind } from './dom.ts'
import { inhalt, type Kurzzahl } from './inhalt.ts'
import { KARTE } from './texte.ts'

export interface Kartenwahl {
  /** Eine Karte aus dem Lauf oder nur id und Ausbau (Lohn, Stand, Sammlung) */
  karte: { id: string; plus: boolean; nr?: number }
  /** Mit laufendem Kampf stehen die fertig gerechneten Zahlen da. */
  lauf?: Lauf | null
  /** Nummer der Maschine, auf die gerechnet wird */
  ziel?: number | null
  /** Kosten jetzt (kostenVon), sonst die aufgedruckten; null: unspielbar */
  kosten?: number | null
}

const ARTSYMBOL: Record<Kurzzahl['art'], string> = {
  schaden: 'art_angriff',
  schutz: 'schutz',
  ziehen: 'nachziehen',
  puste: 'puste',
  heilen: 'kraft',
  schwung: 'schwung',
  zustand: '',
}

/** Zahl; weicht sie vom Grundwert ab, mit Farbe und Pfeil. `weniger` ist besser bei Kosten. */
export function zahl(wert: number, basis: number, weniger = false): HTMLElement {
  const mehr = wert > basis
  const klasse = wert === basis ? 'zahl' : `zahl ${mehr !== weniger ? 'besser' : 'schlechter'}`
  return el('span', klasse, wert)
}

/** Eine Textzeile. Mit `beiBegriff` sind Fachwörter Knöpfe, sonst nur unterstrichen. */
export function textzeile(zeile: Textzeile, beiBegriff?: (id: string, wort: HTMLElement) => void): Kind[] {
  return zeile.map((t) => {
    if (t.art === 'text') return t.text
    if (t.art === 'zahl') return zahl(t.wert, t.basis)
    if (!beiBegriff) return el('span', 'begriff', t.text)
    const wort = el('button', { klasse: 'begriff', attr: { type: 'button' } }, t.text)
    wort.addEventListener('click', (e) => {
      e.stopPropagation()
      beiBegriff(t.id, wort)
    })
    return wort
  })
}
export const alsText = (z: Textzeile): string =>
  z.map((t) => (t.art === 'zahl' ? String(t.wert) : t.text)).join('')

const def = (k: Kartenwahl['karte']): KarteDef => karteDef(k.id, k.plus)
const kartentext = ({ karte, lauf, ziel }: Kartenwahl) =>
  inhalt().kartentext(def(karte), karte.plus, lauf ?? null, ziel ?? null)

export const kartenname = (k: Kartenwahl['karte']) => def(k).name + (k.plus ? '+' : '')

/** Alles in einem Satz für Vorlesehilfen */
export function kartensatz(o: Kartenwahl): string {
  const d = def(o.karte)
  const kosten = o.kosten === undefined ? d.kosten : o.kosten
  return [
    kartenname(o.karte),
    `${KARTE.art[d.art]}, ${kosten === null ? KARTE.unspielbar : KARTE.kosten(kosten)}`,
    ...kartentext(o).map(alsText),
  ]
    .map((s) => s.replace(/\.$/, ''))
    .join('. ')
}

const klassen = (d: KarteDef, plus: boolean, groesse: string) =>
  `karte ${groesse} art-${d.art}${plus ? ' ausgebaut' : ''}`

function kostenmarke(d: KarteDef, jetzt: number | null | undefined): HTMLElement | null {
  const kosten = jetzt === undefined ? d.kosten : jetzt
  if (kosten === null) return null
  return el('span', 'karte-kosten', zahl(kosten, d.kosten ?? kosten, true))
}

function malerei(d: KarteDef): HTMLElement {
  return el(
    'span',
    'karte-bild',
    bild(kartenbild(d), 'karte-hund'),
    d.bild.symbol ? symbol(d.bild.symbol, 'karte-symbol') : null,
  )
}

function namensschild(d: KarteDef, plus: boolean): HTMLElement {
  const laengstes = Math.max(...d.name.split(/[ -]/).map((w) => w.length))
  const klasse = laengstes > 12 ? 'karte-name eng' : 'karte-name'
  return el('span', klasse, el('span', {}, d.name, plus ? el('b', 'karte-plus', '+') : null))
}

const zeichen = (art: Kartenart) => symbol(`art_${art}`, 'karte-art')
const seltenheit = (s: Seltenheit) => (s === 'start' ? null : symbol(`selten_${s}`, 'karte-selten'))

function hauptzahl(k: Kurzzahl): HTMLElement {
  const name = k.art === 'zustand' ? `zustand_${k.z ?? ''}` : ARTSYMBOL[k.art]
  return el(
    'span',
    'karte-haupt',
    symbol(name),
    k.mal > 1 && !k.je ? `${k.mal}×` : null,
    zahl(k.wert, k.basis),
    k.je ? el('small', {}, KARTE.je) : null,
  )
}

/**
 * Handkarte und Listenkarte: Kosten, Bild, Name, Hauptzahl. Mit `tipp` ein Knopf, sonst ein `div`. Ist sie gerade nicht
 * bezahlbar, setzt der Aufrufer die Klasse `gesperrt`.
 */
export function kleineKarte(o: Kartenwahl & { tipp?: (e: MouseEvent) => void }): HTMLElement {
  const d = def(o.karte)
  const kurz = inhalt().kurzzahl(d, o.karte.plus, o.lauf ?? null, o.ziel ?? null)
  const angaben = {
    klasse: klassen(d, o.karte.plus, 'klein'),
    sagt: kartensatz(o),
    attr: { 'data-karte': d.id, 'data-nr': o.karte.nr },
  }
  const teile = [
    el('span', 'karte-flaeche', malerei(d), namensschild(d, o.karte.plus)),
    kostenmarke(d, o.kosten),
    kurz ? hauptzahl(kurz) : null,
    el('span', 'karte-zeichen', zeichen(d.art), seltenheit(d.selten)),
  ]
  if (!o.tipp) return el('div', { ...angaben, attr: { ...angaben.attr, role: 'img' } }, ...teile)
  return el('button', { ...angaben, attr: { ...angaben.attr, type: 'button' }, tipp: o.tipp }, ...teile)
}

/**
 * Lesekarte mit ganzem Text. Fachwörter sind antippbar, die Erklärung erscheint auf der Karte über dem Bild und
 * verschwindet beim nächsten Tipp darauf.
 */
export function grosseKarte(o: Kartenwahl): HTMLElement {
  const d = def(o.karte)
  const { plus } = o.karte
  const erklaerung = el('button', {
    klasse: 'karte-erklaerung',
    attr: { type: 'button', hidden: true, 'aria-live': 'polite' },
  })
  erklaerung.addEventListener('click', (e) => {
    e.stopPropagation()
    erklaerung.hidden = true
  })
  const erklaere = (id: string) => {
    const b = inhalt().begriff(id)
    erklaerung.replaceChildren(el('strong', {}, b.name), ' ', b.text)
    erklaerung.hidden = false
  }
  const selten = d.selten === 'start' ? '' : `, ${KARTE.selten[d.selten]}`
  return el(
    'article',
    {
      klasse: klassen(d, plus, 'gross'),
      sagt: kartenname(o.karte),
      attr: { 'data-karte': d.id, 'data-nr': o.karte.nr },
    },
    el(
      'div',
      'karte-flaeche',
      el('div', 'karte-kopf', namensschild(d, plus)),
      malerei(d),
      el('div', 'karte-leiste', zeichen(d.art), KARTE.art[d.art] + selten, seltenheit(d.selten)),
      el('div', 'karte-text auf-papier', ...kartentext(o).map((z) => el('p', {}, ...textzeile(z, erklaere)))),
      erklaerung,
    ),
    kostenmarke(d, o.kosten),
  )
}
