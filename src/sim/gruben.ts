// Tschiggi: Vergrabene Karten tauchen nach zwei Zügen gratis und verstärkt auf oder werden vorher ausgebuddelt.
import { type Lage, melde } from './lage.ts'
import { grabZuege, HAND_HOECHSTENS } from './rechnen.ts'
import { reiheEin } from './schritte.ts'
import { verlaesstHand } from './stapel.ts'
import type { Karte } from './typen.ts'

/** Die Karte hat ihren Stapel schon verlassen. */
export function vergrabe(x: Lage, c: Karte): void {
  verlaesstHand(c)
  const zuege = grabZuege(x.l)
  ;(x.k.gruben ??= []).push({ karte: c, zuege })
  melde(x, { art: 'vergraben', karte: { ...c }, zuege })
}

/** Zu Beginn des eigenen Zugs, nach dem Ziehen */
export function zaehleGrubenHerunter(x: Lage): void {
  for (const g of x.k.gruben ?? []) g.zuege = Math.max(0, g.zuege - 1)
  for (const g of [...(x.k.gruben ?? [])])
    if (g.zuege === 0) reiheEin(x, { art: 'auftauchen', nr: g.karte.nr, selbst: true })
}

/** Gilt für das, was jetzt vergraben ist, das älteste zuerst. */
export function buddleAus(x: Lage, anzahl: number): void {
  for (const g of (x.k.gruben ?? []).slice(0, Math.max(0, anzahl)))
    reiheEin(x, { art: 'auftauchen', nr: g.karte.nr, selbst: false })
}

export function taucheAuf(x: Lage, nr: number, selbst: boolean): void {
  const { k } = x
  const alle = k.gruben ?? []
  const grube = alle.find((g) => g.karte.nr === nr)
  if (!grube) return
  if (k.hand.length >= HAND_HOECHSTENS) {
    if (selbst) grube.zuege = 1
    return melde(x, { art: 'handVoll' })
  }
  k.gruben = alle.filter((g) => g !== grube)
  const c = grube.karte
  c.fund = true
  if (selbst) c.kostenJetzt = 0
  k.hand.push(c)
  melde(x, { art: 'aufgetaucht', karte: { ...c }, selbst })
  reiheEin(x, { art: 'haken', wann: 'aufgetaucht' })
}
