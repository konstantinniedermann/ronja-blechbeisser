// Offene Wahl im Kampf: öffnen und vollziehen.
import { karte as karteDef } from '../daten/index.ts'
import { vergrabe } from './gruben.ts'
import { type Lage, melde } from './lage.ts'
import { HAND_HOECHSTENS } from './rechnen.ts'
import { aufDieHand, nimmAus, verbrauche, wirfAb } from './stapel.ts'
import type { Baustein, Karte, OffeneWahl } from './typen.ts'
import { mische } from './zufall.ts'

const ausbaubar = (c: Karte) => !c.plus && !['schrott', 'fluch'].includes(karteDef(c.id).art)

export function waehlen(x: Lage, b: Extract<Baustein, { t: 'waehlen' }>, verlangt: number): void {
  const { k } = x
  let anzahl = verlangt
  if (b.tat === 'aufDieHand') {
    const platz = HAND_HOECHSTENS - k.hand.length
    if (platz <= 0) return melde(x, { art: 'handVoll' })
    anzahl = Math.min(anzahl, platz)
  }
  if (anzahl <= 0) return
  const moeglich = b.tat === 'ausbauen' ? k[b.aus].filter(ausbaubar) : k[b.aus]
  // Nach Nummern: Die Reihenfolge im Stapel verrät sonst, was als Nächstes kommt.
  const nrn = moeglich.map((c) => c.nr).sort((p, q) => p - q)
  const wahl: OffeneWahl = { aus: b.aus, nrn, anzahl, tat: b.tat }
  if (b.gratis) wahl.gratis = true
  if (x.voraus && (b.aus === 'zug' || nrn.length > anzahl)) return
  if (nrn.length <= anzahl) return vollzieheWahl(x, wahl, nrn)
  if (x.automatisch) return vollzieheWahl(x, wahl, mische(x.l, 'kampf', nrn).slice(0, anzahl))
  k.wahl = wahl
  melde(x, { art: 'wahlOffen' })
}

export function vollzieheWahl(x: Lage, w: OffeneWahl, nrn: number[]): void {
  const stapel = x.k[w.aus]
  if (w.tat === 'ausbauen') {
    for (const c of stapel) {
      if (!nrn.includes(c.nr)) continue
      c.plus = true
      melde(x, { art: 'ausgebaut', id: c.id })
    }
    return
  }
  // Zuerst alle herausnehmen: Haken beim Verbrauchen dürfen sie nicht mehr anfassen.
  const karten = nrn.map((nr) => nimmAus(stapel, nr)).filter((c) => c !== null)
  for (const c of karten) {
    if (w.tat === 'abwerfen') wirfAb(x, c)
    else if (w.tat === 'verbrauchen') verbrauche(x, c)
    else if (w.tat === 'vergraben') vergrabe(x, c)
    else {
      if (w.gratis) c.kostenJetzt = 0
      aufDieHand(x, c)
    }
  }
}
