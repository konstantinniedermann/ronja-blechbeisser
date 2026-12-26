// Kein Deck darf mit begrenzter Puste unbegrenzt viele Karten spielen: Bauregeln und Suche, für Ronja und jeden Hund.
import { karte } from '../../src/daten/index.ts'
import { befehlKampf, erlaubtKampf, kostenVon } from '../../src/sim/kampf.ts'
import type { Baustein, Haken, Karte, KarteDef } from '../../src/sim/typen.ts'
import { type Aufbau, probe } from '../sim/hilfe-kampf.ts'
import { flach } from './herkunft.ts'

/** «id+» ist ausgebaut. */
export const def = (name: string): KarteDef => karte(name.replace('+', ''), name.endsWith('+'))
export const bringt = (tu: readonly Baustein[], was: (b: Baustein) => boolean) => flach(tu).some(was)
export const bringtPuste = (b: Baustein) => b.t === 'puste' && (b.wert.n > 0 || b.wert.je !== undefined)
export const bringtKarten = (b: Baustein) =>
  b.t === 'ziehen' || (b.t === 'waehlen' && b.tat === 'aufDieHand') || (b.t === 'karte' && b.nach === 'hand')

/** Was Karten bringt und wiederkommt, kostet Puste, auch mit Megafon. */
export const gratisNachschub = (name: string): boolean => {
  const d = def(name)
  if (d.verbraucht || d.kosten === null || !bringt(d.tu, bringtKarten)) return false
  return d.kosten - (d.ruf ? 1 : 0) <= 0
}
/** Was Puste bringt oder Karten verbilligt, kommt nicht wieder. */
export const pusteKommtWieder = (name: string): boolean => {
  const d = def(name)
  const gut = bringt(d.tu, bringtPuste) || bringt(d.tu, (b) => b.t === 'waehlen' && !!b.gratis)
  return gut && d.verbraucht !== true
}

/** Drei davon kosten mehr Puste, als sie zurückbringen. */
const BEZAHLT = ['pirouette', 'rempler', 'rueckweg', 'kurzschluss', 'echo', 'aufgetaucht']
/** Haken mit Puste oder Karten: einmal je Zug, zu festen Zeiten, höchstens jedes dritte Mal oder beim Einfrieren (jedes Mal
 * schwerer zu erreichen). */
export function hakenBegrenzt(h: Haken): boolean {
  if (!bringt(h.tu, (b) => bringtPuste(b) || bringtKarten(b))) return true
  return (
    ['kampfBeginn', 'zugBeginn', 'zugEnde', 'eingefroren'].includes(h.wann) ||
    h.jeZugEinmal === true ||
    (BEZAHLT.includes(h.wann) && (h.jede ?? 1) >= 3)
  )
}

/** Karten je Zug über zehn Züge. Der Spieler nimmt immer die Karte, die in `reihenfolge` zuerst kommt. */
export function kartenJeZug(deck: string[], ziehkarteZuerst: boolean, o: Aufbau = {}): number[] {
  const { l } = probe({ deck, seed: deck.join(), ...o })
  const k = l.kampf!
  for (const g of k.gegner) g.kraft = g.maxKraft = 1_000_000
  const rang = (c: Karte) => {
    const d = karte(c.id, c.plus)
    const zieht = bringt(d.tu, bringtKarten)
    const pirouette = bringt(d.tu, (b) => b.t === 'entladen')
    // Gratis vor bezahlt, Schwung sammeln vor dem Entladen
    return (kostenVon(l, c) ?? 9) * 10 + (pirouette ? 5 : 0) + (zieht === ziehkarteZuerst ? 0 : 2)
  }
  const jeZug: number[] = []
  while (jeZug.length < 10) {
    const { runde } = k
    const vorher = k.gespieltImKampf
    while (k.runde === runde) {
      const befehle = erlaubtKampf(l)
      const wahl = befehle.find((b) => b.art === 'waehle')
      const hand = [...k.hand].sort((a, b) => rang(a) - rang(b))
      const spiel = hand.flatMap((c) => befehle.find((b) => b.art === 'spiele' && b.nr === c.nr) ?? [])[0]
      befehlKampf(l, wahl ?? spiel ?? { art: 'zugEnde' }, null)
    }
    jeZug.push(k.gespieltImKampf - vorher)
  }
  return jeZug
}
export const oft = (n: number, ...ids: string[]) => ids.flatMap((id) => Array<string>(n).fill(id))

/** Kostet nichts (Rufkarten: mit Megafon) oder bringt Karten und Puste */
export const treibt = (name: string): boolean => {
  const d = def(name)
  if (d.kosten === null) return false
  return d.kosten - (d.ruf ? 1 : 0) <= 0 || bringt(d.tu, (b) => bringtKarten(b) || bringtPuste(b))
}
