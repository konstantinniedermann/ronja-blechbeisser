// Ivy: Frost schwächt, an der Schwelle friert die Maschine ein. Die Schwächung selbst steht als Regel am Zustand.
import { type Lage, lebende, melde } from './lage.ts'
import {
  hatZustand,
  mindestensSchwelle,
  regel,
  SCHWELLE_ANFANG,
  SCHWELLE_SCHRITT,
  schwelleVon,
} from './rechnen.ts'
import { reiheEin } from './schritte.ts'
import { setzeZustand } from './treffer.ts'
import type { Gegner } from './typen.ts'

/** Nach neuem Frost oder einer tieferen Schwelle. Eingefrorene sammeln nur weiter. */
export function pruefeFrost(x: Lage, g: Gegner): void {
  const frost = g.zustaende.frost ?? 0
  if (x.ende || g.kraft <= 0 || hatZustand(g, 'eingefroren') || frost < schwelleVon(x.l, g)) return
  setzeZustand(x, g, 'frost', Math.min(frost, regel(x.l, 'frostRest')))
  setzeZustand(x, g, 'eingefroren', 1)
  melde(x, { art: 'eingefroren', nr: g.nr })
  setzeSchwelle(x, g, SCHWELLE_SCHRITT)
  reiheEin(x, { art: 'haken', wann: 'eingefroren' }, g.nr)
}

function setzeSchwelle(x: Lage, g: Gegner, n: number): void {
  g.schwelle = mindestensSchwelle((g.schwelle ?? SCHWELLE_ANFANG) + n)
  melde(x, { art: 'schwelle', nr: g.nr, jetzt: schwelleVon(x.l, g) })
}

export function verschiebeSchwelle(x: Lage, g: Gegner, n: number): void {
  setzeSchwelle(x, g, n)
  if (n < 0) pruefeFrost(x, g)
}

/** Eine Regel hat alle Schwellen gesenkt. */
export function pruefeAlleSchwellen(x: Lage): void {
  for (const g of lebende(x.k)) pruefeFrost(x, g)
}

/** Statt der angezeigten Handlung */
export function taueAuf(x: Lage, g: Gegner): void {
  setzeZustand(x, g, 'eingefroren', 0)
  melde(x, { art: 'aufgetaut', nr: g.nr })
}
