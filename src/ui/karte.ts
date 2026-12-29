// Karten in zwei Grössen: klein für Hand und Listen, gross zum Lesen. Masse kommen aus der Breite `--kb` (karte.css).
import { karte as karteDef } from '../daten/index.ts'
import {
  alsText,
  begriff,
  kartentext,
  type Kartenlage,
  type Wirkung,
  wirkungen,
} from '../daten/kartentext.ts'
import type { Kartenart, KarteDef, Lauf, Textzeile } from '../sim/typen.ts'
import { bild, kartenbild, symbol } from './bild.ts'
import { el, type Kind } from './dom.ts'
import { begriffssymbol, randzeichen, wirkungssymbol } from './kartenzeichen.ts'
import { KARTE, TRENNUNG } from './texte.ts'

export interface Kartenwahl {
  /** Eine Karte aus dem Lauf oder nur id und Ausbau (Lohn, Stand, Sammlung) */
  karte: { id: string; plus: boolean; nr?: number; fund?: boolean }
  /** Mit laufendem Kampf stehen die fertig gerechneten Zahlen da. */
  lauf?: Lauf | null
  /** Nummer der Maschine, auf die gerechnet wird */
  ziel?: number | null
  /** Kosten jetzt (kostenVon), sonst die aufgedruckten; null: unspielbar */
  kosten?: number | null
}

/** Zahl; weicht sie vom Grundwert ab, mit Farbe und Pfeil. `weniger` ist besser bei Kosten. */
export function zahl(wert: number, basis: number, weniger = false): HTMLElement {
  const mehr = wert > basis
  const klasse = wert === basis ? 'zahl' : `zahl ${mehr !== weniger ? 'besser' : 'schlechter'}`
  return el('span', klasse, wert)
}

/** Das Symbol vor einem Fachwort, im Text wie in seiner Erklärung */
export const begriffsbild = (id: string): HTMLElement | null => {
  const name = begriffssymbol(id)
  return name ? symbol(name, 'begriff-symbol') : null
}

/** Eine Textzeile. Mit `beiBegriff` sind Fachwörter Knöpfe mit ihrem Symbol, sonst nur unterstrichen. */
export function textzeile(zeile: Textzeile, beiBegriff?: (id: string, wort: HTMLElement) => void): Kind[] {
  // Ein Doppelpunkt oder Punkt gehört zum Fachwort davor und darf nicht allein in die nächste Zeile rutschen.
  const zeichenNach = (i: number) => {
    const t = zeile[i]
    return t?.art === 'text' ? (/^[.,:;!?»)]+/.exec(t.text)?.[0] ?? '') : ''
  }
  const mitZeichen = (wort: HTMLElement, i: number) => {
    const danach = zeichenNach(i + 1)
    return danach ? el('span', 'beisammen', wort, danach) : wort
  }
  return zeile.map((t, i) => {
    // Die Zahl gehört zum Fachwort dahinter: «3 Schwung» bricht nicht um.
    if (t.art === 'text' && t.text === ' ' && zeile[i - 1]?.art === 'zahl') return '\u00a0'
    if (t.art === 'text')
      return zeile[i - 1]?.art === 'begriff' ? t.text.slice(zeichenNach(i).length) : t.text
    if (t.art === 'zahl') return zahl(t.wert, t.basis)
    if (!beiBegriff) return mitZeichen(el('span', 'begriff', t.text), i)
    const wort = el('button', { klasse: 'begriff', attr: { type: 'button' } }, begriffsbild(t.id), t.text)
    wort.addEventListener('click', (e) => {
      e.stopPropagation()
      beiBegriff(t.id, wort)
    })
    return mitZeichen(wort, i)
  })
}

const def = (k: Kartenwahl['karte']): KarteDef => karteDef(k.id, k.plus)
/** Fundstücke sind stärker, und eine Handkarte zählt sich selbst nicht mit. */
const lage = ({ karte, lauf }: Kartenwahl): Kartenlage => ({
  fund: karte.fund === true,
  hand: karte.nr !== undefined && lauf?.kampf?.hand.some((c) => c.nr === karte.nr) === true,
})
const zeilen = (o: Kartenwahl) =>
  kartentext(def(o.karte), o.karte.plus, o.lauf ?? null, o.ziel ?? null, lage(o))

export const kartenname = (k: Kartenwahl['karte']) => def(k).name + (k.plus ? '+' : '')

/** Alles in einem Satz für Vorlesehilfen */
export function kartensatz(o: Kartenwahl): string {
  const d = def(o.karte)
  const kosten = o.kosten === undefined ? d.kosten : o.kosten
  return [
    kartenname(o.karte),
    `${KARTE.art[d.art]}, ${kosten === null ? KARTE.unspielbar : KARTE.kosten(kosten)}`,
    ...zeilen(o).map(alsText),
  ]
    .map((s) => s.replace(/\.$/, ''))
    .join('. ')
}

/** Art und Seltenheit bestimmen Grundfarbe und Rahmen (karte.css). */
export const kartenklassen = (d: KarteDef, k: Kartenwahl['karte'], groesse: 'klein' | 'gross') =>
  `karte ${groesse} art-${d.art} selten-${d.selten}${k.plus ? ' ausgebaut' : ''}${k.fund ? ' fund' : ''}`

function kostenmarke(d: KarteDef, jetzt: number | null | undefined): HTMLElement | null {
  const kosten = jetzt === undefined ? d.kosten : jetzt
  if (kosten === null) return null
  return el('span', 'karte-kosten', zahl(kosten, d.kosten ?? kosten, true))
}

/** Der Hund. Nur bei Schrott und Flüchen kommt ein Ding dazu, dort ist es die Hauptsache. */
function malerei(d: KarteDef): HTMLElement {
  return el(
    'span',
    'karte-bild',
    bild(kartenbild(d), 'karte-hund'),
    d.bild.symbol && (d.art === 'schrott' || d.art === 'fluch')
      ? symbol(d.bild.symbol, 'karte-symbol')
      : null,
  )
}

function namensschild(d: KarteDef, plus: boolean): HTMLElement {
  const worte = d.name.split(' ')
  const klasse = Math.max(...worte.map((w) => w.length)) > 11 ? 'karte-name eng' : 'karte-name'
  const stuecke = worte.map((w) => {
    let ab = 0
    return (TRENNUNG[w.toLowerCase()] ?? w).split('|').map((t) => w.slice(ab, (ab += t.length)))
  })
  const dreiteilig = stuecke.some((teile) => teile.length > 2) ? ' dreiteilig' : ''
  // Daraus rechnet der Fächer die Schriftgrösse (kampf.css): Zeichen im längsten untrennbaren Stück samt Trennstrich.
  // Das fette Plus hinter dem letzten Wort ist so breit wie zwei Zeichen …
  const zeichen = Math.max(
    ...stuecke.flatMap((teile, w) =>
      teile.map((t, i) => t.length + (i < teile.length - 1 ? 1 : plus && w === stuecke.length - 1 ? 2 : 0)),
    ),
  )
  // … und in der längeren von zwei Zeilen, wenn der Name möglichst gleichmässig bricht. Mehr Platz hat das Schild nicht.
  const glieder = stuecke.flatMap((teile, i) =>
    teile.map((t, j) => ({
      t,
      danach: j < teile.length - 1 ? '-' : i < stuecke.length - 1 ? ' ' : plus ? '+' : '',
    })),
  )
  const laenge = (teil: typeof glieder) =>
    teil
      .map((g) => g.t + g.danach)
      .join('')
      .replace(/-(?=.)/g, '')
      .trim()
      .replace('+', '++').length
  const zweizeilig = Math.min(
    laenge(glieder),
    ...glieder.map((_, i) => Math.max(laenge(glieder.slice(0, i)), laenge(glieder.slice(i)))).slice(1),
  )
  const text = stuecke.map((s) => s.join('\u00ad')).join(' ')
  return el(
    'span',
    {
      klasse: klasse + dreiteilig,
      stil: { '--zeichen': String(zeichen), '--zweizeilig': String(Math.max(zeichen, zweizeilig)) },
    },
    el('span', {}, text, plus ? el('b', 'karte-plus', '+') : null),
  )
}

const zeichen = (art: Kartenart) => symbol(`art_${art}`, 'karte-art')

/** Grünes Schild mit «+». Gezeichnet in karte.css; der Name daneben sagt es der Vorlesehilfe. */
const ausbauschild = (plus: boolean) =>
  plus ? el('span', { klasse: 'karte-schild', attr: { 'aria-hidden': 'true' } }) : null

function wirkungsmarke(w: Wirkung, haupt: boolean): HTMLElement {
  const { zahl: n } = w
  const vor = w.art === 'selbstschaden' ? '−' : w.art === 'heilen' ? '+' : null
  return el(
    'span',
    `karte-wirkung${haupt ? ' karte-haupt' : ''}${w.bedingt ? ' bedingt' : ''}`,
    symbol(wirkungssymbol(w)),
    n && n.mal > 1 && !n.je ? `${n.mal}×` : null,
    n ? vor : null,
    n ? zahl(n.wert, n.basis) : null,
    w.dazu ? '+' : null,
    n?.je ? el('small', {}, KARTE.je) : null,
    w.alle ? el('small', {}, KARTE.alle) : null,
  )
}
/** Untereinander die Wirkungen, die wichtigste zuoberst, dann die Eigenheit, um die es sonst noch geht */
function wirkungsreihe(d: KarteDef, plus: boolean, alle: Wirkung[]): HTMLElement | null {
  const { wirkungen: kann, eigenheiten } = randzeichen(d, plus, alle)
  if (kann.length + eigenheiten.length === 0) return null
  return el(
    'span',
    'karte-wirkungen',
    ...kann.map((w, i) => wirkungsmarke(w, i === 0)),
    ...eigenheiten.map((name) => el('span', 'karte-wirkung eigenheit', symbol(name))),
  )
}

/**
 * Handkarte und Listenkarte: Kosten, Bild, Name, Wirkungen. Mit `tipp` ein Knopf, sonst ein `div`. Ist sie gerade nicht
 * bezahlbar, setzt der Aufrufer die Klasse `gesperrt`.
 */
export function kleineKarte(o: Kartenwahl & { tipp?: (e: MouseEvent) => void }): HTMLElement {
  const d = def(o.karte)
  const kann = wirkungen(d, o.karte.plus, o.lauf ?? null, o.ziel ?? null, lage(o))
  const angaben = {
    klasse: kartenklassen(d, o.karte, 'klein'),
    sagt: kartensatz(o),
    attr: { 'data-karte': d.id, 'data-nr': o.karte.nr },
  }
  const teile = [
    el('span', 'karte-flaeche', malerei(d), namensschild(d, o.karte.plus)),
    ausbauschild(o.karte.plus),
    kostenmarke(d, o.kosten),
    wirkungsreihe(d, o.karte.plus, kann),
    el('span', 'karte-zeichen', zeichen(d.art)),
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
    const b = begriff(id, o.lauf)
    erklaerung.replaceChildren(el('strong', {}, begriffsbild(id), b.name), ' ', b.text)
    erklaerung.hidden = false
  }
  return el(
    'article',
    {
      klasse: kartenklassen(d, o.karte, 'gross'),
      // Wie selten sie ist, sieht man sonst nur am Rand.
      sagt: `${kartenname(o.karte)}, ${KARTE.selten[d.selten]}`,
      attr: { 'data-karte': d.id, 'data-nr': o.karte.nr },
    },
    el(
      'div',
      'karte-flaeche',
      el('div', 'karte-kopf', namensschild(d, plus)),
      malerei(d),
      el('div', 'karte-leiste', zeichen(d.art), KARTE.art[d.art]),
      el('div', 'karte-text auf-papier', ...zeilen(o).map((z) => el('p', {}, ...textzeile(z, erklaere)))),
      erklaerung,
    ),
    ausbauschild(plus),
    kostenmarke(d, o.kosten),
  )
}
