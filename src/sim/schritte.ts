// Schritte eines Ablaufs mit mehreren Teilen: Rückwege, Echos, Auftauchen. Jeder ist ein eigener Auftrag. Öffnet einer
// eine Wahl, warten die übrigen in kampf.rest und überstehen so auch Speichern und Laden.
import { holeBall } from './baelle.ts'
import { hall, verbraucheEcho } from './echo.ts'
import { taucheAuf } from './gruben.ts'
import { loeseAus } from './haken.ts'
import type { Lage } from './lage.ts'
import { aufDieHand } from './stapel.ts'
import type { Auftrag, Baustein, Schritt } from './typen.ts'
import { fuehre } from './wirkung.ts'

export const auftrag = (tu: Baustein[], mehr: Partial<Auftrag> = {}): Auftrag => ({
  tu,
  plus: false,
  ziel: null,
  schwung: null,
  stapel: 0,
  ...mehr,
})

/** Sofort, oder nach der offenen Wahl */
export const reiheEin = (x: Lage, schritt: Schritt, ziel: number | null = null): void =>
  fuehre(x, auftrag([], { ziel, schritt }))

export function tuSchritt(x: Lage, s: Schritt, ziel: number | null): void {
  switch (s.art) {
    case 'ball':
      return holeBall(x, s.nr, s.bleibt)
    case 'aufDieHand':
      return aufDieHand(x, s.karte)
    case 'echo':
      return verbraucheEcho(x, s.nr, s.mal)
    case 'hall':
      return hall(x, s.id, s.plus, ziel)
    case 'auftauchen':
      return taucheAuf(x, s.nr, s.selbst)
    case 'haken':
      return loeseAus(x, s.wann, { ziel })
  }
}
