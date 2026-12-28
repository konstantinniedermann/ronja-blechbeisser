// Was während eines Befehls gilt, aber nicht in den gespeicherten Zustand gehört.
import type { Ereignis, Gegner, Kampf, Lauf } from './typen.ts'

export interface Lage {
  l: Lauf
  k: Kampf
  /** null: niemand schaut zu (Bots, Vorschau) */
  e: Ereignis[] | null
  /** Gesetzt, sobald der Kampf entschieden ist. Danach wirkt nichts mehr. */
  ende: 'sieg' | 'niederlage' | null
  /** Zufällige Ziele zählen nicht mit, Sieg und Niederlage bleiben ohne Folgen */
  vorschau: boolean
  /** Zwischen «Zug beenden» und dem nächsten eigenen Zug: Eine Wahl wird ausgelost statt gefragt. */
  automatisch: boolean
  gegnerzug: boolean
  /** Vorausrechnung des Gegnerzugs (kampf.ts, absichten): sammelt die Treffer jeder Maschine. Der Held schläft
   * dabei nicht ein, damit auch Maschinen weiter rechts ihre Zahl bekommen. Gezogen, gemischt und gewürfelt wird nie:
   * Die Anzeige hängt nur an dem, was man sieht. */
  voraus: Map<number, { zug: string; treffer: number[]; faellt?: true }> | null
  /** Ausgelöste Haken in diesem Befehl und wie tief sie gerade verschachtelt sind */
  haken: number
  tiefe: number
}

export function neueLage(l: Lauf, e: Ereignis[] | null): Lage {
  if (!l.kampf) throw new Error('Kein Kampf im Gang')
  return {
    l,
    k: l.kampf,
    e,
    ende: null,
    vorschau: false,
    automatisch: false,
    gegnerzug: false,
    voraus: null,
    haken: 0,
    tiefe: 0,
  }
}

export function melde(x: Lage, ereignis: Ereignis): void {
  if (x.e) x.e.push(ereignis)
}

/** Gefallene Maschinen bleiben mit Kraft 0 in der Liste, bis eine gerufene ihren Platz braucht. */
export const lebende = (k: Kampf): Gegner[] => k.gegner.filter((g) => g.kraft > 0)

export function lebender(k: Kampf, nr: number | null | undefined): Gegner | null {
  for (const g of k.gegner) if (g.nr === nr && g.kraft > 0) return g
  return null
}

/** Fällt ein Ziel aus, geht alles, was noch dorthin gehört, an die erste stehende Maschine von links. */
export function gueltigesZiel(k: Kampf, nr: number | null): number | null {
  if (nr === null) return null
  return (lebender(k, nr) ?? lebende(k)[0])?.nr ?? null
}
export function lenkeUm(k: Kampf, von: number): void {
  const neu = gueltigesZiel(k, von)
  if (neu === null) return
  for (const w of [...(k.baelle ?? []), ...(k.echos ?? [])]) if (w.ziel === von) w.ziel = neu
}
