// Zahlen und Wörter für alle erzeugten Texte. Gebaut wird eine Zeichenkette mit Zahlmarken ⟦wert:basis⟧.
//
// Ausserhalb des Kampfs ist `basis` der Wert der nicht ausgebauten Karte, im Kampf der Wert dieser Karte ohne Biss,
// Flink, Matt und so weiter. Weicht `wert` ab, gehört die Zahl hervorgehoben.
import {
  mitFaktor,
  schadenGerechnet,
  schutzGerechnet,
  verstaerkt,
  zahlWert,
  type Zahlumfeld,
} from '../../sim/rechnen.ts'
import type { Auftrag, Gegner, Lauf, Zahl } from '../../sim/typen.ts'

export interface Wert {
  wert: number
  basis: number
}
export const marke = ({ wert, basis }: Wert) => `⟦${wert}:${basis}⟧`
export const fest = (n: number): Wert => ({ wert: n, basis: n })
export const mehrzahl = (n: number, eins: string, viele: string) => (n === 1 ? eins : viele)
export const zahlwort = (w: Wert, eins: string, viele = eins) =>
  `${marke(w)} ${mehrzahl(w.wert, eins, viele)}`
export const karten = (w: Wert) => zahlwort(w, 'Karte', 'Karten')
/** Nur wo die Mehrzahl anders lautet als die Einzahl */
const VIELE: Record<string, string> = {
  schraube: 'Schrauben',
  oelfleck: 'Ölflecke',
  drohne: 'Drohnen',
  waschmaschine: 'Waschmaschinen',
  mikrowelle: 'Mikrowellen',
}
/** «1 Drohne», «2 Schrauben» */
export const stueck = (w: Wert, { id, name }: { id: string; name: string }) =>
  zahlwort(w, name, VIELE[id] ?? name)
export const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** «a, b und c» */
export const reihe = (teile: string[]): string =>
  teile.length < 2 ? (teile[0] ?? '') : `${teile.slice(0, -1).join(', ')} und ${teile.at(-1) ?? ''}`

// ---------- Umfeld ----------
export interface Umfeld extends Pick<Auftrag, 'faktor' | 'echo' | 'rueckweg'> {
  /** Nur gesetzt, wenn ein Kampf läuft */
  l: Lauf | null
  plus: boolean
  ziel?: Gegner | undefined
  /** Höhe des Zustands, zu dem der Haken gehört */
  stapel: Wert
  /** Nur Karten zählen Biss, Flink und so weiter */
  karte: boolean
  /** Wucht und was die Zähler sonst noch brauchen */
  kampf?: Zahlumfeld
  /** Im Haken «getroffen»: `eins` ist, wer zuschlägt. */
  angreifer?: boolean
}
export const OHNE: Umfeld = { l: null, plus: false, stapel: fest(1), karte: false }

/** Der Text kennt die Höhe des Zustands aus `u.stapel`, nicht aus dem Kampf. */
const malHoehe = (u: Umfeld, z: Zahl, w: Wert): Wert =>
  z.jeStapel ? { wert: w.wert * u.stapel.wert, basis: w.basis * u.stapel.basis } : w

/** Eine Zahl ohne Zustände; `je` nur bei Stapeln und im Kampf */
export function zahl(u: Umfeld, { jeStapel, ...z }: Zahl): Wert {
  if (jeStapel) return malHoehe(u, { ...z, jeStapel }, zahl(u, z))
  if (z.je === 'stapel') {
    const mal = z.mal ?? 1
    return { wert: z.n + mal * u.stapel.wert, basis: z.n + mal * u.stapel.basis }
  }
  if (u.l) return fest(zahlWert(u.l, z, u.plus, u.kampf))
  return { wert: zahlWert(null, z, u.plus), basis: zahlWert(null, z, false) }
}
/** Was je Einheit des Zählers dazukommt: die 2 in «2 Schaden je Schwung» */
export function jeEinheit(u: Umfeld, z: Zahl): Wert {
  const basis = z.mal ?? 1
  const wert = basis + (u.plus ? (z.malPlus ?? 0) : 0)
  return malHoehe(u, z, u.l ? fest(wert) : { wert, basis })
}
/** Der feste Teil einer Zahl mit Zähler: die 3 in «3 Schaden und dazu dein halber Schutz» */
export function grundzahl(u: Umfeld, z: Zahl): Wert {
  const wert = z.n + (u.plus ? (z.plus ?? 0) : 0)
  return malHoehe(u, z, u.l ? fest(wert) : { wert, basis: z.n })
}
/** Den Zuschlag für den ersten Angriff verbraucht schon der Wurf, der Rückweg bekommt ihn nie. */
export const schadenWert = (u: Umfeld, w: Wert, ersterTreffer: boolean): Wert =>
  u.l && u.karte
    ? {
        wert: schadenGerechnet(
          u.l,
          verstaerkt(u.l, 'schaden', w.wert, u),
          u.ziel,
          ersterTreffer && !u.rueckweg,
        ),
        basis: w.wert,
      }
    : w
export const schutzWert = (u: Umfeld, w: Wert): Wert =>
  u.l && u.karte ? { wert: schutzGerechnet(u.l, verstaerkt(u.l, 'schutz', w.wert, u)), basis: w.wert } : w
/** Fundstück oder Echo ohne weitere Regeln: Kraft und Zustände */
export const faktorWert = (u: Umfeld, w: Wert): Wert => ({
  wert: mitFaktor(w.wert, u.faktor),
  basis: w.basis,
})
