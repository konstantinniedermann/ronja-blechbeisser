// Kein Deck darf mit begrenzter Puste unbegrenzt viele Karten spielen: Bauregeln und Suche, für Ronja und jeden Hund.
import { karte } from '../../src/daten/index.ts'
import { befehlKampf, erlaubtKampf, kostenVon } from '../../src/sim/kampf.ts'
import type { Anlass, Baustein, Haken, Karte, KarteDef } from '../../src/sim/typen.ts'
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

/** Karten, deren Haken sich auf Kosten verlassen (Pirouette, Kurzschluss), kosten auch ausgebaut etwas. */
export const gratisAusloeser = (name: string): boolean =>
  def(name).kosten === 0 && bringt(def(name).tu, (b) => b.t === 'entladen' || b.t === 'kurzschluss')

/** Ab jedem wievielten Mal ein Haken Karten oder Puste bringen darf. Fehlt der Anlass, dann nie: Kosten 0 allein bremst
 * nicht, entscheidend ist, wie viele Handkarten ein Auslösen kostet. Belegt in schleifen-hunde.test.ts.
 * - Pirouette, Kurzschluss: Jede solche Karte kostet mindestens 1 Puste (gratisAusloeser). Drei bringen höchstens 1 zurück.
 * - Rempler: Schubs kostet 0, aber jedes Auslösen ist eine gespielte Karte, und die liegt danach in der Ablage. Drei weg,
 *   eine her. Puste dagegen nie: «Tür eindrücken» macht aus 1 Puste mit viel Wucht mehrere Karten.
 * - Echo: Summen, Vorgreifen und Dacapo+ kosten 0, doch jedes Echo kommt von einer gespielten Karte, die nicht
 *   zurückkommt. Es hallt einmal, mit jedem Doppelecho einmal mehr; bei 3 Doppelechos liefe jedes 3. Echo im Kreis.
 * - Rückweg und Auftauchen fehlen: Flummi und Bring!+, Spürnase und Ausbuddeln+ kosten 0, und eine einzige Karte holt
 *   beliebig viele auf die Hand zurück, die gleich wieder auslösen. */
const JEDES: Partial<Record<Anlass, { karten: number; puste: number }>> = {
  pirouette: { karten: 3, puste: 3 },
  kurzschluss: { karten: 3, puste: 3 },
  rempler: { karten: 3, puste: Infinity },
  echo: { karten: 6, puste: 6 },
}
/** Haken mit Puste oder Karten: einmal je Zug, zu festen Zeiten, beim Einfrieren (jedes Mal schwerer zu erreichen) oder
 * selten genug nach JEDES. */
export function hakenBegrenzt(h: Haken): boolean {
  const [pusteDabei, kartenDabei] = [bringt(h.tu, bringtPuste), bringt(h.tu, bringtKarten)]
  if (!pusteDabei && !kartenDabei) return true
  if (['kampfBeginn', 'zugBeginn', 'zugEnde', 'eingefroren'].includes(h.wann) || h.jeZugEinmal) return true
  const ab = JEDES[h.wann]
  if (!ab) return false
  return (h.jede ?? 1) >= Math.max(pusteDabei ? ab.puste : 0, kartenDabei ? ab.karten : 0)
}

/** So viele Karten lässt das Spiel in einem Zug zu (KARTEN_OBERGRENZE in kampf.ts). Wer hier ankommt, läuft im Kreis. */
export const NOTBREMSE = 60
/** Holen alles auf einmal zurück oder lösen es aus */
const LOEST = new Set<Baustein['t']>(['holen', 'hallen', 'ausbuddeln'])
/** Wer ohne Notbremse so viele Karten in einem Zug spielt, hört nicht mehr auf. */
export const ENDLOS = 300
/** Karten je Zug über zehn Züge. Gespielt wird Gratis vor Bezahltem. `sammeln`: Bälle, Echos und Vergrabenes zuerst
 * anhäufen, dann alles auf einmal zurückholen; nur so zeigen sich ihre Schleifen. `gebremst: false` hebt die Notbremse
 * auf und bricht bei ENDLOS ab. */
export function kartenJeZug(
  deck: string[],
  ziehkarteZuerst: boolean,
  o: Aufbau = {},
  sammeln = false,
  gebremst = true,
): number[] {
  const { l } = probe({ deck, seed: deck.join(), ...o })
  const k = l.kampf!
  for (const g of k.gegner) g.kraft = g.maxKraft = 1_000_000
  const rang = (c: Karte) => {
    const d = karte(c.id, c.plus)
    const zieht = bringt(d.tu, bringtKarten)
    const loest = bringt(d.tu, (b) => b.t === 'entladen' || (sammeln && LOEST.has(b.t)))
    // Gratis vor bezahlt, Schwung sammeln vor dem Entladen
    return (kostenVon(l, c) ?? 9) * 10 + (loest ? 5 : 0) + (zieht === ziehkarteZuerst ? 0 : 2)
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
      // Der Zähler der Notbremse bleibt darunter; dass schon Karten gespielt sind, sieht der Kampf weiterhin.
      if (!gebremst) k.gespieltImZug = Math.min(k.gespieltImZug, NOTBREMSE / 2)
      befehlKampf(l, wahl ?? spiel ?? { art: 'zugEnde' }, null)
      if (!gebremst && k.gespieltImKampf - vorher >= ENDLOS) return [...jeZug, ENDLOS]
    }
    jeZug.push(k.gespieltImKampf - vorher)
  }
  return jeZug
}
/** Höchstens ein Zug erreicht die Notbremse, und nur, wenn er auch ohne sie von selbst endet und jeder folgende Zug
 * darunter bleibt. Gibt sonst die Karten je Zug zurück. */
export function laeuftWeiter(deck: string[], ziehkarteZuerst: boolean, o: Aufbau): string | null {
  const einmal = (n: number[]) => n.filter((x) => x >= NOTBREMSE).length <= 1 && !n.includes(ENDLOS)
  const mit = kartenJeZug(deck, ziehkarteZuerst, o)
  if (Math.max(...mit) < NOTBREMSE) return null
  const ohne = kartenJeZug(deck, ziehkarteZuerst, o, false, false)
  return einmal(mit) && einmal(ohne) ? null : `${mit.join(' ')}, ungebremst ${ohne.join(' ')}`
}
export const oft = (n: number, ...ids: string[]) => ids.flatMap((id) => Array<string>(n).fill(id))

/** Kostet nichts (Rufkarten: mit Megafon) oder bringt Karten und Puste */
export const treibt = (name: string): boolean => {
  const d = def(name)
  if (d.kosten === null) return false
  return d.kosten - (d.ruf ? 1 : 0) <= 0 || bringt(d.tu, (b) => bringtKarten(b) || bringtPuste(b))
}
