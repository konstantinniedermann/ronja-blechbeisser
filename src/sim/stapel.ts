// Wo die Karten liegen: ziehen, abwerfen, verbrauchen, neue Karten, eingesaugte Karten.
// Oben auf einem Stapel ist das Ende der Liste.
import { karte as karteDef } from '../daten/index.ts'
import { loeseAus } from './haken.ts'
import { type Lage, melde } from './lage.ts'
import { HAND_HOECHSTENS } from './rechnen.ts'
import type { Gegner, Karte } from './typen.ts'
import { fuehre } from './wirkung.ts'
import { ganz, mische } from './zufall.ts'

const TIEFE = 24

export function nimmAus(stapel: Karte[], nr: number): Karte | null {
  const i = stapel.findIndex((c) => c.nr === nr)
  return i < 0 ? null : (stapel.splice(i, 1)[0] ?? null)
}

/** Die Vorausrechnung zieht nie: Die Anzeige verriete sonst die nächste Karte. */
export function ziehe(x: Lage, n: number): void {
  if (x.voraus) return
  const { k } = x
  const voll = () => {
    if (k.hand.length < HAND_HOECHSTENS) return false
    melde(x, { art: 'handVoll' })
    return true
  }
  for (let i = 0; i < n && !x.ende; i++) {
    if (voll()) return
    if (k.zug.length === 0) {
      if (k.ablage.length === 0) return
      k.zug = mische(x.l, 'kampf', k.ablage)
      k.ablage = []
      melde(x, { art: 'gemischt' })
      loeseAus(x, 'gemischt')
      // Das kann den Kampf beenden oder Eingesaugtes auf die Hand zurückbringen.
      if (x.ende || voll()) return
    }
    const c = k.zug.pop()
    if (!c) return
    k.hand.push(c)
    melde(x, { art: 'gezogen', karte: { ...c } })
    const { beimZiehen } = karteDef(c.id, c.plus)
    if (!beimZiehen || x.tiefe >= TIEFE) continue
    x.tiefe++
    fuehre(x, { tu: beimZiehen, plus: c.plus, ziel: null, schwung: null, stapel: 0 })
    x.tiefe--
  }
}

/** Was nur auf der Hand gilt, endet hier. */
export function verlaesstHand(c: Karte): void {
  delete c.kostenJetzt
  delete c.fund
}

/** Die Karte hat ihren Stapel schon verlassen. */
export function wirfAb(x: Lage, c: Karte): void {
  verlaesstHand(c)
  x.k.ablage.push(c)
  melde(x, { art: 'abgeworfen', nr: c.nr })
}

/** Die Karte hat ihren Stapel schon verlassen. */
export function verbrauche(x: Lage, c: Karte): void {
  verlaesstHand(c)
  x.k.verbraucht.push(c)
  x.k.verbrauchtImKampf++
  melde(x, { art: 'verbraucht', nr: c.nr })
  loeseAus(x, 'verbraucht')
}

/** Eine fremde Karte kommt ins Spiel. Bei voller Hand landet sie in der Ablage, im Nachziehstapel an zufälliger Stelle. */
export function neueKarte(x: Lage, id: string, nach: 'hand' | 'ablage' | 'zug'): void {
  const { k } = x
  karteDef(id) // Unbekannte Kennung ist ein Fehler in den Daten
  const c: Karte = { nr: k.naechsteNr++, id, plus: false }
  const wohin = nach === 'hand' && k.hand.length >= HAND_HOECHSTENS ? 'ablage' : nach
  if (wohin === 'zug') k.zug.splice(x.voraus ? 0 : ganz(x.l, 'kampf', 0, k.zug.length), 0, c)
  else k[wohin].push(c)
  melde(x, { art: 'karteNeu', karte: { ...c }, nach: wohin })
}

/** Bestehende Karte auf die Hand; ist sie voll, in die Ablage. */
export function aufDieHand(x: Lage, c: Karte): void {
  melde(x, { art: 'karteZurueck', karte: { ...c } })
  if (x.k.hand.length < HAND_HOECHSTENS) x.k.hand.push(c)
  else wirfAb(x, c)
}

/** Nach dem Ziehen holt sich die Maschine die angekündigten Handkarten. */
export function saugeEin(x: Lage, g: Gegner): void {
  const { k } = x
  const e = g.eingesaugt
  if (!e?.offen) return
  // Fragt gerade eine Karte nach Handkarten, bleiben die wählbaren liegen.
  const gefragt = k.wahl?.aus === 'hand' ? k.wahl.nrn : []
  const frei = k.hand.filter((c) => !gefragt.includes(c.nr))
  const weg = mische(x.l, 'kampf', frei).slice(0, e.offen)
  delete e.offen
  for (const c of weg) {
    nimmAus(k.hand, c.nr)
    verlaesstHand(c)
    e.karten.push(c)
  }
  if (weg.length > 0) melde(x, { art: 'eingesaugt', nr: g.nr, karten: weg.map((c) => c.nr) })
  if (e.karten.length === 0) delete g.eingesaugt
}

/** Gibt alles her, was die Maschine eingesaugt hat. */
export function kartenZurueck(x: Lage, g: Gegner): void {
  const karten = g.eingesaugt?.karten ?? []
  delete g.eingesaugt
  for (const c of karten) aufDieHand(x, c)
}
