// Zufall im Zustand: je Zweck ein eigener Strom, damit etwa ein zusätzlicher Wurf im Kampf keinen Lohn verändert.
// Der Stand eines Stroms ist eine 32-Bit-Zahl. Gerechnet wird mit ganzen Zahlen, das ist in jedem Browser gleich.
import type { Lauf } from './typen.ts'

export type Strom = keyof Lauf['zufall']
/** Alles, was die Ströme trägt, in der Regel der Lauf */
export type MitZufall = Pick<Lauf, 'zufall'>

/** Verteilt die Bits gleichmässig (Konstanten von splitmix32). */
function ruehre(x: number): number {
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
  return (x ^ (x >>> 15)) >>> 0
}

/** Hash eines Texts (FNV-1a über beide Bytes je Zeichen) */
function hash(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    h = Math.imul(h ^ (c & 0xff), 0x01000193)
    h = Math.imul(h ^ (c >>> 8), 0x01000193)
  }
  return ruehre(h)
}

/** Anfang aller Ströme. Seeds werden abgetippt: Gross und Klein sowie Leerzeichen am Rand zählen nicht. */
export function stroeme(seed: string): Record<Strom, number> {
  const s = seed.trim().toUpperCase()
  return {
    weg: hash(`weg:${s}`),
    kampf: hash(`kampf:${s}`),
    lohn: hash(`lohn:${s}`),
    orte: hash(`orte:${s}`),
  }
}

/** Schaltet den Strom weiter. Zahl in [0, 1) */
export function wuerfel(l: MitZufall, strom: Strom): number {
  const stand = (l.zufall[strom] + 0x9e3779b9) >>> 0
  l.zufall[strom] = stand
  return ruehre(stand) / 0x100000000
}

/** Ganze Zahl von `von` bis und mit `bis` */
export function ganz(l: MitZufall, strom: Strom, von: number, bis: number): number {
  return von + Math.floor(wuerfel(l, strom) * (bis - von + 1))
}

export function waehleAus<T>(l: MitZufall, strom: Strom, liste: readonly T[]): T {
  if (liste.length === 0) throw new Error('waehleAus: leere Liste')
  return liste[ganz(l, strom, 0, liste.length - 1)] as T
}

/** Ein Eintrag, je Gewicht so wahrscheinlich. Einträge mit Gewicht 0 kommen nie. */
export function gewichtet<T extends { gewicht: number }>(
  l: MitZufall,
  strom: Strom,
  eintraege: readonly T[],
): T {
  const moeglich = eintraege.filter((e) => e.gewicht > 0)
  const letzter = moeglich.at(-1)
  if (!letzter) throw new Error('gewichtet: Liste ohne Gewicht')
  let rest = wuerfel(l, strom) * moeglich.reduce((summe, e) => summe + e.gewicht, 0)
  for (const e of moeglich) {
    rest -= e.gewicht
    if (rest < 0) return e
  }
  return letzter
}

/** Neue, gemischte Liste. Die übergebene bleibt, wie sie ist. */
export function mische<T>(l: MitZufall, strom: Strom, liste: readonly T[]): T[] {
  const neu = [...liste]
  for (let i = neu.length - 1; i > 0; i--) {
    const j = ganz(l, strom, 0, i)
    ;[neu[i], neu[j]] = [neu[j] as T, neu[i] as T]
  }
  return neu
}

/** Ohne Vokale, damit keine Wörter entstehen, und ohne 0, 1, 2, 5, 8, B, G, L, S, V, Z, weil man sie verwechselt */
const ZEICHEN = 'CDFHJKMNPQRTWXY34679'
const LAENGE = 7

/** Kurzer Seed zum Weitersagen. `zufallszahl` in [0, 1) kommt von aussen, etwa aus `Math.random()`. */
export function neuerSeed(zufallszahl: number): string {
  if (!(zufallszahl >= 0 && zufallszahl < 1)) throw new RangeError('neuerSeed: Zahl in [0, 1) erwartet')
  let rest = Math.floor(zufallszahl * ZEICHEN.length ** LAENGE)
  let seed = ''
  for (let i = 0; i < LAENGE; i++) {
    seed = ZEICHEN.charAt(rest % ZEICHEN.length) + seed
    rest = Math.floor(rest / ZEICHEN.length)
  }
  return seed
}
