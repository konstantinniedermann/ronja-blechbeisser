// Hera: Bälle liegen beim Ziel, bis sie jemand zurückholt.
import { karte as karteDef } from '../daten/index.ts'
import { gueltigesZiel, type Lage, melde } from './lage.ts'
import { auftrag, reiheEin } from './schritte.ts'
import { wirfAb } from './stapel.ts'
import type { Karte } from './typen.ts'
import { fuehre } from './wirkung.ts'

/** Die Karte hat ihren Stapel schon verlassen. */
export function legeBall(x: Lage, c: Karte, ziel: number | null): void {
  const wo = gueltigesZiel(x.k, ziel)
  // Ohne Ziel gibt es nur in Vorschauen.
  if (wo === null) return wirfAb(x, c)
  ;(x.k.baelle ??= []).push({ karte: c, ziel: wo })
  melde(x, { art: 'ballLiegt', karte: { ...c }, ziel: wo })
}

/** Gilt für die Bälle, die jetzt liegen, der älteste zuerst. */
export function hole(x: Lage, anzahl: number, bleiben: boolean): void {
  for (const { karte } of (x.k.baelle ?? []).slice(0, Math.max(0, anzahl)))
    reiheEin(x, { art: 'ball', nr: karte.nr, bleibt: bleiben })
}

export function holeBall(x: Lage, nr: number, bleibt: boolean): void {
  const alle = x.k.baelle ?? []
  const ball = alle.find((b) => b.karte.nr === nr)
  if (!ball) return
  const { karte, ziel } = ball
  if (!bleibt) x.k.baelle = alle.filter((b) => b !== ball)
  melde(x, { art: 'ballZurueck', nr, ziel, bleibt })
  // Ein Angriff, aber keine gespielte Karte
  const tu = karteDef(karte.id, karte.plus).rueckweg ?? []
  fuehre(x, auftrag(tu, { plus: karte.plus, ziel, karte: true, rueckweg: true }))
  reiheEin(x, { art: 'haken', wann: 'rueckweg' }, ziel)
  if (!bleibt) reiheEin(x, { art: 'aufDieHand', karte })
}
