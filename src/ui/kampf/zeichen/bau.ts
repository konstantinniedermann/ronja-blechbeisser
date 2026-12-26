// Das eigene Zeichen eines Hundes: Leiste unter seinem Kraftbalken, Schild rechts neben ihm, Einträge in seinem Fenster.
// Alles davon ist freiwillig. Texte stehen in texte.ts unter ZEICHEN, je Hund ein Block; Aussehen in <hund>.css.
import { MASCHINEN } from '../../../daten/index.ts'
import type { Gegner, KarteDef, Lauf, Textzeile } from '../../../sim/typen.ts'
import { bild, kartenbild, symbol } from '../../bild.ts'
import { el, schreibe, type Kind } from '../../dom.ts'
import { textzeile } from '../../karte.ts'
import { MASCHINENPLAETZE } from '../../texte.ts'
import './bau.css'

/** Werte des Hundes, die beim Vorführen mitlaufen */
export interface Laufend {
  schutz: number
  schwung: number
}
export interface Zeichen {
  /** 13 Pixel hoch, zwischen Kraftbalken und Zuständen */
  leiste?: HTMLElement
  /** Steht rechts neben dem Hund in einem Knopf von mindestens 44 Pixeln, der das Fenster des Hundes öffnet */
  schild?: HTMLElement
  /** Der neue Zustand. Kommt sofort nach jedem Befehl, die Vorführung läuft dann noch. Gibt den Vorlesetext zurück. */
  zeichne?(l: Lauf): string
  /** Kommt auch mitten in der Vorführung. */
  laufend?(werte: Laufend): void
  /** Einträge zuoberst im Fenster des Hundes */
  fenster(l: Lauf): Kind[]
  /** Jede Maschine zeigt ihr Thermometer, auch ohne Frost. */
  thermometer?: boolean
  /** Dieser Zustand steht bei den Maschinen zuvorderst und fällt nie unter «+N». */
  vorn?: string
}
export type Zeichenbau = () => Zeichen

/** Name für die Einträge im Fenster. Stehen mehrere gleichnamige da, gehört ihr Platz dazu: «Toaster links». */
export function maschinenname(l: Lauf, g: Gegner): string {
  const nameVon = ({ id }: Gegner) => MASCHINEN[id]?.name ?? id
  const name = nameVon(g)
  const gleiche = (l.kampf?.gegner ?? []).filter((a) => a.kraft > 0 && nameVon(a) === name)
  const platz = MASCHINENPLAETZE[gleiche.length]?.[gleiche.findIndex((a) => a.nr === g.nr)]
  return platz ? `${name} ${platz}` : name
}

/** Eintrag im Fenster: Bild, Titel, Zeilen */
export const eintrag = (vorn: Node, titel: string, ...zeilen: (Textzeile | string)[]): HTMLElement =>
  el(
    'div',
    'eintrag',
    vorn,
    el(
      'div',
      {},
      el('strong', {}, titel),
      ...zeilen.map((z) => el('p', {}, ...(typeof z === 'string' ? [z] : textzeile(z)))),
    ),
  )

/** Kartenbild ohne Rahmen und Schrift */
export const bildchen = (d: KarteDef): HTMLElement =>
  el(
    'span',
    `bildchen art-${d.art}`,
    bild(kartenbild(d)),
    d.bild.symbol ? symbol(d.bild.symbol, 'bildchen-symbol') : null,
  )

/** Symbol mit Zahl. Bei 0 ist es blass. */
export function zahlschild(name: string) {
  const zahl = el('b', '')
  const e = el('span', 'zahlschild', symbol(name), zahl)
  return {
    e,
    setze(n: number) {
      schreibe(zahl, n)
      e.classList.toggle('leer', n === 0)
    },
  }
}

/** So viele Dinge zeigt eine Reihe, den Rest zählt «+2». */
const HOECHSTENS = 6
/** Reihe kleiner Dinge, je drei nebeneinander. Leer ist sie nicht zu sehen. */
export function dingreihe() {
  const e = el('span', 'dingreihe')
  return {
    e,
    setze(dinge: HTMLElement[]) {
      const rest = dinge.length - HOECHSTENS
      e.replaceChildren(
        ...dinge.slice(0, HOECHSTENS),
        ...(rest > 0 ? [el('b', 'dingreihe-mehr', `+${rest}`)] : []),
      )
    },
  }
}
